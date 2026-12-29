import { abs, asin, blend, blue, clamp, cos, exp, fade, floor, gold, green, hypot, list, min, mod, orange, red, show, sin, sqrt, steel, tau, violet, water, white, type Pen, type Point, type Scenes } from "../kit";
import { person } from "../shapes";

const skin = "#e8b48c";
export function ear(g: Pen, x: number, y: number, k = 1, way = 1) {
  const { c } = g;
  c.save();
  c.translate(x, y);
  c.scale(k * way, k);
  c.beginPath();
  c.moveTo(6, 44);
  c.bezierCurveTo(-34, 30, -44, -46, 4, -48);
  c.bezierCurveTo(44, -48, 40, 2, 20, 16);
  c.bezierCurveTo(12, 24, 24, 42, 6, 44);
  c.fillStyle = skin;
  c.fill();
  c.lineWidth = 6;
  c.strokeStyle = "#a86f4c";
  c.beginPath();
  c.moveTo(20, -14);
  c.bezierCurveTo(18, -40, -20, -34, -18, -4);
  c.bezierCurveTo(-16, 14, 4, 6, 0, 24);
  c.stroke();
  c.restore();
}
// Air: the points gather where the pressure is high.
function air(g: Pen, x0: number, x1: number, y0: number, y1: number, push: (x: number) => number, loud: number) {
  const n = floor((x1 - x0) / 15);
  const rows = floor((y1 - y0) / 24);
  list(n * rows, (i) => {
    const [a, b] = [i % n, floor(i / n)];
    const x = x0 + a * 15 + ((b * 7) % 13);
    const s = push(x);
    g.disc(x + s * loud * 13, y0 + 12 + b * 24, 3.2, blend("#3f7a88", white, clamp(0.45 + s * 0.45)));
  });
}

export default {
  1: {
    law: "\\nu = \\frac{1}{2l}\\sqrt{\\frac{F}{\\mu}}",
    what: "Любой звук начинается с дрожания. Струна толкает воздух, он сжимается и разрежается, и эти толчки бегут к уху. Короткая и натянутая струна дрожит чаще, и звук выше. Откачай воздух – и толкать станет нечего.",
    use: "Гитарист зажимает струну и делает её короче. А в космосе тишина: звуку не в чем идти.",
    tries: [
      ["Зажать на половине", [32, 70, 0], "Струна вдвое короче, частота вдвое выше: на целую октаву."],
      ["Подтянуть колок", [65, 120, 0], "Натяжение больше, и звук выше."],
      ["Откачать воздух", [65, 70, 1], "Струна дрожит по-прежнему, но до уха ничего не доходит."],
    ],
    knobs: [["Длина струны", "см", 20, 65, 1, 65], ["Натяжение", "Н", 30, 120, 5, 70], ["Вокруг", ["Воздух", "Пустота"], 0]],
    tone: ([l, F, empty], t) => [[sqrt(F / 0.00357) / (2 * l * 0.01), empty ? 0 : exp(-(t % 3) * 1.1)]],
    draw(g, [l, F, empty], t) {
      const f = sqrt(F / 0.00357) / (2 * l * 0.01);
      const A = exp(-(t % 3) * 0.75);
      const w = f / 90;
      const y = 340;
      const [x0, x1] = [28, 428];
      for (const [x, r] of [[352, 128], [226, 98]]) g.ball(x, y, r + 7, "#e8b070");
      for (const [x, r] of [[352, 128], [226, 98]]) g.ball(x, y, r, "#a8662e");
      g.disc(262, y, 46, "#e8b070");
      g.disc(262, y, 40, "#140a04");
      g.box(110, y, 220, 50, "#4a2c18", 0, "", 4);
      list(5, (i) => g.box(44 + i * 40, y, 4, 50, steel, 0, "", 0));
      g.box(x1, y, 16, 84, "#2c1a0e", 0, "", 4);
      const from = x1 - (l / 65) * (x1 - x0);
      if (l < 65) { g.line([[x0, y], [from, y]], "#9aa4ad", 3); g.disc(from, y - 6, 15, skin, 21); }
      const string = (s: number, color: string, width: number) => g.line(list(61, (i): Point => [from + ((x1 - from) * i) / 60, y + s * A * 26 * sin((i / 60) * Math.PI)]), color, width);
      list(7, (i) => string(cos(w * tau * t + i * 0.5), fade(gold, 0.2), 5));
      string(cos(w * tau * t), gold, 4);
      const k = (tau * w) / 320;
      if (!empty) air(g, 500, 880, 170, 520, (x) => sin(k * (x - 500) - w * tau * t) * (0.25 + A * 0.75), 1);
      else g.text("пустота", 690, 340, "#7f95a0", 26);
      ear(g, 930, 340, 1.4);
      if (!empty) g.shine(930, 340, 120, green, A * 0.5);
      g.text(show(f, "Гц"), 690, 110, green, 38);
      return [["Частота", show(f, "Гц")], ["Скорость волны в струне", show(sqrt(F / 0.00357), "м/с")], ["Длина волны в воздухе", empty ? "звука нет" : show(343 / f, "м")]];
    },
  },
  2: {
    law: "v = \\frac{s}{t}, \\qquad v_{возд} \\approx 331 + 0{,}6t",
    what: "По трём дорожкам одновременно пускают толчок. Звук передаётся от частицы к частице. В стали атомы связаны крепко, и толчок проскакивает почти мгновенно, а в воздухе молекулам надо ещё долететь друг до друга.",
    use: "Увидел молнию, считай секунды до грома: каждые три секунды – один километр. А по рельсу поезд слышно раньше, чем по воздуху.",
    tries: [
      ["Гроза", [1000, 20], "До грозы километр: гром придёт через 3 секунды."],
      ["Мороз", [1000, -40], "Холодные молекулы летят медленнее, и звук отстаёт сильнее."],
      ["Стадион", [100, 20], "Стометровку звук выстрела проходит за 0,3 с. Поэтому стартовый сигнал дают через динамики у каждой дорожки."],
    ],
    knobs: [["Расстояние", "м", 50, 2000, 50, 1000], ["Температура воздуха", "°C", -40, 40, 5, 20]],
    draw(g, [s, T], t) {
      const v = 331 + 0.6 * T;
      const [x0, wide] = [152, 730];
      const long = s / v;
      const slow = long / 3.2;
      const now = min(long * 1.25, (t % 5) * slow);
      ([["воздух", v, "#cfe9ff", 34, 0], ["вода", 1480, water, 24, 1], ["сталь", 5100, steel, 21, 2]] as [string, number, string, number, number][]).forEach(([name, v, color, gap, i]) => {
        const y = 100 + i * 140;
        const head = min(1.2, (v * now) / s) * wide;
        g.box(x0 + wide / 2, y, wide + 40, 92, fade(color, 0.1), 0, "", 8);
        const n = floor(wide / gap);
        const push = (x: number) => 20 * exp(-(((x - head) / 34) ** 2));
        list(n * 3, (j) => {
          const [a, b] = [j % n, floor(j / n)];
          const x = x0 + (a + 0.5) * gap + (i === 0 ? ((a * 7 + b * 5) % 11) * 1.6 : 0);
          const p = push(x - x0);
          const yy = y - 28 + b * 28 + (i === 0 ? ((a * 3 + b) % 5) * 3 - 6 : 0);
          if (i === 2 && a < n - 1) g.line([[x + p, yy], [x + gap + push(x + gap - x0), yy]], "#8493a0", 3);
          g.ball(x + p, yy, i === 0 ? 6 : 8.5, blend(color, orange, clamp(p / 14)));
        });
        const came = v * now >= s;
        if (came) g.shine(x0 + wide + 40, y, 60, green);
        ear(g, x0 + wide + 58, y, 0.62);
        g.text(name, x0 - 66, y - 12, color, 20);
        g.text(show(v, "м/с"), x0 - 66, y + 16, "#a9bfb4", 16);
        g.text(show(min(now, s / v), "с"), x0 + wide + 58, y + 50, came ? green : white, 17);
      });
      g.span(x0, 490, x0 + wide, 490, `${show(s)} м`, white, 26);
      g.text(slow > 0.8 ? "в настоящем времени" : `показано в ${show(1 / slow)} раз медленнее`, 510, 565, "#a9bfb4", 17);
      return [["Скорость в воздухе", show(v, "м/с")], ["По воздуху", show(s / v, "с")], ["По воде", show(s / 1480, "с")], ["По стали", show(s / 5100, "с")]];
    },
  },
  3: {
    law: "\\text{высота} \\sim \\nu, \\qquad L = 10\\lg\\frac{I}{I_0}",
    what: "Чем чаще колебания, тем звук выше. Чем больше их размах, тем громче. Это разные вещи: можно громко гудеть басом и тихо пищать. Нажми «Звук» и послушай сам.",
    use: "Каждые 10 децибел – это в 10 раз больше энергии. Громче 85 дБ долго слушать вредно, наушники легко выдают 100.",
    tries: [
      ["Нота ля", [440, 60], "440 герц: по этой ноте настраивают оркестр."],
      ["Октавой выше", [880, 60], "Частота ровно вдвое больше. Ухо слышит ту же ноту, только выше."],
      ["Громче на 20 дБ", [440, 80], "Энергии в 100 раз больше, а уху кажется, что громче примерно вчетверо."],
    ],
    knobs: [["Частота", "Гц", 60, 2000, 10, 440], ["Громкость", "дБ", 0, 120, 5, 60]],
    tone: ([f, dB]) => [[f, clamp(10 ** ((dB - 100) / 34))]],
    draw(g, [f, dB], t) {
      const A = 6 + (dB / 120) ** 1.6 * 84;
      const w = tau * (0.6 + f / 420);
      const beat = sin(w * t) * (A / 90);
      // The speaker.
      g.box(110, 170, 150, 240, "#1f2a31", 0, "", 14);
      g.disc(110, 190, 62, "#0a0f12");
      const { c } = g;
      c.beginPath();
      c.ellipse(110, 190, 54 + beat * 7, 54 + beat * 7, 0, 0, tau);
      c.strokeStyle = "#74858f";
      c.lineWidth = 9;
      c.stroke();
      g.ball(110, 190, 26 + beat * 6, "#8da0ab");
      g.disc(110, 90, 18, "#0a0f12");
      g.ball(110, 90, 9, steel);
      const k = w / 260;
      air(g, 210, 640, 60, 290, (x) => sin(k * (x - 210) - w * t), A / 90);
      ear(g, 690, 175, 1);
      // What a microphone shows.
      g.box(425, 390, 520, 200, "#07110d", 0, "", 12);
      g.line([[170, 390], [680, 390]], "#ffffff30", 2);
      g.glow(list(256, (i): Point => [170 + i * 2, 390 - A * sin(((i * 2) / 510) * tau * f * 0.01)]), green, 4);
      g.text("10 мс", 640, 478, "#a9bfb4", 16);
      // The ladder of loudness.
      const marks: [number, string][] = [[0, "порог слуха"], [20, "шёпот"], [40, "библиотека"], [60, "разговор"], [80, "пылесос"], [100, "концерт"], [120, "больно"]];
      const at = (d: number) => 500 - (d / 120) * 410;
      list(24, (i) => i * 5 < dB && g.box(780, at(i * 5 + 2.5), 34, 14, i < 12 ? green : i < 17 ? gold : red, 0, "", 2));
      for (const [d, name] of marks) g.text(`${d}  ${name}`, 808, at(d), abs(d - dB) < 10 ? white : "#7f95a0", 17, "left");
      // The piano.
      const note = Math.round(12 * Math.log2(f / 440)) + 69;
      const names = ["до", "до♯", "ре", "ре♯", "ми", "фа", "фа♯", "соль", "соль♯", "ля", "ля♯", "си"];
      const black = (n: number) => [1, 3, 6, 8, 10].includes(n % 12);
      const first = 36;
      let x = 40;
      const over: [number, number][] = [];
      for (let n = first; x < 960; n++) {
        if (black(n)) over.push([x, n]);
        else { g.area([[x, 520], [x + 26, 520], [x + 26, 592], [x, 592]], n === note ? green : "#e6eef2", "#1a2126", 2); x += 26; }
      }
      for (const [x, n] of over) g.area([[x - 8, 520], [x + 8, 520], [x + 8, 562], [x - 8, 562]], n === note ? green : "#12171b", "#000", 2);
      return [["Ближайшая нота", names[mod(note, 12)]], ["Длина волны", show(343 / f, "м")], ["Энергия звука", show(1e-12 * 10 ** (dB / 10), "Вт/м²")], ["В сравнении с порогом", `×${show(10 ** (dB / 10))}`]];
    },
  },
  4: {
    law: "s = \\frac{v t}{2}",
    what: "Звук дошёл до преграды, отразился и вернулся. Он прошёл путь туда и обратно, поэтому время делим пополам. Если стена ближе 17 метров, эхо возвращается быстрее 0,1 с, и ухо не отличает его от крика.",
    use: "Так летучая мышь ловит бабочек в темноте, корабль измеряет глубину, а врач видит ребёнка на УЗИ.",
    tries: [
      ["Комната", [5, 0], "Отражение приходит через 0,03 с и сливается с голосом. Пустая комната просто гулкая."],
      ["Горы", [340, 0], "Крик вернётся через 2 секунды: можно успеть сказать целое слово."],
      ["Эхолот", [340, 1], "В воде звук быстрее в 4 с лишним раза, эхо приходит меньше чем за полсекунды."],
    ],
    knobs: [["До преграды", "м", 5, 1000, 5, 170], ["Где", ["Воздух", "Вода"], 0]],
    draw(g, [s, sea], t) {
      const v = sea ? 1500 : 343;
      const back = (2 * s) / v;
      const p = (t % 4.2) / 3.4;
      const way = clamp(p * 2, 0, 2);
      const time = min(1, p) * back;
      if (sea) {
        const [x, top, bottom] = [360, 110, 480];
        g.area([[0, top], [1000, top], [1000, 600], [0, 600]], "#0c3f63");
        g.line(list(51, (i): Point => [i * 20, top + sin(i * 0.8 + t * 2) * 4]), "#9fdcff", 4);
        g.area([[x - 120, 66], [x + 130, 66], [x + 86, 124], [x - 80, 124]], "#c94f3f", white, 2);
        g.box(x - 20, 46, 90, 40, white, 0, "", 4);
        const bed = list(41, (i): Point => [i * 25, bottom + sin(i * 0.9) * 10 + abs(i * 25 - x) * 0.05]);
        g.area([...bed, [1000, 600], [0, 600]], "#6d5a3c", "#d9bf8a", 3);
        const h = bottom - 130;
        const d = way < 1 ? way : 2 - way;
        list(4, (i) => { const r = d * h - i * 12 * (way < 1 ? 1 : -1); if (r > 4 && r < h + 10 && p < 1) arc(g, x, 130, r, tau / 4 - 0.5, tau / 4 + 0.5, fade(way < 1 ? green : orange, 0.9 - i * 0.2)); });
        g.span(x + 190, 130, x + 190, bottom, `${show(s)} м`, white, 60);
      } else {
        const [x, wall, y] = [110, 640, 400];
        g.ground(500, 0, 1000);
        const cliff: Point[] = [[wall, 500], [wall - 12, 400], [wall + 14, 300], [wall - 6, 200], [wall + 30, 90], [wall + 120, 50], [1000, 110], [1000, 500]];
        g.area(cliff, "#5d5750", "#b9ada0", 4);
        list(9, (i) => g.line([[wall + 30 + i * 34, 130 + ((i * 47) % 90)], [wall + 60 + i * 30, 330 + ((i * 31) % 120)]], "#00000030", 7));
        person(g, x, 500, 150);
        if (t % 4.2 < 0.7) g.text("Эй!", x + 60, 322, green, 34);
        if (p > 1 && p < 1.2) g.text("эй...", x + 70, 322, orange, 26);
        const long = wall - x - 30;
        const d = way < 1 ? way : 2 - way;
        list(5, (i) => { const r = d * long - i * 15 * (way < 1 ? 1 : -1); if (r > 8 && r < long + 10 && p < 1) way < 1 ? arc(g, x + 24, y - 30, r, -0.45, 0.45, fade(green, 0.9 - i * 0.16)) : arc(g, wall + 380, y - 30, long - r + 360 + 20, Math.PI - 0.32, Math.PI + 0.32, fade(orange, 0.9 - i * 0.16)); });
        g.span(x, 545, wall, 545, `${show(s)} м`, white, 24);
      }
      g.box(850, 200, 210, 90, "#04100a", 0, "", 10);
      g.text(show(time, "с"), 850, 192, green, 34);
      g.text(way < 1 ? "туда" : p < 1 ? "обратно" : "вернулось", 850, 226, way < 1 ? green : orange, 18);
      return [["Эхо вернётся через", show(back, "с")], ["Звук прошёл", show(2 * s, "м")], ["Ухо", back < 0.1 ? "не отличит от крика" : "услышит отдельно"]];
    },
  },
  5: {
    law: "\\text{слышим: } 20\\ \\text{Гц} \\le \\nu \\le 20\\,000\\ \\text{Гц}",
    what: "Мы слышим только кусочек звуков. Ниже 20 Гц – инфразвук, выше 20 кГц – ультразвук. Двигай частоту и смотри, кто её слышит. Чем выше частота, тем короче волна и тем мельче детали можно рассмотреть.",
    use: "Ультразвуком смотрят органы, чистят украшения и ищут трещины. Слоны переговариваются инфразвуком за километры.",
    tries: [
      ["Слон", [1.2], "16 герц: нам не слышно, а слон слышит другого за несколько километров."],
      ["Свисток для собаки", [4.4], "25 кГц: человек слышит тишину, собака прибегает."],
      ["Летучая мышь", [4.9], "80 кГц: волна всего 4 мм, поэтому мышь замечает комара."],
    ],
    knobs: [["Частота, степень 10", "", 0.5, 5.5, 0.1, 3]],
    draw(g, [p], t) {
      const f = 10 ** p;
      const all: [string, number, number, string][] = [["слон", 14, 12000, violet], ["человек", 20, 20000, green], ["кошка", 45, 64000, orange], ["собака", 65, 45000, gold], ["мышь летучая", 2000, 110000, blue], ["дельфин", 150, 150000, water]];
      const at = (f: number) => 220 + ((Math.log10(f) - 0.5) / 5) * 730;
      g.area([[at(3.2), 60], [at(20), 60], [at(20), 420], [at(3.2), 420]], "#8f6bff18");
      g.area([[at(20000), 60], [950, 60], [950, 420], [at(20000), 420]], "#4aa8ff18");
      g.text("инфразвук", (at(3.2) + at(20)) / 2, 40, violet, 18);
      g.text("слышимый звук", (at(20) + at(20000)) / 2, 40, green, 18);
      g.text("ультразвук", (at(20000) + 950) / 2, 40, blue, 18);
      list(6, (i) => { const x = at(10 ** (i || 0.5)); g.line([[x, 60], [x, 420]], "#ffffff18", 2); if (i) g.text(["", "10", "100", "1 тыс.", "10 тыс.", "100 тыс."][i], x, 444, "#a9bfb4", 16); });
      let hear = 0;
      all.forEach(([name, a, b, color], i) => {
        const y = 92 + i * 56;
        const yes = f >= a && f <= b;
        hear += yes ? 1 : 0;
        g.box((at(a) + at(b)) / 2, y, at(b) - at(a), 28, yes ? color : blend(color, "#0a1216", 0.7), 0, "", 14);
        g.text(name, 200, y, yes ? white : "#7f95a0", 19, "right");
        if (yes) g.shine(at(f), y, 40, white, 0.8);
      });
      const x = at(f);
      g.line([[x, 60], [x, 420]], red, 4);
      g.ball(x, 60, 13, red);
      g.grab(x, 60, (px) => ({ 0: ((px - 220) / 730) * 5 + 0.5 }), 26);
      // A wave of this length, squeezed by the logarithm.
      const long = 260 / 2.1 ** (p - 0.5);
      g.glow(list(451, (i): Point => [50 + i * 2, 520 + 38 * sin((i * 2 * tau) / long - t * 5)]), red, 3);
      const L = 343 / f;
      return [["Частота", f < 1000 ? show(f, "Гц") : show(f / 1000, "кГц")], ["Длина волны", L > 1 ? show(L, "м") : L > 0.01 ? show(L * 100, "см") : show(L * 1000, "мм")], ["Что это", f < 20 ? "инфразвук" : f > 20000 ? "ультразвук" : "слышимый звук"], ["Слышат", `${hear} из 6`]];
    },
  },
  6: {
    law: "\\nu = \\nu_0\\frac{v}{v \\mp u}",
    what: "Машина едет и сигналит. Впереди она догоняет свои волны, они сжимаются, и звук выше. Сзади волны растянуты, и звук ниже. Если обогнать звук, все волны сложатся в один конус – это ударная волна.",
    use: "По этому сдвигу полиция измеряет скорость машин, врачи – скорость крови, а астрономы узнали, что Вселенная расширяется.",
    tries: [
      ["Скорая помощь", [30, 700], "108 км/ч: впереди почти 767 Гц, сзади 644. Поэтому звук «падает», когда машина проехала мимо."],
      ["Стоит", [0, 700], "Источник стоит, круги ровные, и всем слышно одно и то же."],
      ["Быстрее звука", [500, 700], "Самолёт опережает собственный звук. Сначала он пролетит, и только потом придёт хлопок."],
    ],
    knobs: [["Скорость", "м/с", 0, 600, 10, 100], ["Частота сигнала", "Гц", 200, 1200, 50, 700]],
    make: ([u]) => ({ x: u ? 60 : 420, seen: 1, waves: [] as { x: number; r: number }[], wait: 0 }),
    tone: ([, f], _, s) => [[clamp(f * s.seen, 30, 6000), s.seen ? 0.5 : 0]],
    draw(g, [u, f], t, s) {
      const v = 343;
      const k = 0.55; // points in a metre and a second
      const y = 270;
      s.x += u * k * g.dt;
      if (s.x > 1120) Object.assign(s, { x: -60, waves: [] });
      if (u === 0) s.x += (420 - s.x) * min(1, g.dt * 3);
      s.wait -= g.dt;
      if (s.wait <= 0 && g.dt) { s.waves.push({ x: s.x, r: 0 }); s.wait = 0.2 * (500 / (f * 0.4 + 220)); }
      s.waves = s.waves.filter((w: { x: number; r: number }) => (w.r += v * k * g.dt) < 1100);
      const mach = u / v;
      for (const w of s.waves) g.ring(w.x, y, w.r, fade(blend(green, white, 0.3), clamp(0.9 - w.r / 900)), 3);
      if (mach > 1) {
        const a = asin(1 / mach);
        for (const q of [-1, 1]) g.glow([[s.x, y], [s.x - cos(a) * 900, y + q * sin(a) * 900]], orange, 6);
      }
      const ex = 560;
      const ey = 450;
      // What the listener hears depends on the angle.
      const d = hypot(ex - s.x, ey - y);
      const c = (ex - s.x) / d;
      const quiet = mach > 1 && (ex - s.x) * 1 > -abs(ey - y) * sqrt(mach * mach - 1);
      s.seen = quiet ? 0 : 1 / abs(1 - mach * c);
      if (u > 300) {
        g.area([[s.x - 60, y - 8], [s.x + 30, y - 8], [s.x + 62, y], [s.x + 30, y + 8], [s.x - 60, y + 8]], steel, white, 2);
        g.area([[s.x - 10, y], [s.x - 46, y + 34], [s.x - 30, y]], "#8fa0ae");
        g.area([[s.x - 40, y - 6], [s.x - 66, y - 32], [s.x - 58, y - 6]], "#8fa0ae");
      } else {
        g.box(s.x - 6, y, 92, 38, white, 0, "", 8);
        g.box(s.x + 24, y - 5, 26, 18, "#4aa8ff", 0, "", 4);
        g.box(s.x - 14, y - 24, 16, 9, floor(t * 6) % 2 ? red : blue, 0, "", 3);
        for (const q of [-28, 22]) g.disc(s.x + q, y + 20, 10, "#0a0f12");
        g.text("+", s.x - 22, y + 2, red, 24);
      }
      ear(g, ex, ey, 0.8);
      g.text(quiet ? "пока тихо" : show(f * s.seen, "Гц"), ex + 60, ey, quiet ? "#a9bfb4" : s.seen > 1.02 ? red : s.seen < 0.98 ? blue : green, 28, "left");
      return [["Впереди слышно", mach < 1 ? show(f / (1 - mach), "Гц") : "ничего"], ["Сзади слышно", show(f / (1 + mach), "Гц")], ["Скорость", show(u * 3.6, "км/ч")], ["Число Маха", show(mach)]];
    },
  },
} as Scenes;
function arc(g: Pen, x: number, y: number, r: number, a: number, b: number, color: string) {
  g.line(list(25, (i): Point => { const q = a + ((b - a) * i) / 24; return [x + cos(q) * r, y + sin(q) * r]; }), color, 5);
}
