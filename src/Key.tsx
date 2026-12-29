import { useId, useLayoutEffect, useRef, type ComponentPropsWithoutRef } from "react";
import { calm } from "./prefs";

const count = 15;
const clamp = (v: number, low: number, high: number) => Math.max(low, Math.min(high, v));

// A row of springs tied to each other: the surface of the slime.
function createSurface() {
  const y = new Float32Array(count);
  const speed = new Float32Array(count);
  const bell = (i: number, at: number, wide: number) => Math.exp(-(((i / (count - 1) - at) / wide) ** 2));
  return {
    y,
    push(at: number, wide: number, power: number) {
      for (let i = 0; i < count; i++) speed[i] = clamp(speed[i] + power * bell(i, at, wide), -5, 5);
    },
    // Returns how fast it still moves.
    step(at: number, wide: number, pull: number, force: number, dt: number) {
      for (let i = 0; i < count; i++) {
        const tension = (y[i - 1] ?? y[i]) + (y[i + 1] ?? y[i]) - 2 * y[i];
        speed[i] += ((pull * bell(i, at, wide) - y[i]) * force + tension * 0.19 - speed[i] * 0.2) * dt;
      }
      let most = 0;
      for (let i = 0; i < count; i++) {
        y[i] += speed[i] * dt;
        most = Math.max(most, Math.abs(speed[i]));
      }
      return most;
    },
  };
}

// A smooth line through points at equal distances.
function curve(from: number, to: number, at: (i: number) => number) {
  const last = count - 1;
  const dx = (to - from) / last;
  let path = "";
  for (let i = 0; i < last; i++) {
    const [a, b] = [at(i), at(i + 1)];
    const x = from + dx * i;
    path += `C${x + dx / 3} ${a + (b - at(Math.max(i - 1, 0))) / 6} ${x + (dx * 2) / 3} ${b - (at(Math.min(i + 2, last)) - a) / 6} ${x + dx} ${b}`;
  }
  return path;
}

// The body of a key as in NeuroLearn: steps of pixels above, a round belly below and slime that splashes inside.
export function Skin() {
  const id = useId();
  const ref = useRef<SVGSVGElement>(null);
  useLayoutEffect(() => {
    const svg = ref.current!;
    const key = svg.parentElement!;
    const [face, back, front] = svg.querySelectorAll("path");
    const inside = createSurface();
    const belly = createSurface();
    let [w, h, x, y, frame, last] = [0, 0, 0.5, 0.5, 0, 0];
    let over = false;
    let down = false;

    function draw() {
      const r = Math.min(w * 0.41, h * 0.38);
      const step = Math.max(3, Math.round(h / 13));
      const top = `M0 ${2 * step}H${step}V${step}H${2 * step}V0H${w - 2 * step}V${step}H${w - step}V${2 * step}H${w}`;
      const low = (i: number) => h + clamp(belly.y[count - 1 - i], -h * 0.13, 9);
      const foot = `V${h - r}Q${w} ${low(0)} ${w - r} ${low(0)}${curve(w - r, r, low)}Q0 ${low(count - 1)} 0 ${h - r}`;
      const wave = (second: boolean) => {
        const level = (i: number) =>
          clamp(h * (second ? 0.74 : 0.8) + h * 0.045 * Math.sin((i / (count - 1)) * (w < 70 ? 4.7 : 6.5) + (second ? 2.45 : 0.1)) + (second ? belly.y[i] * 0.9 : inside.y[i]), h * 0.24, h * 0.92);
        return `M0 ${level(0)}${curve(0, w, level)}${foot}Z`;
      };
      face.setAttribute("d", `${top}${foot}Z`);
      back.setAttribute("d", wave(true));
      front.setAttribute("d", wave(false));
    }
    function tick(now: number) {
      const dt = clamp((now - last) / 16.67, 0.2, 1.2);
      last = now;
      const wide = clamp(34 / w, 0.115, 0.39);
      const a = inside.step(x, wide, down ? h * 0.1 : over ? -h * (0.1 + 0.13 * (1 - y)) : 0, 0.125, dt);
      const b = belly.step(x, wide * 1.25, down ? -2.5 : over ? 3 + 3 * y : 0, 0.076, dt);
      draw();
      frame = Math.max(a, b) > 0.015 ? requestAnimationFrame(tick) : 0;
    }
    function hit(power: number) {
      if (calm() || !w) return;
      const wide = clamp(28 / w, 0.12, 0.42);
      inside.push(x, wide, power);
      belly.push(x, wide * 1.25, -power * 0.6);
      if (!frame) frame = requestAnimationFrame(tick);
    }
    function move(e: PointerEvent) {
      const box = svg.getBoundingClientRect();
      const [nx, ny] = [clamp((e.clientX - box.x) / box.width, 0, 1), clamp((e.clientY - box.y) / box.height, 0, 1)];
      const power = over ? clamp((ny - y) * h * 0.11 - Math.abs(nx - x) * w * 0.033, -2, 2) : -h * 0.07;
      [x, y, over] = [nx, ny, true];
      hit(power);
    }
    const press = () => ((down = true), hit(h * 0.09));
    const lift = () => ((down = false), hit(-h * 0.07));
    const leave = () => ((over = down = false), hit(1.7));

    const observer = new ResizeObserver(() => {
      [w, h] = [svg.clientWidth, svg.clientHeight];
      if (w) draw();
    });
    observer.observe(svg);
    const stop = new AbortController();
    const { signal } = stop;
    key.addEventListener("pointerenter", move, { signal });
    key.addEventListener("pointermove", move, { signal });
    key.addEventListener("pointerdown", press, { signal });
    key.addEventListener("pointerup", lift, { signal });
    key.addEventListener("pointerleave", leave, { signal });
    return () => {
      observer.disconnect();
      stop.abort();
      cancelAnimationFrame(frame);
    };
  }, []);
  return (
    <svg ref={ref} className="skin" aria-hidden>
      <linearGradient id={id} x2="0.88" y2="0.56">
        <stop stopColor="var(--surf, var(--water))" />
        <stop offset="0.58" stopColor="var(--water)" />
        <stop offset="1" stopColor="var(--deep, var(--water))" />
      </linearGradient>
      <path className="face" />
      <path className="foam" />
      <path className="water" fill={`url(#${id})`} />
    </svg>
  );
}

type Props = (ComponentPropsWithoutRef<"button"> & { href?: undefined }) | (ComponentPropsWithoutRef<"a"> & { href: string });

// Every button of the site. With an address it is a link.
export default function Key({ className = "", children, ...props }: Props) {
  const inner = (
    <>
      {children}
      <Skin />
    </>
  );
  const name = `key ${className}`;
  return props.href === undefined ? (
    <button {...props} className={name}>
      {inner}
    </button>
  ) : (
    <a {...props} className={name}>
      {inner}
    </a>
  );
}
