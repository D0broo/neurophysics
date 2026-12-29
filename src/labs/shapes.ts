import { abs, blend, blue, clamp, copper, cos, fade, gold, list, mix, orange, Pen, rad, red, sin, steel, tau, white, type Point, type Solid } from "./kit";

// Things that many experiments need. x and y are the middle of a thing or the point where it stands.
export function wheel(g: Pen, x: number, y: number, r: number, turn = 0) {
  g.ball(x, y, r, "#2b333c");
  g.disc(x, y, r * 0.6, "#0a1014");
  list(5, (i) => g.line([[x, y], [x + cos(turn + (i * tau) / 5) * r * 0.55, y + sin(turn + (i * tau) / 5) * r * 0.55]], steel, 3));
  g.disc(x, y, r * 0.16, white);
}

export function car(g: Pen, x: number, y: number, color = g.hue, way = 1, run = 0, k = 1) {
  const p = (dx: number, dy: number): Point => [x + dx * way * k, y + dy * k];
  g.shine(x, y - 4, 80 * k, "#000000");
  g.area([p(-58, -18), p(-56, -38), p(-34, -42), p(-20, -66), p(20, -66), p(36, -42), p(58, -36), p(62, -18)], color, blend(color, "#ffffff", 0.5), 3);
  g.area([p(-58, -18), p(-57, -28), p(61, -28), p(62, -18)], blend(color, "#02060a", 0.45));
  g.area([p(-26, -43), p(-15, -60), p(-2, -60), p(-2, -43)], "#bfe6ffc0");
  g.area([p(4, -43), p(4, -60), p(17, -60), p(27, -43)], "#bfe6ffc0");
  g.shine(p(62, -32)[0], y - 32 * k, 26 * k, gold);
  wheel(g, p(-33, -14)[0], y - 14 * k, 14 * k, (run * way) / (14 * k));
  wheel(g, p(34, -14)[0], y - 14 * k, 14 * k, (run * way) / (14 * k));
}

// A platform on wheels with a load.
export function cart(g: Pen, x: number, y: number, w: number, h: number, color = g.hue, run = 0, text = "") {
  g.box(x, y - 22 - h / 2, w, h, color, 0, text);
  wheel(g, x - w * 0.3, y - 12, 12, run / 12);
  wheel(g, x + w * 0.3, y - 12, 12, run / 12);
}

export function person(g: Pen, x: number, y: number, tall = 90, color: string = white, stride = 0, lift = 0) {
  const k = tall / 90;
  const s = sin(stride) * 13 * k;
  const pen = (points: Point[], width = 8) => g.line(points, color, width * k);
  pen([[x, y - 34 * k], [x + s, y - 16 * k], [x + s * 1.3, y]]);
  pen([[x, y - 34 * k], [x - s, y - 16 * k], [x - s * 1.3, y]]);
  pen([[x, y - 34 * k], [x, y - 64 * k]], 12);
  pen([[x, y - 60 * k], [x - 14 * k - s * 0.5, y - (46 + lift * 34) * k]], 6);
  pen([[x, y - 60 * k], [x + 14 * k + s * 0.5, y - (46 + lift * 34) * k]], 6);
  g.ball(x, y - 78 * k, 12 * k, color);
}

export function thermometer(g: Pen, x: number, y: number, h: number, k: number, text = "") {
  const { c } = g;
  c.beginPath();
  c.roundRect(x - 9, y - h, 18, h, 9);
  c.fillStyle = "#dff3ff22";
  c.fill();
  c.strokeStyle = "#dff3ffb0";
  c.lineWidth = 2;
  c.stroke();
  list(6, (i) => g.line([[x + 9, y - 14 - ((h - 26) * i) / 5], [x + 17, y - 14 - ((h - 26) * i) / 5]], "#dff3ff80", 2));
  g.line([[x, y], [x, y - 8 - (h - 20) * clamp(k)]], red, 8);
  g.ball(x, y + 6, 17, red);
  if (text) g.text(text, x, y + 42, white, 19);
}

export function flame(g: Pen, x: number, y: number, k: number, t: number, wide = 1): void {
  if (k <= 0) return;
  if (wide > 1) return [-1, 1, 0].forEach((d) => flame(g, x + d * 20 * wide * k, y, k * (d ? 0.72 : 1), t + d * 2.3));
  g.shine(x, y - 30 * k, 95 * k, orange, 0.8);
  for (const [color, size] of [[red, 1], [orange, 0.75], [gold, 0.48], [white, 0.22]] as const) {
    const h = 74 * k * size;
    const w = 24 * k * size * wide;
    const sway = sin(t * 9 + size * 5) * 5 * k;
    const { c } = g;
    c.beginPath();
    c.moveTo(x, y);
    c.bezierCurveTo(x - w * 1.6, y - h * 0.25, x - w * 0.5, y - h * 0.65, x + sway, y - h * (1 + 0.08 * sin(t * 13 + size * 9)));
    c.bezierCurveTo(x + w * 0.6, y - h * 0.6, x + w * 1.6, y - h * 0.25, x, y);
    c.fillStyle = fade(color, 0.85);
    c.fill();
  }
}

export function bulb(g: Pen, x: number, y: number, r: number, k: number, color: string = gold) {
  g.shine(x, y, r * (1.6 + 4 * clamp(k)), color, clamp(k * 1.1));
  g.disc(x, y, r, fade(blend("#33404a", color, clamp(k)), 0.45 + 0.4 * clamp(k)));
  g.ring(x, y, r, "#e9f6ff", 3);
  g.line(list(13, (i): Point => [x + (i / 6 - 1) * r * 0.5, y + (i % 2 ? -1 : 1) * r * 0.2]), blend("#8a5a44", "#ffffff", clamp(k)), 3);
}

// The poles stand along the angle, the long line is the plus.
export function battery(g: Pen, x: number, y: number, angle = 0, text = "", side = 44) {
  const [u, w] = [cos(angle), sin(angle)];
  g.disc(x, y, 17, "#050b10");
  g.line([[x + u * 9 - w * 34, y + w * 9 + u * 34], [x + u * 9 + w * 34, y + w * 9 - u * 34]], white, 5);
  g.line([[x - u * 9 - w * 17, y - w * 9 + u * 17], [x - u * 9 + w * 17, y - w * 9 - u * 17]], white, 11);
  g.text("+", x + u * 28 + w * 24, y + w * 28 - u * 24, red, 24);
  g.text("−", x - u * 28 + w * 24, y - w * 28 - u * 24, blue, 24);
  if (text) g.text(text, x - w * side, y + u * side, white, 20);
}

export function resistor(g: Pen, x: number, y: number, k: number, text = "", up = false, long = 110) {
  const hot = clamp(k);
  g.shine(x, y, 50 + 110 * hot, orange, hot);
  g.box(x, y, up ? 40 : long, up ? long : 40, blend("#4a5a70", "#ff7a2a", hot), 0, "", 6);
  if (text) g.text(text, up ? x + 62 : x, up ? y : y - 40, white, 20);
}

// A coil seen from the side, from x1 to x2. The front half of every turn is bright.
export function coil(g: Pen, x1: number, x2: number, y: number, r: number, turns: number, color = copper, front = true) {
  const step = (x2 - x1) / turns;
  list(turns, (i) => {
    const x = x1 + step * (i + 0.5);
    const arc = (from: number, to: number) => list(13, (k): Point => [x + cos(mix(from, to, k / 12)) * step * 0.5 + (step * (k / 12 - 0.5)) / 2, y + sin(mix(from, to, k / 12)) * r]);
    if (front) g.line(arc(tau / 4, -tau / 4), blend(color, "#ffffff", 0.2), 6);
    else g.line(arc(tau / 4, (3 * tau) / 4), blend(color, "#02060a", 0.55), 6);
  });
}

// A bar magnet, the angle is where its north looks.
export function magnet(g: Pen, x: number, y: number, long: number, wide: number, angle = 0) {
  const [u, w] = [cos(angle), sin(angle)];
  g.box(x - (u * long) / 4, y - (w * long) / 4, long / 2, wide, blue, angle, "", 5);
  g.box(x + (u * long) / 4, y + (w * long) / 4, long / 2, wide, red, angle, "", 5);
  g.text("S", x - (u * long) / 4, y - (w * long) / 4, white, 24);
  g.text("N", x + (u * long) / 4, y + (w * long) / 4, white, 24);
}

export function planet(g: Pen, x: number, y: number, r: number, color: string, turn = 0) {
  g.shine(x, y, r * 1.9, color, 0.55);
  g.ball(x, y, r, color);
  const { c } = g;
  c.save();
  c.beginPath();
  c.arc(x, y, r * 0.93, 0, tau);
  c.clip();
  list(5, (i) => g.disc(x + ((((i * 0.7 + turn) % 3.4) + 3.4) % 3.4 - 1.7) * r, y + sin(i * 2.4) * r * 0.55, r * (0.22 + 0.1 * (i % 3)), "#ffffff18", r * 0.12));
  c.restore();
}

export function eye(g: Pen, x: number, y: number, k = 1, way = -1) {
  g.area([...list(15, (i): Point => [x + (i / 7 - 1) * 34 * k, y - sin((i / 14) * tau * 0.5) * 20 * k]), ...list(15, (i): Point => [x + (1 - i / 7) * 34 * k, y + sin((i / 14) * tau * 0.5) * 20 * k])], "#f2fbff", steel, 2);
  g.ball(x + way * 9 * k, y, 14 * k, blue);
  g.disc(x + way * 12 * k, y, 6 * k, "#02060a");
}

export function rocket(g: Pen, x: number, y: number, long: number, color = steel, fire = 0, t = 0) {
  const h = long * 0.22;
  if (fire > 0) list(3, (i) => g.shine(x - long * 0.56 - i * 18, y, (40 - i * 8) * (0.9 + 0.15 * sin(t * 30 + i)), orange, fire));
  g.area([[x - long * 0.5, y - h * 0.5], [x + long * 0.2, y - h * 0.5], [x + long * 0.5, y], [x + long * 0.2, y + h * 0.5], [x - long * 0.5, y + h * 0.5]], color, white, 2);
  g.area([[x - long * 0.5, y - h * 0.5], [x - long * 0.6, y - h * 1.05], [x - long * 0.28, y - h * 0.5]], red);
  g.area([[x - long * 0.5, y + h * 0.5], [x - long * 0.6, y + h * 1.05], [x - long * 0.28, y + h * 0.5]], red);
  list(3, (i) => g.ball(x - long * 0.22 + i * long * 0.17, y, h * 0.2, blue));
}

export const turnOf = (degrees: number) => degrees * rad;

// Columns of energy side by side.
export function columns(g: Pen, x: number, y: number, h: number, most: number, all: [string, number, string][]) {
  all.forEach(([name, value, color], i) => {
    const at = x + i * 74;
    const tall = clamp(value / most) * h;
    g.line([[at, y], [at, y - h]], "#ffffff18", 40);
    if (tall > 2) g.box(at, y - tall / 2, 44, tall, color, 0, "", 5);
    g.text(name, at, y + 22, color, 17);
  });
}

// A pole of a magnet as a box in space.
export function block(g: Pen, [x, y, z]: Solid, [w, h, d]: Solid, color: string) {
  const p = (a: number, b: number, c: number): Solid => [x + (a * w) / 2, y + (b * h) / 2, z + (c * d) / 2];
  const sides: [Solid[], number][] = [
    [[p(-1, 1, -1), p(1, 1, -1), p(1, 1, 1), p(-1, 1, 1)], 0.25], [[p(-1, -1, -1), p(1, -1, -1), p(1, -1, 1), p(-1, -1, 1)], -0.5],
    [[p(-1, -1, 1), p(1, -1, 1), p(1, 1, 1), p(-1, 1, 1)], 0], [[p(-1, -1, -1), p(1, -1, -1), p(1, 1, -1), p(-1, 1, -1)], -0.2],
    [[p(1, -1, -1), p(1, 1, -1), p(1, 1, 1), p(1, -1, 1)], -0.12], [[p(-1, -1, -1), p(-1, 1, -1), p(-1, 1, 1), p(-1, -1, 1)], -0.12],
  ];
  for (const [face, k] of sides) g.face(face, blend(color, k > 0 ? "#ffffff" : "#02060a", abs(k)), fade(blend(color, "#ffffff", 0.4), 0.7), 2);
}
