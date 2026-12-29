import { memo, use, useCallback, useContext, useDeferredValue, useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import { sourcesOf } from "../books/books";
import { Formula, Text } from "../Formula";
import Icon, { type Sign } from "../Icon";
import Key from "../Key";
import { Trying } from "../labs";
import { Originals, Steps } from "../Lesson";
import { plain } from "../lessons";
import { signs } from "../orb/signs";
import { change, usePrefs } from "../prefs";
import { sections } from "../sections";
import { catalog, periodic, type Entry } from "./catalog";
import Mendeleev from "./Mendeleev";
import Page from "./Page";
import { tables } from "./tables";
import "./encyclopedia.css";

const kinds: [string, string, Sign][] = [
  ["all", "Все записи", "books"],
  ["stars", "Избранное", "star"],
  ["formula", "Формулы", "sigma"],
  ["law", "Законы", "book"],
  ["principle", "Принципы и постулаты", "bulb"],
  ["definition", "Определения", "note"],
  ["symbol", "Величины", "omega"],
];
const single: Record<string, string> = { formula: "Формула", law: "Закон", principle: "Принцип", definition: "Определение", symbol: "Величина" };
const parts = sections.flatMap(({ path, hue, parts }, i) => parts.map((part, k) => ({ id: `${path}/${part.path}`, name: part.name, hue, sign: signs[i][k].split("|") })));
const shelves = [periodic, ...tables.map((t) => t.name)];
const names = Object.fromEntries([...kinds.map(([id, name]) => [id, name]), ...parts.map((p) => [p.id, p.name]), ...shelves.map((name) => [name, name])]);
const plainKinds = ["law", "principle", "definition", "symbol"];
const narrow = matchMedia("(max-width: 860px), (max-aspect-ratio: 1)");

const paint = (hue: string) => ({ "--hue": hue }) as CSSProperties;

function fits(e: Entry, shelf: string, stars: string[]) {
  if (shelf === "all") return true;
  if (shelf === "stars") return stars.includes(e.id);
  return shelf.startsWith("/") ? e.kind === "formula" && e.part === shelf : e.kind === shelf;
}

// Chapters are parts of the site, their blocks are lessons. Laws, definitions and so on are only divided by sections.
function arrange(entries: Entry[], shelf: string) {
  const chapters = new Map<string, Map<string, Entry[]>>();
  for (const e of entries) {
    const [chapter, block] = plainKinds.includes(shelf) ? [e.section, ""] : [names[e.part] ?? e.section, e.path || e.topic];
    if (!chapters.has(chapter)) chapters.set(chapter, new Map());
    const blocks = chapters.get(chapter)!;
    if (!blocks.has(block)) blocks.set(block, []);
    blocks.get(block)!.push(e);
  }
  return [...chapters];
}

function Star({ e, stars }: { e: Entry; stars: string[] }) {
  const liked = stars.includes(e.id);
  return (
    <button className="star" aria-label="В избранное" aria-pressed={liked} onClick={() => change({ stars: liked ? stars.filter((s) => s !== e.id) : [...stars, e.id] })}>
      <Icon name={liked ? "full" : "star"} />
    </button>
  );
}

// The blocks that come near are drawn one in a frame.
const waiting: (() => void)[] = [];
function draw() {
  waiting.shift()?.();
  if (waiting.length) requestAnimationFrame(draw);
}
const later = (go: () => void) => waiting.push(go) === 1 && requestAnimationFrame(draw);

type BlockProps = { entries: Entry[]; number: number; first: boolean; id: string; stars: string[]; onPick: (id: string) => void };

// The formulas of a block are drawn only when it comes near the visible part of the sheet.
const Block = memo(function Block({ entries, number, first, id, stars, onPick }: BlockProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(first);
  useEffect(() => {
    if (ready) return;
    const observer = new IntersectionObserver(([x]) => {
      if (!x.isIntersecting) return;
      observer.disconnect();
      later(() => setReady(true));
    }, { root: ref.current!.closest(".rows"), rootMargin: "400px" });
    observer.observe(ref.current!);
    return () => observer.disconnect();
  }, [ready]);
  return (
    <div ref={ref} className="block" style={{ minHeight: ready || id ? undefined : `${entries.length * 3}em` }}>
      {(number > 0 || entries[0].topic !== entries[0].section) && entries[0].topic && (
        <h4 data-plain={!number || undefined}>
          {number > 0 && <i className="drop">{number}</i>}
          {entries[0].topic}
        </h4>
      )}
      {(ready || id) &&
        entries.map((e, i) => (
          <div key={e.id} className="line" data-kind={e.kind} aria-current={e.id === id || undefined}>
            {e.kind === "formula" && e.name !== entries[i - 1]?.name && <h5>{e.name}</h5>}
            <button className="pick" onClick={() => onPick(e.id)}>
              {e.kind !== "formula" && <b>{e.name}</b>}
              {e.math && <Formula text={e.math} block />}
              {e.text && <Text line={e.text} />}
            </button>
            <Star e={e} stars={stars} />
          </div>
        ))}
    </div>
  );
});

// The prefixes stand in one table, like the squares of numbers in the maths.
function Prefixes() {
  const rows = tables.find((t) => t.name === "Приставки")!.rows.map(({ cells: [name, value] }) => [...name.split(", "), value.slice(1, -1)]);
  return (
    <div className="grid across">
      <h3>
        <s />
        Приставки единиц
      </h3>
      <div>
        <table>
          <tbody>
            {["Название", "Знак", "Множитель"].map((title, i) => (
              <tr key={title}>
                <th scope="row">{title}</th>
                {rows.map((row) => (
                  <td key={row[0]}>{i === 2 ? <Formula text={row[2]} /> : row[i]}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// A wide table, or one group of its rows.
function Grid({ head, entries, id, onPick }: { head: string[]; entries: Entry[]; id: string; onPick: (id: string) => void }) {
  const { topic, section } = entries[0];
  return (
    <div className="grid">
      {topic !== section && <h4>{topic}</h4>}
      <table>
        <thead>
          <tr>
            {head.map((title) => (
              <th key={title} scope="col">
                {title}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {entries.map((e) => (
            <tr key={e.id} aria-current={e.id === id || undefined}>
              {e.cells!.map((cell, i) =>
                i ? (
                  <td key={i}>{cell.startsWith("$") ? <Formula text={cell.slice(1, -1)} /> : cell}</td>
                ) : (
                  <th key={i} scope="row">
                    <button className="pick" onClick={() => onPick(e.id)}>
                      {cell}
                    </button>
                  </th>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Detail({ e, stars, onBack, onOpen }: { e: Entry; stars: string[]; onBack?: () => void; onOpen: (path: string) => void }) {
  const [copied, setCopied] = useState("");
  const { lesson, path } = e;
  const [, section, inner] = path.split("/");
  const example = lesson?.tasks[0];
  const pages = lesson ? sourcesOf(section, inner, lesson.source).filter((s) => s.kind === "theory") : [];
  const attempt = useContext(Trying);
  const title = e.kind === "formula" && e.name === "Главное" ? e.topic : e.name;

  async function copy() {
    try {
      await navigator.clipboard.writeText(e.math);
      setCopied("Скопировано");
    } catch {
      setCopied("Браузер не дал скопировать");
    }
  }

  return (
    <aside className="detail" style={paint(e.hue)}>
      <div className="tools">
        {onBack && (
          <Key aria-label="Закрыть запись" onClick={onBack}>
            <Icon name="left" />
          </Key>
        )}
        <small role="status">{copied || (single[e.kind] ?? e.section)}</small>
        {e.math && (
          <Key aria-label="Скопировать формулу в LaTeX" onClick={copy}>
            <Icon name={copied === "Скопировано" ? "check" : "copy"} />
          </Key>
        )}
        <Star e={e} stars={stars} />
      </div>
      <h2>{title}</h2>
      {e.math && (
        <div className="big">
          <Formula text={e.math} block />
        </div>
      )}
      {e.text && <Text line={e.text} />}
      {lesson && example && (
        <>
          <details>
            <summary>
              <Icon name="down" />
              Пример из урока
            </summary>
            <Text line={example.text} />
            <Steps task={example} />
          </details>
          <div className="advice">
            <small>
              <Icon name="bulb" />
              На что обратить внимание
            </small>
            <Text line={lesson.note} />
          </div>
          <small>Урок</small>
          <h3>{e.topic}</h3>
          <div className="ways">
            <Key className="main" onClick={() => onOpen(path)}>
              <Icon name="book" />
              Открыть урок
            </Key>
            <Key onClick={() => attempt(path)}>
              <Icon name="flask" />
              Опыт
            </Key>
          </div>
          {pages.length > 0 && <Originals name="Оригинал" list={pages} />}
        </>
      )}
    </aside>
  );
}

// What is open is kept in the address, so that Back from a lesson leads to the same place.
function start() {
  const query = new URLSearchParams(location.search);
  const read = (key: string) => query.get(key) ?? "";
  return { shelf: names[read("tab")] ? read("tab") : "formula", part: read("topic"), path: read("unit"), query: read("q"), id: read("id"), list: read("view") === "list" };
}

type Props = { onOpen: (path: string) => void; onClose: () => void };

export default function Encyclopedia({ onOpen, onClose }: Props) {
  const all = use(catalog());
  const { stars } = usePrefs();
  const [state, setState] = useState(start);
  const [menu, setMenu] = useState(false);
  const [small, setSmall] = useState(narrow.matches);
  const rows = useRef<HTMLDivElement>(null);
  const wish = useDeferredValue(state.query);
  const input = useRef<HTMLInputElement>(null);
  const { shelf, part, path, query, id, list } = state;
  const put = (next: Partial<typeof state>) => setState((s) => ({ ...s, id: "", ...next }));
  const pick = useCallback((id: string) => setState((s) => ({ ...s, id })), []);

  useEffect(() => {
    const turn = () => setSmall(narrow.matches);
    narrow.addEventListener("change", turn);
    return () => narrow.removeEventListener("change", turn);
  }, []);
  useEffect(() => {
    const address = new URLSearchParams(Object.entries({ tab: shelf, topic: part, unit: path, q: query, id, view: list ? "list" : "" }).filter(([, value]) => value));
    history.replaceState(history.state, "", `/encyclopedia?${address}`);
  }, [shelf, part, path, query, id, list]);
  useEffect(() => {
    rows.current!.scrollTop = 0;
  }, [shelf, part, path, wish, list]);
  // The sheet gets narrower beside a record, so its line has to be found again.
  useEffect(() => void rows.current!.querySelector("[aria-current]")?.scrollIntoView({ block: "nearest" }), [id]);

  const counts = useMemo(() => Object.fromEntries(Object.keys(names).map((key) => [key, all.filter((e) => fits(e, key, stars)).length])), [all, stars]);
  const scope = useMemo(() => all.filter((e) => fits(e, shelf, stars)), [all, shelf, shelf === "stars" && stars]);
  const { found, chapters } = useMemo(() => {
    const words = wish.split(/\s+/).map(plain).filter(Boolean);
    const found = scope.filter((e) => (!part || e.part === part) && (!path || e.path === path) && words.every((w) => e.words.includes(w)));
    return { found, chapters: arrange(found, shelf) };
  }, [scope, part, path, wish, shelf]);

  const values = shelves.includes(shelf);
  const table = tables.find((t) => t.name === shelf);
  const canSheet = shelf === "formula" || shelf.startsWith("/") || values;
  const sheet = canSheet && !list;
  const current = found.find((e) => e.id === id) ?? (sheet || small ? undefined : found[0]);
  const paths = new Set(scope.map((e) => e.path));
  let drawn = 0;
  const choose = (shelf: string) => {
    setMenu(false);
    put({ shelf, part: "", path: "", query: "" });
  };

  // Esc closes what lies on top first, and only then the page.
  function press(e: KeyboardEvent) {
    if (e.key !== "Escape" || !(menu || id || query)) return;
    e.stopPropagation();
    if (menu) setMenu(false);
    else put(id ? {} : { query: "" });
  }

  const tab = (key: string, sign: ReactNode) => (
    <button key={key} aria-pressed={key === shelf} onClick={() => choose(key)}>
      <i className="drop">{sign}</i>
      <span>{names[key]}</span>
      <small>{counts[key]}</small>
    </button>
  );

  return (
    <Page name="Энциклопедия" className="encyclopedia" onClose={onClose}>
      <header onKeyDown={press}>
        <h1>Энциклопедия</h1>
        <div className="query">
          <Icon name="search" />
          <input ref={input} value={query} placeholder="Формула, слово или тема" aria-label="Найти в энциклопедии" autoComplete="off" onChange={(e) => put({ query: e.target.value })} />
          {query ? (
            <button aria-label="Очистить" onClick={() => [put({ query: "" }), input.current!.focus()]}>
              <Icon name="close" />
            </button>
          ) : (
            ["√", "π", "λ", "Δ", "ω"].map((sign) => (
              <button key={sign} aria-label={`Искать ${sign}`} onClick={() => [put({ query: sign }), input.current!.focus()]}>
                {sign}
              </button>
            ))
          )}
        </div>
      </header>
      <Key className="catalog" aria-expanded={menu} onClick={() => setMenu(!menu)}>
        <Icon name="list" />
        {names[shelf]} · {found.length}
        <Icon name="down" />
      </Key>
      <nav data-open={menu} aria-label="Каталог" onKeyDown={press}>
        {kinds.map(([key, , sign]) => tab(key, <Icon name={sign} />))}
        <label className="picker">
          <Icon name="list" />
          <span>Таблицы</span>
          <small>{parts.length + shelves.length}</small>
          <Icon name="down" />
          <select aria-label="Таблицы" value={shelf} onChange={(e) => choose(e.target.value)}>
            <option value={shelf} hidden>
              {names[shelf]}
            </option>
            {sections.map((s) => (
              <optgroup key={s.path} label={s.name}>
                {parts
                  .filter((p) => p.id.startsWith(s.path))
                  .map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
              </optgroup>
            ))}
            <optgroup label="Справочные">
              {shelves.map((name) => (
                <option key={name}>{name}</option>
              ))}
            </optgroup>
          </select>
        </label>
        {sections.map((s) => (
          <div key={s.path} style={paint(s.hue)}>
            <h2>{s.name}</h2>
            {parts
              .filter((p) => p.id.startsWith(s.path))
              .map((p) =>
                tab(
                  p.id,
                  <svg viewBox="0 0 100 100" aria-hidden>
                    <path d={p.sign[0]} />
                    <path className="dots" d={p.sign[1]} />
                  </svg>,
                ),
              )}
          </div>
        ))}
        <div>
          <h2>Справочные</h2>
          {shelves.map((name) => tab(name, <Icon name="list" />))}
        </div>
      </nav>
      <div className="index" data-detail={!!current} onKeyDown={press}>
        <div className="scope">
          {shelf.startsWith("/") || values || (
            <label className="picker">
              <span>{names[part] ?? "Все темы"}</span>
              <Icon name="down" />
              <select aria-label="Тема" value={part} onChange={(e) => put({ part: e.target.value, path: "" })}>
                <option value="">Все темы</option>
                {sections.map((s) => (
                  <optgroup key={s.path} label={s.name}>
                    {parts
                      .filter((p) => p.id.startsWith(s.path) && scope.some((e) => e.part === p.id))
                      .map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                  </optgroup>
                ))}
              </select>
            </label>
          )}
          <label className="picker" hidden={values}>
            <span>{all.find((e) => path && e.path === path)?.topic ?? "Все уроки"}</span>
            <Icon name="down" />
            <select aria-label="Урок" value={path} onChange={(e) => put({ path: e.target.value })}>
              <option value="">Все уроки</option>
              {sections.flatMap((s) =>
                s.parts
                  .filter((p) => (part || (shelf.startsWith("/") ? shelf : "") || `${s.path}/${p.path}`) === `${s.path}/${p.path}`)
                  .map((p) => (
                    <optgroup key={p.path} label={p.name}>
                      {p.topics.map((topic, i) => {
                        const address = `${s.path}/${p.path}/${i + 1}`;
                        return (
                          paths.has(address) && (
                            <option key={address} value={address}>
                              {topic}
                            </option>
                          )
                        );
                      })}
                    </optgroup>
                  )),
              )}
            </select>
          </label>
          <output>{found.length}</output>
          {canSheet && (
            <Key aria-label={sheet ? "Показать списком" : "Показать листом"} onClick={() => put({ list: !list })}>
              <Icon name={sheet ? "list" : "book"} />
            </Key>
          )}
        </div>
        <div ref={rows} className={sheet ? "rows sheets" : "rows"}>
          {sheet && shelf === "formula" && !query && !part && !path && (
            <>
              <h2>Справочные материалы</h2>
              <Prefixes />
            </>
          )}
          {table?.note && (
            <div className="note">
              <Text line={table.note} />
            </div>
          )}
          {sheet && shelf === periodic && <Mendeleev all={scope} found={found} id={id} onPick={pick} />}
          {(sheet && shelf === periodic ? [] : chapters).map(([name, blocks]) => (
            <section key={shelf + name} style={paint([...blocks.values()][0][0].hue)}>
              <h3>
                <s />
                {name}
              </h3>
              <div className={sheet && table?.head[0] ? "grids" : "columns"}>
                {[...blocks].map(([block, entries]) =>
                  sheet && table?.head[0] ? (
                    <Grid key={block} head={table.head} entries={entries} id={id} onPick={pick} />
                  ) : (
                    <Block key={block} entries={entries} number={Number(block.split("/")[3] ?? 0)} first={drawn++ < 3} id={current && entries.includes(current) ? current.id : ""} stars={stars} onPick={pick} />
                  ),
                )}
              </div>
            </section>
          ))}
          {!found.length && <p>{shelf === "stars" && !query ? "Здесь будут записи, которые ты отметишь звёздочкой" : "Ничего не нашлось. Попробуй другое слово"}</p>}
        </div>
        {current && <Detail key={current.id} e={current} stars={stars} onBack={sheet || small ? () => put({}) : undefined} onOpen={onOpen} />}
      </div>
    </Page>
  );
}
