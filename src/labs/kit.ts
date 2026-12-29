import { code } from "../lang";
// What the pictures of the experiments are drawn with. The field is 1000 by 600.
export type Point = [number, number];
export type Solid = [number, number, number];
export type Knob = [name: string, unit: string, min: number, max: number, step: number, start: number] | [name: string, choices: string[], start: number];
export type Facts = [string, string][];

type State = any;
export type Scene = {
  law: string;
  // What happens and what it is good for.
  what: string;
  use: string;
  // What to try: the name of a button, the values it sets, what to see and why.
  tries: [string, number[], string][];
  knobs: Knob[];
  // The picture can be turned, from these angles.
  view?: Point;
  // Starts from the beginning after every change of a knob.
  again?: boolean;
  // What a picture remembers between frames.
  make?: (v: number[]) => State;
  tone?: (v: number[], t: number, state: State) => [hertz: number, loud: number][]; // what it sounds like
  draw: (g: Pen, v: number[], t: number, s: State) => Facts;
};
// The keys are the numbers of the lessons of a part.
export type Scenes = Record<number, Scene>;

export const red = "#ff6a55";
export const blue = "#4cb9ff";
export const green = "#55ec83";
export const gold = "#ffd23d";
export const violet = "#c07bff";
export const orange = "#ff9a3c";
export const pink = "#ff6fb8";
export const steel = "#b9cbe0";
export const white = "#f4fbff";
export const water = "#2f9dff";
export const glass = "#bfe6ff";
export const copper = "#e08a4f";
export const wood = "#b98552";

export const rad = Math.PI / 180;
export const tau = 2 * Math.PI;
export const { sin, cos, tan, sqrt, abs, min, max, hypot, atan2, exp, floor, round, sign, asin, acos } = Math;
export const clamp = (x: number, low = 0, high = 1) => min(high, max(low, x));
export const mod = (x: number, n: number) => ((x % n) + n) % n;
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;
export const list = <T>(n: number, make: (i: number) => T) => Array.from({ length: max(0, floor(n)) }, (_, i) => make(i));
// Random numbers that are the same every time.
export const chance = (i: number) => abs(sin(i * 12.9898 + 4.1) * 43758.5453) % 1;
// To and fro between 0 and 1.
export const bounce = (x: number) => abs(mod(x, 2) - 1);
export const smooth = (x: number) => clamp(x) ** 2 * (3 - 2 * clamp(x));

const powers = "⁰¹²³⁴⁵⁶⁷⁸⁹";
export function show(x: number, unit = "", digits = 3) {
  const end = unit && (unit === "°" ? unit : ` ${unit}`);
  if (!Number.isFinite(x)) return `∞${end}`;
  const size = abs(x);
  if (size && (size >= 1e6 || size < 1e-3)) {
    const power = floor(Math.log10(size));
    return `${Number((x / 10 ** power).toPrecision(digits)).toLocaleString(code)}·10${power < 0 ? "⁻" : ""}${[...String(abs(power))].map((d) => powers[Number(d)]).join("")}${end}`;
  }
  return `${Number(x.toPrecision(size >= 1000 ? 4 : digits)).toLocaleString(code, { maximumFractionDigits: 6 })}${end}`.replace("-", "−");
}

const parts = (color: string) => [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
export const blend = (a: string, b: string, k: number) => {
  const [x, y] = [parts(a), parts(b)];
  return `#${x.map((v, i) => round(mix(v, y[i], clamp(k))).toString(16).padStart(2, "0")).join("")}`;
};
export const fade = (color: string, k: number) => `${color.slice(0, 7)}${round(255 * clamp(k)).toString(16).padStart(2, "0")}`;

// The colour of light by its wave length in nanometres.
export function light(nm: number) {
  const steps: [number, string][] = [[380, "#7a1fd0"], [420, "#5a2bff"], [460, "#1f6bff"], [490, "#17d8ff"], [520, "#2bff5a"], [560, "#a8ff2b"], [580, "#ffe92b"], [605, "#ff9a1f"], [640, "#ff3a2b"], [700, "#d01616"], [760, "#7a0c0c"]];
  const i = steps.findIndex(([w]) => w >= nm);
  if (i <= 0) return i ? "#7a0c0c" : "#7a1fd0";
  const [[a, from], [b, to]] = [steps[i - 1], steps[i]];
  return blend(from, to, (nm - a) / (b - a));
}
// The colour of a hot body, in kelvins.
export function heat(kelvin: number) {
  const steps: [number, string][] = [[300, "#23262e"], [800, "#5a1410"], [1300, "#d8330f"], [2000, "#ff7a1f"], [3000, "#ffb75a"], [4500, "#ffe2b0"], [6500, "#ffffff"], [12000, "#a8c8ff"]];
  const i = steps.findIndex(([k]) => k >= kelvin);
  if (i <= 0) return i ? "#a8c8ff" : steps[0][1];
  const [[a, from], [b, to]] = [steps[i - 1], steps[i]];
  return blend(from, to, (kelvin - a) / (b - a));
}
// From cold blue to hot red.
export const warm = (k: number) => (k < 0.5 ? blend(blue, gold, k * 2) : blend(gold, "#ff3a2b", k * 2 - 1));

const sprites = new Map<string, HTMLCanvasElement>();
// A shiny ball of slime. Big balls need a bigger picture.
function sprite(color: string, size: number) {
  const key = color + size;
  let image = sprites.get(key);
  if (image) return image;
  image = document.createElement("canvas");
  image.width = image.height = size;
  const c = image.getContext("2d")!;
  c.scale(size / 128, size / 128);
  const body = c.createRadialGradient(46, 40, 4, 64, 64, 60);
  body.addColorStop(0, blend(color, "#ffffff", 0.55));
  body.addColorStop(0.35, color);
  body.addColorStop(0.8, blend(color, "#02060a", 0.62));
  body.addColorStop(0.93, blend(color, "#02060a", 0.35));
  body.addColorStop(1, blend(color, "#ffffff", 0.25));
  c.fillStyle = body;
  c.beginPath();
  c.arc(64, 64, 60, 0, tau);
  c.fill();
  if (size === 128) {
    c.fillStyle = "#ffffffd0";
    c.beginPath();
    c.ellipse(44, 34, 13, 8, -0.6, 0, tau);
    c.fill();
  }
  if (sprites.size > 300) sprites.clear();
  sprites.set(key, image);
  return image;
}
const halos = new Map<string, HTMLCanvasElement>();
function halo(color: string) {
  let image = halos.get(color);
  if (image) return image;
  image = document.createElement("canvas");
  image.width = image.height = 128;
  const c = image.getContext("2d")!;
  const body = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  [1, 0.42, 0.13, 0.03, 0].forEach((k, i) => body.addColorStop(i / 4, fade(color, k)));
  c.fillStyle = body;
  c.fillRect(0, 0, 128, 128);
  if (halos.size > 300) halos.clear();
  halos.set(color, image);
  return image;
}

type Grip = { x: number; y: number; pull: (x: number, y: number) => Record<number, number> };
type Curve = [line: ((x: number) => number) | Point[], color: string, dash?: number[]];
type Graph = { at: [number, number, number, number]; x: [number, number, string]; y: [number, number, string]; lines: Curve[]; dots?: [number, number, string][]; area?: [(x: number) => number, number, number, string] };

const nice = (span: number) => {
  const power = 10 ** floor(Math.log10(span));
  return power * [0.2, 0.25, 0.5, 1, 2].find((k) => span / (power * k) <= 5.01)!;
};

export class Pen {
  dt = 0;
  yaw = 0;
  pitch = 0;
  // On a small screen the letters are bigger.
  letter = 1;
  // The middle and the size of the space picture.
  mid: Point = [500, 300];
  grips: Grip[] = [];
  held = -1;
  private deep: { z: number; draw: () => void }[] = [];
  c: CanvasRenderingContext2D;
  hue: string;
  constructor(c: CanvasRenderingContext2D, hue: string) {
    this.c = c;
    this.hue = hue;
  }

  path(points: Point[], close = false) {
    const { c } = this;
    c.beginPath();
    points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    if (close) c.closePath();
  }
  line(points: Point[], color = white, width = 3, dash: number[] = []) {
    const { c } = this;
    this.path(points);
    c.strokeStyle = color;
    c.lineWidth = width;
    c.setLineDash(dash);
    c.stroke();
    c.setLineDash([]);
  }
  // A line that shines.
  glow(points: Point[], color = this.hue, width = 4) {
    const { c } = this;
    this.path(points);
    c.globalCompositeOperation = "lighter";
    for (const [w, k] of [[5, 0.09], [2.8, 0.18]]) {
      c.strokeStyle = fade(color, k);
      c.lineWidth = width * w;
      c.stroke();
    }
    c.globalCompositeOperation = "source-over";
    c.strokeStyle = color;
    c.lineWidth = width;
    c.stroke();
    c.strokeStyle = fade(blend(color, "#ffffff", 0.7), 0.75);
    c.lineWidth = width * 0.35;
    c.stroke();
  }
  area(points: Point[], color: string, edge = "", width = 3) {
    const { c } = this;
    this.path(points, true);
    c.fillStyle = color;
    c.fill();
    if (!edge) return;
    c.strokeStyle = edge;
    c.lineWidth = width;
    c.stroke();
  }
  ring(x: number, y: number, r: number, color = white, width = 3, dash: number[] = [], from = 0, to = tau) {
    const { c } = this;
    c.beginPath();
    c.arc(x, y, max(0, r), from, to, to < from);
    c.strokeStyle = color;
    c.lineWidth = width;
    c.setLineDash(dash);
    c.stroke();
    c.setLineDash([]);
  }
  disc(x: number, y: number, r: number, color: string, tall = r) {
    const { c } = this;
    c.beginPath();
    c.ellipse(x, y, max(0, r), max(0, tall), 0, 0, tau);
    c.fillStyle = color;
    c.fill();
  }
  shine(x: number, y: number, r: number, color = this.hue, k = 1) {
    const { c } = this;
    if (r <= 0 || k <= 0) return;
    c.globalCompositeOperation = "lighter";
    c.globalAlpha = clamp(k);
    c.drawImage(halo(color), x - r, y - r, 2 * r, 2 * r);
    c.globalAlpha = 1;
    c.globalCompositeOperation = "source-over";
  }
  ball(x: number, y: number, r: number, color = this.hue, text = "", ink = "#04120b") {
    if (r <= 0) return;
    this.c.drawImage(sprite(color.slice(0, 7), r > 90 ? 1024 : 128), x - r * 1.067, y - r * 1.067, r * 2.133, r * 2.133);
    if (text) this.text(text, x, y, ink, r * (text.length > 2 ? 0.72 : 1.05), "center", false);
  }
  // A block with a light edge, x and y are its middle.
  box(x: number, y: number, w: number, h: number, color = this.hue, angle = 0, text = "", round = 8) {
    const { c } = this;
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    const body = c.createLinearGradient(0, -h / 2, 0, h / 2);
    body.addColorStop(0, blend(color, "#ffffff", 0.28));
    body.addColorStop(0.16, color);
    body.addColorStop(1, blend(color, "#02060a", 0.62));
    c.beginPath();
    c.roundRect(-w / 2, -h / 2, w, h, min(round, w / 2, h / 2));
    c.fillStyle = body;
    c.fill();
    c.strokeStyle = fade(blend(color, "#ffffff", 0.45), 0.85);
    c.lineWidth = 2;
    c.stroke();
    c.restore();
    if (text) this.text(text, x, y, "#fff", 20);
  }
  text(text: string, x: number, y: number, color = "#dff2e4", size = 21, align: CanvasTextAlign = "center", dark = true) {
    const { c } = this;
    c.font = `${size * (dark ? this.letter : 1)}px "Minecraft Rus", "Segoe UI", sans-serif`;
    c.textAlign = align;
    c.textBaseline = "middle";
    if (dark) {
      c.strokeStyle = "#020a06d0";
      c.lineWidth = 5;
      c.strokeText(text, x, y);
    }
    c.fillStyle = color;
    c.fillText(text, x, y);
  }
  arrow(x: number, y: number, dx: number, dy: number, color = white, text = "", width = 5) {
    const long = hypot(dx, dy);
    if (long < 2) return;
    const [u, w] = [dx / long, dy / long];
    const head = min(width * 3.6, long * 0.6);
    const [ex, ey] = [x + dx, y + dy];
    this.line([[x, y], [ex - u * head * 0.8, ey - w * head * 0.8]], color, width);
    this.area([[ex, ey], [ex - u * head - w * head * 0.5, ey - w * head + u * head * 0.5], [ex - u * head * 0.75, ey - w * head * 0.75], [ex - u * head + w * head * 0.5, ey - w * head - u * head * 0.5]], color);
    if (text) this.text(text, ex + u * 20 + (abs(u) < 0.5 ? 20 : 0), ey + w * 20 - (abs(w) < 0.5 ? 16 : 0), color);
  }
  // A size with arrows at both ends.
  span(x1: number, y1: number, x2: number, y2: number, text: string, color = "#ffffffb0", side = -18) {
    const long = hypot(x2 - x1, y2 - y1) || 1;
    const [u, w] = [(x2 - x1) / long, (y2 - y1) / long];
    this.line([[x1, y1], [x2, y2]], color, 2);
    for (const [x, y, k] of [[x1, y1, 1], [x2, y2, -1]]) if (long > 12) this.line([[x + k * u * 9 - w * 5, y + k * w * 9 + u * 5], [x, y], [x + k * u * 9 + w * 5, y + k * w * 9 - u * 5]], color, 2);
    this.text(text, (x1 + x2) / 2 - w * side * (abs(w) > 0.5 ? 2.2 : 1), (y1 + y2) / 2 + u * side, color);
  }
  angle(x: number, y: number, r: number, from: number, to: number, text = "", color: string = gold) {
    this.ring(x, y, r, color, 3, [], min(from, to), max(from, to));
    const middle = (from + to) / 2;
    if (text) this.text(text, x + cos(middle) * (r + 24), y + sin(middle) * (r + 20), color);
  }
  ground(y: number, from = 0, to = 1000, color = steel) {
    const { c } = this;
    const body = c.createLinearGradient(0, y, 0, y + 70);
    body.addColorStop(0, fade(color, 0.32));
    body.addColorStop(1, fade(color, 0));
    c.fillStyle = body;
    c.fillRect(from, y, to - from, 70);
    this.line([[from, y], [to, y]], fade(blend(color, "#ffffff", 0.4), 0.9), 4);
  }
  spring(x1: number, y1: number, x2: number, y2: number, turns = 10, wide = 16, color: string = steel) {
    const long = hypot(x2 - x1, y2 - y1) || 1;
    const [u, w] = [(x2 - x1) / long, (y2 - y1) / long];
    const n = turns * 12;
    const points = list(n + 1, (i): Point => {
      const k = i / n;
      const a = k * turns * tau;
      const s = clamp(min(k, 1 - k) * 14) * wide;
      const along = mix(0, long, k) + cos(a) * s * 0.35 - s * 0.35;
      return [x1 + u * along - w * sin(a) * s, y1 + w * along + u * sin(a) * s];
    });
    this.line(points, blend(color, "#02060a", 0.55), 7);
    this.line(points, color, 4);
  }
  // A vessel without a lid and what is poured into it.
  vessel(x: number, y: number, w: number, h: number, color: string = glass) {
    this.line([[x, y], [x, y + h], [x + w, y + h], [x + w, y]], fade(color, 0.25), 12);
    this.line([[x, y], [x, y + h], [x + w, y + h], [x + w, y]], fade(color, 0.9), 4);
  }
  liquid(x: number, y: number, w: number, h: number, color: string = water, t = 0, wave = 3) {
    if (h <= 0) return;
    const { c } = this;
    const top = list(25, (i): Point => [x + (w * i) / 24, y + sin(i * 0.9 + t * 2.2) * wave * 0.6 + sin(i * 0.4 - t * 1.4) * wave * 0.4]);
    const body = c.createLinearGradient(0, y, 0, y + h);
    body.addColorStop(0, fade(color, 0.62));
    body.addColorStop(1, fade(blend(color, "#02060a", 0.55), 0.8));
    this.path([...top, [x + w, y + h], [x, y + h]], true);
    c.fillStyle = body;
    c.fill();
    this.line(top, fade(blend(color, "#ffffff", 0.6), 0.9), 3);
  }
  // Beads that run along a line: electrons, photons, drops of water.
  beads(points: Point[], shift: number, gap = 40, r = 6, color: string = blue, text = "") {
    const long = points.map((p, i) => (i ? hypot(p[0] - points[i - 1][0], p[1] - points[i - 1][1]) : 0));
    const all = long.reduce((a, b) => a + b, 0);
    for (let s = mod(shift, gap); s < all; s += gap) {
      let [rest, i] = [s, 1];
      while (i < points.length - 1 && rest > long[i]) rest -= long[i++];
      const k = rest / (long[i] || 1);
      this.ball(mix(points[i - 1][0], points[i][0], k), mix(points[i - 1][1], points[i][1], k), r, color, text);
    }
  }
  // A beam of light with an arrow in the middle.
  ray(points: Point[], color: string = gold, width = 3, arrows = true) {
    this.glow(points, color, width);
    if (!arrows) return;
    points.slice(1).forEach(([x, y], i) => {
      const [a, b] = points[i];
      const long = hypot(x - a, y - b);
      if (long < 50) return;
      const [u, w, mx, my] = [(x - a) / long, (y - b) / long, mix(a, x, 0.54), mix(b, y, 0.54)];
      this.line([[mx - u * 12 - w * 7, my - w * 12 + u * 7], [mx, my], [mx - u * 12 + w * 7, my - w * 12 - u * 7]], color, width);
    });
  }
  // A device with a pointer.
  meter(x: number, y: number, r: number, k: number, text: string, color = this.hue) {
    this.ball(x, y, r, "#22303a");
    this.disc(x, y, r * 0.82, "#071016");
    list(9, (i) => {
      const a = (-210 + i * 30) * rad;
      this.line([[x + cos(a) * r * 0.64, y + sin(a) * r * 0.64], [x + cos(a) * r * 0.77, y + sin(a) * r * 0.77]], "#ffffffa0", 2);
    });
    const a = (-210 + 240 * clamp(k)) * rad;
    this.glow([[x, y], [x + cos(a) * r * 0.66, y + sin(a) * r * 0.66]], color, 3);
    this.disc(x, y, 5, "#fff");
    this.text(text, x, y + r * 0.52, "#fff", 17);
  }
  // Axes, curves and points. Returns the place of a point of the graph on the field.
  graph({ at: [left, top, w, h], x: [x0, x1, xName], y: [y0, y1, yName], lines, dots = [], area }: Graph) {
    const { c } = this;
    const at = (x: number, y: number): Point => [left + ((x - x0) / (x1 - x0)) * w, top + h - ((y - y0) / (y1 - y0)) * h];
    c.beginPath();
    c.roundRect(left - 14, top - 14, w + 28, h + 28, 14);
    c.fillStyle = "#02080cb0";
    c.fill();
    const [dx, dy] = [nice(x1 - x0), nice(y1 - y0)];
    const near = (v: number) => show(abs(v) < 1e-9 ? 0 : v);
    for (let x = Math.ceil(x0 / dx - 1e-9) * dx; x <= x1 + 1e-9; x += dx) {
      const [px] = at(x, 0);
      this.line([[px, top], [px, top + h]], "#ffffff14", 1);
      if (px < left + w - xName.length * 10 - 20) this.text(near(x), px, top + h + 26, "#a9bfb4", 15);
    }
    for (let y = Math.ceil(y0 / dy - 1e-9) * dy; y <= y1 + 1e-9; y += dy) {
      const [, py] = at(0, y);
      this.line([[left, py], [left + w, py]], "#ffffff14", 1);
      if (py > top + 16) this.text(near(y), left - 20, py, "#a9bfb4", 15, "right");
    }
    const zero = clamp(at(0, 0)[1], top, top + h);
    this.line([[left, top - 8], [left, top + h]], "#ffffffa0", 2);
    this.line([[left, zero], [left + w + 8, zero]], "#ffffffa0", 2);
    this.text(yName, left - 6, top - 30, "#fff", 17, "left");
    this.text(xName, left + w + 12, top + h + 27, "#fff", 17, "right");
    c.save();
    c.beginPath();
    c.rect(left, top - 6, w + 6, h + 12);
    c.clip();
    if (area && area[2] > area[1]) {
      const [f, a, b, color] = area;
      this.area([at(a, 0), ...list(61, (i) => at(mix(a, b, i / 60), f(mix(a, b, i / 60)))), at(b, 0)], fade(color, 0.28));
    }
    for (const [line, color, dash] of lines) {
      const points = typeof line === "function" ? list(161, (i): Point => at(mix(x0, x1, i / 160), line(mix(x0, x1, i / 160)))).filter((p) => Number.isFinite(p[1])) : line.map(([x, y]) => at(x, y));
      if (points.length < 2) continue;
      if (dash) this.line(points, color, 3, dash);
      else this.glow(points, color, 3);
    }
    c.restore();
    for (const [x, y, color] of dots) {
      const [px, py] = at(clamp(x, x0, x1), clamp(y, y0, y1));
      this.shine(px, py, 26, color, 0.8);
      this.ball(px, py, 9, color);
    }
    return at;
  }
  // A place that can be pulled. The function turns a point of the field into new values of the knobs.
  grab(x: number, y: number, pull: Grip["pull"], r = 24) {
    const i = this.grips.push({ x, y, pull }) - 1;
    const beat = 0.5 + 0.5 * sin(performance.now() / 420);
    this.ring(x, y, r + beat * 4, fade("#ffffff", this.held === i ? 0.95 : 0.35 + 0.3 * beat), this.held === i ? 4 : 2.5, [7, 6]);
  }

  // Space: x to the right, y up, z to the eye. Gives the place on the field and how much bigger near things are.
  at([x, y, z]: Solid): [number, number, number, number] {
    const { yaw, pitch, mid } = this;
    const [a, b] = [x * cos(yaw) + z * sin(yaw), z * cos(yaw) - x * sin(yaw)];
    const [up, near] = [y * cos(pitch) - b * sin(pitch), b * cos(pitch) + y * sin(pitch)];
    const k = 1500 / max(300, 1500 - near);
    return [mid[0] + a * k, mid[1] - up * k, k, near];
  }
  flat(p: Solid): Point {
    const [x, y] = this.at(p);
    return [x, y];
  }
  // Things in space wait here and are drawn from the far ones to the near ones.
  put(p: Solid, draw: (x: number, y: number, k: number) => void, lift = 0) {
    const [x, y, k, z] = this.at(p);
    this.deep.push({ z: z + lift, draw: () => draw(x, y, k) });
  }
  orb(p: Solid, r: number, color = this.hue, text = "") {
    this.put(p, (x, y, k) => this.ball(x, y, r * k, color, text));
  }
  rod(a: Solid, b: Solid, color: string = steel, width = 6) {
    const [x, y, k, z] = this.at(a);
    const [x2, y2, , z2] = this.at(b);
    this.deep.push({
      z: (z + z2) / 2,
      draw: () => {
        this.line([[x, y], [x2, y2]], blend(color, "#02060a", 0.55), width * k);
        this.line([[x, y - width * 0.15], [x2, y2 - width * 0.15]], color, width * k * 0.5);
      },
    });
  }
  // A line of many points in space, every piece on its depth.
  wire(points: Solid[], color: string = steel, width = 4, close = false) {
    (close ? [...points, points[0]] : points).forEach((p, i, all) => i && this.rod(all[i - 1], p, color, width));
  }
  face(points: Solid[], color: string, edge = "", width = 2) {
    const all = points.map((p) => this.at(p));
    this.deep.push({ z: all.reduce((s, p) => s + p[3], 0) / all.length, draw: () => this.area(all.map(([x, y]) => [x, y]), color, edge, width) });
  }
  vector(from: Solid, to: Solid, color = this.hue, text = "", width = 5) {
    const [x, y, , z] = this.at(from);
    const [x2, y2, , z2] = this.at(to);
    this.deep.push({ z: (z + z2) / 2 + 5, draw: () => this.arrow(x, y, x2 - x, y2 - y, color, text, width) });
  }
  flush() {
    this.deep.sort((a, b) => a.z - b.z).forEach((x) => x.draw());
    this.deep = [];
  }
}
