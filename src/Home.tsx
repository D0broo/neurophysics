import { useLayoutEffect, type CSSProperties, type MouseEvent, type RefObject } from "react";
import Key from "./Key";
import type { Seat } from "./orb/arms";
import { sections } from "./sections";

// Where the names hang around the orb, in the order of the sections: the side and the row.
export const seats = [
  [-1, -1],
  [1, -1],
  [1, 0],
  [1, 1],
  [-1, 1],
  [-1, 0],
];

type Props = {
  state: string;
  floating: RefObject<HTMLDivElement | null>;
  onLay: (seats: Seat[], portrait: boolean) => void;
  onCall: (section: number) => void;
  onOpen: (path: string) => void;
  onMenu: () => void;
  onJoin: () => void;
};

export default function Home({ state, floating, onLay, onCall, onOpen, onMenu, onJoin }: Props) {
  // Tells the slime where the names are, in the units of the scene.
  useLayoutEffect(() => {
    const box = floating.current!;
    const measure = () => {
      const { offsetWidth: w, offsetHeight: h } = box;
      const portrait = h > w;
      const scale = Math.min(w, h, Math.max(w, h) / 1.4) / 3.1;
      const lift = portrait ? 0.6 : 0;
      const text = document.createRange();
      const list = [...box.querySelectorAll("strong")].map((name, i) => {
        text.selectNodeContents(name);
        const { left, top, width, height } = text.getBoundingClientRect();
        const { x, y } = new DOMMatrix(getComputedStyle(name.parentElement!).transform).transformPoint();
        const em = parseFloat(getComputedStyle(name).fontSize);
        return {
          x: (left + width / 2 - x - w / 2) / scale,
          y: (h / 2 - top - height / 2 + y) / scale - lift,
          wide: (width / 2 + em * 0.7) / scale,
          high: (height / 2 + em * 0.42) / scale,
          from: portrait ? i - 2 : -1,
        };
      });
      onLay(list, portrait);
    };
    const observer = new ResizeObserver(measure);
    observer.observe(box);
    void document.fonts.ready.then(measure);
    return () => observer.disconnect();
  }, [floating, onLay]);

  function follow(e: MouseEvent, path: string) {
    if (e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    onOpen(path);
  }

  return (
    <div className={`home ${state}`} inert={state === "gone"}>
      <div ref={floating} className="calls" inert={state !== "whole"}>
        {sections.map(({ name, path, hue, parts }, i) => (
          <a
            key={path}
            href={path}
            className={seats[i][0] < 0 ? "left" : "right"}
            style={{ "--hue": hue, "--row": seats[i][1] } as CSSProperties}
            onClick={(e) => follow(e, path)}
            onPointerEnter={() => onCall(i)}
            onPointerLeave={() => onCall(-1)}
            onFocus={() => onCall(i)}
            onBlur={() => onCall(-1)}
          >
            <small>0{i + 1} / раздел</small>
            <strong>{name}</strong>
            <span>
              {parts[0].name} · {parts[1].name}
            </span>
          </a>
        ))}
      </div>
      <footer>
        <p>{state === "apart" ? "Нажми на любой шар" : "Тяни, чтобы крутить. Нажми, чтобы раскрыть"}</p>
        <Key className="main" onClick={onMenu}>
          Все темы
        </Key>
        <Key className="join" onClick={onJoin}>
          Собрать шар
        </Key>
      </footer>
    </div>
  );
}
