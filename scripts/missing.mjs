// Lists the Russian texts of the code without a translation: node scripts/missing.mjs [part of a path]
import { readdirSync, readFileSync } from "node:fs";
import { dictionary, translate } from "./words.mjs";

const words = dictionary();
const src = new URL("../src/", import.meta.url);
const missing = new Map();
const used = new Set();
for (const file of readdirSync(src, { recursive: true })) {
  const path = file.replaceAll("\\", "/");
  if (!/\.tsx?$/.test(path) || path === "lang.ts") continue;
  try {
    translate(readFileSync(new URL(path, src), "utf8"), path.split(".").pop(), words, (text) => {
      used.add(text);
      if (!words.has(text) && !missing.has(text)) missing.set(text, path);
    });
  } catch (e) {
    console.error(path, e.message);
  }
}
const only = process.argv[2] ?? "";
for (const [text, path] of missing) if (path.includes(only)) console.log(process.argv[3] ? text : `${path}\t${text}`);
console.error(`missing ${missing.size}, letters ${[...missing.keys()].join("").length}, not used ${[...words.keys()].filter((w) => !used.has(w)).length}`);
