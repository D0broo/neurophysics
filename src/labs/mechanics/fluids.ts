import { abs, blue, chance, clamp, cos, exp, fade, glass, gold, green, list, max, min, mix, mod, orange, rad, red, show, sin, sqrt, steel, water, white, wood, type Point, type Scenes } from "../kit";
import { person } from "../shapes";

const G = 9.8;

export default {
  1: {
    law: "p = \\frac{F}{S}",
    what: "Человек стоит на снегу. Вес не меняется, меняется площадь, на которую он приходится. Чем меньше площадь, тем больше давление и тем глубже след.",
    use: "Нож затачивают, чтобы уменьшить площадь лезвия, а под рельсы кладут шпалы, чтобы её увеличить.",
    tries: [
      ["На каблуках", [60, 0], "Два каблука по 4 см²: давление больше, чем под слоном. Поэтому каблуки портят паркет."],
      ["В ботинках", [60, 1], "Площадь в 50 раз больше, и давление в 50 раз меньше, но в рыхлый снег ещё проваливаешься."],
      ["На лыжах", [60, 2], "Площадь 3000 см² держит человека на поверхности снега."],
    ],
    knobs: [["Масса", "кг", 30, 120, 5, 70], ["Обувь", ["Каблуки", "Ботинки", "Лыжи"], 1]],
    make: () => ({ d: 0 }),
    draw(g, [m, kind], t, s) {
      const S = [8, 400, 3000][kind];
      const p = (m * G) / (S / 1e4);
      const deep = [150, 62, 10][kind] * (0.55 + (m / 70) * 0.45);
      s.d += (deep - s.d) * min(1, g.dt * 3);
      const y = 330;
      const half = [9, 30, 175][kind];
      const feet = kind === 2 ? [0] : [-34, 34];
      const edge = half + (kind === 2 ? 5 : 44);
      const top: Point[] = [[0, y], [500 - edge - 10, y], [500 - edge, y + s.d * 0.8]];
      feet.forEach((f) => top.push([500 + f - half, y + s.d * 0.8], [500 + f - half, y + s.d], [500 + f + half, y + s.d], [500 + f + half, y + s.d * 0.8]));
      top.push([500 + edge, y + s.d * 0.8], [500 + edge + 10, y], [1000, y]);
      list(40, (i) => g.disc((i * 131 + t * 14) % 1000, (i * 71 + t * 26) % y, 2 + (i % 3), "#ffffff66"));
      person(g, 500, y + s.d - 6, 170, blue, 1.25);
      g.area([...top, [1000, 600], [0, 600]], "#dcefff");
      g.area([[0, y + 170], [1000, y + 170], [1000, 600], [0, 600]], "#9fc0dc");
      feet.forEach((f) => {
        g.box(500 + f, y + s.d - 5, half * 2, 12, [red, wood, orange][kind], 0, "", 4);
        const n = kind === 2 ? 9 : kind === 1 ? 3 : 1;
        list(n, (i) => g.arrow(500 + f + (n > 1 ? (i / (n - 1) - 0.5) * half * 1.7 : 0), y + s.d + 6, 0, [110, 52, 28][kind], red, "", kind ? 4 : 7));
      });
      g.arrow(700, 170, 0, 40 + m, blue, `${show(m * G)} Н`);
      g.meter(150, 150, 80, Math.log10(p / 1000) / 3.2, `${show(p / 1000)} кПа`, red);
      return [["Сила", show(m * G, "Н")], ["Площадь", show(S, "см²")], ["Давление", show(p / 1000, "кПа")], ["В сравнении с атмосферным", `×${show(p / 101300)}`]];
    },
  },
  2: {
    law: "\\frac{F_1}{S_1} = \\frac{F_2}{S_2}",
    what: "Рука давит на маленький поршень. Жидкость передаёт это давление во все стороны одинаково, и на большой поршень оно действует по всей его площади. Поэтому сила вырастает.",
    use: "Так работают тормоза автомобиля, домкрат и кресло у стоматолога.",
    tries: [
      ["Поршни равны", [200, 10, 10], "Площади одинаковы, выигрыша нет: сколько приложил, столько и получил."],
      ["Домкрат", [200, 5, 200], "Площадь в 40 раз больше, и сила в 40 раз больше: 200 Н поднимают 8 кН, то есть 800 кг."],
      ["Цена выигрыша", [200, 5, 100], "Смотри на ход поршней: маленький проходит много, большой едва поднимается. Объём жидкости один и тот же."],
    ],
    knobs: [["Сила руки", "Н", 50, 500, 10, 200], ["Малый поршень", "см²", 5, 50, 5, 10], ["Большой поршень", "см²", 10, 200, 10, 100]],
    draw(g, [F, a, b], t) {
      const p = F / a;
      const [w1, w2] = [18 + sqrt(a) * 13, 18 + sqrt(b) * 22];
      const [x1, x2] = [230, 680];
      const beat = (1 - cos(t * 1.4)) / 2;
      const down = min(110, (45 * b) / a) * beat;
      const up = (down * a) / b;
      const [y1, y2] = [250 + down, 330 - up];
      const base = 520;
      const outer: Point[] = [[x1 - w1 / 2, 180], [x1 - w1 / 2, base], [x2 + w2 / 2, base], [x2 + w2 / 2, 200]];
      const inner: Point[] = [[x2 - w2 / 2, 200], [x2 - w2 / 2, base - 70], [x1 + w1 / 2, base - 70], [x1 + w1 / 2, 180]];
      g.area([[x1 - w1 / 2, y1], [x1 - w1 / 2, base], [x2 + w2 / 2, base], [x2 + w2 / 2, y2], [x2 - w2 / 2, y2], [x2 - w2 / 2, base - 70], [x1 + w1 / 2, base - 70], [x1 + w1 / 2, y1]], fade(water, 0.55));
      for (const side of [outer, inner]) {
        g.line(side, fade(glass, 0.25), 12);
        g.line(side, glass, 4);
      }
      // The pressure is the same everywhere.
      const k = 12 + min(44, p * 1.2);
      list(5, (i) => {
        const x = mix(x1 + w1 / 2 + 40, x2 - w2 / 2 - 40, i / 4);
        g.arrow(x, base - 35, 0, 26, gold, "", 3);
        g.arrow(x, base - 35, 0, -26, gold, "", 3);
      });
      const many = max(1, Math.round(w2 / 44));
      list(many, (i) => g.arrow(x2 + ((i + 0.5) / many - 0.5) * w2, y2 + 14 + k, 0, -k, gold, "", 4));
      g.arrow(x1, y1 + 14 + k, 0, -k, gold, "", 4);
      g.box(x1, y1, w1 - 6, 24, steel, 0, "", 3);
      g.box(x2, y2, w2 - 6, 24, steel, 0, "", 3);
      g.line([[x1, y1 - 12], [x1, y1 - 90]], steel, 12);
      g.arrow(x1, y1 - 200, 0, 100, green, "");
      g.text(`${F} Н`, x1 + 62, y1 - 150, green);
      const big = p * b;
      const load = 60 + min(110, sqrt(big) * 0.9);
      g.box(x2, y2 - 12 - load / 2, load * 1.3, load, orange, 0, `${show(big / G)} кг`);
      g.arrow(x2 + w2 / 2 + 60, y2 + 30, 0, -150, red, "");
      g.text(`${show(big)} Н`, x2 + w2 / 2 + 60, y2 + 58, red);
      return [["Давление", show(p * 10, "кПа")], ["Сила на большом", show(big, "Н")], ["Выигрыш в силе", `×${show(b / a)}`], ["Малый опустится на 10 см", `большой поднимется на ${show((10 * a) / b)} см`]];
    },
  },
  3: {
    law: "\\rho_1 h_1 = \\rho_2 h_2",
    what: "Сосуды соединены внизу. Одинаковая жидкость стоит в них на одном уровне, какой бы ширины они ни были. Если в правый сосуд налить масло, оно легче воды, поэтому его столб окажется выше.",
    use: "По этому закону устроены водопровод с башней, шлюзы, чайник с носиком и строительный уровень.",
    tries: [
      ["Только вода", [0, 800], "Уровни равны даже в узкой и кривой трубке: давление зависит только от глубины."],
      ["Налить масло", [24, 800], "Столб масла 24 см давит как 19,2 см воды. Поэтому разница уровней воды равна 19,2 см."],
      ["Почти как вода", [24, 1000], "Плотности равны, и уровни снова сравнялись."],
    ],
    knobs: [["Слой справа", "см", 0, 30, 1, 20], ["Его плотность", "кг/м³", 600, 1000, 10, 800]],
    make: () => ({ d: 0, h: 0 }),
    draw(g, [h, rho], t, s) {
      const ease = min(1, g.dt * 3);
      s.h += (h - s.h) * ease;
      s.d += ((rho / 1000) * h - s.d) * ease;
      const k = 8.6;
      const base = 500;
      // The same water is shared by the wide vessel, the thin one and the right one.
      const left = (46 + s.d) / 2.2;
      const right = left - s.d;
      const Y = (cm: number) => base - 40 - cm * k;
      const [a, b, c] = [230, 480, 730];
      const bend = (y: number) => b + sin((base - y) / 42) * 34;
      const thin = list(40, (i): Point => [bend(mix(base - 40, 90, i / 39)), mix(base - 40, 90, i / 39)]);
      const full = thin.filter(([, y]) => y >= Y(left));
      g.area([[a - 90, base - 40], [c + 80, base - 40], [c + 80, base], [a - 90, base]], fade(water, 0.6));
      g.liquid(a - 90, Y(left), 180, left * k, water, t);
      g.line(full, fade(water, 0.8), 34);
      g.liquid(c - 80, Y(right), 160, right * k, water, t);
      g.liquid(c - 80, Y(right + s.h), 160, s.h * k, gold, t + 2);
      g.line([[a - 90, 80], [a - 90, base], [c + 80, base], [c + 80, 80]], glass, 4);
      g.line([[a + 90, 80], [a + 90, base - 40], [bend(base - 40) - 20, base - 40], ...thin.map(([x, y]): Point => [x - 20, y])], glass, 4);
      g.line([[c - 80, 80], [c - 80, base - 40], [bend(base - 40) + 20, base - 40], ...thin.map(([x, y]): Point => [x + 20, y])], glass, 4);
      // The level where the pressures are compared.
      g.line([[a - 130, Y(right)], [c + 180, Y(right)]], fade(white, 0.7), 2, [8, 8]);
      if (s.h > 0.5) {
        g.span(a - 112, Y(right), a - 112, Y(left), `${show(s.d)} см`, blue, -22);
        g.span(c + 100, Y(right), c + 100, Y(right + s.h), `${show(s.h)} см`, gold, 26);
      }
      g.grab(c, Y(right + s.h), (_, y) => ({ 0: (Y(right) - y) / k }), 26);
      const p = (rho * G * h) / 100;
      return [["Вода выше границы на", show((rho * h) / 1000, "см")], ["Давление слоя", show(p, "Па")], ["Давление столба воды", show(p, "Па")], ["Верх справа выше на", show(h - (rho * h) / 1000, "см")]];
    },
  },
  4: {
    law: "p = \\rho g h",
    what: "Трубку заполнили ртутью и перевернули в чашку. Вытекло не всё: столб держит воздух, который давит на ртуть в чашке. Наклони трубку: ртуть займёт больше места, но высота столба останется прежней.",
    use: "Это ртутный барометр. По давлению предсказывают погоду и измеряют высоту полёта.",
    tries: [
      ["У моря", [0, 0], "Столб 760 мм: это и есть нормальное атмосферное давление."],
      ["Наклонить", [0, 45], "В трубке стало больше ртути, но высота по вертикали та же, ведь давление воздуха не изменилось."],
      ["На Эвересте", [8.8, 0], "Воздуха над головой втрое меньше, и столб втрое короче."],
    ],
    knobs: [["Высота над морем", "км", 0, 9, 0.1, 0], ["Наклон трубки", "°", 0, 50, 1, 0]],
    make: () => ({ h: 760 }),
    draw(g, [up, deg], t, s) {
      const p = 101325 * exp(-up / 8);
      const h = (p / 13595 / 9.81) * 1000;
      s.h += (h - s.h) * min(1, g.dt * 4);
      const k = 0.36;
      const a = deg * rad;
      const base = 480;
      const [x0, long] = [340, 440];
      const on = (d: number): Point => [x0 + sin(a) * d, base - cos(a) * d];
      const many = 150 * (p / 101325);
      list(many, (i) => {
        const x = mod(chance(i) * 1000 + sin(t * 1.7 + i) * 30 + t * (chance(i + 9) - 0.5) * 60, 1000);
        const y = mod(chance(i + 50) * 420 + cos(t * 1.3 + i * 2) * 30, 420);
        g.ball(x, y, 5, "#7fc8ff");
      });
      g.line([on(-24), on(long)], "#0a1218", 40);
      g.line([on(-24), on(min(long, s.h * k / cos(a)))], "#c9d3dd", 28);
      g.line([on(-24), on(min(long, s.h * k / cos(a)))], "#ffffff80", 5);
      const [ux, uy] = [cos(a) * 20, sin(a) * 20];
      g.line([[on(-24)[0] - ux, on(-24)[1] - uy], [on(long)[0] - ux, on(long)[1] - uy], [on(long)[0] + ux, on(long)[1] + uy], [on(-24)[0] + ux, on(-24)[1] + uy]], glass, 4);
      if (long > (s.h * k) / cos(a) + 40) g.text("пустота", on(long - 24)[0] + 74, on(long - 24)[1], "#a9bfb4", 18);
      g.liquid(200, base, 280, 70, "#b4c0cc", t, 1);
      g.vessel(200, base - 40, 280, 110);
      const force = 30 + 60 * (p / 101325);
      for (const x of [230, 280, 410, 450]) if (abs(x - x0) > 26) g.arrow(x, base - 8 - force, 0, force, blue, "", 5);
      g.span(120, base, 120, base - s.h * k, `${show(s.h)} мм`, gold, 28);
      g.line([[105, base - s.h * k], [720, base - s.h * k]], fade(gold, 0.6), 2, [8, 8]);
      g.graph({ at: [760, 260, 190, 250], x: [0, 9, "км"], y: [0, 110, "p, кПа"], lines: [[(x) => 101.325 * exp(-x / 8), blue]], dots: [[up, p / 1000, blue]] });
      return [["Давление воздуха", show(p / 1000, "кПа")], ["Высота столба", show(h, "мм рт. ст.")], ["Столб воды был бы", show(p / 1000 / G, "м")]];
    },
  },
  5: {
    law: "F_А = \\rho_ж g V",
    what: "Жидкость выталкивает тело с силой, равной весу вытесненной жидкости. Тело тонет, пока эта сила не сравняется с его весом. Если не сравнялась даже при полном погружении, оно ложится на дно.",
    use: "Стальной корабль плавает, потому что внутри него воздух: средняя плотность меньше, чем у воды.",
    tries: [
      ["Дерево в воде", [600, 5, 1], "Плотность 0,6 от воды, поэтому под водой ровно 60 % объёма."],
      ["Лёд", [900, 5, 1], "Под водой 9/10 айсберга. Поэтому видна только его вершина."],
      ["Сталь в ртути", [7800, 5, 2], "Даже сталь плавает, если жидкость ещё плотнее: у ртути 13 600 кг/м³."],
    ],
    knobs: [["Плотность тела", "кг/м³", 100, 8000, 100, 600], ["Объём тела", "л", 1, 10, 1, 5], ["Жидкость", ["Масло", "Вода", "Ртуть"], 1]],
    make: () => ({ y: -0.4, v: 0 }),
    draw(g, [rho, V, kind], t, s) {
      const liquid = [900, 1000, 13600][kind];
      const color = [gold, water, "#aab6c2"][kind];
      const side = 60 + V ** (1 / 3) * 52;
      const steps = 6;
      const deepest = (290 - side / 2) / 100;
      // y is the middle of the body under the surface, in hundreds of points.
      for (let i = 0; i < steps; i++) {
        const dt = min(g.dt, 0.03) / steps;
        const part = clamp((s.y * 100 + side / 2) / side);
        s.v += ((G * (rho - liquid * part)) / (rho + liquid * part * 0.5) - s.v * (part ? 2.4 : 0)) * dt * 0.5;
        s.y += s.v * dt;
        if (s.y > deepest) [s.y, s.v] = [deepest, 0];
      }
      const part = clamp((s.y * 100 + side / 2) / side);
      const [top, x] = [230, 340];
      const y = top + s.y * 100;
      const body = rho < 1000 ? wood : rho < 3000 ? "#9aa3ad" : steel;
      g.box(x, y, side, side, body, sin(t * 1.5) * 0.02 * (rho < liquid ? 1 : 0), "", 10);
      g.liquid(120, top, 440, 290, color, t, 4);
      g.vessel(120, 110, 440, 410);
      const [weight, push] = [(rho * V * G) / 1000, (liquid * part * V * G) / 1000];
      const k = 170 / max(weight, (liquid * V * G) / 1000);
      g.arrow(x - 14, y, 0, weight * k, blue, "", 7);
      g.arrow(x + 14, y, 0, -push * k, red, "", 7);
      g.text(`mg = ${show(weight)} Н`, x + side / 2 + 90, y + 40, blue);
      g.text(`Fа = ${show(push)} Н`, x + side / 2 + 90, y - 20, red);
      // The liquid that was pushed out.
      g.text("вытеснено", 800, 190, white);
      g.liquid(720, 480 - 240 * part * (V / 10), 160, 240 * part * (V / 10), color, t + 3, 2);
      g.vessel(720, 220, 160, 260);
      g.text(`${show(part * V)} л`, 800, 510, color);
      const where = rho > liquid ? "тонет" : rho === liquid ? "висит в любом месте" : "плавает";
      return [["Вес тела", show(weight, "Н")], ["Сила Архимеда", show(push, "Н")], ["Под жидкостью", `${show(part * 100)} %`], ["Тело", where]];
    },
  },
  6: {
    law: "p + \\frac{\\rho v^2}{2} = const",
    what: "Вода течёт по трубе с узким местом. Воды проходит всюду поровну, поэтому в узком месте она бежит быстрее. А давление там меньше: это видно по высоте столбиков.",
    use: "На этом работают пульверизатор и карбюратор, а у крыла самолёта воздух сверху движется быстрее и давит слабее.",
    tries: [
      ["Ровная труба", [1.5, 10], "Скорость везде одна, и столбики одинаковой высоты."],
      ["Сужение вдвое", [1.5, 5], "Площадь вчетверо меньше, скорость вчетверо больше: 6 м/с. Средний столбик резко упал."],
      ["Медленная вода", [0.5, 5], "Давление падает как квадрат скорости, и при медленном потоке разницы почти не видно."],
    ],
    knobs: [["Скорость в широкой части", "м/с", 0.2, 2, 0.1, 1.2], ["Диаметр узкого места", "см", 5, 10, 0.5, 6]],
    draw(g, [v, d], t) {
      const D = 10;
      const u = (v * D * D) / (d * d);
      const wide = (x: number) => mix(D, d, clamp((180 - abs(x - 500)) / 90) ** 2 * (3 - 2 * clamp((180 - abs(x - 500)) / 90)));
      const cy = 420;
      const k = 8;
      const edge = (s: number) => list(101, (i): Point => [i * 10, cy + s * wide(i * 10) * k]);
      g.area([...edge(-1), ...edge(1).reverse()], fade(water, 0.4));
      g.glow(edge(-1), glass, 4);
      g.glow(edge(1), glass, 4);
      // The way that water has gone is counted by volume.
      const volume = list(101, (i) => wide(i * 10) ** 2).reduce<number[]>((s, x) => [...s, (s.at(-1) ?? 0) + x], []);
      const all = volume[100];
      list(150, (i) => {
        const q = mod(chance(i) * all + t * v * 900, all);
        let n = volume.findIndex((x) => x > q);
        if (n < 1) n = 1;
        const x = (n - 1 + (q - volume[n - 1]) / (volume[n] - volume[n - 1])) * 10;
        const r = (chance(i + 70) * 2 - 1) * 0.88;
        const speed = (v * D * D) / wide(x) ** 2;
        g.line([[x - speed * 6, cy + r * wide(x) * k], [x, cy + r * wide(x) * k]], fade(white, 0.7), 3);
        g.disc(x, cy + r * wide(x) * k, 4, "#dff3ff");
      });
      const p0 = 40000;
      for (const x of [170, 500, 830]) {
        const speed = (v * D * D) / wide(x) ** 2;
        const p = p0 + (1000 * (v * v - speed * speed)) / 2;
        const top = cy - wide(x) * k;
        const h = 20 + (p / p0) * 190;
        g.liquid(x - 16, top - h, 32, h, water, t, 1);
        g.line([[x - 16, 80], [x - 16, top]], glass, 3);
        g.line([[x + 16, 80], [x + 16, top]], glass, 3);
        g.text(`${show(p / 1000)} кПа`, x + 76, top - h, gold, 20);
        g.arrow(x - speed * 9, cy, speed * 18, 0, green, "", 6);
        g.text(`${show(speed)} м/с`, x, cy + D * k + 34, green);
      }
      return [["Скорость в узком месте", show(u, "м/с")], ["Давление падает на", show((1000 * (u * u - v * v)) / 2000, "кПа")], ["Расход воды", show(((v * Math.PI * D * D) / 4 / 1e4) * 1000, "л/с")]];
    },
  },
} as Scenes;
