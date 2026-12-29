import { abs, blend, blue, chance, clamp, cos, fade, floor, gold, green, hypot, light, list, max, min, mix, mod, orange, red, show, sin, sqrt, steel, tau, violet, white, type Pen, type Point, type Scenes } from "../kit";
import { electron, kind, nucleus, photon, shade } from "../atomic";
import { strip } from "../optics";

const E = (n: number, Z = 1) => (-13.6 * Z * Z) / (n * n);
// An orbit of the atom, seen a little from above.
const orbit = (g: Pen, x: number, y: number, r: number, color = "#ffffff40", width = 2) => { g.c.beginPath(); g.c.ellipse(x, y, r, r, 0, 0, tau); g.c.strokeStyle = color; g.c.lineWidth = width; g.c.stroke(); };

export default {
  1: {
    law: "\\tan\\frac{\\theta}{2} = \\frac{k\\,2Ze^2}{m v^2 b}",
    what: "Альфа-частицы летят в тонкую золотую фольгу. Почти все проходят насквозь, но изредка одна отскакивает назад! Резерфорд сказал: это как если бы снаряд отскочил от папиросной бумаги. Значит, весь заряд атома собран в крошечном ядре. Здесь видно только место у самого ядра, весь атом в тысячи раз больше.",
    use: "Так в 1911 году открыли атомное ядро. А отскок частиц и сейчас показывает состав марсианских камней.",
    tries: [
      ["Золото", [2, 5, 0], "Сильный заряд ядра, поэтому отклонения большие, некоторые частицы летят назад."],
      ["Быстрые", [2, 10, 0], "Быстрые частицы успевают проскочить, и отклоняются слабее."],
      ["Пудинг Томсона", [2, 5, 1], "Если бы заряд был размазан по всему атому, все частицы шли бы почти прямо. Опыт показал другое."],
    ],
    knobs: [["Фольга", ["Алюминий", "Серебро", "Золото"], 2], ["Энергия частиц", "МэВ", 2, 10, 0.5, 5], ["Модель атома", ["С ядром", "Пудинг"], 0]],
    make: () => ({ p: [] as { x: number; y: number; vx: number; vy: number; old: Point[]; back?: boolean }[], all: 0, back: 0, wide: 0, late: 0 }),
    draw(g, [m, energy, pudding], t, s) {
      const [Z, N, name] = [[13, 14, "алюминий"], [47, 61, "серебро"], [79, 118, "золото"]][m] as [number, number, string];
      const [X, Y] = [470, 300];
      const near = (2.88 * Z) / energy; // the closest place in fm
      const k = 1.7; // points in one fm
      const v = 260;
      const force = (near * k * v * v) / 2;
      const R = 210;
      if (pudding) { const c = g.c.createRadialGradient(X, Y, 10, X, Y, R); c.addColorStop(0, "#ff7a6b70"); c.addColorStop(1, "#ff7a6b28"); g.disc(X, Y, R, "#0000"); g.c.fillStyle = c; g.c.fill(); list(26, (i) => { const a = i * 2.4; const r = R * 0.92 * sqrt((i + 0.5) / 26); electron(g, X + cos(a) * r, Y + sin(a) * r, 7); }); }
      else { g.shine(X, Y, 90, red, 0.6); nucleus(g, X, Y, min(Z, 26), min(N, 36), 5.5, t); }
      s.late += g.dt * 16;
      while (s.late > 1) { s.late--; s.all++; s.p.push({ x: 60, y: Y + (Math.random() - 0.5) * 420, vx: v, vy: 0, old: [] }); }
      for (const p of s.p) {
        const n = 6;
        for (let i = 0; i < n; i++) {
          const [dx, dy] = [p.x - X, p.y - Y];
          const r = max(4, hypot(dx, dy));
          // Inside the pudding the charge is thin and pushes weakly. The atom is drawn much smaller than it is.
          const f = pudding ? (force * 0.02 * min(1, (r / R) ** 3)) / (r * r) : force / (r * r);
          p.vx += ((f * dx) / r) * (g.dt / n);
          p.vy += ((f * dy) / r) * (g.dt / n);
          p.x += p.vx * (g.dt / n);
          p.y += p.vy * (g.dt / n);
        }
        p.old.push([p.x, p.y]);
        if (p.old.length > 160) p.old.shift();
      }
      s.p = s.p.filter((p: { x: number; y: number; vx: number; vy: number }) => { const inside = p.x > 20 && p.x < 760 && p.y > -20 && p.y < 620; if (!inside) { if (p.vx < 0) s.back++; else if (abs(p.vy) > abs(p.vx) * 0.27) s.wide++; } return inside; }).slice(-90);
      for (const p of s.p) { const back = p.vx < 0; if (p.old.length > 1) g.line(p.old, fade(back ? red : gold, 0.6), 2.5); g.ball(p.x, p.y, 7, back ? red : gold); }
      g.box(36, Y, 60, 80, "#39444e", 0, "", 8);
      g.box(66, Y, 14, 30, gold, 0, "", 4);
      // A round screen around the foil, and the counts.
      const total = max(1, s.back + s.wide + (s.all - s.p.length - s.back - s.wide));
      const rows: [string, number, string][] = [["прямо", total - s.back - s.wide, gold], ["вбок", s.wide, orange], ["назад", s.back, red]];
      rows.forEach(([name, n, color], i) => { const h = clamp(n / total) * 330; g.box(815 + i * 62, 280, 42, 330, "#0a1014", 0, "", 8); if (h > 1) g.box(815 + i * 62, 445 - h / 2, 42, h, color, 0, "", 6); g.text(name, 815 + i * 62, 466, white, 15); g.text(String(n), 815 + i * 62, 490, color, 18); });
      g.text(pudding ? "атом Томсона" : `ядро: ${name}`, X, 578, white, 18);
      return [["Заряд ядра", `+${Z}`], ["Ближе не подойти", pudding ? "отталкивания почти нет" : show(near, "фм")], ["Отскочило назад", `${s.back} из ${s.all}`]];
    },
  },
  2: {
    law: "h\\nu = E_n - E_m",
    what: "Электрон живёт только на разрешённых орбитах и на них не светит. Чтобы подняться, ему нужен фотон точно подходящей энергии. Чуть больше или чуть меньше – и фотон пролетит мимо. Падая назад, электрон сам отдаёт фотон.",
    use: "Так устроены неон, полярное сияние и люминесцентная лампа: электроны поднимаются и падают со светом.",
    tries: [
      ["Точно на вторую", [0], "10,2 эВ – ровно разница первой и второй орбиты. Электрон прыгнул."],
      ["Не подходит", [1], "11 эВ больше, чем 10,2, но до третьей не хватает. Фотон пролетел насквозь."],
      ["Оторвать", [4], "14 эВ больше 13,6: электрон улетел совсем. Это ионизация."],
    ],
    knobs: [["Энергия фотона", ["10,2 эВ", "11 эВ", "12,09 эВ", "12,75 эВ", "14 эВ"], 0]],
    again: true,
    make: () => ({ q: 0, n: 1, r: 1, a: 0, out: [] as { x: number; y: number; dx: number; dy: number; color: string }[], free: 0, wait: 0 }),
    draw(g, [i], t, s) {
      const energy = [10.2, 11, 12.09, 12.75, 14][i];
      const goal = [2, 0, 3, 4, 9][i];
      const [X, Y] = [340, 300];
      const size = (n: number) => 34 + n * n * 14.5;
      list(4, (j) => { orbit(g, X, Y, size(j + 1), j + 1 === s.n && !s.free ? "#ffffffb0" : "#ffffff30", j + 1 === s.n ? 3 : 2); g.text(String(j + 1), X + size(j + 1) * 0.707 + 10, Y - size(j + 1) * 0.707 - 8, "#a9bfb4", 17); });
      g.shine(X, Y, 50, red, 0.6);
      g.ball(X, Y, 15, red, "+");
      s.q += g.dt;
      s.a += (g.dt * 3.2) / s.r ** 1.5;
      s.r += (s.n - s.r) * min(1, g.dt * 7);
      const R = size(s.r);
      const ex = X + cos(s.a) * R;
      const ey = Y + sin(s.a) * R;
      // The photon flies in. If it fits, the electron takes it.
      const px = s.q * 300 - 40;
      const uv = shade(1240 / energy);
      if (s.n === 1 && !s.free) {
        const hit = goal && px > X - 30;
        if (!hit) { if (px < 660) photon(g, px, Y - 52, 1, 0, uv, 10, 70, 5); else if (px > 760) s.q = 0; }
        else { s.wait = 0; if (goal === 9) s.free = 0.01; else s.n = goal; }
      } else if (s.free) {
        s.free += g.dt;
        electron(g, X + 48 + s.free * 260, Y - 40 - s.free * 90, 11);
        if (s.free > 2.6) { s.free = 0; s.q = 0; s.n = 1; }
      } else {
        s.wait += g.dt;
        if (s.wait > 1.7) {
          const to = s.n - 1 && Math.random() < 0.5 ? 1 : max(1, s.n - 1);
          const e = E(s.n) - E(to);
          const a = Math.random() * tau;
          s.out.push({ x: ex, y: ey, dx: cos(a), dy: sin(a), color: shade(1240 / e) });
          s.n = to;
          s.wait = 0;
          s.q = to === 1 ? -0.6 : 0;
        }
      }
      if (!s.free) { g.shine(ex, ey, 34, blue, 0.7); electron(g, ex, ey, 11); }
      for (const p of s.out) { p.x += p.dx * 280 * g.dt; p.y += p.dy * 280 * g.dt; photon(g, p.x, p.y, p.dx, p.dy, p.color, 12, 70, 5); }
      s.out = s.out.filter((p: Point & { x: number; y: number }) => hypot(p.x - X, p.y - Y) < 330);
      // The ladder of energies.
      const y = (e: number) => 60 + (-e / 13.6) * 440;
      list(5, (j) => { const e = E(j + 1); g.line([[720, y(e)], [900, y(e)]], j + 1 === s.n && !s.free ? white : "#ffffff60", j + 1 === s.n ? 5 : 3); if (j < 3) g.text(`${show(e)}`, 940, y(e), white, 17); });
      g.line([[720, 60], [900, 60]], red, 2, [8, 6]);
      g.text("свободен", 810, 40, red, 17);
      g.arrow(760, y(-13.6), 0, -(energy / 13.6) * 440, goal ? green : red, "", 6);
      g.text("эВ", 940, 40, white, 17);
      if (!s.free) electron(g, 830, y(E(s.r)) - 10, 9);
      return [["Подходит", goal === 9 ? "отрывает электрон" : goal ? `да, на орбиту ${goal}` : "нет, пролетает мимо"], ["Электрон", s.free ? "улетел" : `на орбите ${s.n}`], ["Радиус орбиты", s.free ? "свободен" : show(0.053 * s.n * s.n, "нм")]];
    },
  },
  3: {
    law: "E_n = -\\frac{13{,}6 Z^2}{n^2}\\ \\text{эВ}",
    what: "Каждая орбита – это этаж со своей энергией. Чем выше, тем этажи ближе друг к другу. Прыжок вниз рождает фотон, и его цвет зависит только от высоты прыжка. Выбери, откуда и куда падает электрон.",
    use: "У каждого атома свои этажи, поэтому у каждого вещества свой цвет пламени и свои линии в спектре.",
    tries: [
      ["Красный", [3, 2, 0], "Прыжок 3 → 2 даёт 656 нм: главный красный цвет космических туманностей."],
      ["Голубой", [4, 2, 0], "Прыжок 4 → 2 чуть выше, и свет уже голубой."],
      ["Ион гелия", [3, 2, 1], "Заряд ядра вдвое больше, этажи вчетверо глубже. Тот же прыжок даёт ультрафиолет."],
    ],
    knobs: [["С этажа", "", 2, 7, 1, 3], ["На этаж", "", 1, 6, 1, 2], ["Атом", ["Водород", "Ион гелия", "Ион лития"], 0]],
    draw(g, [from, to, z], t) {
      const Z = z + 1;
      const a = max(from, to);
      const b = min(from, to);
      const up = from < to;
      const e = E(a, Z) - E(b, Z);
      const nm = e ? 1240 / e : 0;
      const color = e ? shade(nm) : white;
      // The height grows as a root so that the high floors can be told apart.
      const y = (n: number) => 540 - (1 - 1 / n ** 1.15) * 500;
      list(8, (i) => { const n = i + 1; const on = n === from || n === to; g.line([[90, y(n)], [520, y(n)]], on ? white : "#ffffff50", on ? 5 : 3); if (n < 6) g.text(`n = ${n}`, 48, y(n), white, 17); if (n < 5) g.text(`${show(E(n, Z))} эВ`, 580, y(n), "#a9bfb4", 17); });
      g.line([[90, 36], [520, 36]], red, 2, [8, 6]);
      g.text("0", 48, 34, red, 17);
      if (!e) { electron(g, 300, y(from) - 14, 13); return [["Прыжок", "на тот же этаж"], ["Фотон", "не рождается"], ["Энергия этажа", show(E(from, Z), "эВ")]]; }
      const q = mod(t, 3);
      const fall = clamp((q - 0.8) / 0.35);
      const ey = mix(y(from), y(to), fall * fall) - 14;
      g.arrow(300, y(from), 0, y(to) - y(from), fade(color, 0.8), "", 5);
      const wave = clamp(nm / 40, 6, 46);
      if (up) { if (q < 0.8) photon(g, mix(620, 312, q / 0.8), y(from) - 14, -1, 0, color, wave, 110, 6); }
      else if (q > 1.1) photon(g, 330 + (q - 1.1) * 330, y(to) - 40, 1, 0, color, wave, 110, 6);
      if (q > 0.8 && q < 1.4) g.shine(300, ey, 80, color, 1 - (q - 0.8) / 0.6);
      electron(g, 300, ey, 13);
      // What this light is.
      g.shine(810, 190, 150, color, 0.9);
      g.disc(810, 190, 62, color);
      g.text(kind(nm), 810, 296, white, 21);
      g.text(show(nm, "нм"), 810, 330, color, 28);
      strip(g, 660, 380, 300, 40, () => 0.75);
      const at = 660 + ((nm - 380) / 380) * 300;
      if (nm > 380 && nm < 760) g.line([[at, 368], [at, 432]], white, 5);
      else g.arrow(nm < 380 ? 700 : 920, 450, nm < 380 ? -60 : 60, 0, color, "", 5);
      return [["Энергия фотона", show(e, "эВ")], ["Длина волны", show(nm, "нм")], ["Атом энергию", up ? "поглотил" : "излучил"]];
    },
  },
  4: {
    law: "\\frac{1}{\\lambda} = R\\left(\\frac{1}{m^2} - \\frac{1}{n^2}\\right)",
    what: "В трубке миллиарды атомов водорода. Электроны падают с разных этажей на разные, и каждое падение добавляет чёрточку в спектр. Все падения на второй этаж дают видимые линии, на первый – ультрафиолет, на третий – инфракрасные.",
    use: "По линиям водорода измеряют, как быстро улетают галактики. Так узнали, что Вселенная расширяется.",
    tries: [
      ["Бальмер", [1, 7], "Падения на второй этаж: красная, голубая и фиолетовые линии, их видно глазом."],
      ["Лайман", [0, 7], "Падения на первый этаж. Прыжки самые большие, весь свет ультрафиолетовый."],
      ["Слабый разряд", [1, 3], "Выше третьего этажа никто не забрался, и осталась одна красная линия."],
    ],
    knobs: [["Серия", ["Лаймана", "Бальмера", "Пашена", "Все"], 1], ["Самый высокий этаж", "", 2, 8, 1, 6]],
    again: true,
    make: () => ({ all: {} as Record<string, number>, jump: [] as { x: number; a: number; b: number; q: number }[], late: 0, count: 0 }),
    draw(g, [serie, high], t, s) {
      const y = (n: number) => 330 - (1 - 1 / n ** 1.1) * 310;
      list(8, (i) => { g.line([[190, y(i + 1)], [900, y(i + 1)]], i < high ? "#ffffff90" : "#ffffff25", 3); if (i < 5) g.text(`n = ${i + 1}`, 940, y(i + 1), i < high ? white : "#8a9a94", 16); });
      g.shine(80, 180, 130, "#ff6fb0", 0.8);
      g.box(80, 180, 40, 230, "#ff8cc0b0", 0, "", 20);
      for (const q of [-1, 1]) g.box(80, 180 + q * 122, 26, 20, steel, 0, "", 4);
      s.late += g.dt * 7;
      while (s.late > 1) {
        s.late--;
        const b = serie < 3 ? serie + 1 : 1 + floor(Math.random() * 3);
        if (high <= b) continue;
        const a = b + 1 + floor(Math.random() ** 1.5 * (high - b));
        s.jump.push({ x: 215 + Math.random() * 660, a, b, q: 0 });
        s.all[`${a}-${b}`] = (s.all[`${a}-${b}`] ?? 0) + 1;
        s.count++;
      }
      for (const j of s.jump) {
        j.q += g.dt * 1.4;
        const nm = 1240 / (E(j.a) - E(j.b));
        const k = min(1, j.q * 2.4);
        g.line([[j.x, y(j.a)], [j.x, mix(y(j.a), y(j.b), k)]], fade(shade(nm), 1 - j.q * 0.9), 4);
        electron(g, j.x, mix(y(j.a), y(j.b), k) - 7, 7);
        if (k === 1) photon(g, j.x + 14, y(j.b) + (j.q - 0.42) * 90, 0, 1, fade(shade(nm), 1.4 - j.q * 1.3), clamp(nm / 50, 6, 24), 46, 3.5);
      }
      s.jump = s.jump.filter((j: { q: number }) => j.q < 1);
      // The scale of waves goes by powers.
      const at = (nm: number) => 60 + (Math.log(nm / 85) / Math.log(2100 / 85)) * 880;
      g.area([[60, 420], [940, 420], [940, 510], [60, 510]], "#030506", steel, 4);
      strip(g, at(380), 512, at(760) - at(380), 14, () => 1);
      for (const [key, n] of Object.entries(s.all) as [string, number][]) { const [a, b] = key.split("-").map(Number); const nm = 1240 / (E(a) - E(b)); g.line([[at(nm), 422], [at(nm), 508]], fade(shade(nm), clamp(0.25 + n / 14)), 4); }
      [100, 200, 400, 700, 1000, 2000].forEach((nm) => g.text(String(nm), at(nm), 546, "#a9bfb4", 15));
      g.text("нм", 965, 546, white, 15);
      g.text("УФ", 200, 576, violet, 17);
      g.text("видно глазом", (at(380) + at(760)) / 2, 576, white, 17);
      g.text("инфракрасные", 810, 576, red, 17);
      const edge = serie < 3 ? 1240 / -E(serie + 1) : 0;
      return [["Линий в спектре", String(Object.keys(s.all).length)], ["Фотонов поймано", String(s.count)], ["Граница серии", serie < 3 ? show(edge, "нм") : "у каждой своя"]];
    },
  },
  5: {
    law: "\\lambda = \\frac{h}{mv}",
    what: "Не только свет, но и любая частица – волна. Пропусти электроны через графит, и на экране появятся кольца, как от волны. Чем быстрее электрон, тем короче волна и меньше кольца. А в атоме живут только те орбиты, где волна замкнулась сама на себя.",
    use: "Волна электрона в тысячи раз короче света, поэтому электронный микроскоп видит отдельные атомы.",
    tries: [
      ["Быстрые электроны", [8000, 0, 3], "Волна короче, кольца сжались."],
      ["Целая орбита", [2000, 1, 4], "На орбите ровно 4 волны. Гребень попал в гребень, такая орбита живёт."],
      ["Не сошлось", [2000, 1, 4.5], "Четыре с половиной волны: на втором круге волна гасит сама себя. Такой орбиты нет."],
    ],
    knobs: [["Напряжение разгона", "В", 1000, 10000, 100, 3000], ["Опыт", ["Кольца", "Орбита"], 0], ["Волн на орбите", "", 1, 8, 0.25, 3]],
    make: () => ({ dots: [] as Point[], key: 0 }),
    draw(g, [U, orb, n], t, s) {
      const nm = 1.226 / sqrt(U);
      if (orb) {
        const [X, Y] = [330, 300];
        const R = 190;
        const whole = abs(n - Math.round(n)) < 0.01;
        // Every next turn is added to the ones before it.
        const turns = 6;
        g.shine(X, Y, 60, red, 0.7);
        g.ball(X, Y, 17, red, "+");
        orbit(g, X, Y, R, "#ffffff50", 2);
        const pts = (from: number) => list(181, (i): Point => { const a = (i / 180) * tau; const r = R + 34 * cos(n * (a + from * tau) - t * 3); return [X + cos(a) * r, Y - sin(a) * r]; });
        list(turns, (j) => g.line(pts(j), fade(whole ? green : red, whole ? 0.5 : 0.28), 3));
        const amp = abs(list(24, (j) => cos(j * n * tau)).reduce((a, b) => a + b, 0)) / 24;
        g.graph({ at: [660, 90, 300, 170], x: [1, 8, "волн на орбите"], y: [0, 1.1, "что осталось"], lines: [[list(281, (i): Point => { const q = 1 + i / 40; const [re, im] = list(24, (j): Point => [cos(j * q * tau), sin(j * q * tau)]).reduce((a, b) => [a[0] + b[0], a[1] + b[1]]); return [q, hypot(re, im) / 24]; }), gold]], dots: [[n, amp, whole ? green : red]] });
        g.text(whole ? "волна замкнулась" : "волна гасит себя", 810, 350, whole ? green : red, 24);
        g.text(whole ? `орбита номер ${n}` : "такой орбиты нет", 810, 390, white, 20);
        return [["Волн на круге", show(n)], ["Орбита", whole ? "разрешена" : "запрещена"], ["Её радиус", whole ? show(0.053 * n * n, "нм") : "нет"]];
      }
      if (s.key !== U) { s.key = U; s.dots = []; }
      const [X, Y] = [730, 280];
      const k = 700;
      const rings = [0.213, 0.123].map((d) => (nm / d) * k);
      if (g.dt) list(16, () => { const pick = Math.random(); const a = Math.random() * tau; const spread = (Math.random() + Math.random() + Math.random() - 1.5) * 9; const r = pick < 0.3 ? abs(spread) * 2.4 : rings[pick < 0.68 ? 0 : 1] + spread; s.dots.push([X + cos(a) * r, Y + sin(a) * r]); });
      if (s.dots.length > 4200) s.dots.splice(0, s.dots.length - 4200);
      // The tube: a gun, a sheet of graphite and the screen.
      g.area([[60, 230], [330, 230], [505, 60], [505, 500], [330, 330], [60, 330]], "#9fdcff14", "#cfeeff70", 3);
      g.box(80, 280, 44, 60, "#39444e", 0, "", 6);
      g.shine(104, 280, 26, orange);
      g.box(170, 252, 12, 34, steel, 0, "", 2);
      g.box(170, 308, 12, 34, steel, 0, "", 2);
      g.box(300, 280, 10, 74, "#3a3f46", 0, "", 2);
      g.text("графит", 300, 352, white, 17);
      list(9, (i) => { const q = mod(t * 0.9 + i / 9, 1); const a = i % 3 ? ((i % 2 ? 1 : -1) * rings[i % 2] * 0.75) : 0; const x = mix(110, 505, q); electron(g, x, x < 300 ? 280 : 280 + (a * (x - 300)) / 205, 6); });
      g.disc(X, Y, 236, "#06120c");
      g.c.save();
      g.c.beginPath();
      g.c.arc(X, Y, 234, 0, tau);
      g.c.clip();
      g.c.fillStyle = "#5dffa0b0";
      for (const [x, y] of s.dots) g.c.fillRect(x, y, 3, 3);
      g.shine(X, Y, 60, green);
      g.c.restore();
      g.ring(X, Y, 236, steel, 8);
      const v = sqrt((2 * U) / 510999) * 299792;
      return [["Длина волны", show(nm * 1000, "пм")], ["Скорость электрона", show(v, "км/с")], ["Короче зелёного света", `в ${show(floor(550 / nm))} раз`]];
    },
  },
  6: {
    law: "N_2 > N_1, \\qquad h\\nu = E_2 - E_1",
    what: "Накачка поднимает атомы наверх. Пролетающий фотон заставляет такой атом сбросить свой фотон, точно такой же и в ту же сторону. Один превратился в два, два в четыре. Зеркала гоняют их туда и обратно, а сквозь одно, полупрозрачное, выходит луч.",
    use: "Лазеры читают диски, режут сталь, исправляют зрение и несут интернет по стекловолокну.",
    tries: [
      ["Мало накачки", [25, 1], "Наверху меньше половины атомов. Фотоны чаще поглощаются, чем рождаются, и луча нет."],
      ["Лазер работает", [80, 1], "Наверху большинство, началась лавина. Все фотоны одинаковые."],
      ["Без зеркал", [80, 0], "Фотоны уходят после первого пролёта, лавина не успевает вырасти."],
    ],
    knobs: [["Накачка", "%", 0, 100, 5, 60], ["Зеркала", ["Нет", "Есть"], 1]],
    make: () => ({ atoms: list(70, (i) => ({ x: 130 + (i % 14) * 45 + (chance(i) - 0.5) * 20, y: 150 + floor(i / 14) * 42 + (chance(i + 70) - 0.5) * 16, up: 0 })), light: [] as { x: number; y: number; dx: number; dy: number }[], out: 0 }),
    draw(g, [pump, mirrors], t, s) {
      const [x1, x2, y1, y2] = [90, 760, 115, 355];
      const ruby = "#ff3b3b";
      const { c } = g;
      // The lamp around the crystal.
      list(9, (i) => { const x = 130 + i * 74; for (const y of [y1 - 38, y2 + 38]) { g.shine(x, y, 20 + pump * 0.4, "#b8e0ff", pump / 100); g.disc(x, y, 13, blend("#26333d", "#eaf6ff", pump / 100)); } });
      c.beginPath();
      c.roundRect(x1 + 12, y1, x2 - x1 - 24, y2 - y1, 18);
      c.fillStyle = "#ff3b5a26";
      c.fill();
      c.strokeStyle = "#ff9aa8a0";
      c.lineWidth = 3;
      c.stroke();
      for (const a of s.atoms) if (!a.up && Math.random() < g.dt * (pump / 100) ** 1.5 * 6) a.up = 1;
      const born: { x: number; y: number; dx: number; dy: number }[] = [];
      for (const a of s.atoms) if (a.up && Math.random() < g.dt) { a.up = 0; if (Math.random() < 0.6) continue; const w = Math.random() < 0.5 ? (Math.random() < 0.5 ? 0 : Math.PI) : Math.random() * tau; born.push({ x: a.x, y: a.y, dx: cos(w), dy: sin(w) }); }
      s.out = max(0, s.out - g.dt * s.out * 1.6);
      s.light = s.light.filter((p: { x: number; y: number; dx: number; dy: number }) => {
        const old = p.x;
        p.x += p.dx * 420 * g.dt;
        p.y += p.dy * 420 * g.dt;
        for (const a of s.atoms) if (abs(a.y - p.y) < 15 && (a.x - old) * (a.x - p.x) <= 0 && abs(p.dx) > 0.5 && Math.random() < 0.28) {
          if (a.up) { a.up = 0; if (s.light.length + born.length < 170) born.push({ x: p.x - p.dx * 16, y: clamp(p.y + (Math.random() - 0.5) * 16, y1 + 12, y2 - 12), dx: p.dx, dy: p.dy }); }
          else { a.up = 1; return false; }
        }
        if (p.y < y1 || p.y > y2) return false;
        if (p.x < x1 + 14 && p.dx < 0) { if (!mirrors) return false; p.dx = -p.dx; p.x = x1 + 14; }
        if (p.x > x2 - 14 && p.dx > 0) { if (!mirrors || Math.random() < 0.35) { if (abs(p.dy) < 0.05) s.out += 1; return false; } p.dx = -p.dx; p.x = x2 - 14; }
        return true;
      });
      s.light.push(...born);
      for (const a of s.atoms) { if (a.up) g.shine(a.x, a.y, 24, ruby, 0.8); g.ball(a.x, a.y, 9, a.up ? ruby : "#6b5560"); }
      for (const p of s.light) photon(g, p.x, p.y, p.dx, p.dy, "#ffb0a0", 11, 30, 2.5);
      if (mirrors) { g.box(x1, (y1 + y2) / 2, 16, 260, "#eaf6ff", 0, "", 3); g.box(x2, (y1 + y2) / 2, 16, 260, "#eaf6ff80", 0, "", 3); }
      const beam = clamp(s.out / 26);
      if (beam > 0.02) { g.shine(970, 235, 60 + 60 * beam, ruby, beam); for (const [w, a] of [[150, 0.12], [90, 0.25], [34, 0.8]]) g.line([[x2 + 10, 235], [1000, 235]], fade(ruby, a * beam), w); }
      const up = s.atoms.filter((a: { up: number }) => a.up).length / 70;
      // Who is above and who is below.
      const [lx, ly] = [120, 550];
      g.line([[lx, ly], [lx + 330, ly]], white, 4);
      g.line([[lx, ly - 82], [lx + 330, ly - 82]], white, 4);
      list(20, (i) => g.ball(lx + 14 + i * 16, ly - 9 - (i < up * 20 ? 82 : 0), 7, i < up * 20 ? ruby : "#8a727e"));
      g.text("E₂", lx - 30, ly - 82, white, 19);
      g.text("E₁", lx - 30, ly, white, 19);
      g.box(740, 510, 380, 30, "#0a1014", 0, "", 12);
      if (beam > 0.01) g.box(550 + beam * 190, 510, max(8, beam * 380), 30, ruby, 0, "", 12);
      g.text("яркость луча", 740, 546, white, 17);
      void t;
      return [["Атомов наверху", `${show(Math.round(up * 100))} %`], ["Фотонов в кристалле", String(s.light.length)], ["Луч", beam > 0.3 ? "горит" : beam > 0.05 ? "слабый" : "нет"]];
    },
  },
} as Scenes;
