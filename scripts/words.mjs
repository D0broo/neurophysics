// Puts the translations into the code: every Russian text in src becomes a choice between four languages.
// The translations are in src/words/*.txt, four lines each: Russian, Ukrainian, English, German. {0}, {1} are the values of a template.
import { readdirSync, readFileSync } from "node:fs";
import { parseAst } from "rolldown/parseAst";

const folder = new URL("../src/words/", import.meta.url);
const russian = /[А-Яа-яЁё]/;

export function dictionary() {
  const words = new Map();
  for (const file of readdirSync(folder))
    for (const block of readFileSync(new URL(file, folder), "utf8").split(/\r?\n\r?\n/)) {
      const [ru, uk, en, de] = block.split(/\r?\n/).filter(Boolean);
      if (de) words.set(ru, [uk, ru, en, de]);
    }
  return words;
}

// The text of JSX as React sees it.
const jsx = (text) => {
  const lines = text.split(/\r?\n/);
  return lines.map((line, i) => (i ? line.trimStart() : line)).map((line, i) => (i < lines.length - 1 ? line.trimEnd() : line)).filter(Boolean).join(" ");
};

// Returns the code with the texts replaced. seen gets every Russian text that is found.
export function translate(code, lang, words, seen = () => {}) {
  const choose = (key, write, plain) => {
    seen(key);
    const found = words.get(key);
    if (!found) return plain;
    const [uk, ru, en, de] = found.map(write);
    return `(__lang === 0 ? ${uk} : __lang === 1 ? ${ru} : __lang === 2 ? ${en} : ${de})`;
  };
  function piece(start, end, changes) {
    let out = "";
    let at = start;
    for (const [from, to, text] of changes.sort((a, b) => a[0] - b[0])) {
      out += code.slice(at, from) + text;
      at = to;
    }
    return out + code.slice(at, end);
  }
  function walk(node, changes, parent) {
    if (!node || typeof node !== "object") return;
    if (Array.isArray(node)) return node.forEach((n) => walk(n, changes, parent));
    if (node.type === "TSLiteralType" || node.type === "ImportDeclaration") return;
    if (node.type === "Literal" && typeof node.value === "string" && russian.test(node.value)) {
      if (parent?.type === "Property" && parent.key === node && !parent.computed) throw new Error(`A Russian key: ${node.value}`);
      const text = choose(node.value, (s) => JSON.stringify(s), code.slice(node.start, node.end));
      return changes.push([node.start, node.end, parent?.type === "JSXAttribute" ? `{${text}}` : text]);
    }
    if (node.type === "JSXText" && russian.test(node.value)) {
      const text = jsx(node.value);
      const [, before, key, after] = /^(\s*)(.*?)(\s*)$/s.exec(text);
      return changes.push([node.start, node.end, `{${choose(key, (s) => JSON.stringify(before + s + after), JSON.stringify(text))}}`]);
    }
    if (node.type === "TemplateLiteral" && node.quasis.some((q) => russian.test(q.value.cooked))) {
      const values = node.expressions.map((e) => {
        const inner = [];
        walk(e, inner, node);
        return `\${${piece(e.start, e.end, inner)}}`;
      });
      const key = node.quasis.map((q, i) => q.value.cooked + (i < values.length ? `{${i}}` : "")).join("");
      const write = (s) => `\`${s.replace(/[\\`]|\$(?=\{)/g, "\\$&").replace(/\{(\d+)\}/g, (whole, i) => values[i] ?? whole)}\``;
      return changes.push([node.start, node.end, choose(key, write, write(key))]);
    }
    for (const name in node) if (name !== "type" && name !== "start" && name !== "end") walk(node[name], changes, node);
  }
  const changes = [];
  walk(parseAst(code, { lang }).body, changes);
  return changes.length ? `import { lang as __lang } from "/src/lang.ts";${piece(0, code.length, changes)}` : undefined;
}

export default function words() {
  let all = dictionary();
  return {
    name: "words",
    enforce: "pre",
    configureServer({ watcher, moduleGraph, ws }) {
      watcher.on("change", (file) => {
        if (!/src[\\/]words[\\/]/.test(file)) return;
        all = dictionary();
        moduleGraph.invalidateAll();
        ws.send({ type: "full-reload" });
      });
    },
    transform(code, id) {
      if (!/\/src\/.*\.tsx?$/.test(id) || !russian.test(code)) return;
      const text = translate(code, id.split(".").pop(), all);
      return text && { code: text, map: null };
    },
  };
}
