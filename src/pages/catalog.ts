import { lang } from "../lang";
import { load, plain, type Lesson } from "../lessons";
import { sections } from "../sections";
import { elements, type Element } from "./atoms";
import { read, tables } from "./tables";

const records = await read("records");

export type Entry = {
  id: string;
  kind: string;
  name: string;
  math: string;
  text: string;
  words: string;
  hue: string;
  section: string;
  // Addresses of the part and of the lesson. The values of the tables have none.
  part: string;
  path: string;
  topic: string;
  lesson?: Lesson;
  // A row of a wide table, a place in the table of Mendeleev.
  cells?: string[];
  element?: Element;
};

export const periodic = "Таблица Менделеева";
const protons = (n: number) => (n === 1 || (lang < 2 && n % 10 === 1 && n % 100 !== 11) ? "протон" : [2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100) ? "протона" : "протонов");

const bare = (math: string) => math.replace(/\\[,;]|\\q?quad|\s/g, "");

async function build() {
  const files = await Promise.all(sections.map((s) => load(s.path.slice(1))));
  const lessons = new Map<string, { hue: string; section: string; part: string; place: string; topic: string; lesson: Lesson }>(
    sections.flatMap(({ path, name, hue, parts }, i) =>
      parts.flatMap((part) => part.topics.map((topic, k) => [`${path}/${part.path}/${k + 1}`, { hue, section: name, part: `${path}/${part.path}`, place: part.name, topic, lesson: files[i][`${part.path}/${k + 1}`] }] as const)),
    ),
  );
  const make = (kind: string, id: string, name: string, math: string, text: string, path: string): Entry => {
    const { place, ...rest } = lessons.get(path)!;
    return { id, kind, name, math, text, path, ...rest, words: plain(`${name} ${math} ${text} ${rest.topic} ${place}`) };
  };

  // The main formulas of a lesson that its table does not repeat stand before the table.
  const formulas = [...lessons].flatMap(([path, { lesson }]) => {
    const known = new Set(lesson.table.flatMap((g) => g.rows.map(([math]) => bare(math))));
    const main = lesson.theory.filter((line) => line.startsWith("$ ")).map((line) => line.slice(2).split(" | "));
    const groups = [{ name: "Главное", rows: main.filter(([math]) => !known.has(bare(math))) }, ...lesson.table];
    return groups.flatMap((g) => g.rows.map(([math, text = ""]) => ({ name: g.name, math, text }))).map(({ name, math, text }, i) => make("formula", `${path}/${i + 1}`, name, math, text, path));
  });

  let kind = "";
  const facts = records.split(/\r?\n/).flatMap((line, i) => {
    if (line.startsWith("# ")) kind = line.slice(2);
    if (!line || line.startsWith("# ")) return [];
    const [name, math, text, path] = line.split(" | ");
    return [make(kind, `${kind}-${i}`, name, math, text, `/${path}`)];
  });

  const value = (id: string, kind: string, topic: string, name: string, math: string, text: string, more: Partial<Entry>): Entry => {
    return { id, kind, name, math, text, words: plain(`${kind} ${topic} ${name} ${math} ${text}`), hue: "#4fe06a", section: kind, part: "", path: "", topic, ...more };
  };
  const values = tables.flatMap(({ name: kind, head, rows }, n) =>
    rows.map(({ group, cells }, k) => {
      const id = `table-${n}-${k}`;
      const [name, number, text = ""] = cells;
      if (head[0]) return value(id, kind, group, name, "", cells.slice(1).map((cell, i) => `${head[i + 1]}: ${cell}`).join("; "), { cells });
      return value(id, kind, group, name, number.startsWith("$") ? number.slice(1, -1) : number.replace(/ (?=\d)/g, "\\,").replace("–", "\\text{–}"), text, {});
    }),
  );
  const atoms = elements.map((element) => {
    const { number, sign, mass, name, period, group } = element;
    const weight = mass.startsWith("(") ? `Самый устойчивый изотоп имеет массовое число ${mass.slice(1, -1)}` : `Относительная атомная масса ${mass}`;
    return value(`atom-${number}`, periodic, periodic, name, `_{${number}}\\mathrm{${sign}}`, `Порядковый номер ${number}: в ядре ${number} ${protons(number)}, вокруг ядра нейтрального атома столько же электронов. ${weight}. Период ${period}, ${group}.`, { element });
  });
  return [...facts, ...formulas, ...atoms, ...values];
}

let built: Promise<Entry[]>;
export const catalog = () => (built ??= build());
