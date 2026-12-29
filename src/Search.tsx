import { useContext, useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { books, hasBooks, Reading, type Place } from "./books/books";
import Dialog from "./Dialog";
import Icon from "./Icon";
import { load, plain, type Lesson } from "./lessons";
import { sections } from "./sections";

const kinds = { lesson: ["book", "Урок"], part: ["map", "Тема"], section: ["orb", "Раздел"], book: ["books", "PDF"] } as const;
type Row = { key: string; name: string; place: string; kind: keyof typeof kinds; words: string; hue?: string; open: string | Place };

const lessons: Row[] = sections.flatMap(({ name, path, hue, parts }) =>
  parts.flatMap((part) => part.topics.map((topic, i) => ({ key: `${path}/${part.path}/${i + 1}`, name: topic, place: `${name} · ${part.name}`, kind: "lesson" as const, words: "", hue, open: `${path}/${part.path}/${i + 1}` }))),
);
const others: Row[] = [
  ...sections.flatMap(({ name, path, hue, parts }) => parts.map((part) => ({ key: `${path}/${part.path}`, name: part.name, place: name, kind: "part" as const, words: "", hue, open: `${path}/${part.path}` }))),
  ...sections.map(({ name, path, hue }) => ({ key: path, name, place: "", kind: "section" as const, words: "", hue, open: path })),
];
const chapters: Row[] = (hasBooks ? books : []).flatMap((book) => book.chapters.map(({ title, page }) => ({ key: `${book.id}:${title}`, name: title, place: book.title, kind: "book" as const, words: "", open: { book: book.id, page } })));

const wordsOf = ({ base, theory, note, table, more, tasks }: Lesson) => plain([base, ...theory, note, ...table.flatMap((t) => [t.name, ...t.rows.flat()]), ...more.flatMap((m) => [m.ask, ...m.lines]), ...tasks.map((t) => t.text)].join(" "));

type Props = { onOpen: (path: string) => void; onClose: () => void };

export default function Search({ onOpen, onClose }: Props) {
  const read = useContext(Reading);
  const [query, setQuery] = useState("");
  const [cursor, setCursor] = useState(0);
  const [rows, setRows] = useState(lessons);
  const list = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    void Promise.all(sections.map((s) => load(s.path.slice(1)))).then((texts) => {
      const all = Object.assign({}, ...texts.map((t, i) => Object.fromEntries(Object.entries(t).map(([key, lesson]) => [`${sections[i].path}/${key}`, wordsOf(lesson)]))));
      setRows(lessons.map((row) => ({ ...row, words: all[row.key] ?? "" })));
    });
  }, []);

  const found = useMemo(() => {
    const words = query.split(/\s+/).map(plain).filter(Boolean);
    if (!words.length) return [...rows, ...others];
    const whole = plain(query);
    const rank = ({ name, place, words: body }: Row) => {
      const title = plain(name);
      if (title.startsWith(whole)) return 4;
      if (title.includes(whole)) return 3;
      if (words.every((w) => plain(name + place).includes(w))) return 2;
      return body.includes(whole) || (words.length > 1 && words.every((w) => w.length > 2 && body.includes(w))) ? 1 : 0;
    };
    return [...rows, ...others, ...chapters]
      .map((row) => ({ row, rank: rank(row) }))
      .filter((x) => x.rank)
      .sort((a, b) => b.rank - a.rank)
      .map((x) => x.row);
  }, [query, rows]);

  const follow = ({ open }: Row) => (typeof open === "string" ? onOpen(open) : read(open));
  function change(value: string) {
    setQuery(value);
    setCursor(0);
    list.current!.scrollTop = 0;
  }
  function press(e: KeyboardEvent) {
    if (!found.length) return;
    if (e.key === "Enter") follow(found[cursor]);
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    const next = (cursor + found.length + (e.key === "ArrowDown" ? 1 : -1)) % found.length;
    setCursor(next);
    list.current!.children[next].scrollIntoView({ block: "nearest" });
  }

  return (
    <Dialog title="Поиск" className="search" onClose={onClose}>
      <div className="query">
        <Icon name="search" />
        <input ref={input} data-first="" value={query} placeholder="Тема, формула или глава книги" aria-label="Поиск" autoComplete="off" onChange={(e) => change(e.target.value)} onKeyDown={press} />
        {query ? (
          <button aria-label="Очистить" onClick={() => [change(""), input.current!.focus()]}>
            <Icon name="close" />
          </button>
        ) : (
          <kbd>Ctrl K</kbd>
        )}
      </div>
      <div className="meta">
        <small>{query ? "Результаты" : "Быстрый переход"}</small>
        <small aria-live="polite">{String(found.length).padStart(2, "0")}</small>
      </div>
      <div ref={list} className="results">
        {found.map((row, i) => {
          const [sign, label] = kinds[row.kind];
          return (
            <button key={row.key} className="row" style={row.hue ? ({ "--hue": row.hue } as CSSProperties) : undefined} data-focus={i === cursor || undefined} onClick={() => follow(row)} onPointerMove={() => setCursor(i)}>
              <i className="drop">
                <Icon name={sign} />
              </i>
              <span>
                {row.name}
                {query && <small>{row.place}</small>}
              </span>
              <em>{label}</em>
              <Icon name={i === cursor ? "enter" : "right"} />
            </button>
          );
        })}
        {!found.length && <p>Ничего не найдено</p>}
      </div>
      <footer>
        <kbd>↑ ↓</kbd> Выбрать <kbd>Enter</kbd> Открыть <kbd>Esc</kbd> Закрыть
      </footer>
    </Dialog>
  );
}
