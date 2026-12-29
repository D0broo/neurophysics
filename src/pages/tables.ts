import { code } from "../lang";

// Tables, laws and elements in the language of the page.
const files = import.meta.glob<string>("./*/*.txt", { query: "?raw", import: "default" });
export const read = (name: string) => files[`./${code}/${name}.txt`]();
const text = await read("tables");

// Signs of the lines: # name of a table, ! remark, : head of a wide table, & group of rows, the rest are rows.
export const tables = text
  .split(/^# /m)
  .slice(1)
  .map((part) => {
    const [name, ...lines] = part.trim().split(/\r?\n/);
    const find = (sign: string) => lines.find((line) => line.startsWith(sign))?.slice(2) ?? "";
    let group = name;
    const rows = lines.flatMap((line) => {
      if (line.startsWith("& ")) group = line.slice(2);
      return /^[&!:] /.test(line) ? [] : [{ group, cells: line.split(" | ") }];
    });
    return { name, note: find("! "), head: find(": ").split(" | "), rows };
  });
