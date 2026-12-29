import { abs, blend, blue, clamp, cos, exp, fade, gold, green, list, max, min, orange, pink, rad, red, show, sin, sqrt, steel, tau, violet, white, wood, type Pen, type Point, type Scenes } from "../kit";

// A pendulum that hangs from (x, y).
function bob(g: Pen, x: number, y: number, a: number, long: number, r: number, color: string, text = "") {
  const [u, v] = [x + sin(a) * long, y + cos(a) * long];
  g.line([[x, y], [u, v]], "#dfe9f0", 3);
  g.ball(u, v, r, color, text);
  return [u, v] as Point;
}

export default {
  1: {
    law: "x = A\\cos(\\omega t + \\varphi_0)",
    what: "Шарик на пружине ходит вверх-вниз, а рядом по кругу равномерно едет точка. Их высота всегда одинакова! Колебание – это тень кругового движения. Если тянуть бумагу под шариком, он нарисует косинусоиду.",
    use: "Так колеблются струна, ток в розетке, атомы в кристалле и вода у причала.",
    tries: [
      ["Больше размах", [90, 0.5, 0], "Амплитуда выросла, а период остался прежним: 2 секунды."],
      ["Чаще", [60, 1.5, 0], "Частота втрое больше. На бумаге втрое больше волн."],
      ["Сдвиг фазы", [60, 0.5, 90], "Фаза 90°: движение то же, но начинается с середины. Косинус превратился в минус синус."],
    ],
    knobs: [["Амплитуда", "мм", 10, 100, 5, 70], ["Частота", "Гц", 0.2, 2, 0.1, 0.5], ["Начальная фаза", "°", 0, 360, 15, 0]],
    draw(g, [A, f, deg], t) {
      const k = 1.25;
      const w = tau * f;
      const at = (t: number) => A * cos(w * t + deg * rad);
      const cy = 290;
      const y = cy - at(t) * k;
      const a = w * t + deg * rad;
      g.box(330, 60, 120, 24, wood);
      g.spring(330, 72, 330, y - 24);
      // Turned by a quarter, so that the height is a cosine.
      const [cx, r] = [130, A * k];
      g.ring(cx, cy, r, "#ffffff50", 3);
      const p: Point = [cx - sin(a) * r, cy - cos(a) * r];
      g.line([[cx, cy], p], fade(gold, 0.6), 3);
      g.line([p, [330, y]], fade(white, 0.4), 2, [6, 7]);
      g.ball(...p, 13, gold);
      g.ball(330, y, 26, red);
      // The paper goes to the right.
      const wide = 520;
      const speed = 130;
      g.box(710, cy, wide + 30, 360, "#0b161c", 0, "", 10);
      list(5, (i) => g.line([[450, cy - 160 + i * 80], [970, cy - 160 + i * 80]], "#ffffff14", 2));
      const line = list(261, (i): Point => [450 + i * 2, cy - at(t - (i * 2) / speed) * k]);
      g.glow(line, green, 4);
      g.line([[330, y], [450, y]], fade(red, 0.5), 2, [6, 7]);
      const T = speed / f;
      const lag = ((((a % tau) + tau) % tau) / tau) * T;
      if (lag + T < wide) g.span(450 + lag, cy + 174, 450 + lag + T, cy + 174, `T = ${show(1 / f)} с`, white, 26);
      g.span(925, cy, 925, cy - A * k, "A", gold, 20);
      const v = -A * w * sin(a);
      g.arrow(376, y, 0, -clamp(v / 4, -120, 120), blue, "v", 5);
      return [["Смещение", show(at(t), "мм")], ["Скорость", show(v / 1000, "м/с")], ["Период", show(1 / f, "с")], ["Круговая частота", show(w, "рад/с")]];
    },
  },
  2: {
    law: "T = 2\\pi\\sqrt{\\frac{l}{g}}",
    what: "Период маятника зависит только от длины нити и притяжения планеты. Масса не важна: тяжёлый шар тянет сильнее, но его и труднее разогнать. Потяни шарик в сторону и отпусти.",
    use: "Маятник держит ход часов. По изменению его периода геологи находят под землёй руду и пустоты.",
    tries: [
      ["Тяжёлый шар", [1, 5, 20, 0], "Масса в 5 раз больше, а период тот же самый: 2 секунды."],
      ["Вдвое длиннее", [2, 1, 20, 0], "Нить вдвое длиннее, период в √2 = 1,41 больше. Чтобы удвоить период, нужна нить вчетверо длиннее."],
      ["На Луне", [1, 1, 20, 1], "Притяжение в 6 раз слабее, маятник качается в 2,5 раза медленнее."],
    ],
    knobs: [["Длина нити", "м", 0.2, 2, 0.05, 1], ["Масса", "кг", 0.5, 5, 0.5, 1], ["Отклонение", "°", 2, 60, 1, 20], ["Где", ["Земля", "Луна", "Юпитер"], 0]],
    again: true,
    make: ([, , deg]) => ({ a: deg * rad, w: 0, turns: 0, last: 0, T: 0, trail: [] as Point[] }),
    draw(g, [l, m, deg, where], t, s) {
      const G = [9.81, 1.62, 24.8][where];
      const n = 16;
      for (let i = 0; i < n; i++) {
        const before = s.a;
        s.w -= (G / l) * sin(s.a) * (g.dt / n);
        s.a += s.w * (g.dt / n);
        if (before < 0 && s.a >= 0) { if (s.last) s.T = t - s.last; s.last = t; s.turns++; }
      }
      const [x, y] = [360, 50];
      const long = l * 225;
      g.box(x, y - 14, 260, 22, wood);
      list(13, (i) => { const a = (i - 6) * 10 * rad; g.line([[x + sin(a) * 60, y + cos(a) * 60], [x + sin(a) * 74, y + cos(a) * 74]], "#ffffff70", 2); });
      const arc = list(41, (i): Point => { const a = (i / 20 - 1) * deg * rad; return [x + sin(a) * long, y + cos(a) * long]; });
      g.line(arc, "#ffffff40", 2, [6, 8]);
      g.line([[x, y], [x, y + long]], "#ffffff30", 2, [6, 8]);
      const r = 14 + m * 5;
      const [u, v] = bob(g, x, y, s.a, long, r, [orange, steel, pink][where], `${show(m)}`);
      g.arrow(u, v, 0, 40 + G * 3, blue, "mg", 5);
      const back = -sin(s.a) * (50 + G * 5);
      if (abs(back) > 4) g.arrow(u, v, cos(s.a) * back, -sin(s.a) * back, green, "F", 6);
      g.grab(x + sin(deg * rad) * long, y + cos(deg * rad) * long, (px, py) => ({ 2: abs(Math.atan2(px - x, py - y) / rad) }), r);
      const T0 = tau * sqrt(l / G);
      // The longer way of a big swing.
      const T = T0 * (1 + (deg * rad) ** 2 / 16 + (11 * (deg * rad) ** 4) / 3072);
      g.graph({ at: [690, 100, 260, 260], x: [0, 2, "l, м"], y: [0, 7.5, "T, с"], lines: [...[9.81, 1.62, 24.8].map((G, i): [(x: number) => number, string, number[]] => [(l) => tau * sqrt(l / G), i === where ? "#0000" : "#ffffff30", [5, 8]]), [(l) => tau * sqrt(l / G), orange]], dots: [[l, T0, orange]] });
      g.box(820, 480, 230, 84, "#04100a", 0, "", 10);
      g.text(show(t, "с", 3), 820, 468, green, 34);
      g.text(`качаний: ${s.turns}`, 820, 504, "#a9bfb4", 18);
      return [["Период по формуле", show(T0, "с")], ["Период при таком размахе", show(T, "с")], ["Скорость внизу", show(sqrt(2 * G * l * (1 - cos(deg * rad))), "м/с")]];
    },
  },
  3: {
    law: "T = 2\\pi\\sqrt{\\frac{m}{k}}",
    what: "Чем тяжелее груз, тем ленивее он разгоняется, и период растёт. Чем жёстче пружина, тем сильнее она возвращает груз, и период падает. От размаха и даже от планеты период не зависит.",
    use: "Так подбирают подвеску автомобиля. А на орбите, где весов нет, космонавта взвешивают на пружинном кресле по периоду колебаний.",
    tries: [
      ["Масса вчетверо больше", [4, 100, 8], "Период вдвое больше: масса стоит под корнем."],
      ["Жёсткая пружина", [1, 400, 8], "Жёсткость вчетверо больше, период вдвое меньше."],
      ["Больший размах", [1, 100, 14], "Идти дальше, но и скорость больше. Период тот же: 0,63 с."],
    ],
    knobs: [["Масса", "кг", 0.5, 5, 0.5, 1], ["Жёсткость", "Н/м", 40, 400, 10, 100], ["Размах", "см", 2, 15, 1, 8]],
    draw(g, [m, k, A], t) {
      const w = sqrt(k / m);
      const kx = 13;
      const floor_ = 330;
      const [x0, wall] = [440, 70];
      const x = A * cos(w * t);
      const size = 60 + m * 13;
      g.ground(floor_, 40, 900);
      g.box(wall - 16, 230, 32, 200, wood);
      const X = x0 + x * kx;
      const y = floor_ - size / 2 - 8;
      g.spring(wall, y, X - size / 2, y);
      g.box(X, y, size, size, orange, 0, `${show(m)} кг`, 8);
      list(2, (i) => g.ball(X + (i ? 1 : -1) * size * 0.3, floor_ - 7, 7, steel));
      g.line([[x0, 120], [x0, floor_]], "#ffffff40", 2, [6, 8]);
      g.text("равновесие", x0, 104, "#a9bfb4", 17);
      for (const s of [-1, 1]) g.line([[x0 + s * A * kx, 150], [x0 + s * A * kx, floor_]], fade(gold, 0.4), 2, [4, 7]);
      const F = -k * (x / 100);
      if (abs(F) > 0.2) g.arrow(X, y - size / 2 - 22, clamp(F * 5, -240, 240), 0, green, "F", 7);
      const v = -(A / 100) * w * sin(w * t);
      if (abs(v) > 0.03) g.arrow(X, y - size / 2 - 58, clamp(v * 90, -240, 240), 0, blue, "v", 6);
      g.grab(x0 + A * kx, y, (px) => ({ 2: abs(px - x0) / kx }), 30);
      const from = max(0, t - 4);
      g.graph({ at: [130, 430, 740, 115], x: [from, from + 4, "t, с"], y: [-16, 16, "x, см"], lines: [[list(241, (i): Point => { const q = from + (i / 240) * (t - from); return [q, A * cos(w * q)]; }), orange]], dots: [[t, x, orange]] });
      return [["Период", show(tau / w, "с")], ["Сила пружины", show(F, "Н")], ["Скорость", show(v, "м/с")], ["Наибольшая скорость", show((A / 100) * w, "м/с")]];
    },
  },
  4: {
    law: "\\frac{kx^2}{2} + \\frac{mv^2}{2} = \\frac{kA^2}{2}",
    what: "Энергия всё время переливается: по краям вся она в пружине, посередине вся в движении. Сумма не меняется, пока нет трения. Включи трение, и энергия понемногу уйдёт в тепло.",
    use: "Амортизатор машины нарочно забирает эту энергию, иначе она качалась бы после каждой кочки.",
    tries: [
      ["Без трения", [10, 0], "Общий столбик стоит на месте, качание вечное."],
      ["Вдвое больше размах", [20, 0], "Энергия зависит от квадрата амплитуды: вчетверо больше."],
      ["С трением", [20, 0.5], "Каждое качание меньше предыдущего. Энергия стала теплом."],
    ],
    knobs: [["Размах", "см", 4, 20, 1, 14], ["Трение", "", 0, 2, 0.1, 0]],
    again: true,
    draw(g, [A, c], t) {
      const [m, k] = [1, 40];
      const h = c / (2 * m);
      const w = sqrt(k / m - h * h);
      const e = exp(-h * t);
      const x = A * e * (cos(w * t) + (h / w) * sin(w * t));
      const v = (-A * e * (k / m) * sin(w * t)) / w;
      const W0 = (k * (A / 100) ** 2) / 2;
      const Ws = (k * (x / 100) ** 2) / 2;
      const Wk = (m * (v / 100) ** 2) / 2;
      const heat = W0 - Ws - Wk > 1e-9 ? W0 - Ws - Wk : 0;
      const [cx, base, kx] = [330, 470, 12];
      // A valley: the height is the energy of the spring.
      const up = 270 / 0.8;
      const form = (x: number) => ((k * (x / 100) ** 2) / 2) * up;
      const curve = list(89, (i): Point => { const q = (i - 44) * 0.5; return [cx + q * kx, base - form(q)]; });
      g.area([...curve, [cx + 22 * kx, base + 60], [cx - 22 * kx, base + 60]], fade(violet, 0.16));
      g.line(curve, violet, 5);
      const level = (Ws + Wk) * up;
      const reach = sqrt(((Ws + Wk) * 2) / k) * 100;
      g.line([[cx - reach * kx, base - level], [cx + reach * kx, base - level]], gold, 3, [8, 7]);
      g.text("вся энергия", cx, base - level - 20, gold, 17);
      const [X, Y] = [cx + x * kx, base - form(x)];
      if (Wk * up > 6) g.arrow(X, Y - 16, 0, -(Wk * up - 16), blue, "", 5);
      g.ball(X, Y - 14, 18, orange);
      g.spring(20, 110, X, 110);
      g.box(X + 26, 110, 52, 52, orange, 0, "", 8);
      g.line([[X, 140], [X, Y - 34]], "#ffffff30", 2, [4, 7]);
      const bar = (i: number, W: number, color: string, name: string) => {
        const H = (W / 0.8) * 400;
        g.box(690 + i * 80, 500 - H / 2, 52, max(1, H), color, 0, "", 4);
        g.text(name, 690 + i * 80, 528, color, 17);
      };
      bar(0, Ws, violet, "пружина");
      bar(1, Wk, blue, "движ.");
      bar(2, heat, red, "тепло");
      bar(3, W0, gold, "всего");
      g.line([[650, 500], [970, 500]], "#ffffff70", 3);
      return [["Энергия пружины", show(Ws, "Дж")], ["Энергия движения", show(Wk, "Дж")], ["Ушло в тепло", show(heat, "Дж")], ["Было сначала", show(W0, "Дж")]];
    },
  },
  5: {
    law: "\\nu = \\nu_0",
    what: "Мотор раскачивает верхнюю планку, а на ней висит маятник. Если толкать не в такт, он почти не отвечает. Но попади в его собственную частоту, и каждый толчок добавит размаха.",
    use: "Из-за резонанса солдаты не идут по мосту в ногу. Зато он помогает настроить радио, раскачать качели и увидеть органы на МРТ.",
    tries: [
      ["Слишком медленно", [0.4, 0.15], "Маятник просто едет вместе с планкой."],
      ["В такт", [0.8, 0.15], "Частота совпала с собственной, размах вырос во много раз."],
      ["В такт, но в масле", [0.8, 1], "Трение съедает энергию толчков, и пик на графике низкий и широкий."],
    ],
    knobs: [["Частота толчков", "Гц", 0.2, 2, 0.02, 0.6], ["Трение", "", 0.1, 1.5, 0.05, 0.15]],
    make: () => ({ x: 0, v: 0, phase: 0 }),
    draw(g, [f, c], _, s) {
      const f0 = 0.8;
      const [w, w0] = [tau * f, tau * f0];
      const push = 1.2;
      const n = 10;
      for (let i = 0; i < n; i++) {
        const dt = g.dt / n;
        s.phase += w * dt;
        s.v += (-w0 * w0 * (s.x - push * sin(s.phase)) - c * 2 * s.v) * dt;
        s.x += s.v * dt;
      }
      const top = push * sin(s.phase);
      const kx = 14;
      const [cx, cy] = [330, 90];
      const X = cx + top * kx;
      g.box(cx, 52, 420, 14, "#33424e");
      g.box(X, cy - 10, 170, 22, wood);
      // The motor with a crank.
      g.ball(60, cy - 10, 34, steel);
      const pin: Point = [60 + sin(s.phase) * 20, cy - 10 + cos(s.phase) * 20];
      g.line([pin, [X - 85, cy - 10]], white, 5);
      g.ball(...pin, 8, red);
      const long = 330;
      const a = clamp((s.x - top) * kx, -300, 300) / long;
      if (c > 0.6) g.area([[30, 300], [630, 300], [630, 560], [30, 560]], fade(gold, 0.16), fade(gold, 0.5), 2);
      const size = (f: number) => (push * w0 * w0) / sqrt((w0 * w0 - (tau * f) ** 2) ** 2 + (2 * c * tau * f) ** 2);
      const swing = size(f);
      for (const q of [-1, 1]) { const b = clamp((q * swing * kx) / long, -1, 1); g.line([[cx, cy], [cx + sin(b) * long, cy + cos(b) * long]], "#ffffff30", 2, [6, 8]); }
      bob(g, X, cy, a, long, 32, blend(blue, red, clamp(swing / 15)));
      g.graph({ at: [700, 120, 250, 330], x: [0.2, 2, "ν, Гц"], y: [0, 22, "размах, см"], lines: [[[[f0, 0], [f0, 22]], "#ffffff40", [5, 7]], [size, gold]], dots: [[f, min(22, swing), gold]] });
      return [["Собственная частота", show(f0, "Гц")], ["Размах толчков", show(push, "см")], ["Установится размах", show(swing, "см")], ["Усиление", `×${show(swing / push)}`]];
    },
  },
  6: {
    law: "x = x_1 + x_2, \\qquad \\nu_б = |\\nu_1 - \\nu_2|",
    what: "Два колебания складываются в каждый момент: где оба вверх, там сумма большая, где навстречу – почти ноль. Если частоты чуть разные, звук то усиливается, то затихает. Это биения. А под прямым углом колебания рисуют фигуру Лиссажу.",
    use: "По биениям настраивают гитару: когда они пропали, струны звучат одинаково.",
    tries: [
      ["Биения", [2, 2.3, 0, 0], "Разница 0,3 Гц: звук усиливается и затихает каждые 3,3 секунды."],
      ["В противофазе", [2, 2, 180, 0], "Одинаковые частоты навстречу: сумма ноль. Так работают наушники с шумоподавлением."],
      ["Лиссажу 2 : 3", [2, 3, 90, 1], "Одно колебание по горизонтали, другое по вертикали. Отношение частот видно по числу петель."],
    ],
    knobs: [["Частота первого", "Гц", 1, 4, 0.1, 2], ["Частота второго", "Гц", 1, 4, 0.1, 2.3], ["Сдвиг фазы", "°", 0, 360, 15, 0], ["Сложить", ["Вдоль одной прямой", "Под прямым углом"], 0]],
    tone: ([f1, f2, deg, cross]) => (!cross && f1 === f2 && deg === 180 ? [] : [[220 + f1, 0.4], [220 + f2, 0.4]]),
    draw(g, [f1, f2, deg, cross], t) {
      const d = deg * rad;
      const q = t * 0.35;
      const one = (t: number) => sin(tau * f1 * t);
      const two = (t: number) => sin(tau * f2 * t + d);
      if (cross) {
        const [cx, cy, r] = [420, 330, 190];
        g.box(cx, cy, r * 2 + 40, r * 2 + 40, "#0b161c", 0, "", 12);
        g.line(list(900, (i): Point => { const u = q - i * 0.006; return [cx + one(u) * r, cy - two(u) * r]; }), fade(green, 0.35), 2);
        g.glow(list(160, (i): Point => { const u = q - i * 0.003; return [cx + one(u) * r, cy - two(u) * r]; }), green, 4);
        const [x, y] = [cx + one(q) * r, cy - two(q) * r];
        g.line([[x, 70], [x, y]], fade(red, 0.5), 2, [6, 7]);
        g.line([[720, y], [x, y]], fade(blue, 0.5), 2, [6, 7]);
        g.ball(x, 70, 15, red);
        g.ball(720, y, 15, blue);
        g.shine(x, y, 60, green);
        g.ball(x, y, 12, green);
        g.text("первое", 180, 70, red, 20);
        g.text("второе", 800, 330, blue, 20);
      } else {
        const wide = 3.4;
        const row = (cy: number, f: (t: number) => number, color: string, name: string, k: number) => {
          g.line([[60, cy], [830, cy]], "#ffffff25", 2);
          const p = list(520, (i): Point => [60 + (i / 519) * 770, cy - f(q - ((519 - i) / 519) * wide) * k]);
          g.glow(p, color, 4);
          g.ball(900, cy - f(q) * k, 15, color);
          g.line([[830, cy - f(q) * k], [900, cy - f(q) * k]], fade(color, 0.4), 2, [5, 6]);
          g.text(name, 60, cy - k - 18, color, 18, "left");
        };
        row(100, one, red, "первое", 48);
        row(250, two, blue, "второе", 48);
        const both = (t: number) => one(t) + two(t);
        const env = (t: number) => 2 * abs(cos(Math.PI * (f2 - f1) * t + d / 2));
        for (const s of [-1, 1]) g.line(list(200, (i): Point => [60 + (i / 199) * 770, 455 - s * env(q - ((199 - i) / 199) * wide) * 52]), fade(gold, 0.5), 2, [6, 7]);
        row(455, both, green, "сумма", 52);
      }
      const beat = abs(f1 - f2);
      return [["Частота биений", show(Math.round(beat * 100) / 100, "Гц")], ["Усиление каждые", beat > 0.001 ? show(1 / beat, "с") : "не меняется"], ["Сумма сейчас", show(one(q) + two(q))]];
    },
  },
} as Scenes;
