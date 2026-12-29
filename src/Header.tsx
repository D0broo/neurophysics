import type { CSSProperties, MouseEvent } from "react";
import Dialog from "./Dialog";
import Icon from "./Icon";
import Key from "./Key";
import { code, codes, lang, languages, speak } from "./lang";
import { sections } from "./sections";

const pages = [
  { path: "/encyclopedia", name: "Энциклопедия", icon: "book", short: true },
  { path: "/lab", name: "Лаборатория", icon: "flask", short: true },
  { path: "/map", name: "Карта знаний", icon: "map", short: false },
] as const;

const tools = [
  { menu: "list", name: "Оглавление", icon: "list", short: false },
  { menu: "search", name: "Поиск", icon: "search", short: false },
  { menu: "settings", name: "Настройки", icon: "sliders", short: true },
] as const;

const count = sections.reduce((sum, s) => sum + s.parts.reduce((n, p) => n + p.topics.length, 0), 0);

export type Menu = "" | "list" | "search" | "settings" | "all";

type Props = { page: string; hue?: string; onOpen: (path: string) => void; onMenu: (menu: Menu) => void };

function useFollow(onOpen: (path: string) => void) {
  return (e: MouseEvent, path: string) => {
    if (e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    onOpen(path);
  };
}

// The stripes of the flags from top to bottom.
const stripes = { uk: ["#2f7be0", "#ffd91f"], ru: ["#fff", "#2f56d8", "#e2352f"], en: [], de: ["#222", "#e2352f", "#ffce1f"] };
const Flag = ({ code }: { code: (typeof codes)[number] }) => (
  <svg className="flag" viewBox="0 0 18 18" aria-hidden>
    {stripes[code].map((color, i, { length }) => (
      <path key={i} fill={color} d={`M0 ${(18 / length) * i}h18v${18 / length}h-18z`} />
    ))}
    {code === "en" && (
      <>
        <path fill="#27408f" d="M0 0H18V18H0Z" />
        <path stroke="#fff" strokeWidth="4" d="M0 0L18 18M18 0L0 18" />
        <path stroke="#d8283c" strokeWidth="1.6" d="M0 0L18 18M18 0L0 18" />
        <path stroke="#fff" strokeWidth="6" d="M9 0V18M0 9H18" />
        <path stroke="#d8283c" strokeWidth="3.4" d="M9 0V18M0 9H18" />
      </>
    )}
  </svg>
);

const Languages = () =>
  codes.map((c, i) => (
    <button key={c} lang={c} className="row" aria-pressed={i === lang} onClick={() => speak(c)}>
      <Flag code={c} />
      {languages[i]}
    </button>
  ));

// The sign of the site, made of squares like the one of NeuroLearn: two orbits, their electrons and the nucleus.
const atom = [
  ".bb.....##.",
  "b..b...#..e",
  "b...b.#...#",
  ".b...#...#.",
  "..b.ooo.#..",
  "...#ooo#...",
  "..#.ooo.b..",
  ".#...#...b.",
  "#...#.b...b",
  "#..#...b..e",
  ".##.....bb.",
];
const squares: Record<string, string> = { b: "far", e: "electron", o: "core" };

// The upper menu. Inside a section only its signs are left, in the colour of the section.
export default function Header({ page, hue, onOpen, onMenu }: Props) {
  const follow = useFollow(onOpen);
  const Brand = page || hue ? "div" : "h1";
  return (
    <header className={hue ? "head inside" : "head"} style={hue ? ({ "--hue": hue } as CSSProperties) : undefined}>
      <Brand className="brand">
        <a href="/" onClick={(e) => follow(e, "/")}>
          <svg viewBox="0 0 44 44" aria-hidden>
            {atom.map((row, y) => [...row].map((v, x) => v !== "." && <rect key={x + "-" + y} className={squares[v]} x={x * 4} y={y * 4} width="3.55" height="3.55" />))}
          </svg>
          Neuro<span>Physics</span>
        </a>
      </Brand>
      {page ? (
        <a className="home-link" href="/" onClick={(e) => follow(e, "/")}>
          ← На главную
        </a>
      ) : (
        <div className="mode" role="group" aria-label="Уровень">
          <Key aria-pressed>
            <Icon name="school" />
            Школа
          </Key>
          <button popoverTarget="uni">
            <Icon name="uni" />
            Университет
          </button>
        </div>
      )}
      <p id="uni" className="note" popover="auto">
        Университетский курс появится позже. Сейчас готова школьная программа: {sections.length} разделов и {count} урок.
      </p>
      <nav aria-label="Меню">
        {pages.map(({ path, name, icon, short }) => (
          <Key key={path} href={path} aria-label={name} title={name} aria-current={page === path ? "page" : undefined} onClick={(e) => follow(e, path)}>
            <Icon name={icon} />
            {!short && <span>{name}</span>}
          </Key>
        ))}
        {tools.map(({ menu, name, icon, short }) => (
          <Key key={menu} className={menu} aria-label={name} title={name} onClick={() => onMenu(menu)}>
            <Icon name={icon} />
            {!short && <span>{name}</span>}
            {menu === "search" && <kbd>Ctrl K</kbd>}
          </Key>
        ))}
        <Key className="language" popoverTarget="languages" aria-label={`Язык: ${languages[lang]}`}>
          <Flag code={code} />
          <span>{code === "uk" ? "UA" : code.toUpperCase()}</span>
        </Key>
        <Key className="burger" aria-label="Меню" onClick={() => onMenu("all")}>
          <Icon name="menu" />
        </Key>
      </nav>
      <div id="languages" className="note" popover="auto">
        <Languages />
      </div>
    </header>
  );
}

// The same menu as a list, for narrow windows.
export function MenuList({ page, onOpen, onMenu }: Props) {
  const follow = useFollow(onOpen);
  return (
    <Dialog title="Меню" className="settings" onClose={() => onMenu("")}>
      <nav>
        {[{ path: "/", name: "Главная", icon: "school" } as const, ...pages].map(({ path, name, icon }) => (
          <a key={path} href={path} aria-current={page === path ? "page" : undefined} className="row" onClick={(e) => follow(e, path)}>
            <i className="drop">
              <Icon name={icon} />
            </i>
            {name}
          </a>
        ))}
        {tools.map(({ menu, name, icon }) => (
          <button key={menu} className="row" onClick={() => onMenu(menu)}>
            <i className="drop">
              <Icon name={icon} />
            </i>
            {name}
          </button>
        ))}
      </nav>
      <div className="tongues" role="group" aria-label="Язык">
        <Languages />
      </div>
      <p className="hint">Университет появится позже.</p>
    </Dialog>
  );
}
