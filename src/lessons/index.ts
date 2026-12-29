import { code } from "../lang";

export type Task = { text: string; answer: string; unit: string; wrong: string[]; steps: string[] };
// A group of rows of the table: a formula and what it is about. A question with its answer, line by line.
export type Group = { name: string; rows: string[][] };
export type More = { ask: string; lines: string[] };
export type Lesson = { base: string; theory: string[]; note: string; source: string; table: Group[]; more: More[]; tasks: Task[] };

// The first sign of a line in the lesson files:
// # address, < what to know before, $ formula | its meaning, ! warning, @ source, * title of a block,
// & group of the table, | formula | its meaning, ~ question, : line of its answer, ? task (the first one is the example),
// = number and unit, + right choice, - wrong choice, > step of the solution. A line without a sign is theory.
function parse(file: string) {
  const lessons: Record<string, Lesson> = {};
  let lesson: Lesson;
  let task: Task;
  for (const line of file.split(/\r?\n/)) {
    const [, sign, text] = /^([#<$!@&|~:?=+>-]) (.+)/.exec(line) ?? ["", "", line];
    if (sign === "#") lessons[text.split(" ")[0]] = lesson = { base: "", theory: [], note: "", source: "", table: [], more: [], tasks: [] };
    else if (sign === "<") lesson!.base = text;
    else if (sign === "!") lesson!.note = text;
    else if (sign === "@") lesson!.source = text;
    else if (sign === "&") lesson!.table.push({ name: text, rows: [] });
    else if (sign === "|") lesson!.table.at(-1)!.rows.push(text.split(" | "));
    else if (sign === "~") lesson!.more.push({ ask: text, lines: [] });
    else if (sign === ":") lesson!.more.at(-1)!.lines.push(text);
    else if (sign === "?") lesson!.tasks.push((task = { text, answer: "", unit: "", wrong: [], steps: [] }));
    else if (sign === "=") [task!.answer, task!.unit] = [text.split(" ")[0], text.split(" ").slice(1).join(" ")];
    else if (sign === "+") task!.answer = text;
    else if (sign === "-") task!.wrong.push(text);
    else if (sign === ">") task!.steps.push(text);
    else if (text) lesson!.theory.push(line);
  }
  return lessons;
}

const files = import.meta.glob<string>("./*/*.txt", { query: "?raw", import: "default" });
const loaded: Record<string, Promise<Record<string, Lesson>>> = {};

// Lessons of a section, for example "mechanics". Their keys look like "kinematics/1".
export const load = (section: string) => (loaded[section] ??= files[`./${code}/${section}.txt`]().then(parse));

// Numbers like 0,5 or 1/2 are compared with a small tolerance for rounding.
export function check(answer: string, entry: string) {
  const read = (s: string) => {
    const [top, bottom = "1", ...rest] = s.trim().replaceAll("−", "-").replaceAll(",", ".").split("/");
    return top.trim() && bottom.trim() && !rest.length ? Number(top) / Number(bottom) : NaN;
  };
  const value = read(entry);
  if (!Number.isFinite(value)) return "Введи число, например 0,5 или 1/2";
  return Math.abs(value - read(answer)) <= Math.abs(read(answer)) * 0.02 + 1e-9 ? "" : "Пока не так, попробуй ещё раз";
}

const greek: Record<string, string> = { alpha: "α", gamma: "γ", delta: "δ", varepsilon: "ε", eta: "η", lambda: "λ", mu: "μ", nu: "ν", pi: "π", rho: "ρ", sigma: "σ", tau: "τ", varphi: "φ", omega: "ω", sqrt: "√", frac: "", left: "", right: "", vec: "", cdot: "", quad: "", qquad: "" };

// For the search: formulas are compared without spaces, brackets and the marks of TeX.
export const plain = (s: string) =>
  s
    .toLowerCase()
    .replaceAll("ё", "е")
    .replace(/\\([a-z]+)/g, (_, name: string) => greek[name] ?? name)
    .replace(/[\s\u00a0\\{}_^/()$'’ʼ]/g, "");
