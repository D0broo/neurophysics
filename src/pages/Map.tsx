import { useState, type CSSProperties } from "react";
import { signs } from "../orb/signs";
import { sections } from "../sections";
import Page from "./Page";

// Where every part stands (column and row) and which part it grows from. The links are the same as in «База» of the lessons.
const places: Record<string, [number, number, string?]> = {
  "/mechanics/kinematics": [0, 2],
  "/mechanics/dynamics": [1, 1, "/mechanics/kinematics"],
  "/mechanics/conservation": [2, 0, "/mechanics/dynamics"],
  "/mechanics/statics": [2, 1.1, "/mechanics/dynamics"],
  "/mechanics/fluids": [2, 2.2, "/mechanics/dynamics"],
  "/mechanics/relativity": [3.1, 0.4, "/mechanics/conservation"],
  "/waves/oscillations": [1, 3.2, "/mechanics/kinematics"],
  "/waves/mechanical-waves": [2, 3.4, "/waves/oscillations"],
  "/waves/sound": [3, 2.7, "/waves/mechanical-waves"],
  "/optics/wave-optics": [3, 3.9, "/waves/mechanical-waves"],
  "/molecular/matter": [4.4, 1.1],
  "/molecular/gases": [5.5, 0.1, "/molecular/matter"],
  "/molecular/thermodynamics": [6.7, 0.1, "/molecular/gases"],
  "/molecular/heat": [5.7, 1.3, "/molecular/matter"],
  "/molecular/states": [5.3, 2.5, "/molecular/matter"],
  "/electrodynamics/electrostatics": [0, 5.6],
  "/electrodynamics/current": [1, 4.9, "/electrodynamics/electrostatics"],
  "/electrodynamics/media": [2, 4.6, "/electrodynamics/current"],
  "/electrodynamics/magnetism": [2, 5.8, "/electrodynamics/current"],
  "/electrodynamics/induction": [3, 5.2, "/electrodynamics/magnetism"],
  "/waves/alternating-current": [4, 4.9, "/electrodynamics/induction"],
  "/waves/electromagnetic-waves": [5, 4.4, "/waves/alternating-current"],
  "/atomic/quanta": [6, 4, "/waves/electromagnetic-waves"],
  "/atomic/particles": [7, 3.6, "/atomic/quanta"],
  "/atomic/atom": [1, 6.9, "/electrodynamics/electrostatics"],
  "/atomic/nucleus": [2, 7.3, "/atomic/atom"],
  "/atomic/radioactivity": [3, 6.6, "/atomic/nucleus"],
  "/atomic/reactions": [3, 7.8, "/atomic/nucleus"],
  "/optics/reflection": [4.4, 7],
  "/optics/refraction": [5.5, 6.6, "/optics/reflection"],
  "/optics/lenses": [6.7, 5.9, "/optics/refraction"],
  "/optics/dispersion": [6.7, 7.4, "/optics/refraction"],
};

const nodes = sections.flatMap(({ path, hue, parts }, row) =>
  parts.map((part, i) => {
    const key = `${path}/${part.path}`;
    const [column, line, from] = places[key];
    return { key, name: part.name, hue, sign: signs[row][i].split("|"), x: 120 + column * 236, y: 48 + line * 92, from };
  }),
);
const node = (key: string) => nodes.find((n) => n.key === key)!;

// What has to be learned before a part, from the very beginning.
function way(key?: string): string[] {
  return key ? [...way(node(key).from), key] : [];
}

function link(from: string, to: string) {
  const [a, b] = [node(from), node(to)];
  const middle = (a.x + b.x) / 2;
  return `M${a.x} ${a.y}C${middle} ${a.y} ${middle} ${b.y} ${b.x} ${b.y}`;
}

type Props = { onOpen: (path: string) => void; onClose: () => void };

export default function Map({ onOpen, onClose }: Props) {
  const [chosen, setChosen] = useState<string>();
  const lit = way(chosen);
  return (
    <Page name="Карта знаний" className="map" onClose={onClose}>
      <h1>Карта знаний</h1>
      <p role="status">
        {!chosen ? "Наведи на подраздел, чтобы увидеть путь к нему" : lit.length === 1 ? `«${node(chosen).name}»: можно начинать сразу` : `Путь: ${lit.map((key) => node(key).name).join(" → ")}`}
      </p>
      <div className="field">
        {/* The slime is a picture of its own: its filter is slow, and the signs over it change all the time. */}
        <svg viewBox="0 0 1900 830" aria-hidden>
          <g className="slime">
            {nodes.map(({ key, from, hue }) => from && <path key={key} d={link(from, key)} stroke={hue} />)}
            {nodes.map(({ key, x, y, hue }) => (
              <circle key={key} cx={x} cy={y} r="29" fill={hue} />
            ))}
          </g>
        </svg>
        <svg viewBox="0 0 1900 830">
          {lit.slice(1).map((key, i) => (
            <path key={key} className="lit" d={link(lit[i], key)} />
          ))}
          {nodes.map(({ key, name, x, y, hue, sign }) => (
            <a
              key={key}
              href={key}
              className={!chosen || lit.includes(key) ? "" : "dim"}
              style={{ "--hue": hue } as CSSProperties}
              onPointerEnter={() => setChosen(key)}
              onPointerLeave={() => setChosen(undefined)}
              onFocus={() => setChosen(key)}
              onBlur={() => setChosen(undefined)}
              onClick={(e) => {
                if (e.ctrlKey || e.metaKey || e.shiftKey) return;
                e.preventDefault();
                onOpen(key);
              }}
            >
              <circle cx={x} cy={y} r="24" />
              <g transform={`translate(${x - 17} ${y - 17}) scale(.34)`}>
                <path className="lines" d={sign[0]} />
                <path className="dots" d={sign[1]} />
              </g>
              <text x={x} y={y + 47}>
                {name}
              </text>
            </a>
          ))}
        </svg>
      </div>
    </Page>
  );
}
