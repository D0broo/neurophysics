import { blue, chance, clamp, cos, exp, fade, floor, gold, green, list, max, min, mix, orange, red, show, sin, smooth, sqrt, steel, tau, violet, warm, water, white, type Point, type Scenes } from "../kit";
import { cylinder, drawGas, makeGas, moveGas, paceColor, type Molecule } from "../gas";
import { columns, flame, thermometer, wheel } from "../shapes";

const R = 8.314;

export default {
  1: {
    law: "U = \\frac{i}{2}\\nu R T",
    what: "Внутренняя энергия – это энергия движения всех молекул. Одиночные атомы только летают. Молекулы из двух атомов ещё и вращаются, поэтому при той же температуре запасают больше энергии.",
    use: "Поэтому двухатомный воздух нагреть труднее, чем столько же моль гелия.",
    tries: [
      ["Гелий", [300, 1, 0], "Три направления полёта, значит три степени свободы: энергия 3,7 кДж на моль."],
      ["Азот", [300, 1, 1], "К полёту добавились два вращения: степеней стало пять, и энергия в 5/3 раза больше."],
      ["Нагреть вдвое", [600, 1, 1], "Энергия зависит только от температуры, а не от объёма или давления. Кельвинов вдвое больше, и энергии тоже."],
    ],
    knobs: [["Температура", "К", 100, 700, 10, 300], ["Количество", "моль", 0.5, 2, 0.1, 1], ["Газ", ["Гелий (атомы)", "Азот (пары)"], 1]],
    make: () => makeGas(90).map((m, i) => ({ ...m, spin: (chance(i) - 0.5) * 12, a: chance(i + 5) * tau })),
    draw(g, [T, n, pair], t, s) {
      const gas = s.slice(0, Math.round(n * 44));
      moveGas(gas, 520, 400, sqrt(T / 300) * 210, g.dt);
      g.area([[50, 70], [590, 70], [590, 490], [50, 490]], fade(warm(clamp((T - 150) / 750)), 0.12), steel, 6);
      for (const m of gas) {
        const [x, y] = [68 + m.x * 504, 88 + m.y * 384];
        const color = paceColor(m, sqrt(T / 450));
        m.a += m.spin * sqrt(T / 300) * g.dt;
        if (!pair) g.ball(x, y, 11, color);
        else for (const d of [-1, 1]) g.ball(x + cos(m.a) * d * 9, y + sin(m.a) * d * 9, 10, color);
      }
      if (T > 320) flame(g, 320, 588, clamp((T - 200) / 600, 0.3, 0.9), t, 3);
      const fly = 1.5 * n * R * T;
      const spin = pair ? n * R * T : 0;
      columns(g, 700, 480, 360, 30000, [["полёт", fly, blue], ["вращ.", spin, violet], ["всего", fly + spin, gold]]);
      return [["Степеней свободы", pair ? "5" : "3"], ["Внутренняя энергия", show((fly + spin) / 1000, "кДж")], ["Нагреть на 1 К", show((pair ? 2.5 : 1.5) * n * R, "Дж")]];
    },
  },
  2: {
    law: "A = p\\,\\Delta V",
    what: "Газ толкает поршень и поднимает груз, то есть совершает работу. На графике эта работа равна закрашенной площади. От одного и того же начала к одному и тому же объёму можно прийти разными путями, и работа будет разной.",
    use: "Площадь на таком графике показывает, сколько работы даёт цилиндр двигателя за один ход.",
    tries: [
      ["Изобара", [30, 0], "Давление постоянно, площадь – прямоугольник, работа наибольшая."],
      ["Изотерма", [30, 1], "Давление по дороге падает, поэтому площадь меньше."],
      ["Сжать", [6, 0], "Объём уменьшается, работа отрицательная: теперь это мы толкаем поршень, а не газ."],
    ],
    knobs: [["Конечный объём", "л", 4, 40, 1, 30], ["Путь", ["Изобара", "Изотерма", "Сначала изохора"], 0]],
    again: true,
    make: () => ({ gas: makeGas(46) }),
    draw(g, [V2, way], t, s) {
      const V1 = 12;
      const p1 = 200;
      const k = smooth((t % 5.5) / 3.6);
      const pv = p1 * V1;
      // The vertical part of the third way takes the first third of the time.
      const p2 = pv / V2;
      const u = way === 2 ? clamp((k - 0.35) / 0.65) : k;
      const V = mix(V1, V2, u);
      const p = way === 0 ? p1 : way === 1 ? pv / V : mix(p1, p2, clamp(k / 0.35));
      const f = way === 0 ? () => p1 : way === 1 ? (x: number) => pv / x : () => p2;
      const [a, b] = [min(V1, V), max(V1, V)];
      const work = way === 1 ? pv * Math.log(V / V1) : f(0) * (V - V1);
      const T = (p * V) / pv;
      moveGas(s.gas, 230, 250, 230 * sqrt(T), g.dt);
      const lid = cylinder(g, 150, 520, 230, 330, V / 42, Math.round(p / 60));
      drawGas(g, s.gas, 154, lid, 222, 516 - lid, 8, (m) => paceColor(m, 0.8 * sqrt(T)));
      const move = V2 - V1;
      if (move && k > 0 && k < 1) g.arrow(420, lid, 0, move > 0 ? -70 : 70, green, "", 7);
      const lines: [((x: number) => number) | Point[], string, number[]?][] = [[f, fade(white, 0.4), [6, 8]]];
      if (way === 2) lines.push([[[V1, p1], [V1, p]], orange]);
      lines.push([list(41, (i): Point => { const x = mix(V1, V, i / 40); return [x, way === 2 ? p : f(x)]; }), orange]);
      g.graph({ at: [560, 80, 390, 430], x: [0, 42, "V, л"], y: [0, 620, "p, кПа"], lines, area: [way === 2 ? () => p : f, a, b, work >= 0 ? green : red], dots: [[V1, p1, white], [V, p, orange]] });
      return [["Работа газа", show(work, "Дж")], ["Объём", show(V, "л")], ["Давление", show(p, "кПа")], ["Кто работает", work > 1 ? "газ" : work < -1 ? "мы" : "никто"]];
    },
  },
  3: {
    law: "Q = \\Delta U + A",
    what: "Тепло, которое получил газ, расходуется на два дела: разогреть молекулы и поднять поршень. Если поршень закреплён, всё идёт в нагрев. Если свободен, часть уходит в работу, и температура растёт меньше.",
    use: "Это закон сохранения энергии для тепла. Он запрещает двигатель, который работает без топлива.",
    tries: [
      ["Поршень закреплён", [2000, 0], "Работы нет: все 2000 Дж пошли в нагрев, +160 К."],
      ["Поршень свободен", [2000, 1], "Пятая доля в 800 Дж ушла на подъём груза, поэтому нагрев только на 96 К."],
      ["Постоянная температура", [2000, 2], "Груз снимают так, чтобы газ не грелся. Тогда всё тепло превращается в работу."],
    ],
    knobs: [["Тепло", "Дж", 0, 3000, 100, 2000], ["Поршень", ["Закреплён", "Свободен", "T = const"], 1]],
    again: true,
    make: () => ({ gas: makeGas(46) }),
    draw(g, [Q, way], t, s) {
      const k = smooth((t - 0.6) / 3);
      const q = Q * k;
      const [T0, V0] = [300, 15];
      const dU = way === 0 ? q : way === 1 ? q * 0.6 : 0;
      const A = q - dU;
      const T = T0 + dU / (1.5 * R);
      const V = way === 0 ? V0 : way === 1 ? (V0 * T) / T0 : V0 * exp(q / (R * T0));
      moveGas(s.gas, 230, 250, 230 * sqrt(T / 300), g.dt);
      const p = (R * T) / V;
      const lid = cylinder(g, 130, 480, 230, 330, V / 52, way === 0 ? 0 : max(1, Math.round(p / 55)));
      g.area([[133, lid], [357, lid], [357, 477], [133, 477]], fade(warm(clamp((T - 200) / 500)), 0.15));
      drawGas(g, s.gas, 134, lid, 222, 476 - lid, 8, (m) => paceColor(m, sqrt(T / 500)));
      if (way === 0) for (const x of [146, 344]) g.box(x, lid - 34, 24, 22, gold, 0, "", 3);
      if (k < 1 && k > 0 && Q) {
        flame(g, 245, 570, 0.8, t, 2);
        list(5, (i) => g.arrow(165 + i * 40, 530, 0, -34, red, "", 5));
      }
      // The heat splits into two streams.
      const wide = (x: number) => (x / 3000) * 120;
      const [x0, y0] = [470, 300];
      const pour = (from: number, to: number, w: number, color: string) => {
        if (w < 1) return;
        const { c } = g;
        c.beginPath();
        c.moveTo(620, from);
        c.bezierCurveTo(700, from, 700, to, 790, to);
        c.strokeStyle = fade(color, 0.75);
        c.lineWidth = w;
        c.lineCap = "butt";
        c.stroke();
        c.lineCap = "round";
      };
      const [wu, wa] = [wide(dU), wide(A)];
      g.area([[x0, y0 - (wu + wa) / 2], [622, y0 - (wu + wa) / 2], [622, y0 + (wu + wa) / 2], [x0, y0 + (wu + wa) / 2]], fade(red, 0.75));
      pour(y0 - (wu + wa) / 2 + wu / 2, 170, wu, orange);
      pour(y0 + (wu + wa) / 2 - wa / 2, 440, wa, green);
      g.text(`Q = ${show(q)} Дж`, 545, y0 - (wu + wa) / 2 - 26, red, 22);
      g.text("нагрев ΔU", 880, 140, orange, 22);
      g.text(show(dU, "Дж"), 880, 176, orange, 30);
      g.text("работа A", 880, 420, green, 22);
      g.text(show(A, "Дж"), 880, 456, green, 30);
      return [["Температура", `${show(T0)} → ${show(T)} К`], ["Объём", `${show(V0)} → ${show(V)} л`], ["ΔU + A", show(dU + A, "Дж")]];
    },
  },
  4: {
    law: "pV^{\\gamma} = const",
    what: "Газ сжимают так быстро, что тепло не успевает уйти. Вся наша работа достаётся молекулам: поршень налетает на них, и они отскакивают быстрее. Газ раскаляется, и вата вспыхивает без спички.",
    use: "Так поджигает топливо дизельный двигатель. А при быстром расширении воздух остывает, поэтому в небе рождаются облака.",
    tries: [
      ["Резко сжать", [3, 0], "Объём в 8 раз меньше, температура почти 690 К. Вата загорается при 500 К."],
      ["Сжать медленно", [3, 1], "Тепло успевает уйти, температура прежняя: это изотерма, она на графике ниже."],
      ["Расширить", [36, 0], "Газ сам толкает поршень и тратит на это свою энергию, поэтому остывает."],
    ],
    knobs: [["Объём", "л", 2, 40, 0.5, 10], ["Как", ["Быстро", "Медленно"], 0]],
    make: () => ({ gas: makeGas(60), V: 24 }),
    draw(g, [V, slow], t, s) {
      const [V0, T0, G] = [24, 300, 1.4];
      s.V += clamp(V - s.V, -g.dt * (slow ? 12 : 90), g.dt * (slow ? 12 : 90));
      const T = slow ? T0 : T0 * (V0 / s.V) ** (G - 1);
      const p = (R * T) / s.V;
      moveGas(s.gas, 200, 200, 230 * sqrt(T / 300), g.dt);
      const lid = cylinder(g, 150, 500, 200, 340, s.V / 40);
      const hot = clamp((T - 300) / 450);
      g.area([[153, lid], [347, lid], [347, 497], [153, 497]], fade(warm(clamp((T - 180) / 500)), 0.2));
      g.shine(250, (lid + 500) / 2, 220, orange, hot);
      drawGas(g, s.gas, 154, lid, 192, 496 - lid, 7, (m) => paceColor(m, sqrt(T / 500)));
      list(7, (i) => g.disc(222 + i * 9, 490 - (i % 2) * 6, 8, "#eef4f8"));
      if (T > 500) flame(g, 250, 494, clamp(s.V / 6, 0.4, 0.9), t);
      g.grab(250, lid - 74, (_, y) => ({ 0: ((500 - y - 74) / 340) * 40 }));
      thermometer(g, 460, 470, 300, T / 900, `${show(T)} К`);
      if (T > 500) g.text("загорелась!", 460, 120, orange, 24);
      const p0 = (R * T0) / V0;
      g.graph({
        at: [610, 80, 340, 430], x: [0, 40, "V, л"], y: [0, 1200, "p, кПа"],
        lines: [[(x) => (R * T0) / max(x, 0.5), slow ? blue : fade(blue, 0.6), slow ? undefined : [6, 8]], [(x) => p0 * (V0 / max(x, 0.5)) ** G, slow ? fade(orange, 0.5) : orange, slow ? [6, 8] : undefined]], dots: [[s.V, p, slow ? blue : orange]],
      });
      g.text("изотерма", 760, 480, blue, 18);
      g.text("адиабата", 790, 380, orange, 18);
      return [["Температура", `${show(T)} К, ${show(T - 273)} °C`], ["Давление", show(p, "кПа")], ["Сжатие", `×${show(V0 / s.V)}`]];
    },
  },
  5: {
    law: "S = k \\ln W, \\quad \\Delta S \\ge 0",
    what: "Все молекулы сначала слева. Они просто летают как попало, но обратно влево сами никогда не соберутся. Запрета нет, просто таких расположений ничтожно мало по сравнению с перемешанными.",
    use: "Поэтому тепло само идёт только от горячего к холодному, чашка разбивается, а сама не склеивается.",
    tries: [
      ["4 молекулы", [4], "Подожди немного: иногда все четыре случайно оказываются слева. Вероятность 1 к 16."],
      ["20 молекул", [20], "Уже миллион вариантов на один удачный. Ждать придётся очень долго."],
      ["200 молекул", [200], "График дрожит у половины. Для настоящего газа с 10²³ молекул даже отклонение на долю процента невероятно."],
    ],
    knobs: [["Молекул", "", 2, 200, 2, 40]],
    again: true,
    make: ([n]) => ({ gas: makeGas(n).map((m) => ({ ...m, x: m.x * 0.48 })), line: [] as Point[], luck: 0, was: true }),
    draw(g, [n], t, s) {
      const open = t > 0.8;
      moveGas(s.gas, 840, 300, 330, g.dt);
      if (!open) for (const m of s.gas as Molecule[]) if (m.x > 0.485) [m.x, m.u] = [0.485, -Math.abs(m.u)];
      const left = s.gas.filter((m: Molecule) => m.x < 0.5).length;
      const all = left === n;
      if (open && all && !s.was && t > 2) s.luck++;
      s.was = all;
      g.area([[72, 42], [928, 42], [928, 358], [72, 358]], "#02080c90", steel, 6);
      if (open) g.line([[500, 46], [500, 354]], "#ffffff38", 3, [8, 8]);
      else g.line([[500, 46], [500, 354]], white, 9);
      if (all && open && t > 2) g.shine(290, 200, 330, gold, 0.6);
      drawGas(g, s.gas, 80, 50, 840, 300, n < 60 ? 12 : 8, (m) => (m.x < 0.5 ? blue : orange));
      if (g.dt && (!s.line.length || t - s.line.at(-1)[0] > 0.05)) s.line.push([t, left / n]);
      const from = max(0, t - 20);
      g.graph({ at: [120, 430, 780, 115], x: [from, from + 20, "t, с"], y: [0, 1.05, "доля слева"], lines: [[() => 0.5, "#ffffff70", [6, 8]], [s.line.filter((p: Point) => p[0] >= from), green]] });
      const chanceOf = n * Math.log10(2);
      return [["Слева", `${left} из ${n}`], ["Шанс, что все слева", chanceOf < 5 ? `1 к ${show(2 ** n)}` : `1 к ${show(2 ** n, "", 2)}`], ["Случилось раз", String(s.luck)]];
    },
  },
  6: {
    law: "\\eta_{max} = \\frac{T_1 - T_2}{T_1}",
    what: "Горячий газ расширяется и толкает поршень, потом остывает и сжимается. Часть тепла превращается в работу, остальное двигатель обязан отдать холодильнику. Площадь внутри петли на графике и есть работа за один цикл.",
    use: "Так живут моторы, турбины электростанций и паровозы. Холодильник – тот же цикл, запущенный в обратную сторону.",
    tries: [
      ["Паровая машина", [450, 300], "Разница температур небольшая: даже идеальная машина вернёт только треть тепла."],
      ["Турбина", [900, 300], "Чем горячее газ, тем лучше: предел 67 %. Поэтому инженеры борются за жаропрочные лопатки."],
      ["Без разницы", [400, 380], "Почти одинаковые температуры: двигатель не работает, сколько бы тепла в нём ни было."],
    ],
    knobs: [["Нагреватель", "К", 400, 1200, 10, 800], ["Холодильник", "К", 200, 380, 10, 300]],
    make: () => ({ a: 0, gas: makeGas(40) }),
    draw(g, [T1, T2], t, s) {
      const eta = 1 - T2 / T1;
      s.a += g.dt * (1 + eta * 5);
      // The cycle of Carnot in four parts, by the turn of the wheel.
      const G = 1.4;
      const [Va, Vb] = [6, 14];
      const grow = (T1 / T2) ** (1 / (G - 1));
      const [Vc, Vd] = [Vb * grow, Va * grow];
      const q = ((s.a / tau) % 1) * 4;
      const part = floor(q);
      const f = q - part;
      const log = (a: number, b: number, k: number) => a * (b / a) ** k;
      const V = part === 0 ? log(Va, Vb, f) : part === 1 ? log(Vb, Vc, f) : part === 2 ? log(Vc, Vd, f) : log(Vd, Va, f);
      const T = part === 0 ? T1 : part === 1 ? T1 * (Vb / V) ** (G - 1) : part === 2 ? T2 : T2 * (Vd / V) ** (G - 1);
      const place = Math.log(V / Va) / Math.log(Vc / Va);
      const lid = 330 - place * 150;
      moveGas(s.gas, 180, 180, 230 * sqrt(T / 300), g.dt);
      const [x, w, bottom] = [70, 180, 400];
      g.shine(x + 90, (lid + bottom) / 2, 170, orange, clamp((T - 300) / 900));
      g.box(x + w / 2, lid - 13, w - 6, 26, steel, 0, "", 4);
      const wx = x + w / 2;
      const wy = 80;
      const pin: Point = [wx + sin(s.a - 0.6) * 38, wy + cos(place * Math.PI) * 38];
      g.line([[wx, lid - 20], pin], steel, 10);
      wheel(g, wx, wy, 52, s.a);
      g.ball(...pin, 9, gold);
      g.line([[x, 170], [x, bottom], [x + w, bottom], [x + w, 170]], "#bfe6ff", 5);
      drawGas(g, s.gas, x + 4, lid, w - 8, bottom - lid - 4, 7, (m) => paceColor(m, sqrt(T / 600)));
      if (part === 0) flame(g, wx, 480, 0.9, t, 2);
      if (part === 2) {
        g.liquid(x - 10, 420, w + 20, 70, water, t);
        g.text("отдаёт тепло", wx, 520, blue, 19);
      }
      if (part === 0) g.text("берёт тепло", wx, 520, red, 19);
      if (part % 2) g.text(part === 1 ? "остывает сам" : "сжимается", wx, 520, white, 19);
      // Streams of energy.
      const big = 120;
      g.box(400, 70, 190, 44, red, 0, `${T1} К`);
      g.box(400, 530, 190, 44, blue, 0, `${T2} К`);
      g.area([[400 - big / 2, 92], [400 + big / 2, 92], [400 + big / 2, 260], [400 - big / 2, 260]], fade(red, 0.55));
      const cold = big * (1 - eta);
      g.area([[400 - big / 2, 260], [400 - big / 2 + cold, 260], [400 - big / 2 + cold, 508], [400 - big / 2, 508]], fade(blue, 0.55));
      g.area([[400 - big / 2 + cold, 260], [400 + big / 2, 260], [400 + big / 2, 280], [540, 280], [540, 280 + big * eta], [400 - big / 2 + cold, 280 + big * eta]], fade(green, 0.65));
      g.text("тепло 100 %", 400, 180, white, 18);
      g.text(`${show(100 * (1 - eta), "%")}`, 400 - big / 2 + cold / 2, 440, white, 18);
      g.text(`работа ${show(100 * eta, "%")}`, 480, 280 + big * eta + 24, green, 20);
      const points = (a: number, b: number, k: (V: number) => number) => list(25, (i): Point => { const V = log(a, b, i / 24); return [Math.log(V / Va) / Math.log(Vc / Va), k(V)]; });
      const loop = [...points(Va, Vb, () => T1), ...points(Vb, Vc, (V) => T1 * (Vb / V) ** (G - 1)), ...points(Vc, Vd, () => T2), ...points(Vd, Va, (V) => T2 * (Vd / V) ** (G - 1))];
      const p = loop.map(([k, T]): Point => [k, (T / log(Va, Vc, k)) * Va]);
      const at = g.graph({ at: [650, 90, 300, 410], x: [0, 1.02, "V (сжатая шкала)"], y: [0, T1 * 1.1, "p"], lines: [], dots: [] });
      g.area(p.map(([a, b]) => at(a, b)), fade(green, 0.35));
      g.glow([...p, p[0]].map(([a, b]) => at(a, b)), orange, 3);
      const now = at(place, (T / V) * Va);
      g.shine(...now, 30, red);
      g.ball(...now, 10, red);
      return [["Наибольший КПД", `${show(100 * eta)} %`], ["Из 1000 Дж тепла в работу", show(1000 * eta, "Дж")], ["Температура газа", show(T, "К")]];
    },
  },
} as Scenes;
