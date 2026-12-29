import { abs, blend, blue, chance, clamp, cos, exp, fade, floor, gold, green, heat, hypot, light, list, max, min, mix, mod, orange, red, show, sin, sqrt, steel, tau, white, type Point, type Scenes } from "../kit";
import { electron, metals, photon, shade } from "../atomic";
import { mixLight, strip } from "../optics";

const names = metals.map((m) => m[0]);
const beam = (nm: number, T: number) => (nm < 1 ? 0 : (1e15 / nm ** 5) / (exp(min(600, 1.4388e7 / (nm * T))) - 1));

export default {
  1: {
    law: "R = \\sigma T^4, \\qquad \\lambda_{max} = \\frac{b}{T}",
    what: "Любое тело светится. Холодное – невидимым теплом, нагретое – красным, потом жёлтым, потом белым. Чем горячее, тем больше света и тем короче его волны. Старая физика обещала бесконечно много ультрафиолета. Включи её и посмотри, как она ошиблась.",
    use: "По цвету узнают температуру звёзд и расплавленной стали, не прикасаясь к ним.",
    tries: [
      ["Нить лампы", [2700, 0], "Почти всё излучение невидимое, поэтому лампа накаливания больше греет, чем светит."],
      ["Солнце", [5800, 0], "Вершина попала точно в видимый свет. Глаза приспособились именно к нему."],
      ["Старая теория", [5800, 1], "Формула Рэлея уходит в бесконечность. Это назвали ультрафиолетовой катастрофой, и из неё родились кванты."],
    ],
    knobs: [["Температура", "К", 600, 10000, 100, 4000], ["Старая теория", ["Нет", "Показать"], 0]],
    draw(g, [T, old], t) {
      const color = T < 1000 ? heat(T) : mixLight((nm) => beam(nm, T) / max(beam(420, T), beam(560, T), beam(740, T)), 1.1);
      const [x, y, r] = [170, 230, 100];
      const force = clamp((T - 500) / 6000);
      g.shine(x, y, r + 40 + 130 * force, color, clamp(0.15 + force * 1.2));
      const { c } = g;
      const glow = c.createRadialGradient(x, y, 5, x, y, r);
      glow.addColorStop(0, blend(color, white, clamp((T - 2000) / 5000) * 0.8));
      glow.addColorStop(1, T < 900 ? "#1c1412" : color);
      g.disc(x, y, r, "#000");
      c.fillStyle = glow;
      c.fill();
      list(9, (i) => { const a = (i / 9) * tau + 0.3; const q = r + 10 + mod(t * 60 + chance(i) * 130, 130); photon(g, x + cos(a) * q, y + sin(a) * q, cos(a), sin(a), fade(color, (1 - (q - r) / 145) * clamp(0.3 + force)), clamp(2.9e6 / T / 45, 7, 60), 50, 3); });
      const top = max(beam(2.898e6 / T, T), 1e-20);
      const scale = max(top * 1.15, 0);
      const [gx, gy, gw, gh] = [400, 60, 560, 380];
      const px = (nm: number) => gx + (nm / 2500) * gw;
      strip(g, px(380), gy, px(760) - px(380), gh, () => 0.35);
      const curve = (nm: number) => beam(nm, T);
      const lines: [((x: number) => number) | Point[], string, number[]?][] = [[curve, white]];
      const rj = list(200, (i): Point => { const nm = 100 + i * 12; return [nm, (1e15 / nm ** 5) * ((nm * T) / 1.4388e7)]; }).filter((p) => p[1] < scale);
      if (old && rj.length > 1) lines.push([rj, red, [9, 7]]);
      g.graph({ at: [gx, gy, gw, gh], x: [0, 2500, "λ, нм"], y: [0, scale, ""], lines, area: undefined, dots: 2.898e6 / T < 2500 ? [[2.898e6 / T, top, gold]] : [] });
      if (2.898e6 / T < 2500) g.text(`${Math.round(2.898e6 / T)} нм`, clamp(px(2.898e6 / T) + 60, 0, 930), gy + 26, gold, 20);
      if (old) g.text("катастрофа", 860, 30, red, 18);
      const all = 5.67e-8 * T ** 4;
      // Part of the energy that the eye can see.
      const sum = (a: number, b: number, n: number) => list(n, (i) => beam(a + ((i + 0.5) * (b - a)) / n, T)).reduce((p, q) => p + q, 0) * ((b - a) / n);
      const part = (sum(380, 760, 40) * 1e-15) / ((Math.PI ** 4 / 15) * (T / 1.4388e7) ** 4);
      g.box(620, 520, 440, 24, "#0a1014", 0, "", 12);
      g.box(400 + part * 220, 520, max(4, part * 440), 24, gold, 0, "", 10);
      g.text(`видимый свет: ${show(Math.round(part * 1000) / 10)} %`, 620, 556, white, 18);
      return [["Сильнее всего волна", show(2.898e6 / T, "нм")], ["Мощность с 1 м²", show(all / 1000, "кВт")], ["Цвет", T < 800 ? "не видно" : T < 1300 ? "тёмно-красный" : T < 2200 ? "оранжевый" : T < 4500 ? "жёлтый" : T < 7000 ? "белый" : "голубоватый"]];
    },
  },
  2: {
    law: "E = nh\\nu, \\qquad h = 6{,}63 \\cdot 10^{-34}\\ \\text{Дж·с}",
    what: "Планк предположил, что колеблющийся атом берёт и отдаёт энергию только целыми порциями, hν. Как лестница вместо горки. Чем выше частота, тем выше ступеньки. Тепла хватает на низкие ступени, а на высокую атом залезть не может, поэтому синего и ультрафиолета мало.",
    use: "Из этой догадки в 1900 году выросла вся квантовая физика: лазеры, процессоры, светодиоды.",
    tries: [
      ["Низкие ступени", [100, 3000], "Порция маленькая: атомы легко прыгают, и лестница похожа на горку."],
      ["Высокие", [700, 3000], "Порция 2,9 эВ, а тепла всего 0,26. Почти все атомы стоят внизу."],
      ["Нагреть", [700, 10000], "Теперь тепла хватает и на высокие ступени. Появился синий свет."],
    ],
    knobs: [["Частота", "ТГц", 50, 1000, 10, 300], ["Температура", "К", 1000, 10000, 100, 4000]],
    make: () => ({ n: list(12, () => 0), y: list(12, () => 0), out: [] as { x: number; y: number; vx: number }[] }),
    draw(g, [f, T], t, s) {
      const e = 0.004136 * f;
      const kT = 8.617e-5 * T;
      const q = exp(-e / kT);
      const [base, scale] = [530, 95];
      const nm = 299792 / f;
      const color = shade(nm);
      const steps = min(80, floor(450 / (e * scale)));
      s.n.forEach((n: number, i: number) => {
        const x = 70 + i * 60;
        for (let k = 0; k <= steps; k++) g.line([[x - 24, base - k * e * scale], [x + 24, base - k * e * scale]], fade(white, k === n ? 0.9 : 0.28), k === n ? 4 : 2);
        if (Math.random() < g.dt * 1.6) {
          const next = min(steps, floor(Math.log(max(1e-9, Math.random())) / Math.log(q)));
          if (next < n) list(min(3, n - next), (j) => s.out.push({ x: x + 14, y: base - (n - j) * e * scale, vx: 1 }));
          s.n[i] = next;
        }
        s.y[i] += (s.n[i] * e * scale - s.y[i]) * min(1, g.dt * 12);
        const shake = sin(t * 14 + i) * (2 + sqrt(s.n[i]) * 3);
        g.ball(x + shake, base - s.y[i] - 14, 13, orange);
      });
      s.out = s.out.filter((p: { x: number; y: number }) => p.x < 1010).slice(-60);
      for (const p of s.out) { p.x += 340 * g.dt; photon(g, p.x, p.y, 1, 0, color, clamp(nm / 60, 6, 40), 56); }
      g.ground(base, 30, 760);
      g.line([[785, base], [785, base - kT * scale]], red, 14);
      g.text("тепло", 785, base + 26, red, 16);
      g.line([[850, base], [850, base - min(280, e * scale)]], color, 14);
      g.text("hν", 850, base + 26, color, 18);
      const mean = e / (exp(e / kT) - 1);
      g.graph({ at: [835, 60, 135, 150], x: [0, 1100, "ν, ТГц"], y: [0, 1, "эВ"], lines: [[(v) => { const E = 0.004136 * v; return E / (exp(E / kT) - 1); }, gold], [() => min(kT, 1.2), red, [7, 6]]], dots: [[f, mean, gold]] });
      return [["Одна порция hν", show(e, "эВ")], ["Тепло kT", show(kT, "эВ")], ["Средняя энергия атома", show(mean, "эВ")]];
    },
  },
  3: {
    law: "eU_з = \\frac{mv^2}{2}, \\qquad I_{нас} \\sim \\Phi",
    what: "Свет выбивает электроны из металла. Попробуй красный: сколько ни добавляй яркости, ничего нет. А слабый фиолетовый сразу выбивает. Яркость меняет число электронов, а цвет – их скорость. Минусом на втором электроде можно остановить самые быстрые.",
    use: "Так работают солнечные батареи, матрица в камере телефона и датчики, которые открывают двери.",
    tries: [
      ["Красный и яркий", [680, 100, 0, 1], "Света много, но каждый фотон слабый. Электронов нет."],
      ["Ультрафиолет слабый", [300, 20, 0, 1], "Света мало, но электроны вылетают быстрые."],
      ["Запереть", [300, 60, -2, 1], "Напряжение −2 В развернуло все электроны назад. Ток исчез."],
    ],
    knobs: [["Длина волны", "нм", 200, 720, 10, 420], ["Яркость", "%", 0, 100, 5, 60], ["Напряжение", "В", -4, 4, 0.1, 1], ["Металл", names, 1]],
    make: () => ({ e: [] as { x: number; y: number; vx: number; vy: number }[], hit: 0 }),
    draw(g, [nm, power, U, m], t, s) {
      const [, A, tint] = metals[m];
      const E = 1240 / nm;
      const K = E - A;
      const color = shade(nm);
      const { c } = g;
      const [x1, x2, y] = [190, 650, 190];
      c.beginPath();
      c.roundRect(110, 80, 620, 220, 90);
      c.fillStyle = "#9fdcff12";
      c.fill();
      c.strokeStyle = "#cfeeff90";
      c.lineWidth = 4;
      c.stroke();
      // Light falls on the left plate from above.
      const w = 90;
      g.area([[430, 0], [430 + w, 0], [x1 + 8, y + 70], [x1 + 8, y - 70]], fade(color, power / 260));
      const n = floor(power / 9);
      list(n, (i) => { const q = mod(t * 0.7 + chance(i), 1); const y2 = y - 60 + chance(i + 40) * 120; const from: Point = [445 + chance(i + 40) * 60, 0]; const d = hypot(x1 - from[0], y2); photon(g, mix(from[0], x1, q), mix(0, y2, q), (x1 - from[0]) / d, y2 / d, color, clamp(nm / 32, 7, 22), 44, 3); });
      g.box(x1 - 6, y, 16, 160, tint, 0, "", 4);
      g.box(x2 + 6, y, 16, 160, "#7d8b97", 0, "", 4);
      const wire = "#c98a4a";
      g.line([[x1 - 12, y], [70, y], [70, 420], [330, 420]], wire, 6);
      g.line([[x2 + 12, y], [780, y], [780, 420], [470, 420]], wire, 6);
      if (K > 0 && Math.random() < g.dt * power * 0.35) {
        const v = sqrt(K * (0.35 + 0.65 * Math.random()));
        const a = (Math.random() - 0.5) * 1.1;
        s.e.push({ x: x1 + 6, y: y - 60 + Math.random() * 120, vx: v * cos(a), vy: v * sin(a) * 0.5 });
      }
      // In these units the energy v² is counted in electronvolts.
      const push = U / 2 / (x2 - x1);
      const speed = 190;
      for (const e of s.e) { e.vx += push * speed * g.dt; e.x += e.vx * speed * g.dt; e.y = clamp(e.y + e.vy * speed * g.dt, 100, 280); if (e.x >= x2) s.hit = min(1, s.hit + 0.25); }
      s.hit = max(0, s.hit - g.dt * 2);
      s.e = s.e.filter((e: { x: number }) => e.x < x2 && e.x > x1).slice(-140);
      for (const e of s.e) electron(g, e.x, e.y, 7);
      const at = (U: number) => (K <= 0 ? 0 : power * 0.1 * (U >= 0 ? clamp(0.72 + U * 0.14) : 0.72 * clamp(1 + U / K) ** 1.5));
      const I = at(U);
      g.meter(400, 420, 72, clamp(I / 10), show(I, "мкА"), green);
      g.text("−", x1 - 6, y + 104, U >= 0 ? blue : red, 26);
      if (U < 0) g.text("+", x1 - 6, y + 104, red, 26);
      g.text(U >= 0 ? "+" : "−", x2 + 6, y + 104, U >= 0 ? red : blue, 26);
      g.graph({ at: [835, 80, 135, 200], x: [-4, 4, "U, В"], y: [0, 10, "I, мкА"], lines: [[at, green]], dots: [[U, I, green]] });
      g.text(K > 0 ? "" : "фотон слишком слабый", 420, 330, red, 20);
      return [["Энергия фотона", show(E, "эВ")], ["Нужно на выход", show(A, "эВ")], ["Запирающее напряжение", K > 0 ? show(K, "В") : "электронов нет"]];
    },
  },
  4: {
    law: "h\\nu = A + \\frac{mv^2}{2}",
    what: "Электроны сидят в металле, как в яме. Один фотон отдаёт одному электрону всю энергию. Часть уходит на то, чтобы вылезти из ямы, остаток становится движением. Если фотон слабее глубины ямы, электрон только подпрыгнет и упадёт назад.",
    use: "За эту формулу, а не за теорию относительности, Эйнштейн получил Нобелевскую премию.",
    tries: [
      ["Не хватило", [2, 1], "Два электронвольта, а яма 2,3. Электрон не вышел."],
      ["Ровно красная граница", [2.3, 1], "Электрон вылез, но на движение ничего не осталось."],
      ["Глубокая яма", [5, 2], "У цинка яма 4,3 эВ, на движение осталось всего 0,7."],
    ],
    knobs: [["Энергия фотона", "эВ", 1, 7, 0.1, 3.5], ["Металл", names, 1]],
    draw(g, [E, m], t) {
      const [name, A, tint] = metals[m];
      const K = E - A;
      const nm = 1240 / E;
      const color = shade(nm);
      const [top, k] = [270, 48];
      const floorY = top + A * k;
      const [x1, x2] = [60, 430];
      g.area([[0, top], [x1, top], [x1, floorY], [x2, floorY], [x2, top], [620, top], [620, 600], [0, 600]], fade(tint, 0.25), fade(tint, 0.9), 4);
      list(6, (i) => g.ball(95 + i * 60, floorY - 12, 11, i === 1 ? fade(blue, 0.3) : blue));
      g.span(x2 - 26, top, x2 - 26, floorY, "", white);
      g.text(`A = ${show(A)} эВ`, x2 - 106, (top + floorY) / 2, white, 20);
      g.text(name, 310, 575, white, 20);
      // One story again and again: the photon comes, the electron flies up, and out if it can.
      const q = mod(t, 3.2);
      const sx = 155;
      const y0 = floorY - 12;
      if (q < 1) { const p = q; const from: Point = [60, 20]; const d = hypot(sx - 60, y0 - 20); photon(g, mix(60, sx, p), mix(20, y0, p), (sx - 60) / d, (y0 - 20) / d, color, clamp(nm / 28, 6, 40), 70, 5); electron(g, sx, y0, 12); void from; }
      else {
        const s = q - 1;
        const jump = E * k;
        if (K >= 0) {
          const up = min(1, s / 0.45);
          const y = y0 - up * jump;
          const x = sx + max(0, s - 0.45) * sqrt(max(0, K)) * 230;
          g.arrow(sx, y0, 0, -jump, fade(color, 0.6), "", 4);
          if (x < 640) electron(g, x, y, 12);
          if (s < 0.3) g.shine(sx, y0, 90, color, 1 - s / 0.3);
        } else {
          const h = max(0, sin(min(1, s / 1.1) * Math.PI)) * jump;
          electron(g, sx, y0 - h, 12);
        }
      }
      if (K > 0.05) { g.span(560, top - K * k, 560, top, "", green); g.text(`${show(K)} эВ`, 560, max(24, top - K * k - 18), green, 20); }
      // The photon is divided into two parts.
      const [bx, bh] = [690, 480];
      const s = bh / 7;
      g.box(bx, 540 - (E * s) / 2, 46, E * s, color, 0, "", 6);
      g.text("фотон", bx, 562, white, 16);
      g.box(bx + 70, 540 - (min(A, E) * s) / 2, 46, min(A, E) * s, tint, 0, "", 6);
      if (K > 0) g.box(bx + 70, 540 - A * s - (K * s) / 2, 46, K * s, green, 0, "", 6);
      g.text("куда ушло", bx + 80, 582, white, 16);
      g.graph({ at: [835, 90, 135, 220], x: [0, 1700, "ν, ТГц"], y: [0, 5, "Eк, эВ"], lines: metals.map(([, a, c], i): [Point[], string] => [[[a / 0.004136, 0], [1700, 1700 * 0.004136 - a]], i === m ? green : fade(c, 0.3)]), dots: [[E / 0.004136, max(0, K), green]] });
      return [["Энергия движения", K >= 0 ? show(K, "эВ") : "не вылетел"], ["Скорость электрона", K > 0 ? show(sqrt((2 * K) / 510999) * 299792, "км/с") : "0"], ["Красная граница", show(1240 / A, "нм")]];
    },
  },
  5: {
    law: "E = h\\nu, \\qquad p = \\frac{h}{\\lambda}",
    what: "Свет прилетает поштучно. Каждый фотон оставляет на экране одну точку, и угадать место нельзя. Но подожди: из случайных точек сами собой складываются полосы, как у волны. Свет – сразу и частица, и волна.",
    use: "Ночная камера телефона считает фотоны почти поштучно. А квантовая связь передаёт ключ одиночными фотонами.",
    tries: [
      ["По одному", [5, 550], "Точки падают будто наугад. Подожди минуту."],
      ["Поток", [1000, 550], "Полосы выросли на глазах. Каждая точка всё ещё случайна."],
      ["Красные", [1000, 700], "У красных фотонов энергия меньше, а полосы шире."],
    ],
    knobs: [["Фотонов в секунду", "", 1, 1500, 1, 60], ["Длина волны", "нм", 400, 700, 10, 550]],
    make: () => ({ dots: [] as Point[], key: 0, bins: list(80, () => 0), late: 0 }),
    draw(g, [rate, nm], t, s) {
      if (s.key !== nm) { s.key = nm; s.dots = []; s.bins.fill(0); }
      const color = light(nm);
      const [x, y, w, h] = [430, 40, 530, 400];
      const step = nm * 0.15;
      const at = (q: number) => { const z = (q - 0.5) * w; const env = z / 150; return cos((Math.PI * z) / step) ** 2 * (abs(env) < 1e-3 ? 1 : (sin(env) / env) ** 2); };
      s.late += rate * g.dt;
      let shot = 0;
      while (s.late >= 1 && shot++ < 60) {
        s.late--;
        let q = 0;
        do q = Math.random(); while (Math.random() > at(q));
        s.dots.push([q, Math.random()]);
        s.bins[min(79, floor(q * 80))]++;
      }
      if (s.dots.length > 6000) { for (const [q] of s.dots.splice(0, 60)) s.bins[min(79, floor(q * 80))]--; }
      g.area([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], "#030506", steel, 6);
      g.c.fillStyle = color;
      const size = s.dots.length > 3000 ? 2.6 : 3.6;
      for (const [q, p] of s.dots) g.c.fillRect(x + 4 + q * (w - 8), y + 4 + p * (h - 8), size, size);
      const last = s.dots.at(-1);
      if (last && rate < 200) g.shine(x + 4 + last[0] * (w - 8), y + 4 + last[1] * (h - 8), 26, white);
      // The gun, the wall with two slits and photons on the way.
      g.box(56, 240, 70, 60, "#26333d", 0, "", 10);
      g.shine(96, 240, 34, color);
      g.box(250, 105, 14, 210, steel, 0, "", 2);
      g.box(250, 240, 14, 30, steel, 0, "", 2);
      g.box(250, 375, 14, 210, steel, 0, "", 2);
      list(min(24, Math.ceil(rate / 12)), (i) => { const q = mod(t * 0.9 + chance(i), 1); const y2 = i % 2 ? 218 : 262; const end = 60 + chance(i + 9) * 360; const [px, py, dx, dy] = q < 0.45 ? [mix(95, 250, q / 0.45), mix(240, y2, q / 0.45), 155, y2 - 240] : [mix(250, 428, (q - 0.45) / 0.55), mix(y2, end, (q - 0.45) / 0.55), 178, end - y2]; const r = hypot(dx, dy); photon(g, px, py, dx / r, dy / r, color, nm / 45, 34, 3); });
      const top = max(1, ...s.bins);
      s.bins.forEach((n: number, i: number) => { const b = (n / top) * 90; if (b > 0.5) { g.c.fillStyle = fade(color, 0.85); g.c.fillRect(x + (i * w) / 80, 560 - b, w / 80 - 1.5, b); } });
      g.line([[x, 560], [x + w, 560]], white, 2);
      g.text("сколько точек", x + 70, 582, white, 16);
      const E = 1240 / nm;
      return [["Энергия фотона", show(E, "эВ")], ["Импульс", `${show(6.626e-34 / (nm * 1e-9) / 1e-27)}·10⁻²⁷ кг·м/с`], ["Точек на экране", String(s.dots.length)], ["Лампа 1 Вт даёт в секунду", `${show(1 / (E * 1.602e-19) / 1e18)}·10¹⁸`]];
    },
  },
  6: {
    law: "p = \\frac{I}{c}(1 + \\rho)",
    what: "У фотона есть импульс, и он толкает то, во что попал. От зеркала он отскакивает и толкает вдвое сильнее, чем чёрную поверхность. Сила крошечная, но в космосе ничто не мешает, и парус разгоняется всё время.",
    use: "Парус IKAROS в 2010 году летел к Венере только на свете. Давление света отклоняет хвосты комет от Солнца.",
    tries: [
      ["Зеркальный", [1, 100, 100], "Рядом с Землёй на парус 100 на 100 метров давит всего 0,09 Н, как несколько монет."],
      ["Чёрный", [1, 100, 0], "Фотоны поглотились и не отскочили: сила вдвое меньше."],
      ["Ближе к Солнцу", [0.3, 100, 100], "Света в 11 раз больше, и сила в 11 раз больше."],
    ],
    knobs: [["До Солнца", "а. е.", 0.3, 2, 0.05, 1], ["Сторона паруса", "м", 10, 200, 5, 100], ["Отражает", "%", 0, 100, 5, 90]],
    make: () => ({ v: 0, day: 0 }),
    draw(g, [r, a, R], t, s) {
      const I = 1361 / r ** 2;
      const p = (I / 2.998e8) * (1 + R / 100);
      const F = p * a * a;
      const mass = 20 + a * a * 0.01;
      const acc = F / mass;
      s.day += g.dt * 5;
      s.v += acc * 86400 * g.dt * 5;
      list(90, (i) => { const deep = 0.3 + chance(i) * 0.7; const x = 1000 - mod(chance(i + 90) * 1000 + s.v * deep * 0.06 + t * 4, 1000); g.disc(x, chance(i + 180) * 480, 1 + deep, fade(white, deep)); });
      const size = 150 / r ** 0.7;
      g.shine(-20, 250, size * 1.9, gold);
      g.disc(-20, 250, size * 0.8, "#ffe9a8");
      const sx = 620;
      const h = 60 + a * 0.75;
      const mirror = blend("#15191d", "#eef6ff", R / 100);
      const bulge = 14 + clamp(F * 40, 0, 40);
      const n = clamp(floor(16 / r), 6, 40);
      list(n, (i) => {
        const y = 250 + (chance(i) * 2 - 1) * h * 0.95;
        const q = mod(t * 0.45 + chance(i + 50), 1);
        const X = sx - 8 - bulge * (1 - ((y - 250) / h) ** 2) * -1;
        const x = mix(130, X, min(1, q * 1.7));
        if (q < 0.588) photon(g, x, y, 1, 0, gold, 14, 44, 3);
        else if (chance(i + 7) < R / 100) photon(g, mix(X, 130, (q - 0.588) / 0.412), y + (y - 250) * (q - 0.588), -1, 0, orange, 14, 44, 3);
        else if (q < 0.66) g.shine(X, y, 26, red, 1 - (q - 0.588) / 0.072);
      });
      const sail = list(25, (i): Point => { const k = i / 12 - 1; return [sx + bulge * (1 - k * k), 250 + k * h]; });
      g.line(sail.map(([x, y]): Point => [x + 5, y]), "#5a4a2a", 9);
      g.line(sail, mirror, 7);
      g.line([[sx, 250 - h], [sx + 120, 250], [sx, 250 + h]], "#ffffff80", 2);
      g.line([[sx + bulge, 250], [sx + 120, 250]], steel, 5);
      g.box(sx + 142, 250, 52, 44, "#8796a3", 0, "", 6);
      g.box(sx + 142, 206, 18, 44, "#2f6fd8", 0, "", 2);
      g.box(sx + 142, 294, 18, 44, "#2f6fd8", 0, "", 2);
      g.arrow(sx + 176, 250, 30 + clamp(F * 300, 0, 170), 0, green, "F", 7);
      g.graph({ at: [120, 480, 830, 70], x: [0.3, 2, "до Солнца, а. е."], y: [0, 100, "мкПа"], lines: [[(q) => (1361 / q ** 2 / 2.998e8) * (1 + R / 100) * 1e6, gold]], dots: [[r, p * 1e6, gold]] });
      return [["Давление", show(p * 1e6, "мкПа")], ["Сила на парус", show(F * 1000, "мН")], ["Набрал скорость", show(s.v, "м/с")], ["Прошло дней", show(floor(s.day))]];
    },
  },
} as Scenes;
