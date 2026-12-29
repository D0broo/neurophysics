import { abs, atan2, blue, clamp, cos, fade, gold, green, hypot, list, max, min, orange, rad, red, show, sign, sin, steel, tau, white, wood, type Point, type Scenes } from "../kit";
import { person, wheel } from "../shapes";

const G = 9.8;

export default {
  1: {
    law: "M = F l \\sin\\alpha",
    what: "Ключ поворачивает гайку. Важна не только сила, но и плечо: расстояние от гайки до линии, вдоль которой тянут. Золотой отрезок показывает плечо. Чтобы сорвать эту гайку, нужно 40 Н·м.",
    use: "Дверная ручка стоит далеко от петель, а на тугую гайку надевают трубу, чтобы удлинить ключ.",
    tries: [
      ["Короткий ключ", [100, 20, 90], "Момент только 20 Н·м. Сил вроде бы много, а гайка стоит."],
      ["Длинный ключ", [100, 40, 90], "Плечо вдвое больше, момент тоже вдвое больше, и гайка пошла при той же силе."],
      ["Тянуть вдоль ключа", [200, 40, 5], "Линия силы проходит почти через гайку, плеча нет, поэтому сила пропадает зря."],
    ],
    knobs: [["Сила", "Н", 10, 200, 5, 80], ["Длина ключа", "см", 10, 60, 1, 40], ["Угол к ключу", "°", 0, 180, 5, 90]],
    make: () => ({ turn: 0 }),
    draw(g, [F, long, deg], _, s) {
      const M = F * (long / 100) * sin(deg * rad);
      const goes = M > 39.99;
      if (goes) s.turn += g.dt * 0.6;
      const [cx, cy] = [330, 330];
      const a = 0.25 - (s.turn % tau);
      const end: Point = [cx + cos(a) * long * 8, cy + sin(a) * long * 8];
      // The wrench.
      g.line([[cx, cy], end], "#4b5966", 40);
      g.line([[cx, cy], end], steel, 32);
      g.line([[cx, cy], end], "#e4eef8", 5);
      g.disc(cx, cy, 62, "#4b5966");
      g.disc(cx, cy, 57, steel);
      const corner = (r: number, n: number, turn: number) => list(n, (i): Point => [cx + cos(turn + (i * tau) / n) * r, cy + sin(turn + (i * tau) / n) * r]);
      g.area(corner(40, 6, a), "#0a1118");
      g.area(corner(36, 6, a), goes ? green : "#d8963a", white, 2);
      g.disc(cx, cy, 15, "#0a1118");
      const f = a - deg * rad;
      const [fx, fy] = [cos(f), sin(f)];
      // The line of the force and the arm.
      const away = (cx - end[0]) * fx + (cy - end[1]) * fy;
      const foot: Point = [end[0] + fx * away, end[1] + fy * away];
      g.line([[end[0] - fx * 700, end[1] - fy * 700], [end[0] + fx * 700, end[1] + fy * 700]], "#ffffff40", 2, [8, 9]);
      const arm = hypot(foot[0] - cx, foot[1] - cy);
      if (arm > 8) {
        g.glow([[cx, cy], foot], gold, 5);
        g.text(`плечо ${show(arm / 8)} см`, (cx + foot[0]) / 2, (cy + foot[1]) / 2 + 34, gold);
      }
      g.arrow(...end, fx * (30 + F * 0.8), fy * (30 + F * 0.8), red, `${F} Н`, 7);
      if (!goes) g.grab(...end, (x, y) => ({ 1: hypot(x - cx, y - cy) / 8 }));
      g.meter(880, 130, 78, M / 120, `${show(M)} Н·м`, goes ? green : red);
      g.text(goes ? "гайка поворачивается" : "гайка стоит", 840, 240, goes ? green : red);
      return [["Плечо", show(arm / 8, "см")], ["Момент силы", show(M, "Н·м")], ["Нужно", "40 Н·м"]];
    },
  },
  2: {
    law: "\\sum \\vec F = 0, \\quad \\sum M = 0",
    what: "Доска лежит на двух опорах, по ней ходит человек. Опоры делят вес между собой: чем ближе человек к опоре, тем больше её доля. Перетащи человека за край: левая опора разгрузится, и доска начнёт подниматься.",
    use: "Так рассчитывают мосты, балки и краны: каждая опора должна выдержать свою долю в самый плохой момент.",
    tries: [
      ["Посередине", [5, 70, 40], "Всё симметрично, и каждая опора держит ровно половину общего веса."],
      ["Над правой опорой", [8, 70, 40], "Человека целиком держит правая опора, левой остаётся только половина доски."],
      ["Шаг за край", [10, 70, 40], "Момент человека вокруг правой опоры больше, чем у доски. Левая опора держать вниз не умеет, доска опрокидывается."],
    ],
    knobs: [["Где человек", "м", 0, 10, 0.1, 4], ["Масса человека", "кг", 30, 120, 5, 70], ["Масса доски", "кг", 10, 100, 5, 40]],
    make: () => ({ tilt: 0 }),
    draw(g, [x, m, M], _, s) {
      const X = (d: number) => 150 + d * 70;
      const [a, b] = [2, 8];
      const right = (G * (m * (x - a) + M * (5 - a))) / (b - a);
      const left = G * (m + M) - right;
      const falls = left < 0 ? 1 : right < 0 ? -1 : 0;
      s.tilt += (falls * 0.21 - s.tilt) * min(1, g.dt * 5);
      const pivot = s.tilt >= 0 ? b : a;
      const y = 330;
      const on = (d: number, up = 0): Point => [X(pivot) + (d - pivot) * 70 * cos(s.tilt) + up * sin(s.tilt), y + (d - pivot) * 70 * sin(s.tilt) - up * cos(s.tilt)];
      g.ground(440);
      for (const d of [a, b]) g.area([[X(d), y + 12], [X(d) - 44, 440], [X(d) + 44, 440]], fade(steel, 0.75), white, 3);
      g.box(...on(5), 712, 24, wood, s.tilt, "", 5);
      g.arrow(...on(5, -12), 0, 30 + M * 0.6, blue, "", 5);
      const [px, py] = on(x, 12);
      person(g, px, py, 90 + m * 0.35, white, 0.7);
      g.arrow(px, py - 40, 0, m * 1.1, blue, `${m} кг`);
      g.grab(px, py - 60, (x) => ({ 0: (x - 150) / 70 }), 40);
      for (const [d, n] of [[a, left], [b, right]] as const) {
        const force = falls ? (d === pivot ? G * (m + M) : 0) : n;
        if (force > 1) g.arrow(X(d) - 24 * sign(5 - d), y + 14, 0, -min(210, 20 + force * 0.13), red, "", 7);
        g.text(`${show(force)} Н`, X(d), 480, red, 24);
      }
      g.text(falls ? "Равновесия нет" : "Равновесие", 500, 545, falls ? red : green, 26);
      return [["Левая опора", show(falls ? (pivot === a ? G * (m + M) : 0) : left, "Н")], ["Правая опора", show(falls ? (pivot === b ? G * (m + M) : 0) : right, "Н")], ["Общий вес", show(G * (m + M), "Н")]];
    },
  },
  3: {
    law: "x_ц = \\frac{m_1 x_1 + m_2 x_2}{m_1 + m_2}",
    what: "Палка с двумя шарами лежит на одном пальце. Удержать её можно только в одной точке: под центром тяжести. Подвинь палец и поймай равновесие.",
    use: "Центр тяжести проверяют у самолётов перед вылетом, а у высоких автобусов его специально опускают вниз.",
    tries: [
      ["Равные шары", [3, 3, 50], "Массы равны, и центр тяжести ровно посередине."],
      ["Тяжёлый слева", [6, 2, 50], "Палец посередине, а центр тяжести ближе к тяжёлому шару, поэтому палка падает влево."],
      ["Поймать", [6, 2, 25], "Центр тяжести делит палку обратно массам: 1 к 3, то есть 25 см от тяжёлого шара."],
    ],
    knobs: [["Левый шар", "кг", 1, 8, 0.5, 5], ["Правый шар", "кг", 1, 8, 0.5, 3], ["Палец", "см", 0, 100, 0.5, 50]],
    make: () => ({ a: 0 }),
    draw(g, [m1, m2, finger], _, s) {
      const c = (100 * m2) / (m1 + m2);
      const off = c - finger;
      const goal = abs(off) < 0.3 ? 0 : clamp(off * 0.05, -0.36, 0.36) || 0;
      const want = abs(off) < 0.3 ? 0 : sign(off) * max(0.08, abs(goal));
      s.a += (want - s.a) * min(1, g.dt * 4);
      const k = 6;
      const px = 200 + finger * k;
      const y = 300;
      const on = (d: number): Point => [px + (d - finger) * k * cos(s.a), y + (d - finger) * k * sin(s.a)];
      g.line([on(0), on(100)], "#5b4630", 16);
      g.line([on(0), on(100)], wood, 11);
      list(11, (i) => g.disc(...on(i * 10), 3, "#0008"));
      const r = (m: number) => 22 + m ** (1 / 3) * 20;
      g.ball(...on(0), r(m1), blue);
      g.ball(...on(100), r(m2), orange);
      g.text(`${show(m1)} кг`, on(0)[0], on(0)[1] - r(m1) - 22, blue);
      g.text(`${show(m2)} кг`, on(100)[0], on(100)[1] - r(m2) - 22, orange);
      g.arrow(...on(0), 0, 40 + m1 * 14, blue, "", 5);
      g.arrow(...on(100), 0, 40 + m2 * 14, orange, "", 5);
      const [cx, cy] = on(c);
      g.shine(cx, cy, 60, gold);
      g.ring(cx, cy, 13, gold, 4);
      g.disc(cx, cy, 4, gold);
      g.line([[cx, cy], [cx, 560]], fade(gold, 0.6), 2, [7, 8]);
      g.text("центр тяжести", cx, 118, gold);
      g.line([[cx, 134], [cx, cy - 18]], fade(gold, 0.6), 2);
      // The finger.
      g.line([[px, 350], [px, 640]], "#8f5f45", 54);
      g.line([[px, 350], [px, 640]], "#f0b090", 44);
      g.disc(px, 340, 15, "#ffd9c4", 11);
      g.line([[px, 312], [px, 338]], "#f0b090", 26);
      g.grab(px, 400, (x) => ({ 2: (x - 200) / k }), 40);
      return [["Центр тяжести", show(c, "см от левого")], ["Палец", show(finger, "см")], ["Палка", want ? (want > 0 ? "падает вправо" : "падает влево") : "в равновесии"]];
    },
  },
  4: {
    law: "E_п \\to min",
    what: "Шарик стоит в трёх местах. Толкни его. В ямке он вернётся: любое отклонение поднимает его выше. На вершине укатится: любое отклонение опускает. На плоскости остановится где угодно.",
    use: "Неваляшка, корабль с тяжёлым килем и широкая подставка у лампы устойчивы, потому что наклон поднимает их центр тяжести.",
    tries: [
      ["Ямка", [0, 1.5], "Шарик качается и возвращается: внизу его энергия наименьшая."],
      ["Вершина", [1, 0.1], "Хватило самого лёгкого толчка. Дальше шарик катится сам, его энергия убывает."],
      ["Плоскость", [2, 1.5], "Высота не меняется, энергия тоже, поэтому шарик не возвращается и не ускоряется."],
    ],
    knobs: [["Место", ["Ямка", "Вершина", "Плоскость"], 0], ["Толчок", "м/с", -3, 3, 0.1, 1.5]],
    again: true,
    make: ([, v]) => ({ x: 0, v }),
    draw(g, [kind, push], t, s) {
      const curve = [0.55, -0.55, 0][kind];
      const h = (x: number) => (kind === 1 ? -1.9 * (1 - Math.exp(-0.29 * x * x)) : (curve * x * x) / 2);
      for (let i = 0; i < 8; i++) {
        const dt = g.dt / 8;
        const slope = (h(s.x + 0.001) - h(s.x - 0.001)) / 0.002;
        const q = 1 + slope * slope;
        s.v += ((-G * 0.714 * slope) / q - 0.35 * s.v) * dt;
        s.x = clamp(s.x + s.v * dt, -4.4, 4.4);
      }
      const k = 100;
      const base = [400, 190, 330][kind];
      const at = (x: number): Point => [500 + x * k, base - h(x) * k];
      const line = list(91, (i) => at((i - 45) / 10));
      g.area([...line, [950, 600], [50, 600]], fade(g.hue, 0.18));
      g.glow(line, g.hue, 6);
      const r = 30;
      const slope = (h(s.x + 0.01) - h(s.x - 0.01)) / 0.02;
      const n = hypot(1, slope);
      const [x, y] = at(s.x);
      const [bx, by] = [x - (slope / n) * r, y - r / n];
      g.ring(at(0)[0], at(0)[1] - r, r, "#ffffff60", 2, [6, 7]);
      g.ball(bx, by, r, orange);
      const a = (s.x * k) / r;
      g.disc(bx + cos(a) * 17, by + sin(a) * 17, 5, "#0007");
      const pull = -G * slope;
      if (abs(pull) > 0.2) g.arrow(bx, by, clamp(pull * 22, -170, 170), 0, red, "куда тянет", 6);
      if (t < 0.6 && push) g.arrow(bx - sign(push) * 130, by, sign(push) * 90, 0, green, "", 8);
      const name = ["Устойчивое равновесие", "Неустойчивое равновесие", "Безразличное равновесие"][kind];
      g.text(name, 500, 60, white, 28);
      return [["Равновесие", name.split(" ")[0].toLowerCase()], ["Отклонение", show(s.x, "м")], ["Высота", show(h(s.x), "м")], ["Скорость", show(abs(s.v) < 0.01 ? 0 : s.v, "м/с")]];
    },
  },
  5: {
    law: "F_1 s_1 = F_2 s_2",
    what: "Груз поднимают тремя способами. Механизм позволяет приложить меньшую силу, но руке приходится пройти больший путь. Во сколько раз выиграли в силе, во столько же проиграли в расстоянии.",
    use: "Ножницы, пандус, велосипедная передача, подъёмный кран и открывалка: везде один и тот же обмен силы на путь.",
    tries: [
      ["Рычаг 1 : 4", [0, 100, 4], "Плечо руки вчетверо длиннее, поэтому сила вчетверо меньше, а путь вчетверо больше."],
      ["Пологий пандус", [1, 100, 5], "Без трения по пандусу длиной 5 м толкать груз впятеро легче, чем поднимать его на 1 м."],
      ["Полиспаст", [2, 100, 4], "Груз висит сразу на четырёх верёвках, и каждая держит четверть веса."],
    ],
    knobs: [["Механизм", ["Рычаг", "Наклон", "Блоки"], 2], ["Груз", "кг", 10, 200, 10, 100], ["Выигрыш", "раз", 1, 6, 1, 3]],
    draw(g, [kind, m, n], t) {
      const lift = (1 - cos(t * 0.9)) / 2;
      const F = (m * G) / n;
      const size = 54 + m * 0.18;
      const pull = 40 + F * 0.1;
      g.ground(520);
      if (kind === 0) {
        const all = 760;
        const near = all / (n + 1);
        const px = 110 + near;
        const tilt = min(0.34, 130 / (near + 60)) * (2 * lift - 1);
        const on = (d: number): Point => [px + d * cos(tilt), 380 + d * sin(tilt)];
        g.area([[px, 386], [px - 46, 520], [px + 46, 520]], fade(steel, 0.8), white, 3);
        g.line([on(-near), on(all - near)], "#5b4630", 20);
        g.line([on(-near), on(all - near)], wood, 14);
        const [x, y] = on(-near);
        g.box(x + 10, y - size / 2 - 8, size, size, orange, tilt, `${m} кг`);
        const [hx, hy] = on(all - near);
        g.arrow(hx, hy - pull - 14, 0, pull, green, "");
        g.text(`${show(F)} Н`, hx - 10, hy - pull - 34, green);
        g.span(px, 545, 110, 545, "1", gold, -18);
        g.span(px, 545, 870, 545, `${n}`, gold, -18);
      } else if (kind === 1) {
        const h = 190;
        const long = h * n;
        const w = n > 1 ? min(760, Math.sqrt(long * long - h * h)) : 0;
        const slope = atan2(h, w);
        const k = w ? hypot(w, h) / long : 1;
        const [x0, y0] = [90, 520];
        g.area([[x0, y0], [x0 + max(w, 6), y0], [x0 + max(w, 6), y0 - h]], fade(wood, 0.5), wood, 4);
        const d = lift * long * k * 0.86 + 40;
        const [x, y] = [x0 + cos(slope) * d, y0 - sin(slope) * d];
        const [ux, uy] = [-sin(slope), -cos(slope)];
        const [cx, cy] = [x + ux * (size / 2 + 22), y + uy * (size / 2 + 22)];
        for (const s of [-0.3, 0.3]) wheel(g, x + cos(slope) * size * s + ux * 11, y - sin(slope) * size * s + uy * 11, 11, d / 11);
        g.box(cx, cy, size, size, orange, -slope, `${m} кг`);
        g.arrow(cx + cos(slope) * size * 0.55, cy - sin(slope) * size * 0.55, cos(slope) * pull, -sin(slope) * pull, green, `${show(F)} Н`);
        g.span(x0 + w + 40, y0, x0 + w + 40, y0 - h, "1 м", gold, 18);
        g.text(`путь ${n} м`, x0 + w / 2, y0 - h / 2 + 60, gold);
      } else {
        const ly = 420 - lift * 150;
        g.box(500, 40, 420, 24, steel);
        const pairs = Math.ceil(n / 2);
        const gap = 46;
        const left = 500 - ((n - 1) * gap) / 2;
        // Every rope between the upper and the lower wheels carries its part.
        list(n, (i) => g.line([[left + i * gap, 110], [left + i * gap, ly - 60]], white, 4));
        list(pairs, (i) => wheel(g, left + 2 * i * gap + (n > 1 ? gap / 2 : 0), 110, 23, lift * 9));
        list(max(1, Math.floor((n + 1) / 2)), (i) => n > 1 && wheel(g, left + 2 * i * gap + gap / 2, ly - 60, 23, -lift * 9));
        g.line([[500, 52], [500, 90]], steel, 6);
        g.box(500, 98, n * gap + 20, 12, steel);
        g.box(500, ly - 40, n * gap + 20, 12, steel);
        g.line([[500, ly - 34], [500, ly - 4]], steel, 6);
        g.box(500, ly + size / 2 - 4, size, size, orange, 0, `${m} кг`);
        const hx = left + n * gap;
        const hand = 200 + min(260, lift * 60 * n);
        g.line([[hx - 20, 108], [hx + 60, hand]], white, 4);
        g.ball(hx + 60, hand, 13, green);
        g.arrow(hx + 60, hand, 14, pull, green, "");
        g.text(`${show(F)} Н`, hx + 130, hand + 10, green);
        list(n, (i) => g.text(`${i + 1}`, left + i * gap, (170 + ly) / 2, gold, 18));
      }
      return [["Вес груза", show(m * G, "Н")], ["Сила руки", show(F, "Н")], ["Поднять на 1 м – путь руки", show(n, "м")], ["Работа", show(m * G, "Дж")]];
    },
  },
} as Scenes;
