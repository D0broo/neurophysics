import { blue, cos, floor, gold, light, list, red, sin, sqrt, steel, tau, white, type Pen, type Point, type Solid } from "./kit";

export const proton = red;
export const neutron = "#8fb4d8";
// Places of A balls of the size 1 that are pressed together, the middle is in zero.
const packs = new Map<number, Solid[]>();
export function pack(A: number) {
  let p = packs.get(A);
  if (p) return p;
  p = list(A, (i): Solid => {
    const h = 1 - 2 * ((i * 0.7548777 + 0.3) % 1);
    const a = i * 0.5698403 * tau;
    const q = 1.3 * Math.cbrt(i + 0.5);
    return [cos(a) * sqrt(1 - h * h) * q, h * q, sin(a) * sqrt(1 - h * h) * q];
  });
  for (let k = 0; k < 70; k++) {
    for (const a of p) for (let j = 0; j < 3; j++) a[j] *= 0.97;
    p.forEach((a, i) => {
      for (let j = 0; j < i; j++) {
        const b = p![j];
        const d = [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
        const r = Math.hypot(...d) || 0.01;
        if (r < 1.7) for (let n = 0; n < 3; n++) { const w = (d[n] / r) * (1.7 - r) * 0.5; a[n] += w; b[n] -= w; }
      }
    });
  }
  packs.set(A, p);
  return p;
}
// Every i-th of A is a proton so that they are mixed evenly.
export const isProton = (i: number, Z: number, A: number) => floor((((i * 7919) % A) * Z) / A + Z / A) > floor((((i * 7919) % A) * Z) / A);
// A nucleus of Z protons and N neutrons that turns slowly.
export function nucleus(g: Pen, x: number, y: number, Z: number, N: number, r: number, t: number) {
  const A = Z + N;
  if (!A) return;
  const [c, s] = [cos(t * 0.35), sin(t * 0.35)];
  pack(A)
    .map(([a, b, d], i) => ({ x: a * c + d * s, y: b, z: d * c - a * s, p: isProton(i, Z, A) }))
    .sort((a, b) => a.z - b.z)
    .forEach((q) => g.ball(x + q.x * r, y + q.y * r, r, q.p ? proton : neutron));
}
export const nuclearSize = (A: number, r: number) => (A < 2 ? r : r * 0.95 * Math.cbrt(A) + r * 0.6);
export const electron = (g: Pen, x: number, y: number, r = 8) => g.ball(x, y, r, blue);
// A piece of light: a short wave that flies along (dx, dy).
export function photon(g: Pen, x: number, y: number, dx: number, dy: number, color: string, wave = 14, long = 60, width = 3.5) {
  const n = Math.max(12, floor(long / 2.5));
  g.line(list(n + 1, (i): Point => {
    const q = (i / n - 0.5) * long;
    const h = sin((q / wave) * tau) * 8 * cos((q / long) * Math.PI);
    return [x + dx * q - dy * h, y + dy * q + dx * h];
  }), color, width);
}
// The colour of light with this wave, or a stand-in for the rays that the eye cannot see.
export const shade = (nm: number) => (nm < 380 ? "#b07cff" : nm > 760 ? "#c0392b" : light(nm));
export const kind = (nm: number) => (nm < 10 ? "рентген" : nm < 380 ? "ультрафиолет" : nm <= 760 ? "видимый свет" : "инфракрасный");
export const metals: [string, number, string][] = [["Цезий", 1.9, gold], ["Натрий", 2.3, "#d8dde2"], ["Цинк", 4.3, steel], ["Платина", 5.3, white]];
