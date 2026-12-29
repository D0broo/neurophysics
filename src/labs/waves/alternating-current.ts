import { abs, atan2, blend, blue, clamp, copper, cos, fade, floor, gold, green, hypot, list, max, min, mod, orange, rad, red, show, sin, sqrt, steel, tau, violet, white, type Pen, type Point, type Scenes, type Solid } from "../kit";
import { battery, block, bulb, coil, resistor } from "../shapes";

const wire = "#c07a48";
const arrow = (g: Pen, x: number, y: number, a: number, r: number, color: string, text: string) => r > 2 && g.arrow(x, y, cos(a) * r, -sin(a) * r, color, text, 6);
const plates = (g: Pen, x: number, y: number, q: number, w = 100) => {
  g.box(x, y - 13, w, 9, q >= 0 ? red : blue, 0, "", 2);
  g.box(x, y + 13, w, 9, q >= 0 ? blue : red, 0, "", 2);
  const n = Math.round(abs(q) * 6);
  list(n, (i) => {
    const px = x + ((i + 0.5) / n - 0.5) * w;
    g.ball(px, y - 27, 7, q > 0 ? red : blue, q > 0 ? "+" : "−", "#fff");
    g.ball(px, y + 27, 7, q > 0 ? blue : red, q > 0 ? "−" : "+", "#fff");
  });
};

export default {
  1: {
    law: "T = 2\\pi\\sqrt{LC}",
    what: "Заряженный конденсатор соединили с катушкой. Он разряжается, ток растёт, и вся энергия переходит в магнитное поле. Но катушка не даёт току сразу исчезнуть, и он заряжает конденсатор наоборот. Это тот же груз на пружине, только электрический.",
    use: "Так радиоприёмник выбирает станцию: крутишь ручку, меняется ёмкость, и контур откликается на другую частоту.",
    tries: [
      ["Вчетверо больше ёмкость", [40, 10, 0], "Конденсатор перезаряжается дольше, период вдвое больше."],
      ["Меньше индуктивность", [10, 2.5, 0], "Ток нарастает быстрее, и колебания вдвое чаще."],
      ["С сопротивлением", [10, 10, 0.4], "Каждый проход тока немного греет провода. Колебания затухают."],
    ],
    knobs: [["Ёмкость", "мкФ", 1, 50, 0.5, 10], ["Индуктивность", "мГн", 1, 40, 0.5, 10], ["Потери", "", 0, 1, 0.1, 0]],
    make: () => ({ way: 0 }),
    draw(g, [C, L, loss], t, s) {
      const T = tau * sqrt(C * L * 1e-9);
      const slow = 800;
      const w = tau / (T * slow);
      const e = Math.exp(-loss * 0.35 * t);
      const q = e * cos(w * t);
      const i = -e * sin(w * t);
      s.way += i * 150 * g.dt;
      const [x1, x2, y1, y2] = [150, 480, 90, 390];
      const ring: Point[] = [[x1, y1], [x2, y1], [x2, y2], [x1, y2], [x1, y1]];
      g.line([[x1, 226], [x1, y1], [x2, y1], [x2, 170]], wire, 7);
      g.line([[x1, 254], [x1, y2], [x2, y2], [x2, 310]], wire, 7);
      g.beads(ring, s.way, 40, 6, fade(blue, 0.35 + 0.65 * abs(i)));
      plates(g, x1, 240, q);
      if (abs(q) > 0.05) list(5, (j) => g.arrow(x1 - 40 + j * 20, 240 - Math.sign(q) * 8, 0, Math.sign(q) * 14, gold, "", 2));
      // The coil stands, its field goes along it.
      g.shine(x2, 240, 170, violet, i * i * 0.8);
      for (const side of [-1, 1]) for (const k of [1, 1.8]) {
        g.c.beginPath();
        g.c.ellipse(x2 + side * 34 * k, 240, 28 * k, 100 + 12 * k, 0, 0, tau);
        g.c.strokeStyle = fade(violet, abs(i) * 0.75);
        g.c.lineWidth = 3;
        g.c.stroke();
      }
      list(9, (j) => { g.c.beginPath(); g.c.ellipse(x2, 178 + j * 15.5, 30, 9, 0, 0, tau); g.c.strokeStyle = blend(copper, white, 0.15); g.c.lineWidth = 6; g.c.stroke(); });
      if (abs(i) > 0.08) g.arrow(310 - Math.sign(i) * 60 * abs(i), y1 - 30, 120 * i, 0, red, "", 6);
      g.text(show(C, "мкФ"), x1 + 100, 240, white, 19);
      g.text(show(L, "мГн"), x2 + 110, 240, white, 19);
      const bar = (x: number, k: number, color: string, name: string) => {
        g.box(x, 260, 60, 260, "#0a141a", 0, "", 6);
        g.box(x, 388 - k * 128, 54, max(1, k * 256), color, 0, "", 4);
        g.text(name, x, 414, color, 16);
      };
      bar(700, q * q, gold, "электр.");
      bar(790, i * i, violet, "магнит.");
      bar(880, max(0, 1 - q * q - i * i), red, "тепло");
      const from = max(0, t - 6);
      const line = (f: (t: number) => number) => list(181, (j): Point => { const x = from + (j / 180) * min(6, t); return [x, f(x)]; });
      g.graph({ at: [100, 470, 820, 80], x: [from, from + 6, "t"], y: [-1.1, 1.1, "заряд и ток"], lines: [[line((t) => Math.exp(-loss * 0.35 * t) * cos(w * t)), gold], [line((t) => -Math.exp(-loss * 0.35 * t) * sin(w * t)), red]] });
      return [["Период", show(T * 1000, "мс")], ["Частота", show(1 / T, "Гц")], ["Показано", "в 800 раз медленнее"]];
    },
  },
  2: {
    law: "\\mathcal{E} = BSN\\omega\\sin\\omega t",
    what: "Рамку крутят в магнитном поле, поток через неё всё время меняется, и в ней рождается ток. За пол-оборота он меняет направление, и получается ровная синусоида.",
    use: "На любой электростанции – от ветряка до атомной – крутится такой генератор. В розетке 50 полных колебаний в секунду.",
    tries: [
      ["Крутить быстрее", [1, 0.5, 100], "Вдвое чаще: вдвое больше и частота, и напряжение."],
      ["Сильнее магнит", [0.5, 1, 100], "Поле вдвое больше, напряжение вдвое больше, а частота та же."],
      ["Больше витков", [0.5, 0.5, 200], "Каждый виток даёт своё напряжение, и они складываются."],
    ],
    knobs: [["Оборотов в секунду", "", 0.1, 1.5, 0.1, 0.5], ["Поле B", "Тл", 0.1, 1, 0.1, 0.5], ["Витков", "", 20, 200, 20, 100]],
    view: [0.5, 0.28],
    make: () => ({ a: 0, line: [] as Point[] }),
    draw(g, [n, B, N], t, s) {
      const S = 0.02;
      const w = tau * n;
      s.a += w * g.dt;
      const most = B * S * N * w;
      const E = most * sin(s.a);
      if (g.dt) s.line.push([t, E]);
      if (s.line.length > 700) s.line.shift();
      g.mid = [370, 215];
      // At the start the frame stands across the field: the flux is largest, the voltage is zero.
      const [ux, uy] = [sin(s.a), cos(s.a)];
      const [half, z] = [95, 90];
      block(g, [-215, 0, 0], [100, 180, 210], red);
      block(g, [215, 0, 0], [100, 180, 210], blue);
      list(9, (i) => g.vector([-160, ((i % 3) - 1) * 62, (floor(i / 3) - 1) * 72], [155, ((i % 3) - 1) * 62, (floor(i / 3) - 1) * 72], fade(gold, 0.2 + B * 0.35), "", 1.5 + B * 1.5));
      const color = blend(copper, "#fff0c0", clamp(abs(E) / 14));
      const p = (side: number, d: number): Solid => [side * half * ux, side * half * uy, d];
      for (const o of N > 100 ? [-7, 0, 7] : [-3, 3]) {
        const q = (side: number, d: number): Solid => [side * (half + o) * ux, side * (half + o) * uy, d];
        for (const [a, b] of [[q(1, z), q(1, 0)], [q(1, 0), q(1, -z)], [q(-1, z), q(-1, 0)], [q(-1, 0), q(-1, -z)], [q(1, -z), q(-1, -z)], [q(1, z), q(-1, z)]] as [Solid, Solid][]) g.rod(a, b, color, 6);
      }
      g.face([p(1, z), p(-1, z), p(-1, -z), p(1, -z)], fade(green, 0.08 + 0.35 * abs(cos(s.a))), "", 0);
      g.rod([0, 0, -z - 70], [0, 0, z + 80], steel, 7);
      for (const [d, side] of [[z + 34, 1], [z + 66, -1]] as const) {
        list(16, (i) => { const [a, b] = [(i / 16) * tau, ((i + 1) / 16) * tau]; g.face([[cos(a) * 24, sin(a) * 24, d], [cos(b) * 24, sin(b) * 24, d], [cos(b) * 24, sin(b) * 24, d + 16], [cos(a) * 24, sin(a) * 24, d + 16]], "#e8a060", "#ffd9b0", 1); });
        block(g, [0, -34, d + 8], [16, 18, 16], "#30373e");
        g.rod([0, -42, d + 8], [side * 26, -150, d + 8], side > 0 ? red : blue, 5);
      }
      const dir = Math.sign(E);
      if (abs(E) > 0.3) for (const side of [-1, 1]) g.vector(p(side, z * 0.6 * side * dir), p(side, -z * 0.6 * side * dir), red, "", 5);
      g.flush();
      g.text("N", ...g.flat([-215, 0, 106]), white, 30);
      g.text("S", ...g.flat([215, 0, 106]), white, 30);
      bulb(g, 800, 130, 44, clamp((E / 12) ** 2));
      g.meter(800, 290, 74, 0.5 + E / 50, `${show(Math.round(E * 10) / 10)} В`, gold);
      const from = max(0, t - 5);
      g.graph({ at: [110, 460, 810, 95], x: [from, from + 5, "t, с"], y: [-20, 20, "ЭДС, В"], lines: [[s.line.filter((p: Point) => p[0] >= from), gold]] });
      return [["ЭДС сейчас", show(Math.round(E * 100) / 100, "В")], ["Наибольшая", show(most, "В")], ["Действующая", show(most / sqrt(2), "В")], ["Частота", show(n, "Гц")]];
    },
  },
  3: {
    law: "X_L = \\omega L, \\qquad X_C = \\frac{1}{\\omega C}",
    what: "Резистор мешает любому току одинаково. Катушка тем сильнее, чем быстрее он меняется, а конденсатор наоборот. И ещё они сдвигают ток: в катушке он отстаёт от напряжения на четверть периода, в конденсаторе – опережает.",
    use: "Конденсатор пропускает писк к маленькому динамику, катушка – бас к большому. Так разделяют частоты в колонках.",
    tries: [
      ["Резистор", [0, 50], "Ток и напряжение идут в такт. Частота ничего не меняет."],
      ["Катушка", [1, 150], "Частота втрое больше, и катушка мешает втрое сильнее: лампа почти погасла."],
      ["Конденсатор", [2, 150], "Конденсатору высокая частота нравится: лампа горит ярче."],
    ],
    knobs: [["Что включено", ["Резистор", "Катушка", "Конденсатор"], 1], ["Частота", "Гц", 10, 200, 5, 50]],
    draw(g, [kind, f], t) {
      const U = 100;
      const w = tau * f;
      const X = [60, w * 0.2, 1 / (w * 53e-6)][kind];
      const I = U / X;
      const shift = [0, -tau / 4, tau / 4][kind];
      const q = t * (0.9 + f / 90);
      const [u, i] = [sin(q), sin(q + shift)];
      g.line([[90, 150], [90, 70], [480, 70], [480, 330], [90, 330], [90, 190]], wire, 7);
      g.beads([[90, 330], [90, 70], [480, 70], [480, 330], [90, 330]], -cos(q + shift) * min(34, I * 8), 34, 6, blue);
      g.disc(90, 170, 36, "#13202a");
      g.ring(90, 170, 36, white, 4);
      g.line(list(25, (j): Point => [70 + j * 1.67, 170 - sin((j / 24) * tau) * 12]), white, 4);
      if (kind === 0) resistor(g, 285, 70, clamp(I / 6), "60 Ом");
      if (kind === 1) { g.box(285, 70, 130, 40, "#101d25"); coil(g, 225, 345, 70, 26, 8); g.shine(285, 70, 110, violet, i * i * 0.6); }
      if (kind === 2) { g.box(285, 70, 44, 40, "#101d25", 0, "", 0); g.box(272, 70, 8, 80, u > 0 ? red : blue, 0, "", 2); g.box(298, 70, 8, 80, u > 0 ? blue : red, 0, "", 2); g.shine(285, 70, 80, gold, u * u * 0.6); }
      bulb(g, 285, 330, 38, clamp((I / 4.5) ** 1.4));
      g.meter(480, 200, 52, I / 8, `${show(I)} А`, red);
      // Turning arrows: their heights are the values now.
      const [cx, cy] = [650, 190];
      g.ring(cx, cy, 110, "#ffffff30", 2);
      arrow(g, cx, cy, q, 110, blue, "U");
      arrow(g, cx, cy, q + shift, 44 + min(1, I / 6) * 56, red, "I");
      g.graph({
        at: [100, 420, 820, 125], x: [0, 3, "периоды"], y: [-1.15, 1.15, "u и i"],
        lines: [[(x) => sin(q + (x - 3) * tau), blue], [(x) => sin(q + shift + (x - 3) * tau) * (0.4 + 0.5 * min(1, I / 6)), red]], dots: [[3, u, blue], [3, i * (0.4 + 0.5 * min(1, I / 6)), red]],
      });
      g.graph({ at: [810, 90, 150, 200], x: [10, 200, "ν"], y: [0, 260, "X, Ом"], lines: [[(f) => min(260, [60, tau * f * 0.2, 1 / (tau * f * 53e-6)][kind]), green]], dots: [[f, min(260, X), green]] });
      return [["Сопротивление", show(X, "Ом")], ["Ток", show(I, "А")], ["Ток", ["идёт в такт", "отстаёт на 90°", "опережает на 90°"][kind]]];
    },
  },
  4: {
    law: "\\omega L = \\frac{1}{\\omega C} \\Rightarrow \\omega_0 = \\frac{1}{\\sqrt{LC}}",
    what: "Напряжения катушки и конденсатора всегда смотрят в противоположные стороны. На резонансной частоте они равны и гасят друг друга. Остаётся только резистор, и ток вырастает до предела. При этом на самой катушке напряжение может быть в разы больше, чем у источника!",
    use: "Так ловят радиостанцию. А в силовых сетях случайный резонанс пробивает изоляцию.",
    tries: [
      ["Ниже резонанса", [40, 10], "Конденсатор мешает сильнее катушки, ток маленький."],
      ["Резонанс", [71, 10], "Векторы катушки и конденсатора сократились, ток наибольший."],
      ["Больше сопротивление", [71, 60], "Пик низкий и пологий: такой контур плохо отличает одну частоту от другой."],
    ],
    knobs: [["Частота", "Гц", 20, 150, 1, 60], ["Сопротивление", "Ом", 5, 100, 5, 10]],
    draw(g, [f, R], t) {
      const [L, C, U] = [0.1, 50e-6, 20];
      const X = (f: number) => [tau * f * L, 1 / (tau * f * C)];
      const [XL, XC] = X(f);
      const cur = (f: number) => U / hypot(R, X(f)[0] - X(f)[1]);
      const I = cur(f);
      const f0 = 1 / (tau * sqrt(L * C));
      g.line([[70, 140], [70, 70], [500, 70], [500, 330], [70, 330], [70, 180]], wire, 7);
      const q = t * 4;
      g.beads([[70, 330], [70, 70], [500, 70], [500, 330], [70, 330]], -cos(q) * min(34, I * 18), 34, 6, blue);
      g.disc(70, 160, 32, "#13202a");
      g.ring(70, 160, 32, white, 4);
      g.line(list(25, (j): Point => [52 + j * 1.5, 160 - sin((j / 24) * tau) * 11]), white, 4);
      resistor(g, 170, 70, clamp((I * I * R) / 40), `${R} Ом`);
      coil(g, 270, 350, 70, 22, 6);
      g.box(430, 70, 30, 30, "#101d25", 0, "", 0);
      g.box(421, 70, 7, 64, red, 0, "", 2);
      g.box(439, 70, 7, 64, blue, 0, "", 2);
      bulb(g, 285, 330, 38, clamp(I / 2) ** 1.3);
      g.meter(285, 205, 56, I / 4.2, `${show(I)} А`, red);
      // Arrows of the voltages.
      const [x, y] = [690, 212];
      const k = 165 / max(24, I * XL, I * XC, I * R);
      g.arrow(x, y, I * R * k, 0, green, "UR", 6);
      g.arrow(x - 10, y, 0, -I * XL * k, violet, "UL", 6);
      g.arrow(x + 10, y, 0, I * XC * k, orange, "UC", 6);
      const d = I * (XL - XC) * k;
      g.line([[x, y - d], [x + I * R * k, y - d], [x + I * R * k, y]], "#ffffff40", 2, [6, 6]);
      g.arrow(x, y, I * R * k, -d, white, abs(d) > 16 ? "U" : "", 4);
      g.graph({ at: [110, 430, 800, 110], x: [20, 150, "ν, Гц"], y: [0, max(0.4, (U / R) * 1.1), "I, А"], lines: [[[[f0, 0], [f0, (U / R) * 1.1]], "#ffffff40", [6, 7]], [cur, red]], dots: [[f, I, red]] });
      const phi = atan2(XL - XC, R) / rad;
      return [["Резонансная частота", show(f0, "Гц")], ["Ток", show(I, "А")], ["Напряжение на катушке", show(I * XL, "В")], ["Напряжение источника", show(U, "В")], ["Сдвиг фаз", show(phi, "°")]];
    },
  },
  5: {
    law: "P = UI\\cos\\varphi, \\qquad U = \\frac{U_m}{\\sqrt 2}",
    what: "Мощность в каждый миг – это напряжение умножить на ток. Когда они в такт, она всегда положительна, и всё идёт в дело. Когда сдвинуты, часть времени энергия возвращается обратно в сеть: синие куски на графике.",
    use: "Заводы платят за сдвиг фаз, потому что лишний ток греет провода впустую. Его убирают конденсаторами.",
    tries: [
      ["Чайник", [220, 9, 0], "Чистое сопротивление: cos φ = 1, вся мощность полезна."],
      ["Мотор", [220, 9, 45], "Тот же ток, а полезной мощности только 71 %."],
      ["Чистая катушка", [220, 9, 90], "Энергия качается туда и обратно. Ток есть, а работы нет."],
    ],
    knobs: [["Напряжение", "В", 100, 240, 10, 220], ["Ток", "А", 1, 16, 1, 9], ["Сдвиг фаз", "°", -90, 90, 5, 30]],
    draw(g, [U, I, deg], t) {
      const phi = deg * rad;
      const q = t * 0.35;
      const [x0, wide, y1, y2] = [90, 640, 150, 435];
      const u = (x: number) => sin((x + q) * tau);
      const i = (x: number) => sin((x + q) * tau - phi);
      const top = 2 * U * I;
      const n = 320;
      const line = (f: (x: number) => number, cy: number, k: number) => list(n + 1, (j): Point => [x0 + (j / n) * wide, cy - f((j / n) * 2) * k]);
      g.line([[x0, y1], [x0 + wide, y1]], "#ffffff40", 2);
      g.glow(line(u, y1, 40 + U * 0.25), blue, 4);
      g.glow(line(i, y1, 20 + I * 4.5), red, 4);
      g.text("u", x0 - 26, y1 - 30, blue, 24);
      g.text("i", x0 - 26, y1 + 20, red, 24);
      // The power, gold for spent, blue for returned.
      const h = 60 + clamp(top / 7700) * 105;
      const p = line((x) => u(x) * i(x), y2, h);
      for (const [color, up] of [[gold, 1], [blue, -1]] as const) {
        const part = p.map(([x, y]): Point => [x, up > 0 ? min(y, y2) : max(y, y2)]);
        g.area([[x0, y2], ...part, [x0 + wide, y2]], fade(color, 0.45));
      }
      g.line([[x0, y2], [x0 + wide, y2]], "#ffffff70", 2);
      g.line(p, gold, 4);
      const mean = (cos(phi) / 2) * h;
      g.line([[x0, y2 - mean], [x0 + wide, y2 - mean]], green, 3, [9, 7]);
      g.text("средняя P", x0 + wide - 60, y2 - mean - 18, green, 17);
      g.text("p", x0 - 26, y2 - 50, gold, 24);
      g.text("в дело", x0 + 40, 568, gold, 18);
      g.text("обратно в сеть", x0 + 190, 568, blue, 18);
      const [cx, cy] = [860, 160];
      g.ring(cx, cy, 90, "#ffffff30", 2);
      arrow(g, cx, cy, 0.3, 90, blue, "U");
      arrow(g, cx, cy, 0.3 - phi, 70, red, "I");
      const P = U * I * cos(phi);
      bulb(g, 860, 340, 46, clamp(P / 2500));
      g.text(show(Math.round(P), "Вт"), 860, 430, green, 30);
      return [["Полезная мощность", show(Math.round(P), "Вт")], ["Полная U·I", show(U * I, "В·А")], ["cos φ", show(Math.round(cos(phi) * 1000) / 1000)], ["Амплитуда напряжения", show(U * sqrt(2), "В")]];
    },
  },
  6: {
    law: "\\frac{U_1}{U_2} = \\frac{N_1}{N_2}",
    what: "Переменный ток в первой обмотке создаёт в железе переменный поток. Он проходит и через вторую обмотку и в каждом её витке рождает одинаковое напряжение. Больше витков – больше вольт. С постоянным током поток не меняется, и на выходе ноль.",
    use: "По проводам гонят сотни киловольт: ток маленький и потерь мало. Перед домом трансформатор возвращает привычные 220 В.",
    tries: [
      ["Повысить", [100, 400, 0], "Витков вчетверо больше, и напряжение вчетверо больше: 880 В. Зато ток вчетверо меньше."],
      ["Понизить", [400, 20, 0], "Так зарядка делает из 220 В безопасные 11."],
      ["Постоянный ток", [200, 100, 1], "Поток есть, но он не меняется. Вторая обмотка молчит, а первая сгорит от большого тока."],
    ],
    knobs: [["Витков N₁", "", 20, 400, 20, 200], ["Витков N₂", "", 20, 400, 20, 100], ["Подаём", ["Переменный 220 В", "Постоянный"], 0]],
    draw(g, [n1, n2, flat], t) {
      const w = t * 4;
      const flow = flat ? 1 : sin(w);
      const U2 = flat ? 0 : (220 * n2) / n1;
      const { c } = g;
      const [x1, x2, y1, y2, d] = [340, 660, 110, 430, 62];
      // The iron core.
      c.beginPath();
      c.rect(x1 - d / 2, y1 - d / 2, x2 - x1 + d, y2 - y1 + d);
      c.rect(x1 + d / 2, y1 + d / 2, x2 - x1 - d, y2 - y1 - d);
      const fill = c.createLinearGradient(0, y1 - d, 0, y2 + d);
      fill.addColorStop(0, "#8b98a4");
      fill.addColorStop(1, "#39444e");
      c.fillStyle = fill;
      c.fill("evenodd");
      c.strokeStyle = "#c3ced8";
      c.lineWidth = 2;
      c.stroke();
      list(5, (i) => { const o = -20 + i * 10; g.line([[x1 + o, y1 + o], [x2 - o, y1 + o], [x2 - o, y2 - o], [x1 + o, y2 - o], [x1 + o, y1 + o]], "#00000028", 2); });
      const path: Point[] = [[x1, y2], [x1, y1], [x2, y1], [x2, y2], [x1, y2]];
      g.line(path, fade(green, 0.2 + 0.4 * abs(flow)), 5 + 11 * abs(flow));
      const shift = flat ? 0 : -cos(w) * 30;
      list(8, (i) => {
        const way = flow >= 0 ? 1 : -1;
        const s = mod(i * 156 + shift, 1280);
        const at: Point = s < 320 ? [x1, y2 - s] : s < 640 ? [x1 + s - 320, y1] : s < 960 ? [x2, y1 + s - 640] : [x2 - s + 960, y2];
        const u: Point = s < 320 ? [0, -1] : s < 640 ? [1, 0] : s < 960 ? [0, 1] : [-1, 0];
        const k = 14 * way * abs(flow);
        if (abs(k) > 2) g.arrow(at[0] - u[0] * k, at[1] - u[1] * k, u[0] * k * 2, u[1] * k * 2, green, "", 4);
      });
      const winding = (x: number, n: number, color: string, side: number) => {
        const turns = clamp(Math.round(n / 20), 2, 20);
        const h = 220;
        const step = min(24, h / turns);
        const from = 270 - (turns * step) / 2;
        list(turns, (i) => { const y = from + (i + 0.5) * step; g.line([[x - d / 2 - 8, y + 4], [x + d / 2 + 8, y - 4]], blend(color, "#02060a", 0.35), min(11, step * 0.8)); g.line([[x - d / 2 - 8, y + 3], [x + d / 2 + 8, y - 5]], color, min(7, step * 0.5)); });
        const X = x + side * (d / 2 + 8);
        const out = x + side * 190;
        g.line([[X, from + step / 2], [X + side * 40, from + step / 2], [X + side * 40, 170], [out, 170]], color, 6);
        g.line([[X, from + (turns - 0.5) * step], [X + side * 40, from + (turns - 0.5) * step], [X + side * 40, 370], [out, 370]], color, 6);
        g.line([[out, 170], [out, 370]], color, 6);
        g.text(`N = ${n}`, x, 500, color, 22);
        return out;
      };
      const a = winding(x1, n1, copper, -1);
      const b = winding(x2, n2, "#e8c060", 1);
      if (flat) battery(g, a, 270, -Math.PI / 2, "");
      else {
        g.disc(a, 270, 38, "#13202a");
        g.ring(a, 270, 38, white, 4);
        g.line(list(25, (j): Point => [a - 22 + j * 1.8, 270 - sin((j / 24) * tau) * 13]), white, 4);
      }
      const P = flat ? 0 : clamp(U2 / 220);
      bulb(g, b, 270, 42, (flat ? 0 : sin(w) ** 2 * 0.3 + 0.7) * P ** 0.7);
      g.text(flat ? "постоянный" : "220 В", a, 420, blue, 24);
      g.text(show(U2, "В"), b, 420, gold, 28);
      const I2 = U2 / 200;
      return [["Напряжение на выходе", show(U2, "В")], ["Коэффициент", show(n1 / n2)], ["Ток лампы (200 Ом)", show(I2, "А")], ["Ток из сети", flat ? "очень большой" : show((U2 * I2) / 220, "А")]];
    },
  },
} as Scenes;
