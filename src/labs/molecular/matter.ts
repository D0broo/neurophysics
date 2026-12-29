import { abs, blue, chance, clamp, copper, cos, fade, floor, gold, green, hypot, list, max, min, orange, rad, red, show, sin, smooth, sqrt, steel, tau, violet, warm, water, white, type Pen, type Point, type Scenes } from "../kit";
import { wiggle } from "../gas";
import { flame, thermometer } from "../shapes";

const drop = (g: Pen, x: number, y: number, r: number, turn: number, k = 1) => {
  // A molecule of water: the angle between hydrogens is 104.5 degrees.
  for (const s of [-1, 1]) g.ball(x + cos(turn + s * 52.2 * rad) * r * 0.95, y + sin(turn + s * 52.2 * rad) * r * 0.95, r * 0.62 * k, white);
  g.ball(x, y, r, red);
};

export default {
  1: {
    law: "d \\approx 3 \\cdot 10^{-10}\\ \\text{м}",
    what: "Приближай каплю воды. Сначала видно только гладкую воду, потом волос рядом с ней станет толстым, как бревно, потом появятся бактерия и вирус. И только при увеличении в десятки миллионов раз видно, что вода состоит из отдельных молекул.",
    use: "Такие картинки получают электронные и атомно-силовые микроскопы. Обычный световой микроскоп останавливается на бактериях.",
    tries: [
      ["Волос", [1.5], "Толщина волоса примерно 0,08 мм. В его ширине уместилось бы около 250 тысяч молекул воды."],
      ["Бактерия", [3.2], "Два микрометра: это предел для обычного микроскопа."],
      ["Молекулы", [7.2], "Каждая молекула воды: один атом кислорода и два водорода. Они всё время толкаются и дрожат."],
    ],
    knobs: [["Увеличение, степень десяти", "", 0, 7.6, 0.1, 0]],
    make: ([z]) => ({ z }),
    draw(g, [zoom], t, s) {
      s.z += (zoom - s.z) * min(1, g.dt * 2.6);
      const wide = 0.01 / 10 ** s.z; // metres in the field
      const k = 1000 / wide;
      const seen = (size: number) => clamp((size * k) / 14 - 0.6) * clamp(1.6 - (size * k) / 3500);
      const { c } = g;
      const body = 0.0027 * k;
      const deep = smooth((s.z - 0.2) / 0.9);
      if (body < 9000) {
        g.shine(500, 300, min(3000, body * 0.8), water, 0.6);
        g.disc(500, 300, min(3000, body), fade(water, 0.55));
        if (body < 1200) {
          g.ring(500, 300, body * 0.95, "#dff3ff80", 4);
          g.disc(500 - body * 0.4, 300 - body * 0.42, body * 0.2, "#ffffffb0", body * 0.12);
        }
      } else g.area([[0, 0], [1000, 0], [1000, 600], [0, 600]], fade(water, 0.4));
      if (deep) g.shine(500, 300, 700, water, 0.25 * deep);
      const ghost = (size: number, dx: number, dy: number, draw: (x: number, y: number, r: number) => void, name: string) => {
        const a = seen(size);
        if (a <= 0) return;
        c.globalAlpha = a;
        const [x, y] = [500 + dx * size * k, 300 + dy * size * k];
        draw(x, y, (size * k) / 2);
        c.globalAlpha = 1;
        if (size * k > 30 && size * k < 900) g.text(name, clamp(x, 160, 840), clamp(y + (size * k) / 2 + 34, 80, 500), gold);
      };
      ghost(8e-5, 1.1, 0, (x, _, r) => {
        g.line([[x, -50], [x, 650]], "#5a3a26", 2 * r);
        g.line([[x - r * 0.3, -50], [x - r * 0.3, 650]], "#a87850", r * 0.4);
        list(12, (i) => g.line([[x - r, i * 60 - 20], [x, i * 60], [x + r, i * 60 - 20]], "#2c1a10a0", max(1, r * 0.04)));
      }, "волос 0,08 мм");
      ghost(2e-6, -0.95, 0.35, (x, y, r) => {
        c.save();
        c.translate(x, y);
        c.rotate(-0.4);
        list(6, (i) => g.line(list(20, (j): Point => [-r - (j * r) / 12, sin(j * 0.6 + t * 6 + i) * r * 0.12 + (i - 2.5) * r * 0.12]), fade(green, 0.6), max(1, r * 0.03)));
        g.box(0, 0, 2 * r, r, green, 0, "", r / 2);
        list(7, (i) => g.disc((chance(i) - 0.5) * r * 1.3, (chance(i + 5) - 0.5) * r * 0.5, r * 0.07, "#0a4020"));
        c.restore();
      }, "бактерия 2 мкм");
      ghost(1e-7, 1.0, -0.3, (x, y, r) => {
        list(18, (i) => {
          const a = (i / 18) * tau + t * 0.2;
          g.line([[x, y], [x + cos(a) * r * 1.2, y + sin(a) * r * 1.2]], violet, max(1, r * 0.06));
          g.ball(x + cos(a) * r * 1.2, y + sin(a) * r * 1.2, r * 0.11, violet);
        });
        g.ball(x, y, r * 0.95, violet);
      }, "вирус 0,1 мкм");
      const size = 3e-10 * k;
      if (size > 5) {
        const step = size * 1.05;
        c.globalAlpha = clamp((size - 5) / 6);
        const [nx, ny] = [Math.ceil(520 / step), Math.ceil(320 / step)];
        for (let i = -nx; i <= nx; i++)
          for (let j = -ny; j <= ny; j++) {
            const id = i * 37 + j * 101 + 5000;
            const [wx, wy] = wiggle(id, t * 0.5, size * 0.22);
            const [x, y] = [500 + (i + (j % 2) / 2) * step + wx, 300 + j * step * 0.9 + wy];
            if (size < 16) g.ball(x, y, size * 0.45, red);
            else drop(g, x, y, size * 0.32, chance(id) * tau + sin(t * 3 + id) * 0.5);
          }
        c.globalAlpha = 1;
      }
      const ruler = 10 ** floor(Math.log10(wide * 0.35));
      const units: [number, string][] = [[1e-3, "мм"], [1e-6, "мкм"], [1e-9, "нм"], [0, "нм"]];
      const [unit, name] = units.find(([u]) => ruler >= u * 0.999)!;
      g.line([[60, 550], [60 + ruler * k, 550]], white, 6);
      g.text(`${show(ruler / (unit || 1e-9))} ${name}`, 60, 520, white, 24, "left");
      return [["Увеличение", `×${show(10 ** zoom, "", 2)}`], ["Ширина картинки", show(0.01 / 10 ** zoom, "м")], ["Молекул по ширине", show(0.01 / 10 ** zoom / 3e-10, "", 2)]];
    },
  },
  2: {
    law: "\\nu = \\frac{m}{M} = \\frac{N}{N_A}",
    what: "Моль – это порция вещества, в которой всегда одинаковое число частиц: 6,02·10²³. Но весит эта порция по-разному, потому что частицы разных веществ разные. Кубик показывает, сколько места она занимает.",
    use: "Химики отмеряют вещества молями, чтобы молекулам хватило пары для реакции.",
    tries: [
      ["Моль воды", [1, 0], "18 граммов: это примерно столовая ложка. В ней 6·10²³ молекул."],
      ["Моль золота", [1, 3], "Частиц столько же, но атом золота в 11 раз тяжелее молекулы воды, поэтому 197 граммов."],
      ["Моль алюминия", [1, 2], "27 граммов. Кубик чуть меньше, чем у золота по массе, но по размеру почти такой же: атомы у них близки по величине."],
    ],
    knobs: [["Количество", "моль", 0.1, 5, 0.1, 1], ["Вещество", ["Вода", "Соль", "Алюминий", "Золото"], 0]],
    make: () => ({ m: 0 }),
    draw(g, [n, kind], t, s) {
      const [M, rho, color, name] = ([[18, 1, water, "H₂O"], [58.5, 2.16, "#e8eef5", "NaCl"], [27, 2.7, "#aab8c6", "Al"], [197, 19.3, gold, "Au"]] as const)[kind];
      const m = n * M;
      s.m += (m - s.m) * min(1, g.dt * 5);
      const V = m / rho;
      const side = V ** (1 / 3);
      const px = side * 34;
      const sink = min(26, s.m * 0.03);
      // The scales.
      g.ground(520);
      g.box(300, 470, 330, 100, "#33414d", 0, "", 16);
      g.box(300, 474, 190, 50, "#06140c", 0, "", 6);
      g.text(`${show(Number(s.m.toFixed(1)), "", 4)} г`, 300, 475, green, 30);
      g.box(300, 408 + sink, 290, 12, steel);
      g.line([[300, 414 + sink], [300, 422]], steel, 24);
      const [x, y] = [300 - px / 2, 402 + sink];
      const k = px * 0.35;
      g.area([[x, y - px], [x + k, y - px - k], [x + px + k, y - px - k], [x + px, y - px]], fade(kind ? color : "#9fd8ff", 0.95));
      g.area([[x + px, y], [x + px, y - px], [x + px + k, y - px - k], [x + px + k, y - k]], kind === 0 ? "#1d5fa0" : kind === 3 ? "#9a7a10" : "#6d7b88");
      g.box(x + px / 2, y - px / 2, px, px, color, 0, "", 2);
      g.span(x, y - px - k - 18, x + px, y - px - k - 18, `${show(side)} см`, white);
      // The magnifier with the particles.
      const [cx, cy, r] = [730, 230, 165];
      g.disc(cx, cy, r, "#02080c");
      const { c } = g;
      c.save();
      c.beginPath();
      c.arc(cx, cy, r, 0, tau);
      c.clip();
      list(81, (i) => {
        const [a, b] = [(i % 9) - 4, floor(i / 9) - 4];
        const [wx, wy] = wiggle(i, t * 0.4, kind ? 4 : 12);
        const [px, py] = [cx + a * 40 + wx, cy + b * 40 + wy];
        if (kind === 0) drop(g, px, py, 13, chance(i) * tau + sin(t * 2 + i));
        else if (kind === 1) g.ball(px, py, (a + b) % 2 ? 14 : 21, (a + b) % 2 ? violet : green);
        else g.ball(px, py, 20, color);
      });
      c.restore();
      g.ring(cx, cy, r, steel, 9);
      g.line([[cx + r * 0.72, cy + r * 0.72], [cx + r * 1.12, cy + r * 1.12]], "#8a6a4a", 20);
      g.line([[300 + px / 2, 402 - px / 2], [cx - r, cy]], "#ffffff40", 2, [6, 8]);
      g.text(name, cx, cy + r + 36, white, 28);
      const N = n * 6.022e23;
      return [["Масса", show(m, "г")], ["Молярная масса", show(M, "г/моль")], ["Число частиц", show(N)], ["На каждого жителя Земли", show(N / 8.2e9)]];
    },
  },
  3: {
    law: "\\langle x^2 \\rangle \\sim T\\,t",
    what: "Большая пылинка дрожит и блуждает, хотя её никто не трогает. Её со всех сторон бьют невидимые молекулы, и удары слева и справа всё время немного не равны. Светлый след показывает её путь.",
    use: "По дрожанию пылинок Эйнштейн и Перрен в начале XX века доказали, что молекулы действительно существуют.",
    tries: [
      ["Холодно", [100, 34], "Молекулы движутся медленнее, толчки слабее, пылинка почти стоит."],
      ["Горячо", [800, 34], "Удары чаще и сильнее, след пылинки разбегается дальше."],
      ["Крупная пылинка", [400, 60], "Ударов больше, они лучше гасят друг друга, а сама пылинка тяжелее. Поэтому крупные предметы не дрожат."],
    ],
    knobs: [["Температура", "К", 50, 800, 10, 300], ["Размер пылинки", "", 16, 60, 1, 30]],
    make: () => ({
      x: 500, y: 300, u: 0, v: 0, trail: [] as Point[], gone: 0,
      all: list(230, (i) => ({ x: chance(i) * 1000, y: chance(i + 400) * 600, a: Math.random() * tau, hit: 0 })),
    }),
    draw(g, [T, R], _, s) {
      const speed = sqrt(T) * 15;
      const mass = (R / 5) ** 2 * 0.12;
      const steps = 3;
      const dt = g.dt / steps;
      for (let n = 0; n < steps; n++) {
        for (const p of s.all) {
          p.x += cos(p.a) * speed * dt;
          p.y += sin(p.a) * speed * dt;
          if (p.x < 0 || p.x > 1000) [p.a, p.x] = [Math.PI - p.a, clamp(p.x, 0, 1000)];
          if (p.y < 0 || p.y > 600) [p.a, p.y] = [-p.a, clamp(p.y, 0, 600)];
          p.hit = max(0, p.hit - dt * 5);
          const [dx, dy] = [p.x - s.x, p.y - s.y];
          const d = hypot(dx, dy);
          if (d >= R + 6 || !d) continue;
          const [nx, ny] = [dx / d, dy / d];
          const rel = (cos(p.a) * speed - s.u) * nx + (sin(p.a) * speed - s.v) * ny;
          p.x = s.x + nx * (R + 6);
          p.y = s.y + ny * (R + 6);
          if (rel > 0) continue;
          const push = (2 * rel) / (1 + mass);
          s.u += push * nx;
          s.v += push * ny;
          const [u, v] = [cos(p.a) * speed - push * mass * nx, sin(p.a) * speed - push * mass * ny];
          p.a = Math.atan2(v, u);
          p.hit = 1;
        }
        s.x += s.u * dt;
        s.y += s.v * dt;
        if (s.x < R || s.x > 1000 - R) [s.u, s.x] = [-s.u, clamp(s.x, R, 1000 - R)];
        if (s.y < R || s.y > 600 - R) [s.v, s.y] = [-s.v, clamp(s.y, R, 600 - R)];
      }
      s.gone += g.dt;
      const last = s.trail.at(-1);
      if (!last || hypot(last[0] - s.x, last[1] - s.y) > 5) s.trail.push([s.x, s.y]);
      if (s.trail.length > 900) s.trail.shift();
      for (const p of s.all) {
        if (p.hit) g.shine(p.x, p.y, 26, gold, p.hit);
        g.ball(p.x, p.y, 6, blue);
      }
      if (s.trail.length > 1) g.glow(s.trail, gold, 2);
      g.ring(500, 300, 8, white, 2);
      g.ball(s.x, s.y, R, orange);
      return [["Температура", `${show(T - 273)} °C`], ["Ушла от начала на", show(hypot(s.x - 500, s.y - 300) / 100, "мкм")], ["Молекулы быстрее, чем при 300 К, в", show(sqrt(T / 300))]];
    },
  },
  4: {
    law: "x \\sim \\sqrt{D t}",
    what: "Перегородку убрали, и вещества перемешиваются сами. Никто не гонит молекулы в чужую половину: они просто блуждают беспорядочно, поэтому рано или поздно распределяются поровну.",
    use: "Диффузией распространяются запахи, засаливаются огурцы, а кислород попадает из лёгких в кровь.",
    tries: [
      ["Газ", [300, 0], "В газе молекулы летят свободно, и запах заполняет комнату за минуты."],
      ["Жидкость", [300, 1], "В жидкости молекулам тесно: они толкаются на месте. Чернила в стакане расходятся часами."],
      ["Нагреть", [600, 1], "Чем выше температура, тем быстрее движение. Поэтому чай лучше заваривается в кипятке."],
    ],
    knobs: [["Температура", "К", 100, 800, 10, 300], ["Среда", ["Газ", "Жидкость", "Твёрдое тело"], 0]],
    again: true,
    make: () => ({ time: 0, all: list(320, (i) => ({ x: (i % 2 ? 0.5 : 0) + 0.5 * chance(i), y: chance(i + 777), a: chance(i + 99) * tau, kind: i % 2 })) }),
    draw(g, [T, medium], t, s) {
      const free = [120, 16, 5][medium];
      const speed = sqrt(T / 300) * [230, 190, 90][medium];
      const go = t > 0.7;
      for (const p of s.all) {
        const step = speed * g.dt;
        if (Math.random() < step / free) p.a = Math.random() * tau;
        const [x, y] = [p.x + (cos(p.a) * step) / 860, p.y + (sin(p.a) * step) / 340];
        const wall = !go && (p.kind ? x < 0.5 : x > 0.5);
        if (x < 0 || x > 1 || wall) p.a = Math.PI - p.a;
        else p.x = x;
        if (y < 0 || y > 1) p.a = -p.a;
        else p.y = y;
      }
      const [X, Y] = [(x: number) => 80 + x * 840, (y: number) => 60 + y * 320];
      g.area([[68, 48], [932, 48], [932, 392], [68, 392]], "#02080c90", steel, 5);
      if (!go) g.line([[500, 48], [500, 392]], white, 8);
      else if (t < 1.5) g.line([[500, 48 - (t - 0.7) * 700], [500, 392 - (t - 0.7) * 700]], white, 8);
      for (const p of s.all) g.ball(X(p.x), Y(p.y), 8, p.kind ? orange : blue);
      // How the first kind is spread.
      const cells = list(10, (i) => s.all.filter((p: { x: number; kind: number }) => !p.kind && floor(min(0.999, p.x) * 10) === i).length);
      g.graph({ at: [120, 460, 780, 80], x: [0, 1, "место"], y: [0, 60, "синих молекул"], lines: [[cells.map((c, i): Point => [(i + 0.5) / 10, c]), blue], [() => 16, "#ffffff70", [6, 8]]] });
      const over = s.all.filter((p: { x: number; kind: number }) => (p.kind ? p.x < 0.5 : p.x > 0.5)).length;
      return [["Перешли в чужую половину", `${show((100 * over) / 320)} %`], ["При полном смешивании", "50 %"], ["Состояние", over > 140 ? "перемешалось" : "смешивается"]];
    },
  },
  5: {
    law: "\\overline{E} = \\frac{3}{2} k T",
    what: "Температура показывает, как быстро в среднем движутся молекулы. Нагреваешь – они мечутся быстрее. При −273,15 °C движение почти замирает: холоднее не бывает, поэтому отсюда считают кельвины.",
    use: "Вот почему в формулах газа всегда стоят кельвины, а не градусы Цельсия.",
    tries: [
      ["Почти ноль", [5], "Молекулы едва шевелятся. Настоящий абсолютный нуль недостижим, к нему можно только приближаться."],
      ["Комната", [293], "20 °C. Молекулы воздуха летят в среднем быстрее 500 м/с: это скорость пули."],
      ["Вчетверо горячее", [1172], "Кельвинов вчетверо больше, энергия тоже, а скорость только вдвое: в энергии она в квадрате."],
    ],
    knobs: [["Температура", "К", 0, 1200, 1, 293]],
    make: () => list(60, (i) => ({ x: 340 + chance(i) * 560, y: 90 + chance(i + 90) * 330, a: chance(i + 33) * tau, k: 0.55 + chance(i + 12) * 0.9 })),
    draw(g, [T], t, s) {
      const speed = sqrt(T / 293) * 250;
      g.area([[320, 60], [930, 60], [930, 450], [320, 450]], fade(warm(clamp(T / 1000)), 0.12), steel, 5);
      for (const p of s) {
        const v = speed * p.k;
        p.x += cos(p.a) * v * g.dt;
        p.y += sin(p.a) * v * g.dt;
        if (p.x < 336 || p.x > 914) [p.a, p.x] = [Math.PI - p.a, clamp(p.x, 336, 914)];
        if (p.y < 76 || p.y > 434) [p.a, p.y] = [-p.a, clamp(p.y, 76, 434)];
        const color = warm(min(10, floor((v / 500) * 10)) / 10);
        g.line([[p.x, p.y], [p.x - cos(p.a) * v * 0.11, p.y - sin(p.a) * v * 0.11]], fade(color, 0.4), 7);
        g.ball(p.x, p.y, 12, color);
      }
      if (T > 320) flame(g, 625, 545, clamp((T - 250) / 700, 0.3, 1.1), t, 2.4);
      if (T < 250) list(9, (i) => g.text("✻", 400 + i * 56, 490 + sin(i * 2) * 14, "#bfe6ff", 30));
      thermometer(g, 130, 480, 400, T / 1200);
      const Y = (T: number) => 472 - 380 * (T / 1200);
      for (const [T, name] of [[0, "0 К"], [273, "0 °C"], [373, "100 °C"], [1200, "1200 К"]] as const) g.text(name, 160, Y(T), T ? white : blue, 18, "left");
      g.grab(130, Y(T), (_, y) => ({ 0: ((472 - y) / 380) * 1200 }), 20);
      return [["По Цельсию", show(T - 273.15, "°C", 4)], ["Средняя энергия молекулы", show(1.5 * 1.38e-23 * T, "Дж")], ["Скорость молекул азота", show(sqrt((3 * 8.31 * T) / 0.028), "м/с")]];
    },
  },
  6: {
    law: "\\Delta l = \\alpha\\, l_0\\, \\Delta t",
    what: "При нагреве атомы колеблются размашистее и занимают больше места, поэтому стержень удлиняется. На глаз это незаметно, так что картинка увеличена. Внизу пластинка из двух металлов: один удлиняется сильнее, и она изгибается.",
    use: "Из-за расширения на мостах делают зазоры, а провода летом провисают. Биметалл выключает утюг и чайник.",
    tries: [
      ["Летний рельс", [40, 0], "Рельс длиной 25 м от +20 до +40 °C вырастет на 6 мм. Без зазоров путь выгнуло бы."],
      ["Алюминий", [220, 1], "Алюминий расширяется вдвое сильнее стали."],
      ["Инвар", [220, 2], "Особый сплав железа с никелем почти не меняет длину. Из него делают точные приборы."],
    ],
    knobs: [["Температура", "°C", -40, 400, 5, 150], ["Материал", ["Сталь", "Алюминий", "Инвар"], 0]],
    make: () => ({ T: 20 }),
    draw(g, [T, kind], t, s) {
      s.T += (T - s.T) * min(1, g.dt * 3);
      const alpha = [12e-6, 23e-6, 1.2e-6][kind];
      const d = alpha * 25 * (s.T - 20) * 1000; // millimetres
      const hot = clamp((s.T - 20) / 500);
      const base = [steel, "#c8d2dc", "#a8b89a"][kind];
      const end = 640 + d * 0.8;
      g.box(80, 170, 40, 150, "#55626e");
      g.box((100 + end) / 2, 170, end - 100, 86, base, 0, "", 4);
      g.shine((100 + end) / 2, 170, 420, orange, hot * 0.6);
      // Atoms of the rod.
      list(56, (i) => {
        const [wx, wy] = wiggle(i, t, 2 + clamp((s.T + 273) / 700) * 9);
        g.ball(125 + ((i % 14) + 0.5) * ((end - 135) / 14) + wx, 143 + floor(i / 14) * 18 + wy, 7.5, warm(clamp((s.T + 40) / 440)));
      });
      g.line([[640, 95], [640, 245]], fade(white, 0.6), 2, [6, 6]);
      g.box(end + 34, 170, 68, 14, steel);
      g.meter(850, 170, 86, 0.25 + d / 330, `${show(Number(d.toFixed(1)))} мм`, gold);
      if (s.T > 40) list(4, (i) => flame(g, 200 + i * 130, 300, 0.4 + hot, t + i));
      if (s.T < 0) list(5, (i) => g.text("✻", 180 + i * 110, 270, "#bfe6ff", 30));
      // The strip of two metals.
      const bend = clamp((s.T - 20) * 0.0028, -0.9, 0.3);
      const arc = (off: number) => list(41, (i): Point => {
        const u = i / 40;
        const a = bend * u;
        const R = abs(bend) < 1e-3 ? 0 : 480 / bend;
        const [x, y] = R ? [R * sin(a), -R * (1 - cos(a))] : [480 * u, 0];
        return [200 + x + sin(a) * off, 470 + y + cos(a) * off];
      });
      g.box(180, 470, 50, 90, "#55626e");
      g.line(arc(7), copper, 14);
      g.line(arc(-7), steel, 14);
      g.text("медный сплав снизу", 330, 560, copper, 19);
      g.text("сталь сверху", 330, 410 - (bend > 0 ? 24 : 0), steel, 19);
      g.box(700, 380, 100, 20, "#55626e");
      const tip = arc(-14)[40];
      const on = tip[1] < 406;
      g.disc(674, 394, 8, gold);
      g.text(on ? "контакт: чайник выключен" : "контакта нет", 800, 430, on ? red : green, 19);
      g.grab(end + 60, 170, (x) => ({ 0: 20 + (x - 60 - 640) / 0.8 / (alpha * 25000) }), 20);
      return [["Удлинение 25 м", show(d, "мм")], ["Коэффициент α", `${show(alpha * 1e6)}·10⁻⁶ 1/°C`], ["Длина", show(25 + d / 1000, "м", 6)]];
    },
  },
} as Scenes;
