import { abs, asin, blend, blue, clamp, cos, exp, fade, gold, green, hypot, list, max, min, mix, orange, rad, red, show, sin, sqrt, steel, tau, white, wood, type Pen, type Point, type Scenes } from "../kit";

// The surface of water from above: heights are painted cell by cell.
let sheet: HTMLCanvasElement | undefined;
export function pool(g: Pen, height: (x: number, y: number) => number, at = [0, 0, 1000, 600], cell = 5, top = "#c9f1ff", low = "#04213a", mid = "#1c74ae") {
  const [w, h] = [Math.ceil(at[2] / cell), Math.ceil(at[3] / cell)];
  sheet ??= document.createElement("canvas");
  if (sheet.width !== w || sheet.height !== h) [sheet.width, sheet.height] = [w, h];
  const c = sheet.getContext("2d", { willReadFrequently: true })!;
  const image = c.createImageData(w, h);
  const paint = palette(top, low, mid);
  for (let j = 0, p = 0; j < h; j++)
    for (let i = 0; i < w; i++, p += 4) {
      const k = clamp((height(at[0] + (i + 0.5) * cell, at[1] + (j + 0.5) * cell) + 1) / 2) * 255;
      const q = (k | 0) * 3;
      image.data[p] = paint[q];
      image.data[p + 1] = paint[q + 1];
      image.data[p + 2] = paint[q + 2];
      image.data[p + 3] = 255;
    }
  c.putImageData(image, 0, 0);
  g.c.imageSmoothingEnabled = true;
  g.c.drawImage(sheet, at[0], at[1], at[2], at[3]);
}
const made = new Map<string, Uint8Array>();
function palette(top: string, low: string, mid: string) {
  const key = top + low + mid;
  let all = made.get(key);
  if (!all) {
    const rgb = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
    const [a, b, c] = [rgb(low), rgb(mid), rgb(top)];
    all = new Uint8Array(768);
    for (let i = 0; i < 256; i++) for (let j = 0; j < 3; j++) all[i * 3 + j] = i < 128 ? mix(a[j], b[j], i / 128) : mix(b[j], c[j], ((i - 128) / 127) ** 1.5);
    made.set(key, all);
  }
  return all;
}

export default {
  1: {
    law: "\\text{поперечная: } \\vec s \\perp \\vec v, \\quad \\text{продольная: } \\vec s \\parallel \\vec v",
    what: "Волна бежит вправо, но ни одна частица с ней не уходит. Следи за красными: они качаются около своих мест. Поперёк движения – волна поперечная, вдоль – продольная, со сгущениями и разрежениями.",
    use: "Звук – продольная волна, волна на верёвке и свет – поперечные. При землетрясении продольная приходит первой и предупреждает о сильной.",
    tries: [
      ["Поперечная", [0, 1, 0.5], "Частицы ходят вверх-вниз, а горб бежит вправо."],
      ["Продольная", [1, 1, 0.5], "Частицы ходят вправо-влево. Там, где они столпились, давление больше: это и есть звук."],
      ["На воде", [2, 1, 0.5], "Частицы воды ходят по кругам, и чем глубже, тем круг меньше. Поэтому на глубине шторма не видно."],
    ],
    knobs: [["Волна", ["Поперечная", "Продольная", "На воде"], 0], ["Размах", "", 0.2, 1.4, 0.1, 1], ["Частота", "Гц", 0.2, 1.5, 0.1, 0.5]],
    draw(g, [kind, A, f], t) {
      const w = tau * f;
      const long = kind === 2 ? 420 : 340;
      const k = tau / long;
      const [cols, rows, step] = [44, 10, 23];
      list(cols * rows, (i) => {
        const [c, r] = [i % cols, (i / cols) | 0];
        const x = c * step + 4;
        const y = 130 + r * 36;
        const a = w * t - k * x;
        const deep = kind === 2 ? exp(-r * 0.42) : 1;
        const s = A * 38 * deep;
        const dx = kind === 0 ? 0 : kind === 1 ? A * 26 * sin(a) : s * cos(a);
        const dy = kind === 1 ? 0 : kind === 0 ? -s * sin(a) : -s * sin(a);
        const red_ = c % 14 === 7 && r % 3 === 0;
        if (red_ && kind !== 1) kind === 0 ? g.line([[x, y - s], [x, y + s]], fade(red, 0.6), 2) : g.ring(x, y, s, fade(red, 0.7), 2);
        if (red_ && kind === 1) g.line([[x - A * 26, y], [x + A * 26, y]], fade(red, 0.8), 3);
        const press = kind === 1 ? cos(a) * 0.5 + 0.5 : 0.35 + 0.3 * sin(a);
        g.ball(x + dx, y + dy, red_ ? 11 : 7.5, red_ ? red : blend(blue, white, kind === 1 ? 1 - press : press * 0.7));
      });
      const v = long * f;
      const head = 80 + ((v * t) % 840);
      g.arrow(head - 60, 60, 120, 0, gold, "волна", 7);
      g.span(250, 536, 250 + long, 536, "λ", white, 24);
      return [["Скорость волны", show((long / 100) * f, "м/с")], ["Длина волны", show(long / 100, "м")], ["Частицы", ["ходят поперёк", "ходят вдоль", "ходят по кругам"][kind]]];
    },
  },
  2: {
    law: "v = \\lambda \\nu",
    what: "Рука качает конец верёвки. За один период волна проходит ровно одну свою длину. Скорость зависит только от верёвки: натянешь сильнее – побежит быстрее. Если качать чаще, волна станет короче, но не быстрее.",
    use: "Зная скорость и частоту, находят длину волны: у радио она метры, у ультразвука доли миллиметра.",
    tries: [
      ["Качать чаще", [2, 20, 0.1], "Частота вдвое больше, длина вдвое меньше. Скорость прежняя."],
      ["Натянуть", [1, 80, 0.1], "Натяжение вчетверо больше: скорость и длина волны удвоились."],
      ["Тяжёлая верёвка", [1, 20, 0.4], "Масса метра вчетверо больше: волна вдвое медленнее."],
    ],
    knobs: [["Частота", "Гц", 0.5, 4, 0.1, 1], ["Натяжение", "Н", 5, 80, 5, 20], ["Масса метра", "кг/м", 0.05, 0.5, 0.05, 0.1]],
    draw(g, [f, F, mu], t) {
      const v = sqrt(F / mu);
      const k = 44; // points in a metre, time is five times slower
      const q = t / 5;
      const A = 70;
      const cy = 260;
      const at = (x: number) => (x > v * k * q ? 0 : A * sin(tau * f * (q - x / k / v)));
      const x0 = 90;
      const rope = list(456, (i): Point => [x0 + i * 2, cy - at(i * 2)]);
      g.line([[x0, cy], [1000, cy]], "#ffffff25", 2, [6, 8]);
      g.line(rope, blend(wood, "#02060a", 0.5), 9 + mu * 26);
      g.line(rope, "#e0b27c", 5 + mu * 20);
      list(18, (i) => { const x = 40 + i * 50; g.ball(x0 + x, cy - at(x), 8, i === 6 ? red : gold); });
      g.box(x0 - 26, cy - at(0), 56, 40, "#e8b48c", 0, "", 14);
      g.line([[x0 - 90, cy - at(0) + 30], [x0 - 40, cy - at(0)]], "#3f7fbf", 34);
      const long = v / f;
      const L = long * k;
      const start = (v * k * q) % L;
      const first = start < 40 ? start + L : start;
      if (first + L < 930) g.span(x0 + first, 400, x0 + first + L, 400, `λ = ${show(long)} м`, white, 30);
      else g.text(`λ = ${show(long)} м: не помещается`, 520, 400, white, 20);
      g.arrow(x0 + min(780, (v * k * q) % 820), 130, 90, 0, green, `v = ${show(v)} м/с`, 7);
      g.graph({ at: [140, 470, 760, 80], x: [0.5, 4, "ν, Гц"], y: [0, max(4, v * 2.1), "λ, м"], lines: [[(x) => v / x, gold]], dots: [[f, long, gold]] });
      return [["Скорость волны", show(v, "м/с")], ["Длина волны", show(long, "м")], ["Период", show(1 / f, "с")], ["Время на экране", "в 5 раз медленнее"]];
    },
  },
  3: {
    law: "\\Delta d = k\\lambda \\ (\\max), \\quad \\Delta d = (2k + 1)\\frac{\\lambda}{2} \\ (\\min)",
    what: "Два поплавка качаются в такт и гонят круги по воде. Где горб встречает горб, вода качается вдвое сильнее. Где горб встречает впадину, она стоит неподвижно. Передвинь точку и посмотри на разность путей.",
    use: "Так подавляют шум в наушниках, направляют антенны 5G и измеряют расстояния с точностью до доли волны.",
    tries: [
      ["Максимум", [240, 60, 0, 420], "До точки от обоих поплавков одинаково, волны приходят в такт."],
      ["Шире расставить", [420, 60, 0, 420], "Расстояние между источниками больше, и полос стало больше."],
      ["Длинные волны", [240, 120, 0, 420], "Волна длиннее, и полосы разошлись."],
    ],
    knobs: [["Между источниками", "", 80, 460, 10, 240], ["Длина волны", "", 40, 140, 5, 60], ["Точка вправо", "", -460, 460, 10, 150], ["Точка вниз", "", 60, 460, 10, 360]],
    draw(g, [d, L, px, py], t) {
      const y0 = 90;
      const [x1, x2] = [500 - d / 2, 500 + d / 2];
      const k = tau / L;
      const w = tau * 0.7;
      const wave = (x: number, y: number) => {
        const [a, b] = [hypot(x - x1, y - y0), hypot(x - x2, y - y0)];
        return (sin(k * a - w * t) * 6.2) / sqrt(a + 60) + (sin(k * b - w * t) * 6.2) / sqrt(b + 60);
      };
      pool(g, wave);
      for (const x of [x1, x2]) g.ball(x, y0 + sin(w * t) * 7, 17, red);
      const [x, y] = [500 + px, y0 + py];
      const [a, b] = [hypot(x - x1, y - y0), hypot(x - x2, y - y0)];
      g.line([[x1, y0], [x, y]], white, 3, [8, 6]);
      g.line([[x2, y0], [x, y]], gold, 3, [8, 6]);
      const diff = abs(a - b) / L;
      const power = abs(cos(Math.PI * diff));
      const color = blend(red, green, power);
      g.shine(x, y, 60, color, power);
      g.ball(x, y - wave(x, y) * 14, 15, color);
      g.grab(x, y, (x, y) => ({ 2: x - 500, 3: y - y0 }), 24);
      return [["Разность путей", `${show(diff)} λ`], ["Размах в точке", `${show(Math.round(power * 100))} % от наибольшего`], ["Здесь", power > 0.9 ? "максимум" : power < 0.15 ? "минимум, вода стоит" : "между ними"]];
    },
  },
  4: {
    law: "l = n\\frac{\\lambda}{2}",
    what: "Волна бежит по струне, отражается от конца и идёт навстречу себе. Они складываются, и получается волна, которая никуда не бежит. В узлах струна неподвижна, в пучностях размах наибольший. Так получается только на подходящих частотах.",
    use: "На гитаре струна даёт сразу основной тон и обертоны, поэтому её не спутаешь с флейтой. В микроволновке из-за стоячих волн еда греется пятнами.",
    tries: [
      ["Основной тон", [1, 1], "Половина волны на всю струну: один горб, самый низкий звук."],
      ["Третья гармоника", [3, 1], "Три горба, частота втрое выше. Между ними два неподвижных узла."],
      ["Бумажки", [5, 1], "Насади бумажки на струну: они слетят отовсюду, кроме узлов."],
    ],
    knobs: [["Число горбов", "", 1, 8, 0.1, 2], ["Встречные волны", ["Скрыть", "Показать"], 1]],
    draw(g, [n, both], t) {
      const [x0, L] = [90, 820];
      const cy = 200;
      const k = (n * Math.PI) / L;
      const w = tau * 0.55 * (1 + (n - 1) * 0.15);
      const whole = abs(n - Math.round(n)) < 0.01;
      const A = whole ? 95 : 95 * max(0.08, 0.25 - abs(n - Math.round(n)) * 0.4);
      const shape = (x: number) => sin(k * x);
      // On a wrong frequency the waves do not meet in step.
      const y = (x: number, q = t) => (whole ? A * shape(x) * cos(w * q) : (A / 1) * (sin(k * x - w * q) * 0.6 + sin(k * x * 1.0 + w * q * 1.07 + 1) * 0.6) * min(1, (L - x) / 60, x / 60));
      if (whole) for (const s of [-1, 1]) g.line(list(206, (i): Point => [x0 + i * 4, cy + s * A * abs(shape(i * 4))]), fade(gold, 0.4), 2, [6, 7]);
      g.box(x0 - 24, cy, 34, 170, wood);
      g.box(x0 + L + 24, cy, 34, 170, wood);
      g.glow(list(411, (i): Point => [x0 + i * 2, cy - y(i * 2)]), green, 5);
      if (whole) {
        list(n + 1, (i) => g.ball(x0 + (i * L) / n, cy, 11, red));
        g.text("узел", x0 + (n > 1 ? L / n : 0), cy + 34, red, 18);
        g.text("пучность", x0 + L / n / 2, cy - A - 24, gold, 18);
        g.span(x0, cy + 128, x0 + L / n, cy + 128, "λ/2", white, 24);
      } else g.text("частота не подходит: волны гасят друг друга", 500, cy + 130, orange, 20);
      if (both) {
        const cy = 440;
        g.line([[x0, cy], [x0 + L, cy]], "#ffffff25", 2);
        g.line(list(206, (i): Point => [x0 + i * 4, cy - 40 * sin(k * i * 4 - w * t)]), blue, 4);
        g.line(list(206, (i): Point => [x0 + i * 4, cy - 40 * sin(k * i * 4 + w * t)]), orange, 4);
        g.arrow(x0 + 40, 512, 110, 0, blue, "бежит вправо", 5);
        g.arrow(x0 + L - 40, 512, -110, 0, orange, "отразилась", 5);
      }
      const m = 0.65; // a string of a guitar
      const v = 143;
      return [["Длина волны", show((2 * m) / n, "м")], ["Частота струны 65 см", show((n * v) / (2 * m), "Гц")], ["Стоячая волна", whole ? "есть" : "не складывается"]];
    },
  },
  5: {
    law: "\\alpha = \\beta, \\qquad \\frac{\\sin\\alpha}{\\sin\\gamma} = \\frac{v_1}{v_2}",
    what: "Плоские волны подходят к мелководью под углом. Край, который зашёл первым, уже тормозит, а остальной фронт ещё бежит быстро. Поэтому волна разворачивается. А часть её отражается под тем же углом.",
    use: "Из-за этого волны всегда выходят на пляж почти прямо, а звук в глубине океана идёт по дуге.",
    tries: [
      ["На мелкое место", [45, 0.5], "Скорость упала вдвое: волна повернула круче и стала вдвое короче. Частота не изменилась."],
      ["Прямо", [0, 0.5], "Фронт вошёл весь сразу: волна укоротилась, но не повернула."],
      ["На глубокое", [45, 1.5], "Там волна быстрее. Синус угла получился больше единицы, и вся волна отразилась."],
    ],
    knobs: [["Угол падения", "°", 0, 80, 1, 45], ["Скорость справа", "×", 0.3, 1.8, 0.05, 0.6]],
    draw(g, [deg, n], t) {
      const a = deg * rad;
      const X = 500;
      const L = 62;
      const k = tau / L;
      const w = tau * 0.9;
      const s2 = sin(a) * n;
      const full = s2 >= 1;
      const k2 = k / n;
      const ky = k * sin(a);
      const kx = k * cos(a);
      const kx2 = full ? 0 : sqrt(k2 * k2 - ky * ky);
      const fall = full ? sqrt(ky * ky - k2 * k2) : 0;
      const R = full ? 1 : abs((kx - kx2) / (kx + kx2));
      const back = 0.5 * R + (full ? 0.35 : 0.06);
      pool(g, (x, y) => {
        const u = x - X;
        if (u < 0) return 0.62 * sin(kx * u - ky * (y - 300) - w * t) + 0.62 * back * sin(-kx * u - ky * (y - 300) - w * t);
        return 0.72 * (full ? exp(-fall * u) : 1) * sin(kx2 * u - ky * (y - 300) - w * t);
      });
      g.area([[X, 0], [1000, 0], [1000, 600], [X, 600]], n < 1 ? "#e8c88a30" : "#02102060");
      g.line([[X, 0], [X, 600]], white, 3);
      g.line([[180, 300], [820, 300]], "#ffffff90", 2, [8, 8]);
      const r = 230;
      g.ray([[X - cos(a) * r, 300 + sin(a) * r], [X, 300]], red, 5);
      g.ray([[X, 300], [X - cos(a) * r * 0.8, 300 - sin(a) * r * 0.8]], orange, 4);
      const c = full ? 0 : asin(s2);
      if (!full) g.ray([[X, 300], [X + cos(c) * r, 300 - sin(c) * r]], green, 5);
      g.text(n < 1 ? "мелко" : "глубоко", 900, 40, white, 22);
      return [["Угол отражения", `${deg}°`], ["Угол преломления", full ? "нет, всё отразилось" : show(c / rad, "°")], ["Длина волны справа", `×${show(n)}`], ["Частота", "не меняется"]];
    },
  },
  6: {
    law: "\\text{дифракция заметна при } d \\lesssim \\lambda",
    what: "Волна проходит через щель. Если щель намного шире волны, она идёт прямо, и по бокам тень. Если щель сравнима с длиной волны, то за ней волна расходится во все стороны.",
    use: "Поэтому слышно, что говорят за углом, а увидеть нельзя: звуковая волна около метра, а световая меньше микрона.",
    tries: [
      ["Узкая щель", [40, 60, 0], "Щель меньше волны: за ней почти ровные полукруги."],
      ["Широкая щель", [300, 40, 0], "Волна идёт пучком, по бокам спокойная вода."],
      ["Препятствие", [60, 60, 1], "Маленький столб волна просто обходит и смыкается за ним. Большой оставляет тень."],
    ],
    knobs: [["Размер", "", 20, 340, 10, 60], ["Длина волны", "", 30, 120, 5, 60], ["Что на пути", ["Щель", "Столб"], 0]],
    make: () => ({ key: "", field: [] as [number, number][] }),
    draw(g, [d, L, solid], t, s) {
      const X = 330;
      const k = tau / L;
      const w = tau * 0.8;
      const [cell, W, H] = [10, 68, 61];
      // Every open point sends its own circle, the sum is counted once for the given knobs.
      const key = `${d} ${L} ${solid}`;
      if (s.key !== key) {
        s.key = key;
        const step = min(8, L / 6);
        const open: number[] = [];
        const reach = solid ? 1100 : d / 2;
        for (let y = -reach + step / 2; y < reach; y += step) if (!solid || abs(y) > d / 2) open.push(y);
        s.field = list(W * H, (i) => {
          const x = (i % W) * cell + 6;
          const y = ((i / W) | 0) * cell - 300;
          let [a, b] = [0, 0];
          for (const q of open) {
            const r = hypot(x, y - q);
            const soft = solid ? clamp((1100 - abs(q)) / 500) : 1;
            const p = ((x / r) * step * soft) / sqrt(r * L);
            a += cos(k * r - 0.785) * p;
            b += sin(k * r - 0.785) * p;
          }
          return [a, b] as [number, number];
        });
      }
      const gain = solid ? 1 : clamp(sqrt((2 * L) / d), 1, 2.6);
      const [co, si] = [cos(w * t), sin(w * t)];
      pool(g, (x, y) => {
        if (x < X) return 0.75 * sin(k * (x - X) - w * t);
        const [u, v] = [(x - X - 6) / cell, y / cell];
        const [i, j] = [clamp(u | 0, 0, W - 2), clamp(v | 0, 0, H - 2)];
        const [p, q] = [clamp(u - i), clamp(v - j)];
        const f = s.field;
        const o = j * W + i;
        const z = (n: 0 | 1) => (f[o][n] * (1 - p) + f[o + 1][n] * p) * (1 - q) + (f[o + W][n] * (1 - p) + f[o + W + 1][n] * p) * q;
        return 0.75 * gain * (z(1) * co - z(0) * si);
      });
      if (solid) g.box(X, 300, 26, d, steel, 0, "", 4);
      else for (const q of [-1, 1]) { const h = 300 - d / 2; g.box(X, q < 0 ? h / 2 : 600 - h / 2, 26, h, steel, 0, "", 4); }
      if (!solid && L < d) {
        const a = asin(L / d);
        for (const q of [-1, 1]) g.line([[X, 300 + (q * d) / 2], [X + cos(a) * 700, 300 + (q * d) / 2 + q * sin(a) * 700]], fade(gold, 0.7), 3, [8, 8]);
      }
      g.arrow(60, 60, 110, 0, white, "", 7);
      const ratio = d / L;
      return [["Размер в длинах волны", show(ratio)], ["Расходится на угол", solid ? "огибает края" : ratio > 1 ? show(asin(1 / ratio) / rad, "°") : "во все стороны"], ["Дифракция", ratio < 1.5 ? "сильная" : ratio < 4 ? "заметная" : "слабая"]];
    },
  },
} as Scenes;
