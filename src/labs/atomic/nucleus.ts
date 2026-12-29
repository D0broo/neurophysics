import { abs, blend, blue, chance, clamp, cos, exp, fade, floor, gold, green, hypot, light, list, max, min, mod, orange, red, show, sin, sqrt, steel, tau, violet, white, type Point, type Scenes } from "../kit";
import { electron, neutron, nuclearSize, nucleus, proton } from "../atomic";

const elements = ["нейтрон", "водород", "гелий", "литий", "бериллий", "бор", "углерод", "азот", "кислород", "фтор", "неон", "натрий", "магний", "алюминий", "кремний", "фосфор", "сера", "хлор", "аргон", "калий", "кальций"];
const signs = ["n", "H", "He", "Li", "Be", "B", "C", "N", "O", "F", "Ne", "Na", "Mg", "Al", "Si", "P", "S", "Cl", "Ar", "K", "Ca"];
// How many neutrons the lasting nuclei have.
const stable = [[], [0, 1], [1, 2], [3, 4], [5], [5, 6], [6, 7], [7, 8], [8, 9, 10], [10], [10, 11, 12], [12], [12, 13, 14], [14], [14, 15, 16], [16], [16, 17, 18, 20], [18, 20], [18, 20, 22], [20, 22], [20, 22, 23, 24, 26, 28]];
// Name, numbers of nucleons, how many of a hundred.
const kinds: [string, number, [number, number][]][] = [
  ["Водород", 1, [[1, 99.985], [2, 0.015], [3, 0]]],
  ["Неон", 10, [[20, 90.5], [21, 0.3], [22, 9.2]]],
  ["Хлор", 17, [[35, 75.8], [37, 24.2]]],
  ["Уран", 92, [[235, 0.7], [238, 99.3]]],
];
const bound: [string, number, number, number][] = [["дейтерий", 1, 2, 1.11], ["тритий", 1, 3, 2.83], ["гелий-4", 2, 4, 7.07], ["литий-6", 3, 6, 5.33], ["литий-7", 3, 7, 5.61], ["бериллий-9", 4, 9, 6.46], ["бор-11", 5, 11, 6.93], ["углерод-12", 6, 12, 7.68], ["азот-14", 7, 14, 7.48], ["кислород-16", 8, 16, 7.98], ["неон-20", 10, 20, 8.03], ["кремний-28", 14, 28, 8.45], ["кальций-40", 20, 40, 8.55], ["железо-56", 26, 56, 8.79], ["криптон-84", 36, 84, 8.72], ["олово-120", 50, 120, 8.5], ["барий-138", 56, 138, 8.39], ["вольфрам-184", 74, 184, 8.01], ["золото-197", 79, 197, 7.92], ["свинец-208", 82, 208, 7.87], ["уран-235", 92, 235, 7.59], ["уран-238", 92, 238, 7.57]];

export default {
  1: {
    law: "A = Z + N",
    what: "Ядро слеплено из протонов и нейтронов. Число протонов решает, что это за вещество: добавь один, и гелий станет литием. Нейтроны вещество не меняют, но держат ядро вместе. Собери ядро, которое не распадётся.",
    use: "Почти вся масса твоего тела сидит в ядрах. Если атом увеличить до стадиона, ядро будет как горошина в центре.",
    tries: [
      ["Углерод", [6, 6], "Шесть и шесть: самый обычный углерод, основа жизни."],
      ["Лишние нейтроны", [6, 8], "Углерод-14. Нейтронов много, ядро неустойчиво. По нему узнают возраст находок."],
      ["Мало нейтронов", [8, 5], "Протоны отталкиваются, а клея не хватает. Такой кислород распадётся за доли секунды."],
    ],
    knobs: [["Протонов", "", 0, 20, 1, 2], ["Нейтронов", "", 0, 28, 1, 2]],
    draw(g, [Z, N], t) {
      const [X, Y] = [300, 290];
      const good = stable[Z].includes(N);
      const shells = [2, 8, 8, 2];
      let left = Z;
      shells.forEach((n, i) => {
        const here = min(n, left);
        left -= here;
        if (!here) return;
        const r = 130 + i * 44;
        g.ring(X, Y, r, "#ffffff30", 2);
        list(here, (j) => { const a = (j / here) * tau + t * (0.9 - i * 0.18) + i; electron(g, X + cos(a) * r, Y + sin(a) * r, 8); });
      });
      const shake = good || !(Z + N) ? 0 : 3;
      const A = Z + N;
      const ball = min(16, 74 / nuclearSize(max(1, A), 1) + 3);
      g.shine(X, Y, 120, good ? gold : red, 0.5);
      nucleus(g, X + sin(t * 47) * shake, Y + cos(t * 39) * shake, Z, N, ball, t);
      // The card of the element.
      g.box(760, 120, 380, 170, "#101a22", 0, "", 16);
      g.text(String(A), 640, 78, white, 24);
      g.text(String(Z), 640, 158, white, 24);
      g.text(signs[Z], 704, 118, good ? green : orange, 62);
      g.text(A ? elements[Z] : "пусто", 850, 100, white, 24);
      g.text(good ? "живёт вечно" : A ? "распадётся" : "", 850, 140, good ? green : red, 20);
      // The map of nuclei.
      const at = (N: number, Z: number): Point => [612 + N * 13, 562 - Z * 15.5];
      stable.forEach((all, z) => all.forEach((n) => g.box(...at(n, z), 12, 14, green, 0, "", 2)));
      g.line([at(0, 0), at(20, 20)], "#ffffff40", 2, [6, 6]);
      g.ring(...at(N, Z), 11, good ? white : red, 4);
      g.text("Z", 594, 250, "#a9bfb4", 17);
      g.text("N", 985, 566, "#a9bfb4", 17);
      const all = stable[Z];
      const why = good ? "устойчиво" : !A ? "нет ядра" : !Z ? "нейтроны сами не держатся" : N > max(...all) ? "лишний нейтрон станет протоном" : N < min(...all) ? "не хватает нейтронов" : "между устойчивыми, распадётся";
      return [["Ядро", A ? `${elements[Z]}-${A}` : "пусто"], ["Заряд ядра", `+${Z}`], ["Состояние", why]];
    },
  },
  2: {
    law: "r = \\frac{1}{B}\\sqrt{\\frac{2mU}{q}}",
    what: "У одного вещества бывают ядра разной массы: протонов поровну, а нейтронов нет. Химия их не различает, а магнит различает. Лёгкие ионы заворачивают круче, тяжёлые шире, и на пластинке появляются отдельные полоски.",
    use: "Так нашли изотопы и до сих пор ищут допинг, яд и возраст древних костей. Так же когда-то отделяли уран-235.",
    tries: [
      ["Неон", [1, 0.1, 2], "Две полоски: неон-20 и неон-22. С них и началось открытие изотопов."],
      ["Хлор", [2, 0.14, 2], "Три четверти хлора весит 35, четверть 37. Поэтому в таблице стоит 35,5."],
      ["Уран", [3, 0.3, 2], "Массы 235 и 238 почти одинаковы, полоски едва разошлись. Вот почему уран так трудно обогащать."],
    ],
    knobs: [["Вещество", kinds.map((k) => k[0]), 1], ["Магнитное поле", "Тл", 0.05, 0.4, 0.01, 0.1], ["Напряжение", "кВ", 0.5, 5, 0.1, 2]],
    again: true,
    make: () => ({ ions: [] as { k: number; a: number; r: number; y: number }[], n: [0, 0, 0], late: 0 }),
    draw(g, [k, B, U], t, s) {
      const [name, Z, all] = kinds[k];
      const colors = [blue, green, orange];
      const [x0, base] = [80, 470];
      const R = (A: number) => ((1.44e-4 * sqrt(A * U * 1000)) / B) * 1000;
      list(66, (i) => { const [x, y] = [70 + (i % 11) * 88, 50 + floor(i / 11) * 76]; g.line([[x - 6, y - 6], [x + 6, y + 6]], fade(violet, 0.2 + B), 2.5); g.line([[x - 6, y + 6], [x + 6, y - 6]], fade(violet, 0.2 + B), 2.5); });
      g.box(560, base + 8, 880, 14, "#c9b98a", 0, "", 2);
      s.late += g.dt * 26;
      while (s.late > 1) {
        s.late--;
        let q = Math.random() * 100;
        // The rarest are shown a little more often than in life, or nobody would wait for them.
        let i = all.findIndex(([, p]) => (q -= max(p, 1)) < 0);
        if (i < 0) i = 0;
        s.ions.push({ k: i, a: 0, r: R(all[i][0]) * (1 + (Math.random() - 0.5) * 0.004), y: 590 });
      }
      for (const p of s.ions) if (p.y > base) p.y -= 260 * g.dt; else p.a += (520 / p.r) * g.dt;
      s.ions = s.ions.filter((p: { a: number; k: number }) => { if (p.a >= Math.PI) { s.n[p.k]++; return false; } return true; });
      const total = max(1, s.n[0] + s.n[1] + s.n[2]);
      all.forEach(([A], i) => {
        const r = R(A);
        const end = x0 + 2 * r;
        g.line(list(41, (j): Point => { const a = (j / 40) * Math.PI; return [x0 + r - cos(a) * r, base - sin(a) * r]; }), fade(colors[i], 0.35), 3);
        if (end > 995) return;
        const h = sqrt(s.n[i] / total) * 60;
        if (s.n[i]) { g.shine(end, base + 6, 26, colors[i]); g.box(end, base + 16 + h / 2, k === 3 ? 3 : 8, h, colors[i], 0, "", 1); }
        const side = all.length > 2 && i === 1 ? 0 : 1;
        const near = k > 0;
        g.text(String(A), end + (near ? (i ? 26 : -26) : 0), base - 18 - (side ? 0 : 22), colors[i], 20);
      });
      for (const p of s.ions) g.ball(p.y > base ? x0 : x0 + p.r - cos(p.a) * p.r, p.y > base ? p.y : base - sin(p.a) * p.r, 6, colors[p.k]);
      for (const q of [-1, 1]) { g.box(x0 + q * 22, 520, 14, 50, steel, 0, "", 3); g.box(x0 + q * 22, 575, 14, 34, steel, 0, "", 3); }
      void t;
      const real = all.filter(([, p]) => p > 0);
      return [["Изотопы", all.map(([A]) => `${signs[Z] ?? "U"}-${A}`).join(", ")], ["Различаются", "только числом нейтронов"], [`${name} в природе`, real.map(([A, p]) => `${A}: ${show(p)} %`).join("; ")]];
    },
  },
  3: {
    law: "F_{яд} \\gg F_{эл}, \\qquad r < 2\\ \\text{фм}",
    what: "Два протона отталкиваются электрически. Но стоит сблизить их до пары фемтометров, и включается ядерная сила, в десятки раз сильнее. Она одинакова для протонов и нейтронов, но дальше трёх фемтометров её просто нет. Подвигай нуклоны.",
    use: "Из-за малого радиуса этой силы большие ядра непрочны: каждый нуклон держат только соседи, а отталкиваются все протоны сразу.",
    tries: [
      ["Далеко", [3.6, 0], "Ядерной силы уже нет, протоны только отталкиваются."],
      ["Захват", [1.5, 0], "Притяжение в десятки раз сильнее отталкивания."],
      ["Слишком близко", [0.7, 1], "Ещё ближе нуклоны не пускают: ядро нельзя сжать. Нейтрону и протону заряд не мешает."],
    ],
    knobs: [["Расстояние", "фм", 0.6, 4, 0.05, 2.2], ["Пара", ["Протон и протон", "Протон и нейтрон", "Два нейтрона"], 0]],
    draw(g, [r, pair], t) {
      const [X, Y, k] = [500, 190, 145];
      // Forces in newtons, a pull is below zero.
      const nuclear = (r: number) => 160.2 * (((1800 * 2 * r) / 0.16) * exp(-((r / 0.4) ** 2)) - ((60 * 2 * r) / 2.56) * exp(-((r / 1.6) ** 2)));
      const electric = (r: number) => (pair ? 0 : (1.44 * 160.2) / r ** 2);
      const [Fn, Fe] = [nuclear(r), electric(r)];
      const d = (r * k) / 2;
      const colors = pair === 0 ? [proton, proton] : pair === 1 ? [proton, neutron] : [neutron, neutron];
      const pull = clamp(-Fn / 5500);
      [-1, 1].forEach((q, i) => {
        const x = X + q * d;
        g.shine(x, Y, 150, colors[i], 0.35);
        const { c } = g;
        const body = c.createRadialGradient(x - 30, Y - 34, 8, x, Y, 92);
        body.addColorStop(0, fade(blend(colors[i], white, 0.6), 0.85));
        body.addColorStop(1, fade(colors[i], 0.45));
        g.disc(x, Y, 92, "#0000");
        c.fillStyle = body;
        c.fill();
        list(3, (j) => { const a = t * 1.7 + (j * tau) / 3 + i; g.ball(x + cos(a) * 42, Y + sin(a * 1.3) * 38, 15, [red, green, blue][j]); });
        g.text(colors[i] === proton ? "+" : "0", x, Y + 116, white, 24);
      });
      // Little carriers fly between the two while they are near.
      list(6, (i) => { const q = mod(t * 1.6 + i / 6, 1); const x = X + (i % 2 ? 1 : -1) * (q * 2 - 1) * d; g.shine(x, Y + sin(q * Math.PI * 2 + i) * 24, 22, gold, pull); g.disc(x, Y + sin(q * Math.PI * 2 + i) * 24, 6, fade(gold, pull)); });
      const long = (F: number) => Math.sign(F) * min(170, 26 * Math.log10(1 + abs(F)) * 1.4);
      [-1, 1].forEach((q) => { if (abs(Fn) > 3) g.arrow(X + q * (d + 20), Y - 118, q * long(Fn), 0, Fn > 0 ? red : green, "", 8); if (Fe) g.arrow(X + q * (d + 20), Y - 150, q * long(Fe), 0, blue, "", 5); });
      g.span(X - d, 330, X + d, 330, show(r, "фм"), white, 24);
      g.grab(X + d, Y, (x) => ({ 0: ((x - X) * 2) / k }), 30);
      g.graph({ at: [90, 420, 830, 130], x: [0.6, 4, "r, фм"], y: [-6000, 6000, "сила, Н"], lines: [[nuclear, green], ...(pair ? [] : [[electric, blue] as [(x: number) => number, string]])], dots: [[r, clamp(Fn, -6000, 6000), green]] });
      g.text("ядерная", 690, 402, green, 18);
      if (!pair) g.text("электрическая", 880, 402, blue, 18);
      return [["Ядерная сила", abs(Fn) < 1 ? "почти нет" : `${show(abs(Fn), "Н")}, ${Fn < 0 ? "притягивает" : "отталкивает"}`], ["Электрическая", pair ? "нет: нужны два заряда" : `${show(Fe, "Н")}, отталкивает`], ["Победила", abs(Fn) > Fe ? `ядерная${pair ? "" : `, она больше в ×${show(Math.round(abs(Fn) / Fe))}`}` : "электрическая"]];
    },
  },
  4: {
    law: "E_{св} = \\Delta m\\,c^2",
    what: "Взвесь ядро и те же нуклоны по отдельности. Ядро легче! Недостающая масса ушла энергией, когда они слиплись. Чем больше потеряно на один нуклон, тем крепче ядро. Крепче всех железо, на вершине кривой.",
    use: "С обоих краёв можно скатиться к железу и получить энергию: лёгкие ядра сливают, тяжёлые делят.",
    tries: [
      ["Гелий", [4], "Очень крепкое маленькое ядро: 7,07 МэВ на нуклон. Соседи по кривой намного слабее."],
      ["Железо", [56], "Самое крепкое: 8,79 МэВ. Из железа энергию не достать ни делением, ни слиянием."],
      ["Уран", [235], "Уже слабее, 7,59. Если его разделить, осколки окажутся крепче и отдадут разницу."],
    ],
    knobs: [["Нуклонов в ядре", "", 2, 238, 1, 56]],
    draw(g, [want], t) {
      const [name, Z, A, each] = bound.reduce((a, b) => (abs(b[2] - want) < abs(a[2] - want) ? b : a));
      const loss = (each * A) / 931.5;
      const part = (each / 938.9) * 100;
      const [X, Y] = [480, 90];
      const tilt = 0.05 + (each / 8.8) * 0.12;
      // Scales: the nucleus and the same nucleons apart.
      g.area([[X - 60, 330], [X + 60, 330], [X + 8, Y], [X - 8, Y]], "#39444e", steel, 2);
      const arm = 270;
      const L: Point = [X - cos(tilt) * arm, Y - sin(tilt) * arm];
      const R: Point = [X + cos(tilt) * arm, Y + sin(tilt) * arm];
      g.line([L, R], steel, 11);
      g.ball(X, Y, 15, gold);
      const pan = ([x, y]: Point, wide: number) => { g.line([[x, y], [x - wide, y + 170]], "#ffffff70", 2); g.line([[x, y], [x + wide, y + 170]], "#ffffff70", 2); g.area([[x - wide - 10, y + 170], [x + wide + 10, y + 170], [x + wide - 20, y + 186], [x - wide + 20, y + 186]], steel, white, 2); };
      pan(L, 90);
      pan(R, 150);
      const r = min(15, 60 / nuclearSize(A, 1));
      g.shine(L[0], L[1] + 170 - nuclearSize(A, r), nuclearSize(A, r) * 2, gold, 0.6);
      nucleus(g, L[0], L[1] + 168 - nuclearSize(A, r), Z, A - Z, r, t);
      const row = Math.ceil(sqrt(A * 2.6));
      const step = min(30, 290 / row);
      list(A, (i) => { const [c, l] = [i % row, floor(i / row)]; g.ball(R[0] + (c - (min(row, A) - 1) / 2) * step, R[1] + 166 - step * 0.42 - l * step * 0.92, step * 0.4, (i * 7919) % A < Z ? proton : neutron); });
      g.text(name, L[0], L[1] + 214, white, 20);
      g.text("по отдельности", R[0], R[1] + 214, white, 20);
      g.graph({ at: [90, 415, 850, 135], x: [0, 240, "нуклонов в ядре"], y: [0, 9.5, "МэВ на нуклон"], lines: [[bound.map(([, , a, e]): Point => [a, e]), green]], dots: [[A, each, gold]] });
      const px = 90 + (A / 240) * 850;
      g.grab(px, 550 - (each / 9.5) * 135, (x) => ({ 0: ((x - 90) / 850) * 240 }), 20);
      void [chance, hypot, light];
      return [["На один нуклон", show(each, "МэВ")], ["Всё ядро", show(each * A, "МэВ")], ["Пропало массы", `${show(loss)} а. е. м., ${show(part)} %`]];
    },
  },
} as Scenes;
