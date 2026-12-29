import { code } from "../../lang";
import { abs, atan2, blue, clamp, cos, fade, gold, green, list, max, min, mix, mod, orange, rad, red, show, sin, sqrt, steel, white, wood, type Point, type Scenes } from "../kit";
import { car, cart, columns, person } from "../shapes";

const G = 9.8;
export default {
  1: {
    law: "\\vec F \\Delta t = \\Delta \\vec p",
    what: "Мяч ударяется и останавливается. Импульс, который он отдаёт, один и тот же, но отдать его можно быстро или медленно. Площадь под графиком силы не меняется, меняется её форма.",
    use: "Подушка безопасности, маты и согнутые колени при прыжке растягивают удар во времени и поэтому уменьшают силу.",
    tries: [
      ["В бетон", [0.5, 10, 0.01], "Удар длится сотую долю секунды, и сила огромная: импульс 5 кг·м/с нужно погасить почти мгновенно."],
      ["В подушку", [0.5, 10, 0.1], "Время в 10 раз больше, и сила в 10 раз меньше. Импульс погашен тот же."],
      ["Тяжёлый мяч", [2, 10, 0.1], "Импульс вырос вчетверо, и сила тоже: погасить его нужно за то же время."],
    ],
    knobs: [["Масса мяча", "кг", 0.1, 2, 0.1, 0.5], ["Скорость", "м/с", 2, 20, 1, 10], ["Время удара", "с", 0.01, 0.1, 0.01, 0.04]],
    draw(g, [m, v, hit], t) {
      const p = m * v;
      const F = p / hit;
      // The flight takes a second, the hit is shown fifteen times slower.
      const time = t % 3.4;
      const slow = clamp((time - 1) / (hit * 15));
      const soft = 10 + hit * 1500;
      const r = 20 + m * 14;
      const deep = soft * 0.8 * sin((slow * Math.PI) / 2);
      const wall = 520;
      const x = time < 1 ? mix(90, wall - r, time) : wall - r + deep;
      g.ground(330);
      g.box(wall + soft + 60, 190, 120, 280, "#5a6675");
      const pillow = blue;
      const { c } = g;
      c.beginPath();
      c.moveTo(wall + soft, 60);
      c.lineTo(wall, 60);
      c.bezierCurveTo(wall, 150, wall + deep * 1.02, 170, wall + deep, 230);
      c.bezierCurveTo(wall + deep * 1.02, 290, wall, 300, wall, 328);
      c.lineTo(wall + soft, 328);
      c.fillStyle = fade(pillow, 0.55);
      c.fill();
      c.strokeStyle = white;
      c.lineWidth = 3;
      c.stroke();
      const now = slow > 0 && slow < 1 ? ((Math.PI / 2) * F * sin(slow * Math.PI)) : 0;
      if (now) g.shine(x + r, 230, 40 + now * 0.05, orange);
      g.ball(x, 230, r, orange);
      const speed = time < 1 ? v : (v * (1 + cos(slow * Math.PI))) / 2;
      if (speed > 0.1) g.arrow(x, 230 - r - 22, speed * 11, 0, green, "v");
      if (now) g.arrow(x - r, 230, -min(300, 20 + now * 0.12), 0, red, `F = ${show(now)} Н`);
      const top = (Math.PI / 2) * F;
      const f = (x: number) => (x < hit ? top * sin((x / hit) * Math.PI) : 0);
      g.graph({ at: [130, 410, 770, 130], x: [0, 0.1, "время удара, с"], y: [0, max(400, top * 1.1), "F, Н"], lines: [[f, red]], area: [f, 0, slow * hit, red], dots: [[slow * hit, now, red]] });
      return [["Импульс мяча", show(p, "кг·м/с")], ["Средняя сила удара", show(F, "Н")], ["Наибольшая сила", show(top, "Н")], ["Осталось импульса", show(m * speed, "кг·м/с")]];
    },
  },
  2: {
    law: "A = F s \\cos\\alpha",
    what: "Санки тянут за верёвку под углом. Работу совершает только та часть силы, которая направлена вдоль движения: зелёная стрелка. Потяни за руку и измени угол.",
    use: "Поэтому тяжёлые санки выгодно тянуть за длинную верёвку: угол меньше, и сила расходуется не зря.",
    tries: [
      ["Вдоль дороги", [100, 0, 1.5], "Косинус нуля равен единице: вся сила работает, на каждый метр уходит 100 Дж."],
      ["Под углом 60°", [100, 60, 1.5], "cos 60° = 0,5, поэтому полезна только половина силы. Остальное лишь приподнимает санки."],
      ["Быстрее", [100, 0, 3], "Работа на метр не изменилась, но метры бегут вдвое быстрее, и мощность вдвое больше."],
    ],
    knobs: [["Сила", "Н", 20, 200, 10, 100], ["Угол верёвки", "°", 0, 80, 1, 30], ["Скорость", "м/с", 0.5, 3, 0.1, 1.5]],
    again: true,
    draw(g, [F, deg, v], t) {
      const a = deg * rad;
      const s = v * t;
      const x = 330;
      g.ground(380, 0, 1000, "#dff3ff");
      list(26, (i) => {
        const at = i * 60 - ((s * 60) % 60);
        g.line([[at, 384], [at, 398]], "#ffffff70", 2);
        g.disc(mod(i * 211 - s * 25, 1040) - 20, (i * 83) % 330, 3, "#ffffff70");
      });
      g.line([[x - 90, 374], [x + 70, 374], [x + 96, 350]], wood, 9);
      list(3, (i) => g.line([[x - 60 + i * 50, 372], [x - 60 + i * 50, 344]], wood, 6));
      g.box(x - 10, 330, 150, 20, wood);
      person(g, x - 30, 322, 70, blue, 0.3);
      const from: Point = [x + 84, 344];
      const rope = 260;
      const hand: Point = [from[0] + cos(a) * rope, from[1] - sin(a) * rope];
      g.line([from, hand], white, 4);
      const tall = max(110, (380 - hand[1]) / 0.72);
      if (deg < 45) person(g, hand[0] + 14, 380, tall, white, s * 5, 0.4);
      else g.ball(...hand, 14, white);
      const k = 1.5;
      g.arrow(...from, F * k * cos(a), 0, green, "");
      g.arrow(...from, 0, -F * k * sin(a), "#ffffff70", "", 3);
      g.arrow(...from, F * k * cos(a), -F * k * sin(a), red, "F");
      g.text(`${show(F * cos(a))} Н`, from[0] + (F * k * cos(a)) / 2 + 20, from[1] + 20, green);
      if (deg > 4) g.angle(...from, 70, -a, 0, `${deg}°`);
      g.grab(...hand, (x, y) => ({ 1: atan2(from[1] - y, x - from[0]) / rad }));
      const A = F * s * cos(a);
      g.graph({ at: [120, 455, 780, 95], x: [0, 20, "s, м"], y: [0, 200, "F вдоль пути, Н"], lines: [[() => F * cos(a), green]], area: [() => F * cos(a), 0, min(20, s), green], dots: [[min(20, s), F * cos(a), green]] });
      return [["Пройдено", show(s, "м")], ["Работа", show(A, "Дж")], ["Мощность", show(F * v * cos(a), "Вт")]];
    },
  },
  3: {
    law: "E_к = \\frac{m v^2}{2}",
    what: "Машина тормозит с постоянной силой. Чтобы остановиться, она должна отдать всю кинетическую энергию на работу трения. Энергия растёт как квадрат скорости, и тормозной путь тоже.",
    use: "Поэтому в городе скорость ограничивают: на 60 км/ч тормозной путь почти в полтора раза длиннее, чем на 50.",
    tries: [
      ["36 км/ч", [1000, 10], "Энергия 50 кДж. При силе торможения 7000 Н её хватает на 7 метров."],
      ["72 км/ч", [1000, 20], "Скорость вдвое больше, а энергия и тормозной путь больше вчетверо."],
      ["Гружёная", [2000, 10], "Масса вдвое больше, энергия тоже вдвое больше. Масса входит в формулу без квадрата."],
    ],
    knobs: [["Масса", "кг", 500, 3000, 100, 1000], ["Скорость", "м/с", 5, 30, 1, 15]],
    again: true,
    draw(g, [m, v], t) {
      const F = 7000;
      const E = (m * v * v) / 2;
      const long = E / F;
      const k = min(9, 720 / long);
      const a = F / m;
      const time = max(0, t - 1);
      const s = time * a > v ? long : v * time - (a * time * time) / 2;
      const X = 210 + s * k;
      const now = max(0, v - a * time);
      g.ground(330);
      const x0 = 210;
      if (s > 0) {
        g.line([[x0 - 30, 334], [X - 30, 334]], "#02060a", 9);
        g.line([[x0 + 30, 334], [X + 30, 334]], fade(orange, 0.35), 5);
      }
      g.line([[x0 + 60, 250], [x0 + 60, 330]], red, 4);
      g.text("тормоз", x0 + 60, 232, red);
      car(g, t < 1 ? mix(-60, x0, t) : X, 330, blue, 1, t < 1 ? t * 200 : 0, 0.8 + m / 6000);
      if (now > 0 && t > 1) {
        g.arrow(X - 60, 312, -110, 0, red, "F тр");
        list(3, (i) => g.shine(X - 34 + i * 33, 330, 30, orange, 0.7));
      }
      if (now > 0) g.arrow((t < 1 ? mix(-60, x0, t) : X) + 70, 290, now * 7, 0, green, "v");
      if (now === 0) g.span(x0, 196, X, 196, `${show(long)} м`, gold);
      const left = (m * now * now) / 2;
      columns(g, 90, 560, 130, max(E, 1), [["Eк", left, green], ["тепло", E - left, orange]]);
      g.graph({ at: [330, 440, 600, 105], x: [0, 30, "v, м/с"], y: [0, max(500, (m * 0.45) * 1.05), "Eк, кДж"], lines: [[(x) => (m * x * x) / 2000, green]], dots: [[now, left / 1000, green]] });
      return [["Энергия вначале", show(E / 1000, "кДж")], ["Скорость сейчас", show(now, "м/с")], ["Тормозной путь", show(long, "м")], ["Перешло в тепло", show((E - left) / 1000, "кДж")]];
    },
  },
  4: {
    law: "E_п = m g h",
    what: "Молот поднимают, и он запасает энергию. Когда он падает, эта энергия забивает сваю в землю. Подними молот выше, потянув за него, и свая войдёт глубже.",
    use: "Вода за плотиной ГЭС – такой же поднятый груз: падая, она крутит турбины.",
    tries: [
      ["Поднять на 2 м", [200, 2], "Запасено 3,9 кДж. Грунт сопротивляется с силой 20 кН, и этого хватает на 20 см."],
      ["Поднять на 4 м", [200, 4], "Высота вдвое больше, энергия и глубина тоже вдвое больше."],
      ["Тяжёлый молот", [500, 2], "Масса работает так же, как высота: в 2,5 раза тяжелее молот, в 2,5 раза глубже свая."],
    ],
    knobs: [["Масса молота", "кг", 50, 500, 10, 200], ["Высота", "м", 0.5, 5, 0.1, 3]],
    draw(g, [m, h], t) {
      const E = m * G * h;
      const deep = E / 20000;
      const k = 52;
      const fall = sqrt((2 * h) / G);
      const time = t % (fall + 3.4);
      const wait = 1.4;
      const f = clamp(time - wait, 0, fall);
      const y = h - (G * f * f) / 2;
      const push = clamp((time - wait - fall) / 0.25);
      const top = 420 - 100;
      const down = deep * 100 * push;
      g.ground(420);
      g.area([[60, 420], [640, 420], [640, 600], [60, 600]], "#5a402a66");
      list(26, (i) => g.disc(80 + ((i * 137) % 540), 440 + ((i * 59) % 150), 5 + (i % 4) * 2, "#8a6a4a55", 4));
      g.line([[230, 420], [230, 40], [470, 40], [470, 420]], steel, 9);
      g.box(350, top + 110 + down, 42, 220, wood, 0, "", 4);
      const w = 70 + m * 0.12;
      const Y = top + down - y * k - 26;
      g.line([[350, 40], [350, Y - 24]], push ? "#ffffff30" : white, 4);
      if (push > 0 && push < 1) g.shine(350, top + down, 130, orange);
      g.box(350, Y, w, 50, g.hue, 0, `${m} кг`);
      if (time < wait) g.grab(350, Y, (_, y) => ({ 1: (top - 26 - y) / k }), 34);
      g.span(520, top, 520, top - h * k, `${show(h)} м`, gold, 26);
      if (push === 1) g.span(420, 420 - 100, 420, 420 - 100 + down, `${show(deep * 100)} см`, green, -24);
      const speed = G * f;
      const kinetic = push ? 0 : (m * speed * speed) / 2;
      columns(g, 720, 500, 330, max(8000, E), [["Eп", push ? 0 : m * G * y, blue], ["Eк", kinetic, green], ["работа", push * E, orange]]);
      return [["Запас энергии", show(E / 1000, "кДж")], ["Высота сейчас", show(max(0, y), "м")], ["Скорость", show(push ? 0 : speed, "м/с")], ["Свая входит на", show(deep * 100, "см")]];
    },
  },
  5: {
    law: "E_п + E_к = const",
    what: "Тележка катится по горкам. Внизу она быстрее всего, наверху почти останавливается: энергия перетекает из одного вида в другой, а сумма без трения не меняется. Потяни за тележку и подними старт.",
    use: "Американские горки работают без мотора: его заменяет запас высоты на первом подъёме.",
    tries: [
      ["Хватит на горку", [9, 0], "Старт выше средней горки, поэтому тележка перевалит через неё и поднимется справа на ту же высоту."],
      ["Не хватит", [5, 0], "Энергии меньше, чем нужно для вершины. Тележка качается в одной яме."],
      ["С трением", [9, 1], "Сумма столбиков «Eп» и «Eк» тает, зато растёт «тепло». Энергия не исчезла, она перешла в нагрев."],
    ],
    knobs: [["Высота старта", "м", 2, 10, 0.5, 9], ["Трение", ["Нет", "Есть"], 0]],
    again: true,
    make([h]) {
      let x = 0.02;
      while (hill(x) > h && x < 3) x += 0.005;
      return { x, v: 0, heat: 0 };
    },
    draw(g, [h, rough], _, s) {
      const k = 42;
      const Y = (y: number) => 470 - y * k;
      const X = (x: number) => 60 + x * 44;
      for (let i = 0; i < 24; i++) {
        const dt = g.dt / 24;
        const slope = (hill(s.x + 0.01) - hill(s.x - 0.01)) / 0.02;
        const long = sqrt(1 + slope * slope);
        const drag = rough ? 0.45 * Math.sign(s.v) : 0;
        s.v += ((-G * slope) / long - drag) * dt;
        s.x = clamp(s.x + (s.v / long) * dt, 0.01, 13.99);
        s.heat += abs(drag * s.v) * dt;
      }
      // The numbers are taken from the energy, so that errors do not pile up.
      const all = G * h;
      const y = hill(s.x);
      const kinetic = max(0, all - G * y - s.heat);
      if (!rough) s.v = Math.sign(s.v) * sqrt(2 * kinetic);
      const track = list(141, (i): Point => [X(i / 10), Y(hill(i / 10))]);
      g.area([...track, [X(14), 560], [X(0), 560]], fade(g.hue, 0.14));
      list(15, (i) => g.line([[X(i), Y(hill(i))], [X(i), 560]], "#ffffff18", 5));
      g.glow(track, g.hue, 6);
      g.line([[X(0), Y(h)], [X(14), Y(h)]], fade(gold, 0.6), 2, [8, 8]);
      g.text("высота старта", X(14) - 4, Y(h) - 18, gold, 17, "right");
      const slope = atan2(Y(hill(s.x + 0.05)) - Y(hill(s.x - 0.05)), 0.1 * 44);
      const [cx, cy] = [X(s.x) + sin(slope) * 22, Y(y) - cos(slope) * 22];
      g.box(cx, cy - 4, 56, 26, orange, slope, "", 8);
      for (const d of [-16, 16]) g.ball(X(s.x) + cos(slope) * d + sin(slope) * 8, Y(y) + sin(slope) * d - cos(slope) * 8, 9, steel);
      const speed = sqrt(2 * kinetic);
      g.arrow(cx, cy, cos(slope) * Math.sign(s.v) * speed * 7, sin(slope) * Math.sign(s.v) * speed * 7, green, "v", 4);
      g.grab(cx, cy, (_, y) => ({ 0: (470 - y - 22) / k }), 40);
      columns(g, 750, 545, 400, G * 10.5, [["Eп", G * y, blue], ["Eк", kinetic, green], ["тепло", s.heat, orange]]);
      return [["Высота", show(y, "м")], ["Скорость", show(speed, "м/с")], ["Eп + Eк на 1 кг", show(G * y + kinetic, "Дж")], ["Ушло в тепло", show(s.heat, "Дж")]];
    },
  },
  6: {
    law: "m_1 v_1 + m_2 v_2 = m_1 u_1 + m_2 u_2",
    what: "Две тележки сталкиваются. Сумма импульсов до и после удара одна и та же при любом ударе. А кинетическая энергия сохраняется, только если удар упругий: при слипании часть её уходит в тепло и смятие.",
    use: "Мятые зоны автомобилей специально делают удар неупругим: металл забирает энергию вместо пассажиров.",
    tries: [
      ["Равные, упруго", [2, 2, 4, 0, 0], "Тележки обменялись скоростями: первая встала, вторая поехала. Так ведут себя бильярдные шары."],
      ["Равные, слиплись", [2, 2, 4, 0, 1], "Общая скорость вдвое меньше. Импульс прежний, а половина энергии ушла в тепло."],
      ["Лёгкая в тяжёлую", [1, 5, 4, 0, 0], "Лёгкая отскакивает назад, а тяжёлая едва сдвигается, как мяч от стены."],
    ],
    knobs: [["Масса синей", "кг", 1, 6, 0.5, 3], ["Масса красной", "кг", 1, 6, 0.5, 2], ["Скорость синей", "м/с", 1, 6, 0.5, 4], ["Скорость красной", "м/с", -5, 0.5, 0.5, -2], ["Удар", ["Упругий", "Слиплись"], 0]],
    again: true,
    draw(g, [m1, m2, v1, v2, stuck], t) {
      const p = m1 * v1 + m2 * v2;
      const common = p / (m1 + m2);
      const [u1, u2] = stuck ? [common, common] : [2 * common - v1, 2 * common - v2];
      const [w1, w2] = [70 + m1 * 14, 70 + m2 * 14];
      const k = 44;
      const hit = 1.3;
      const time = t % 3.2;
      const [a, b] = [500 - w1 / 2 - 4, 500 + w2 / 2 + 4];
      const d = time - hit;
      const [x1, x2] = d < 0 ? [a + v1 * k * d * 1.6, b + v2 * k * d * 1.6] : [a + u1 * k * d * 1.6, b + u2 * k * d * 1.6];
      g.ground(320);
      if (abs(d) < 0.12) g.shine(500, 270, 130, gold);
      cart(g, x1, 320, w1, 44 + m1 * 5, blue, x1, `${m1.toLocaleString(code)} кг`);
      cart(g, x2, 320, w2, 44 + m2 * 5, red, x2, `${m2.toLocaleString(code)} кг`);
      if (!stuck) g.spring(x1 + w1 / 2, 280, x1 + w1 / 2 + min(26, max(6, x2 - w2 / 2 - x1 - w1 / 2)), 280, 4, 9);
      const [s1, s2] = d < 0 ? [v1, v2] : [u1, u2];
      g.arrow(x1, 200, s1 * 22, 0, green, show(s1));
      g.arrow(x2, 180, s2 * 22, 0, green, show(s2));
      // Momenta as arrows put one after another.
      const unit = 11;
      g.text("импульс", 90, 440, white, 20);
      const from = 500;
      g.arrow(from, 425, m1 * s1 * unit, 0, blue, "", 7);
      g.arrow(from + m1 * s1 * unit, 445, m2 * s2 * unit, 0, red, "", 7);
      g.arrow(from, 475, p * unit, 0, gold, "сумма", 8);
      const [before, now] = [(m1 * v1 * v1 + m2 * v2 * v2) / 2, (m1 * s1 * s1 + m2 * s2 * s2) / 2];
      g.text("энергия", 90, 540, white, 20);
      g.line([[180, 540], [180 + 700, 540]], "#ffffff18", 26);
      g.line([[180, 540], [180 + (700 * now) / before, 540]], green, 22);
      if (now < before - 1e-6) g.line([[180 + (700 * now) / before, 540], [880, 540]], orange, 22);
      return [["Импульс до и после", show(p, "кг·м/с")], ["Скорости после", `${show(u1)} и ${show(u2)} м/с`], ["Энергия до удара", show(before, "Дж")], ["Ушло в тепло", show(stuck ? before - (p * p) / (m1 + m2) / 2 : 0, "Дж")]];
    },
  },
} as Scenes;

// The profile of the roller coaster in metres: two pits and a hill between them.
function hill(x: number) {
  const u = (x - 7) / 7;
  return 11.5 * u ** 4 - 0.2 + 7 * Math.exp(-((x - 7.4) ** 2) / 2.2) + 0.7;
}
