import { code } from "../../lang";
import { blend, blue, chance, clamp, copper, cos, exp, fade, floor, gold, green, heat, list, max, min, mix, mod, orange, red, show, sin, smooth, steel, tau, warm, water, white, wood, type Pen, type Point, type Scenes } from "../kit";
import { wiggle } from "../gas";
import { bulb, flame, thermometer } from "../shapes";

const pot = (g: Pen, x: number, y: number, w: number, h: number) => {
  g.box(x + w + 40, y + 30, 80, 14, "#2a2f36");
  g.line([[x, y], [x, y + h], [x + w, y + h], [x + w, y]], "#5b6774", 14);
  g.line([[x, y], [x, y + h], [x + w, y + h], [x + w, y]], steel, 6);
};
// The pressure of the saturated vapour of water in kilopascals and its density in grams in a cubic metre.
const vapour = (t: number) => 0.6112 * exp((17.62 * t) / (243.12 + t));
const dense = (t: number) => (vapour(t) * 1000 * 1000) / (461.5 * (t + 273.15));

export default {
  1: {
    law: "\\frac{Q}{t} = \\frac{\\lambda S \\Delta T}{d}",
    what: "Тепло передаётся тремя способами. По твёрдому телу – от атома к атому. В воде и воздухе – вместе с потоками: тёплое всплывает, холодное тонет. А излучение проходит даже через пустоту.",
    use: "Ручку кастрюли делают из пластика, батарею ставят под окном, а термос защищён сразу от всех трёх способов.",
    tries: [
      ["Медная палочка", [0, 0], "Медь проводит тепло в 8 раз лучше стали: шарики на воске отваливаются один за другим."],
      ["Деревянная палочка", [0, 2], "Дерево почти не проводит. Конец над огнём горячий, а другой можно держать рукой."],
      ["Вода в кастрюле", [1, 0], "Греем только дно, но нагревается вся вода: её перемешивают сами потоки."],
    ],
    knobs: [["Способ", ["По стержню", "Потоками", "Излучением"], 0], ["Материал стержня", ["Медь", "Сталь", "Дерево"], 0]],
    again: true,
    make: () => ({ T: list(60, () => 20), dots: list(120, (i) => ({ a: chance(i) * tau, r: 0.15 + 0.8 * chance(i + 200), side: i % 2, T: 0 })), drops: [] as number[], black: 20, white: 20 }),
    draw(g, [way, kind], t, s) {
      if (way === 0) {
        const speed = [9, 1.6, 0.05][kind];
        for (let n = 0; n < 40; n++) {
          const dt = (g.dt / 40) * speed * 46;
          const T = s.T;
          const next = T.map((x: number, i: number) => (i ? x + ((T[i - 1] + (T[i + 1] ?? x) - 2 * x) * dt) / 3 - (x - 20) * dt * 0.0006 : min(600, x + (600 - x) * dt * 0.3)));
          s.T = next;
        }
        const color = [copper, steel, wood][kind];
        const [x0, k] = [200, 11.4];
        g.box(920, 230, 60, 130, "#55626e");
        g.box(x0 + 30 * k, 230, 60 * k, 34, color, 0, "", 4);
        list(60, (i) => {
          const T = s.T[i];
          const x = x0 + i * k;
          if (T > 25) g.area([[x, 215], [x + k + 1, 215], [x + k + 1, 245], [x, 245]], fade(blend(blend(color, orange, 0.5), heat(T + 700), clamp((T - 150) / 350)), clamp((T - 25) / 160) * 0.9));
        });
        g.shine(x0 + 40, 230, 120, orange, 0.8);
        list(8, (i) => {
          const at = 8 + i * 6.4;
          if (s.T[floor(at)] > 60 && s.drops[i] === undefined) s.drops[i] = t;
          const f = s.drops[i] === undefined ? 0 : t - s.drops[i];
          g.ball(x0 + at * k, min(470, 262 + f * f * 500), 14, green);
          if (!f) g.disc(x0 + at * k, 248, 7, "#fff4d0");
        });
        g.ground(485);
        flame(g, x0 + 20, 340, 1, t);
        g.box(x0 + 20, 380, 60, 80, "#3a4653");
        g.text(["медь", "сталь", "дерево"][kind], 540, 180, white, 24);
        const far = s.drops.filter((x: number) => x !== undefined).length;
        return [["Теплопроводность", `${[400, 50, 0.15][kind].toLocaleString(code)} Вт/(м·К)`], ["Упало шариков", `${far} из 8`], ["Середина стержня", show(s.T[30], "°C")]];
      }
      if (way === 1) {
        const [x, y, w, h] = [280, 120, 420, 300];
        const k = smooth(t / 6);
        g.liquid(x, y + 30, w, h - 30, tepid(k), t, 4);
        for (const d of s.dots) {
          d.a += g.dt * (0.3 + k * 1.3) * (d.side ? 1 : -1);
          const [px, py] = [x + w / 2 + (d.side ? 1 : -1) * (w / 4) + cos(d.a) * d.r * (w / 4 - 14), y + 170 + sin(d.a) * d.r * 118];
          // Rises in the middle hot, sinks by the walls cold.
          const T = clamp(0.5 + (d.side ? -1 : 1) * cos(d.a) * 0.5);
          g.ball(px, py, 8, warm(floor(clamp(k * 0.35 + T * 0.65) * 10) / 10));
        }
        for (const [px, up] of [[x + w / 2, -1], [x + 34, 1], [x + w - 34, 1]] as const) g.arrow(px, y + 170 - up * 70, 0, up * 140, up < 0 ? red : blue, "", 6);
        pot(g, x, y, w, h);
        for (const d of [-70, 0, 70]) flame(g, x + w / 2 + d, 520, 0.9, t + d);
        g.text("горячая легче и всплывает", 490, 70, red, 20);
        return [["Средняя температура", show(20 + 70 * k, "°C")], ["Поток", k > 0.3 ? "установился" : "разгоняется"], ["В невесомости", "конвекции нет"]];
      }
      s.black = min(75, s.black + (75 - s.black) * g.dt * 0.25);
      s.white = min(36, s.white + (36 - s.white) * g.dt * 0.25);
      list(12, (i) => {
        const r = mod(t * 130 + i * 45, 540);
        g.ring(500, 250, r, fade(red, 0.5 * (1 - r / 540)), 5);
      });
      bulb(g, 500, 250, 46, 1, orange);
      for (const [px, color, T] of [[200, "#15181c", s.black], [800, "#f4f8fb", s.white]] as const) {
        g.box(px, 250, 26, 230, color, 0, "", 4);
        g.shine(px, 250, 160, orange, (T - 20) / 90);
        thermometer(g, px + (px < 500 ? -80 : 80), 420, 260, T / 100, show(T, "°C"));
      }
      g.text("чёрная", 200, 100, white);
      g.text("белая", 800, 100, white);
      g.text("между ними может быть пустота", 500, 520, "#a9bfb4");
      return [["Чёрная пластина", show(s.black, "°C")], ["Белая пластина", show(s.white, "°C")], ["Почему", "белая отражает лучи"]];
    },
  },
  2: {
    law: "Q = c\\,m\\,\\Delta t",
    what: "На одинаковых плитках греются разные вещества. Плитка каждую секунду отдаёт одно и то же тепло, а температура растёт по-разному. Воде тепла нужно больше всех.",
    use: "Поэтому водой греют дома и охлаждают моторы, а у моря зимой теплее, чем в глубине материка.",
    tries: [
      ["Вода", [1, 0, 1.5], "4200 Дж на каждый килограмм и градус. На нагрев на 80° уйдёт 336 кДж."],
      ["Масло", [1, 1, 1.5], "Теплоёмкость масла в 2,5 раза меньше, и оно нагревается во столько же раз быстрее."],
      ["Железо", [1, 2, 1.5], "Железу нужно в 9 раз меньше тепла, чем воде. Поэтому сковорода раскаляется мгновенно."],
    ],
    knobs: [["Масса", "кг", 0.5, 3, 0.1, 1], ["Вещество", ["Вода", "Масло", "Железо"], 0], ["Мощность", "кВт", 0.5, 3, 0.1, 1.5]],
    again: true,
    draw(g, [m, kind, P], t) {
      const c = [4200, 1700, 460][kind];
      const color = [water, gold, "#8a96a2"][kind];
      // Every second of the film is twenty seconds of the kitchen.
      const time = t * 20;
      const top = [100, 200, 300][kind];
      const T = min(top, 20 + (P * 1000 * time) / (c * m));
      const Q = c * m * (T - 20);
      const [x, y, w, h] = [120, 210, 260, 200];
      const level = 40 + m * 48;
      if (kind === 2) {
        g.box(x + w / 2, y + h - level / 2 - 6, w - 60, level, mixHeat(color, T + 250), 0, `${show(m)} кг`);
      } else {
        g.liquid(x, y + h - level, w, level, color, t, 2 + (T / top) * 3);
        list(26, (i) => T > 60 && g.disc(x + 20 + chance(i) * (w - 40), y + h - mod(t * 90 * chance(i + 5) + i * 31, level), 4 * ((T - 40) / top), "#ffffff90"));
      }
      list(6, (i) => T > 70 && g.shine(x + 40 + i * 36 + sin(t * 2 + i) * 14, y + h - level - 40 - mod(t * 40 + i * 30, 110), 40, white, 0.18));
      pot(g, x, y, w, h);
      flame(g, x + w / 2, 520, 0.35 + P * 0.3, t, 2);
      g.box(x + w / 2, 545, 300, 40, "#3a4653", 0, `${show(P)} кВт`);
      thermometer(g, 480, 440, 320, T / 300, show(T, "°C"));
      const end = 600;
      g.graph({
        at: [620, 90, 330, 400], x: [0, end, "время, с"], y: [0, 300, "t, °C"],
        lines: [...([[4200, water], [1700, gold], [460, steel]] as const).map(([c2, col]): [(x: number) => number, string, number[]] => [(x) => 20 + (P * 1000 * x) / (c2 * m), fade(col, 0.55), [6, 8]]), [list(31, (i): Point => { const x = (min(time, end) * i) / 30; return [x, min(top, 20 + (P * 1000 * x) / (c * m))]; }), color]],
        dots: [[min(time, end), T, color]],
      });
      return [["Получено тепла", show(Q / 1000, "кДж")], ["Нагрев на 1 °C", show((c * m) / 1000, "кДж")], ["Время", show(time, "с")]];
    },
  },
  3: {
    law: "Q_{отдано} = Q_{получено}",
    what: "Горячую воду вливают в холодную. Горячая отдаёт тепло, холодная получает ровно столько же, поэтому они встречаются на одной температуре. Она ближе к той воде, которой больше.",
    use: "Так считают температуру ванны и измеряют теплоёмкость веществ в калориметре.",
    tries: [
      ["Поровну", [1, 80, 1, 20], "Массы равны, и температура ровно посередине: 50 °C."],
      ["Больше холодной", [1, 80, 3, 20], "Холодной втрое больше, и итог втрое ближе к ней: 35 °C."],
      ["Капля кипятка", [0.5, 100, 4, 20], "Температура почти не изменилась: у капли высокая температура, но мало тепла."],
    ],
    knobs: [["Горячая", "кг", 0.5, 4, 0.1, 1], ["Её температура", "°C", 40, 100, 1, 80], ["Холодная", "кг", 0.5, 4, 0.1, 2], ["Её температура ", "°C", 0, 39, 1, 20]],
    again: true,
    make: () => list(130, (i) => ({ x: chance(i), y: chance(i + 300), a: chance(i + 40) * tau })),
    draw(g, [m1, t1, m2, t2], t, s) {
      const end = (m1 * t1 + m2 * t2) / (m1 + m2);
      const time = t % 9;
      const pour = clamp((time - 1) / 2);
      const even = 1 - exp(-max(0, time - 1.6) * 0.9);
      const k = 38;
      const color = (T: number) => mixWater(T);
      // The jug leans and pours.
      const lean = smooth((time - 0.6) / 0.6) * (1 - smooth((time - 3) / 0.6)) * 1.1;
      const { c } = g;
      const a = lean + (lean > 1 ? pour * 0.45 : 0);
      const turned = (x: number, y: number): Point => [330 + x * cos(a) - y * sin(a), 190 + x * sin(a) + y * cos(a)];
      const jug = [turned(-70, -130), turned(-70, 40), turned(70, 40), turned(70, -130)];
      const lip = jug[3];
      const left = 1 - pour;
      const level = mix(230 - m1 * left * k * 0.8, max(lip[1], mix(jug[2][1], lip[1], left)), clamp(lean));
      c.save();
      g.path(jug, true);
      c.clip();
      if (left) g.liquid(180, level, 340, 400 - level, color(t1), t, 3);
      c.restore();
      g.line(jug, "#bfe6ff", 5);
      if (pour > 0 && pour < 1) g.line(list(12, (i): Point => [lip[0] + i * 6, lip[1] + i * i * 2.5]), color(t1), 14);
      const [x, w, bottom] = [360, 300, 540];
      const h = (m2 + m1 * pour) * k * 0.72;
      g.liquid(x, bottom - h, w, h, color(mix(t2, end, even)), t, pour > 0 && pour < 1 ? 8 : 2);
      const hot = floor((130 * m1) / (m1 + m2));
      s.forEach((p: { x: number; y: number; a: number }, i: number) => {
        const warmOne = i < hot;
        if (warmOne && i / hot > pour) return;
        const T = warmOne ? mix(t1, end, even) : mix(t2, end, even);
        p.x = mod(p.x + cos(p.a) * g.dt * (0.05 + T / 500), 1);
        p.y = mod(p.y + sin(p.a) * g.dt * (0.08 + T / 300), 1);
        p.a += (chance(i + floor(t * 3)) - 0.5) * 0.4;
        g.ball(x + 10 + p.x * (w - 20), bottom - h + 8 + p.y * (h - 16), 6, warm(floor(clamp(T / 100) * 10) / 10));
      });
      g.vessel(x, 290, w, bottom - 290);
      g.text(`${show(m1)} кг, ${t1} °C`, 170, 300, red);
      g.text(`${show(m2)} кг, ${t2} °C`, 200, 470, blue);
      thermometer(g, 720, 520, 280, mix(t2, end, even) / 100, show(mix(t2, end, even), "°C"));
      const Q = 4200 * m1 * (t1 - end) * even;
      g.graph({ at: [810, 130, 150, 300], x: [0, 8, "время"], y: [0, 100, "t, °C"], lines: [[(x) => mix(t1, end, 1 - exp(-max(0, x - 0.6) * 0.9)), red], [(x) => mix(t2, end, 1 - exp(-max(0, x - 0.6) * 0.9)), blue]] });
      return [["Общая температура", show(end, "°C")], ["Горячая отдала", show(Q / 1000, "кДж")], ["Холодная получила", show(Q / 1000, "кДж")]];
    },
  },
  4: {
    law: "Q = \\lambda m",
    what: "Лёд греют, а его температура останавливается на нуле, пока он весь не растает. Тепло в это время не пропадает: оно рвёт связи между молекулами и разрушает кристалл.",
    use: "Поэтому лёд в стакане долго держит напиток ровно на 0 °C, а весной снег тает неделями.",
    tries: [
      ["Растопить лёд", [1, 0], "На сам лёд уйдёт 334 кДж: столько же нужно, чтобы нагреть эту воду от 0 до 80 °C."],
      ["Олово", [1, 1], "Связи слабее: 59 кДж, и полка на графике короткая. Зато плавится оно только при 232 °C."],
      ["Больше льда", [3, 0], "Льда втрое больше, полка втрое длиннее, но температура плавления та же."],
    ],
    knobs: [["Масса", "кг", 0.5, 3, 0.1, 1], ["Вещество", ["Лёд", "Олово", "Свинец"], 0]],
    again: true,
    draw(g, [m, kind], t) {
      const [from, melt, solid, fusion, liquid, top] = [[-40, 0, 2100, 334000, 4200, 40], [20, 232, 230, 59000, 250, 350], [20, 327, 130, 25000, 140, 450]][kind];
      const color = [["#cfeeff", water], ["#c9d3dd", "#e4edf6"], ["#8b95a5", "#a8b4c6"]][kind];
      const [q1, q2] = [solid * m * (melt - from), fusion * m];
      const q3 = liquid * m * (top - melt);
      const P = kind ? 14000 : 60000;
      const Q = min(q1 + q2 + q3, t * P);
      const part = clamp((Q - q1) / q2);
      const T = Q < q1 ? from + Q / (solid * m) : Q < q1 + q2 ? melt : melt + (Q - q1 - q2) / (liquid * m);
      const [x, y, w, h] = [90, 120, 380, 300];
      // Molecules: a row after row leaves the lattice.
      const [nx, ny] = [13, 9];
      const size = 16;
      g.liquid(x, y + h - 60 * part - 10, w, 60 * part + 10, color[1], t, 3);
      list(nx * ny, (i) => {
        const [a, b] = [i % nx, floor(i / nx)];
        const order = (b + chance(i) * 1.6) / (ny + 1.6);
        const [px, py] = [x + 40 + a * 25, y + 60 + b * 25.5];
        const gone = clamp((part - order) * 9);
        const speed = 2 + clamp((T + 60) / 400) * 5;
        const [wx, wy] = wiggle(i, t, speed);
        const free = 40 + chance(i + 9) * (w - 80) + sin(t * (1 + chance(i)) + i) * 40;
        g.ball(mix(px + wx, x + free, gone), mix(py + wy, y + h - 16 - chance(i + 77) * (30 + 90 * part) + cos(t * 1.4 + i) * 8, gone), size * 0.72, gone > 0.5 ? color[1] : color[0]);
      });
      pot(g, x, y, w, h);
      flame(g, x + w / 2, 535, 1, t, 2.4);
      thermometer(g, 560, 440, 320, (T - from) / (top - from), show(T, "°C"));
      const all = q1 + q2 + q3;
      const curve = (q: number) => (q < q1 ? from + q / (solid * m) : q < q1 + q2 ? melt : melt + (q - q1 - q2) / (liquid * m));
      const at = g.graph({
        at: [660, 100, 290, 390], x: [0, all / 1000, "Q, кДж"], y: [from, top, "t, °C"],
        lines: [[(q) => curve(q * 1000), "#ffffff50", [6, 8]], [list(61, (i): Point => [(Q * i) / 60000, curve((Q * i) / 60)]), orange]], dots: [[Q / 1000, T, orange]],
      });
      const [px, py] = at((q1 + q2 / 2) / 1000, melt);
      g.text("плавится", px, py - 26, gold, 19);
      return [["Получено тепла", show(Q / 1000, "кДж")], ["Расплавилось", `${show(100 * part)} %`], ["На плавление нужно", show(q2 / 1000, "кДж")], ["Температура плавления", `${melt} °C`]];
    },
  },
  5: {
    law: "p_{нас}(t_{кип}) = p_{внеш}",
    what: "Вода кипит, когда пар внутри пузырька может раздвинуть воду, то есть когда его давление сравнялось с внешним. Чем слабее давит воздух, тем раньше это случается.",
    use: "В горах еда варится дольше, потому что кипяток там прохладнее. А в скороварке давление больше, и вода кипит при 120 °C.",
    tries: [
      ["Обычная кухня", [101, 2], "При обычном давлении вода кипит при 100 °C."],
      ["На Эвересте", [34, 2], "Кипит уже при 72 °C, и чай там не заваривается."],
      ["Скороварка", [200, 2], "Крышка держит пар: кипение только при 120 °C, и мясо готовится втрое быстрее."],
    ],
    knobs: [["Внешнее давление", "кПа", 5, 250, 1, 101], ["Мощность", "кВт", 0.5, 3, 0.1, 2]],
    make: () => ({ T: 20, gone: 0, bubbles: [] as { x: number; y: number; r: number }[] }),
    draw(g, [p, P], t, s) {
      const boil = (() => {
        const k = Math.log(p / 0.6112);
        return (243.12 * k) / (17.62 - k);
      })();
      const boils = s.T >= boil - 0.05;
      s.T = min(boil, s.T + g.dt * P * 9);
      if (s.T >= boil - 0.05 && s.gone < 0.9) s.gone += g.dt * P * 0.006;
      const [x, y, w, h] = [110, 150, 360, 280];
      const level = 210 * (1 - s.gone);
      const surface = y + h - level;
      if (Math.random() < g.dt * (boils ? 26 * P : s.T > boil - 25 ? 8 : 0)) s.bubbles.push({ x: x + 24 + Math.random() * (w - 48), y: y + h - 8, r: 3 + Math.random() * 3 });
      g.liquid(x, surface, w, level, water, t, boils ? 9 : 2);
      s.bubbles = s.bubbles.filter((b: { x: number; y: number; r: number }) => {
        b.y -= g.dt * (90 + b.r * 9);
        // In cold water the bubbles collapse, in the boiling one they grow.
        b.r += g.dt * (boils ? 9 : -4);
        g.disc(b.x + sin(b.y / 16) * 5, b.y, b.r, "#dff3ff40");
        g.ring(b.x + sin(b.y / 16) * 5, b.y, b.r, "#f0faff", 2);
        return b.y > surface && b.r > 0.5;
      });
      if (boils) list(16, (i) => { const k = mod(t * 0.35 + i / 16, 1); g.shine(x + 40 + chance(i) * (w - 80) + sin(t + i) * 20, surface - k * 190, 30 + k * 50, white, 0.28 * (1 - k)); });
      pot(g, x, y, w, h);
      flame(g, x + w / 2, 535, 0.4 + P * 0.25, t, 2.2);
      const force = 14 + p * 0.28;
      list(5, (i) => g.arrow(x + 50 + i * 65, surface - 16 - force, 0, force, gold, "", 4));
      g.text(`воздух давит ${p} кПа`, x + w / 2, 110 - 20, gold);
      thermometer(g, 560, 440, 320, s.T / 140, show(s.T, "°C"));
      if (boils) g.text("кипит", 560, 80, red, 26);
      g.graph({ at: [670, 100, 280, 390], x: [0, 140, "t, °C"], y: [0, 260, "p пара, кПа"], lines: [[vapour, water], [() => p, gold, [7, 8]]], dots: [[s.T, vapour(s.T), red]] });
      return [["Температура кипения", show(boil, "°C")], ["Давление пара", show(vapour(s.T), "кПа")], ["Выкипело", `${show(s.gone * 100)} %`], ["На 1 кг пара нужно", "2 260 кДж"]];
    },
  },
  6: {
    law: "\\varphi = \\frac{\\rho}{\\rho_{нас}} \\cdot 100\\%",
    what: "Воздух может удержать только ограниченное количество пара, и чем он теплее, тем больше. Остуди его, не убирая пар, и влажность дойдёт до 100 %. Дальше лишний пар станет каплями росы.",
    use: "Из-за этого потеют окна и очки с мороза, а утром трава покрыта росой.",
    tries: [
      ["Тёплая комната", [22, 9.7], "Пара 9,7 г в каждом кубометре, это половина возможного: влажность 50 %."],
      ["Похолодало", [8, 9.7], "Пара столько же, а холодный воздух удержит только 8,3 г. Лишнее осело на стекле."],
      ["Зимний воздух дома", [22, 3], "Морозный воздух почти не содержит пара. Нагрели его, и влажность всего 15 %: сохнут губы и цветы."],
    ],
    knobs: [["Температура", "°C", -5, 40, 0.5, 22], ["Пара в 1 м³", "г", 1, 40, 0.1, 9.7]],
    make: () => ({ wet: 0 }),
    draw(g, [T, a], t, s) {
      const most = dense(T);
      const phi = min(1, a / most);
      const extra = max(0, a - most);
      s.wet += (clamp(extra / 8) - s.wet) * min(1, g.dt * 0.8);
      const steam = min(a, most);
      const k = Math.log((steam * 461.5 * (T + 273.15)) / 1e6 / 0.6112);
      const dew = (243.12 * k) / (17.62 - k);
      // The window.
      const [x, y, w, h] = [60, 60, 420, 400];
      g.area([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], T < 10 ? "#1b3550" : "#1d4a4a");
      list(5, (i) => g.disc(x + 60 + i * 80, y + h - 40, 60, "#0d2a24", 50));
      list(floor(steam * 3.2), (i) => {
        const px = x + mod(chance(i) * w + t * (12 + 20 * chance(i + 7)) + sin(t + i) * 12, w);
        const py = y + mod(chance(i + 60) * h - t * (8 + 14 * chance(i + 3)), h);
        g.ball(px, py, 5, "#8fd4ff");
      });
      if (s.wet > 0.02) {
        g.area([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], fade("#dff0fa", 0.35 * s.wet));
        list(90, (i) => {
          const r = (2 + 7 * chance(i + 4)) * clamp(s.wet * 1.6 - chance(i) * 0.6);
          const slide = r > 6 ? mod(t * 26 + i * 40, 300) : 0;
          if (r > 0.6) g.ball(x + 12 + chance(i + 11) * (w - 24), y + 12 + mod(chance(i + 21) * (h - 24) + slide, h - 24), r, "#bfe6ff");
        });
      }
      g.line([[x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y]], wood, 16);
      g.line([[x + w / 2, y], [x + w / 2, y + h]], wood, 10);
      g.meter(150, 530, 56, phi, `${show(100 * phi)} %`, green);
      thermometer(g, 540, 470, 330, (T + 10) / 55, show(T, "°C"));
      const at = g.graph({
        at: [650, 80, 300, 410], x: [-5, 40, "t, °C"], y: [0, 50, "пара, г/м³"],
        lines: [[(x) => dense(x), water], [(x) => dense(x) / 2, fade(water, 0.5), [6, 8]]], area: [dense, -5, 40, water], dots: [[T, a, extra ? red : green]],
      });
      const [px, py] = at(T, min(50, a));
      if (dew < T - 0.5 && dew > -5) g.line([[px, py], at(dew, a)], gold, 3, [6, 6]);
      if (dew < T - 0.5 && dew > -5) g.text("роса", at(dew, a)[0], at(dew, a)[1] - 22, gold, 18);
      g.grab(px, py, (x, y) => ({ 0: -5 + ((x - 650) / 300) * 45, 1: ((490 - y) / 410) * 50 }), 22);
      return [["Влажность", `${show(100 * phi)} %`], ["Предел при этой температуре", show(most, "г/м³")], ["Точка росы", show(dew, "°C")], ["Стало каплями", show(extra, "г")]];
    },
  },
} as Scenes;

// A thing of this colour that begins to glow.
function mixHeat(color: string, T: number) {
  const k = clamp((T - 250) / 350);
  return k ? blend(color, heat(T + 700), k) : color;
}
const mixWater = (T: number) => blend("#2f7dff", "#ff5a3c", floor(clamp(T / 100) * 20) / 20);
const tepid = (k: number) => blend(water, "#ff8a5a", floor(k * 10) / 25);
