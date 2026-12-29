import { startTransition, useDeferredValue, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import Icon from "../Icon";
import Trial from "../labs/Trial";
import { code } from "../lang";
import { plain } from "../lessons";
import { sections } from "../sections";
import Page from "./Page";
import "./lab.css";

const paint = (hue: string) => ({ "--hue": hue }) as CSSProperties;
const parts = sections.flatMap((s) =>
  s.parts.map((p, i) => ({
    section: s.path,
    path: `${s.path}/${p.path}`,
    name: p.name,
    hue: s.hues[i % s.hues.length],
    cards: p.topics.map((name, k) => ({ name, path: `${s.path}/${p.path}/${k + 1}`, words: plain(`${s.name} ${p.name} ${name}`) })),
  })),
);
const paths = parts.flatMap((p) => p.cards.map((c) => c.path));

// What is open is kept in the address, so that Back from a lesson leads to the same place.
function start() {
  const query = new URLSearchParams(location.search);
  const topic = query.get("topic") ?? "";
  return { shelf: sections.find((s) => s.path === query.get("section"))?.path ?? "", query: query.get("q") ?? "", topic: paths.includes(topic) ? topic : "" };
}

type Props = { onOpen: (path: string) => void; onClose: () => void };

// All the experiments of the lessons in one place.
export default function Lab({ onOpen, onClose }: Props) {
  const [{ shelf, query, topic }, setState] = useState(start);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const put = (next: Partial<ReturnType<typeof start>>) => setState((s) => ({ ...s, ...next }));
  const show = (topic: string) => startTransition(() => put({ topic }));
  const wish = useDeferredValue(query);

  useEffect(() => {
    const address = new URLSearchParams(Object.entries({ section: shelf, q: query, topic }).filter(([, value]) => value));
    history.replaceState(history.state, "", `/lab${address.size ? `?${address}` : ""}`);
  }, [shelf, query, topic]);
  useEffect(() => {
    list.current!.scrollTop = 0;
  }, [shelf, wish]);

  const found = useMemo(() => {
    const words = wish.split(/\s+/).map(plain).filter(Boolean);
    return parts
      .filter((p) => !shelf || p.section === shelf)
      .map((p) => ({ ...p, cards: p.cards.filter((c) => words.every((w) => c.words.includes(w))) }))
      .filter((p) => p.cards.length);
  }, [shelf, wish]);
  const count = found.reduce((sum, p) => sum + p.cards.length, 0);

  return (
    <Page name="Лаборатория" className="lab" hue={sections.find((s) => s.path === shelf)?.hue} onClose={onClose}>
      <header>
        <h1>Лаборатория</h1>
        <div className="query">
          <Icon name="search" />
          <input ref={input} value={query} placeholder="Найти опыт" aria-label="Найти опыт" autoComplete="off" onChange={(e) => put({ query: e.target.value })} />
          {query && (
            <button aria-label="Очистить" onClick={() => [put({ query: "" }), input.current!.focus()]}>
              <Icon name="close" />
            </button>
          )}
        </div>
        <output>{count}</output>
      </header>
      <nav aria-label="Разделы">
        <button aria-pressed={!shelf} onClick={() => put({ shelf: "" })}>
          Все
        </button>
        {sections.map((s) => (
          <button key={s.path} aria-pressed={shelf === s.path} style={paint(s.hue)} onClick={() => put({ shelf: s.path })}>
            {s.name}
          </button>
        ))}
      </nav>
      <div ref={list} className="shelves">
        {found.map((p) => (
          <section key={p.path} style={paint(p.hue)}>
            <h2>{p.name}</h2>
            <div className="cards">
              {p.cards.map((c) => (
                <button key={c.path} onClick={() => show(c.path)}>
                  <img src={`/labs/${code}${c.path}.webp`} alt="" width={480} height={288} loading="lazy" decoding="async" />
                  <span>{c.name}</span>
                </button>
              ))}
            </div>
          </section>
        ))}
        {!count && <p>Такого опыта нет. Попробуй другое слово.</p>}
      </div>
      {topic && <Trial path={topic} onMove={show} onOpen={onOpen} onClose={() => put({ topic: "" })} />}
    </Page>
  );
}
