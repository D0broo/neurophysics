import { useContext, useState, type CSSProperties, type MouseEvent } from "react";
import { hasBooks, placeOf, Reading } from "./books/books";
import Dialog from "./Dialog";
import Icon from "./Icon";
import Key from "./Key";
import { sections } from "./sections";

type Props = { here: number; part: number; onOpen: (path: string) => void; onSearch: () => void; onClose: () => void };

export default function Contents({ here, part, onOpen, onSearch, onClose }: Props) {
  const [tab, setTab] = useState(Math.max(0, here));
  const [chosen, setChosen] = useState(Math.max(0, part));
  const read = useContext(Reading);
  const { path, parts, hue } = sections[tab];
  const { name, topics, path: inner } = parts[chosen];
  const address = `${path}/${inner}`;

  function follow(e: MouseEvent, path: string) {
    if (e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    onOpen(path);
  }

  return (
    <Dialog
      title="Оглавление"
      className="menu"
      onClose={onClose}
      tools={
        <>
          {hasBooks && (
            <Key className="wide" aria-label="Материалы" onClick={() => read(placeOf(path.slice(1), inner))}>
              <Icon name="books" />
              <span>Материалы</span>
            </Key>
          )}
          <Key className="wide" aria-label="Поиск" onClick={onSearch}>
            <Icon name="search" />
            <span>Поиск</span>
          </Key>
        </>
      }
    >
      <div className="disciplines">
        {sections.map((s, i) => (
          <Key key={s.path} style={{ "--hue": s.hue } as CSSProperties} aria-pressed={i === tab} onClick={() => [setTab(i), setChosen(0)]}>
            <i className="drop">{i + 1}</i>
            {s.name}
          </Key>
        ))}
      </div>
      <div className="index">
        <div className="rail" style={{ "--hue": hue } as CSSProperties}>
          <div className="meta">
            <small>Темы · {parts.length}</small>
            <a href={path} onClick={(e) => follow(e, path)}>
              <Icon name="orb" />К шару
            </a>
          </div>
          {parts.map((p, i) => (
            <button key={p.path} className="row" aria-pressed={i === chosen} onClick={() => setChosen(i)}>
              <i className="drop">{i + 1}</i>
              <span>{p.name}</span>
              <Icon name="right" />
            </button>
          ))}
        </div>
        <div className="lessons" key={address} style={{ "--hue": hue } as CSSProperties}>
          <div className="meta">
            <div>
              <small>Уроки · {topics.length}</small>
              <h3>{name}</h3>
            </div>
            <Key href={address} aria-label="Схема" onClick={(e) => follow(e, address)}>
              <Icon name="map" />
              <span>Схема</span>
            </Key>
          </div>
          {topics.map((topic, i) => (
            <a key={topic} className="row" href={`${address}/${i + 1}`} aria-current={location.pathname === `${address}/${i + 1}` ? "page" : undefined} onClick={(e) => follow(e, `${address}/${i + 1}`)}>
              <i className="drop">{i + 1}</i>
              <span>{topic}</span>
              <Icon name="right" />
            </a>
          ))}
        </div>
      </div>
    </Dialog>
  );
}
