import { abs, blend, clamp, fade, glass, hypot, light, list, max, min, mix, sin, sqrt, steel, tau, white, type Pen, type Point } from "./kit";

// Snell's law: the direction (dx, dy) meets a surface with the normal (nx, ny). Undefined means full reflection.
export function bend([dx, dy]: Point, [nx, ny]: Point, n: number): Point | undefined {
  const c = dx * nx + dy * ny;
  const s = Math.sign(c) || 1;
  const k = 1 - (1 - c * c) / (n * n);
  if (k < 0) return;
  const m = s * sqrt(k) - c / n;
  return [dx / n + nx * m, dy / n + ny * m];
}
export const bounceOff = ([dx, dy]: Point, [nx, ny]: Point): Point => {
  const c = 2 * (dx * nx + dy * ny);
  return [dx - c * nx, dy - c * ny];
};
const rgb = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255);
const hues = list(39, (i) => rgb(light(380 + i * 10)));
const whole = hues.reduce((a, b) => a.map((x, i) => x + b[i]), [0, 0, 0]);
// The colour that an eye sees when every wavelength comes with its own strength.
export function mixLight(power: (nm: number) => number, k = 1) {
  const sum = [0, 0, 0];
  hues.forEach((c, i) => { const p = power(380 + i * 10); c.forEach((x, j) => (sum[j] += x * p)); });
  return `#${sum.map((x, j) => Math.round(clamp((x / whole[j]) * k) ** 0.75 * 255).toString(16).padStart(2, "0")).join("")}`;
}
// A strip of a spectrum, violet on the left.
export function strip(g: Pen, x: number, y: number, w: number, h: number, power: (nm: number) => number, from = 380, to = 760) {
  const step = 2;
  for (let i = 0; i < w; i += step) {
    const nm = mix(from, to, i / w);
    g.c.fillStyle = blend("#030506", light(nm), clamp(power(nm)));
    g.c.fillRect(x + i, y, step + 0.6, h);
  }
  g.line([[x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y]], "#ffffff50", 2);
}
export const line = (nm: number, at: number, wide = 1.6) => Math.exp(-(((nm - at) / wide) ** 2));
export const gases: Record<string, [number, number][]> = {
  ["водород"]: [[410, 0.45], [434, 0.6], [486, 0.85], [656, 1]],
  ["гелий"]: [[447, 0.6], [471, 0.35], [492, 0.4], [502, 0.7], [588, 1], [668, 0.75], [707, 0.4]],
  ["натрий"]: [[569, 0.2], [589, 1], [616, 0.2]],
  ["ртуть"]: [[405, 0.6], [436, 0.9], [546, 1], [577, 0.7], [579, 0.7]],
  ["неон"]: [[540, 0.35], [585, 0.9], [597, 0.4], [609, 0.6], [614, 0.8], [622, 0.5], [633, 0.7], [640, 1], [651, 0.7], [660, 0.5], [693, 0.5], [703, 0.8]],
};
export const glows: Record<string, string> = { ["водород"]: "#ff6fb0", ["гелий"]: "#ffd0a0", ["натрий"]: "#ffb52e", ["ртуть"]: "#b8d4ff", ["неон"]: "#ff5a2a" };
export const linesOf = (all: [number, number][]) => (nm: number) => min(1, all.reduce((s, [at, k]) => s + k * line(nm, at), 0));
// A candle that stands on y, or hangs when h is negative.
export function candle(g: Pen, x: number, y: number, h: number, t: number, seen = 1, color = "#e9e2d0") {
  if (abs(h) < 3) return;
  const { c } = g;
  c.save();
  c.globalAlpha *= seen;
  const s = Math.sign(h);
  const w = clamp(abs(h) * 0.16, 3, 26);
  const body = h * 0.66;
  g.area([[x - w / 2, y], [x + w / 2, y], [x + w / 2, y - body], [x - w / 2, y - body]], color, "", 0);
  const flick = 1 + 0.06 * sin(t * 9);
  g.shine(x, y - h * 0.82, abs(h) * 0.42, "#ffb14a", 0.9);
  c.beginPath();
  c.moveTo(x, y - h * flick);
  c.quadraticCurveTo(x + w * 0.95, y - h * 0.74, x, y - body - s);
  c.quadraticCurveTo(x - w * 0.95, y - h * 0.74, x, y - h * flick);
  c.fillStyle = "#ffe08a";
  c.fill();
  c.restore();
}
// The two faces of a lens: how much each of them bulges at the height q from -1 to 1.
export function lens(g: Pen, x: number, y: number, h: number, left: number, right: number, thick = 8) {
  const edge = max(thick, -left - right + thick);
  const face = (k: number, q: number) => k * (1 - q * q);
  const side = (k: number, s: number) => list(25, (i): Point => { const q = i / 12 - 1; return [x + s * (edge / 2 + face(k, q)), y + q * h]; });
  const all = [...side(left, -1), ...side(right, 1).reverse()];
  const { c } = g;
  g.path(all, true);
  const fill = c.createLinearGradient(x - 40, 0, x + 40, 0);
  fill.addColorStop(0, "#dff8ff60");
  fill.addColorStop(0.5, "#7fd4ff30");
  fill.addColorStop(1, "#dff8ff60");
  c.fillStyle = fill;
  c.fill();
  c.strokeStyle = fade(glass, 0.9);
  c.lineWidth = 3;
  c.stroke();
}
export function axis(g: Pen, y: number, x: number, F: number, names = ["F", "F"]) {
  g.line([[0, y], [1000, y]], "#ffffff50", 2, [12, 8]);
  if (!Number.isFinite(F)) return;
  [-1, 1].forEach((s, i) => { g.disc(x + s * F, y, 6, white); g.text(names[i], x + s * F, y + 26, white, 20); });
}
export const screen = (g: Pen, x: number, y: number, h: number) => g.box(x, y, 12, h, steel, 0, "", 3);
export const far = (x: number, y: number, dx: number, dy: number, to: number): Point => [x + dx * to, y + dy * to];
export const unit = (x: number, y: number): Point => { const r = hypot(x, y) || 1; return [x / r, y / r]; };
export const turn = tau;
