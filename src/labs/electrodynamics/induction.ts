import { abs, blend, blue, clamp, copper, cos, exp, fade, floor, gold, green, list, max, min, mix, orange, rad, red, show, sign, sin, steel, tau, white, type Point, type Scenes, type Solid } from "../kit";
import { battery, bulb, magnet } from "../shapes";

const wire = "#c07a48";

export default {
  1: {
    law: "\\Phi = B S \\cos\\alpha",
    what: "Магнитный поток показывает, сколько линий поля прошло сквозь рамку. Поставь её поперёк линий, и поток наибольший. Поверни ребром, и ни одна линия через неё не пройдёт. Сцену можно вращать.",
    use: "Когда поток меняется, в рамке появляется ток. На этом основаны все электростанции.",
    tries: [
      ["Поперёк поля", [0.5, 400, 0], "Нормаль смотрит вдоль линий, cos 0° = 1: поток наибольший."],
      ["Под 60°", [0.5, 400, 60], "cos 60° = 0,5, и через рамку проходит вдвое меньше линий."],
      ["Ребром", [0.5, 400, 90], "Линии скользят мимо: поток равен нулю, хотя поле никуда не делось."],
    ],
    knobs: [["Поле B", "Тл", 0.1, 1, 0.05, 0.5], ["Площадь рамки", "см²", 100, 900, 50, 400], ["Поворот", "°", 0, 180, 1, 30]],
    view: [-0.5, 0.3],
    draw(g, [B, S, deg], t) {
      const a = deg * rad;
      const half = Math.sqrt(S) * 6.4;
      const n: Solid = [cos(a), 0, sin(a)];
      const side: Solid = [-sin(a), 0, cos(a)];
      const p = (u: number, v: number): Solid => [side[0] * u * half, v * half, side[2] * u * half];
      g.mid = [385, 300];
      const flux = Math.round(B * S * cos(a) * 1e3) * 1e-7;
      const lines = 6;
      let through = 0;
      list(lines * lines, (i) => {
        const y = ((i % lines) - (lines - 1) / 2) * 72;
        const z = (floor(i / lines) - (lines - 1) / 2) * 72;
        // Where the line meets the plane of the frame.
        const u = abs(cos(a)) > 0.02 ? z / cos(a) : 1e9;
        const inside = abs(u) < half && abs(y) < half;
        const x = -sin(a) * u;
        if (inside) through++;
        const color = inside ? gold : "#8fa3b5";
        const k = 0.25 + B * 0.6;
        const width = 2 + B * 4;
        if (inside) {
          g.rod([-330, y, z], [x, y, z], fade(color, 1).slice(0, 7), width);
          g.vector([x, y, z], [330, y, z], color, "", width);
          g.put([x, y, z], (x, y) => g.shine(x, y, 26, gold), 5);
        } else g.vector([-330, y, z], [330, y, z], fade(color, k * 0.6), "", width * 0.7);
        const run = ((t * 130 + i * 53) % 660) - 330;
        g.put([run, y, z], (x, y) => g.disc(x, y, 3.5, fade(white, 0.7)));
      });
      g.face([p(-1, -1), p(1, -1), p(1, 1), p(-1, 1)], fade(green, 0.12 + 0.4 * abs(cos(a))), "", 0);
      g.wire([p(-1, -1), p(1, -1), p(1, 1), p(-1, 1)], copper, 12, true);
      g.vector([0, 0, 0], [n[0] * 190, 0, n[2] * 190], green, "n", 7);
      g.flush();
      g.meter(890, 140, 74, abs(flux) / 0.09, show(flux * 1000, "мВб"), gold);
      g.graph({ at: [780, 330, 180, 180], x: [0, 180, "α, °"], y: [-1.1, 1.1, "Φ / BS"], lines: [[(x) => cos(x * rad), gold]], dots: [[deg, cos(a), gold]] });
      return [["Магнитный поток", show(flux * 1000, "мВб")], ["Наибольший поток", show(B * S * 0.1, "мВб")], ["Линий сквозь рамку", String(through)]];
    },
  },
  2: {
    law: "\\mathcal{E} = -N\\frac{\\Delta\\Phi}{\\Delta t}",
    what: "Магнит двигается в катушке, поток через витки меняется, и в них рождается напряжение. Важна именно скорость изменения: неподвижный магнит, даже самый сильный, ничего не даёт. Возьми магнит рукой и подвигай сам.",
    use: "Так устроены генератор на электростанции, фонарик, который трясут, и беспроводная зарядка.",
    tries: [
      ["Медленно", [0, 200, 0.4], "Поток меняется медленно, лампа едва тлеет."],
      ["Быстро", [0, 200, 1.5], "Скорость почти вчетверо больше, и напряжение во столько же раз больше."],
      ["Остановить", [0, 200, 0], "Магнит внутри катушки, но неподвижен: напряжение равно нулю."],
    ],
    knobs: [["Место магнита", "см", -20, 20, 0.5, 0], ["Витков", "", 50, 400, 10, 200], ["Качать магнит", "раз/с", 0, 2, 0.1, 0.8]],
    make: ([x]) => ({ x, flux: 1 / (1 + (x / 7) ** 2) ** 1.5, E: 0, line: [] as Point[], phase: 0 }),
    draw(g, [place, N, rate], t, s) {
      s.phase += rate * tau * g.dt;
      const goal = place + (rate ? sin(s.phase) * 14 : 0);
      s.x += (goal - s.x) * min(1, g.dt * 30);
      const flux = 1 / (1 + (s.x / 7) ** 2) ** 1.5; // thousandths of a weber for a turn
      if (g.dt) s.E += (((-N * (flux - s.flux)) / g.dt) * 1e-3 - s.E) * min(1, g.dt * 25);
      s.flux = flux;
      if (g.dt) s.line.push([t, s.E]);
      if (s.line.length > 600) s.line.shift();
      const k = 15;
      const [cx, cy] = [430, 190];
      const X = cx + s.x * k;
      const [x1, x2, r] = [cx - 110, cx + 110, 96];
      const turns = clamp(Math.round(N / 18), 4, 18);
      const arc = (front: number) => list(turns, (i) => {
        const x = mix(x1, x2, (i + 0.5) / turns);
        const { c } = g;
        c.beginPath();
        c.ellipse(x, cy, 14, r, 0, front ? -tau / 4 : tau / 4, front ? tau / 4 : (3 * tau) / 4);
        c.strokeStyle = front ? blend(copper, "#ffffff", 0.2) : blend(copper, "#02060a", 0.5);
        c.lineWidth = 7;
        c.stroke();
      });
      arc(0);
      for (const h of [-0.8, -0.4, 0.4, 0.8]) {
        const { c } = g;
        for (const side of [-1, 1]) {
          c.beginPath();
          c.ellipse(X, cy + h * 76, 150 + abs(h) * 40, abs(h) * 60, 0, side > 0 ? 0 : Math.PI, side > 0 ? Math.PI : tau);
          c.strokeStyle = fade(gold, 0.22);
          c.lineWidth = 2;
          c.stroke();
        }
      }
      magnet(g, X, cy, 210, 58);
      arc(1);
      g.grab(X, cy, (x) => ({ 0: (x - cx) / k, 2: 0 }), 40);
      const power = clamp(abs(s.E) / 3);
      const way = sign(s.E);
      const path: Point[] = [[x1, cy + r], [x1, 370], [300, 370]];
      const path2: Point[] = [[x2, cy + r], [x2, 370], [560, 370]];
      g.line(path, wire, 6);
      g.line(path2, wire, 6);
      g.line([[300, 370], [560, 370]], wire, 6);
      bulb(g, cx, 370, 34, power);
      if (power > 0.03) g.arrow(cx - way * 100, 340, way * 60, 0, red, "", 5);
      g.meter(880, 370, 68, 0.5 + s.E / 12, `${show(Math.round(s.E * 100) / 100)} В`, gold);
      const from = max(0, t - 6);
      g.graph({ at: [120, 460, 800, 90], x: [from, from + 6, "t, с"], y: [-6, 6, "ЭДС, В"], lines: [[s.line.filter((p: Point) => p[0] >= from), gold]] });
      return [["ЭДС", show(Math.round(s.E * 100) / 100, "В")], ["Поток через виток", show(flux, "мВб")], ["Магнит", abs(s.E) < 0.02 ? "неподвижен" : "движется"]];
    },
  },
  3: {
    law: "\\mathcal{E}_i = -\\frac{\\Delta\\Phi}{\\Delta t}",
    what: "Минус в формуле важен. Наведённый ток всегда мешает тому, что его вызвало. Магнит падает в медной трубе, в ней бегут кольцевые токи и своим полем тормозят его. В пластиковой трубе токов нет, и магнит падает свободно.",
    use: "Так тормозят поезда и аттракционы: без трения и износа. Индукционная плита греет кастрюлю такими же токами.",
    tries: [
      ["Медь и пластик", [0, 1], "Трубы не притягивают магнит, но в медной он плывёт вниз, как в меду."],
      ["Сильный магнит", [0, 2], "Поле вдвое больше, а токи и тормозящая сила вчетверо: падает ещё медленнее."],
      ["Разрезанная труба", [2, 1], "Разрез не даёт току замкнуться в кольцо, и тормозить почти нечему."],
    ],
    knobs: [["Левая труба", ["Медь", "Алюминий", "Медь с разрезом"], 0], ["Сила магнита", "", 0.5, 2, 0.1, 1]],
    again: true,
    make: () => ({ y: [0, 0], v: [0, 0], time: [0, 0] }),
    draw(g, [kind, m], t, s) {
      const drag = [26, 16, 1.2][kind] * m * m;
      const long = 1.2;
      const k = 360 / long;
      const go = t > 0.6;
      if (go) [drag, 0].forEach((d, i) => {
        for (let n = 0; n < 12; n++) {
          if (s.y[i] >= long) continue;
          const dt = g.dt / 12;
          s.v[i] += (9.8 - d * s.v[i]) * dt;
          s.y[i] += s.v[i] * dt;
          s.time[i] += dt;
        }
      });
      if (s.y[0] >= long && t > s.time[0] + 2.4) Object.assign(s, { y: [0, 0], v: [0, 0], time: [0, 0] });
      const color = [copper, "#c4ced8", copper][kind];
      [[250, color, 0], [500, "#bfe6ff", 1]].forEach(([x, paint, i]) => {
        const [cx, side] = [x as number, i as number];
        const y = 100 + min(long, s.y[side]) * k;
        const w = 62;
        g.area([[cx - w, 90], [cx + w, 90], [cx + w, 480], [cx - w, 480]], fade(paint as string, side ? 0.1 : 0.32), fade(paint as string, 0.9), 4);
        if (!side && kind === 2) g.line([[cx + 30, 92], [cx + 30, 478]], "#05090c", 9);
        // Ring currents above and below the magnet go in different ways.
        const inside = y > 95 && y < 480;
        if (!side && inside) for (const d of [-46, -28, 28, 46]) {
          const at = y + d;
          if (at < 95 || at > 475) continue;
          const p = clamp((s.v[0] * drag) / 9.8) * (kind === 2 ? 0.25 : 1);
          g.c.beginPath();
          g.c.ellipse(cx, at, w - 4, 15, 0, 0, tau);
          g.c.strokeStyle = fade(d < 0 ? red : blue, p);
          g.c.lineWidth = 5;
          g.c.stroke();
          const a = t * 3 * (d < 0 ? 1 : -1);
          list(3, (j) => g.disc(cx + cos(a + (j * tau) / 3) * (w - 4), at + sin(a + (j * tau) / 3) * 15, 5, fade(white, p)));
        }
        magnet(g, cx, y, 66, 34, tau / 4);
        if (!side && inside && s.v[0] > 0.02) g.arrow(cx + 92, y + 20, 0, -min(110, drag * s.v[0] * 9), green, "F", 6);
        if (s.y[side] < long) g.arrow(cx - 88, y - 20, 0, 88, blue, "mg", 5);
        g.text(side ? "пластик" : ["медь", "алюминий", "с разрезом"][kind], cx, 30, paint as string, 22);
        g.text(show(s.time[side], "с"), cx, 520, s.y[side] >= long ? green : white, 28);
      });
      g.ground(550, 120, 640);
      const vt = 9.8 / drag;
      g.graph({ at: [740, 120, 220, 340], x: [0, 2, "t, с"], y: [0, 5, "v, м/с"], lines: [[(x) => 9.8 * x, blue, [6, 8]], [(x) => vt * (1 - exp(-drag * x)), color]], dots: [[min(2, s.time[0]), min(5, s.v[0]), color]] });
      return [["Скорость в трубе", show(s.v[0], "м/с")], ["Установится", show(vt, "м/с")], ["Пластик пролетит за", show(Math.sqrt((2 * long) / 9.8), "с")]];
    },
  },
  4: {
    law: "\\mathcal{E}_{si} = -L\\frac{\\Delta I}{\\Delta t}",
    what: "Ключ сам включается и выключается. Лампа без катушки загорается сразу, а лампа с катушкой – с задержкой: растущий ток создаёт поле, и катушка этому сопротивляется. При выключении она, наоборот, поддерживает ток, и лампы гаснут не сразу.",
    use: "Из-за самоиндукции искрит вилка, выдернутая на ходу. А в машине так получают искру для свечи.",
    tries: [
      ["Без катушки", [0.1, 10], "Индуктивность мала, обе лампы загораются почти одновременно."],
      ["Большая катушка", [10, 10], "Ток нарастает целую секунду: столько времени нужно, чтобы создать магнитное поле."],
      ["Большое сопротивление", [10, 40], "Ток меньше, поле создавать проще, и задержка короче: τ = L / R."],
    ],
    knobs: [["Индуктивность", "Гн", 0.1, 10, 0.1, 6], ["Сопротивление", "Ом", 5, 40, 1, 10]],
    make: () => ({ i: 0, line: [] as Point[], way: 0 }),
    draw(g, [L, R], t, s) {
      const U = 12;
      const period = 7;
      const on = t % period < 4;
      const flash = !on && t % period < 4.25;
      const goal = on ? U / R : 0;
      // When the circuit is cut, the current dies through both lamps.
      const tau_ = on ? L / R : L / (2 * R);
      s.i += (goal - s.i) * (1 - exp(-g.dt / tau_));
      s.way += s.i * 50 * g.dt;
      const i1 = on ? U / R : -s.i;
      if (g.dt) s.line.push([t, s.i]);
      if (s.line.length > 900) s.line.shift();
      const line = (p: Point[]) => g.line(p, wire, 6);
      line([[110, 330], [110, 60], [560, 60], [560, 330]]);
      line([[110, 330], [250, 330]]);
      line([[350, 330], [560, 330]]);
      line([[110, 190], [560, 190]]);
      // The key.
      g.ball(250, 330, 8, white);
      g.ball(350, 330, 8, white);
      g.line([[250, 330], [on ? 350 : 335, on ? 330 : 282]], white, 7);
      if (flash) g.shine(345, 312, 90, gold);
      g.text(on ? "включено" : "выключено", 300, 372, on ? green : red, 20);
      battery(g, 175, 330, Math.PI, "12 В", -52);
      // The coil with an iron core and its field.
      const f = clamp((s.i * R) / U);
      g.shine(240, 60, 60 + 170 * f, gold, f * 0.7);
      g.box(240, 60, 190, 20, steel, 0, "", 4);
      list(12, (i) => { g.c.beginPath(); g.c.ellipse(162 + i * 14, 60, 7, 30, 0, 0, tau); g.c.strokeStyle = blend(copper, "#ffffff", 0.15); g.c.lineWidth = 5; g.c.stroke(); });
      for (const h of [1, 1.4]) { g.c.beginPath(); g.c.ellipse(240, 60, 130 * h, 40 * h, 0, 0, tau); g.c.strokeStyle = fade(gold, 0.6 * f); g.c.lineWidth = 3; g.c.stroke(); }
      const light = (i: number) => clamp((i * i * R) / (U * U / R)) ;
      bulb(g, 460, 60, 34, light(s.i));
      bulb(g, 330, 190, 34, light(i1));
      g.text(`L = ${show(L)} Гн`, 240, 118, white, 19);
      if (s.i > 0.02) g.beads([[110, 60], [560, 60]], s.way, 40, 5, orange);
      const from = max(0, t - 9);
      g.graph({ at: [120, 440, 800, 110], x: [from, from + 9, "t, с"], y: [0, (U / R) * 1.1, "ток катушки, А"], lines: [[s.line.filter((p: Point) => p[0] >= from), orange], [() => U / R, "#ffffff50", [6, 8]]] });
      g.meter(760, 190, 90, (s.i * R) / U, `${show(s.i)} А`, orange);
      return [["Ток катушки", show(s.i, "А")], ["Время нарастания L / R", show(L / R, "с")], ["Энергия поля", show((L * s.i * s.i) / 2, "Дж")]];
    },
  },
  5: {
    law: "W = \\frac{L I^2}{2}",
    what: "Чтобы создать магнитное поле, нужно потратить энергию, и она остаётся в поле, как в сжатой пружине. Когда цепь размыкают, поле исчезает и возвращает всё обратно вспышкой.",
    use: "Сверхпроводящие катушки запасают энергию для энергосетей, а катушка зажигания копит её для искры.",
    tries: [
      ["Вдвое больше ток", [8, 1], "Энергия растёт как квадрат тока: вчетверо больше, чем при 4 А."],
      ["Вдвое больше L", [4, 2], "Индуктивность входит без квадрата, и энергия только удвоилась."],
      ["Наибольшая", [10, 4], "200 джоулей: столько же нужно, чтобы поднять килограмм на 20 метров."],
    ],
    knobs: [["Ток", "А", 0, 10, 0.5, 4], ["Индуктивность", "Гн", 0.2, 4, 0.1, 1]],
    view: [0.5, 0.25],
    draw(g, [I, L], t) {
      const W = (L * I * I) / 2;
      const time = t % 6;
      const fill = time < 3.4 ? clamp(time / 1.6) : clamp(1 - (time - 3.4) / 0.25);
      const i = I * fill;
      const spark = time > 3.4 ? clamp(1 - (time - 3.5) / 0.9) : 0;
      g.mid = [370, 250];
      const turns = clamp(Math.round(6 + L * 4), 6, 22);
      const [half, r] = [150, 74];
      const all = turns * 18;
      const p = (k: number): Solid => [-half + (2 * half * k) / all, cos((k / 18) * tau) * r, sin((k / 18) * tau) * r];
      g.wire(list(all + 1, p), copper, 8);
      const now = (L * i * i) / 2;
      const dense = clamp(Math.sqrt(now) / 12);
      // Lines of the field leave one end and come back to the other.
      list(8, (j) => {
        const a = (j / 8) * tau;
        for (const h of [1, 1.9]) {
          const loop = list(37, (k): Solid => {
            const b = (k / 36) * tau;
            const out = r * 0.45 + (1 - cos(b)) * 62 * h;
            const x = sin(b) * (half + 60 * h);
            return [x, cos(a) * out, sin(a) * out];
          });
          if (dense > 0.03) loop.slice(1).forEach((q, k) => g.put(q, () => { const [A, B] = [g.flat(loop[k]), g.flat(q)]; g.line([A, B], fade(gold, 0.15 + dense * 0.65), 2 + dense * 2); }));
          const at = loop[floor((t * 9 + j * 5 + h * 3) % 36)];
          if (dense > 0.03) g.put(at, (x, y) => g.disc(x, y, 4, white), 4);
        }
      });
      g.flush();
      g.shine(370, 250, 260, gold, dense * 0.6);
      bulb(g, 370, 500, 38, spark * clamp(W / 20 + 0.2));
      if (spark) g.shine(370, 500, 120 + W, gold, spark);
      g.text(time < 3.4 ? "поле запасает энергию" : spark ? "поле отдаёт энергию" : "пусто", 370, 568, time < 3.4 ? green : gold, 22);
      g.graph({ at: [700, 90, 250, 250], x: [0, 10, "I, А"], y: [0, max(10, L * 50 * 1.05), "W, Дж"], lines: [[(x) => (L * x * x) / 2, gold]], dots: [[i, now, gold]] });
      // The same energy lifts a kilogram.
      const h = W / 9.8;
      g.line([[760, 560], [760, 560 - 150]], "#ffffff30", 3);
      g.box(760, 548 - clamp(h / 20.5) * 115 * fill, 44, 26, orange, 0, "1 кг", 4);
      g.text(`поднимет 1 кг на ${show(h)} м`, 850, 392, white, 18);
      return [["Энергия поля", show(W, "Дж")], ["Сейчас в поле", show(now, "Дж")], ["Поднимет 1 кг на", show(h, "м")]];
    },
  },
} as Scenes;
