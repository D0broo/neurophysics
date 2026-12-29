import { abs, asin, blend, blue, chance, clamp, cos, fade, floor, glass, gold, green, hypot, light, list, max, min, mix, mod, orange, rad, red, show, sin, sqrt, steel, tan, tau, violet, water, white, type Pen, type Point, type Scenes, type Solid } from "../kit";
import { mixLight } from "../optics";
import { pool } from "../waves/mechanical-waves";

const nm: [string, string, number, number, number, number] = ["Длина волны", "нм", 400, 700, 10, 550];
// What stands on a screen: a brightness from 0 to 1 for every height.
function shine(g: Pen, x: number, y: number, w: number, h: number, color: string, power: (y: number) => number) {
  for (let i = 0; i < h; i += 2) {
    g.c.fillStyle = blend("#030506", color, clamp(power(y + i)));
    g.c.fillRect(x, y + i, w, 2.6);
  }
  g.line([[x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y]], "#ffffff50", 2);
}
const bright = (g: Pen, x: number, y: number, w: number, h: number, color: string, power: (y: number) => number) =>
  g.line(list(h / 2 + 1, (i): Point => [x + clamp(power(y + i * 2)) * w, y + i * 2]), color, 3);
const bessel = (x: number) => list(24, (i) => { const a = ((i + 0.5) * Math.PI) / 24; return cos(a - x * sin(a)); }).reduce((a, b) => a + b, 0) / 24;

export default {
  1: {
    law: "\\Delta x = \\frac{\\lambda L}{d}",
    what: "Из двух щелей расходятся одинаковые волны. Где гребень встретил гребень, свет усилился. Где гребень встретил впадину, свет плюс свет дал темноту! На экране это полосы. Закрой одну щель, и полосы исчезнут.",
    use: "Этим опытом Юнг доказал в 1801 году, что свет – волна. По сдвигу таких полос поймали гравитационные волны.",
    tries: [
      ["Красный шире", [700, 0.2, 2, 0], "Волна длиннее, и полосы разошлись: 7 мм вместо 5,5."],
      ["Щели ближе", [550, 0.1, 2, 0], "Щели вдвое ближе, полосы вдвое шире."],
      ["Закрыть щель", [550, 0.2, 2, 1], "Мешать волнам некому, экран освещён ровно."],
    ],
    knobs: [nm, ["Между щелями", "мм", 0.1, 0.4, 0.02, 0.2], ["До экрана", "м", 1, 3, 0.1, 2], ["Щели", ["Обе", "Одна"], 0]],
    draw(g, [l, d, L, one], t) {
      const color = light(l);
      const [wave, gap, far] = [l * 0.0327, d * 600, L * 187];
      const [x0, y0] = [110, 290];
      const [a, b] = [y0 - gap / 2, y0 + gap / 2];
      const k = tau / wave;
      const w = t * 5;
      pool(g, (x, y) => {
        if (x < x0) return sin(k * (x - x0) - w) * 0.8;
        const r1 = hypot(x - x0, y - a);
        const r2 = hypot(x - x0, y - b);
        const fall = 1.1 / (1 + r1 / 500);
        return one ? sin(k * r1 - w) * 0.6 * fall : ((sin(k * r1 - w) + sin(k * r2 - w)) / 2) * fall;
      }, [20, 30, x0 - 20 + far, 520], 4, blend(color, white, 0.25), "#020406", blend("#020406", color, 0.2));
      // The wall with the slits.
      const holes = one ? [a] : [a, b];
      let from = 30;
      for (const h of [...holes, 9999]) { const to = min(550, h - 8); g.box(x0, (from + to) / 2, 14, to - from, steel, 0, "", 2); from = h + 8; }
      const sx = x0 + far;
      g.box(sx + 5, y0, 10, 520, "#d8e2ea", 0, "", 2);
      const power = (y: number) => (one ? 0.32 : cos((Math.PI * (hypot(far, y - a) - hypot(far, y - b))) / wave) ** 2);
      shine(g, 760, 30, 100, 520, color, power);
      bright(g, 880, 30, 90, 520, color, power);
      g.text("экран", 810, 572, white, 17);
      g.text("яркость", 925, 572, white, 17);
      const step = (l * 1e-6 * L * 1000) / d;
      const px = step * 10.2;
      if (!one && px < 240) g.span(750, y0, 750, y0 - px, show(step, "мм"), white, 30);
      return [["Между полосами", one ? "полос нет" : show(step, "мм")], ["В середине", one ? "ровный свет" : "ярче в 4 раза, чем от одной щели"], ["На рисунке", "волны сильно увеличены"]];
    },
  },
  2: {
    law: "2nh\\cos\\gamma = \\left(k + \\tfrac{1}{2}\\right)\\lambda",
    what: "Свет отражается от верха плёнки и от её низа. Второй луч прошёл чуть больше и отстал. Для одних цветов волны сложились, для других погасились, и прозрачная плёнка стала цветной. Меняй толщину и следи за цветом.",
    use: "Так светятся пузыри, бензин в луже и крылья бабочек. А плёнка на объективе гасит блики.",
    tries: [
      ["Почти лопнул", [20, 0], "Плёнка намного тоньше волны. Все цвета погасились, и пузырь наверху чёрный: сейчас лопнет."],
      ["Золотой", [140, 0], "Погасился синий, остались жёлтые цвета."],
      ["Без бликов", [100, 2], "Плёнка в четверть волны гасит отражение от линзы, и бликов почти нет."],
    ],
    knobs: [["Толщина плёнки", "нм", 10, 1200, 10, 350], ["Плёнка", ["Мыльный пузырь", "Бензин на луже", "Линза с покрытием"], 0]],
    draw(g, [h, kind], t) {
      const n = [1.33, 1.45, 1.38][kind];
      // One of the two reflections loses half a wave, on a covered lens both do.
      const back = (h: number) => (l: number) => { const p = (tau * n * h) / l; return kind === 2 ? 0.12 + 0.88 * cos(p) ** 2 : sin(p) ** 2; };
      const color = (h: number) => mixLight(back(max(0, h)), kind === 2 ? 1 : 1.35);
      const { c } = g;
      const [x, y, r] = [240, 260, 190];
      const film = c.createLinearGradient(0, y - r, 0, y + r);
      if (kind === 0) {
        list(33, (i) => film.addColorStop(i / 32, color(h * (0.25 + 1.5 * (i / 32)))));
        c.save();
        c.beginPath();
        c.arc(x, y, r, 0, tau);
        c.clip();
        c.globalAlpha = 0.85;
        // Bands of one thickness flow down a little.
        for (let i = 0; i < 76; i++) {
          const q = i / 75;
          const wave = (px: number) => y - r + q * 2 * r + sin(px / 60 + t * 0.5 + q * 5) * 9;
          g.line(list(13, (j): Point => [x - r + j * 32, wave(j * 32)]), color(h * (0.25 + 1.5 * q)), 7);
        }
        c.globalAlpha = 1;
        const dark = c.createRadialGradient(x, y, r * 0.3, x, y, r);
        dark.addColorStop(0, "#02060ab0");
        dark.addColorStop(0.75, "#02060a50");
        dark.addColorStop(1, "#ffffff30");
        c.fillStyle = dark;
        c.fillRect(x - r, y - r, 2 * r, 2 * r);
        c.restore();
        g.ring(x, y, r, "#ffffff90", 3);
        g.shine(x - 80, y - 95, 50, white, 0.9);
        g.shine(x + 90, y + 100, 34, white, 0.5);
      } else if (kind === 1) {
        g.area([[20, 90], [460, 90], [460, 450], [20, 450]], "#20262b");
        list(60, (i) => g.disc(20 + chance(i) * 440, 90 + chance(i + 60) * 360, 2 + chance(i + 9) * 3, "#363e45"));
        for (let i = 26; i > 0; i--) {
          const q = i / 26;
          c.beginPath();
          list(49, (j) => { const a = (j / 48) * tau; const w = 1 + 0.13 * sin(a * 3 + 1 + t * 0.15) + 0.07 * sin(a * 5 - t * 0.2); c.lineTo(x + cos(a) * 205 * q * w, y + 10 + sin(a) * 150 * q * w); });
          c.fillStyle = q > 0.97 ? "#0d1a22" : blend("#0d1a22", color(h * (1.35 - 0.95 * q)), 0.85);
          c.fill();
        }
      } else {
        g.disc(x, y, r + 14, "#10161b");
        g.ring(x, y, r + 6, steel, 16);
        const seen = c.createRadialGradient(x - 40, y - 50, 10, x, y, r);
        seen.addColorStop(0, blend("#0a0f14", color(h), 0.6));
        seen.addColorStop(1, "#04070a");
        g.disc(x, y, r - 4, "#000");
        c.fillStyle = seen;
        c.fill();
        const glare = mix(0.05, 1, list(12, (i) => back(h)(430 + i * 20)).reduce((a, b) => a + b, 0) / 12 - 0.12);
        g.box(x - 66, y - 84, 88, 62, fade(color(h), glare), -0.2, "", 8);
        g.box(x + 62, y + 88, 44, 30, fade(color(h), glare * 0.6), -0.2, "", 6);
      }
      // The film under a strong magnifier.
      const [fx, fy, fw] = [520, 250, 440];
      const fh = 20 + h * 0.13;
      const back2 = kind ? (kind === 1 ? water : glass) : "";
      if (back2) g.area([[fx, fy + fh], [fx + fw, fy + fh], [fx + fw, 470], [fx, 470]], fade(back2, 0.4));
      g.area([[fx, fy], [fx + fw, fy], [fx + fw, fy + fh], [fx, fy + fh]], "#9fe0ff40", "#dff6ff", 2);
      const tilt = 46;
      const top: Point = [640, fy];
      const low: Point = [640 + fh * 0.28, fy + fh];
      const out: Point = [640 + fh * 0.56, fy];
      const lift = 190;
      g.ray([[top[0] - tilt * 2, fy - lift], top], white, 4);
      g.ray([top, [top[0] + tilt * 2, fy - lift]], gold, 4);
      g.ray([top, low, out], fade(orange, 0.9), 3, false);
      g.ray([out, [out[0] + tilt * 2, fy - lift]], orange, 4);
      g.span(fx + 22, fy, fx + 22, fy + fh, "", white);
      g.text(`${h} нм`, fx + 74, fy + fh / 2, white, 18);
      g.text("1", top[0] + tilt * 2, fy - lift - 14, gold, 20);
      g.text("2", out[0] + tilt * 2 + (fh < 60 ? 14 : 0), fy - lift - 14, orange, 20);
      // How strongly every colour is reflected.
      g.graph({ at: [845, 70, 120, 90], x: [400, 700, "нм"], y: [0, 1.05, ""], lines: [[back(h), white]] });
      // All thicknesses in a row.
      for (let i = 0; i < 880; i += 4) { c.fillStyle = color((i / 880) * 1200); c.fillRect(60 + i, 500, 4.6, 46); }
      const at = 60 + (h / 1200) * 880;
      g.line([[at, 490], [at, 556]], white, 5);
      g.grab(at, 523, (px) => ({ 0: ((px - 60) / 880) * 1200 }), 22);
      list(7, (i) => g.text(String(i * 200), 60 + (i * 880) / 6, 574, "#a9bfb4", 15));
      const best = list(31, (i) => 400 + i * 10).reduce((a, l) => (back(h)(l) > back(h)(a) ? l : a), 400);
      const way = 2 * n * h;
      return [["Второй луч прошёл больше на", show(way, "нм")], ["Сильнее всего отражается", h < 60 && !kind ? "ничего" : show(best, "нм")], ["Показатель плёнки", show(n)]];
    },
  },
  3: {
    law: "a\\sin\\varphi = k\\lambda",
    what: "Свет проходит сквозь узкую щель. Пока щель намного шире волны, получается ровный луч. Сузь её до нескольких волн, и свет разойдётся веером, даже туда, где должна быть тень. Чем уже щель, тем шире веер!",
    use: "Из-за дифракции звезда в телескопе – не точка, а кружок. Поэтому строят огромные зеркала, и поэтому в обычный микроскоп не видно атомов.",
    tries: [
      ["Широкая щель", [5, 550, 0], "Щель в 9 волн: виден почти ровный луч с размытыми краями."],
      ["Узкая", [0.7, 550, 0], "Щель чуть шире волны: свет расходится во все стороны."],
      ["Круглое отверстие", [1.5, 650, 1], "Светлый кружок и кольца вокруг. Так выглядит звезда в телескопе."],
    ],
    knobs: [["Ширина отверстия", "мкм", 0.5, 5, 0.1, 1.5], nm, ["Отверстие", ["Щель", "Круглое"], 0]],
    make: () => ({ key: "", re: [] as number[], im: [] as number[] }),
    draw(g, [a, l, round], t, s) {
      const color = light(l);
      const k = tau / (l * 0.04);
      const wide = a * 40;
      const [x0, y0] = [130, 290];
      const n = Math.ceil(wide / 9) + 1;
      const key = `${a} ${l}`;
      const fresh = s.key !== key;
      s.key = key;
      const w = t * 5;
      const [cw, sw] = [cos(w), sin(w)];
      let i = 0;
      // Every point of the slit sends its own round wave. The sum is kept until a knob is turned.
      pool(g, (x, y) => {
        if (fresh) {
          let [re, im] = [0, 0];
          if (x < x0) { re = sin(k * (x - x0)) * 0.8; im = cos(k * (x - x0)) * 0.8; }
          else for (let j = 0; j < n; j++) {
            const r = hypot(x - x0, y - y0 + wide / 2 - (wide * j) / (n - 1)) + 4;
            const q = ((5.5 / sqrt(r)) * (wide / 40 + 0.6)) / n;
            re += sin(k * r) * q;
            im += cos(k * r) * q;
          }
          s.re[i] = re;
          s.im[i] = im;
        }
        const v = s.re[i] * cw - s.im[i] * sw;
        i++;
        return v;
      }, [20, 30, 600, 520], 5, blend(color, white, 0.25), "#020406", blend("#020406", color, 0.2));
      g.box(x0, (30 + y0 - wide / 2) / 2, 14, y0 - wide / 2 - 30, steel, 0, "", 2);
      g.box(x0, (550 + y0 + wide / 2) / 2, 14, 550 - y0 - wide / 2, steel, 0, "", 2);
      const edge = (l / 1000 / a) * (round ? 1.22 : 1);
      const angle = edge < 1 ? asin(edge) : NaN;
      if (edge < 1) for (const q of [-1, 1]) g.line([[x0, y0], [x0 + 480, y0 + q * tan(angle) * 480]].map(([x, y]): Point => (abs(y - y0) > 255 ? [x0 + 255 / tan(angle), y0 + q * 255] : [x, y])), white, 2, [9, 8]);
      const at = (deg: number) => { const x = ((Math.PI * a * 1000) / l) * sin(deg * rad); return abs(x) < 1e-3 ? 1 : round ? ((2 * bessel(x)) / x) ** 2 : (sin(x) / x) ** 2; };
      const seen = (deg: number) => at(deg) ** 0.45;
      const { c } = g;
      if (round) {
        g.area([[660, 30], [970, 30], [970, 340], [660, 340]], "#030506");
        for (let r = 154; r > 0; r -= 2) g.disc(815, 185, r, blend("#030506", color, seen((r / 154) * 60)));
      } else for (let i = 0; i < 310; i += 2) { c.fillStyle = blend("#030506", color, seen(((i - 155) / 155) * 60)); c.fillRect(660 + i, 30, 2.6, 310); }
      g.line([[660, 30], [970, 30], [970, 340], [660, 340], [660, 30]], steel, 5);
      g.graph({ at: [680, 400, 280, 130], x: [-60, 60, "φ, °"], y: [0, 1.05, "яркость"], lines: [[at, color]] });
      return [["Щель шире волны", `в ${show((a * 1000) / l)} раза`], ["Первая темнота под углом", edge < 1 ? show(angle / rad, "°") : "темноты нет"], ["Центральное пятно", edge < 1 ? show((2 * angle) / rad, "°") : "на весь экран"]];
    },
  },
  4: {
    law: "d\\sin\\varphi = k\\lambda",
    what: "Решётка – это тысячи одинаковых щелей. Волны от всех щелей складываются только в нескольких точных направлениях, а везде ещё гасятся. У каждого цвета направление своё, поэтому белый свет расходится в радуги.",
    use: "Дорожки на компакт-диске – решётка с шагом 1,6 мкм, поэтому он переливается. Решётками изучают свет звёзд.",
    tries: [
      ["Редкая", [100, 0, 550], "Шаг 10 мкм: радуги узкие, зато их много."],
      ["Диск CD", [625, 0, 550], "Шаг 1,6 мкм: радуги широкие, вторая уже дальше 40°."],
      ["Лазер", [300, 1, 650], "Одна длина волны, поэтому вместо радуг отдельные точки."],
    ],
    knobs: [["Штрихов на миллиметр", "", 50, 1200, 25, 300], ["Свет", ["Белый", "Лазер"], 0], ["Волна лазера", "нм", 400, 700, 10, 630]],
    draw(g, [N, laser, l]) {
      const d = 1e6 / N; // nm
      const [x0, y0, R] = [210, 300, 470];
      const beam = laser ? light(l) : white;
      g.ray([[0, y0], [x0, y0]], beam, 9);
      const { c } = g;
      // The screen is an arc, so that all angles are seen the same.
      const p = (a: number, r: number): Point => [x0 + cos(a) * r, y0 + sin(a) * r * 1.02];
      const arc = (r: number) => list(61, (i) => p(((i / 60) * 2 - 1) * 1.22, r));
      c.save();
      c.beginPath();
      c.rect(0, 12, 1000, 576);
      c.clip();
      g.line(arc(R + 14), "#26333d", 34);
      g.line(arc(R + 34), steel, 5);
      c.globalCompositeOperation = "lighter";
            const top = floor(d / 400);
      for (let k = -min(6, top); k <= min(6, top); k++) {
        if (!k) { g.line([[x0, y0], p(0, R)], fade(beam, 0.7), 7); g.line([p(0, R), p(0, R + 28)], beam, 10); continue; }
        // As many colours as there is room for on the screen.
        const wide = (300 / d) * R * abs(k);
        const n = clamp(floor(wide / 2.4), 7, 61);
        for (const w of laser ? [l] : list(n, (i) => 400 + (i * 300) / (n - 1))) {
          const s = (k * w) / d;
          if (abs(s) > 0.93) continue;
          const a = asin(s);
          const f = 1 / (1 + (abs(k) - 1) * 0.35);
          g.line([[x0, y0], p(a, R)], fade(light(w), (laser ? 0.8 : 0.16) * f), laser ? 4 : 2.5);
          g.line([p(a, R), p(a, R + 28)], fade(light(w), (laser ? 1 : 0.6) * f), laser ? 9 : wide / n + 1.2);
        }
      }
      c.restore();
      for (let k = -4; k <= 4; k++) { const s = (k * (laser ? l : 550)) / d; if (abs(s) < 0.9 && abs(asin(s)) * R > 0) { const q = p(asin(s), R + 62); if (q[1] > 20 && q[1] < 585) g.text(String(k), ...q, white, 20); } }
      g.box(x0, y0, 12, 330, "#9fc4d8", 0, "", 2);
      list(41, (i) => g.line([[x0 - 6, y0 - 160 + i * 8], [x0 + 6, y0 - 160 + i * 8]], "#0b1318", 3));
      // The strokes under a magnifier.
      const [mx, my] = [860, 120];
      g.disc(mx, my, 92, "#0b1318");
      c.save();
      c.beginPath();
      c.arc(mx, my, 92, 0, tau);
      c.clip();
      const step = clamp(d / 110, 9, 182);
      for (let x = -ceil(100 / step) * step; x < 100; x += step) g.box(mx + x, my, step * 0.5, 190, "#9fc4d8", 0, "", 0);
      c.restore();
      g.ring(mx, my, 92, steel, 7);
      g.span(mx - step, my + 112, mx, my + 112, show(d / 1000, "мкм"), gold, 24);
      const s = (laser ? l : 550) / d;
      return [["Шаг решётки", show(d / 1000, "мкм")], [laser ? "Первый максимум" : "Зелёный в первой радуге", s < 1 ? show(asin(s) / rad, "°") : "не помещается"], ["Максимумов с каждой стороны", String(floor(d / (laser ? l : 550)))]];
    },
  },
  5: {
    law: "I = I_0\\cos^2\\varphi",
    what: "В обычном свете волны качаются во все стороны. Поляроид пропускает только те, что качаются вдоль его щелей. Второй поляроид пропустит часть, а если повернуть его поперёк, свет исчезнет. Вставь между ними третий, и свет вернётся!",
    use: "Экраны телефонов работают на поляроидах: посмотри на телефон в поляризационных очках и поверни его. Очки водителя гасят блик от дороги.",
    tries: [
      ["Скрестить", [90, 0], "Щели поперёк друг друга: темнота."],
      ["Третий между ними", [90, 1], "Поляроид посередине повернул колебания, и восьмая часть света прошла."],
      ["Под 45°", [45, 0], "Прошла половина от половины."],
    ],
    knobs: [["Угол поворота", "°", 0, 180, 5, 30], ["Ещё один между ними", ["Нет", "Есть"], 0]],
    view: [-0.5, 0.22],
    draw(g, [deg, three], t) {
      g.mid = [440, 285];
      const f = deg * rad;
      const color = "#ffd86a";
      const plate = (x: number, a: number, shade: string) => {
        const s = 105;
        const u: Solid = [0, cos(a), sin(a)];
        const v: Solid = [0, -sin(a), cos(a)];
        const at = (p: number, q: number): Solid => [x, u[1] * p + v[1] * q, u[2] * p + v[2] * q];
        g.face([at(-s, -s), at(s, -s), at(s, s), at(-s, s)], fade(shade, 0.22), white, 3);
        list(9, (i) => g.face([at(-s + 8, -s + 18 + i * 24), at(s - 8, -s + 18 + i * 24), at(s - 8, -s + 24 + i * 24), at(-s + 8, -s + 24 + i * 24)], fade(shade, 0.75)));
      };
      const wave = (x1: number, x2: number, a: number, size: number, color: string) => {
        const pts = list(floor((x2 - x1) / 9) + 1, (i): Solid => { const x = x1 + i * 9; const h = sin((x - t * 130) / 19) * size; return [x, cos(a) * h, sin(a) * h]; });
        g.wire(pts, color, 5);
        if (size > 6) pts.forEach((p, i) => i % 2 && g.rod([p[0], 0, 0], p, fade(color, 0.35), 2));
      };
      const [p1, p2] = [-130, 190];
      const pm = 30;
      // Waves of all directions before the first polaroid.
      list(4, (i) => wave(-430, p1, (i * Math.PI) / 4, 52, [red, green, blue, gold][i]));
      const mid = three ? f / 2 : 0;
      const E1 = 52;
      const E2 = three ? E1 * cos(f / 2) : E1;
      const E3 = three ? E2 * cos(f / 2) : E1 * cos(f);
      wave(p1, three ? pm : p2, 0, E1, color);
      if (three) wave(pm, p2, mid, E2, orange);
      wave(p2, 400, f, E3, violet);
      plate(p1, 0, blue);
      if (three) plate(pm, mid, green);
      plate(p2, f, violet);
      const I = three ? 0.5 * cos(f / 2) ** 4 : 0.5 * cos(f) ** 2;
      g.put([-450, 0, 0], (x, y, k) => { g.shine(x, y, 90 * k, gold); g.disc(x, y, 20 * k, "#fff3c4"); });
      g.put([425, 0, 0], (x, y, k) => { g.disc(x, y, 58 * k, blend("#05080a", "#fff0c0", sqrt(I * 2))); g.ring(x, y, 58 * k, steel, 5); });
      g.flush();
      g.graph({ at: [70, 440, 260, 100], x: [0, 180, "φ, °"], y: [0, 55, "прошло, %"], lines: [[(d) => 100 * (three ? 0.5 * cos((d * rad) / 2) ** 4 : 0.5 * cos(d * rad) ** 2), gold]], dots: [[deg, I * 100, gold]] });
      return [["Прошло света", `${show(Math.round(I * 1000) / 10)} %`], ["После первого", "50 %"], ["Темнота", three ? "только при 180°" : "при 90°"]];
    },
  },
  6: {
    law: "\\tan\\alpha_Б = n",
    what: "Свет падает на воду. Чёрточки – колебания в плоскости рисунка, точки – колебания поперёк. Отражаются они по-разному. Под углом Брюстера чёрточки не отражаются совсем, и блик становится полностью поляризованным. Лучи при этом расходятся ровно под 90°.",
    use: "Поэтому очки рыбака с поляроидом убирают блик, и в воде видно рыбу. Тот же приём есть у фотографов.",
    tries: [
      ["Угол Брюстера", [53, 0, 0], "Для воды это 53°. В отражённом луче остались только точки."],
      ["Надеть очки", [53, 0, 1], "Поляроид не пропускает точки. Блик погас, и видно рыбу."],
      ["Прямо вниз", [0, 0, 1], "При прямом падении обе доли отражаются одинаково, очки блик не уберут."],
    ],
    knobs: [["Угол падения", "°", 0, 88, 1, 40], ["Поверхность", ["Вода", "Стекло"], 0], ["Поляризационные очки", ["Нет", "Есть"], 0]],
    draw(g, [deg, kind, on], t) {
      const n = kind ? 1.5 : 1.33;
      const fresnel = (deg: number) => { const a = deg * rad; const b = asin(sin(a) / n); const [p, q] = [cos(a), cos(b)]; return [((p - n * q) / (p + n * q)) ** 2, ((n * p - q) / (n * p + q)) ** 2]; };
      const [Rs, Rp] = fresnel(deg);
      const a = deg * rad;
      const b = asin(sin(a) / n);
      const [x, y, r] = [330, 290, 270];
      g.area([[0, y], [660, y], [660, 600], [0, 600]], fade(kind ? glass : water, 0.32));
      g.line([[0, y], [660, y]], white, 3);
      g.line([[x, 30], [x, 560]], "#ffffff60", 2, [9, 8]);
      const ray = (from: Point, dir: Point, s: number, p: number, color: string) => {
        const power = clamp((s + p) / 2);
        if (power < 0.0005) return;
        g.ray([from, [from[0] + dir[0] * r, from[1] + dir[1] * r]], fade(color, max(0.2, power ** 0.35)), 2 + 4 * power ** 0.4, false);
        list(6, (i) => {
          const q = mod(i * 45 + t * 40, r);
          const [px, py] = [from[0] + dir[0] * q, from[1] + dir[1] * q];
          if (i % 2) { const w = 18 * p ** 0.3; if (p > 0.002) g.arrow(px, py, -dir[1] * w, dir[0] * w, green, "", 3); if (p > 0.002) g.arrow(px, py, dir[1] * w, -dir[0] * w, green, "", 3); }
          else if (s > 0.002) g.ball(px, py, 8 * s ** 0.3, red);
        });
      };
      ray([x - sin(a) * r, y - cos(a) * r], [sin(a), cos(a)], 1, 1, gold);
      ray([x, y], [sin(a), -cos(a)], Rs, Rp, gold);
      ray([x, y], [sin(b), cos(b)], 1 - Rs, 1 - Rp, orange);
      const right = 90 + (a / rad - 90) + b / rad;
      const brew = Math.atan(n) / rad;
      if (abs(deg - brew) < 0.7) { const u: Point = [sin(a) * 40, -cos(a) * 40]; const v: Point = [sin(b) * 40, cos(b) * 40]; g.line([[x + u[0], y + u[1]], [x + u[0] + v[0], y + u[1] + v[1]], [x + v[0], y + v[1]]], white, 4); g.text("90°", x + 92, y + 2, white, 20); }
      g.grab(x - sin(a) * r, y - cos(a) * r, (px, py) => ({ 0: abs(Math.atan2(x - px, y - py) / rad) }), 26);
      g.graph({ at: [725, 50, 230, 150], x: [0, 90, "α"], y: [0, 1, "отражение"], lines: [[(d) => fresnel(min(d, 89.9))[0], red], [(d) => fresnel(min(d, 89.9))[1], green]], dots: [[deg, Rs, red], [deg, Rp, green]] });
      // The look on the water with and without the glasses. They let the strokes through.
      const glare = on ? Rp : (Rs + Rp) / 2;
      const { c } = g;
      c.save();
      c.beginPath();
      c.roundRect(690, 270, 280, 280, 20);
      c.clip();
      g.area([[690, 270], [970, 270], [970, 550], [690, 550]], kind ? "#24404a" : "#0f4a66");
      if (kind) { g.box(830, 430, 130, 170, "#c46a4a", 0.1, "", 8); g.text("товар", 830, 430, white, 24); }
      else {
        const fx = 830 + sin(t * 0.6) * 40;
        c.beginPath();
        c.ellipse(fx, 420, 58, 25, 0, 0, tau);
        c.fillStyle = "#ff9a4a";
        c.fill();
        g.area([[fx - 52, 420], [fx - 92, 396 + sin(t * 7) * 6], [fx - 86, 446 + sin(t * 7) * 6]], "#ff7a2a");
        g.disc(fx + 34, 414, 5, "#10161b");
        list(5, (i) => g.line(list(8, (j): Point => [710 + i * 52, 548 - j * 9]).map(([px, py], j): Point => [px + sin(t + i + j * 0.6) * j, py]), "#2f8a5a", 6));
      }
      const k = clamp(glare / 0.12) ** 0.6;
      list(14, (i) => { const w = 80 + chance(i) * 170; const py = 288 + i * 19; const px = 830 + (chance(i + 20) - 0.5) * 90 + sin(t * 1.3 + i) * 8; g.line([[px - w / 2, py], [px + w / 2, py]], fade(white, k * 0.75), 13); });
      if (on) { c.fillStyle = "#20140a38"; c.fillRect(690, 270, 280, 280); }
      c.restore();
      g.line([[690, 290], [690, 530]], steel, 0.1);
      g.text(on ? "через очки" : "без очков", 830, 574, white, 18);
      void right;
      return [["Угол Брюстера", show(brew, "°")], ["Отразилось точек", `${show(Math.round(Rs * 1000) / 10)} %`], ["Отразилось чёрточек", `${show(Math.round(Rp * 1000) / 10)} %`]];
    },
  },
} as Scenes;
const { ceil } = Math;
