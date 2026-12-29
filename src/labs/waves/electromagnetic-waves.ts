import { abs, blend, blue, chance, clamp, cos, exp, fade, floor, gold, green, hypot, light, list, max, min, mod, orange, red, show, sin, sqrt, steel, tau, white, type Pen, type Point, type Scenes, type Solid } from "../kit";
import { block, person } from "../shapes";
import { pool } from "./mechanical-waves";

function tower(g: Pen, x: number, y: number, h: number) {
  const w = h * 0.2;
  g.line([[x - w, y], [x, y - h], [x + w, y]], steel, 5);
  list(6, (i) => { const [a, b] = [i / 6, (i + 1) / 6]; g.line([[x - w * (1 - a), y - h * a], [x + w * (1 - b), y - h * b], [x - w * (1 - b), y - h * b]], "#8fa0ae", 3); });
  g.ball(x, y - h, 8, red);
}

export default {
  1: {
    law: "\\oint \\vec E\\,d\\vec l = -\\frac{d\\Phi}{dt}, \\qquad I_{см} = \\varepsilon_0\\frac{d\\Phi_E}{dt}",
    what: "Меняющееся магнитное поле окружает себя кольцами электрического. А меняющееся электрическое – кольцами магнитного, будто между пластинами конденсатора тоже идёт ток. Кольца сильнее всего не тогда, когда поле большое, а когда оно быстро меняется.",
    use: "Так поля рождают друг друга и бегут дальше уже без проводов: это и есть электромагнитная волна. На кольцах тока работает индукционная плита.",
    tries: [
      ["Меняется B", [0, 0.4], "Красный столб – магнитное поле. Золотые кольца – вихревое электрическое, у него нет ни начала, ни конца."],
      ["Меняется E", [1, 0.4], "Проводов между пластинами нет, но магнитные кольца появляются и там. Это ток смещения."],
      ["Не меняется", [1, 0], "Поле есть, но постоянное, и колец нет."],
    ],
    knobs: [["Что меняется", ["Магнитное поле", "Электрическое поле"], 1], ["Частота", "Гц", 0, 1, 0.1, 0.4]],
    view: [0.4, 0.4],
    make: () => ({ a: 0 }),
    draw(g, [kind, f], t, s) {
      s.a += tau * f * g.dt;
      const main = f ? cos(s.a) : 0.8;
      const speed = f ? -sin(s.a) * min(1, 0.4 + f) : 0;
      const [color, ring] = kind ? [gold, blue] : [red, gold];
      g.mid = [430, 300];
      const cap = (y: number, c: string) => {
        const n = 26;
        const p = (i: number, y: number): Solid => [cos((i / n) * tau) * 130, y, sin((i / n) * tau) * 130];
        list(n, (i) => g.face([p(i, y - 8), p(i + 1, y - 8), p(i + 1, y + 8), p(i, y + 8)], blend(c, "#02060a", 0.35), "", 0));
        for (const d of [-8, 8]) g.face(list(n, (i) => p(i, y + d)), fade(c, 0.85), white, 1);
      };
      if (kind) {
        cap(150, main > 0 ? red : blue);
        cap(-150, main > 0 ? blue : red);
        g.rod([0, 158, 0], [0, 260, 0], "#c07a48", 9);
        g.rod([0, -158, 0], [0, -260, 0], "#c07a48", 9);
        list(4, (i) => g.orb([0, 170 + mod(i * 26 + speed * 14, 88), 0], 7, blue));
        list(4, (i) => g.orb([0, -258 + mod(i * 26 + speed * 14, 88), 0], 7, blue));
      } else {
        block(g, [0, 195, 0], [120, 90, 120], "#707c88");
        block(g, [0, -195, 0], [120, 90, 120], "#707c88");
      }
      const h = 100 * main;
      list(9, (i) => {
        const [x, z] = [((i % 3) - 1) * (kind ? 62 : 38), (floor(i / 3) - 1) * (kind ? 62 : 38)];
        if (abs(h) > 8) g.vector([x, kind ? h : -h, z], [x, kind ? -h : h, z], color, "", 5);
      });
      for (const [r, y] of [[185, 0], [150, 60], [150, -60], [245, 0]] as const) {
        const k = clamp(abs(speed)) * (r > 200 ? 0.6 : 1);
        if (k < 0.04) continue;
        const n = 40;
        const p = (i: number): Solid => [cos((i / n) * tau) * r, y, sin((i / n) * tau) * r];
        list(n, (i) => g.put(p(i + 0.5), () => g.line([g.flat(p(i)), g.flat(p(i + 1))], fade(ring, 0.25 + 0.7 * k), 2 + 3 * k)));
        const way = Math.sign(speed);
        list(5, (i) => { const a = i * 8 + 3; g.vector(p(a), p(a + 3 * way), ring, "", 3 + 3 * k); });
      }
      g.flush();
      g.graph({ at: [740, 170, 220, 230], x: [0, 1, "период"], y: [-1.15, 1.15, "поле и кольца"], lines: [[(x) => (f ? cos(x * tau) : 0.8), color], [(x) => (f ? -sin(x * tau) : 0), ring]], dots: [[f ? mod(s.a / tau, 1) : 0, main, color], [f ? mod(s.a / tau, 1) : 0, f ? -sin(s.a) : 0, ring]] });
      return [["Поле сейчас", `${show(Math.round(main * 100))} %`], ["Скорость изменения", `${show(Math.round(abs(speed) * 100))} %`], ["Кольца", abs(speed) < 0.04 ? "исчезли" : kind ? "магнитные" : "электрические"]];
    },
  },
  2: {
    law: "\\vec a \\ne 0 \\Rightarrow \\text{излучение}, \\qquad P \\sim \\nu^4",
    what: "Заряд в антенне ходит вверх-вниз. Поле вокруг не успевает перестроиться сразу: новость о движении расходится со скоростью света. Поэтому от антенны отрываются волны. Сильнее всего они идут вбок, а вдоль антенны не идут совсем.",
    use: "Так работают антенна телефона, роутер и радиомачта. А небо голубое потому, что короткие волны излучаются гораздо сильнее длинных.",
    tries: [
      ["Длинная волна", [180, 0], "Частота низкая, волны редкие, и мощность совсем небольшая."],
      ["Короткая волна", [70, 0], "Частота выше в 2,6 раза, а излучённая мощность выросла в 44 раза!"],
      ["Заряд стоит", [100, 1], "Поле есть, но оно неподвижно. Без ускорения волн нет."],
    ],
    knobs: [["Длина волны", "м", 50, 200, 10, 100], ["Заряд", ["Колеблется", "Стоит"], 0]],
    draw(g, [L, still], t) {
      const [cx, cy] = [420, 300];
      const k = tau / L;
      const w = tau * 0.55 * (100 / L);
      const size = clamp((130 / L) ** 0.7, 0.6, 1.5);
      pool(g, (x, y) => {
        const [dx, dy] = [x - cx, y - cy];
        const r = hypot(dx, dy) + 1;
        const s2 = (dx / r) ** 2;
        if (still) return (dy / r) * exp(-r / 170) * 0.9;
        const q = k * r;
        // The far wave and the near field of a dipole.
        return clamp((size * s2 * (cos(q - w * t) + sin(q - w * t) / q) * 8.5) / sqrt(r + 40) , -1, 1);
      }, [0, 0, 1000, 600], 5, gold, "#1b5fa8", "#06101a");
      const y = still ? 0 : cos(w * t) * 42;
      g.line([[cx, cy - 70], [cx, cy + 70]], steel, 9);
      g.shine(cx, cy - y, 50, blue);
      g.ball(cx, cy - y, 14, blue, "−", "#fff");
      g.ball(cx, cy + y * 0.98, 10, red, "+", "#fff");
      if (!still) {
        const front = cx + mod(w * t, tau) / k;
        if (L < 210) g.span(front, 520, front + L, 520, `λ = ${show(L)} м`, white, 26);
        for (const s of [-1, 1]) g.arrow(cx + s * 250, 300, s * 70, 0, white, "", 6);
      }
      // How much goes each way.
      const [px, py] = [860, 150];
      g.disc(px, py, 100, "#050b10c0");
      const petal = list(73, (i): Point => { const a = (i / 72) * tau; const r = still ? 0 : cos(a) ** 2 * 82; return [px + cos(a) * r, py + sin(a) * r]; });
      g.area(petal, fade(gold, 0.35), gold, 3);
      g.line([[px, py - 30], [px, py + 30]], steel, 6);
      g.text("куда излучает", px, py + 122, white, 17);
      return [["Частота", still ? "0" : show(300 / L, "МГц")], ["Излучённая мощность", still ? "0" : `×${show((100 / L) ** 4)} от волны 100 м`], ["Вдоль антенны", "не излучает"]];
    },
  },
  3: {
    law: "\\vec E \\perp \\vec B \\perp \\vec v, \\qquad c = \\frac{E}{B}",
    what: "Слева передатчик, справа приёмник. Красные стрелки – электрическое поле, синие – магнитное, они всегда под прямым углом. Поставь на пути металл, стекло или решётку и смотри, что дойдёт. Картинку можно вращать.",
    use: "Дверца микроволновки – решётка: свет проходит, а волны длиной 12 см нет. Поляризационные очки работают так же.",
    tries: [
      ["Металл", [1, 160], "Электроны металла гасят волну и отражают её. Поэтому в лифте нет связи."],
      ["Решётка вдоль E", [3, 160], "Поле гоняет электроны вдоль прутьев, и волна отражается. Не проходит!"],
      ["Решётка поперёк", [4, 160], "Поперёк прутьев электронам бежать некуда, и волна проходит. Значит, волна поперечная."],
    ],
    knobs: [["На пути", ["Ничего", "Металл", "Стекло", "Прутья вдоль E", "Прутья поперёк"], 0], ["Длина волны", "мм", 80, 260, 10, 160]],
    view: [0.5, 0.35],
    draw(g, [kind, L], t) {
      g.mid = [530, 290];
      const pass = [1, 0, 0.85, 0.04, 0.95][kind];
      const back = [0, 1, 0.15, 0.95, 0.05][kind];
      const k = tau / L;
      const w = t * 4.2;
      const thick = kind === 2 ? 70 : 0;
      const A = 95;
      const at = (x: number) => {
        if (x < -thick / 2) return A * sin(k * (x + 400) - w);
        const inside = min(thick, x + thick / 2) * 0.5; // glass is one and a half times slower
        return A * pass * sin(k * (x + 400 + inside) - w);
      };
      block(g, [-450, 0, 0], [70, 110, 110], "#55626e");
      block(g, [450, 0, 0], [70, 110, 110], "#3f6b58");
      g.rod([-410, 0, 0], [410, 0, 0], "#5a6b78", 2);
      const step = 13;
      let last: [Solid, Solid] | undefined;
      for (let x = -405; x <= 405; x += step) {
        const a = at(x);
        const [e, b]: [Solid, Solid] = [[x, a, 0], [x, 0, a * 0.75]];
        if (abs(a) > 5) { g.rod([x, 0, 0], e, blend("#7a3028", red, abs(a) / A), 3); g.rod([x, 0, 0], b, blend("#1c4668", blue, abs(a) / A), 3); }
        if (last) { g.rod(last[0], e, red, 4); g.rod(last[1], b, blue, 4); }
        last = [e, b];
      }
      if (kind === 1) block(g, [0, 0, 0], [12, 270, 270], steel);
      if (kind === 2) for (const x of [-35, 35]) g.face([[x, -130, -130], [x, 130, -130], [x, 130, 130], [x, -130, 130]], "#9fe8ff40", "#c9f4ff", 3);
      if (kind > 2) list(9, (i) => { const p = -128 + i * 32; kind === 3 ? g.rod([0, -135, p], [0, 135, p], steel, 7) : g.rod([0, p, -135], [0, p, 135], steel, 7); });
      g.vector([-200, 175, 0], [-80, 175, 0], green, "v", 6);
      if (back > 0.3) g.vector([-90, -170, 0], [-230, -170, 0], orange, "отразилась", 6);
      g.flush();
      const got = pass * pass;
      g.meter(890, 500, 66, got, `${show(Math.round(got * 100))} %`, green);
      g.text("передатчик", 120, 560, "#a9bfb4", 18);
      g.text("E", 60, 60, red, 26);
      g.text("B", 95, 60, blue, 26);
      return [["Дошло энергии", `${show(Math.round(got * 100))} %`], ["Отразилось", `${show(Math.round(back * back * 100))} %`], ["Частота", show(300 / L, "ГГц")]];
    },
  },
  4: {
    law: "\\lambda = \\frac{c}{\\nu}, \\qquad E = h\\nu",
    what: "Радио, тепло, свет и рентген – одно и то же. Отличается только длина волны. Веди ползунок слева направо: волны становятся короче, а энергия каждой порции растёт. Видимый свет – тонкая полоска посередине.",
    use: "Длинные волны обходят дома, инфракрасные чувствуются теплом, ультрафиолет даёт загар, а гамма-лучи проходят сквозь стену.",
    tries: [
      ["Микроволновка", [-0.9], "12 см. Волна раскачивает молекулы воды, и еда греется."],
      ["Зелёный свет", [-6.27], "0,54 микрона. На эти волны глаз чувствительнее всего."],
      ["Рентген", [-10], "Волна размером с атом. Проходит сквозь мышцы, но застревает в костях."],
    ],
    knobs: [["Длина волны, степень 10", "", -13, 3, 0.01, -6.27]],
    draw(g, [p], t) {
      const L = 10 ** p;
      const bands: [number, number, string, string, string, string][] = [
        [3, -0.0, "радио", "#8a5a3c", "антенна", "радио, телевидение, связь"], [0, -3, "микроволны", "#b06a34", "магнетрон", "СВЧ-печь, Wi-Fi, радар"],
        [-3, -6.12, "инфракрасные", "#b8322a", "всё тёплое", "пульт, тепловизор, обогрев"], [-6.12, -6.42, "свет", "#3fbf5a", "Солнце, лампа", "зрение, фото"],
        [-6.42, -8, "ультрафиолет", "#7a4bd8", "Солнце, ртутная лампа", "загар, обеззараживание"], [-8, -11, "рентген", "#3f7fd8", "рентгеновская трубка", "снимки костей, кристаллы"], [-11, -13, "гамма", "#38c0c8", "ядра атомов", "лечение опухолей"],
      ];
      const at = (p: number) => 50 + ((3 - p) / 16) * 900;
      const seen = p <= -6.12 && p >= -6.42;
      const me = bands.find((b) => p <= b[0] && p >= b[1]) ?? bands[6];
      const color = seen ? light(L * 1e9) : me[3];
      for (const b of bands) {
        const on = b === me;
        g.area([[at(b[0]), 250], [at(b[1]), 250], [at(b[1]), 320], [at(b[0]), 320]], fade(b[3], on ? 1 : 0.45), on ? white : "#00000040", on ? 3 : 1);
        if (b[2] !== "свет") g.text(b[2] === "ультрафиолет" ? "УФ" : b[2], (at(b[0]) + at(b[1])) / 2, 285, on ? white : "#c9d6dc", b[2].length > 8 ? 14 : 16);
      }
      list(16, (i) => { const x = at(-6.12 - (i / 16) * 0.3); g.area([[x, 250], [x + 1.6, 250], [x + 1.6, 320], [x, 320]], light(760 * 10 ** (-(i / 16) * 0.3))); });
      list(5, (i) => { const q = [3, 0, -3, -6, -9][i]; g.text(["1 км", "1 м", "1 мм", "1 мкм", "1 нм"][i], at(q), 346, "#a9bfb4", 16); });
      const x = at(p);
      g.line([[x, 236], [x, 332]], white, 4);
      g.ball(x, 230, 13, white);
      g.grab(x, 230, (px) => ({ 0: 3 - ((px - 50) / 900) * 16 }), 26);
      // The wave runs, it gets shorter to the right.
      const long = 330 / 1.36 ** (3 - p);
      g.glow(list(901, (i): Point => [50 + i, 120 + 55 * sin((i * tau) / max(5, long) - t * 6)]), color, 4);
      const sizes: [number, string][] = [[2, "стадион"], [0.8, "дом"], [-0.3, "человек"], [-1.6, "монета"], [-3, "песчинка"], [-4.2, "волос"], [-5.3, "клетка"], [-6.6, "бактерия"], [-7.4, "вирус"], [-8.8, "молекула"], [-10.2, "атом"], [-12, "меньше атома"], [-14, "ядро"]];
      const like = sizes.reduce((a, b) => (abs(b[0] - p) < abs(a[0] - p) ? b : a))[1];
      const card = (x: number, a: string, b: string, c: string) => { g.box(x, 460, 286, 130, "#0e1a21", 0, "", 14); g.text(a, x, 424, "#a9bfb4", 17); g.text(b, x, 466, c, b.length > 19 ? 17 : 22); };
      card(197, "размером как", like, white);
      card(500, "откуда", me[4], color);
      card(803, "где пригодится", me[5], color);
      const E = 1.24e-6 / L;
      return [["Вид", me[2]], ["Длина волны", L >= 1000 ? show(L / 1000, "км") : L >= 1 ? show(L, "м") : L >= 0.01 ? show(L * 100, "см") : L >= 1e-3 ? show(L * 1000, "мм") : L >= 1e-6 ? show(L * 1e6, "мкм") : show(L * 1e9, "нм")], ["Частота", show(3e8 / L, "Гц")], ["Энергия кванта", show(E, "эВ")]];
    },
  },
  5: {
    law: "u = U_m(1 + m\\cos\\Omega t)\\cos\\omega t",
    what: "Голос колеблется слишком медленно, чтобы антенна могла его излучить. Поэтому его сажают на быструю волну: меняют её высоту или частоту. Приёмник настраивается на эту волну, отрезает быстрое дрожание и достаёт голос обратно.",
    use: "Так работают радио, рация, Bluetooth и сотовая связь. Станции не мешают друг другу, потому что у каждой своя несущая частота.",
    tries: [
      ["AM", [0.7, 0, 30], "Меняется высота волны. По контуру видно голос."],
      ["FM", [0.7, 1, 30], "Высота одна и та же, меняется частота. Помехи портят высоту, поэтому FM звучит чище."],
      ["Мимо станции", [0.7, 0, 45], "Контур приёмника настроен на другую частоту. Слышен только шум."],
    ],
    knobs: [["Глубина", "", 0, 1, 0.1, 0.7], ["Способ", ["AM: высота", "FM: частота"], 0], ["Настройка приёмника", "", 15, 45, 1, 30]],
    draw(g, [m, fm, tune], t) {
      const f = 30;
      const voice = (x: number) => (sin(x * 1.0) + 0.55 * sin(x * 2.3 + 1)) / 1.4;
      const hear = 1 / (1 + ((tune - f) / 2.2) ** 2);
      const row = (y: number, h: number, name: string, color: string) => { g.box(500, y, 620, h, "#07110d", 0, "", 10); g.text(name, 500, y - h / 2 - 14, color, 18); };
      const span = (y: number, f: (x: number) => number, color: string, n: number, width = 3) => g.glow(list(n, (i): Point => [195 + (i / (n - 1)) * 610, y - f((i / (n - 1)) * 14 - t * 3)]), color, width);
      row(85, 90, "голос", green);
      span(85, (x) => voice(x) * 34, green, 200, 4);
      row(270, 150, fm ? "волна: меняется частота" : "волна: меняется высота", gold);
      const wave = (x: number) => (fm ? cos(x * 11 + m * 6 * (-cos(x) - (0.55 / 2.3) * cos(x * 2.3 + 1))) * 48 : (1 + m * voice(x)) * cos(x * 11) * 36);
      span(270, wave, gold, 900);
      if (!fm) for (const s of [-1, 1]) g.line(list(200, (i): Point => { const x = (i / 199) * 14 - t * 3; return [195 + (i / 199) * 610, 270 - s * (1 + m * voice(x)) * 36]; }), fade(green, 0.8), 3, [7, 6]);
      row(470, 110, "в динамике", hear > 0.5 ? green : red);
      span(470, (x) => voice(x - 1) * 40 * hear * m + (1 - hear) * (chance(floor(x * 40 + t * 30)) - 0.5) * 50, hear > 0.5 ? green : red, 330, 4);
      tower(g, 90, 340, 220);
      list(3, (i) => g.ring(90, 120, 20 + mod(t * 40 + i * 26, 78), fade(gold, 1 - mod(t * 40 + i * 26, 78) / 78), 3));
      person(g, 90, 520, 120);
      g.text("диктор", 90, 552, "#a9bfb4", 17);
      // The receiver with its scale.
      g.box(905, 330, 150, 120, "#3a2a1c", 0, "", 14);
      g.box(905, 300, 124, 30, "#0b1a12", 0, "", 5);
      const at = (v: number) => 848 + ((v - 15) / 30) * 114;
      g.line([[at(f), 290], [at(f), 310]], gold, 3);
      g.line([[at(tune), 286], [at(tune), 314]], red, 4);
      g.ball(870, 355, 16, steel);
      g.disc(930, 355, 24, "#140d08");
      g.line([[960, 270], [985, 190]], steel, 4);
      g.shine(905, 330, 130, green, hear * 0.5);
      return [["Приём", hear > 0.5 ? "есть" : "нет, другая частота"], ["Сила сигнала", `${show(Math.round(hear * 100))} %`], ["Высота волны", fm ? "постоянная" : `меняется на ${show(m * 100)} %`]];
    },
  },
  6: {
    law: "R = \\frac{ct}{2}",
    what: "Радар посылает короткий импульс и ждёт эхо. Волна летит со скоростью света, и по времени легко найти расстояние. А телевизор складывает картинку из точек трёх цветов: чем больше строк, тем чётче.",
    use: "Радары ведут самолёты, предупреждают о ливне и помогают машине не врезаться. Экран телефона устроен так же, как телевизор.",
    tries: [
      ["Самолёт", [0, 150, 40], "Эхо вернулось через тысячную долю секунды: до самолёта 150 км."],
      ["Далеко", [0, 400, 40], "Время больше, и эхо гораздо слабее: оно падает как четвёртая степень расстояния."],
      ["Экран: 16 строк", [1, 150, 16], "Строк мало, видны отдельные точки. Каждая состоит из красной, зелёной и синей полоски."],
    ],
    knobs: [["Что показать", ["Радар", "Экран"], 0], ["До самолёта", "км", 20, 400, 10, 150], ["Строк на экране", "", 8, 72, 4, 40]],
    draw(g, [tv, R, rows], t) {
      const time = (2 * R) / 3e5;
      if (tv) {
        const [X, Y, w, h] = [40, 50, 640, 480];
        g.box(X + w / 2, Y + h / 2, w + 36, h + 36, "#11181d", 0, "", 20);
        const size = h / rows;
        const cols = floor(w / size);
        // A picture as a function: the sky, the sun, the sea and a boat.
        const scene = (x: number, y: number) => {
          const sun = hypot(x - 0.72, y - 0.32);
          const sea = 0.62 + sin(x * 18 + t * 2) * 0.006;
          const bx = 0.4 + sin(t * 0.5) * 0.12;
          if (y < sea + 0.02 && y > sea - 0.36 && x > bx && x - bx < (y - sea + 0.36) * 0.55) return "#fff4e0";
          if (y > sea - 0.03 && y < sea + 0.06 && abs(x - bx + 0.01) < 0.16 - (y - sea) * 0.9) return "#c8402c";
          if (y > sea) return blend(blend("#0f5a9c", "#062a55", (y - sea) * 2.4), "#ffd27a", clamp(0.7 - abs(x - 0.72) * 6) * (sin(y * 90 + t * 5) > 0.2 ? 0.8 : 0.1));
          return sun < 0.11 ? "#fff0a0" : blend(blend("#ff9c5a", "#3a6cc8", clamp(1 - y / 0.62)), "#ffe08a", clamp(0.45 - sun) * 1.3);
        };
        const ray = mod(t * 0.5, 1) * rows;
        for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
          g.c.fillStyle = scene((i + 0.5) / cols, (j + 0.5) / rows);
          g.c.globalAlpha = 0.72 + 0.28 * exp(-mod(ray - j, rows) / (rows * 0.3));
          g.c.fillRect(X + i * size, Y + j * size, size - (rows < 30 ? 1.5 : 0), size - (rows < 60 ? 1 : 0));
        }
        g.c.globalAlpha = 1;
        g.line([[X, Y + ray * size], [X + w, Y + ray * size]], "#ffffff80", 3);
        // One point under a magnifier.
        const [px, py] = [floor(cols * 0.72), floor(rows * 0.32)];
        const color = scene((px + 0.5) / cols, (py + 0.5) / rows);
        const [cx, cy] = [850, 210];
        g.line([[X + (px + 0.5) * size, Y + (py + 0.5) * size], [cx - 80, cy]], "#ffffff70", 2, [6, 6]);
        g.disc(cx, cy, 104, "#05080a");
        const part = [1, 3, 5].map((i) => parseInt(blend(color, color, 0).slice(i, i + 2), 16) / 255);
        [red, green, blue].forEach((c, i) => { g.box(cx - 46 + i * 46, cy, 34, 124, blend("#0a0f12", ["#ff2020", "#20ff40", "#3060ff"][i], part[i] || 0), 0, "", 6); void c; });
        g.ring(cx, cy, 104, steel, 10);
        g.text("одна точка", cx, cy + 134, white, 20);
        return [["Точек на экране", show(cols * rows)], ["Строк", String(rows)], ["В экране Full HD", "2 073 600 точек"]];
      }
      const [x0, y0] = [90, 330];
      const px = x0 + 90 + (R / 400) * 440;
      const py = 110;
      g.ground(420, 0, 700);
      g.box(x0, 390, 60, 60, "#4a5660");
      const a = Math.atan2(py - y0, px - x0);
      const { c } = g;
      c.save();
      c.translate(x0, y0);
      c.rotate(a);
      c.beginPath();
      c.arc(46, 0, 58, Math.PI - 0.95, Math.PI + 0.95);
      c.strokeStyle = "#c9d6df";
      c.lineWidth = 9;
      c.stroke();
      c.restore();
      g.line([[x0, y0], [x0 + cos(a) * 44, y0 + sin(a) * 44]], steel, 5);
      const loop = 3.2;
      const p = mod(t, loop) / 2.6;
      const long = hypot(px - x0, py - y0);
      const d = (p < 0.5 ? p * 2 : 2 - p * 2) * long;
      if (p < 1) list(4, (i) => {
        const r = d - i * 11 * (p < 0.5 ? 1 : -1);
        if (r > 20 && r < long) g.line(list(15, (j): Point => { const q = a + (j / 7 - 1) * (p < 0.5 ? 0.13 : 0.1); return [x0 + cos(q) * r, y0 + sin(q) * r]; }), fade(p < 0.5 ? green : orange, 0.95 - i * 0.2), p < 0.5 ? 6 : 4);
      });
      g.area([[px - 62, py + 5], [px + 44, py + 9], [px + 62, py + 1], [px + 40, py - 8], [px - 52, py - 7], [px - 68, py - 30], [px - 74, py - 28]], "#dfe8ee", white, 2);
      g.area([[px + 8, py + 3], [px - 26, py + 30], [px - 38, py + 30], [px - 20, py + 3]], "#9fb0bc");
      g.line([[x0, y0], [px, py]], "#ffffff20", 2, [6, 8]);
      g.text(`${show(R)} км`, (x0 + px) / 2 + 10, (y0 + py) / 2 - 34, white, 22);
      // The screen of the station.
      const [cx, cy, r] = [845, 200, 140];
      g.disc(cx, cy, r + 10, "#1b262c");
      g.disc(cx, cy, r, "#04140b");
      for (const k of [0.25, 0.5, 0.75, 1]) g.ring(cx, cy, r * k, fade(green, 0.35), 2);
      g.line([[cx - r, cy], [cx + r, cy]], fade(green, 0.3), 2);
      g.line([[cx, cy - r], [cx, cy + r]], fade(green, 0.3), 2);
      const turn = t * 1.8;
      list(26, (i) => { const [q, e] = [turn - i * 0.028, turn - (i + 1.2) * 0.028]; g.area([[cx, cy], [cx + cos(q) * r, cy + sin(q) * r], [cx + cos(e) * r, cy + sin(e) * r]], fade(green, 0.4 * (1 - i / 26))); });
      const me = -0.7;
      const old = mod(turn - me, tau) / tau;
      g.shine(cx + cos(me) * r * (R / 400), cy + sin(me) * r * (R / 400), 34, green, 1.2 - old);
      g.disc(cx + cos(me) * r * (R / 400), cy + sin(me) * r * (R / 400), 6, fade(white, 1.1 - old));
      const power = (20 / R) ** 4;
      const pulse = (x: number, c: number, h: number) => h * exp(-(((x - c) / 0.03) ** 2));
      g.graph({ at: [120, 480, 800, 70], x: [0, 2.8, "t, мс"], y: [0, 1.1, "сигнал"], lines: [[(x) => pulse(x, 0.04, 1) + pulse(x, time * 1000, 0.18 + 0.5 * power ** 0.2) + chance(floor(x * 90 + floor(t * 12) * 7)) * 0.05, green]], dots: [[time * 1000, 0.18 + 0.5 * power ** 0.2, orange]] });
      return [["Эхо вернётся через", show(time * 1000, "мс")], ["Расстояние", show(R, "км")], ["Эхо слабее, чем с 20 км", `×${show(1 / power)}`]];
    },
  },
} as Scenes;
