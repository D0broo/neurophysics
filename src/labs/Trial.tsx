import { type CSSProperties } from "react";
import Dialog from "../Dialog";
import Icon from "../Icon";
import Key from "../Key";
import { sections } from "../sections";
import Stage from "./Stage";

// Where a lesson stands: its section, part and name.
export function lessonOf(path: string) {
  const [section, part, number] = path.replace(/^\//, "").split("/");
  const home = sections.find((s) => s.path === `/${section}`)!;
  const place = home.parts.findIndex((p) => p.path === part);
  return { section: home, part: home.parts[place], name: home.parts[place].topics[Number(number) - 1], hue: home.hues[place % home.hues.length] };
}

const order = sections.flatMap((s) => s.parts.flatMap((p) => p.topics.map((_, i) => `${s.path}/${p.path}/${i + 1}`)));

type Props = { path: string; onMove?: (path: string) => void; onOpen?: (path: string) => void; onClose: () => void };

// The experiment of a lesson in a window. In the laboratory it also leads to its neighbours and to the lesson.
export default function Trial({ path, onMove, onOpen, onClose }: Props) {
  const { name, hue } = lessonOf(path);
  const at = order.indexOf(path);
  const tools = onMove && onOpen && (
    <>
      <Key aria-label="Предыдущий опыт" disabled={!at} onClick={() => onMove(order[at - 1])}>
        <Icon name="left" />
      </Key>
      <Key aria-label="Следующий опыт" disabled={at === order.length - 1} onClick={() => onMove(order[at + 1])}>
        <Icon name="right" />
      </Key>
      <Key onClick={() => onOpen(path)}>
        <Icon name="book" />
        <span>К уроку</span>
      </Key>
    </>
  );
  return (
    <Dialog title={name} className="trial" tools={tools} onClose={onClose}>
      <div className="stage-box" style={{ "--hue": hue } as CSSProperties}>
        <Stage key={path} path={path} hue={hue} />
      </div>
    </Dialog>
  );
}
