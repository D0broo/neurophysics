import { lazy, Suspense, useContext, useEffect, type CSSProperties, type MouseEvent, type RefObject } from "react";
import { hasBooks, placeOf, Reading } from "./books/books";
import Icon from "./Icon";
import Key from "./Key";
import { load } from "./lessons";
import { Letters } from "./orb/Names";
import { sections } from "./sections";

const getLesson = () => import("./Lesson");
const Lesson = lazy(getLesson);

type Props = {
  section: (typeof sections)[number];
  part: number;
  topic: number;
  labels: RefObject<HTMLElement | null>;
  onHover: (part: number) => void;
  onOpen: (path: string, aside?: boolean) => void;
  onClose: () => void;
};

// Topics grow out of the right side of the ball at equal heights.
const place = (i: number, n: number) => ({ "--i": i, "--a": `${Math.asin(0.86 * ((2 * i) / (n - 1) - 1))}rad` }) as CSSProperties;

export default function Section({ section, part, topic, labels, onHover, onOpen, onClose }: Props) {
  const { path, hue, hues, parts } = section;
  const read = useContext(Reading);
  const inner = parts[part];
  const name = inner?.topics[topic] ?? (inner ?? section).name;
  // The text comes together with the page of the lesson, not after it.
  if (topic >= 0) void load(path.slice(1));

  // A new tab title makes the browser skip frames, so it waits for the end of the flight. Then the lessons are fetched in advance.
  useEffect(() => {
    const timer = setTimeout(() => {
      document.title = `${name} – NeuroPhysics`;
      void getLesson();
      void load(path.slice(1));
    }, 2000);
    return () => {
      clearTimeout(timer);
      document.title = "NeuroPhysics";
    };
  }, [name, path]);

  useEffect(() => {
    const press = (e: KeyboardEvent) => e.key === "Escape" && !document.querySelector("dialog, :popover-open") && onClose();
    addEventListener("keydown", press);
    return () => removeEventListener("keydown", press);
  }, [onClose]);

  function follow(e: MouseEvent, path: string) {
    if (e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    onOpen(path);
  }

  return (
    <main className={`section ${path.slice(1)}`} style={{ "--hue": hue } as CSSProperties}>
      <h1 key={name} className={inner ? "title inner" : "title"} aria-label={name}>
        <Letters text={name} />
      </h1>
      <nav ref={labels} className="parts" inert={!!inner}>
        {parts.map((p, i) => (
          <a
            key={p.path}
            style={{ "--hue": hues[i % hues.length], "--wait": `${i * 90}ms` } as CSSProperties}
            href={`${path}/${p.path}`}
            onClick={(e) => follow(e, `${path}/${p.path}`)}
            onPointerEnter={() => onHover(i)}
            onPointerLeave={() => onHover(-1)}
            onFocus={() => onHover(i)}
            onBlur={() => onHover(-1)}
          >
            <span>
              <b>
                <i>{p.name.replace("относител", "относи\u00ADтел")}</i>
              </b>
            </span>
          </a>
        ))}
      </nav>
      <Suspense>
        {inner && topic >= 0 && <Lesson key={topic} path={`${path.slice(1)}/${inner.path}/${topic + 1}`} hue={hues[part % hues.length]} onOpen={onOpen} onClose={onClose} />}
      </Suspense>
      {inner && topic < 0 && (
        <div key={inner.path} className="topics" style={{ "--hue": hues[part % hues.length] } as CSSProperties}>
          <ol>
            {inner.topics.map((topic, i) => (
              <li key={topic} style={place(i, inner.topics.length)}>
                <a href={`${path}/${inner.path}/${i + 1}`} onClick={(e) => follow(e, `${path}/${inner.path}/${i + 1}`)}>
                  {topic}
                </a>
              </li>
            ))}
          </ol>
        </div>
      )}
      <Key className="back" onClick={onClose}>
        ← Назад
      </Key>
      {hasBooks && (
        <Key className="books" aria-label="Материалы" onClick={() => read(placeOf(path.slice(1), inner?.path))}>
          <Icon name="books" />
          <span>Материалы</span>
        </Key>
      )}
    </main>
  );
}
