import { abs, blend, blue, chance, clamp, cos, fade, floor, gold, green, list, max, min, mix, mod, orange, red, show, sin, sqrt, steel, tau, violet, white, type Point, type Scenes } from "../kit";
import { electron, nucleus, photon } from "../atomic";
import { person } from "../shapes";

const names: Record<number, string> = { 81: "таллий", 82: "свинец", 83: "висмут", 84: "полоний", 85: "астат", 86: "радон", 87: "франций", 88: "радий", 89: "актиний", 90: "торий", 91: "протактиний", 92: "уран" };
const rows: [string, number, number, string, string[]][] = [
  ["Уран-238", 92, 238, "abbaaaaabbabba", ["4,5 млрд лет", "24 дня", "1,2 минуты", "245 тысяч лет", "75 тысяч лет", "1600 лет", "3,8 дня", "3 минуты", "27 минут", "20 минут", "0,16 мс", "22 года", "5 дней", "138 дней", "вечно"]],
  ["Уран-235", 92, 235, "ababaaaabab", ["704 млн лет", "25 часов", "33 тысячи лет", "22 года", "19 дней", "11 дней", "4 секунды", "1,8 мс", "36 минут", "2 минуты", "4,8 минуты", "вечно"]],
  ["Торий-232", 90, 232, "abbaaaabba", ["14 млрд лет", "5,7 года", "6 часов", "1,9 года", "3,6 дня", "56 секунд", "0,15 с", "10,6 часа", "1 час", "0,3 мкс", "вечно"]],
];

export default {
  1: {
    law: "\\alpha = {}^4_2He, \\qquad \\beta = e^-, \\qquad \\gamma = h\\nu",
    what: "Радий испускает три вида лучей. Магнит их разделяет: тяжёлые альфа почти не гнутся, лёгкие бета сворачивают резко и в другую сторону, гамма летит прямо, у неё нет заряда. Поставь преграду и посмотри, кто пройдёт.",
    use: "Альфа опасна, только если попала внутрь. От бета спасает стекло или алюминий, от гаммы – толстый свинец или бетон.",
    tries: [
      ["Без магнита", [0, 0], "Все три луча летят вместе, их не отличить."],
      ["Лист бумаги", [60, 1], "Альфа-частицы застряли в бумаге. Остальные её не заметили."],
      ["Свинец", [60, 3], "Бета остановлены, гамма ослаблена во много раз, но не до нуля."],
    ],
    knobs: [["Магнитное поле", "%", 0, 100, 5, 60], ["Преграда", ["Нет", "Бумага", "Алюминий", "Свинец"], 0]],
    make: () => ({ p: [] as { k: number; x: number; y: number; vx: number; vy: number; stop?: number }[], n: [0, 0, 0], late: 0 }),
    draw(g, [B, wall], t, s) {
      const [x1, x2, y] = [200, 470, 300];
      const colors = [red, blue, violet];
      g.area([[x1, 40], [x2, 40], [x2, 560], [x1, 560]], fade(green, 0.05 + B / 900), fade(green, 0.5), 2);
      list(28, (i) => { const [x, py] = [x1 + 34 + (i % 4) * 67, 76 + floor(i / 4) * 75]; g.line([[x - 7, py - 7], [x + 7, py + 7]], fade(green, 0.15 + B / 140), 3); g.line([[x - 7, py + 7], [x + 7, py - 7]], fade(green, 0.15 + B / 140), 3); });
      s.late += g.dt * 24;
      while (s.late > 1) { s.late--; s.p.push({ k: floor(Math.random() * 3), x: 105, y: y + (Math.random() - 0.5) * 8, vx: 1, vy: 0 }); }
      const speed = [230, 480, 520];
      const bend = [-0.0009, 0.0034, 0];
      const X = 640;
      const thick = [0, 8, 26, 80][wall];
      const pass = [[1, 1, 1], [0, 0.97, 1], [0, 0, 0.9], [0, 0, 0.12]][wall];
      for (const p of s.p) {
        if (p.stop) { p.stop += g.dt; continue; }
        const old = p.x;
        const n = 4;
        for (let i = 0; i < n; i++) {
          const d = (speed[p.k] * g.dt) / n;
          if (p.x > x1 && p.x < x2) { const a = (bend[p.k] * d * B) / 100; [p.vx, p.vy] = [p.vx * cos(a) - p.vy * sin(a), p.vy * cos(a) + p.vx * sin(a)]; }
          p.x += p.vx * d;
          p.y += p.vy * d;
        }
        const face = X - thick / 2;
        if (wall && old < face && p.x >= face && Math.random() > pass[p.k]) { p.stop = 0.001; p.x = face + min(thick, 4 + Math.random() * thick * 0.6); }
        if (old < 860 && p.x >= 860) s.n[p.k]++;
      }
      s.p = s.p.filter((p: { x: number; y: number; stop?: number }) => p.x < 862 && p.y > -10 && p.y < 610 && (p.stop ?? 0) < 0.5);
      if (wall) g.box(X, 300, thick, 540, ["", "#f2ead8", "#b9c6cf", "#5a6570"][wall], 0, "", 2);
      for (const p of s.p) {
        const a = p.stop ? 1 - p.stop * 2 : 1;
        if (p.stop) g.shine(p.x, p.y, 26, colors[p.k], a);
        else if (p.k === 0) { g.line([[p.x - p.vx * 26, p.y - p.vy * 26], [p.x, p.y]], fade(red, 0.5), 7); nucleus(g, p.x, p.y, 2, 2, 5.5, t * 4); }
        else if (p.k === 1) { g.line([[p.x - p.vx * 34, p.y - p.vy * 34], [p.x, p.y]], fade(blue, 0.5), 3); electron(g, p.x, p.y, 6); }
        else photon(g, p.x, p.y, p.vx, p.vy, violet, 9, 46, 3.5);
      }
      g.box(62, y, 100, 130, "#5a6570", 0, "", 8);
      g.box(88, y, 60, 18, "#10161b", 0, "", 4);
      g.shine(70, y, 40, green);
      g.disc(70, y, 8, "#b8ffcf");
      g.text("радий", 62, y + 86, white, 17);
      g.box(866, 300, 10, 540, "#dfe8e2", 0, "", 2);
      const top = max(1, ...s.n);
      ["α", "β", "γ"].forEach((name, i) => { const h = (s.n[i] / top) * 120; const yy = 160 + i * 150; g.text(name, 905, yy, colors[i], 28); g.box(945, yy, 34, 120, "#0a1014", 0, "", 6); if (h > 1) g.box(945, yy + 60 - h / 2, 34, h, colors[i], 0, "", 5); });
      const angle = (k: number) => (B ? show(abs(bend[k]) * (x2 - x1) * (B / 100) * 57.3, "°") : "0°");
      return [["Дошли", ["альфа", "бета", "гамма"].filter((_, i) => pass[i]).join(", ")], ["Альфа отклонилась на", angle(0)], ["Бета", B ? `${angle(1)} в другую сторону` : "0°"]];
    },
  },
  2: {
    law: "\\alpha: Z - 2,\\ A - 4 \\qquad \\beta: Z + 1,\\ A",
    what: "Альфа-распад уносит два протона и два нейтрона: вещество сдвигается на две клетки назад. При бета-распаде нейтрон превращается в протон, и вещество сдвигается на клетку вперёд. Шаг за шагом уран превращается в свинец.",
    use: "По тому, сколько урана в камне успело стать свинцом, узнали возраст Земли: 4,5 миллиарда лет.",
    tries: [
      ["Первый шаг", [0, 1], "Альфа-распад: уран-238 стал торием-234."],
      ["Радон", [0, 6], "Шестой шаг – газ радон. Он выходит из земли и копится в подвалах."],
      ["До конца", [0, 14], "Четырнадцать распадов, и получился свинец-206. Он уже не распадётся."],
    ],
    knobs: [["Ряд", rows.map((r) => r[0]), 0], ["Шаг", "", 0, 14, 1, 3]],
    draw(g, [k, want], t) {
      const [, Z0, A0, way, lives] = rows[k];
      const step = min(want, way.length);
      const at = (n: number) => { const done = way.slice(0, n); const a = done.split("a").length - 1; const b = done.length - a; return [Z0 - 2 * a + b, A0 - 4 * a]; };
      const [Z, A] = at(step);
      const px = (Z: number, A: number): Point => [540 + (Z - 81) * 37, 60 + ((A0 - A) / 4) * 58];
      list(12, (i) => { g.line([[540 + i * 37, 36], [540 + i * 37, 545]], "#ffffff14", 2); g.text(String(81 + i), 540 + i * 37, 566, 81 + i === Z ? white : "#8a9a94", 15); });
      const path = list(way.length + 1, (i): Point => px(...(at(i) as [number, number])));
      path.slice(1).forEach((p, i) => g.arrow(path[i][0], path[i][1], (p[0] - path[i][0]) * 0.86, (p[1] - path[i][1]) * 0.86, fade(way[i] === "a" ? red : blue, i < step ? 1 : 0.22), "", i < step ? 5 : 3));
      path.forEach((p, i) => g.ball(...p, i === step ? 15 : 9, i === step ? gold : i < step ? steel : "#4a5a66"));
      g.ring(...path[step], 24 + sin(t * 4) * 3, gold, 3);
      // The nucleus throws out a piece of the next step.
      const [X, Y] = [240, 250];
      const kind = way[step];
      const q = mod(t, 3);
      g.shine(X, Y, 170, kind ? gold : green, 0.45);
      const shake = kind && q > 1.2 && q < 1.8 ? 5 : 0;
      nucleus(g, X + sin(t * 60) * shake, Y + cos(t * 50) * shake, Z, A - Z, 15, t);
      if (kind && q > 1.8) {
        const d = (q - 1.8) * 330;
        if (kind === "a") nucleus(g, X - 70 - d * 0.72, Y + 60 + d * 0.72, 2, 2, 15, t * 3);
        else { g.line([[X + 90 + d * 0.8, Y - 60 - d * 0.6], [X + 60 + d * 0.8, Y - 38 - d * 0.6]], fade(blue, 0.6), 5); electron(g, X + 90 + d * 0.8, Y - 60 - d * 0.6, 11); }
      }
      g.text(`${names[Z]}-${A}`, X, 450, white, 30);
      g.text(kind ? `дальше ${kind === "a" ? "α" : "β"}-распад` : "конец ряда", X, 490, kind === "a" ? red : kind ? blue : green, 21);
      g.text("число протонов", 745, 590, "#a9bfb4", 15);
      const done = way.slice(0, step);
      return [["Живёт половина ядер", lives[step]], ["Было распадов", `α: ${done.split("a").length - 1}, β: ${done.split("b").length - 1}`], ["Ядро", `${Z} протона, ${A - Z} нейтронов`.replace(`${Z} протона`, `протонов ${Z}`).replace(`${A - Z} нейтронов`, `нейтронов ${A - Z}`)]];
    },
  },
  3: {
    law: "N = N_0 \\cdot 2^{-t/T}",
    what: "Когда распадётся одно ядро, не знает никто. Но из тысячи за период полураспада распадётся половина. Потом половина остатка, и снова половина. Смотри, как случайность складывается в ровную кривую. И как она дрожит, если ядер мало.",
    use: "По углероду-14 узнают возраст мумий и древних костров, по йоду-131 – сколько ждать после аварии.",
    tries: [
      ["Много ядер", [3, 900], "Точки ложатся на кривую почти идеально."],
      ["Мало ядер", [3, 25], "Закон тот же, но случай заметен: ступеньки прыгают."],
      ["Долгий период", [10, 900], "Период больше, и за то же время распалось меньше."],
    ],
    knobs: [["Период полураспада", "с", 1, 12, 0.5, 4], ["Ядер вначале", "", 25, 900, 25, 400]],
    again: true,
    make: ([T, n]) => ({ n: list(n, () => ({ end: (-Math.log(1 - Math.random()) / Math.LN2) * T, i: 0 })), path: [[0, n]] as Point[] }),
    draw(g, [T, n], t, s) {
      const side = Math.ceil(sqrt(n));
      const cell = 440 / side;
      let left = 0;
      s.n.forEach((a: { end: number }, i: number) => {
        const [x, y] = [50 + (i % side) * cell + cell / 2, 50 + floor(i / side) * cell + cell / 2];
        const age = t - a.end;
        if (age < 0) { left++; if (cell > 24) g.ball(x, y, cell * 0.38, green); else g.disc(x, y, cell * 0.38, green); }
        else { g.disc(x, y, cell * 0.3, "#3a4650"); if (age < 0.5) { g.shine(x, y, cell * (0.6 + age * 2) + 10, gold, 1 - age * 2); } }
      });
      const long = max(T * 5, 10);
      const last = s.path.at(-1)!;
      if (t - last[0] > long / 160 && t < long) s.path.push([t, left]);
      g.graph({ at: [580, 70, 380, 330], x: [0, long, "t, с"], y: [0, n * 1.05, "осталось"], lines: [[(q) => n * 2 ** (-q / T), "#ffffff70", [8, 7]], [s.path, green]], dots: [[min(t, long), left, green]] });
      list(3, (i) => { const q = (i + 1) * T; const x = 580 + (q / long) * 380; const y = 400 - (2 ** -(i + 1) / 1.05) * 330; g.line([[x, 400], [x, y]], fade(gold, 0.6), 2, [5, 6]); g.text(["1/2", "1/4", "1/8"][i], x + 26, y - 12, gold, 22); });
      g.text("распалось", 640, 470, "#a9bfb4", 18);
      g.box(770, 510, 380, 34, "#0a1014", 0, "", 12);
      const part = 1 - left / n;
      if (part > 0.01) g.box(580 + part * 190, 510, max(10, part * 380), 34, orange, 0, "", 12);
      return [["Осталось", `${left} из ${n}`], ["По формуле", show(n * 2 ** (-t / T))], ["Прошло периодов", show(t / T)]];
    },
  },
  4: {
    law: "D \\sim \\frac{A}{r^2} \\cdot 2^{-x/d}",
    what: "Гамма-лучи рвут молекулы в клетках. Защититься можно тремя способами: отойти подальше, поставить свинец и быстрее уйти. Вдвое дальше – вчетверо меньше. Каждые 6,5 мм свинца убирают половину лучей.",
    use: "Поэтому врач выходит за дверь, пока тебе делают снимок. А опухоли, наоборот, облучают нарочно, со всех сторон.",
    tries: [
      ["Вплотную", [100, 0.5, 0], "За час набирается годовая норма, и не одна."],
      ["Отойти", [100, 10, 0], "В двадцать раз дальше, в четыреста раз меньше."],
      ["Свинец 5 см", [100, 2, 5], "Из двухсот лучей проходит один. Теперь почти как в самолёте."],
    ],
    knobs: [["Активность", "ГБк", 1, 1000, 1, 100], ["Расстояние", "м", 0.5, 10, 0.5, 2], ["Свинец", "см", 0, 10, 0.5, 0]],
    make: () => ({ hits: [] as number[], q: 0 }),
    draw(g, [A, r, lead], t, s) {
      const part = 2 ** (-lead / 0.65);
      const dose = ((80 * A) / r ** 2) * part; // in μSv for an hour
      const [X, Y] = [90, 290];
      const px = 190 + r * 46;
      const wall = 175;
      g.ground(430, 0, 700);
      g.shine(X, Y, 70 + Math.log10(A) * 16, green);
      g.box(X, Y, 44, 64, "#f2c62e", 0, "", 6);
      g.disc(X, Y, 7, "#1a1a10");
      list(3, (i) => { const a = (i * tau) / 3 - tau / 4; g.area([[X + cos(a - 0.45) * 10, Y + sin(a - 0.45) * 10], [X + cos(a - 0.5) * 19, Y + sin(a - 0.5) * 19], [X + cos(a + 0.5) * 19, Y + sin(a + 0.5) * 19], [X + cos(a + 0.45) * 10, Y + sin(a + 0.45) * 10]], "#1a1a10"); });
      const thick = lead * 7;
      if (lead) g.box(wall, 320, thick, 220, "#6a7580", 0, "", 3);
      const n = floor(clamp(10 + Math.log10(A) * 16, 10, 58));
      list(n, (i) => {
        const a = (chance(i) - 0.5) * 1.15;
        const through = chance(i + 100) < part;
        const long = 640;
        const d = mod(t * 380 + chance(i + 200) * long, long);
        const stop = lead && !through ? (wall - thick / 2 - X + chance(i + 7) * thick * 0.6) / cos(a) : 9999;
        if (d > stop + 30) return;
        const q = min(d, stop);
        const [x, y] = [X + cos(a) * q, Y + sin(a) * q];
        if (x > 700 || y > 430) return;
        if (d > stop) g.shine(x, y, 20, violet, 1 - (d - stop) / 30);
        else if (d > 26) photon(g, x, y, cos(a), sin(a), violet, 8, 30, 2.8);
      });
      const harm = clamp(Math.log10(max(1, dose)) / 6);
      person(g, px, 430, 190);
      g.shine(px, 330, 110, red, harm);
      g.span(X, 470, px, 470, show(r, "м"), white, 26);
      // A piece of the DNA, rays break its steps.
      s.q += g.dt * clamp(dose / 60, 0, 30);
      if (s.q > 1) { s.q = 0; s.hits.push(floor(Math.random() * 18)); if (s.hits.length > 12) s.hits.shift(); }
      if (Math.random() < g.dt * 0.25) s.hits.shift();
      const [dx, top] = [860, 40];
      list(18, (i) => {
        const a = i * 0.62 + t * 0.8;
        const y = top + 14 + i * 17;
        const broken = s.hits.includes(i);
        const w = cos(a) * 62;
        g.line([[dx - w, y], [dx - w * 0.12, y]], broken ? red : gold, 5);
        g.line([[dx + w * (broken ? 0.5 : 0.12), y], [dx + w, y]], broken ? red : green, 5);
        g.ball(dx - w, y, 9, blue);
        g.ball(dx + w, y, 9, orange);
        if (broken) g.shine(dx, y, 20, red, 0.8);
      });
      g.text("ДНК в клетке", dx, 366, white, 17);
      // From a banana to a catastrophe.
      const at = (d: number) => 60 + (clamp((Math.log10(d) + 1.5) / 8.5)) * 880;
      list(88, (i) => { g.c.fillStyle = blend(blend(green, gold, clamp(i / 44)), red, clamp((i - 44) / 36)); g.c.fillRect(60 + i * 10, 524, 10.6, 18); });
      ([[0.15, "фон"], [3, "самолёт"], [100, "снимок"], [2400, "за год"], [1e6, "болезнь"]] as [number, string][]).forEach(([d, name]) => { g.line([[at(d), 520], [at(d), 546]], white, 2); g.text(name, at(d), 564, white, 16); });
      g.area([[at(max(1e-9, dose)), 522], [at(max(1e-9, dose)) - 12, 502], [at(max(1e-9, dose)) + 12, 502]], white);
      return [["Доза за час", dose > 1000 ? show(dose / 1000, "мЗв") : show(dose, "мкЗв")], ["Сквозь свинец прошло", `${show(part * 100)} %`], ["Годовая норма наберётся за", dose ? (2400 / dose > 8760 ? "больше года" : 2400 / dose > 48 ? show(2400 / dose / 24, "дн.") : show(2400 / dose, "ч")) : "никогда"]];
    },
  },
  5: {
    law: "\\text{частица} \\to \\text{ионы} \\to \\text{щелчок или след}",
    what: "Сами частицы не увидеть, но видно, что они натворили. В счётчике Гейгера одна частица выбивает электрон, тот выбивает другие, и лавина даёт щелчок. В камере Вильсона на ионах оседает туман, и видно весь путь.",
    use: "Счётчики стоят на границах и заводах. А по следам в камере Вильсона открыли позитрон, первую частицу антивещества.",
    tries: [
      ["Щёлкает", [0, 40, 0], "Каждый щелчок – одна частица. Включи звук."],
      ["Камера Вильсона", [1, 40, 0], "Толстые короткие следы – альфа, тонкие длинные – бета."],
      ["С магнитом", [1, 40, 80], "Лёгкие бета закрутились, тяжёлые альфа почти не заметили поля."],
    ],
    knobs: [["Прибор", ["Счётчик Гейгера", "Камера Вильсона"], 0], ["Активность", "%", 0, 100, 5, 30], ["Магнит", "%", 0, 100, 5, 0]],
    make: () => ({ fall: [] as { x: number; y: number; a: number; t: number }[], n: 0, click: 0, late: 0, tracks: [] as { p: Point[]; t: number; wide: number; seed: number }[] }),
    tone: (_, __, s) => [[1300, s.click > 0.72 ? 0.5 : 0], [2100, s.click > 0.72 ? 0.35 : 0]],
    draw(g, [chamber, power, B], t, s) {
      s.click = max(0, s.click - g.dt * 5);
      const born = Math.random() < g.dt * power * (chamber ? 0.05 : 0.07);
      if (chamber) {
        const [X, Y, R] = [400, 300, 270];
        g.disc(X, Y, R, "#0b151b");
        g.c.save();
        g.c.beginPath();
        g.c.arc(X, Y, R, 0, tau);
        g.c.clip();
        list(16, (i) => g.shine(X + sin(t * 0.2 + i * 1.7) * 220, Y + cos(t * 0.17 + i * 2.3) * 220, 90, "#9fc4d8", 0.07));
        if (born) {
          const alpha = Math.random() < 0.5;
          let a = Math.random() * tau;
          const p: Point[] = [[X, Y]];
          const long = alpha ? 110 + Math.random() * 22 : 420;
          const bend = ((alpha ? 0.0007 : -0.011) * B) / 100;
          for (let d = 0; d < long; d += 5) { a += bend * 5 + (alpha ? 0 : (Math.random() - 0.5) * 0.05); const q = p.at(-1)!; p.push([q[0] + cos(a) * 5, q[1] + sin(a) * 5]); }
          s.tracks.push({ p, t: 0, wide: alpha ? 9 : 2.5, seed: Math.random() * 99 });
          s.n++;
        }
        for (const q of s.tracks) {
          q.t += g.dt;
          const show = q.p.slice(0, max(2, floor(q.t * 260)));
          const a = clamp(1.3 - q.t / 2.4);
          show.forEach(([x, y]: Point, i: number) => { const w = q.wide * (1 + q.t * 0.5); g.disc(x + (chance(i + q.seed) - 0.5) * w * 1.4, y + (chance(i * 3 + q.seed) - 0.5) * w * 1.4 + q.t * 4, w * 0.5, fade("#eaf6ff", a * 0.8)); });
        }
        s.tracks = s.tracks.filter((q: { t: number }) => q.t < 3.1).slice(-26);
        g.c.restore();
        g.ring(X, Y, R, steel, 14);
        g.ball(X, Y, 11, green);
        if (B) list(8, (i) => { const [x, y] = [X + cos((i * tau) / 8) * 225, Y + sin((i * tau) / 8) * 225]; g.line([[x - 6, y - 6], [x + 6, y + 6]], fade(green, 0.7), 3); g.line([[x - 6, y + 6], [x + 6, y - 6]], fade(green, 0.7), 3); });
        g.line([[740, 200], [840, 200]], "#eaf6ff", 12);
        g.text("альфа", 900, 200, white, 20);
        g.line(list(21, (i): Point => [740 + i * 5, 280 + sin(i / 3) * 3]), "#eaf6ff", 3);
        g.text("бета", 900, 280, white, 20);
        g.text(`следов: ${s.n}`, 830, 380, gold, 26);
        return [["Поймано частиц", String(s.n)], ["Что видно", "капли тумана на ионах"], ["Закручивает", B ? "лёгкие сильнее" : "магнит выключен"]];
      }
      const [x1, x2, y, r] = [120, 700, 230, 88];
      if (born) { s.n++; s.click = 1; s.fall.push({ x: x1 + 60 + Math.random() * 460, y: y + (Math.random() - 0.5) * 110, a: 0.9 + Math.random() * 1.2, t: 0 }); }
      g.box((x1 + x2) / 2, y, x2 - x1, r * 2, "#5a666f55", 0, "", 30);
      list(26, (i) => g.disc(x1 + 20 + chance(i) * 540, y + (chance(i + 30) - 0.5) * 150 + sin(t + i) * 5, 4, "#9fd8ff50"));
      g.line([[x1 - 30, y], [x2 + 40, y]], gold, 4);
      for (const f of s.fall) {
        f.t += g.dt;
        const a = clamp(1 - f.t / 0.9);
        const d: Point = [cos(f.a), sin(f.a)];
        g.line([[f.x - d[0] * 260, f.y - d[1] * 260], [f.x + d[0] * 260, f.y + d[1] * 260]], fade(red, a), 4);
        // Every electron gives two on the way to the thread.
        const go = clamp(f.t / 0.22);
        list(4, (k) => { const n = 2 ** k; const q = clamp(go * 4 - k); if (q <= 0) return; const [ya, yb] = [mix(f.y, y, k / 4), mix(f.y, y, (k + q) / 4)]; list(n, (j) => { const xx = f.x + (j - (n - 1) / 2) * 11; const from = f.x + (floor(j / 2) - (n / 2 - 1) / 2) * 11; g.line([[k ? from : f.x, ya], [xx, yb]], fade(blue, a), 2.5); if (go < 1) electron(g, xx, yb, 4.5); }); });
        if (go === 1) g.shine(f.x, y, 60, blue, a);
      }
      s.fall = s.fall.filter((f: { t: number }) => f.t < 0.9);
      // The circuit, the loudspeaker and the count.
      g.line([[x2 + 40, y], [800, y], [800, 420], [760, 420]], "#c98a4a", 6);
      g.line([[x1 + 60, y + r], [x1 + 60, 420], [640, 420]], "#c98a4a", 6);
      g.box(700, 430, 130, 120, "#26333d", 0, "", 14);
      g.disc(700, 430, 42 + s.click * 5, "#0b1218");
      g.disc(700, 430, 16 + s.click * 3, steel);
      list(3, (i) => g.ring(700, 430, 74 + i * 22 + (1 - s.click) * 26, fade(gold, s.click * 0.8), 4, [], -0.9, 0.9));
      g.box(360, 500, 260, 86, "#0a1014", 0, "", 12);
      g.text(String(s.n).padStart(5, "0"), 360, 502, green, 46);
      g.text("400 В", 60, y - 24, gold, 18);
      const rate = power * 0.07 * 60;
      return [["Щелчков", String(s.n)], ["В минуту примерно", show(rate)], ["Одна частица даёт", "миллионы электронов"]];
    },
  },
} as Scenes;
