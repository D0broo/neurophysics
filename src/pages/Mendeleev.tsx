import { Formula } from "../Formula";
import type { Entry } from "./catalog";
import { groups, periods } from "./atoms";

const kinds = Object.entries({ s: "s-элементы", p: "p-элементы", d: "d-элементы", f: "f-элементы" });
const compounds: [string, string[]][] = [
  ["Высшие оксиды", ["R_2O", "RO", "R_2O_3", "RO_2", "R_2O_5", "RO_3", "R_2O_7", "RO_4"]],
  ["Летучие соединения с водородом", ["", "", "", "RH_4", "RH_3", "H_2R", "HR", ""]],
];
// The first column holds the periods, the eighth group takes three columns.
const wide = (i: number) => (i === 7 ? "9 / span 3" : i + 2);

type Props = { all: Entry[]; found: Entry[]; id: string; onPick: (id: string) => void };

export default function Mendeleev({ all, found, id, onPick }: Props) {
  const draw = (list: Entry[]) =>
    list.map((e) => {
      const { number, sign, mass, kind, row, column } = e.element!;
      return (
        <button
          key={e.id}
          className="element"
          data-kind={kind}
          data-off={!found.includes(e) || undefined}
          aria-current={e.id === id || undefined}
          style={row ? { gridRow: row + 1, gridColumn: column + 1 } : undefined}
          onClick={() => onPick(e.id)}
        >
          <small>{number}</small>
          <b>{sign}</b>
          <span>{e.name}</span>
          <i>{mass}</i>
        </button>
      );
    });
  return (
    <div className="periodic">
      <ul>
        {kinds.map(([kind, name]) => (
          <li key={kind} data-kind={kind}>
            {name}
          </li>
        ))}
      </ul>
      <div className="scroll">
        <div className="main">
          {groups.map((name, i) => (
            <strong key={name} style={{ gridRow: 1, gridColumn: wide(i) }}>
              {name}
            </strong>
          ))}
          {[...new Set(periods)].map((period) => (
            <strong key={period} style={{ gridColumn: 1, gridRow: `${periods.indexOf(period) + 2} / span ${periods.filter((p) => p === period).length}` }}>
              {period}
            </strong>
          ))}
          {draw(all.filter((e) => e.element!.row))}
        </div>
        {["лантаноиды", "актиноиды"].map((group) => (
          <div key={group} className="extra">
            <h4>{group[0].toUpperCase() + group.slice(1)}</h4>
            {draw(all.filter((e) => e.element!.group === group))}
          </div>
        ))}
        {compounds.map(([name, formulas]) => (
          <div key={name} className="main">
            <h4>{name}</h4>
            {formulas.map((formula, i) => formula && <em key={formula} style={{ gridColumn: wide(i) }}><Formula text={`\\mathrm{${formula}}`} /></em>)}
          </div>
        ))}
      </div>
    </div>
  );
}
