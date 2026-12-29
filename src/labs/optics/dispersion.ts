import { abs, asin, blend, chance, clamp, cos, exp, fade, floor, gold, green, heat, light, list, max, min, rad, red, show, sin, sqrt, steel, tau, white, type Point, type Scenes } from "../kit";
import { bend, bounceOff, gases, glows, linesOf, mixLight, strip, unit } from "../optics";
import { bulb, eye, flame, person } from "../shapes";

const names = Object.keys(gases);
// The light of a hot body of this temperature, the strongest wave gives one.
export const planck = (nm: number, T: number) => {
  const x = 1.4388e7 / (nm * T);
  const peak = 4.965;
  return ((x / peak) ** 5 * (exp(peak) - 1)) / (exp(min(500, x)) - 1);
};

export default {
  1: {
    law: "n = n(\\lambda), \\qquad n_{фиол} > n_{кр}",
    what: "Белый свет – это смесь всех цветов. В стекле фиолетовый идёт медленнее красного и поворачивает сильнее, поэтому призма разводит их веером. Один цвет, например лазер, она уже не разложит.",
    use: "Так Ньютон доказал, что цвета прячутся в самом свете. На этом построены спектроскопы и работает радуга.",
    tries: [
      ["Тяжёлое стекло", [0, 2, 0], "Флинт сильнее различает цвета: веер шире."],
      ["Красный лазер", [1, 1, 0], "Цвет один, раскладывать нечего. Луч просто повернул."],
      ["Вторая призма", [0, 2, 1], "Перевёрнутая призма собрала веер обратно, и снова белый свет."],
    ],
    knobs: [["Свет", ["Белый", "Красный", "Зелёный"], 0], ["Стекло", ["Лёгкое", "Обычное", "Тяжёлое"], 1], ["Вторая призма", ["Нет", "Есть"], 0]],
    draw(g, [source, glass, two]) {
      // The spread of colours is drawn several times wider than it is.
      const n = (nm: number) => [1.47, 1.52, 1.62][glass] + [0.05, 0.08, 0.11][glass] * ((550 / nm) ** 2 - 1);
      const [ax, ay, h] = [two ? 300 : 340, 70, 300];
      const w = h * Math.tan(30 * rad);
      const [A, B, C]: Point[] = [[ax, ay], [ax - w, ay + h], [ax + w, ay + h]];
      const n1: Point = [-cos(30 * rad), -sin(30 * rad)];
      const n2: Point = [cos(30 * rad), -sin(30 * rad)];
      const p: Point = [A[0] + (B[0] - A[0]) * 0.5, A[1] + (B[1] - A[1]) * 0.5];
      const d = unit(1, -0.34);
      const waves = source === 1 ? [650] : source === 2 ? [530] : list(39, (i) => 760 - i * 9.5);
      const gap = 14;
      // The second prism stands upside down, its left face is parallel to the right face of the first.
      const D: Point = [A[0] + gap, A[1]];
      const E: Point = [C[0] + gap, C[1]];
      const F: Point = [D[0] + 2 * w, D[1]];
      const onLine = (q: Point, v: Point, M: Point, u: Point): Point => { const k = ((M[0] - q[0]) * u[0] + (M[1] - q[1]) * u[1]) / (v[0] * u[0] + v[1] * u[1]); return [q[0] + v[0] * k, q[1] + v[1] * k]; };
      g.area([A, C, B], "#9fdcff2c", "#dff4ff", 3);
      if (two) g.area([D, F, E], "#9fdcff2c", "#dff4ff", 3);
      const { c } = g;
      c.save();
      c.globalCompositeOperation = "lighter";
      const spread = waves.length > 1;
      let ends: Point = [0, 0];
      waves.forEach((nm) => {
        const color = light(nm);
        const a = bend(d, n1, n(nm))!;
        const q = onLine(p, a, A, n2);
        const o = bend(a, n2, 1 / n(nm));
        if (!o) return;
        const path: Point[] = [p, q];
        if (two) {
          const r = onLine(q, o, D, n2);
          const b = bend(o, n2, n(nm))!;
          const s = onLine(r, b, F, n1);
          const z = bend(b, n1, 1 / n(nm))!;
          path.push(r, s, [s[0] + z[0] * 600, s[1] + z[1] * 600]);
        } else path.push([940, q[1] + (o[1] / o[0]) * (940 - q[0])]);
        ends = path.at(-1)!;
        g.line(path, fade(color, spread ? (two ? 0.2 : 0.55) : 1), spread ? (two ? 24 : 5) : 6);
      });
      c.restore();
      g.ray([[p[0] - d[0] * 420, p[1] - d[1] * 420], p], source ? light(source === 1 ? 650 : 530) : white, 7);
      if (two && !source) g.shine(...ends, 80, white);
      if (!two) g.box(946, 310, 12, 540, steel, 0, "", 3);
      const [r, v] = [n(700), n(420)];
      return [["Показатель для красного", show(r, "", 4)], ["Для фиолетового", show(v, "", 4)], ["Веер", source ? "один цвет" : two ? "собран обратно" : ["узкий", "средний", "широкий"][glass]]];
    },
  },
  2: {
    law: "\\theta_{кр} \\approx 42^\\circ, \\qquad \\theta_{фиол} \\approx 40^\\circ",
    what: "Луч Солнца входит в каплю, преломляется, отражается от задней стенки и выходит. Веди его от середины к краю: сначала угол растёт, а потом поворачивает назад. Около 42° лучи скапливаются, и там капля светит ярче всего. У каждого цвета этот угол свой. На рисунке цвета разведены сильнее, чем на самом деле.",
    use: "Радугу всегда ищи, встав к Солнцу спиной. Если Солнце выше 42°, радуги на земле не увидеть.",
    tries: [
      ["Через середину", [0.05, 0], "Луч возвращается почти назад."],
      ["Самый яркий", [0.86, 0], "Угол 42° для красного, лучи идут плотным пучком: это и есть радуга."],
      ["Вторая радуга", [0.95, 1], "Два отражения внутри: угол около 51°, порядок цветов обратный, и она бледнее."],
    ],
    knobs: [["Место удара луча", "", 0, 0.99, 0.01, 0.7], ["Отражений внутри", ["Одно", "Два"], 0]],
    draw(g, [b, twice]) {
      const n = (nm: number) => 1.333 + 0.0032 * ((550 / nm) ** 2 - 1) * 1.7;
      const [x, y, r] = [330, 280, 185];
      const drop = g.c.createRadialGradient(x - 50, y - 70, 10, x, y, r);
      drop.addColorStop(0, "#dff6ff50");
      drop.addColorStop(1, "#3f9fe040");
      g.disc(x, y, r, "#0000");
      g.c.fillStyle = drop;
      g.c.fill();
      g.ring(x, y, r, "#bfe9ff", 4);
      // The second rainbow begins with a hit under the middle.
      const h = (twice ? 1 : -1) * b * r;
      const angle = (nm: number, b: number) => { const i = asin(b); const q = asin(b / n(nm)); return abs(twice ? 180 + (2 * i - 6 * q) / rad : (4 * q - 2 * i) / rad); };
      const waves = list(25, (i) => 700 - i * 12);
      const { c } = g;
      const p: Point = [x - sqrt(r * r - h * h), y + h];
      c.save();
      c.globalCompositeOperation = "lighter";
      waves.forEach((nm) => {
        const u = (q: Point) => unit(q[0] - x, q[1] - y);
        const wide = 1.333 + (n(nm) - 1.333) * 6;
        let d = bend([1, 0], u(p), wide)!;
        let q = p;
        const path = [p];
        for (let k = 0; k < (twice ? 3 : 2); k++) {
          const dot = (q[0] - x) * d[0] + (q[1] - y) * d[1];
          q = [q[0] - 2 * dot * d[0], q[1] - 2 * dot * d[1]];
          path.push(q);
          if (k < (twice ? 2 : 1)) d = bounceOff(d, u(q));
        }
        const o = bend(d, u(q), 1 / wide) ?? d;
        path.push([q[0] + o[0] * 700, q[1] + o[1] * 700]);
        g.line(path, fade(light(nm), 0.5), 4);
      });
      c.restore();
      g.ray([[0, y + h], p], white, 6);
      g.line([[0, y], [560, y]], "#ffffff30", 2, [8, 8]);
      const [R, V] = [angle(690, b), angle(420, b)];
      const all = (nm: number) => list(100, (i): Point => [i / 100, angle(nm, i / 100)]);
      g.graph({ at: [660, 70, 290, 190], x: [0, 1, "место удара"], y: twice ? [45, 180, "угол, °"] : [0, 50, "угол, °"], lines: [[all(690), red], [all(420), "#7a5bff"]], dots: [[b, clamp(R, 0, 180), red], [b, clamp(V, 0, 180), "#7a5bff"]] });
      // The rainbow in the sky.
      const [sx, sy] = [800, 590];
      g.area([[610, 330], [990, 330], [990, 590], [610, 590]], "#33506a");
      c.save();
      c.beginPath();
      c.rect(610, 330, 380, 260);
      c.clip();
      const arc = (deg: number, wide: number, flip: number, k: number) => list(24, (i) => g.ring(sx, sy, deg * 4 + (flip * (i - 12) * wide) / 24, fade(light(410 + i * 12), k), wide / 18));
      arc(41, 20, 1, 0.8);
      arc(51.5, 28, -1, 0.35);
      g.area([[610, 560], [990, 560], [990, 590], [610, 590]], "#2c5a35");
      person(g, sx, 590, 60);
      c.restore();
      const top = twice ? 51 : 42;
      return [["Угол для красного", show(R, "°")], ["Для фиолетового", show(V, "°")], ["Радуга", abs(R - top) < 1 ? "здесь ярче всего" : "лучи расходятся"]];
    },
  },
  3: {
    law: "\\text{цвет} = \\text{свет лампы} \\times \\text{отражение}",
    what: "Предмет сам не светится. Он отражает часть лучей и съедает остальные. Красное яблоко отражает красный, а зелёный и синий поглощает. Выключи красную лампу, и яблоку нечего отражать: оно станет чёрным.",
    use: "Из трёх цветов складывает картинку любой экран. А в магазине мясо подсвечивают красноватым светом, чтобы выглядело свежее.",
    tries: [
      ["Белый свет", [100, 100, 100, 0], "Три лампы вместе дают белый. Видим настоящие цвета."],
      ["Только синий", [0, 0, 100, 0], "Красное яблоко почернело: отражать ему нечего."],
      ["Красный и зелёный", [100, 100, 0, 2], "Лимон не изменился: жёлтый – это красный вместе с зелёным."],
    ],
    knobs: [["Красная лампа", "%", 0, 100, 5, 100], ["Зелёная лампа", "%", 0, 100, 5, 100], ["Синяя лампа", "%", 0, 100, 5, 40], ["Предмет", ["Яблоко", "Лист", "Лимон", "Бумага", "Уголь"], 0]],
    draw(g, [r, gr, b, kind], t) {
      const lamps = [r / 100, gr / 100, b / 100];
      const back = [[0.92, 0.1, 0.08], [0.15, 0.75, 0.16], [0.97, 0.88, 0.1], [0.96, 0.96, 0.96], [0.05, 0.05, 0.05]][kind];
      const hex = (v: number[]) => `#${v.map((x) => Math.round(clamp(x) ** 0.7 * 255).toString(16).padStart(2, "0")).join("")}`;
      const pure = ["#ff3a2b", "#35ff5a", "#3a6bff"];
      const [x, y] = [520, 350];
      const { c } = g;
      // White table in the same light.
      const table = hex(lamps.map((v) => v * 0.62));
      g.disc(x, y + 112, 250, table, 52);
      lamps.forEach((v, i) => {
        const lx = 130;
        const ly = 90 + i * 100;
        g.box(lx - 34, ly, 80, 56, "#2a343c", 0, "", 10);
        g.disc(lx + 12, ly, 22, blend("#11161a", pure[i], v));
        g.shine(lx + 12, ly, 70, pure[i], v);
        list(3, (k) => {
          const end: Point = [x - 74 + k * 12, y - 60 + k * 26];
          g.line([[lx + 30, ly], end], fade(pure[i], v * 0.6), 4);
          const run = (t * 0.9 + k * 0.33 + i * 0.1) % 1;
          if (v) g.disc(lx + 30 + (end[0] - lx - 30) * run, ly + (end[1] - ly) * run, 5, fade(pure[i], v));
          const w = v * back[i];
          const out: Point = [860, 130 + i * 22 + k * 7];
          if (w > 0.02) { g.line([end, out], fade(pure[i], w * 0.6), 4); g.disc(end[0] + (out[0] - end[0]) * run, end[1] + (out[1] - end[1]) * run, 5, fade(pure[i], w)); }
        });
      });
      eye(g, 905, 160, 1.4, -1);
      const seen = hex(lamps.map((v, i) => v * back[i]));
      const dark = blend(seen, "#020304", 0.75);
      const body = c.createRadialGradient(x - 40, y - 40, 8, x, y, 130);
      body.addColorStop(0, blend(seen, table, 0.45));
      body.addColorStop(0.35, seen);
      body.addColorStop(1, dark);
      c.beginPath();
      if (kind === 0) { c.moveTo(x, y - 66); c.bezierCurveTo(x + 60, y - 118, x + 140, y - 60, x + 106, y + 40); c.bezierCurveTo(x + 80, y + 118, x + 34, y + 116, x, y + 100); c.bezierCurveTo(x - 34, y + 116, x - 80, y + 118, x - 106, y + 40); c.bezierCurveTo(x - 140, y - 60, x - 60, y - 118, x, y - 66); }
      if (kind === 1) { c.moveTo(x - 130, y + 70); c.bezierCurveTo(x - 90, y - 90, x + 50, y - 120, x + 140, y - 60); c.bezierCurveTo(x + 110, y + 60, x - 20, y + 130, x - 130, y + 70); }
      if (kind === 2) { c.ellipse(x, y + 14, 118, 82, -0.3, 0, tau); }
      if (kind === 3) { c.moveTo(x - 110, y - 80); c.lineTo(x + 90, y - 100); c.lineTo(x + 120, y + 80); c.lineTo(x - 90, y + 100); c.closePath(); }
      if (kind === 4) { c.moveTo(x - 100, y + 60); c.lineTo(x - 80, y - 40); c.lineTo(x - 10, y - 86); c.lineTo(x + 80, y - 50); c.lineTo(x + 110, y + 50); c.lineTo(x + 20, y + 100); c.closePath(); }
      c.fillStyle = body;
      c.fill();
      if (kind === 0) g.line([[x, y - 64], [x + 8, y - 96], [x + 24, y - 118]], "#5a3a1c", 8);
      if (kind === 1) g.line([[x - 150, y + 92], [x - 130, y + 70], [x + 120, y - 50]], dark, 5);
      // How much of every colour comes back.
      ["к", "з", "с"].forEach((name, i) => {
        const X = 800 + i * 62;
        g.box(X, 440, 40, 200, "#0a1014", 0, "", 6);
        if (lamps[i]) g.box(X, 540 - lamps[i] * 100, 40, lamps[i] * 200, fade(pure[i], 0.28), 0, "", 6);
        const h = lamps[i] * back[i] * 200;
        if (h > 1) g.box(X, 540 - h / 2, 40, h, pure[i], 0, "", 6);
        void name;
      });
      g.text("пришло и отразилось", 862, 564, "#a9bfb4", 16);
      const v = lamps.map((v, i) => v * back[i]);
      const most = max(...v);
      const on = v.map((x) => x > most * 0.55);
      const name = most < 0.12 ? "чёрный" : on.join() === "true,true,true" ? "белый или серый" : on.join() === "true,true,false" ? "жёлтый" : on.join() === "true,false,true" ? "пурпурный" : on.join() === "false,true,true" ? "голубой" : on[0] ? "красный" : on[1] ? "зелёный" : "синий";
      return [["Видим цвет", name], ["Отразилось", `${show(Math.round(((v[0] + v[1] + v[2]) / 3) * 100))} %`], ["Поглотилось", `${show(Math.round(((lamps[0] + lamps[1] + lamps[2]) / 3) * 100) - Math.round(((v[0] + v[1] + v[2]) / 3) * 100))} %`]];
    },
  },
  4: {
    law: "\\lambda_{\\text{погл}} = \\lambda_{\\text{изл}}",
    what: "Раскалённое тело даёт сплошную радугу. Разреженный газ светит только отдельными линиями, у каждого газа своими. А если белый свет проходит через холодный газ, тот съедает ровно те же линии, которые сам умеет испускать.",
    use: "По тёмным линиям на Солнце нашли гелий раньше, чем на Земле.",
    tries: [
      ["Нить лампы", [0, 0, 2800], "Сплошной спектр, без пропусков. Красного больше, чем синего."],
      ["Водород", [1, 0, 2800], "Четыре линии: красная, голубая и две фиолетовые. Свет газа розовый."],
      ["Поглощение", [2, 2, 5800], "Чёрная линия точно на месте жёлтой линии натрия."],
    ],
    knobs: [["Вид спектра", ["Сплошной", "Линейчатый", "Поглощения"], 0], ["Газ", ["Водород", "Гелий", "Натрий", "Ртуть", "Неон"], 0], ["Температура нити", "К", 1500, 7000, 100, 3000]],
    draw(g, [kind, gas, T], t) {
      const name = names[gas];
      const lines = linesOf(gases[name]);
      const top = max(planck(380, T), planck(560, T), planck(760, T));
      const hot = (nm: number) => planck(nm, T) / top;
      const power = (nm: number) => (kind === 0 ? hot(nm) : kind === 1 ? lines(nm) : hot(nm) * (1 - 0.95 * lines(nm)));
      const own = kind === 1 ? glows[name] : mixLight(hot, 1.4);
      const y = 150;
      if (kind !== 1) { g.shine(120, y, 60 + T / 45, own); bulb(g, 120, y, 56, 0.2, own); g.line(list(21, (i): Point => [94 + i * 2.6, y + (i % 2 ? 10 : -10)]), heat(T), 5); }
      else { g.shine(140, y, 180, own); g.box(140, y, 44, 180, fade(own, 0.8), 0, "", 22); for (const s of [-1, 1]) g.box(140, y + s * 96, 26, 20, steel, 0, "", 4); g.text(name, 140, 290, white, 20); }
      if (kind === 2) { g.box(330, y, 130, 130, fade(glows[name], 0.22), 0, "", 14); list(18, (i) => g.disc(276 + chance(i) * 108, y - 54 + chance(i + 50) * 108 + sin(t * 3 + i) * 4, 4, white)); g.text(`холодный ${name}`, 330, y + 90, white, 17); }
      g.line([[kind === 1 ? 170 : 180, y], [520, y]], own, 7);
      // A little prism throws the fan on the strip.
      g.area([[560, 80], [505, 200], [615, 200]], "#9fdcff30", "#dff4ff", 3);
      g.c.save();
      g.c.globalCompositeOperation = "lighter";
      list(77, (i) => { const nm = 760 - i * 5; const p = kind === 1 ? gases[name].reduce((s, [at, k]) => max(s, abs(at - nm) < 2.6 ? k : 0), 0) : power(nm); if (p > 0.03) g.line([[572, y], [60 + ((nm - 380) / 380) * 880, 320]], fade(light(nm), p * (kind === 1 ? 0.8 : 0.2)), kind === 1 ? 4 : 7); });
      g.c.restore();
      strip(g, 60, 320, 880, 90, power);
      const at = (nm: number) => 60 + ((nm - 380) / 380) * 880;
      list(8, (i) => g.text(String(400 + i * 50), at(400 + i * 50), 430, "#a9bfb4", 15));
      g.graph({ at: [60, 474, 880, 76], x: [380, 760, "нм"], y: [0, 1.1, ""], lines: [[list(441, (i): Point => { const nm = 380 + (i / 440) * 380; return [nm, power(nm)]; }), kind === 1 ? own : gold]] });
      return [["Спектр", ["сплошной", "линейчатый", "поглощения"][kind]], ["Источник", ["твёрдое тело или плотный газ", "горячий разреженный газ", "холодный газ перед лампой"][kind]], ["Линий", kind ? String(gases[name].length) : "нет, все цвета подряд"]];
    },
  },
  5: {
    law: "\\text{набор линий} = \\text{отпечаток пальцев элемента}",
    what: "Вверху спектр неизвестной пробы, внизу – эталон элемента. Меняй эталон и смотри, все ли его линии нашлись в пробе. Если да, элемент там есть. Так можно узнать состав того, до чего нельзя дотянуться.",
    use: "По спектру узнают состав звёзд, качество стали, яд в еде и сорт краски на старой картине.",
    tries: [
      ["Солнце и гелий", [0, 1], "Все линии гелия на месте. Его так и назвали, по-гречески «солнце»."],
      ["Уличный фонарь", [1, 2], "Жёлтый свет фонаря даёт натрий: линия 589 нм."],
      ["Не подходит", [2, 0], "Линий водорода в вывеске нет: внутри другой газ. Найди какой."],
    ],
    knobs: [["Проба", ["Солнце", "Фонарь", "Вывеска", "Лампа дневного света"], 0], ["Эталон", ["Водород", "Гелий", "Натрий", "Ртуть", "Неон"], 0]],
    draw(g, [probe, gas], t) {
      const made = [["водород", "гелий", "натрий"], ["натрий"], ["неон"], ["ртуть"]][probe];
      const all = made.flatMap((m) => gases[m]);
      const dark = probe === 0;
      const lines = linesOf(all);
      const power = (nm: number) => (dark ? 0.95 * (1 - 0.92 * lines(nm)) : probe === 3 ? max(lines(nm), 0.22) : lines(nm));
      const [x, w] = [80, 840];
      const at = (nm: number) => x + ((nm - 380) / 380) * w;
      const color = dark ? "#fff0c8" : probe === 3 ? "#dfe8ff" : glows[made[0]];
      g.shine(500, 66, 170, color);
      if (dark) g.ball(500, 66, 44, gold);
      else if (probe === 2) g.text("ОТКРЫТО", 500, 66, color, 46);
      else g.box(500, 66, probe === 1 ? 70 : 260, 34, color, 0, "", 17);
      strip(g, x, 150, w, 120, power);
      g.text("проба", x - 8, 134, white, 18, "left");
      const name = names[gas];
      strip(g, x, 400, w, 120, linesOf(gases[name]));
      g.text(`эталон: ${name}`, x - 8, 384, white, 18, "left");
      let found = 0;
      for (const [nm] of gases[name]) {
        const yes = all.some(([q]) => abs(q - nm) < 2);
        found += yes ? 1 : 0;
        g.line([[at(nm), 274], [at(nm), 396]], yes ? green : fade(red, 0.8), 3, yes ? [] : [7, 8]);
        g.ball(at(nm), 335, 9, yes ? green : red);
      }
      list(8, (i) => g.text(String(400 + i * 50), at(400 + i * 50), 542, "#a9bfb4", 15));
      const here = found === gases[name].length;
      g.text(here ? `${name} есть` : `${name}: нет`, 500, 578, here ? green : red, 24);
      void t;
      return [["Совпало линий", `${found} из ${gases[name].length}`], ["Элемент в пробе", here ? "есть" : "нет"], ["Линии пробы", dark ? "тёмные: свет съел холодный газ" : "яркие: светит сам газ"]];
    },
  },
  6: {
    law: "\\lambda_{max} = \\frac{2{,}9 \\cdot 10^{-3}}{T}",
    what: "За красным и фиолетовым спектр не заканчивается. Переключай камеры. Тепловизор видит, как светится тепло: рука и чайник горят в темноте. Ультрафиолет заставляет светиться краску. Рентген проходит сквозь кожу и показывает кости.",
    use: "Тепловизор находит щели в окнах и людей в дыму, ультрафиолет проверяет деньги, а рентген – переломы.",
    tries: [
      ["Тепловизор", [1, 90], "Чайник горячий, рука тёплая, стол холодный. Свет для этого не нужен."],
      ["Ультрафиолет", [2, 90], "На купюре вспыхнули метки, которых не видно глазом."],
      ["Рентген", [3, 90], "Мягкие ткани прозрачны, кости и металл – нет."],
    ],
    knobs: [["Камера", ["Глаз", "Тепловизор", "Ультрафиолет", "Рентген"], 0], ["Температура чайника", "°C", 10, 100, 5, 90]],
    draw(g, [cam, T], t) {
      const { c } = g;
      const warm = (deg: number) => { const k = clamp((deg - 12) / 76) ** 0.65; return k < 0.35 ? blend("#120a40", "#8a1a8f", k / 0.35) : k < 0.7 ? blend("#8a1a8f", "#ff7a1a", (k - 0.35) / 0.35) : blend("#ff7a1a", "#fff6c0", (k - 0.7) / 0.3); };
      const back = ["#25323a", warm(20), "#0c0620", "#04080c"][cam];
      g.area([[30, 40], [970, 40], [970, 470], [30, 470]], back);
      g.area([[30, 400], [970, 400], [970, 470], [30, 470]], ["#6a4a2c", warm(23), "#150a2c", "#0c151c"][cam]);
      // The hand.
      const skin = ["#e8b48c", warm(34), "#3a2560", "#5f7c9028"][cam];
      const fingers: [number, number, number, number][] = [[-62, -10, -0.95, 96], [-34, -72, -0.22, 128], [-6, -80, -0.04, 146], [22, -74, 0.12, 132], [48, -60, 0.32, 104]];
      const [hx, hy] = [250, 300];
      c.lineCap = "round";
      const tip = ([dx, dy, a, long]: [number, number, number, number], k: number): Point => [hx + dx + sin(a) * long * k, hy + dy - cos(a) * long * k];
      if (cam === 3) c.globalAlpha = 0.4;
      const flesh = cam === 3 ? "#5f7c90" : skin;
      for (const f of fingers) g.line([tip(f, -0.3), tip(f, 1)], flesh, 30);
      g.box(hx - 4, hy, 118, 150, flesh, 0, "", 40);
      g.box(hx - 4, hy + 110, 82, 130, flesh, 0, "", 20);
      c.globalAlpha = 1;
      if (cam === 1) { for (const f of fingers) g.line([tip(f, 0.75), tip(f, 1)], warm(29), 26); g.shine(hx, hy, 90, warm(37), 0.7); }
      if (cam === 0) for (const f of fingers) g.disc(...tip(f, 0.98), 8, "#f6d4c0", 10);
      if (cam === 2) for (const f of fingers) g.disc(...tip(f, 0.98), 8, "#a8b8ff", 10);
      if (cam === 3) {
        const bone = "#e6f2fa";
        fingers.forEach((f, i) => {
          const n = i ? 3 : 2;
          list(n, (k) => { const [a, b] = [tip(f, 0.08 + (k * 0.92) / n), tip(f, 0.02 + ((k + 1) * 0.92) / n)]; g.line([a, b], bone, 10); g.disc(...a, 8, bone); g.disc(...b, 7, bone); });
          g.line([tip(f, 0), [hx - 6 + f[0] * 0.42, hy + 56]], bone, 11);
        });
        list(7, (i) => g.disc(hx - 34 + (i % 4) * 19, hy + 64 + floor(i / 4) * 17, 10, bone));
        for (const s of [-1, 1]) g.line([[hx - 4 + s * 16, hy + 96], [hx - 4 + s * 15, hy + 172]], bone, 17);
        g.ring(...tip(fingers[3], 0.3), 17, white, 9);
      } else g.ring(...tip(fingers[3], 0.22), 15, cam === 0 ? gold : cam === 1 ? warm(27) : "#5a4a90", 6);
      // The kettle.
      const [kx, ky] = [560, 330];
      const pot = ["#b8c6d2", warm(T), "#33305c", "#c9dbe8"][cam];
      if (cam === 3) c.globalAlpha = 0.85;
      g.area([[kx - 80, ky + 72], [kx - 62, ky - 60], [kx + 62, ky - 60], [kx + 80, ky + 72]], pot, cam === 0 ? white : "", 3);
      g.line([[kx + 72, ky + 10], [kx + 122, ky - 50]], pot, 20);
      g.line([[kx - 60, ky - 46], [kx - 120, ky - 30], [kx - 116, ky + 34], [kx - 74, ky + 46]], ["#6a4a34", warm(26), "#1c1838", "#5f7c90"][cam], 13);
      g.disc(kx, ky - 68, 17, ["#6a4a34", warm(30), "#1c1838", "#5f7c90"][cam]);
      c.globalAlpha = 1;
      if (cam === 1) g.shine(kx, ky + 10, 150, warm(T), clamp((T - 30) / 90) * 0.7);
      if (T > 80 && cam < 2) list(4, (i) => g.shine(kx + 130 + sin(t * 2 + i) * 10, ky - 70 - ((t * 40 + i * 30) % 120), 26, cam ? warm(55) : "#dfeaf0", 0.4));
      if (cam === 0 && T > 95) flame(g, kx, ky + 118, 0.7, t, 1.6);
      // The banknote.
      const [bx, by] = [830, 300];
      g.box(bx, by, 220, 116, ["#9dbb9a", warm(21), "#171035", "#0f1a22"][cam], -0.08, "", 4);
      if (cam === 0) { g.ring(bx - 40, by, 32, "#5f8a66", 4); g.text("100", bx + 48, by, "#3f6a4a", 34); }
      if (cam === 2) { list(26, (i) => g.line([[bx - 96 + ((i * 37) % 190), by - 40 + ((i * 53) % 80)], [bx - 90 + ((i * 37) % 190), by - 34 + ((i * 53) % 80)]], [green, "#ff5a8a", "#5ad0ff"][i % 3], 3)); g.text("100", bx + 42, by, "#d8ff4a", 40); g.shine(bx + 42, by, 80, green, 0.6); g.ring(bx - 44, by, 30, "#ff9a3a", 6); }
      g.ring(0, 0, 0, white, 1);
      g.line([[30, 40], [970, 40], [970, 470], [30, 470], [30, 40]], steel, 8);
      // Where the camera looks on the scale of waves.
      const at = (p: number) => 60 + ((p + 11) / 7) * 880;
      const zones: [number, number, string][] = [[-11, -8, "#3f7fd8"], [-8, -6.42, "#7a4bd8"], [-6.42, -6.12, green], [-6.12, -4, "#b8322a"]];
      const mine = [2, 3, 1, 0][cam];
      zones.forEach(([a, b, color], i) => { g.area([[at(a), 505], [at(b), 505], [at(b), 535], [at(a), 535]], fade(color, i === mine ? 1 : 0.25), i === mine ? white : "", 3); });
      ["рентген", "УФ", "", "инфракрасные"].forEach((n, i) => n && g.text(n, (at(zones[i][0]) + at(zones[i][1])) / 2, 520, i === mine ? white : "#8a9aa4", 17));
      g.text("видимый", at(-6.27), 556, mine === 2 ? white : "#8a9aa4", 16);
      const peak = 2.9e-3 / (T + 273);
      return [["Камера ловит волны", ["0,38–0,76 мкм", "8–14 мкм", "0,3–0,38 мкм", "около 0,05 нм"][cam]], ["Чайник светит сильнее всего на", show(peak * 1e6, "мкм")], ["Рука", show((2.9e-3 / 307) * 1e6, "мкм")]];
    },
  },
} as Scenes;
