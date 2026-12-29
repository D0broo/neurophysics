import { code } from "../../lang";
import { abs, blend, blue, chance, clamp, cos, exp, fade, floor, gold, green, hypot, list, max, min, mix, mod, orange, red, show, sin, smooth, sqrt, tau, violet, water, white, type Point, type Scenes } from "../kit";
import { isProton, neutron, nucleus, pack, proton } from "../atomic";

type Piece = [string, number, number, number]; // sign, protons, neutrons, mass
const kinds: { name: string; from: [Piece, Piece]; to: [Piece, Piece]; need: number }[] = [
  { name: "Дейтерий и тритий", from: [["D", 1, 1, 2.014102], ["T", 1, 2, 3.016049]], to: [["He", 2, 2, 4.002602], ["n", 0, 1, 1.008665]], need: 0.1 },
  { name: "Протон и литий", from: [["p", 1, 0, 1.007825], ["Li", 3, 4, 7.016003]], to: [["He", 2, 2, 4.002602], ["He", 2, 2, 4.002602]], need: 0.4 },
  { name: "Альфа и азот", from: [["He", 2, 2, 4.002602], ["N", 7, 7, 14.003074]], to: [["O", 8, 9, 16.999132], ["p", 1, 0, 1.007825]], need: 1.6 },
];

export default {
  1: {
    law: "Q = (m_{до} - m_{после})\\,c^2",
    what: "Столкни два ядра и взвесь всё до и после. Если после стало легче, разница превратилась в движение осколков. Если тяжелее, энергию надо внести самому. Маленькие ядра отталкиваются, поэтому медленный снаряд просто отскочит.",
    use: "Реакция дейтерия с тритием – топливо будущих электростанций. А превращение азота в кислород Резерфорд увидел в 1919 году: первая алхимия в истории.",
    tries: [
      ["Отскочил", [0, 0], "Энергии не хватило, чтобы преодолеть отталкивание."],
      ["Синтез", [0, 1], "Вышло 17,6 МэВ, в миллионы раз больше, чем от сгоревшего атома угля."],
      ["Алхимия", [2, 3], "Азот стал кислородом, но энергия на это потрачена: 1,19 МэВ."],
    ],
    knobs: [["Реакция", kinds.map((k) => k.name), 0], ["Энергия снаряда", "МэВ", 0, 8, 0.1, 1]],
    draw(g, [k, E], t) {
      const { from, to, need } = kinds[k];
      const [a, b] = from;
      const [c, d] = to;
      const Q = (a[3] + b[3] - c[3] - d[3]) * 931.5;
      const works = E >= need;
      const [X, Y, r] = [430, 190, 17];
      const q = mod(t, 4.2);
      const come = 1.4;
      const v = 130 + sqrt(E) * 90;
      if (q < come) {
        const near = works ? 0 : 74;
        nucleus(g, X - near - (come - q) * v, Y, a[1], a[2], r, t);
        nucleus(g, X + 20, Y, b[1], b[2], r, t);
      } else if (!works) {
        nucleus(g, X - 74 - (q - come) * v, Y - (q - come) * 40, a[1], a[2], r, t);
        nucleus(g, X + 20 + (q - come) * 24, Y, b[1], b[2], r, t);
        g.shine(X - 30, Y, 80, blue, clamp(1 - (q - come) * 2));
      } else if (q < come + 0.45) {
        const s = sin(q * 60) * 6;
        g.shine(X, Y, 190, gold, (q - come) * 2);
        nucleus(g, X + s, Y, a[1] + b[1], a[2] + b[2], r, t * 6);
      } else {
        const s = q - come - 0.45;
        const all = max(0.2, Q + E);
        // The lighter piece takes most of the energy.
        const [v1, v2] = [sqrt((all * d[3]) / (c[3] * (c[3] + d[3]))), sqrt((all * c[3]) / (d[3] * (c[3] + d[3])))].map((x) => 60 + x * 95);
        g.shine(X, Y, 260 * (1 + s), gold, clamp(1 - s * 1.6));
        nucleus(g, X - s * v1 * 0.92, Y + s * v1 * 0.4, c[1], c[2], r, t * 2);
        nucleus(g, X + s * v2 * 0.92, Y - s * v2 * 0.4, d[1], d[2], r, t * 2);
      }
      const word = (p: Piece) => `${p[1] + p[2] > 3 ? `${p[0]}-${p[1] + p[2]}` : p[0]}`;
      g.text(`${word(a)} + ${word(b)}`, 250, 400, white, 30);
      g.arrow(385, 400, 70, 0, works ? green : red, "", 6);
      g.text(works ? `${word(c)} + ${word(d)}` : "отскочил", 600, 400, works ? white : red, 30);
      // Masses before and after, only the ends are shown.
      const [m1, m2] = [a[3] + b[3], c[3] + d[3]];
      const mid = (m1 + m2) / 2;
      const long = (m: number) => 350 + (m - mid) * 9000;
      ([["было", m1, blue, 465], ["стало", m2, Q > 0 ? green : red, 520]] as [string, number, string, number][]).forEach(([name, m, color, y]) => { g.text(name, 74, y, white, 19); g.box(120 + long(m) / 2, y, long(m), 32, color, 0, "", 6); g.text(`${m.toLocaleString(code, { minimumFractionDigits: 4, maximumFractionDigits: 4 })} а. е. м.`, 270, y, white, 18); });
      const [p, w] = [min(long(m1), long(m2)), abs(long(m1) - long(m2))];
      g.span(120 + p, 556, 120 + p + w, 556, show(abs(Q), "МэВ"), gold, 24);
      g.meter(870, 200, 82, clamp((Q + 2) / 22), show(Q, "МэВ"), Q > 0 ? green : red);
      g.text(Q > 0 ? "выделилось" : "потрачено", 870, 306, Q > 0 ? green : red, 20);
      return [["Выход энергии", show(Q, "МэВ")], ["Нужно на сближение", `около ${show(need, "МэВ")}`], ["Реакция", works ? "пошла" : "не пошла"]];
    },
  },
  2: {
    law: "{}^{235}U + n \\to {}^{141}Ba + {}^{92}Kr + 3n + 200\\ \\text{МэВ}",
    what: "Нейтрон без заряда спокойно входит в ядро. Ядро начинает дрожать, как капля воды, вытягивается в гантель и рвётся. Осколки разлетаются со страшной силой, и с ними два-три новых нейтрона. Уран-235 рвут даже ленивые нейтроны, а уран-238 только быстрые.",
    use: "Один грамм урана-235 даёт столько же тепла, сколько три тонны угля.",
    tries: [
      ["Уран-235, медленный", [0, 0], "Медленный нейтрон легко попадается, и ядро делится."],
      ["Уран-238, медленный", [1, 0], "Ядро проглотило нейтрон и осталось целым. Потом оно станет плутонием."],
      ["Уран-238, быстрый", [1, 1], "Энергии быстрого нейтрона хватило, чтобы разорвать и это ядро."],
    ],
    knobs: [["Ядро", ["Уран-235", "Уран-238"], 0], ["Нейтрон", ["Медленный", "Быстрый"], 0]],
    draw(g, [heavy, fast], t) {
      const A = heavy ? 239 : 236;
      const splits = !heavy || fast;
      const [X, Y, r] = [460, 270, 13];
      const all = pack(A);
      const q = mod(t, 6);
      const come = fast ? 0.7 : 1.5;
      const s = q - come;
      const shake = s < 0 ? 0 : sin(s * 11) * 0.12 * exp(-s * 0.5);
      // Drawn out to a dumb-bell, then two pieces fly away.
      const pull = splits ? smooth(clamp((s - 0.9) / 0.9)) : 0;
      const away = splits ? max(0, s - 1.8) : 0;
      const big = 0.18;
      const turn = 0.4 + t * 0.05;
      const shown = all.map(([x, y, z], i) => {
        const [a, b] = [x * cos(turn) + z * sin(turn), z * cos(turn) - x * sin(turn)];
        const right = a > big * 6;
        const cut = big * 6;
        const neck = 1 - 0.75 * pull * exp(-(((a - cut) / 2.2) ** 2));
        const far = pull * 3.1 + away * (right ? 26 : 17);
        // At first the middle is drawn out into a neck, then it is torn.
        const drawn = pull * 3.1 * Math.tanh((a - cut) / 1.6) + away * (right ? 26 : -17);
        const px = a * (1 + shake + pull * 0.12) + drawn;
        // The halves become round again.
        const round = clamp(away * 3);
        const slope = mix(px, (right ? 1 : -1) * far + cut + (a - cut - (right ? 2.4 : -2.2)) * 1.05 + (right ? 2.4 : -2.2), round);
        return { x: X + slope * r, y: Y + y * neck * (1 - shake * 0.6) * r - (right ? 1 : -1) * away * 70, z: b, p: isProton(i, 92, A), i };
      }).sort((a, b) => a.z - b.z);
      if (s > 0 && splits) g.shine(X, Y, 220 + away * 500, gold, clamp(s < 1.8 ? s * 0.25 : 1 - away * 1.1));
      if (!splits && s > 0) g.shine(X, Y, 190, violet, clamp(1 - s * 0.5));
      for (const p of shown) if (p.x > -30 && p.x < 1030 && !(s < 0 && p.i === 7)) g.ball(p.x, p.y, r, p.p ? proton : neutron);
      if (s < 0) { const x = X - 95 + s * (fast ? 620 : 250); g.line([[x - (fast ? 90 : 30), Y], [x, Y]], fade(neutron, 0.5), 5); g.ball(x, Y, r, neutron); }
      if (away) list(3, (i) => { const a = [-1.9, 1.35, 0.35][i]; const d = away * 560; const [x, y] = [X + 20 + cos(a) * d, Y + sin(a) * d]; g.line([[x - cos(a) * 60, y - sin(a) * 60], [x, y]], fade(neutron, 0.5), 5); g.ball(x, y, r, neutron); });
      if (away > 0.15 && away < 1.6) { g.text("криптон", clamp(X + 110 + away * 340, 0, 900), Y - 130 - away * 70, white, 20); g.text("барий", clamp(X - 110 - away * 220, 90, 900), Y + 140 + away * 70, white, 20); }
      const words = s < 0 ? "летит нейтрон" : splits ? (s < 0.9 ? "ядро дрожит" : s < 1.8 ? "вытянулось" : "разорвалось") : "нейтрон застрял";
      g.text(words, 500, 500, splits ? gold : violet, 26);
      g.text(`${fast ? "быстрый: 2 МэВ" : "медленный: 0,025 эВ"}`, 500, 545, "#a9bfb4", 18);
      return [["Деление", splits ? "да" : "нет, нейтрон проглочен"], ["Энергия", splits ? "около 200 МэВ" : "ядро лишь нагрелось"], ["Новых нейтронов", splits ? "2–3" : "0"]];
    },
  },
  3: {
    law: "k = \\frac{N_{новых}}{N_{старых}}",
    what: "Каждое деление выпускает 2–3 нейтрона, и они могут разделить следующие ядра. Если в среднем один нейтрон рождает один, реакция идёт ровно. Если больше, растёт лавиной. Если меньше, гаснет. Всё решают размер куска и чистота урана.",
    use: "При k = 1 работает электростанция. Кусок меньше критического безопасен: нейтроны просто улетают наружу.",
    tries: [
      ["Маленький кусок", [80, 90], "Нейтроны вылетают через край, реакция гаснет."],
      ["Природный уран", [260, 5], "Урана-235 мало, нейтроны глотает уран-238. Лавины нет."],
      ["Лавина", [260, 90], "Большой чистый кусок: каждое поколение больше прежнего."],
    ],
    knobs: [["Размер куска", "", 60, 270, 10, 230], ["Урана-235", "%", 0, 100, 5, 75]],
    again: true,
    make: ([R, part]) => {
      const all: { x: number; y: number; hot: boolean; dead: number }[] = [];
      list(500, (i) => { const r = 12.4 * sqrt(i + 0.5); if (r < R - 8) all.push({ x: 330 + cos(i * 2.39996) * r, y: 300 + sin(i * 2.39996) * r, hot: chance(i + 5) * 100 < part, dead: 0 }); });
      return { all, n: [] as { x: number; y: number; vx: number; vy: number; g: number }[], split: 0, wait: 1, path: [[0, 0]] as Point[], born: [0, 0], boom: [] as { x: number; y: number; t: number }[] };
    },
    draw(g, [R], t, s) {
      const [X, Y] = [330, 300];
      g.disc(X, Y, R, "#8fa86a22");
      g.ring(X, Y, R, "#c8e08a70", 4);
      s.wait += g.dt;
      if (!s.n.length && s.wait > 1) { s.wait = 0; const a = Math.random() * tau; s.n.push({ x: X - cos(a) * 285, y: Y - sin(a) * 285, vx: cos(a), vy: sin(a), g: 0 }); }
      const fresh: typeof s.n = [];
      s.n = s.n.filter((n: { x: number; y: number; vx: number; vy: number }) => {
        n.x += n.vx * 330 * g.dt;
        n.y += n.vy * 330 * g.dt;
        if (hypot(n.x - X, n.y - Y) > 296) return false;
        for (const a of s.all) {
          if (a.dead || abs(a.x - n.x) > 7 || abs(a.y - n.y) > 7) continue;
          if (a.hot && Math.random() < 0.1) {
            a.dead = 1;
            s.split++;
            s.born[0]++;
            s.boom.push({ x: a.x, y: a.y, t: 0 });
            list(Math.random() < 0.5 ? 2 : 3, () => { const w = Math.random() * tau; if (s.n.length + fresh.length < 260) fresh.push({ x: a.x + cos(w) * 9, y: a.y + sin(w) * 9, vx: cos(w), vy: sin(w), g: 0 }); });
            return false;
          }
          if (!a.hot && Math.random() < 0.06) { a.dead = 2; return false; }
          if (Math.random() < 0.04) { const w = Math.random() * tau; n.vx = cos(w); n.vy = sin(w); }
        }
        return true;
      });
      s.n.push(...fresh);
      for (const a of s.all) { if (a.dead === 1) { g.disc(a.x - 4, a.y, 4, "#6b5a4a"); g.disc(a.x + 4, a.y + 1, 3.5, "#6b5a4a"); } else g.disc(a.x, a.y, 7, a.dead ? violet : a.hot ? green : "#5b6d62"); }
      for (const b of s.boom) { b.t += g.dt; g.shine(b.x, b.y, 24 + b.t * 90, gold, clamp(1 - b.t * 2.4)); }
      s.boom = s.boom.filter((b: { t: number }) => b.t < 0.42).slice(-70);
      for (const n of s.n) { g.line([[n.x - n.vx * 16, n.y - n.vy * 16], [n.x, n.y]], "#dff1ff80", 2); g.disc(n.x, n.y, 3.6, white); }
      const last = s.path.at(-1)!;
      if (t - last[0] > 0.08 && s.path.length < 300) s.path.push([t, s.n.length]);
      const top = max(10, ...s.path.map((p: Point) => p[1]));
      g.graph({ at: [690, 70, 265, 210], x: [0, max(6, last[0]), "t, с"], y: [0, top * 1.1, "нейтронов"], lines: [[s.path, gold]] });
      ([[green, "уран-235"], ["#5b6d62", "уран-238"], [violet, "проглотил нейтрон"], ["#6b5a4a", "осколки"]] as const).forEach(([c, name], i) => { g.disc(700, 350 + i * 38, 9, c); g.text(name, 722, 350 + i * 38, white, 18, "left"); });
      const hot = s.all.filter((a: { hot: boolean }) => a.hot).length;
      const part = s.split / max(1, hot);
      return [["Делений", String(s.split)], ["Нейтронов летает", String(s.n.length)], ["Сгорело урана-235", `${show(Math.round(part * 100))} %`]];
    },
  },
  4: {
    law: "k = 1: \\text{ мощность постоянна}",
    what: "В воде стоят трубки с ураном, между ними стержни, которые глотают нейтроны. Вытащи стержни – реакция пойдёт быстрее, опусти – остановится. Вода уносит тепло к турбине, а ещё замедляет нейтроны. Удержи мощность и не перегрей.",
    use: "Один реактор даёт свет миллиону квартир. Стержни висят на магнитах: пропал ток – они сами упадут и заглушат реакцию.",
    tries: [
      ["Заглушить", [100, 70], "Стержни внизу, нейтроны съедены, мощность падает почти до нуля."],
      ["Рабочий режим", [55, 70], "Мощность держится сама: нагретая вода хуже замедляет, и реакция не разгоняется."],
      ["Насос встал", [45, 10], "Тепло некуда девать, вода закипает. Опусти стержни, пока не сработала защита!"],
    ],
    knobs: [["Стержни опущены", "%", 0, 100, 1, 50], ["Насос", "%", 5, 100, 5, 70]],
    make: () => ({ P: 0.4, T: 290, rod: 0.5, stop: false, a: 0, path: [] as Point[] }),
    draw(g, [rods, pump], t, s) {
      const goal = s.stop ? 1 : rods / 100;
      s.rod += clamp(goal - s.rod, -g.dt * 0.6, g.dt * (s.stop ? 2 : 0.6));
      const dt = g.dt;
      const drive = 0.58 - s.rod * 0.92 - (s.T - 290) * 0.0021;
      s.P = clamp(s.P + s.P * drive * 1.6 * dt + 0.002 * dt, 0.004, 1.6);
      s.T += (s.P * 300 - (s.T - 270) * (0.35 + pump / 34)) * 0.55 * dt;
      if (s.T > 420) s.stop = true;
      if (s.stop && s.T < 300) s.stop = false;
      const P = s.P;
      // The vessel with water, the fuel and the rods.
      const [x1, x2, y1, y2] = [70, 400, 110, 500];
      g.box(235, 305, x2 - x1 + 44, y2 - y1 + 44, "#56626c", 0, "", 70);
      g.box(235, 305, x2 - x1, y2 - y1, blend("#0c3550", "#4a2230", clamp((s.T - 300) / 130)), 0, "", 50);
      g.shine(235, 330, 260, "#3fb4ff", clamp(P * 0.8));
      list(8, (i) => { const x = 105 + i * 37; g.box(x, 340, 13, 230, blend("#3b4a3a", "#9dff9a", clamp(P)), 0, "", 4); if (P > 0.05) g.shine(x, 340, 30 + P * 50, "#59d0ff", clamp(P * 0.6)); });
      list(7, (i) => { const x = 123.5 + i * 37; const low = 200 + s.rod * 250; g.box(x, (low - 60) / 2 + 30, 11, low, "#20262b", 0, "", 3); g.line([[x, 0], [x, low]], "#77838d", 1.5); });
      list(floor(P * 60), (i) => { const q = mod(t * 1.3 + chance(i), 1); const a = chance(i + 60) * tau; const [x, y] = [120 + chance(i + 9) * 230 + cos(a) * q * 60, 240 + chance(i + 30) * 200 + sin(a) * q * 60]; g.disc(x, y, 3, fade(white, 1 - q)); });
      if (s.T > 350) list(26, (i) => { const q = mod(t * 0.7 + chance(i), 1); g.ring(90 + chance(i + 7) * 290, 470 - q * 330, 4 + chance(i) * 6, fade(white, clamp((s.T - 350) / 50) * 0.8), 2); });
      // Hot water goes to the exchanger, steam turns the turbine.
      const hot = blend("#3f8fd8", "#ff5a3a", clamp((s.T - 270) / 110));
      const flow = pump * 2.2;
      s.a += dt * flow;
      g.line([[420, 190], [520, 190], [520, 400], [420, 400]], "#56626c", 26);
      g.line([[420, 190], [520, 190], [520, 295]], hot, 16);
      g.line([[520, 295], [520, 400], [420, 400]], "#3f8fd8", 16);
      g.beads([[420, 190], [520, 190], [520, 400], [420, 400]], s.a, 30, 4, white);
      g.box(590, 300, 90, 210, "#2b3a45", 0, "", 20);
      g.liquid(545, 320, 90, 85, water, t, 2);
      list(floor(3 + P * 16), (i) => { const q = mod(t * 0.6 + chance(i), 1); g.shine(560 + chance(i + 4) * 60, 310 - q * 90, 18, white, 0.4 * (1 - q) * clamp(P * 2)); });
      g.line([[590, 195], [590, 130], [700, 130]], "#c9d6df", 14);
      const { c } = g;
      g.area([[700, 105], [830, 60], [830, 210], [700, 165]], "#4b5964", "#c9d6df", 3);
      c.save();
      list(6, (i) => { const x = 718 + i * 19; const h = 28 + i * 7; const w = cos(t * P * 26 + i) * 7; g.line([[x - w, 135 - h], [x + w, 135 + h]], "#e6eef4", 5); });
      c.restore();
      g.box(885, 135, 80, 76, "#c98a4a", 0, "ток", 10);
      if (P > 0.1) g.shine(885, 135, 90, gold, P * 0.7);
      g.meter(730, 330, 62, clamp(P / 1.4), `${Math.round(P * 1000)} МВт`, P > 1.15 ? red : green);
      g.meter(885, 330, 62, clamp((s.T - 250) / 200), `${Math.round(s.T)} °C`, s.T > 380 ? red : orange);
      const last = s.path.at(-1);
      if (!last || t - last[0] > 0.1) s.path.push([t, P * 1000]);
      if (s.path.length > 200) s.path.shift();
      if (s.path.length > 1) g.graph({ at: [520, 455, 430, 95], x: [s.path[0][0], max(s.path[0][0] + 20, t), ""], y: [0, 1600, "мощность, МВт"], lines: [[s.path, green]] });
      if (s.stop) g.text("защита сработала", 235, 565, red, 24);
      return [["Тепловая мощность", show(Math.round(P * 1000), "МВт")], ["Вода", show(Math.round(s.T), "°C")], ["Реакция", drive > 0.03 ? "разгоняется" : drive < -0.03 ? "затухает" : "идёт ровно, k = 1"]];
    },
  },
  5: {
    law: "{}^2H + {}^3H \\to {}^4He + n + 17{,}6\\ \\text{МэВ}",
    what: "Ядра водорода отталкиваются, и слиться могут только на огромной скорости, то есть при температуре в сто миллионов градусов. Такую плазму не удержит никакая стенка, её держит магнитное поле. Нагрей её, сожми и дождись вспышек.",
    use: "Так светит Солнце: каждую секунду оно теряет 4 миллиона тонн массы. На Земле это пробуют повторить в токамаках.",
    tries: [
      ["Слишком холодно", [10, 60, 1], "Десять миллионов градусов: ядра только отскакивают."],
      ["Зажглось", [150, 80, 1], "150 миллионов градусов, как в токамаке ИТЭР. Пошли вспышки синтеза."],
      ["Без поля", [150, 80, 0], "Плазма коснулась стенок и мгновенно остыла. Стенке, кстати, тоже плохо."],
    ],
    knobs: [["Температура", "млн °C", 5, 300, 5, 100], ["Плотность", "%", 10, 100, 5, 60], ["Магнитное поле", ["Нет", "Есть"], 1]],
    make: () => ({ p: [] as { x: number; y: number; vx: number; vy: number; h: number }[], out: [] as { x: number; y: number; vx: number; vy: number; t: number; he: boolean }[], n: 0, cool: 1, flash: [] as { x: number; y: number; t: number }[] }),
    draw(g, [T, dense, field], t, s) {
      const [X, Y, A, B] = [370, 290, 320, 220];
      const want = floor(dense * 0.9);
      while (s.p.length < want) { const a = Math.random() * tau; const r = sqrt(Math.random()); const w = Math.random() * tau; s.p.push({ x: X + cos(a) * r * A * 0.7, y: Y + sin(a) * r * B * 0.7, vx: cos(w), vy: sin(w), h: s.p.length % 2 }); }
      s.p.length = want;
      s.cool = field ? min(1, s.cool + g.dt * 0.6) : max(0.03, s.cool - g.dt * 0.55 * s.cool - g.dt * 0.02);
      const now = T * s.cool;
      const v = 40 + sqrt(now) * 26;
      const color = blend("#5a3bd0", "#ffd0ff", clamp(now / 220));
      const { c } = g;
      const oval = (k: number) => { c.beginPath(); c.ellipse(X, Y, A * k, B * k, 0, 0, tau); };
      oval(1.1);
      c.fillStyle = "#26323b";
      c.fill();
      c.lineWidth = 12;
      c.strokeStyle = field ? "#7b8894" : blend("#7b8894", "#ff5a2a", 1 - s.cool);
      c.stroke();
      const glow = c.createRadialGradient(X, Y, 10, X, Y, A);
      glow.addColorStop(0, fade(color, 0.25 + 0.5 * clamp(now / 150) * (dense / 100)));
      glow.addColorStop(1, fade(color, 0.04));
      oval(field ? 0.86 : 1.06);
      c.fillStyle = glow;
      c.fill();
      if (field) list(9, (i) => { const k = 0.9 + 0.025 * sin(t * 2 + i); c.beginPath(); c.ellipse(X, Y, A * k, B * k, 0, (i / 9) * tau + t * 0.5, (i / 9) * tau + 0.42 + t * 0.5); c.strokeStyle = fade(green, 0.75); c.lineWidth = 4; c.stroke(); });
      const edge = field ? 0.8 : 1.03;
      for (const p of s.p) {
        p.x += p.vx * v * g.dt;
        p.y += p.vy * v * g.dt;
        const [nx, ny] = [(p.x - X) / A, (p.y - Y) / B];
        const r = hypot(nx, ny);
        if (r > edge) { const [ux, uy] = [nx / A, ny / B]; const l = hypot(ux, uy); const d = (p.vx * ux + p.vy * uy) / l; if (d > 0) { p.vx -= (2 * d * ux) / l; p.vy -= (2 * d * uy) / l; } p.x = X + (nx / r) * edge * A; p.y = Y + (ny / r) * edge * B; }
      }
      const fuse = clamp((now - 25) / 150) ** 1.4;
      for (let i = 0; i < s.p.length; i++) for (let j = 0; j < i; j++) {
        const [a, b] = [s.p[i], s.p[j]];
        const [dx, dy] = [a.x - b.x, a.y - b.y];
        const d2 = dx * dx + dy * dy;
        if (d2 > 330 || (a.vx - b.vx) * dx + (a.vy - b.vy) * dy > 0) continue;
        if (a.h !== b.h && Math.random() < fuse * 0.16) {
          s.n++;
          s.flash.push({ x: a.x, y: a.y, t: 0 });
          const w = Math.random() * tau;
          s.out.push({ x: a.x, y: a.y, vx: cos(w) * 520, vy: sin(w) * 520, t: 0, he: false }, { x: a.x, y: a.y, vx: -cos(w) * 130, vy: -sin(w) * 130, t: 0, he: true });
          for (const p of [a, b]) { const q = Math.random() * tau; p.x = X + cos(q) * A * 0.6; p.y = Y + sin(q) * B * 0.6; }
        } else { const d = sqrt(d2) || 1; const k = (a.vx - b.vx) * (dx / d) + (a.vy - b.vy) * (dy / d); a.vx -= (k * dx) / d; a.vy -= (k * dy) / d; b.vx += (k * dx) / d; b.vy += (k * dy) / d; for (const p of [a, b]) { const l = hypot(p.vx, p.vy) || 1; const n = mix(l, 1, 0.5) / l; p.vx *= n; p.vy *= n; } }
      }
      for (const p of s.p) { g.line([[p.x - p.vx * v * 0.05, p.y - p.vy * v * 0.05], [p.x, p.y]], fade(color, 0.45), 3); g.ball(p.x, p.y, 7, proton); g.ball(p.x + 7, p.y + 3, 7, neutron); if (p.h) g.ball(p.x + 1, p.y + 9, 7, neutron); }
      for (const f of s.flash) { f.t += g.dt; g.shine(f.x, f.y, 40 + f.t * 220, gold, clamp(1 - f.t * 2)); }
      for (const p of s.out) { p.t += g.dt; p.x += p.vx * g.dt; p.y += p.vy * g.dt; if (p.he) nucleus(g, p.x, p.y, 2, 2, 7, t); else { g.line([[p.x - p.vx * 0.06, p.y - p.vy * 0.06], [p.x, p.y]], fade(neutron, 0.6), 4); g.ball(p.x, p.y, 7, neutron); } }
      s.out = s.out.filter((p: { x: number; y: number; t: number; he: boolean }) => (p.he ? p.t < 1.2 : p.x > -20 && p.x < 760 && p.y > -20 && p.y < 620));
      s.flash = s.flash.filter((f: { t: number }) => f.t < 0.5);
      const chanceOf = (T: number) => clamp((T - 25) / 150) ** 1.4 * (dense / 100) ** 2;
      g.meter(870, 130, 80, clamp(now / 300), `${Math.round(now)} млн`, now > 40 ? gold : blue);
      g.graph({ at: [770, 280, 190, 150], x: [0, 300, "млн °C"], y: [0, 1.05, "вспышек"], lines: [[chanceOf, gold]], dots: [[now, chanceOf(now), gold]] });
      g.text(String(s.n), 870, 510, gold, 44);
      g.text("слияний", 870, 548, white, 18);
      return [["Плазма", show(Math.round(now), "млн °C")], ["Получено энергии", show(s.n * 17.6, "МэВ")], ["Удержание", field ? "магнитное поле" : "нет, плазма гаснет о стенку"]];
    },
  },
} as Scenes;
