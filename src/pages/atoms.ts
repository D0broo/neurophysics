import { read } from "./tables";

// The short form of the table, as in the school book: every line is a row, dots are empty places.
const layout = [
  "H . . . . . . He",
  "Li Be B C N O F Ne",
  "Na Mg Al Si P S Cl Ar",
  "K Ca Sc Ti V Cr Mn Fe Co Ni",
  "Cu Zn Ga Ge As Se Br Kr",
  "Rb Sr Y Zr Nb Mo Tc Ru Rh Pd",
  "Ag Cd In Sn Sb Te I Xe",
  "Cs Ba La Hf Ta W Re Os Ir Pt",
  "Au Hg Tl Pb Bi Po At Rn",
  "Fr Ra Ac Rf Db Sg Bh Hs Mt Ds",
  "Rg Cn Nh Fl Mc Lv Ts Og",
].map((row) => row.split(" "));
export const groups = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII"];
export const periods = [1, 2, 3, 4, 4, 5, 5, 6, 6, 7, 7];

// In the order of the numbers. A mass in brackets is the mass number of the most stable isotope.
const list = await read("atoms");

export const elements = list.trim().split(/,\s+/).map((line, i) => {
  const [sign, mass, name] = line.split(" ");
  const number = i + 1;
  const row = layout.findIndex((r) => r.includes(sign));
  // Lanthanides and actinides stand in two rows under the table.
  if (row < 0) return { number, sign, mass, name, row: 0, column: 0, period: number < 72 ? 6 : 7, group: number < 72 ? "лантаноиды" : "актиноиды", kind: "f" };
  const column = layout[row].indexOf(sign);
  const long = layout[row].length > 8;
  const kind = number === 2 || (column < 2 && (row < 3 || long)) ? "s" : (long ? column > 1 : column < 2) ? "d" : "p";
  return { number, sign, mass, name, row: row + 1, column: column + 1, period: periods[row], group: `группа ${groups[Math.min(column, 7)]}`, kind };
});
export type Element = (typeof elements)[number];
