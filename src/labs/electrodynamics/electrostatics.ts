import { abs, atan2, blend, blue, chance, clamp, cos, fade, floor, gold, green, hypot, list, max, min, orange, Pen, red, show, sign, sin, steel, tau, violet, white, wood, type Point, type Scenes } from "../kit";
import { battery } from "../shapes";

const K = 8.99e9;
export const paintOf = (q: number) => (q > 0 ? red : q < 0 ? blue : "#8b97a3");
export const mark = (q: number) => (q > 0 ? "+" : q < 0 ? "−" : "");
type Charge = [x: number, y: number, q: number];
const field = (all: Charge[], x: number, y: number): Point => all.reduce(([a, b], [cx, cy, q]) => {
  const r = max(8, hypot(x - cx, y - cy));
  return [a + (q * (x - cx)) / r ** 3, b + (q * (y - cy)) / r ** 3];
}, [0, 0]);
// Lines of force go out of pluses and into minuses.
function lines(g: Pen, all: Charge[], t: number, color = gold) {
  const from = all.some((c) => c[2] > 0) ? 1 : -1;
  for (const [cx, cy, q] of all) {
    if (sign(q) !== from) continue;
    const n = abs(q) * 5;
    list(n, (i) => {
      const a = ((i + 0.5) / n) * tau;
      let [x, y] = [cx + cos(a) * 24, cy + sin(a) * 24];
      const path: Point[] = [[x, y]];
      for (let step = 0; step < 260; step++) {
        const [ex, ey] = field(all, x, y);
        const e = hypot(ex, ey) || 1;
        x += (ex / e) * 7 * from;
        y += (ey / e) * 7 * from;
        path.push([x, y]);
        if (x < -90 || x > 1090 || y < -90 || y > 690 || all.some(([a, b, q]) => sign(q) === -from && hypot(x - a, y - b) < 22)) break;
      }
      g.line(path, fade(color, 0.5), 2.5);
      const at = floor((t * 14 + i * 5) % 60);
      for (let p = at; p < path.length - 1; p += 60) {
        const [a, b] = from > 0 ? [path[p], path[p + 1]] : [path[p + 1], path[p]];
        const u = atan2(b[1] - a[1], b[0] - a[0]);
        g.area([[a[0] + cos(u) * 9, a[1] + sin(u) * 9], [a[0] + cos(u + 2.4) * 8, a[1] + sin(u + 2.4) * 8], [a[0] + cos(u - 2.4) * 8, a[1] + sin(u - 2.4) * 8]], color);
      }
    });
  }
}

export default {
  1: {
    law: "q = N e, \\quad e = 1{,}6 \\cdot 10^{-19}\\ \\text{Кл}",
    what: "Поднеси заряженную палочку к шару. Электроны внутри металла сбегутся к ней или убегут от неё, и листочки внизу оттолкнутся друг от друга. Убери палочку без касания, и всё вернётся. А если коснуться, часть заряда останется на приборе.",
    use: "Так электризуются волосы от расчёски и копится заряд в грозовом облаке. Прибор называется электроскоп.",
    tries: [
      ["Поднести", [0, 6], "Стекло заряжено плюсом и притянуло электроны вверх. Листочкам их не хватает, оба стали положительными и разошлись."],
      ["Коснуться", [0, 0], "Часть электронов перешла на палочку. Убери её ползунком: листочки останутся разведёнными."],
      ["Эбонит", [1, 0], "Эбонит отдаёт лишние электроны. Листочки снова расходятся, хотя знак заряда другой."],
    ],
    knobs: [["Палочка", ["Стекло (+)", "Эбонит (−)"], 0], ["Расстояние", "см", 0, 40, 0.5, 14]],
    make: () => ({ q: 0, a: 0, near: 0 }),
    draw(g, [kind, d], t, s) {
      const Q = kind ? -1 : 1;
      if (d < 0.5) s.q += (Q * 0.7 - s.q) * min(1, g.dt * 5);
      const near = Q * clamp(1.15 - d / 22);
      s.near += (near - s.near) * min(1, g.dt * 6);
      // The charge of the ball and of the leaves, in shares of the greatest one.
      const low = s.q + s.near * 0.75 * (d < 0.5 ? 0.2 : 1);
      const high = s.q - s.near * 0.75;
      const goal = min(0.95, abs(low) * 0.95);
      s.a += (goal - s.a) * min(1, g.dt * 7);
      const [cx, top] = [400, 170];
      // The case of glass.
      g.disc(cx, 430, 150, "#bfe6ff12");
      g.ring(cx, 430, 150, "#bfe6ff90", 5);
      g.box(cx, 585, 190, 20, wood);
      g.box(cx, 290, 50, 34, "#2c2622", 0, "", 6);
      g.line([[cx, top], [cx, 400]], "#8c98a4", 14);
      g.line([[cx - 2, top], [cx - 2, 400]], "#dce6ef", 4);
      for (const side of [-1, 1]) g.line([[cx, 398], [cx + side * sin(s.a) * 120, 398 + cos(s.a) * 120]], gold, 9);
      g.ball(cx, top - 26, 44, "#aebbc8");
      // Lost or extra electrons are drawn as signs.
      const signs = (q: number, place: (i: number, n: number) => Point) => {
        const n = floor(min(1, abs(q)) * 8 + 0.3);
        list(n, (i) => { const [x, y] = place(i, n); g.ball(x, y, 9, paintOf(q), mark(q), "#fff"); });
      };
      signs(high, (i, n) => { const a = (i / n) * tau + 0.4; return [cx + cos(a) * 30, top - 26 + sin(a) * 30]; });
      signs(low, (i, n) => { const side = i % 2 ? 1 : -1; const r = 36 + (floor(i / 2) / max(1, n / 2)) * 84; return [cx + side * (sin(s.a) * r + 14), 398 + cos(s.a) * r]; });
      const x = cx + 46 + d * 11;
      const y = 118;
      g.box(x + 160, y, 320, 34, kind ? "#3a3442" : "#8fd0d8", 0, "", 16);
      list(8, (i) => g.ball(x + 18 + i * 36, y + (i % 2 ? 6 : -6), 10, paintOf(Q), mark(Q), "#fff"));
      if (d < 0.5) g.shine(x - 4, y + 10, 50 + 10 * sin(t * 30), white);
      g.grab(x + 40, y, (x) => ({ 1: (x - 40 - cx - 46) / 11 }), 30);
      const N = (abs(s.q) * 1e-9) / 1.6e-19;
      return [["Заряд прибора", show(s.q, "нКл")], [s.q > 0 ? "Не хватает электронов" : "Лишних электронов", show(N)], ["Листочки", s.a > 0.05 ? `разошлись на ${show((s.a * 2 * 180) / Math.PI, "°", 2)}` : "висят прямо"]];
    },
  },
  2: {
    law: "F = k\\frac{|q_1 q_2|}{\\varepsilon r^2}",
    what: "Заряды одного знака отталкиваются, разных знаков – притягиваются. Силы всегда равны и направлены навстречу или в разные стороны. Подвинь заряд ближе вдвое, и сила вырастет вчетверо.",
    use: "Этой силой держатся атомы и молекулы, а порошок в принтере прилипает к бумаге.",
    tries: [
      ["10 см", [3, -3, 10, 0], "Заряды по 3 мкКл на расстоянии 10 см тянутся с силой 8 Н, как груз 800 г."],
      ["Вдвое ближе", [3, -3, 5, 0], "Расстояние вдвое меньше, сила вчетверо больше: 32 Н."],
      ["Опустить в воду", [3, -3, 5, 2], "Молекулы воды заслоняют заряды, и сила падает в 81 раз. Поэтому соль в воде распадается на ионы."],
    ],
    knobs: [["Левый заряд", "мкКл", -5, 5, 1, 3], ["Правый заряд", "мкКл", -5, 5, 1, 2], ["Расстояние", "см", 3, 30, 0.5, 14], ["Среда", ["Воздух", "Масло", "Вода"], 0]],
    draw(g, [q1, q2, r, medium], t) {
      const eps = [1, 2.2, 81][medium];
      const F = (K * abs(q1 * q2) * 1e-12) / (eps * (r / 100) ** 2);
      const k = 17;
      const [x1, x2, y] = [500 - (r * k) / 2, 500 + (r * k) / 2, 210];
      if (medium) g.liquid(40, 60, 920, 290, medium === 1 ? gold : "#2f9dff", t, 4);
      if (medium) g.vessel(40, 40, 920, 310);
      const way = sign(q1 * q2);
      const long = min(230, 40 * F ** 0.4) * (F ? 1 : 0);
      const [r1, r2] = [22 + abs(q1) * 5, 22 + abs(q2) * 5];
      g.shine(x1, y, 100 + abs(q1) * 16, paintOf(q1), 0.6);
      g.shine(x2, y, 100 + abs(q2) * 16, paintOf(q2), 0.6);
      g.ball(x1, y, r1, paintOf(q1), mark(q1), "#fff");
      g.ball(x2, y, r2, paintOf(q2), mark(q2), "#fff");
      if (F) {
        g.arrow(x1 - way * r1, y - 58, -way * long, 0, green, "", 7);
        g.arrow(x2 + way * r2, y - 58, way * long, 0, green, "", 7);
        g.text(show(F, "Н"), 500, y - 100, green, 26);
      }
      g.span(x1, y + 74, x2, y + 74, `${show(r)} см`, white, 24);
      g.grab(x2, y, (x) => ({ 2: ((x - 500) * 2) / k }), r2 + 8);
      const top = max(10, (K * abs(q1 * q2) * 1e-12) / 0.0036 / eps);
      g.graph({ at: [120, 420, 780, 120], x: [3, 30, "r, см"], y: [0, top, "F, Н"], lines: [[(x) => (K * abs(q1 * q2) * 1e-12) / (eps * (x / 100) ** 2), green]], dots: [[r, F, green]] });
      return [["Сила", show(F, "Н")], ["Заряды", way > 0 ? "отталкиваются" : way < 0 ? "притягиваются" : "не действуют"], ["Среда ослабляет", `×${eps.toLocaleString("ru")}`]];
    },
  },
  3: {
    law: "\\vec E = \\frac{\\vec F}{q_0}",
    what: "Заряд меняет пространство вокруг себя: в каждой точке появляется поле. Линии показывают, куда оно толкнёт положительный заряд, а их густота – насколько сильно. Перетащи маленький пробный заряд и посмотри на стрелку.",
    use: "По картине поля проектируют молниеотводы, конденсаторы и кардиографы: сердце тоже создаёт поле.",
    tries: [
      ["Диполь", [2, -2, 0, 160], "Линии выходят из плюса и входят в минус. Между зарядами поле самое сильное."],
      ["Два плюса", [2, 2, 0, 0], "Ровно посередине поля двух зарядов гасят друг друга: на пробный заряд сила не действует."],
      ["Неравные", [4, -1, 0, 160], "Из большого плюса линий выходит вчетверо больше, чем входит в минус. Остальные уходят вдаль."],
    ],
    knobs: [["Левый заряд", "нКл", -4, 4, 1, 3], ["Правый заряд", "нКл", -4, 4, 1, -3], ["Проба вправо", "", -400, 400, 10, 60], ["Проба вверх", "", -250, 250, 10, 130]],
    draw(g, [q1, q2, px, py], t) {
      const all: Charge[] = ([[340, 300, q1], [660, 300, q2]] as Charge[]).filter((c) => c[2]);
      if (all.length) lines(g, all, t);
      for (const [x, y, q] of all) {
        g.shine(x, y, 90 + abs(q) * 14, paintOf(q), 0.7);
        g.ball(x, y, 22 + abs(q) * 3, paintOf(q), mark(q), "#fff");
      }
      const [x, y] = [500 + px, 300 - py];
      const [ex, ey] = field(all, x, y);
      // A hundred points are ten centimetres, charges are in nanocoulombs.
      const E = hypot(ex, ey) * 8.99 * 1e6;
      const e = hypot(ex, ey) || 1;
      const long = min(210, 26 * (E / 100) ** 0.5);
      if (E > 1) g.arrow(x, y, (ex / e) * long, (ey / e) * long, green, "E", 7);
      g.ball(x, y, 13, orange, "+", "#fff");
      g.grab(x, y, (x, y) => ({ 2: x - 500, 3: 300 - y }), 22);
      const at = (cx: number, q: number) => (8.99 * q * 1e3) / max(8, hypot(x - cx, y - 300));
      return [["Напряжённость", show(E, "В/м")], ["Сила на 1 нКл", show(E, "нН")], ["Потенциал в точке", show(at(340, q1) + at(660, q2), "В")]];
    },
  },
  4: {
    law: "U = \\varphi_1 - \\varphi_2 = \\frac{A}{q}",
    what: "Здесь высота – это потенциал. Плюс поднимает гору, минус продавливает яму. Положительный заряд скатывается с горы в яму, как шарик, и перепад высот между двумя точками – это напряжение. Картинку можно вращать.",
    use: "Батарейка создаёт такой перепад и гонит по нему заряды. Поэтому говорят о напряжении между двумя точками.",
    tries: [
      ["Гора и яма", [4, -4], "Шарик скатывается с плюса прямо в минус. Поле делает над ним работу."],
      ["Две горы", [4, 4], "Между горами перевал: туда можно закатиться, но удержаться трудно."],
      ["Одна яма", [0, -4], "Шарик падает в яму со всех сторон. Так ядро удерживало бы заряд другого знака."],
    ],
    knobs: [["Левый заряд", "", -4, 4, 1, 4], ["Правый заряд", "", -4, 4, 1, -3]],
    view: [0.45, 0.62],
    make: () => ({ x: -120, z: 30, u: 0, w: 0, age: 0, trail: [] as Point[] }),
    draw(g, [q1, q2], _, s) {
      g.mid = [500, 290];
      const height = (x: number, z: number) => clamp((q1 * 2700) / hypot(x + 130, z, 34) + (q2 * 2700) / hypot(x - 130, z, 34), -190, 190);
      const n = 22;
      const size = 25;
      const spot = (i: number) => (i - n / 2) * size;
      const H = list(n + 1, (i) => list(n + 1, (j) => height(spot(i), spot(j))));
      list(n, (i) => list(n, (j) => {
        const h = (H[i][j] + H[i + 1][j + 1]) / 2;
        const color = h > 0 ? blend("#203038", red, min(1, h / 130)) : blend("#203038", blue, min(1, -h / 130));
        g.face([[spot(i), H[i][j], spot(j)], [spot(i + 1), H[i + 1][j], spot(j)], [spot(i + 1), H[i + 1][j + 1], spot(j + 1)], [spot(i), H[i][j + 1], spot(j + 1)]], fade(color, 0.8), fade(blend(color, "#ffffff", 0.35), 0.45), 1);
      }));
      // The little charge rolls down.
      s.age += g.dt;
      for (let i = 0; i < 6; i++) {
        const dt = g.dt / 6;
        const gx = (height(s.x + 2, s.z) - height(s.x - 2, s.z)) / 4;
        const gz = (height(s.x, s.z + 2) - height(s.x, s.z - 2)) / 4;
        s.u += (-gx * 260 - s.u * 0.7) * dt;
        s.w += (-gz * 260 - s.w * 0.7) * dt;
        s.x += s.u * dt;
        s.z += s.w * dt;
      }
      if (g.dt) s.trail.push([s.x, s.z]);
      const out = abs(s.x) > 290 || abs(s.z) > 290;
      if (out || s.age > 7) {
        const a = Math.random() * tau;
        const cx = q1 > 0 ? -130 : q2 > 0 ? 130 : (chance(floor(s.age * 99)) - 0.5) * 300;
        Object.assign(s, { x: cx + cos(a) * 40, z: sin(a) * 40, u: 0, w: 0, age: 0, trail: [] });
      }
      const up = (x: number, z: number) => height(x, z) + 12;
      s.trail.slice(1).forEach(([x, z]: Point, i: number) => i % 3 === 0 && s.trail[i + 4] && g.put([x, up(x, z), z], (x, y, k) => g.disc(x, y, 3 * k, gold), 30));
      g.put([s.x, up(s.x, s.z), s.z], (x, y, k) => { g.shine(x, y, 40, gold); g.ball(x, y, 13 * k, gold, "+", "#402a00"); }, 60);
      const now = height(s.x, s.z);
      return [["Потенциал под шариком", show(now * 10, "В")], ["Гора", show(height(-130, 0) * 10, "В")], ["Справа", show(height(130, 0) * 10, "В")], ["Напряжение между зарядами", show((height(-130, 0) - height(130, 0)) * 10, "В")]];
    },
  },
  5: {
    law: "C = \\frac{\\varepsilon \\varepsilon_0 S}{d}, \\quad q = CU",
    what: "Батарея перегоняет электроны с одной пластины на другую. Заряды притягиваются через зазор и не могут уйти. Чем больше пластины, чем ближе они и чем лучше прокладка, тем больше заряда помещается.",
    use: "Конденсатор мгновенно отдаёт запас: на нём работают вспышка фотоаппарата, дефибриллятор и сенсорный экран.",
    tries: [
      ["Воздух", [100, 2, 0, 100], "Ёмкость всего 44 пФ. Между пластинами только воздух."],
      ["Вставить стекло", [100, 2, 2, 100], "Молекулы стекла поворачиваются и частично гасят поле. Батарея досылает ещё заряд: ёмкость в 7 раз больше."],
      ["Сблизить", [100, 0.5, 2, 100], "Зазор вчетверо меньше, ёмкость вчетверо больше."],
    ],
    knobs: [["Площадь пластин", "см²", 20, 200, 10, 100], ["Расстояние", "мм", 0.5, 5, 0.1, 2], ["Между ними", ["Воздух", "Бумага", "Стекло"], 0], ["Напряжение", "В", 0, 200, 10, 100]],
    draw(g, [S, d, kind, U]) {
      const eps = [1, 2.5, 7][kind];
      const C = (eps * 8.854e-12 * S * 1e-4) / (d * 1e-3);
      const q = C * U;
      const side = 90 + S * 0.85;
      const gap = 30 + d * 44;
      const [cx, cy] = [420, 270];
      const [y1, y2] = [cy - gap / 2, cy + gap / 2];
      const lean = 70;
      const plate = (y: number, color: string) => {
        g.area([[cx - side - lean / 2, y + 22], [cx + side - lean / 2, y + 22], [cx + side + lean / 2, y - 22], [cx - side + lean / 2, y - 22]], color, white, 2);
        g.area([[cx - side - lean / 2, y + 22], [cx + side - lean / 2, y + 22], [cx + side - lean / 2, y + 32], [cx - side - lean / 2, y + 32]], blend(steel, "#02060a", 0.4), white, 1);
      };
      g.line([[cx, y1 - 10], [cx, 60], [840, 60], [840, 200]], "#d98a55", 6);
      g.line([[cx, y2 + 30], [cx, 540], [840, 540], [840, 300]], "#d98a55", 6);
      battery(g, 840, 250, -Math.PI / 2, `${U} В`, 80);
      g.line([[840, 200], [840, 238]], "#d98a55", 6);
      g.line([[840, 262], [840, 300]], "#d98a55", 6);
      plate(y2, "#6d8fb0");
      if (kind) g.area([[cx - side - 20, y1 + 34], [cx + side - 20, y1 + 34], [cx + side - 20, y2 + 6], [cx - side - 20, y2 + 6]], kind === 1 ? "#d8c08a90" : "#8fe0d870", white, 2);
      const n = min(22, Math.round((q * 1e9) ** 0.5 * 7));
      list(n, (i) => {
        const x = cx - side + ((i + 0.5) / n) * 2 * side;
        g.arrow(x, y1 + 36, 0, max(6, gap - 40), fade(gold, 0.7), "", 3);
        // Molecules of the insulator turn along the field.
        if (kind && gap > 70 && i % 2) for (const [dy, c] of [[-9, blue], [9, red]] as const) g.ball(x + 16, cy + 6 + dy, 7, c);
      });
      plate(y1, "#b06d6d");
      list(n, (i) => {
        const x = cx - side + ((i + 0.5) / n) * 2 * side;
        g.ball(x, y1 + (i % 2 ? 8 : -6), 9, red, "+", "#fff");
        g.ball(x, y2 + (i % 2 ? 8 : -6), 9, blue, "−", "#fff");
      });
      g.span(cx - side - 80, y1, cx - side - 80, y2, `${show(d)} мм`, white, 28);
      g.grab(cx + side - 10, y1, (_, y) => ({ 1: ((cy - y) * 2 - 30) / 44 }), 26);
      if (U) g.beads([[840, 300], [840, 540], [cx, 540], [cx, y2 + 32]], 10, 40, 5, blue);
      return [["Ёмкость", show(C * 1e12, "пФ")], ["Заряд", show(q * 1e9, "нКл")], ["Энергия", show(((C * U * U) / 2) * 1e6, "мкДж")], ["Поле внутри", show(U / d, "кВ/м")]];
    },
  },
  6: {
    law: "C = C_1 + C_2, \\qquad \\frac{1}{C} = \\frac{1}{C_1} + \\frac{1}{C_2}",
    what: "Уровень жидкости – это напряжение, ширина сосуда – ёмкость, а количество жидкости – заряд. Параллельно напряжение одинаковое, и заряды складываются. Последовательно заряды одинаковы, а напряжение делится.",
    use: "Параллельно соединяют, чтобы запасти больше заряда, последовательно – чтобы выдержать большее напряжение.",
    tries: [
      ["Параллельно", [4, 2, 0, 12], "Напряжение у обоих 12 В, общая ёмкость 6 мкФ: как один большой конденсатор."],
      ["Последовательно", [4, 2, 1, 12], "Ёмкость меньше самой маленькой: 1,33 мкФ. На меньшем конденсаторе напряжение больше, 8 В против 4."],
      ["Одинаковые", [4, 4, 1, 12], "Два одинаковых подряд: ёмкость вдвое меньше, и напряжение делится поровну."],
    ],
    knobs: [["C₁", "мкФ", 1, 10, 1, 4], ["C₂", "мкФ", 1, 10, 1, 2], ["Соединение", ["Параллельно", "Последовательно"], 0], ["Напряжение", "В", 1, 24, 1, 12]],
    make: () => ({ u: [0, 0] }),
    draw(g, [c1, c2, row, U], t, s) {
      const C = row ? (c1 * c2) / (c1 + c2) : c1 + c2;
      const u = row ? [(U * c2) / (c1 + c2), (U * c1) / (c1 + c2)] : [U, U];
      u.forEach((x, i) => (s.u[i] += (x - s.u[i]) * min(1, g.dt * 3)));
      const wire = (p: Point[]) => g.line(p, "#d98a55", 6);
      const cap = (x: number, y: number, c: number, q: number, name: string) => {
        const w = 26 + c * 6;
        g.box(x, y - 16, w * 2, 11, red, 0, "", 3);
        g.box(x, y + 16, w * 2, 11, blue, 0, "", 3);
        const n = min(9, Math.round(q / 6));
        list(n, (i) => {
          g.ball(x + ((i + 0.5) / n - 0.5) * w * 1.8, y - 30, 7, red, "+", "#fff");
          g.ball(x + ((i + 0.5) / n - 0.5) * w * 1.8, y + 30, 7, blue, "−", "#fff");
        });
        g.text(name, x + w + 46, y, white, 22);
      };
      if (row) {
        wire([[110, 280], [110, 70], [340, 70], [340, 174]]);
        wire([[340, 206], [340, 364]]);
        wire([[340, 396], [340, 510], [110, 510], [110, 310]]);
        cap(340, 190, c1, c1 * s.u[0], `${c1} мкФ`);
        cap(340, 380, c2, c2 * s.u[1], `${c2} мкФ`);
      } else {
        wire([[110, 280], [110, 70], [460, 70], [460, 274]]);
        wire([[280, 70], [280, 274]]);
        wire([[280, 306], [280, 510]]);
        wire([[460, 306], [460, 510], [110, 510], [110, 310]]);
        cap(280, 290, c1, c1 * s.u[0], "");
        cap(460, 290, c2, c2 * s.u[1], "");
        g.text(`${c1} мкФ`, 280, 545, white, 20);
        g.text(`${c2} мкФ`, 460, 545, white, 20);
      }
      battery(g, 110, 295, -Math.PI / 2, "");
      g.text(`${U} В`, 50, 295, white);
      // The same as vessels with water.
      const k = 13;
      const base = 500;
      const tub = (x: number, c: number, u: number, color: string, from: number) => {
        const w = 24 + c * 12;
        g.liquid(x - w / 2, base - (from + u) * k, w, u * k, color, t, 2);
        g.vessel(x - w / 2, base - from * k - max(80, u * k + 30), w, max(80, u * k + 30));
        g.text(`${show(u)} В`, x, base - from * k + 26, color, 19);
        return w;
      };
      g.text("высота = напряжение, площадь = заряд", 780, 70, "#a9bfb4", 17);
      tub(690, c1, s.u[0], orange, 0);
      tub(870, c2, s.u[1], violet, 0);
      return [["Общая ёмкость", show(C, "мкФ")], ["Общий заряд", show(C * U, "мкКл")], ["Заряды", `${show(c1 * u[0])} и ${show(c2 * u[1])} мкКл`], ["Напряжения", `${show(u[0])} и ${show(u[1])} В`]];
    },
  },
} as Scenes;
