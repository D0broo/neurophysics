import { abs, atan2, blend, blue, chance, clamp, copper, cos, fade, floor, gold, green, hypot, list, max, min, mod, orange, red, show, sign, sin, steel, tau, violet, white, type Point, type Scenes, type Solid } from "../kit";
import { block, flame } from "../shapes";

const paint = { n: red, s: blue };
export default {
  1: {
    law: "B = \\frac{\\mu_0 I}{2\\pi r}",
    what: "Вокруг тока возникает магнитное поле. Опилки и стрелка компаса выстраиваются вдоль его линий. У прямого провода это кольца, а если свернуть провод в катушку, поля витков сложатся, и получится магнит с двумя полюсами.",
    use: "Электромагнитами поднимают металлолом, открывают домофонные двери и смотрят внутрь человека в томографе.",
    tries: [
      ["Провод", [10, 0, 180, 60], "Провод смотрит на тебя. Линии поля – кольца вокруг него, начала и конца у них нет."],
      ["Повернуть ток", [-10, 0, 180, 60], "Ток потёк обратно, и стрелка компаса развернулась на 180°."],
      ["Катушка", [10, 2, 0, 0], "Внутри катушки линии ровные и густые: поле почти одинаковое в каждой точке."],
    ],
    knobs: [["Ток", "А", -20, 20, 1, 10], ["Форма", ["Провод", "Виток", "Катушка"], 2], ["Компас вправо", "", -420, 420, 10, 300], ["Компас вверх", "", -250, 250, 10, 120]],
    draw(g, [I, kind, px, py], t) {
      const [cx, cy] = [500, 300];
      // Currents that cross the picture: a turn crosses it twice.
      const cuts: [number, number, number][] = kind === 0 ? [[cx, cy, 1]] : kind === 1 ? [[cx, cy - 90, 1], [cx, cy + 90, -1]] : list(18, (i) => [cx - 180 + (i % 9) * 45, cy + (i < 9 ? -80 : 80), i < 9 ? 1 : -1]);
      const at = (x: number, y: number): Point => cuts.reduce(([a, b], [qx, qy, s]) => {
        const [dx, dy] = [x - qx, y - qy];
        const r2 = max(260, dx * dx + dy * dy);
        // The current comes out of the picture: the field goes against the clock.
        return [a + (s * dy) / r2, b - (s * dx) / r2];
      }, [0, 0]);
      const way = sign(I);
      const step = 27;
      for (let x = step / 2; x < 1000; x += step)
        for (let y = step / 2; y < 600; y += step) {
          const [bx, by] = at(x, y);
          const b = hypot(bx, by);
          const k = clamp((b * abs(I)) / 0.16);
          if (k < 0.02) { g.disc(x, y, 1.5, "#ffffff30"); continue; }
          const [u, v] = [(bx / b) * way, (by / b) * way];
          const long = 5 + 7 * Math.sqrt(k);
          g.line([[x - u * long, y - v * long], [x + u * long, y + v * long]], fade(blend(steel, gold, k), 0.25 + 0.7 * Math.sqrt(k)), 2.5);
          if (k > 0.1) g.disc(x + u * long * (mod(t * 1.4 + chance(x + y), 1) * 2 - 1), y + v * long * (mod(t * 1.4 + chance(x + y), 1) * 2 - 1), 2, white);
        }
      if (kind) cuts.slice(0, cuts.length / 2).forEach(([x, y]) => {
        const { c } = g;
        c.beginPath();
        c.ellipse(x, cy, 12, cy - y, 0, -Math.PI / 2, Math.PI / 2);
        c.strokeStyle = copper;
        c.lineWidth = 7;
        c.stroke();
      });
      for (const [x, y, s] of cuts) {
        g.ball(x, y, kind === 2 ? 14 : 24, copper);
        const out = s * I > 0;
        const r = kind === 2 ? 5 : 9;
        if (I) out ? g.disc(x, y, r * 0.7, "#fff") : (g.line([[x - r, y - r], [x + r, y + r]], "#fff", 4), g.line([[x - r, y + r], [x + r, y - r]], "#fff", 4));
      }
      const [x, y] = [cx + px, cy - py];
      const [bx, by] = at(x, y);
      const a = I ? atan2(by * way, bx * way) : -Math.PI / 2;
      g.ball(x, y, 36, "#22303a");
      g.disc(x, y, 30, "#e9f4fb");
      const [u, v] = [cos(a), sin(a)];
      g.area([[x + u * 26, y + v * 26], [x - v * 7, y + u * 7], [x + v * 7, y - u * 7]], red);
      g.area([[x - u * 26, y - v * 26], [x - v * 7, y + u * 7], [x + v * 7, y - u * 7]], blue);
      g.grab(x, y, (x, y) => ({ 2: x - cx, 3: cy - y }), 40);
      // A hundred points are five centimetres.
      const B = 2e-7 * abs(I) * hypot(bx, by) * 2000;
      return [["Поле у компаса", show(B * 1e6, "мкТл")], ["В сравнении с полем Земли", `×${show(B / 5e-5)}`], ["Точка на проводе", "ток идёт на нас"], ["Крестик", "ток идёт от нас"]];
    },
  },
  2: {
    law: "F_A = B I l \\sin\\alpha",
    what: "Между полюсами магнита висит проводник. Пускаешь ток, и его выталкивает вбок: не к полюсам, а поперёк и тока, и поля. Меняешь направление тока – сила разворачивается. Картинку можно вращать.",
    use: "Этой силой крутятся все электромоторы и дрожит диффузор динамика.",
    tries: [
      ["Ток вперёд", [0.5, 10, 20], "Сила 1 Н. Направление подскажет левая рука: поле в ладонь, пальцы по току, большой палец покажет силу."],
      ["Ток назад", [0.5, -10, 20], "Тот же ток в другую сторону: проводник отклонился в обратную сторону."],
      ["Сильный магнит", [1, 10, 20], "Поле вдвое больше, и сила вдвое больше."],
    ],
    knobs: [["Поле B", "Тл", 0, 1, 0.05, 0.4], ["Ток", "А", -20, 20, 1, 10], ["Длина в поле", "см", 5, 30, 1, 20]],
    view: [-0.6, 0.3],
    make: () => ({ a: 0, v: 0, way: 0 }),
    draw(g, [B, I, l], t, s) {
      const F = B * I * (l / 100);
      const goal = clamp(F * 0.35, -0.95, 0.95);
      s.v += ((goal - s.a) * 26 - s.v * 2.6) * g.dt;
      s.a += s.v * g.dt;
      s.way += I * 6 * g.dt;
      g.mid = [500, 320];
      const long = 60 + l * 7;
      // The field looks down, the current goes along z, the wire swings along x.
      block(g, [0, 105 + 40, 0], [250, 80, long], paint.n);
      block(g, [0, -145, 0], [250, 80, long], paint.s);
      block(g, [-190, 0, 0], [80, 370, long], "#55626e");
      if (B) list(15, (i) => {
        const [x, z] = [-90 + (i % 5) * 45, ((floor(i / 5) - 1) * long) / 3.4];
        g.vector([x, 98, z], [x, 98 - 60 - B * 110, z], fade(gold, 0.35 + B * 0.5), "", 3);
      });
      const r = 230;
      const x = sin(s.a) * r;
      const y = 210 - cos(s.a) * r;
      const z = long / 2 + 70;
      for (const side of [-1, 1]) {
        g.rod([0, 215, side * z], [x, y, side * z], copper, 6);
        g.orb([0, 215, side * z], 9, steel);
      }
      g.rod([0, 215, -z], [0, 215, -z - 90], copper, 6);
      g.rod([0, 215, z], [0, 215, z + 60], copper, 6);
      list(6, (i) => g.rod([x, y, -z + (i * 2 * z) / 6], [x, y, -z + ((i + 1) * 2 * z) / 6], copper, 13));
      list(7, (i) => I && g.orb([x, y + 4, mod(-s.way * 1 + (i * 2 * z) / 7, 2 * z) - z], 7, blue));
      if (I) g.vector([x, y + 26, z * 0.4 * -sign(I)], [x, y + 26, z * 0.4 * sign(I)], red, "I", 6);
      if (F) g.vector([x, y, 0], [x + clamp(F * 70, -230, 230), y, 0], green, "F", 9);
      g.flush();
      g.text("N", ...g.flat([0, 146, long / 2 + 2]), white, 32);
      g.text("S", ...g.flat([0, -145, long / 2 + 2]), white, 32);
      return [["Сила Ампера", show(abs(F), "Н")], ["Поднимет груз", show((abs(F) / 9.8) * 1000, "г")], ["Направление", F ? (F > 0 ? "вправо" : "влево") : "силы нет"]];
    },
  },
  3: {
    law: "M = B I S N \\sin\\alpha",
    what: "На две стороны рамки сила Ампера действует в разные стороны, поэтому рамка поворачивается. Коллектор – разрезанное кольцо – каждые пол-оборота меняет направление тока, и рамка крутится без остановки.",
    use: "Это электродвигатель: он есть в вентиляторе, стиральной машине, электромобиле и дрели.",
    tries: [
      ["Без коллектора", [5, 0.4, 1], "Ток всегда в одну сторону. Рамка доворачивается до положения равновесия, качается и замирает."],
      ["С коллектором", [5, 0.4, 0], "В нужный момент ток переключается, и рамка каждый раз проскакивает мёртвую точку."],
      ["Больше ток", [10, 0.4, 0], "Момент вдвое больше, мотор раскручивается быстрее."],
    ],
    knobs: [["Ток", "А", -10, 10, 1, 5], ["Поле B", "Тл", 0.1, 1, 0.05, 0.4], ["Коллектор", ["Есть", "Нет"], 0]],
    view: [0.5, 0.28],
    make: () => ({ a: 0.5, w: 0 }),
    draw(g, [I, B, none], t, s) {
      const S = 0.02;
      const N = 20;
      // The angle between the frame and the field, the torque is largest when the frame lies along the field.
      const now = none ? 1 : sign(cos(s.a)) || 1;
      const M = B * I * S * N * cos(s.a) * now;
      for (let i = 0; i < 4; i++) {
        const dt = g.dt / 4;
        const n = none ? 1 : sign(cos(s.a)) || 1;
        s.w += (B * I * S * N * cos(s.a) * n * 8 - s.w * (none ? 1.1 : 0.9)) * dt;
        s.w = clamp(s.w, -16, 16);
        s.a += s.w * dt;
      }
      g.mid = [490, 280];
      const [half, z] = [120, 110];
      const [ux, uy] = [cos(s.a), sin(s.a)];
      block(g, [-265, 0, 0], [120, 230, 260], paint.n);
      block(g, [265, 0, 0], [120, 230, 260], paint.s);
      list(9, (i) => g.vector([-195, ((i % 3) - 1) * 80, (floor(i / 3) - 1) * 90], [190, ((i % 3) - 1) * 80, (floor(i / 3) - 1) * 90], fade(gold, 0.35), "", 2));
      const p = (side: number, d: number): Solid => [side * half * ux, side * half * uy, d];
      for (const o of [-6, 0, 6]) {
        const q = (side: number, d: number): Solid => [side * (half + o) * ux, side * (half + o) * uy, d];
        for (const [a, b] of [[q(1, z), q(1, 0)], [q(1, 0), q(1, -z)], [q(-1, z), q(-1, 0)], [q(-1, 0), q(-1, -z)], [q(1, -z), q(-1, -z)], [q(1, z), [18 * ux, 18 * uy, z]], [q(-1, z), [-18 * ux, -18 * uy, z]]] as [Solid, Solid][]) g.rod(a, b, copper, 6);
      }
      g.rod([0, 0, -z - 60], [0, 0, z], steel, 6);
      // The cut ring and the brushes.
      list(20, (i) => {
        const a = s.a + (i / 20) * tau;
        const b = a + tau / 20;
        if (i % 10 === 4) return;
        g.face([[cos(a) * 26, sin(a) * 26, z + 20], [cos(b) * 26, sin(b) * 26, z + 20], [cos(b) * 26, sin(b) * 26, z + 62], [cos(a) * 26, sin(a) * 26, z + 62]], none ? "#8a97a4" : i < 10 ? "#e8a060" : "#c07038", "#ffd9b0", 1);
      });
      for (const side of [-1, 1]) {
        block(g, [side * 38, 0, z + 42], [16, 22, 30], "#30373e");
        g.rod([side * 46, 0, z + 42], [side * 46, -190, z + 42], side > 0 ? red : blue, 6);
      }
      if (I) for (const side of [-1, 1]) {
        const f = side * now * sign(I) * (28 + min(110, abs(I) * B * 26));
        g.vector([side * half * ux, side * half * uy, 0], [side * half * ux, side * half * uy + f, 0], green, side > 0 ? "F" : "", 7);
        g.vector(p(side, z * 0.7 * side * now * sign(I)), p(side, -z * 0.7 * side * now * sign(I)), red, "", 5);
      }
      g.flush();
      g.text("N", ...g.flat([-265, 0, 131]), white, 34);
      g.text("S", ...g.flat([265, 0, 131]), white, 34);
      return [["Момент сейчас", show(abs(M) * 1000, "мН·м")], ["Наибольший момент", show(B * abs(I) * S * N * 1000, "мН·м")], ["Скорость", show(abs((s.w / tau) * 60), "об/мин", 2)]];
    },
  },
  4: {
    law: "F = qvB, \\qquad R = \\frac{mv}{qB}",
    what: "Магнитное поле смотрит от нас. Оно толкает летящую частицу всегда вбок, поэтому не разгоняет её, а заворачивает в круг. Быстрые и тяжёлые частицы идут по большому кругу, лёгкие по маленькому.",
    use: "Так удерживают плазму, измеряют массы атомов и заворачивают протоны в ускорителях. Полярное сияние – это частицы Солнца, пойманные полем Земли.",
    tries: [
      ["Протон", [1, 1, 0.1], "Круг радиусом 10 см. Переключи на электрон: он в 1836 раз легче, крутится по крошечному кругу и в другую сторону."],
      ["Сильное поле", [1, 2, 0.4], "Поле вчетверо сильнее, и круг вчетверо меньше."],
      ["Быстрее", [2, 2, 0.2], "Скорость вдвое больше, радиус вдвое больше, а время одного оборота прежнее. На этом построен циклотрон."],
    ],
    knobs: [["Скорость", "10⁶ м/с", 0.2, 3, 0.1, 1], ["Частица", ["Электрон", "Протон", "Альфа"], 1], ["Поле B", "Тл", 0.05, 0.5, 0.01, 0.1]],
    make: () => ({ x: 500, y: 520, a: 0, trail: [] as Point[] }),
    draw(g, [v, kind, B], t, s) {
      const [m, q, color, name] = ([[9.1e-31, -1, blue, "e⁻"], [1.67e-27, 1, red, "p"], [6.64e-27, 2, gold, "α"]] as const)[kind];
      const R = (m * v * 1e6) / (abs(q) * 1.6e-19 * B); // metres
      const r = clamp(kind ? R * 2000 : 14 + R * 5e4, 9, 1e5);
      for (let x = 40; x < 1000; x += 80) for (let y = 40; y < 600; y += 80) {
        const k = 5 + B * 9;
        g.line([[x - k, y - k], [x + k, y + k]], fade(violet, 0.3 + B), 3);
        g.line([[x - k, y + k], [x + k, y - k]], fade(violet, 0.3 + B), 3);
      }
      const speed = 150 + v * 110;
      const steps = 8;
      for (let i = 0; i < steps; i++) {
        const d = (speed * g.dt) / steps;
        // The field looks away from us: a plus turns against the clock.
        s.a -= (sign(q) * d) / r;
        s.x += cos(s.a) * d;
        s.y += sin(s.a) * d;
      }
      if (g.dt) s.trail.push([s.x, s.y]);
      if (s.trail.length > 700) s.trail.shift();
      if (s.x < -40 || s.x > 1040 || s.y < -40 || s.y > 640) Object.assign(s, { x: q > 0 ? 40 : 40, y: 420, a: 0, trail: [] });
      if (s.trail.length > 1) g.glow(s.trail, color, 3);
      const [nx, ny] = [sin(s.a) * sign(q), -cos(s.a) * sign(q)];
      g.arrow(s.x, s.y, cos(s.a) * 90, sin(s.a) * 90, green, "v", 6);
      g.arrow(s.x, s.y, nx * 80, ny * 80, red, "F", 6);
      if (r < 260) g.line([[s.x, s.y], [s.x + nx * r, s.y + ny * r]], "#ffffff60", 2, [6, 6]);
      g.shine(s.x, s.y, 60, color);
      g.ball(s.x, s.y, 20, color, name, kind === 0 ? "#fff" : "#2a0a00");
      const T = (tau * m) / (abs(q) * 1.6e-19 * B);
      return [["Радиус круга", R < 0.001 ? show(R * 1e6, "мкм") : show(R * 100, "см")], ["Время оборота", show(T * 1e9, "нс")], ["Сила", show(abs(q) * 1.6e-19 * v * 1e6 * B, "Н")], ["Скорость", "не меняется"]];
    },
  },
  5: {
    law: "B = \\mu \\mu_0 H",
    what: "Железо разбито на области, и каждая – маленький магнит. Обычно они смотрят кто куда и гасят друг друга. Внешнее поле разворачивает их в одну сторону. Убери поле – часть останется повёрнутой: железка стала магнитом.",
    use: "На этой памяти работают жёсткие диски и магнитные карты. А нагрев выше 770 °C стирает её полностью.",
    tries: [
      ["Намагнитить", [1, 20], "Все области повернулись, железо усилило поле в тысячи раз."],
      ["Убрать поле", [0, 20], "Железо намагнитили и поле убрали. Поля уже нет, а магнит остался: точка не вернулась в ноль. Это остаточная намагниченность."],
      ["Прокалить", [0, 800], "Выше точки Кюри, 770 °C, тепловое движение сбивает порядок, и железо перестаёт быть магнитом."],
    ],
    knobs: [["Внешнее поле", "", -1, 1, 0.05, 0.3], ["Температура", "°C", 20, 900, 10, 20]],
    make: ([H]) => ({ m: H ? 0 : 0.9, trail: [] as Point[], d: list(77, (i) => ({ on: H ? 0 : 1, a: chance(i) * tau, own: chance(i - (i % 2) + 100) + (i % 2) / 2, hard: (chance(i + 200) - 0.5) * 2 })) }),
    draw(g, [H, T], t, s) {
      const order = T < 770 ? Math.sqrt(1 - ((T + 273) / 1043) ** 2) : 0;
      const [x0, y0, size] = [60, 90, 56];
      let sum = 0;
      s.d.forEach((d: { a: number; own: number; hard: number; on?: number }, i: number) => {
        // A domain turns when the field beats its stubbornness, and it stays so.
        const hard = 0.12 + abs(d.hard) * 0.55;
        if (H > hard) d.on = 1;
        else if (H < -hard) d.on = -1;
        if (!order) d.on = 0;
        const calm = d.own * tau;
        const goal = d.on ? (d.on > 0 ? 0 : Math.PI) + (d.own - 0.5) * (1.1 - abs(H)) : calm;
        const diff = mod(goal - d.a + Math.PI, tau) - Math.PI;
        d.a += diff * min(1, g.dt * 4) + (Math.random() - 0.5) * (T / 900) * (order ? 0.12 : 0.5);
        const m = cos(d.a) * (order || clamp(abs(H)) * 0.02);
        sum += m;
        const [cx, cy] = [x0 + ((i % 11) + 0.5) * size, y0 + (floor(i / 11) + 0.5) * size];
        const color = blend(blend("#2a3a46", blue, clamp(-cos(d.a))), red, clamp(cos(d.a)));
        g.box(cx, cy, size - 4, size - 4, color, 0, "", 5);
        g.arrow(cx - cos(d.a) * 18, cy - sin(d.a) * 18, cos(d.a) * 36, sin(d.a) * 36, white, "", 4);
      });
      const M = sum / s.d.length;
      s.m += (M - s.m) * min(1, g.dt * 6);
      if (H) list(4, (i) => g.arrow(H > 0 ? 40 : 700, 120 + i * 100, sign(H) * (40 + abs(H) * 70), 0, gold, i ? "" : "H", 6));
      if (T > 100) list(floor(T / 130), (i) => flame(g, 110 + i * 90, 565, 0.4 + T / 1300, t + i));
      const last = s.trail.at(-1);
      if (!last || hypot(last[0] - H, last[1] - s.m) > 0.01) s.trail.push([H, s.m]);
      if (s.trail.length > 700) s.trail.shift();
      g.graph({ at: [770, 110, 190, 330], x: [-1, 1, "H"], y: [-1.1, 1.1, "B железа"], lines: [[s.trail, orange]], dots: [[H, s.m, orange]] });
      return [["Намагниченность", `${show(Math.round(s.m * 100))} %`], ["Железо", !order ? "не магнит: слишком горячо" : abs(s.m) > 0.4 ? "магнит" : "почти не магнит"], ["До точки Кюри", T < 770 ? show(770 - T, "°C") : "пройдена"]];
    },
  },
} as Scenes;
