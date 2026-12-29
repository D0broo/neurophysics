import { use, useContext, useLayoutEffect, useRef, useState, type CSSProperties, type FormEvent } from "react";
import { Reading, sourcesOf, type Source } from "./books/books";
import { Formula, Text, Theory } from "./Formula";
import Icon from "./Icon";
import { Trying } from "./labs";
import { check, load, type Group, type Task } from "./lessons";
import Key, { Skin } from "./Key";
import { code } from "./lang";
import { sections } from "./sections";

const names = ["База", "Теория", "Разбор", "Задачи"];

export const Steps = ({ task }: { task: Task }) => (
  <ol>
    {task.steps.map((step) => (
      <li key={step}>
        <Text line={step} />
      </li>
    ))}
  </ol>
);

function Practice({ task, hint, onSolved }: { task: Task; hint: string; onSolved: () => void }) {
  const { answer, unit, wrong, text } = task;
  const [entry, setEntry] = useState("");
  const [reply, setReply] = useState<string>();
  const solved = reply === "";
  // The place of the right choice differs from task to task.
  const place = text.length % (wrong.length + 1);
  const choices = [...wrong.slice(0, place), answer, ...wrong.slice(place)];

  function answerWith(value: string) {
    const reply = wrong.length ? (value === answer ? "" : "Пока не так, попробуй ещё раз") : check(answer, value);
    setEntry(value);
    setReply(reply);
    if (!reply) onSolved();
  }
  function submit(e: FormEvent) {
    e.preventDefault();
    if (entry.trim()) answerWith(entry);
  }

  return (
    <form className="task" onSubmit={submit}>
      <Text line={text} />
      {wrong.length ? (
        <div className="choices">
          {choices.map((choice) => (
            <Key key={choice} type="button" disabled={solved} aria-pressed={entry === choice} onClick={() => answerWith(choice)}>
              <Text line={choice} />
            </Key>
          ))}
        </div>
      ) : (
        <div className="entry">
          <input value={entry} readOnly={solved} aria-label="Ответ" placeholder="Ответ" inputMode="decimal" autoComplete="off" maxLength={20} onChange={(e) => [setEntry(e.target.value), setReply(undefined)]} />
          {unit}
          <Key disabled={solved || !entry.trim()}>
            Проверить
          </Key>
        </div>
      )}
      <p className={solved ? "reply right" : "reply"} role="status">
        {solved ? "Верно!" : reply}
      </p>
      <details>
        <summary>Подсказка</summary>
        <Theory line={hint} />
      </details>
      <details>
        <summary>Решение</summary>
        <Steps task={task} />
      </details>
    </form>
  );
}

// "a = b" stands in two columns. A chain or a list of formulas takes the whole row.
function pair(formula: string) {
  const sides = formula.split(" = ");
  return sides.length === 2 && !/\\q?quad/.test(formula) ? sides : [formula];
}

// The formulas of the lesson. Where the two sides do not fit side by side, the result goes under the expression.
function Table({ groups }: { groups: Group[] }) {
  const ref = useRef<HTMLTableElement>(null);
  useLayoutEffect(() => {
    const table = ref.current!;
    const fit = () => {
      const rows = [...table.querySelectorAll("tr.pair")];
      rows.forEach((row) => row.classList.remove("stacked"));
      const long = rows.filter((row) => [...row.querySelectorAll(".formula")].some((x) => x.scrollWidth > x.clientWidth + 1));
      long.forEach((row) => row.classList.add("stacked"));
    };
    let width = 0;
    const observer = new ResizeObserver(() => {
      if (table.clientWidth !== width) fit();
      width = table.clientWidth;
    });
    observer.observe(table);
    return () => observer.disconnect();
  }, []);
  return (
    <table ref={ref}>
      <caption>Таблица формул</caption>
      <thead>
        <tr>
          <th scope="col">Выражение</th>
          <th scope="col">Результат</th>
        </tr>
      </thead>
      {groups.map(({ name, rows }) => (
        <tbody key={name}>
          <tr>
            <th scope="rowgroup" colSpan={2}>
              {name}
            </th>
          </tr>
          {rows.map(([formula, meaning]) => {
            const [left, right] = pair(formula);
            return (
              <tr key={formula} className={right ? "pair" : ""}>
                {right && (
                  <td>
                    <Formula text={left} block />
                  </td>
                )}
                <td colSpan={right ? 1 : 2}>
                  {right && <i>=</i>}
                  <Formula text={right ?? left} block />
                  {meaning && <Text line={meaning} />}
                </td>
              </tr>
            );
          })}
        </tbody>
      ))}
    </table>
  );
}

// The pages of the books on which the tab stands.
export function Originals({ name, list }: { name: string; list: Source[] }) {
  const read = useContext(Reading);
  if (!list.length) return null;
  return (
    <div className="originals">
      <small>
        <Icon name="books" />
        {name} · PDF · {code.toUpperCase()}
      </small>
      {list.map((place) => {
        const sign = ({ theory: "book", examples: "note", tasks: "note", answers: "check" } as const)[place.kind];
        return (
          <button key={place.book + place.kind + place.page} aria-haspopup="dialog" onClick={() => read(place)}>
            <i className="drop">
              <Icon name={sign} />
            </i>
            <span>
              {place.kind === "theory" && "Открыть оригинал · "}
              {place.heading}
            </span>
            <small>с. {place.label}</small>
            <Icon name="open" />
          </button>
        );
      })}
    </div>
  );
}

const Heading = ({ tab, children }: { tab: number; children: string }) => (
  <header>
    <small>0{tab + 1}</small>
    <h2>{names[tab]}</h2>
    <small>{children}</small>
  </header>
);

type Props = { path: string; hue: string; onOpen: (path: string, aside?: boolean) => void; onClose: () => void };

// The path of a topic: section/part/number.
function find(path: string) {
  const [section, part, number] = path.split("/");
  const { topics } = sections.find((s) => s.path === `/${section}`)!.parts.find((p) => p.path === part)!;
  return { section, part, topics, number: Number(number), key: `${part}/${number}` };
}

// What to know before the topic: the topic that leads to it.
function Base({ path, onOpen }: { path: string; onOpen: (path: string) => void }) {
  const { section, topics, number, key } = find(path);
  const { theory } = use(load(section))[key];
  const law = theory.find((line) => line.startsWith("$ "));
  return (
    <>
      <p>Эта тема опирается на другую. Проверь, что помнишь главное из неё.</p>
      <Theory line={theory[0]} />
      {law && <Theory line={law} />}
      <Key onClick={() => onOpen(`/${path}`)}>
        Повторить: {topics[number - 1]}
      </Key>
    </>
  );
}

export default function Lesson({ path, hue, onOpen, onClose }: Props) {
  const { section, part, topics, number, key } = find(path);
  const { base, theory, note, source, table, more, tasks } = use(load(section))[key];
  const [tab, setTab] = useState(0);
  const [solved, setSolved] = useState<number[]>([]);
  const trying = useContext(Trying);
  const study = useRef<HTMLDivElement>(null);
  const [example, ...practice] = tasks;
  const before = base || `${section}/${part}/${number - 1}`;
  const hint = theory.find((line) => line.startsWith("$ ")) ?? theory[0];
  const sources = sourcesOf(section, part, source);
  const only = (...kinds: Source["kind"][]) => sources.filter((s) => kinds.includes(s.kind));
  const turn = (path: string) => onOpen(path, true);

  function show(tab: number) {
    setTab(tab);
    study.current?.scrollTo(0, 0);
  }
  function next() {
    if (tab < 3) show(tab + 1);
    else if (number < topics.length) turn(`/${section}/${part}/${number + 1}`);
    else onClose();
  }

  return (
    <div className="lesson" style={{ "--hue": hue } as CSSProperties}>
      <div className="hull">
        <s className="coat" />
        <s className="neck" />
        <s className="sheet" />
        {names.map((name, i) => (
          <s key={name} className={i === tab ? "bump on" : "bump"} style={{ "--i": i } as CSSProperties} />
        ))}
      </div>
      <div className="tabs" role="tablist">
        {names.map((name, i) => (
          <button key={name} role="tab" aria-selected={i === tab} onClick={() => show(i)}>
            {name}
          </button>
        ))}
      </div>
      <div ref={study} className="study" role="tabpanel" aria-label={names[tab]} tabIndex={0}>
        <Heading tab={tab}>{`Урок ${number} из ${topics.length}${tab === 3 ? ` · решено ${solved.length} из ${practice.length}` : ""}`}</Heading>
        <Key className="main visual" aria-haspopup="dialog" onClick={() => trying(path)}>
          <Icon name="flask" />
          Визуализация
        </Key>
        <section hidden={tab !== 0}>{before.includes("/") ? <Base path={before} onOpen={turn} /> : <Text line={before} />}</section>
        <section hidden={tab !== 1}>
          {theory.map((line) => (
            <Theory key={line} line={line} />
          ))}
          <aside>
            <small>
              <Icon name="bulb" />
              На что обратить внимание
            </small>
            <Text line={note} />
          </aside>
          {table.length > 0 && <Table groups={table} />}
          {more.map(({ ask, lines }) => (
            <details key={ask} className="more">
              <summary className="key">
                <Icon name="down" />
                {ask}
                <Skin />
              </summary>
              {lines.map((line) => (
                <Text key={line} line={line} />
              ))}
            </details>
          ))}
          <Originals name="Оригинал" list={only("theory")} />
        </section>
        <section hidden={tab !== 2}>
          <Text line={example.text} />
          <Steps task={example} />
          <p className="answer">
            <b>Ответ</b> {`${example.answer.replace("-", "−")} ${example.unit}`}
          </p>
          <Originals name="Разборы в книге" list={only("examples")} />
        </section>
        <section hidden={tab !== 3}>
          {practice.map((task, i) => (
            <Practice key={task.text} task={task} hint={hint} onSolved={() => setSolved((s) => [...new Set([...s, i])])} />
          ))}
          <Originals name="Задачи и ответы" list={only("tasks", "answers")} />
        </section>
        <Key className="next main" onClick={next}>
          {tab === 1 ? "Разбор задачи" : tab < 3 ? names[tab + 1] : number < topics.length ? topics[number] : "К урокам"} →
        </Key>
      </div>
    </div>
  );
}
