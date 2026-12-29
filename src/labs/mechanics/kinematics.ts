import { abs, atan2, blue, chance, cos, exp, fade, floor, gold, green, hypot, list, max, min, rad, red, show, sin, sqrt, steel, tau, violet, white, type Point, type Scenes } from "../kit";
import { car, person, planet, wheel } from "../shapes";

const fall = (g: number, t: number) => (g * t * t) / 2;
// The way of a feather in the air: it soon stops to speed up.
const drift = (g: number, t: number) => {
  const top = 1.1 * sqrt(g / 9.8);
  const x = (g * t) / top;
  return ((top * top) / g) * (x + Math.log((1 + exp(-2 * x)) / 2));
};
const worlds: [string, number, string][] = [["Луна", 1.6, "#b9bec8"], ["Марс", 3.7, "#e0703a"], ["Земля", 9.8, "#3f9dff"], ["Юпитер", 24.8, "#e0b080"]];

export default {
  1: {
    law: "|\\vec s| \\le l",
    what: "Турист идёт по маршруту. Зелёный след – это путь, он только растёт. Золотая стрелка – перемещение: она всегда соединяет начало прямо с тем местом, где турист сейчас.",
    use: "Счётчик в машине меряет путь, а навигатор показывает расстояние по прямой, то есть длину перемещения.",
    tries: [
      ["Пройди круг", [2, 3], "Круг замкнулся: путь равен длине всей окружности, а перемещение равно нулю. Турист вернулся туда, откуда вышел."],
      ["Иди прямо", [0, 3], "По прямой в одну сторону путь и перемещение одинаковы. Это единственный случай, когда они равны."],
      ["Обойди холм", [1, 3], "Дуга длиннее отрезка между её концами, поэтому путь больше перемещения."],
    ],
    knobs: [["Маршрут", ["Прямая", "Дуга", "Круг"], 1], ["Скорость", "м/с", 1, 6, 0.5, 3]],
    again: true,
    draw(g, [road, speed], t) {
      const k = 11;
      const long = [50, 26 * Math.PI, 2 * Math.PI * 15][road];
      // The film goes four times faster.
      const l = min(long, speed * t * 4);
      const at = (l: number): Point =>
        road === 0 ? [210 + l * k, 400] : road === 1 ? [500 - 286 * cos(l / 26), 470 - 286 * sin(l / 26)] : [500 + 165 * sin((l / 15)), 290 + 165 * cos(l / 15)];
      if (road === 1) {
        g.area([[150, 480], ...list(41, (i): Point => at((long * i) / 40)), [850, 480]], "#3a7a4a55");
        list(9, (i) => g.disc(300 + i * 52, 470 - 120 * sin((i + 1) / 3.2), 26 + (i % 3) * 8, "#4fae6a22"));
      }
      g.line(list(61, (i) => at((long * i) / 60)), "#ffffff40", 14);
      g.line(list(61, (i) => at((long * i) / 60)), "#ffffff70", 2, [10, 12]);
      g.glow(list(61, (i) => at((l * i) / 60)), green, 6);
      const [a, b] = [at(0), at(l)];
      g.arrow(...a, b[0] - a[0], b[1] - a[1], gold, "", 6);
      g.ball(...a, 11, red);
      g.text("старт", a[0], a[1] + 30);
      person(g, b[0], b[1] + 4, 74, white, l * 2.2);
      const s = hypot(b[0] - a[0], b[1] - a[1]) / k;
      // Two bars let us compare the lengths.
      list(2, (i) => {
        const value = [l, s][i];
        g.box(40 + value * 1.7, 40 + i * 34, max(6, value * 3.4), 22, [green, gold][i], 0, "", 4);
        g.text([`путь ${show(l)} м`, `перемещение ${show(s)} м`][i], 56 + value * 3.4, 40 + i * 34, [green, gold][i], 20, "left");
      });
      return [["Путь", show(l, "м")], ["Модуль перемещения", show(s, "м")], ["Время", show(l / speed, "с")]];
    },
  },
  2: {
    law: "x = x_0 + v_x t",
    what: "Две машины едут каждая со своей постоянной скоростью. На графике координаты равномерное движение – прямая, и чем быстрее машина, тем круче линия.",
    use: "Точка пересечения графиков отвечает на вопрос, где и когда машины встретятся. Так составляют расписание поездов.",
    tries: [
      ["Навстречу", [15, -10, 100], "Скорости направлены навстречу, поэтому расстояние убывает на 25 м каждую секунду. 100 м исчезнут за 4 с."],
      ["Догнать", [20, 8, 60], "Вторая машина уезжает, поэтому первая приближается к ней только на 12 м за секунду и догонит через 5 с."],
      ["Никогда не догонит", [10, 10, 60], "Скорости равны, прямые на графике параллельны и не пересекаются."],
    ],
    knobs: [["Скорость синей", "м/с", 0, 25, 1, 15], ["Скорость красной", "м/с", -20, 20, 1, -10], ["Расстояние вначале", "м", 20, 120, 5, 100]],
    again: true,
    draw(g, [v, u, gap], t) {
      const now = min(t, 8);
      const X = (x: number) => 90 + x * 4.1;
      g.ground(210);
      list(11, (i) => {
        g.line([[X(i * 20), 210], [X(i * 20), 222]], "#ffffff80", 2);
        g.text(`${i * 20}`, X(i * 20), 240, "#a9bfb4", 16);
      });
      const [a, b] = [v * now, gap + u * now];
      const meet = v > u ? gap / (v - u) : Infinity;
      if (X(a) < 1080) car(g, X(a), 160, blue, 1, a * 4.1, 0.85);
      if (X(b) < 1080 && X(b) > -80) car(g, X(b), 208, red, u < 0 ? -1 : 1, abs(b - gap) * 4.1, 0.85);
      const at = g.graph({
        at: [120, 310, 780, 230], x: [0, 8, "t, с"], y: [0, 200, "x, м"],
        lines: [[(s) => v * s, fade(blue, 0.5), [6, 8]], [(s) => gap + u * s, fade(red, 0.5), [6, 8]], [[[0, 0], [now, a]], blue], [[[0, gap], [now, b]], red]],
        dots: [[now, a, blue], [now, b, red]],
      });
      if (meet <= 8 && v * meet <= 200) {
        const [x, y] = at(meet, v * meet);
        g.ring(x, y, 17, gold, 3);
        g.text(`встреча: ${show(meet)} с, ${show(v * meet)} м`, x + (meet > 4 ? -20 : 24), y + 34, gold, 19, meet > 4 ? "right" : "left");
      }
      return [["Между машинами", show(abs(b - a), "м")], ["Скорость сближения", show(v - u, "м/с")], ["Встреча", Number.isFinite(meet) ? `через ${show(meet, "с")}` : "не будет"]];
    },
  },
  3: {
    law: "s = v_0 t + \\frac{a t^2}{2}",
    what: "Каждую секунду машина оставляет метку. При разгоне метки расходятся, при торможении сближаются. Закрашенная площадь под графиком скорости и есть пройденное расстояние.",
    use: "По следу торможения на асфальте эксперты узнают, с какой скоростью ехала машина.",
    tries: [
      ["Разгон с места", [0, 3], "За равные секунды машина проходит отрезки 1,5; 4,5; 7,5 м. Они относятся как 1 : 3 : 5."],
      ["Торможение", [20, -4], "Скорость падает на 4 м/с за секунду, машина встанет через 5 с. На графике это место, где линия дошла до нуля."],
      ["Вдвое быстрее", [10, -4], "Скорость вдвое меньше прошлой, а тормозной путь меньше вчетверо: 12,5 м вместо 50. Он растёт как квадрат скорости."],
    ],
    knobs: [["Начальная скорость", "м/с", 0, 20, 1, 0], ["Ускорение", "м/с²", -5, 5, 0.5, 3]],
    again: true,
    draw(g, [v0, a], t) {
      const stop = a < 0 ? v0 / -a : Infinity;
      const end = min(6, stop);
      const now = min(t, end);
      const s = (t: number) => v0 * t + (a * t * t) / 2;
      const all = max(20, s(end));
      const X = (x: number) => 90 + (x / all) * 800;
      g.ground(200);
      list(floor(now) + 1, (i) => {
        car(g, X(s(i)), 198, fade(g.hue, 0.25), 1, 0, 0.8);
        g.line([[X(s(i)), 206], [X(s(i)), 224]], gold, 4);
        g.text(`${i} с`, X(s(i)), 242, gold, 17);
      });
      const speed = v0 + a * now;
      car(g, X(s(now)), 198, blue, 1, s(now) * 30, 0.8);
      g.arrow(X(s(now)) + 56, 170, speed * 7, 0, green, "v");
      if (now < end || a === 0) g.arrow(X(s(now)), 118, a * 18, 0, red, "a");
      g.graph({
        at: [120, 320, 780, 220], x: [0, 6, "t, с"], y: [0, 50, "v, м/с"],
        lines: [[(x) => (x > end ? NaN : v0 + a * x), fade(green, 0.5), [6, 8]], [[[0, v0], [now, speed]], green]],
        area: [(x) => v0 + a * x, 0, now, green], dots: [[now, speed, green]],
      });
      return [["Скорость", show(max(0, speed), "м/с")], ["Пройдено", show(s(now), "м")], ["Время", show(now, "с")]];
    },
  },
  4: {
    law: "h = \\frac{g t^2}{2}",
    what: "Железный шар и пёрышко отпускают одновременно. Без воздуха оба падают с одним ускорением. В воздухе лёгкое пёрышко быстро перестаёт разгоняться, а тяжёлый шар сопротивления почти не замечает.",
    use: "Так проверили законы Галилея на Луне: в 1971 году астронавт Дэвид Скотт уронил молоток и перо, и они упали вместе.",
    tries: [
      ["Без воздуха", [20, 2, 0], "Шар и перо летят рядом. Тяжёлый шар Земля тянет сильнее, но его и труднее разогнать, поэтому ускорение у всех одно."],
      ["С воздухом", [20, 2, 1], "Сопротивление воздуха быстро уравнивает вес пёрышка, и дальше оно опускается ровно."],
      ["На Луне", [20, 0, 0], "Притяжение в шесть раз слабее. Время растёт не в шесть раз, а в корень из шести, то есть примерно в 2,5 раза."],
    ],
    knobs: [["Высота", "м", 5, 40, 1, 20], ["Планета", worlds.map((w) => w[0]), 2], ["Воздух", ["Нет", "Есть"], 0]],
    again: true,
    draw(g, [h, world, air], t) {
      const [, G, color] = worlds[world];
      const time = sqrt((2 * h) / G);
      const Y = (s: number) => 70 + (min(s, h) / h) * 420;
      planet(g, 330, 1130, 640, color, t * 0.02);
      g.ground(512, 80, 600, color);
      const glass = air ? "#7fd0ff" : "#ffffff";
      for (const x of [210, 430]) {
        g.area([[x - 62, 40], [x + 62, 40], [x + 62, 512], [x - 62, 512]], fade(glass, air ? 0.1 : 0.03), fade(glass, 0.5), 3);
        if (air) list(26, (i) => g.disc(x - 52 + 104 * chance(i + x), 60 + 440 * ((chance(i * 3 + x) + t * 0.05) % 1), 2.5, "#bfe6ff70"));
      }
      // The places after equal pieces of time.
      const now = min(t, time);
      const feather = air && world ? drift(G, t) : fall(G, now);
      list(floor(now / (time / 6)) + 1, (i) => g.ring(210, Y(fall(G, (i * time) / 6)), 20, "#ffffff40", 2, [4, 6]));
      g.ball(210, Y(fall(G, now)) - 4, 22, steel);
      const [fx, fy] = [430 + (air ? sin(t * 3) * 14 : 0), Y(feather) - 6];
      const tilt = air ? sin(t * 3) * 0.5 : 0.2;
      g.line([[fx - 26 * cos(tilt), fy - 26 * sin(tilt)], [fx + 26 * cos(tilt), fy + 26 * sin(tilt)]], white, 3);
      list(9, (i) => {
        const [x, y] = [fx + (i - 4) * 6 * cos(tilt), fy + (i - 4) * 6 * sin(tilt)];
        g.line([[x, y], [x - 8, y - 11 + abs(i - 5)]], violet, 3);
        g.line([[x, y], [x - 8, y + 11 - abs(i - 5)]], violet, 3);
      });
      if (now < time) g.arrow(270 - 20, Y(fall(G, now)), 0, min(110, G * now * 4), green, "v");
      g.span(110, 70, 110, 490, `${h} м`, "#ffffffa0", 14);
      g.graph({
        at: [690, 80, 260, 400], x: [0, time * 1.05, "t, с"], y: [0, h, "s, м"],
        lines: [[(x) => fall(G, x), "#ffffff60", [5, 7]], [list(61, (i): Point => [(now * i) / 60, fall(G, (now * i) / 60)]), steel], [list(61, (i): Point => [(now * i) / 60, air && world ? drift(G, (now * i) / 60) : fall(G, (now * i) / 60)]), violet]],
        dots: [[now, fall(G, now), steel]],
      });
      return [["Время падения шара", show(time, "с")], ["Скорость шара", show(G * now, "м/с")], ["Скорость у земли", show(G * time, "м/с")], ["Ускорение", show(G, "м/с²")], ...(air && !world ? ([["На Луне", "воздуха нет, трубка пустая"]] as [string, string][]) : [])];
    },
  },
  5: {
    law: "l = \\frac{v_0^2 \\sin 2\\alpha}{g}",
    what: "Мяч летит сразу в двух движениях: по горизонтали равномерно, по вертикали как брошенный вверх камень. Синяя стрелка не меняется, а красная уменьшается, исчезает в верхней точке и растёт вниз. Потяни за кружок и задай бросок сам.",
    use: "По этим формулам рассчитывают прыжки с трамплина, струи фонтанов и броски в баскетболе.",
    tries: [
      ["Дальше всего", [20, 45], "При 45° сомножитель sin 2α равен единице, больше он быть не может."],
      ["30° и 60°", [20, 60], "Сравни с 30°: дальность та же, ведь sin 120° = sin 60°. Но крутой бросок летит дольше и выше."],
      ["Настильно", [20, 15], "Скорость почти вся горизонтальная, но мяч слишком мало времени в воздухе и падает близко."],
    ],
    knobs: [["Скорость", "м/с", 5, 25, 0.5, 20], ["Угол", "°", 10, 85, 1, 55]],
    draw(g, [v, deg], t) {
      const [vx, vy] = [v * cos(deg * rad), v * sin(deg * rad)];
      const G = 9.8;
      const time = (2 * vy) / G;
      const [far, high] = [vx * time, (vy * vy) / 2 / G];
      const k = 12.6;
      const at = (s: number): Point => [90 + vx * s * k, 510 - (vy * s - fall(G, s)) * k];
      const now = min(time, t % (time + 0.9));
      g.ground(522);
      list(8, (i) => {
        g.line([[90 + i * 10 * k, 522], [90 + i * 10 * k, 534]], "#ffffff80", 2);
        g.text(`${i * 10}`, 90 + i * 10 * k, 552, "#a9bfb4", 16);
      });
      // Where other angles would lead.
      for (const other of [15, 30, 45, 60, 75]) {
        const [a, b] = [v * cos(other * rad), v * sin(other * rad)];
        g.line(list(41, (i): Point => { const s = ((2 * b) / G) * (i / 40); return [90 + a * s * k, 510 - (b * s - fall(G, s)) * k]; }), "#ffffff1c", 2);
      }
      g.line(list(61, (i) => at((time * i) / 60)), fade(g.hue, 0.55), 3, [4, 9]);
      g.glow(list(61, (i) => at((now * i) / 60)), g.hue, 5);
      const [x, y] = at(now);
      g.ball(x, y, 16, gold);
      g.arrow(x, y, vx * 5, 0, blue, "vₓ", 4);
      g.arrow(x, y, 0, -(vy - G * now) * 5, red, "", 4);
      g.arrow(x, y, vx * 5, -(vy - G * now) * 5, green, "v", 5);
      const [hx, hy] = [90 + vx * 7, 510 - vy * 7];
      g.line([[90, 510], [hx, hy]], "#ffffff80", 3);
      g.angle(90, 510, 60, -deg * rad, 0, `${deg}°`);
      g.grab(hx, hy, (x, y) => ({ 0: hypot(x - 90, 510 - y) / 7, 1: atan2(510 - y, x - 90) / rad }));
      return [["Дальность", show(far, "м")], ["Высота подъёма", show(high, "м")], ["Время полёта", show(time, "с")], ["Скорость сейчас", show(hypot(vx, vy - G * now), "м/с")]];
    },
  },
  6: {
    law: "a = \\frac{v^2}{R} = \\omega^2 R",
    what: "Скорость шарика всё время направлена по касательной, а ускорение – к центру. Оно не меняет величину скорости, оно только поворачивает её. Перережь нить: ускорения не станет, и шарик улетит по прямой.",
    use: "На этом работают центрифуги, стиральные машины и повороты дорог: чем круче поворот, тем больше нужна сила.",
    tries: [
      ["Перережь нить", [1.5, 0.5, 1], "Без нити шарик летит по касательной, а не от центра. Никакой силы, которая толкала бы его наружу, нет."],
      ["Вдвое быстрее", [1.5, 1, 0], "Частота выросла вдвое, а ускорение вчетверо: в формуле ω стоит в квадрате."],
      ["Большой круг", [2.5, 0.5, 0], "За тот же оборот шарик проходит больше, поэтому и скорость, и ускорение растут вместе с радиусом."],
    ],
    knobs: [["Радиус", "м", 0.5, 2.5, 0.1, 1.5], ["Частота", "об/с", 0.1, 1, 0.05, 0.5], ["Нить", ["Цела", "Перерезана"], 0]],
    draw(g, [R, n, cut], t) {
      const w = tau * n;
      const r = R * 92;
      const [cx, cy] = [420, 300];
      // The cut comes after one turn and a bit, then everything repeats.
      const free = 1.12 / n;
      const loop = free + 700 / (w * r);
      const now = cut ? t % loop : t;
      const a = -w * min(now, cut ? free : now);
      const fly = cut ? max(0, now - free) : 0;
      const [px, py] = [cx + cos(a) * r, cy + sin(a) * r];
      const [ux, uy] = [sin(a), -cos(a)];
      const [x, y] = [px + ux * w * r * fly, py + uy * w * r * fly];
      g.ring(cx, cy, r, "#ffffff40", 3, [6, 10]);
      g.ring(cx, cy, r, fade(g.hue, 0.8), 5, [], a, a + min(w * min(now, cut ? free : now), 2.2));
      if (fly) g.line([[px, py], [x, y]], gold, 3, [6, 8]);
      else g.line([[cx, cy], [x, y]], white, 3);
      wheel(g, cx, cy, 22, a);
      g.ball(x, y, 20, g.hue);
      const speed = w * R;
      g.arrow(x, y, ux * min(200, speed * 17), uy * min(200, speed * 17), green, "v");
      if (!fly) g.arrow(x, y, -cos(a) * min(r - 24, w * w * R * 5), -sin(a) * min(r - 24, w * w * R * 5), red, "a");
      if (!cut) g.grab(cx + r * cos(2.4), cy + r * sin(2.4), (x, y) => ({ 0: hypot(x - cx, y - cy) / 92 }));
      g.graph({ at: [760, 150, 200, 280], x: [0, 1, "n, об/с"], y: [0, 100, "a, м/с²"], lines: [[(x) => (tau * x) ** 2 * R, red]], dots: [[n, w * w * R, red]] });
      return [["Линейная скорость", show(speed, "м/с")], ["Угловая скорость", show(w, "рад/с")], ["Период", show(1 / n, "с")], ["Ускорение", fly ? "0, нить не тянет" : show(w * w * R, "м/с²")]];
    },
  },
} as Scenes;
