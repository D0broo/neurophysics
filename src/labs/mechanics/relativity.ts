import { abs, blue, clamp, cos, fade, floor, gold, green, list, max, min, orange, red, show, sin, sqrt, steel, violet, white, type Pen, type Point, type Scenes } from "../kit";
import { person, rocket } from "../shapes";

const gamma = (b: number) => 1 / sqrt(1 - b * b);
const stars = (g: Pen, shift = 0) => list(70, (i) => g.disc((((i * 173 - shift * (0.3 + (i % 4) * 0.2)) % 1000) + 1000) % 1000, (i * 97) % 600, 1 + (i % 3) * 0.6, "#ffffff80"));
// A carriage: x is its middle.
function wagon(g: Pen, x: number, y: number, w: number, color: string) {
  g.area([[x - w / 2, y - 96], [x + w / 2, y - 96], [x + w / 2, y], [x - w / 2, y]], fade(color, 0.14), color, 4);
  const n = 5;
  list(n, (i) => g.area([[x + ((i + 0.2) / n - 0.5) * w, y - 80], [x + ((i + 0.8) / n - 0.5) * w, y - 80], [x + ((i + 0.8) / n - 0.5) * w, y - 48], [x + ((i + 0.2) / n - 0.5) * w, y - 48]], "#bfe6ff20"));
  g.ball(x - w * 0.32, y + 4, 13, steel);
  g.ball(x + w * 0.32, y + 4, 13, steel);
}

export default {
  1: {
    law: "c = 299\\,792\\,458\\ \\text{м/с} = const",
    what: "Ракета летит и выпускает вперёд мяч или свет. Скорость мяча для человека на Земле складывается со скоростью ракеты. Со светом так не выходит: и пилот, и человек на Земле измеряют одну и ту же скорость c.",
    use: "На этом постулате держится вся теория относительности, а с ней работа GPS и ускорителей.",
    tries: [
      ["Бросить мяч", [0.5, 0], "Для пилота мяч летит с 0,3c, а для Земли быстрее: 0,7c. Скорости складываются, хоть и не совсем просто."],
      ["Включить фонарь", [0.5, 1], "Свет уходит от ракеты с той же скоростью c, хотя сама ракета мчится за ним."],
      ["Почти догнать свет", [0.9, 1], "Для Земли свет опережает ракету совсем чуть-чуть. Но пилот всё равно видит, что свет убегает от него с c."],
    ],
    knobs: [["Скорость ракеты", "c", 0, 0.9, 0.05, 0.5], ["Что летит", ["Мяч 0,3c", "Свет"], 1]],
    again: true,
    draw(g, [b, kind], t) {
      const u = kind ? 1 : 0.3;
      const ground = (u + b) / (1 + u * b);
      const time = t % 4.6;
      stars(g);
      const color = kind ? gold : orange;
      const panel = (y: number, title: string, v: number, w: number, who: () => void) => {
        g.text(title, 40, y - 145, white, 22, "left");
        g.line([[60, y + 44], [960, y + 44]], "#ffffff40", 2);
        list(10, (i) => g.line([[180 + i * 85, y + 38], [180 + i * 85, y + 50]], "#ffffff70", 2));
        const X = 180 + v * time * 170;
        const Y = 180 + w * time * 170;
        if (kind) {
          g.shine(Y, y, 60, gold);
          g.glow([[Math.max(X + 50, Y - 90), y], [Math.max(X + 50, Y)], ].map(([x]) => [x, y] as Point), gold, 5);
        }
        rocket(g, X, y, 110, steel, v ? 1 : 0.0, t);
        if (kind) g.disc(Y, y, 8, white);
        else g.ball(Y + 30, y, 13, orange);
        g.arrow(X, y - 44, v * 150, 0, blue, v ? `ракета ${show(v)}c` : "", 4);
        g.arrow(Math.min(Y, 900), y - 84, w * 90, 0, color, "", 4);
        g.text(`${kind ? "свет" : "мяч"} ${show(w)}c`, Math.min(Y, 850), y - 108, color, 21);
        who();
      };
      panel(210, "Смотрит пилот", 0, u, () => {});
      panel(480, "Смотрит человек на Земле", b, ground, () => person(g, 90, 520, 70, green, 0.6));
      return [["Для пилота", `${show(u)} c`], ["Для Земли", `${show(ground)} c`], ["По старой формуле было бы", `${show(u + b)} c`]];
    },
  },
  2: {
    law: "\\Delta t' = \\frac{\\Delta t - v\\Delta x / c^2}{\\sqrt{1 - v^2/c^2}}",
    what: "Посреди вагона вспыхивает лампа. Для пассажира свет доходит до обеих стенок сразу. Для человека на перроне задняя стенка едет свету навстречу, а передняя убегает, поэтому задней свет достигнет раньше.",
    use: "«Одновременно» у каждого своё. Из-за этого часы спутников GPS приходится специально согласовывать.",
    tries: [
      ["Поезд стоит", [0], "Движения нет, и оба наблюдателя согласны: вспышка дошла до стенок одновременно."],
      ["Половина c", [0.5], "На перроне задняя стенка загорается втрое раньше передней."],
      ["0,8 c", [0.8], "Разница ещё больше: передняя стенка почти убегает от света."],
    ],
    knobs: [["Скорость поезда", "c", 0, 0.85, 0.05, 0.5]],
    again: true,
    draw(g, [b], t) {
      const L = 300;
      const c = 110;
      const k = gamma(b);
      const l = L / k;
      const [back, front] = [l / 2 / (1 + b), l / 2 / (1 - b)];
      const all = max(front / c, L / 2 / c) + 1.4;
      const time = t % all;
      const s = c * time;
      const panel = (y: number, x: number, w: number, tb: number, tf: number, title: string) => {
        g.text(title, 40, y - 150, white, 22, "left");
        g.ground(y + 18);
        wagon(g, x, y, w, g.hue);
        return [s > tb, s > tf];
      };
      // The passenger.
      const [y1, y2] = [220, 500];
      const [a] = panel(y1, 500, L, L / 2, L / 2, "Смотрит пассажир");
      person(g, 500, y1, 60, green, 0.4);
      const r1 = min(s, L / 2);
      for (const d of [-1, 1]) {
        g.glow([[500, y1 - 74], [500 + d * r1, y1 - 74]], gold, 4);
        g.shine(500 + d * r1, y1 - 74, 34, gold);
        if (a) g.shine(500 + (d * L) / 2, y1 - 50, 100, green);
      }
      if (a) g.text("одновременно", 500, y1 - 116, green);
      // The platform: the flash happens at x0, the train runs away.
      const x0 = 330;
      const X = x0 + b * s;
      const [rear, fore] = panel(y2, X, l, back, front, "Смотрит человек на перроне");
      person(g, x0, y2 + 18 + 62, 60, orange, 0.4);
      const [lb, lf] = [min(s, back), min(s, front)];
      if (!rear) g.glow([[x0, y2 - 74], [x0 - lb, y2 - 74]], gold, 4);
      if (!fore) g.glow([[x0, y2 - 74], [x0 + lf, y2 - 74]], gold, 4);
      if (rear) g.shine(X - l / 2, y2 - 50, 100, red);
      if (fore) g.shine(X + l / 2, y2 - 50, 100, red);
      if (rear && !fore) g.text("задняя уже, передняя ещё нет", X + 60, y2 - 116, red);
      if (fore) g.text(b ? "не одновременно" : "одновременно", X, y2 - 116, b ? red : green);
      if (b) g.arrow(X + l / 2 + 12, y2 - 50, b * 100, 0, blue, "v");
      return [["Для пассажира разница", "0"], ["Для перрона передняя позже в", `${show((1 + b) / (1 - b))} раза`], ["Длина вагона с перрона", `${show(100 / k)} %`]];
    },
  },
  3: {
    law: "\\Delta t = \\frac{\\Delta t_0}{\\sqrt{1 - v^2/c^2}}",
    what: "В часах между двумя зеркалами бегает свет: один пробег – один тик. В летящих часах свет идёт по наклонной, то есть дальше, а скорость у него та же. Поэтому летящие часы тикают реже.",
    use: "Частицы мюоны успевают долететь из верхних слоёв атмосферы до земли только потому, что их время замедлено.",
    tries: [
      ["Скорость самолёта", [0], "При обычных скоростях разница – миллиардные доли секунды, поэтому мы её не замечаем."],
      ["0,87 c", [0.87], "Время летящих часов идёт вдвое медленнее: у пилота прошёл год, на Земле два."],
      ["0,98 c", [0.98], "Замедление в 5 раз. Путь света между зеркалами вытянулся почти в горизонталь."],
    ],
    knobs: [["Скорость ракеты", "c", 0, 0.98, 0.01, 0.6]],
    again: true,
    draw(g, [b], t) {
      const k = gamma(b);
      const h = 150;
      const tick = 0.9;
      stars(g, b * t * 260);
      const clock = (x: number, y: number, phase: number, color: string) => {
        const p = abs(((phase + 1) % 2) - 1);
        g.box(x, y - h - 12, 130, 16, steel);
        g.box(x, y + 12, 130, 16, steel);
        const at = y - p * h;
        g.shine(x, at, 46, color);
        g.disc(x, at, 9, white);
        return at;
      };
      const n1 = t / tick;
      const n2 = n1 / k;
      g.text("часы на Земле", 170, 70, green);
      clock(170, 270, n1, green);
      g.text(`тиков: ${floor(n1)}`, 170, 330, green, 24);
      person(g, 60, 292, 80, green, 0.5);
      // The flying clock leaves the path of its light behind.
      g.text("часы в ракете", 640, 70, orange);
      const X = 640;
      const step = b * tick * k * 180;
      const trace: Point[] = [];
      for (let q = n2; q > n2 - 7 && q > 0; q -= q % 1 || 1) trace.push([X - (n2 - q) * step, 270 - abs(((q + 1) % 2) - 1) * h]);
      trace.push([X - min(n2, 7) * step, 270 - abs(((max(0, n2 - 7) + 1) % 2) - 1) * h]);
      const { c } = g;
      c.save();
      c.beginPath();
      c.rect(320, 0, 680, 330);
      c.clip();
      g.glow(trace, orange, 3);
      c.restore();
      clock(X, 270, n2, orange);
      g.text(`тиков: ${floor(n2)}`, X, 330, orange, 24);
      if (b) g.arrow(X + 80, 195, 40 + b * 120, 0, blue, "v");
      g.graph({ at: [120, 400, 420, 130], x: [0, 1, "v / c"], y: [1, 6, "во сколько раз медленнее"], lines: [[(x) => gamma(min(x, 0.999)), orange]], dots: [[b, k, orange]] });
      g.text("возраст после полёта", 770, 400, white);
      const years = 10;
      g.box(700, 540 - 45, 50, 90, green, 0, "", 5);
      g.box(840, 540 - 45 / k, 50, 90 / k, orange, 0, "", 5);
      g.text(`${years} лет`, 700, 565, green, 19);
      g.text(`${show(years / k)} года`, 840, 565, orange, 19);
      return [["Замедление", `×${show(k)}`], ["На Земле прошло", "10 лет"], ["В ракете прошло", show(years / k, "года")]];
    },
  },
  4: {
    law: "l = l_0\\sqrt{1 - v^2/c^2}",
    what: "Летящая ракета для нас короче, чем стоящая, и только вдоль движения. Высота её не меняется. А пилот ничего не замечает: для него короче стали мы и весь наш путь.",
    use: "Для протона в Большом адронном коллайдере кольцо длиной 27 км сжимается до нескольких метров.",
    tries: [
      ["0,6 c", [0.6, 100], "Корень равен ровно 0,8: стометровая ракета выглядит восьмидесятиметровой."],
      ["Войдёт в ангар", [0.87, 100], "Ракета 100 м на миг целиком помещается в ангар длиной 50 м."],
      ["0,99 c", [0.99, 100], "От ракеты осталась седьмая часть длины. При скорости света длина стала бы нулём."],
    ],
    knobs: [["Скорость", "c", 0, 0.99, 0.01, 0.6], ["Длина в покое", "м", 40, 120, 5, 100]],
    draw(g, [b, l0], t) {
      const k = 4;
      const l = l0 / gamma(b);
      stars(g, b * t * 220);
      const X = b ? ((t * b * 330) % (1000 + l0 * k)) - (l0 * k) / 2 : 500;
      const shape = (x: number, y: number, long: number, color: string, fire = 0) => {
        const { c } = g;
        c.save();
        c.translate(x, y);
        c.scale(long / l0, 1);
        rocket(g, 0, 0, l0 * k * 0.92, color, fire, t);
        c.restore();
      };
      // The hangar.
      g.area([[400, 110], [600, 110], [600, 330], [400, 330]], fade(blue, 0.12), blue, 3);
      g.text("ангар 50 м", 500, 88, blue);
      g.text("летящая", 60, 60, orange, 21, "left");
      shape(X, 220, l, orange, b);
      g.span(X - (l * k) / 2, 300, X + (l * k) / 2, 300, `${show(l)} м`, gold, 22);
      const inside = X - (l * k) / 2 >= 400 && X + (l * k) / 2 <= 600;
      if (inside) {
        g.line([[400, 110], [600, 110], [600, 330], [400, 330], [400, 110]], green, 6);
        g.text("вся внутри!", 500, 140, green);
      }
      g.text("такая же на стоянке", 60, 372, green, 21, "left");
      shape(300, 460, l0, steel);
      g.span(300 - l0 * k * 0.5, 540, 300 + l0 * k * 0.5, 540, `${l0} м`, green, 22);
      g.graph({ at: [690, 410, 260, 125], x: [0, 1, "v / c"], y: [0, 1.05, "l / l₀"], lines: [[(x) => sqrt(max(0, 1 - x * x)), gold]], dots: [[b, l / l0, gold]] });
      return [["Длина в покое", show(l0, "м")], ["Длина в полёте", show(l, "м")], ["Осталось", `${show((100 * l) / l0)} %`]];
    },
  },
  5: {
    law: "u = \\frac{u' + v}{1 + \\dfrac{u' v}{c^2}}",
    what: "Ракета летит со скоростью v и выпускает вперёд зонд со скоростью u′. Привычное сложение (серый след) обещает скорость больше световой. На деле знаменатель растёт, и сумма никогда не превышает c.",
    use: "По этой формуле считают столкновения частиц, летящих почти со скоростью света.",
    tries: [
      ["Медленно", [0.05, 0.05], "Скорости малы, знаменатель почти единица, и формула даёт обычную сумму 0,1c."],
      ["0,8 + 0,8", [0.8, 0.8], "Обычная сумма 1,6c. На самом деле 0,976c."],
      ["Зонд = свет", [0.5, 1], "Если выпустить свет, сумма точно равна c при любой скорости ракеты."],
    ],
    knobs: [["Скорость ракеты", "c", 0, 0.95, 0.05, 0.6], ["Скорость зонда", "c", 0, 1, 0.05, 0.6]],
    draw(g, [v, w], t) {
      const u = (v + w) / (1 + v * w);
      const time = (t % 3) / 3;
      stars(g);
      const X = (b: number) => 90 + b * time * 430;
      g.line([[X(1), 40], [X(1), 330]], fade(gold, 0.8), 3, [8, 8]);
      g.text("свет", X(1), 24, gold);
      g.shine(X(1), 180, 60, gold);
      rocket(g, X(v), 110, 120, steel, v, t);
      g.arrow(X(v), 60, v * 120, 0, blue, `v = ${show(v)}c`, 4);
      rocket(g, X(v + w), 210, 60, "#5c6770");
      g.text(`обычная сумма ${show(v + w)}c`, X(v + w) + 50, 210, "#9aa8b4", 19, "left");
      rocket(g, X(u), 290, 60, orange, 1, t);
      g.text(`${show(u)}c`, X(u) + 50, 290, orange, 24, "left");
      g.graph({
        at: [120, 390, 780, 150], x: [0, 1, "скорость зонда u′ / c"], y: [0, 2, "u / c"],
        lines: [[(x) => x + v, "#9aa8b4", [6, 8]], [() => 1, gold, [6, 8]], [(x) => (x + v) / (1 + x * v), orange]],
        dots: [[w, u, orange], [w, min(2, v + w), "#9aa8b4"]],
      });
      return [["По формуле Эйнштейна", `${show(u, "", 4)} c`], ["По обычной сумме", `${show(v + w)} c`], ["Знаменатель", show(1 + v * w)]];
    },
  },
  6: {
    law: "E = mc^2",
    what: "Масса – это очень плотно упакованная энергия. Если бы грамм вещества целиком превратился в свет, энергии вышло бы как от сжигания трёх тысяч тонн угля. А ещё с разгоном энергия растёт без предела, поэтому тело не достигнет скорости света.",
    use: "Солнце каждую секунду теряет 4 миллиона тонн массы, превращая их в свет. На том же обмене работают атомные станции.",
    tries: [
      ["Одна песчинка", [0.1, 0], "Десятая доля грамма: 9 ТДж. Столько энергии небольшой город тратит примерно за сутки."],
      ["Один грамм", [1, 0], "90 ТДж. Это сравнимо с энергией атомной бомбы 1945 года."],
      ["Разогнать", [1, 0.95], "На 0,95c полная энергия втрое больше энергии покоя. Кривая уходит вверх у самой скорости света."],
    ],
    knobs: [["Масса", "г", 0.1, 5, 0.1, 1], ["Скорость", "c", 0, 0.98, 0.01, 0]],
    draw(g, [m, b], t) {
      const k = gamma(b);
      const rest = m * 1e-3 * 9e16;
      const E = rest * k;
      const cycle = t % 6;
      const flash = clamp((cycle - 2) / 0.6) * (1 - clamp((cycle - 4.8) / 1));
      const r = 26 + m ** (1 / 3) * 22;
      const [x, y] = [250, 200];
      list(16, (i) => {
        const a = (i / 16) * 6.283 + t * 0.2;
        const far = 60 + (cycle - 2) * 150;
        if (flash > 0) g.glow([[x + cos(a) * far * 0.4, y + sin(a) * far * 0.4], [x + cos(a) * far, y + sin(a) * far]], fade(gold, flash), 4);
      });
      g.shine(x, y, 80 + 220 * flash, gold, 0.3 + flash);
      if (flash < 0.6) g.ball(x + sin(t * 40) * clamp(cycle - 1) * 3, y, r * (1 - flash), violet);
      g.text(`${show(m)} г вещества`, x, 368, violet);
      g.text(show(E / 1e12, "ТДж"), x, y - 4, white, 30 * (0.7 + flash * 0.5));
      // Coal that gives the same energy.
      const tons = E / 29.3e9;
      const cars = min(90, Math.ceil(tons / 600));
      g.text(`= ${show(tons)} т угля`, 740, 40, steel, 24);
      list(cars, (i) => {
        const [cx, cy] = [520 + (i % 10) * 48, 90 + floor(i / 10) * 32];
        g.box(cx, cy, 40, 17, "#4a5058", 0, "", 3);
        g.disc(cx, cy - 9, 15, "#1b1e22", 6);
        g.disc(cx - 11, cy + 11, 4, steel);
        g.disc(cx + 11, cy + 11, 4, steel);
      });
      g.text("каждый вагон: 600 т", 740, 368, "#a9bfb4", 17);
      g.graph({
        at: [120, 430, 780, 110], x: [0, 1, "v / c"], y: [0, 6, "E, в единицах mc²"],
        lines: [[(x) => 1 + (x * x) / 2, "#9aa8b4", [6, 8]], [(x) => gamma(min(x, 0.9999)), gold]], dots: [[b, k, gold]],
      });
      return [["Энергия покоя", show(rest / 1e12, "ТДж")], ["Полная энергия", show(E / 1e12, "ТДж")], ["Уголь", show(tons, "т")], ["Город на 1 ГВт светил бы", show(E / 1e9 / 86400, "сут")]];
    },
  },
} as Scenes;
