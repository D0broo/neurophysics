import { abs, blend, blue, chance, clamp, copper, cos, fade, floor, glass, gold, green, list, max, min, mix, orange, rad, red, show, sin, steel, violet, warm, water, white, type Point, type Scenes, type Solid } from "../kit";
import { wiggle } from "../gas";

export default {
  1: {
    law: "F = \\sigma\\, l",
    what: "На проволочной рамке натянута плёнка. Она стягивается, как резиновая, и тянет вверх подвижную перекладину. Причина в молекулах: у поверхности соседи есть только снизу, поэтому их втягивает внутрь.",
    use: "Поэтому капли круглые, водомерка бегает по воде, а мыло помогает воде смачивать ткань.",
    tries: [
      ["Равновесие", [0, 5, 400], "У плёнки две стороны, поэтому сила 2σl = 0,04 · 2 · 0,05 = 4 мН. Ровно столько весит грузик 0,4 г."],
      ["Лишний груз", [0, 5, 700], "Вес больше силы плёнки: перекладина едет вниз, и плёнка лопается."],
      ["Длиннее", [0, 10, 700], "Перекладина вдвое длиннее, плёнка держит вдвое больше и сама поднимает груз."],
    ],
    knobs: [["Жидкость", ["Мыльная вода", "Вода", "Ртуть"], 0], ["Длина перекладины", "см", 3, 12, 0.5, 5], ["Грузик", "мг", 50, 1500, 10, 300]],
    again: true,
    make: () => ({ y: 210, v: 0, burst: 0 }),
    draw(g, [kind, l, mg], t, s) {
      const sigma = [40, 73, 470][kind];
      const F = (2 * sigma * l) / 100; // millinewtons
      const W = mg * 0.00981;
      const color = [violet, water, "#c3ced9"][kind];
      const net = s.burst ? W : W - F;
      if (abs(net) < W * 0.03 && !s.burst) s.v = 0;
      else s.v = clamp(s.v + net * g.dt * 160, -130, s.burst ? 900 : 130);
      s.y += s.v * g.dt;
      if (s.y < 130) [s.y, s.v] = [130, 0];
      if (s.y > 350 && !s.burst) s.burst = t || 1;
      s.y = min(s.y, 470);
      const half = l * 17;
      const cx = 290;
      if (!s.burst) {
        const { c } = g;
        const film = c.createLinearGradient(cx - half, 90, cx + half, s.y);
        [color, "#ff9ad8", "#9af0ff", "#fff3a0", color].forEach((x, i) => film.addColorStop((i / 4 + t * 0.03) % 1, fade(x, 0.35)));
        g.area([[cx - half, 90], [cx + half, 90], [cx + half, s.y], [cx - half, s.y]], "#0000");
        c.fillStyle = film;
        c.fill();
        list(5, (i) => g.arrow(cx - half + ((i + 0.5) / 5) * 2 * half, s.y - 6, 0, -46, gold, "", 4));
      } else if (t - s.burst < 0.5) list(26, (i) => g.disc(cx - half + chance(i) * 2 * half, 90 + chance(i + 8) * 260 + (t - s.burst) * 200, 4, color));
      g.line([[cx - half, 480], [cx - half, 90], [cx + half, 90], [cx + half, 480]], steel, 8);
      g.line([[cx - half - 8, s.y], [cx + half + 8, s.y]], white, 7);
      g.line([[cx, s.y], [cx, s.y + 34]], white, 2);
      const r = 14 + mg ** (1 / 3) * 2.4;
      g.ball(cx, s.y + 34 + r, r, orange);
      g.text(`${mg} мг`, cx + r + 50, s.y + 34 + r, orange, 19);
      g.span(cx - half, 60, cx + half, 60, `${show(l)} см`, white);
      g.text(s.burst ? "лопнула" : abs(net) < W * 0.03 ? "держит" : net > 0 ? "растягивается" : "стягивается", cx, 560, s.burst ? red : green, 24);
      // Molecules inside and at the surface.
      const [x0, y0] = [590, 230];
      g.text("почему: молекулы у поверхности", 770, 60, white, 20);
      g.liquid(x0, y0 - 20, 360, 290, color, t, 2);
      list(54, (i) => {
        const [a, b] = [i % 9, floor(i / 9)];
        const [wx, wy] = wiggle(i, t * 0.6, 3);
        g.ball(x0 + 24 + a * 39 + wx, y0 + b * 45 + wy, 15, i === 3 || i === 41 ? red : color);
      });
      const pull = (i: number, all: number[][]) => all.forEach(([dx, dy]) => g.arrow(x0 + 24 + (i % 9) * 39, y0 + floor(i / 9) * 45, dx * 48, dy * 48, white, "", 3));
      const round8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7]];
      pull(41, round8);
      pull(3, round8.filter(([, dy]) => dy >= 0));
      g.ball(x0 + 24 + 3 * 39, y0, 15, red);
      g.arrow(x0 + 24 + 3 * 39, y0 + 16, 0, 80, gold, "", 8);
      return [["Сила плёнки 2σl", show(F, "мН")], ["Вес груза", show(W, "мН")], ["σ жидкости", show(sigma, "мН/м")]];
    },
  },
  2: {
    law: "h = \\frac{2\\sigma\\cos\\theta}{\\rho g r}",
    what: "Вода тянется к стеклу сильнее, чем к самой себе, и лезет по стенке вверх, увлекая за собой столбик. Чем тоньше трубка, тем выше она поднимется. Ртуть стекла «боится», поэтому опускается.",
    use: "Так вода поднимается по стеблям растений, впитывается в полотенце и поднимается по фитилю свечи.",
    tries: [
      ["Вода", [0.5, 0], "В трубке радиусом 0,5 мм вода поднялась почти на 3 см."],
      ["Волосок", [0.2, 0], "Радиус в 2,5 раза меньше, и высота во столько же раз больше."],
      ["Ртуть", [0.5, 2], "Ртуть не смачивает стекло: поверхность выгнута горбом, а столбик ниже уровня в чашке."],
    ],
    knobs: [["Радиус средней трубки", "мм", 0.2, 1.5, 0.05, 0.5], ["Жидкость", ["Вода", "Спирт", "Ртуть"], 0]],
    make: () => ({ h: [0, 0, 0] }),
    draw(g, [r, kind], t, s) {
      const [sigma, rho, theta] = [[0.073, 1000, 0], [0.022, 790, 0], [0.485, 13600, 140]][kind];
      const color = [water, green, "#bcc7d3"][kind];
      const base = 440;
      const k = 3.1; // points in a millimetre of height
      g.liquid(90, base, 640, 100, color, t, 1);
      const facts: number[] = [];
      [2 * r, r, r / 2].forEach((R, i) => {
        const h = ((2 * sigma * cos(theta * rad)) / (rho * 9.81 * (R / 1000))) * 1000;
        facts.push(h);
        s.h[i] += (h - s.h[i]) * min(1, g.dt * 2.5);
        const x = 220 + i * 190;
        const w = clamp(R * 34, 7, 60);
        const y = clamp(base - s.h[i] * k, 60, base + 80);
        const sag = kind === 2 ? -w * 0.5 : w * 0.8;
        g.area([[x - w, 40], [x + w, 40], [x + w, base + 90], [x - w, base + 90]], "#0a141a");
        // The curved top of the column.
        const top = list(13, (j): Point => [x - w + (j / 12) * 2 * w, y + sag * (1 - ((j / 6 - 1) ** 2))]);
        g.area([...top, [x + w, base + 90], [x - w, base + 90]], fade(color, 0.85));
        g.line(top, white, 3);
        for (const side of [-1, 1]) g.line([[x + side * (w + 4), 40], [x + side * (w + 4), base + 90]], glass, 7);
        g.text(`r = ${show(R)} мм`, x, 572, white, 19);
        g.text(`${show(h)} мм`, x + w + 58, clamp(y, 80, 520), gold, 21);
      });
      g.line([[90, base], [730, base]], fade(white, 0.5), 2, [7, 7]);
      g.vessel(90, 360, 640, 180);
      g.graph({ at: [800, 90, 160, 360], x: [0, 3, "r, мм"], y: kind === 2 ? [-40, 5, "h, мм"] : [0, 160, "h, мм"], lines: [[(x) => ((2 * sigma * cos(theta * rad)) / (rho * 9.81 * (max(x, 0.05) / 1000))) * 1000, color]], dots: [[r, facts[1], gold]] });
      return [["Высота в средней", show(facts[1], "мм")], ["Краевой угол", `${theta}°`], ["Смачивает стекло", kind === 2 ? "нет" : "да"]];
    },
  },
  3: {
    law: "\\text{кристалл} \\to t_{пл}, \\quad \\text{стекло} \\to \\text{размягчение}",
    what: "Поверни решётку мышкой. В кристалле атомы стоят правильными рядами, и порядок повторяется далеко. В стекле порядка нет. Алмаз и графит состоят из одного углерода: разница только в том, как он уложен.",
    use: "Порядок атомов решает всё: алмаз режет стекло, а слоистый графит оставляет след на бумаге.",
    tries: [
      ["Соль", [0, 300], "Ионы натрия и хлора чередуются в кубиках. Поэтому крупинки соли тоже кубические."],
      ["Графит", [2, 300], "Прочные слои держатся друг за друга слабо и скользят. Карандаш пишет этими слоями."],
      ["Стекло", [3, 300], "Кольца разной формы, порядка нет. Поэтому у стекла нет точной температуры плавления, оно постепенно размягчается."],
    ],
    knobs: [["Вещество", ["Соль", "Алмаз", "Графит", "Стекло"], 0], ["Температура", "К", 50, 1500, 50, 300]],
    view: [0.5, 0.32],
    make: () => ({}),
    draw(g, [kind, T], t) {
      g.mid = [500, 310];
      if (g.dt) g.yaw += g.dt * 0.12;
      const shake = (i: number, k: number): Solid => [sin(t * 17 + i * 5.1) * k, cos(t * 19 + i * 2.3) * k, sin(t * 15 + i * 7.7) * k];
      const k = (T / 1500) * 11 + 1;
      const place = (p: Solid, i: number): Solid => { const w = shake(i, k * (0.5 + 0.5 * chance(i))); return [p[0] + w[0], p[1] + w[1], p[2] + w[2]]; };
      let atoms: { p: Solid; r: number; color: string }[] = [];
      let near = 0;
      if (kind === 0) {
        const a = 80;
        for (let x = -2; x <= 2; x++) for (let y = -2; y <= 2; y++) for (let z = -2; z <= 2; z++) atoms.push({ p: [x * a, y * a, z * a], r: (x + y + z) & 1 ? 17 : 29, color: (x + y + z) & 1 ? violet : green });
        near = a * 1.05;
      } else if (kind === 1) {
        const a = 190;
        const cell: Solid[] = [[0, 0, 0], [0, 0.5, 0.5], [0.5, 0, 0.5], [0.5, 0.5, 0]];
        for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) for (const c of cell) for (const d of [0, 0.25]) {
          const p: Solid = [(x + c[0] + d - 0.35) * a, (y + c[1] + d - 0.35) * a, (z + c[2] + d - 0.35) * a];
          if (max(abs(p[0]), abs(p[1]), abs(p[2])) < 205) atoms.push({ p, r: 17, color: blue });
        }
        near = a * 0.45;
      } else if (kind === 2) {
        const a = 62;
        for (let layer = -1; layer <= 1; layer++) for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) for (const d of [0, 1]) {
          const p: Solid = [(i + j / 2) * a * 1.732 + (layer & 1 ? a * 0.87 : 0), layer * 150, j * 1.5 * a + d * a + (layer & 1 ? a * 0.5 : 0)];
          if (p[0] ** 2 + p[2] ** 2 < 235 ** 2) atoms.push({ p, r: 14, color: "#7c8a99" });
        }
        near = a * 1.1;
      } else {
        // A jumbled net: a lattice that has lost its order.
        const a = 105;
        for (let x = -2; x <= 2; x++) for (let y = -2; y <= 2; y++) for (let z = -2; z <= 2; z++) {
          const n = (x + 2) * 25 + (y + 2) * 5 + z + 2;
          atoms.push({ p: [(x + (chance(n) - 0.5) * 0.85) * a, (y + (chance(n + 200) - 0.5) * 0.85) * a, (z + (chance(n + 400) - 0.5) * 0.85) * a], r: n % 3 ? 20 : 13, color: n % 3 ? red : gold });
        }
        near = a * 1.2;
      }
      const now = atoms.map((a, i) => place(a.p, i));
      atoms.forEach((a, i) => {
        for (let j = i + 1; j < atoms.length; j++) {
          const b = atoms[j].p;
          const d = (a.p[0] - b[0]) ** 2 + (a.p[1] - b[1]) ** 2 + (a.p[2] - b[2]) ** 2;
          if (d < near * near) g.rod(now[i], now[j], "#8fa3b5", kind === 1 ? 7 : 5);
        }
        g.orb(now[i], a.r, a.color);
      });
      const melt = [1074, 3800, 3900, 0][kind];
      return [["Порядок", kind === 3 ? "только ближний" : "во всём кристалле"], ["Плавится", kind === 3 ? "размягчается с 800 К" : `при ${show(melt)} К`], ["Дрожание атомов", `×${show(Math.sqrt(T / 300))}`], ["Твёрдость", ["2 из 10", "10 из 10", "1 из 10", "6 из 10"][kind]]];
    },
  },
  4: {
    law: "\\sigma = E\\varepsilon",
    what: "Проволоку растягивают. Сначала она удлиняется послушно и вернётся назад, если отпустить: здесь работает закон Гука. Дальше металл начинает течь, вытягивается шейка, и проволока рвётся.",
    use: "По этой кривой выбирают сталь для мостов и тросов, а запас прочности берут в несколько раз.",
    tries: [
      ["Упруго", [200, 0], "200 МПа: сталь удлинилась на 0,1 %. Отпустишь, и всё вернётся."],
      ["Течёт", [330, 0], "Предел упругости пройден. Сталь вытянулась, и эта деформация останется навсегда."],
      ["Порвать", [480, 0], "Напряжение выше предела прочности. В самом тонком месте оно растёт ещё быстрее, и проволока лопается."],
    ],
    knobs: [["Напряжение", "МПа", 0, 500, 5, 150], ["Материал", ["Сталь", "Медь", "Стекло"], 0]],
    make: () => ({ e: 0, broken: 0 }),
    draw(g, [stress, kind], t, s) {
      // Young's modulus in GPa, the limits of elasticity and strength in MPa, the greatest stretch in percent.
      const [E, elastic, strong, most, color] = ([[200, 250, 450, 25, steel], [120, 100, 220, 40, copper], [70, 90, 90, 0.13, "#a8e0e8"]] as const)[kind];
      const strain = (x: number) => (x <= elastic ? x / E / 10 : x / E / 10 + most * (1 - Math.sqrt(max(0, 1 - ((x - elastic) / max(1, strong - elastic)) ** 1)))) ;
      const breaks = stress > strong;
      const goal = strain(min(stress, strong));
      s.e += (goal - s.e) * min(1, g.dt * 4);
      if (!breaks) s.broken = 0;
      else if (!s.broken && s.e > goal * 0.93) s.broken = t || 0.01;
      const plastic = clamp(s.e / max(0.5, most)) * (kind === 2 ? 0 : 1);
      const long = 300 + min(170, s.e * 5 + min(stress, elastic) * 0.12);
      const [cx, y] = [430, 190];
      const gap = s.broken ? min(70, (t - s.broken) * 400) : 0;
      const [a, b] = [cx - long / 2, cx + long / 2];
      const half = (x: number) => 34 * (1 - plastic * 0.2 - 0.55 * plastic ** 2 * Math.exp(-(((x - cx) / 46) ** 2)));
      const piece = (from: number, to: number, shift: number, jag: number) => {
        const n = 30;
        const up = list(n + 1, (i): Point => { const x = mix(from, to, i / n); return [x + shift, y - half(x)]; });
        const down = list(n + 1, (i): Point => { const x = mix(to, from, i / n); return [x + shift, y + half(x)]; });
        const crack = jag ? list(7, (i): Point => [cx + shift + (i % 2 ? 7 : -7), y - half(cx) + (2 * half(cx) * (jag > 0 ? i : 6 - i)) / 6]) : [];
        g.area(jag > 0 ? [...up, ...crack, ...down] : [...up, ...down, ...crack], blend(color, "#02060a", 0.25), blend(color, "#ffffff", 0.4), 3);
        g.line(up.map(([x, y]) => [x, y + 10]), fade(white, 0.45), 5);
      };
      if (s.broken) {
        piece(a, cx, -gap / 2, 1);
        piece(cx, b, gap / 2, -1);
        if (t - s.broken < 0.3) g.shine(cx, y, 150, gold);
      } else piece(a, b, 0, 0);
      // Atoms inside: planes move apart, then slide.
      list(84, (i) => {
        const [c, r] = [i % 14, floor(i / 14)];
        const x = mix(a + 14, b - 14, c / 13);
        const side = s.broken ? (x < cx ? -gap / 2 : gap / 2) : 0;
        const [wx, wy] = wiggle(i, t, 1.6);
        g.ball(x + side + wx + (r % 2) * plastic * 12, y + (r - 2.5) * half(x) * 0.33 + wy, 5, warm(clamp(stress / strong)));
      });
      for (const [x, d] of [[a - gap / 2, -1], [b + gap / 2, 1]] as const) {
        g.box(x + d * 24, y, 60, 104, "#4a5763");
        if (stress) g.arrow(x + d * 56, y, d * (20 + stress * 0.18), 0, red, "", 9);
      }
      g.text(["сталь", "медь", "стекло"][kind], cx, 70, color, 24);
      const state = s.broken ? "порвалась" : stress > elastic ? "течёт: деформация останется" : "упругая: вернётся назад";
      g.text(state, cx, 312, s.broken ? red : stress > elastic ? orange : green, 22);
      const wide = kind === 2 ? 0.16 : most * 1.1;
      const line = list(121, (i): Point => { const x = (strong * i) / 120; return [strain(x), x]; });
      g.graph({ at: [130, 390, 700, 150], x: [0, wide, "удлинение, %"], y: [0, 500, "σ, МПа"], lines: [[line, "#ffffff60", [6, 8]], [line.filter((p) => p[1] <= min(stress, strong)), color]], dots: [[s.e, min(stress, strong), s.broken ? red : gold]] });
      return [["Удлинение", `${show(s.e)} %`], ["Модуль Юнга", show(E, "ГПа")], ["Предел прочности", show(strong, "МПа")], ["Проволока 1 мм² выдержит", show(strong / 9.8, "кг")]];
    },
  },
} as Scenes;
