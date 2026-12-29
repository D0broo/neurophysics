import { chance, cos, fade, glass, list, max, min, Pen, sin, sqrt, steel, tau, warm } from "./kit";

// Molecules live in a box from 0 to 1, so a piston only stretches the picture. The mean square of their speed is 1.
export type Molecule = { x: number; y: number; u: number; v: number; hit: number };
const bell = () => sqrt(-2 * Math.log(1 - Math.random())) * cos(tau * Math.random());
export const makeGas = (n: number): Molecule[] => list(n, () => ({ x: Math.random(), y: Math.random(), u: bell() / Math.SQRT2, v: bell() / Math.SQRT2, hit: 0 }));

// Moves everything and returns how hard the walls were hit. The speed is in points per second, w and h are the box.
export function moveGas(gas: Molecule[], w: number, h: number, speed: number, dt: number) {
  let push = 0;
  for (const m of gas) {
    m.x += (m.u * speed * dt) / w;
    m.y += (m.v * speed * dt) / h;
    m.hit = max(0, m.hit - dt * 5);
    if (m.x < 0 || m.x > 1) {
      push += Math.abs(m.u);
      m.u = m.x < 0 ? Math.abs(m.u) : -Math.abs(m.u);
      m.x = min(1, max(0, m.x));
      m.hit = 1;
    }
    if (m.y < 0 || m.y > 1) {
      push += Math.abs(m.v);
      m.v = m.y < 0 ? Math.abs(m.v) : -Math.abs(m.v);
      m.y = min(1, max(0, m.y));
      m.hit = 1;
    }
  }
  return push;
}
export function drawGas(g: Pen, gas: Molecule[], x: number, y: number, w: number, h: number, r: number, color: string | ((m: Molecule) => string)) {
  for (const m of gas) {
    const [px, py] = [x + r + m.x * (w - 2 * r), y + r + m.y * (h - 2 * r)];
    const paint = typeof color === "string" ? color : color(m);
    if (m.hit > 0) g.shine(px, py, r * 4, paint, m.hit);
    g.ball(px, py, r, paint);
  }
}
// The colour of a speed: slow ones are blue, fast ones are red. Steps keep the pictures of balls few.
export const paceColor = (m: Molecule, k = 1) => warm(min(10, Math.round(sqrt(m.u * m.u + m.v * m.v) * k * 5)) / 10);

// A cylinder with a piston. Returns the height of the lid. The volume goes from 0 to 1 of the tall.
export function cylinder(g: Pen, x: number, bottom: number, w: number, tall: number, volume: number, load = 0, gauge = true) {
  const lid = bottom - tall * volume;
  const top = bottom - tall - 60;
  g.box(x + w / 2, lid - 13, w - 6, 26, steel, 0, "", 4);
  g.box(x + w / 2, lid - 60, 16, 72, steel, 0, "", 3);
  list(load, (i) => g.box(x + w / 2, lid - 106 - i * 26, w * 0.46 - i * 6, 24, "#7d8794", 0, "", 4));
  g.line([[x, top], [x, bottom], [x + w, bottom], [x + w, top]], fade(glass, 0.25), 14);
  g.line([[x, top], [x, bottom], [x + w, bottom], [x + w, top]], glass, 5);
  if (gauge) list(9, (i) => g.line([[x - 8, bottom - (tall * i) / 8], [x - 18, bottom - (tall * i) / 8]], "#ffffff70", 2));
  return lid;
}
export const wiggle = (i: number, t: number, k: number) => [sin(t * 21 + i * 7.3) * k * chance(i), cos(t * 24 + i * 3.1) * k * chance(i + 9)];
