import { useEffect, useRef, type PointerEvent, type RefObject } from "react";
import Names from "./Names";
import { createStage, half, type Motion, type Refs, type Web } from "./stage";

type Props = { motion: Motion; covered: boolean; here: number; part: number; topic: number; hot: number; labels: Refs["labels"]; floating: RefObject<HTMLDivElement | null>; onPhase: Refs["onPhase"]; onOpen: (section: number) => void };

export default function Orb({ motion, covered, here, part, topic, hot, labels, floating, onPhase, onOpen }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const names = useRef<HTMLDivElement>(null);
  const wet = useRef<HTMLCanvasElement>(null);
  const net = useRef<HTMLCanvasElement>(null);
  const web = useRef<Web>(null);
  // The side of the screen that now fits 2 * half scene units.
  const view = useRef(1);
  const hidden = useRef(covered);
  useEffect(() => {
    hidden.current = covered;
  }, [covered]);
  useEffect(() => {
    const slime = canvas.current!;
    const start = () => createStage(motion, { canvas: slime, net: net.current!, names: names.current!, wet: wet.current!, floating: floating.current! }, { labels, view, web, covered: hidden, onPhase });
    let stop = start();
    // The card may take the picture away, for example when its driver restarts.
    const lose = (e: Event) => (e.preventDefault(), stop());
    const restore = () => (stop = start());
    slime.addEventListener("webglcontextlost", lose);
    slime.addEventListener("webglcontextrestored", restore);
    return () => {
      stop();
      slime.removeEventListener("webglcontextlost", lose);
      slime.removeEventListener("webglcontextrestored", restore);
    };
  }, [motion, labels, floating, onPhase]);
  useEffect(() => motion.enter(here, part, topic >= 0), [motion, here, part, topic]);
  useEffect(() => motion.hold(hot), [motion, hot]);
  const last = useRef([0, 0]);
  const start = useRef({ x: 0, y: 0, spot: [0, 0] });

  // The place under the pointer in scene units. A name counts as the middle of its ball.
  function locate(e: PointerEvent<HTMLDivElement>) {
    const named = motion.spots[[...names.current!.children].findIndex((n) => n.contains(e.target as Node))];
    if (named) return [named.x, named.y];
    const { left, top, width, height } = e.currentTarget.getBoundingClientRect();
    const scale = (2 * half) / view.current;
    return [(e.clientX - left - width / 2) * scale, (top + height / 2 - e.clientY) * scale - motion.dive.lift];
  }
  function press(e: PointerEvent<HTMLDivElement>) {
    if (!e.isPrimary || e.button) return;
    const spot = locate(e);
    motion.point(spot[0], spot[1]);
    e.currentTarget.setPointerCapture(e.pointerId);
    last.current = [e.clientX, e.clientY];
    start.current = { x: e.clientX, y: e.clientY, spot };
    if (here >= 0 || !motion.over(spot[0], spot[1])) web.current?.press(e.clientX, e.clientY);
    else motion.grab();
  }
  function move(e: PointerEvent<HTMLDivElement>) {
    if (!e.isPrimary) return;
    const [x, y] = locate(e);
    motion.point(x, y);
    const over = here < 0 && motion.over(x, y);
    web.current?.point(e.clientX, e.clientY, !over);
    if (!e.buttons) e.currentTarget.style.cursor = !over ? "default" : motion.whole() ? "" : "pointer";
    const turn = (2 * Math.PI * 0.72) / e.currentTarget.clientHeight;
    motion.pull((e.clientX - last.current[0]) * turn, (e.clientY - last.current[1]) * turn);
    last.current = [e.clientX, e.clientY];
  }
  function lift(e: PointerEvent<HTMLDivElement>) {
    const { x, y, spot } = start.current;
    web.current?.release();
    if (!e.isPrimary || e.button || Math.hypot(e.clientX - x, e.clientY - y) > 5 || here >= 0) return;
    const ball = motion.at(spot[0], spot[1]);
    if (ball >= 0) onOpen(ball);
    else if (motion.whole()) motion.tap(spot[0], spot[1]);
  }

  return (
    <div
      className={here < 0 ? "orb" : "orb away"}
      onPointerDown={press}
      onPointerUp={lift}
      onPointerMove={move}
      onPointerLeave={() => motion.point(Infinity, 0)}
      onLostPointerCapture={() => {
        motion.release();
        web.current?.release();
      }}
    >
      <canvas ref={canvas} />
      <canvas ref={net} className="net" />
      <Names ref={names} onLay={motion.arms.layUnder} />
      <canvas ref={wet} className="drips" />
    </div>
  );
}
