import { abs, atan2, blend, blue, chance, clamp, cos, fade, gold, green, hypot, light, list, max, mod, orange, rad, red, show, sin, sqrt, steel, tau, white, type Point, type Scenes } from "../kit";
import { axis, bounceOff, candle } from "../optics";
import { eye } from "../shapes";

export default {
  1: {
    law: "\\text{свет идёт по прямой: } \\frac{R}{r} = \\frac{L}{l}",
    what: "Лампа светит во все стороны прямыми лучами. За шаром остаётся тень. Если лампа большая, вокруг полной тени появляется полутень: оттуда видна только часть лампы. Двигай шар и смотри на экран.",
    use: "Солнечное затмение – это тень Луны на Земле. В полной тени темно, а в полутени Солнце кажется надкушенным.",
    tries: [
      ["Точечная лампа", [4, 380, 60], "Лампа маленькая: край тени резкий, полутени почти нет."],
      ["Большая лампа", [110, 380, 60], "Полная тень сжалась, вокруг широкая размытая полутень."],
      ["Кольцевое затмение", [110, 280, 40], "Полная тень не достала до экрана. Из середины видно яркое кольцо вокруг шара."],
    ],
    knobs: [["Размер лампы", "", 4, 120, 2, 60], ["Место шара", "", 200, 640, 10, 380], ["Радиус шара", "", 20, 90, 5, 60]],
    draw(g, [size, bx, r]) {
      const [lx, y, sx] = [90, 300, 800];
      const s = size / 2;
      // Where a line from the edge of the lamp past the edge of the ball meets the screen.
      const hit = (from: number, by: number) => from + ((by - from) * (sx - lx)) / (bx - lx);
      const full = hit(s, r);
      const half = hit(-s, r);
      g.area([[lx, y - s], [sx, y - half], [sx, y + half], [lx, y + s]], "#ffd23d10");
      g.area([[lx, y - s], [lx, y + s], [sx, 20], [sx, 580]], "#0000");
      const cone = (a: number, color: string) => g.area([[bx, y - r], [sx, y - a], [sx, y + a], [bx, y + r]], color);
      g.area([[lx, y - s], [sx, -200], [sx, 800], [lx, y + s]], "#ffd23d16");
      cone(half, "#02060a90");
      if (full > 0) cone(full, "#000000b0");
      else { const x = bx + ((sx - bx) * r) / (r - full); g.area([[bx, y - r], [x, y], [bx, y + r]], "#000000c0"); }
      for (const [a, b] of [[-s, r], [s, r], [s, -r], [-s, -r]]) g.line([[lx, y + a], [sx, y + hit(a, b)]], fade(gold, 0.55), 2);
      g.shine(lx, y, 60 + size * 1.6, gold);
      g.disc(lx, y, max(6, s), "#fff3c4");
      g.ball(bx, y, r, "#5f7f9c");
      g.grab(bx, y, (x) => ({ 1: x }), 24);
      // The screen, seen a little from the side: how much of the lamp each place sees.
      const seen = (d: number) => {
        const a = abs(d);
        // Overlap of the lamp and of the ball in the plane of the lamp.
        const R = (r * (sx - lx)) / (sx - bx);
        const c = (a * (bx - lx)) / (sx - bx);
        if (c >= s + R) return 1;
        if (c <= R - s) return 0;
        if (c <= s - R) return 1 - (R * R) / (s * s);
        const p = s * s * Math.acos(clamp((c * c + s * s - R * R) / (2 * c * s), -1, 1));
        const q = R * R * Math.acos(clamp((c * c + R * R - s * s) / (2 * c * R), -1, 1));
        const w = 0.5 * sqrt(max(0, (-c + s + R) * (c + s - R) * (c - s + R) * (c + s + R)));
        return 1 - (p + q - w) / (Math.PI * s * s);
      };
      const { c } = g;
      c.save();
      c.beginPath();
      c.ellipse(sx + 100, y, 90, 270, 0, 0, tau);
      c.clip();
      for (let k = 270; k > 0; k -= 5) g.disc(sx + 100, y, k / 3, blend("#05070a", "#ffe9b0", seen(k)), k);
      c.restore();
      c.beginPath();
      c.ellipse(sx + 100, y, 90, 270, 0, 0, tau);
      c.strokeStyle = steel;
      c.lineWidth = 6;
      c.stroke();
      g.text("экран", sx + 100, 588, white, 18);
      return [["Полная тень", full > 0 ? `радиус ${show(full)}` : "не достаёт до экрана"], ["Полутень до", show(half)], ["Света в середине", `${show(Math.round(seen(0) * 100))} %`]];
    },
  },
  2: {
    law: "c = 4LN\\nu",
    what: "Опыт Физо, 1849 год. Луч проходит между зубьями колеса, летит к далёкому зеркалу и обратно. Если колесо крутится быстро, на место щели за это время приходит зубец, и свет пропадает. По скорости колеса нашли скорость света!",
    use: "Сейчас скорость света 299 792 458 м/с записана как точное число, и через неё определяют метр. По ней работает навигатор.",
    tries: [
      ["Темнота", [12.6, 8.6], "12,6 оборота в секунду: свет, ушедший в щель, на обратном пути упирается в зубец. Так и было у Физо."],
      ["Снова светло", [25.2, 8.6], "Колесо вдвое быстрее, и к возвращению света подошла уже следующая щель."],
      ["Ближе зеркало", [12.6, 4.3], "Путь вдвое короче: зубец успел закрыть щель только наполовину."],
    ],
    knobs: [["Обороты колеса", "1/с", 0, 40, 0.2, 5], ["До зеркала", "км", 2, 12, 0.1, 8.6]],
    make: () => ({ a: 0 }),
    draw(g, [n, L], t, s) {
      const N = 720;
      const time = (2 * L * 1000) / 2.998e8;
      const shift = time * n * N; // in steps of the wheel
      const part = mod(shift, 1);
      const seen = abs(1 - 2 * part);
      s.a += n * 0.02 * tau * g.dt;
      const teeth = 24;
      const [wx, wy, R] = [330, 330, 175];
      // The beam goes through the rim at the top of the wheel, the picture is caught at the moment when the gap is open.
      const by = wy - R + 14;
      g.ray([[60, by], [900, by]], gold, 5, false);
      g.ray([[900, by + 14], [wx, by + 14]], blend("#3a3012", gold, seen), 5, false);
      if (seen > 0.02) g.ray([[wx, by + 14], [150, by + 14]], fade(gold, seen), 1 + 4 * seen, false);
      const cog: Point[] = [];
      list(teeth * 4, (i) => { const a = s.a + (i / (teeth * 4)) * tau; const r = i % 4 < 2 ? R : R - 28; cog.push([wx + cos(a) * r, wy + sin(a) * r]); });
      g.area(cog, "#4d5b68e8", "#c3d0db", 3);
      g.ring(wx, wy, 105, "#c3d0db50", 3);
      g.ball(wx, wy, 26, steel);
      g.area([[900, by - 60], [918, by - 60], [918, by + 74], [900, by + 74]], "#dff3ff", white, 3);
      g.text("зеркало", 905, by - 82, white, 18);
      g.span(wx, 96, 900, 96, `${show(L)} км`, white, -22);
      g.box(70, by, 60, 50, "#5a4630", 0, "", 8);
      g.shine(102, by, 50, gold);
      eye(g, 120, by + 70, 1, 1);
      g.shine(120, by + 70, 90, gold, seen);
      // One tooth under a magnifier: how far it went while the light travelled.
      const [mx, my] = [745, 380];
      g.disc(mx, my, 128, "#071016");
      g.c.save();
      g.c.beginPath();
      g.c.arc(mx, my, 128, 0, tau);
      g.c.clip();
      for (let i = -3; i < 4; i++) { const x = mx + (i + 0.5 + part) * 84; g.box(x, my + 34, 42, 130, "#8796a3", 0, "", 2); }
      g.box(mx, my + 116, 280, 60, "#8796a3", 0, "", 0);
      for (const d of [0, 1, 2, 3]) g.disc(mx - 15 + d * 10, my - 10, 6, fade(gold, seen > d / 4 ? 1 : 0.2));
      g.c.restore();
      g.ring(mx, my, 128, steel, 9);
      g.text("зубец, пока свет летал", mx, 536, white, 18);
      return [["Свет летал", show(time * 1e6, "мкс")], ["Зубцы сдвинулись на", `${show(shift)} шага`], ["Видно света", `${show(Math.round(seen * 100))} %`], ["Скорость света", "299 792 км/с"]];
    },
  },
  3: {
    law: "E = \\frac{I}{r^2}\\cos\\alpha",
    what: "Свет лампы расходится. На вдвое большем расстоянии он покрывает вчетверо большую площадь, и на каждый кусочек приходится вчетверо меньше. А ещё в стороне лучи падают косо и размазываются. Двигай люксметр по столу.",
    use: "Для чтения нужно около 300 люкс, для точной работы 1000. Летом на солнце их 100 000. Поэтому зимой косое солнце почти не греет.",
    tries: [
      ["Под лампой", [100, 1, 0], "Прямо под лампой свет падает отвесно: 100 люкс."],
      ["Поднять вдвое", [100, 2, 0], "Расстояние вдвое больше, света вчетверо меньше: 25 люкс."],
      ["В сторону", [100, 1, 1], "И дальше, и под углом 45°: осталось 35 люкс."],
    ],
    knobs: [["Сила света", "кд", 20, 400, 10, 100], ["Высота лампы", "м", 0.5, 2.5, 0.1, 1.5], ["Люксметр в стороне", "м", -2, 2, 0.1, 0.5]],
    draw(g, [I, h, x], t) {
      const k = 160;
      const [cx, table] = [400, 470];
      const ly = table - h * k;
      const at = (x: number) => (I * h) / (h * h + x * x) ** 1.5;
      const shade = (E: number) => clamp((E / 260) ** 0.4);
      const { c } = g;
      for (let i = -64; i < 64; i++) {
        const q = i / 27;
        const e = shade(at(q));
        c.fillStyle = blend("#1a120a", "#ffe6a8", e);
        c.fillRect(cx + q * k, table, k / 27 + 0.8, 46);
        c.fillStyle = fade(gold, e * 0.2);
        c.beginPath();
        c.moveTo(cx, ly);
        c.lineTo(cx + q * k, table);
        c.lineTo(cx + (q + 1 / 27) * k, table);
        c.fill();
      }
      g.line([[20, table], [780, table]], "#ffe0a0", 3);
      g.line([[cx, 0], [cx, ly - 30]], "#8fa0ae", 4);
      g.area([[cx - 18, ly - 34], [cx + 18, ly - 34], [cx + 52, ly - 2], [cx - 52, ly - 2]], "#3f6b58", white, 2);
      g.shine(cx, ly + 6, 60 + I * 0.25, gold);
      g.disc(cx, ly + 4, 14, "#fff6d8");
      const X = cx + x * k;
      g.line([[cx, ly + 10], [X, table - 14]], white, 3, [8, 7]);
      g.line([[X, table - 130], [X, table]], "#ffffff50", 2, [6, 6]);
      const a = atan2(abs(x), h);
      if (a > 0.05) g.angle(X, table - 14, 66, -tau / 4, atan2(ly + 10 - table + 14, cx - X), "α", green);
      g.box(X, table - 9, 60, 18, "#22303a", 0, "", 6);
      g.disc(X, table - 18, 13, white, 6);
      g.grab(X, table - 18, (px) => ({ 2: (px - cx) / k }), 26);
      const E = at(x);
      g.meter(890, 160, 90, clamp((E / 500) ** 0.5), show(E, "лк"), gold);
      const like = E < 5 ? "сумерки" : E < 60 ? "коридор" : E < 200 ? "комната вечером" : E < 500 ? "можно читать" : "рабочий стол";
      g.text(like, 890, 282, white, 20);
      g.graph({ at: [810, 340, 150, 170], x: [-2, 2, "x, м"], y: [0, max(20, at(0) * 1.1), "E, лк"], lines: [[at, gold]], dots: [[x, E, gold]] });
      return [["Освещённость", show(E, "лк")], ["Расстояние", show(hypot(x, h), "м")], ["Угол падения", show(a / rad, "°")]];
    },
  },
  4: {
    law: "\\alpha = \\beta",
    what: "Луч отскакивает от зеркала под тем же углом, под каким пришёл. Углы считают от перпендикуляра. Бумага отражает так же, но она шершавая: каждый бугорок повёрнут по-своему, и свет разлетается во все стороны.",
    use: "Поэтому бумагу видно с любого места, а в зеркале видно себя. Велосипедный отражатель из трёх зеркал возвращает свет точно назад.",
    tries: [
      ["Скользящий луч", [75, 0], "Упал под 75°, отразился под 75°."],
      ["Бумага", [40, 1], "Для каждого луча закон выполняется, но поверхность неровная. Отражение рассеянное."],
      ["Уголок", [30, 2], "Два зеркала под прямым углом разворачивают луч назад, откуда бы он ни пришёл."],
    ],
    knobs: [["Угол падения", "°", 0, 85, 1, 40], ["Поверхность", ["Зеркало", "Бумага", "Уголок"], 0]],
    draw(g, [deg, kind], t) {
      const a = deg * rad;
      const [x, y] = [500, 470];
      const long = 420;
      const d: Point = [sin(a), cos(a)];
      const from: Point = [x - d[0] * long, y - d[1] * long];
      if (kind === 2) {
        // Two mirrors under a right angle, their corner is at the bottom.
        const [cx, cy, r] = [500, 520, 330];
        const q = r * Math.SQRT1_2;
        g.line([[cx - q, cy - q], [cx, cy], [cx + q, cy - q]], "#5d6b78", 22);
        g.line([[cx - q, cy - q - 8], [cx, cy - 11], [cx + q, cy - q - 8]], "#e6f6ff", 6);
        const u: Point = [sin((deg - 40) * rad * 0.8), cos((deg - 40) * rad * 0.8)];
        const at: Point = [cx - 90, cy - 101];
        const normals: Point[] = [[Math.SQRT1_2, -Math.SQRT1_2], [-Math.SQRT1_2, -Math.SQRT1_2]];
        const one = bounceOff(u, normals[0]);
        const two = bounceOff(one, normals[1]);
        const k = (cx - at[0] + cy - 11 - at[1]) / (one[0] + one[1]);
        const next: Point = [at[0] + one[0] * k, at[1] + one[1] * k];
        const start: Point = [at[0] - u[0] * 380, at[1] - u[1] * 380];
        g.ray([start, at, next, [next[0] + two[0] * 380, next[1] + two[1] * 380]], red, 5);
        g.ball(...start, 16, red);
        return [["Луч вернулся", "параллельно себе"], ["Поворот", "180°"], ["Где стоит", "на велосипеде и на Луне"]];
      }
      if (kind) {
        g.line(list(101, (i): Point => [150 + i * 7, y + 6 + (chance(i) - 0.5) * 14]), "#efe8d8", 9);
        g.area([[150, y + 8], [850, y + 8], [850, y + 60], [150, y + 60]], "#cfc6b0");
      } else {
        g.area([[150, y], [850, y], [850, y + 26], [150, y + 26]], "#5d6b78");
        g.line([[150, y], [850, y]], "#e6f6ff", 6);
      }
      const n = kind ? 9 : 1;
      list(n, (i) => {
        const o = (i - (n - 1) / 2) * 24;
        const tilt = kind ? (chance(i + 3) - 0.5) * 1.5 : 0;
        const w = bounceOff(d, [sin(tilt), -cos(tilt)]);
        if (w[1] > -0.05) w[1] = -0.05 - abs(w[1]);
        g.ray([[from[0] + o, from[1]], [x + o, y]], red, kind ? 3 : 6);
        g.ray([[x + o, y], [x + o + w[0] * long, y + w[1] * long]], kind ? light(600 + i * 4) : orange, kind ? 3 : 6);
        if (kind) g.line([[x + o - sin(tilt) * 0 , y], [x + o + sin(tilt) * 50, y - cos(tilt) * 50]], "#ffffff60", 2);
      });
      g.line([[x, y], [x, y - 400]], "#ffffff80", 2, [10, 8]);
      if (!kind) {
        for (let q = -90; q <= 90; q += 10) { const b = q * rad; const r = q % 30 ? 268 : 260; g.line([[x + sin(b) * r, y - cos(b) * r], [x + sin(b) * 280, y - cos(b) * 280]], "#ffffff80", 2); if (q % 30 === 0) g.text(String(abs(q)), x + sin(b) * 300, y - cos(b) * 300, "#a9bfb4", 17); }
        if (deg > 4) { g.angle(x, y, 120, -tau / 4 - a, -tau / 4, "α", green); g.angle(x, y, 120, -tau / 4, -tau / 4 + a, "β", green); }
      }
      g.ball(...from, 18, red);
      if (!kind) g.grab(...from, (px, py) => ({ 0: abs(atan2(x - px, y - py) / rad) }), 26);
      return [["Угол падения", `${deg}°`], ["Угол отражения", kind ? "у каждого луча свой" : `${deg}°`], ["Отражение", kind ? "рассеянное" : "зеркальное"]];
    },
  },
  5: {
    law: "d = f, \\qquad H_{зеркала} = \\frac{H}{2}",
    what: "Лучи от свечи отражаются и попадают в глаз. Глаз не знает про зеркало и продолжает лучи по прямой назад. Там, за стеклом, он и видит свечу: на том же расстоянии и той же величины. На самом деле за зеркалом ничего нет.",
    use: "Чтобы увидеть себя целиком, хватит зеркала в половину роста. А машина скорой подписана задом наперёд, чтобы её прочли в зеркале.",
    tries: [
      ["Отойти", [3, 150], "Свеча отошла на 3 метра, и изображение ушло за зеркало тоже на 3 метра."],
      ["Подойти вплотную", [0.5, 150], "Полметра до зеркала, полметра за ним: до изображения ровно метр."],
      ["Опустить глаз", [2, 330], "Работает другой кусочек зеркала, а изображение осталось на месте."],
    ],
    knobs: [["Свеча до зеркала", "м", 0.4, 3.4, 0.1, 2], ["Высота глаза", "", 90, 430, 10, 200]],
    draw(g, [d, ey], t) {
      const [mx, base, k] = [520, 470, 125];
      const h = 170;
      const x = mx - d * k;
      const [ex, y] = [150, ey];
      g.ground(base, 0, 1000);
      g.area([[mx, 60], [1000, 60], [1000, base], [mx, base]], "#9fd8ff0c");
      g.box(mx + 7, (60 + base) / 2, 14, base - 60, "#5d6b78", 0, "", 2);
      g.line([[mx, 62], [mx, base]], "#e6f6ff", 5);
      candle(g, mx + d * k, base, h, t, 0.5);
      candle(g, x, base, h, t);
      for (const [py, color] of [[base - h * 0.95, red], [base - 4, blue]] as const) {
        const X = mx + d * k;
        const q = y + ((py - y) * (mx - ex)) / (X - ex);
        g.line([[mx, q], [X, py]], fade(color, 0.65), 3, [9, 8]);
        g.ray([[x, py], [mx, q], [ex + 26, y + (q - y) * (26 / (mx - ex))]], color, 4);
        g.line([[mx - 70, q], [mx, q]], "#ffffff60", 2, [5, 5]);
      }
      eye(g, ex, y, 1.2, 1);
      g.grab(ex, y, (_, py) => ({ 1: py }), 30);
      g.span(x, base + 40, mx, base + 40, `${show(d)} м`, white, 24);
      g.span(mx, base + 40, mx + d * k, base + 40, `${show(d)} м`, white, 24);
      g.text("изображение", mx + d * k, base - h - 40, "#a9bfb4", 18);
      return [["До изображения", show(2 * d, "м")], ["Размер", "такой же"], ["Изображение", "мнимое, прямое"]];
    },
  },
  6: {
    law: "\\frac{1}{d} + \\frac{1}{f} = \\frac{1}{F}, \\qquad F = \\frac{R}{2}",
    what: "Вогнутое зеркало собирает лучи в фокусе, выпуклое разбрасывает. Двигай свечу: далеко она видна маленькой и перевёрнутой, а ближе фокуса – прямой и большой.",
    use: "Вогнутое зеркало стоит в телескопах, фарах и косметичках. Выпуклое – на поворотах дорог: предметы мельче, зато видно больше.",
    tries: [
      ["Далеко", [420, 0], "Изображение перевёрнутое, уменьшенное и настоящее: его можно поймать на бумагу."],
      ["Ближе фокуса", [90, 0], "Лучи расходятся, а их продолжения встречаются за зеркалом: увеличенная свеча. Так устроена косметичка."],
      ["Выпуклое", [250, 1], "Изображение всегда мнимое, прямое и маленькое."],
    ],
    knobs: [["Свеча до зеркала", "", 60, 560, 10, 330], ["Зеркало", ["Вогнутое", "Выпуклое"], 0]],
    draw(g, [d, out], t) {
      const [mx, y] = [700, 300];
      const F = out ? -150 : 150;
      const f = abs(d - F) < 1 ? 1e6 : (d * F) / (d - F);
      const h = 85;
      const H = (-f / d) * h;
      g.line([[0, y], [1000, y]], "#ffffff50", 2, [12, 8]);
      const { c } = g;
      const R = 300;
      const s = out ? 1 : -1;
      const arc = list(41, (i): Point => { const a = (i / 20 - 1) * 0.72; return [mx + s * (R * (1 - cos(a))) , y + sin(a) * R]; });
      g.line(arc.map(([x, y]): Point => [x + 9, y]), "#5d6b78", 16);
      g.line(arc, "#e6f6ff", 5);
      for (const [q, name] of [[F, "F"], [2 * F, "C"]] as const) { g.disc(mx - q, y, 6, white); g.text(name, mx - q, y + 26, white, 20); }
      const x = mx - d;
      const [ix, iy] = [mx - f, y - H];
      candle(g, x, y, h, t);
      const top: Point = [x, y - h];
      // The main rays: parallel to the axis, and into the pole.
      const far = 900;
      const ray = (at: Point, color: string) => {
        g.ray([top, at], color, 4);
        // After the mirror the ray goes to the image or away from it.
        let [ux, uy] = [ix - at[0], iy - at[1]];
        if (ux > 0) [ux, uy] = [-ux, -uy];
        const r = hypot(ux, uy) || 1;
        g.ray([at, [at[0] + (ux / r) * far, at[1] + (uy / r) * far]], color, 4);
        if (f < 0) g.line([at, [ix, iy]], fade(color, 0.55), 3, [9, 8]);
      };
      ray([mx, y - h], red);
      ray([mx, y], blue);
      if (abs(H) < 1500) candle(g, ix, y, H, t, f > 0 ? 0.85 : 0.5);
      g.grab(x, y - h * 0.4, (px) => ({ 0: mx - px }), 30);
      void c;
      const G = abs(f / d);
      return [["До изображения", abs(f) > 5000 ? "бесконечно далеко" : show(abs(f))], ["Увеличение", abs(f) > 5000 ? "нет" : `×${show(G)}`], ["Изображение", f > 0 ? "настоящее, перевёрнутое" : "мнимое, прямое"]];
    },
  },
} as Scenes;
