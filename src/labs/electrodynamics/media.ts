import { blend, blue, chance, clamp, copper, cos, exp, fade, floor, glass, gold, green, heat, list, max, min, mod, orange, red, show, sin, sqrt, steel, tau, violet, white, type Point, type Scenes } from "../kit";
import { wiggle } from "../gas";
import { battery, flame } from "../shapes";

const wire = "#c07a48";

export default {
  1: {
    law: "R = R_0(1 + \\alpha t)",
    what: "Электроны летят сквозь решётку и натыкаются на дрожащие ионы. Горячая решётка дрожит сильнее, столкновений больше, и сопротивление растёт. Каждая вспышка – это удар, который отдал энергию металлу.",
    use: "По сопротивлению платиновой проволоки измеряют температуру, а в холодном кабеле теряется меньше энергии.",
    tries: [
      ["Холодная медь", [-150, 12], "Ионы почти стоят, и электроны проскакивают. Сопротивление почти в 4 раза меньше комнатного."],
      ["Раскалённая", [800, 12], "Ионы мечутся, электроны всё время сбиваются с пути. При том же напряжении ток упал в 4 раза."],
      ["Без напряжения", [20, 0], "Электроны носятся беспорядочно и быстро, но никуда не сдвигаются. Тока нет."],
    ],
    knobs: [["Температура", "°C", -150, 800, 10, 20], ["Напряжение", "В", 0, 24, 1, 12]],
    make: () => list(46, (i) => ({ x: chance(i) * 1000, y: 70 + chance(i + 50) * 290, u: 0, v: 0, hit: 0 })),
    draw(g, [T, U], t, s) {
      const k = max(0.05, 1 + 0.0043 * (T - 20));
      const push = U * 17;
      const free = 105 / k;
      g.area([[0, 50], [1000, 50], [1000, 380], [0, 380]], fade(blend("#5c3418", heat(T + 300), clamp((T - 350) / 600)), 0.4));
      g.line([[0, 50], [1000, 50]], copper, 4);
      g.line([[0, 380], [1000, 380]], copper, 4);
      list(55, (i) => {
        const [wx, wy] = wiggle(i, t, 2 + clamp((T + 273) / 1073) * 26);
        g.ball(45 + (i % 11) * 91 + wx, 85 + floor(i / 11) * 65 + wy, 19, "#b06a3a", "+", "#ffe6cf");
      });
      for (const e of s) {
        if (Math.random() < (g.dt * 330) / free) {
          const a = Math.random() * tau;
          [e.u, e.v] = [cos(a) * 260, sin(a) * 260];
          e.hit = 1;
        }
        e.u -= push * 9 * g.dt;
        e.x = mod(e.x + e.u * g.dt, 1000);
        e.y += e.v * g.dt;
        if (e.y < 62 || e.y > 368) [e.v, e.y] = [-e.v, clamp(e.y, 62, 368)];
        e.hit = max(0, e.hit - g.dt * 6);
        if (e.hit) g.shine(e.x, e.y, 34, gold, e.hit);
        g.ball(e.x, e.y, 9, blue, "−", "#fff");
      }
      if (U) g.arrow(620, 28, -200, 0, blue, "", 5);
      if (T > 60) list(3, (i) => flame(g, 60 + i * 34, 430, 0.5, t + i));
      const R = 5 * k;
      g.meter(230, 500, 74, U / R / 10, `${show(U / R)} А`, red);
      g.graph({ at: [440, 450, 480, 95], x: [-150, 800, "t, °C"], y: [0, 24, "R, Ом"], lines: [[(x) => 5 * (1 + 0.0043 * (x - 20)), orange]], dots: [[T, R, orange]] });
      return [["Сопротивление", show(R, "Ом")], ["Ток", show(U / R, "А")], ["Удары чаще комнатных", `×${show(k)}`]];
    },
  },
  2: {
    law: "m = kIt",
    what: "В растворе медного купороса плавают ионы. Медь с плюсом идёт к минусу, получает там два электрона и садится на пластину. Вторая пластина тем временем растворяется. Чем больше ток и время, тем толще слой.",
    use: "Так покрывают ключи никелем, украшения – золотом, а из руды получают чистую медь и алюминий.",
    tries: [
      ["2 А на час", [2, 60], "На катоде осело 2,4 г меди. Второй электрод потерял ровно столько же."],
      ["Больше ток", [6, 60], "Ток втрое больше: втрое больше ионов приходит каждую секунду."],
      ["Дольше", [2, 180], "То же количество меди можно получить слабым током, просто надо ждать втрое дольше."],
    ],
    knobs: [["Ток", "А", 0, 8, 0.5, 2], ["Время", "мин", 0, 240, 5, 60]],
    make: () => ({ m: 0, way: 0, ions: list(56, (i) => ({ x: chance(i), y: chance(i + 60), kind: i % 2 })) }),
    draw(g, [I, min_], t, s) {
      const m = 0.329e-3 * I * min_ * 60;
      s.m += (m - s.m) * min(1, g.dt * 1.6);
      s.way += g.dt * I * 26;
      const [x, y, w, h] = [180, 190, 560, 320];
      const grow = min(38, s.m * 1.1);
      g.line([[270, 200], [270, 70], [430, 70]], wire, 7);
      g.line([[650, 200], [650, 70], [490, 70]], wire, 7);
      battery(g, 460, 70, 0, "");
      g.beads([[430, 70], [270, 70], [270, 190]], s.way, 36, 6, blue);
      g.beads([[650, 190], [650, 70], [490, 70]], s.way, 36, 6, blue);
      g.liquid(x, y + 30, w, h - 30, "#2f86e0", t, 2);
      g.box(270, 335, 34 + grow, 290, copper, 0, "", 6);
      g.box(270, 335, 30, 290, "#7d8894", 0, "", 4);
      g.box(650, 335, max(10, 52 - grow), 290, copper, 0, "", 6);
      const speed = I * 0.05;
      for (const p of s.ions) {
        p.x += (p.kind ? 1 : -1) * speed * g.dt + (Math.random() - 0.5) * 0.004;
        p.y = clamp(p.y + (Math.random() - 0.5) * 0.012, 0, 1);
        if (p.x < 0 || p.x > 1) Object.assign(p, { x: I ? (p.kind ? 0 : 1) : clamp(p.x, 0, 1), y: Math.random() });
        const [px, py] = [306 + p.x * 300, 250 + p.y * 235];
        if (!p.kind && p.x < 0.05 && I) g.shine(px, py, 40, gold);
        g.ball(px, py, p.kind ? 16 : 12, p.kind ? gold : orange, p.kind ? "SO₄" : "Cu", "#301808");
      }
      g.vessel(x, y, w, h);
      g.text("катод −", 270, 545, blue, 22);
      g.text("анод +", 650, 545, red, 22);
      g.box(870, 250, 180, 80, "#04100a", 0, "", 10);
      g.text(show(Number(s.m.toFixed(2)), "г"), 870, 252, green, 34);
      g.text("осело меди", 870, 180, white, 20);
      g.meter(870, 400, 66, I / 9, `${show(I)} А`, red);
      return [["Масса меди", show(m, "г")], ["Заряд", show(I * min_ * 60, "Кл")], ["Осело атомов", show((m / 63.5) * 6.02e23)]];
    },
  },
  3: {
    law: "E \\lambda e \\ge W_{ион}",
    what: "Обычно газ не проводит ток. Но если поле успевает сильно разогнать электрон между столкновениями, он выбивает из атома ещё один. Два становятся четырьмя, четыре – восемью: рождается лавина, и газ вспыхивает.",
    use: "Это молния, искра, неоновая реклама и сварка. Цвет зависит от газа: неон красный, аргон сиреневый, ртуть голубая.",
    tries: [
      ["Слабое поле", [200, 0], "Случайные электроны просто долетают до плюса. Лавины нет, газ тёмный."],
      ["Пробой", [800, 0], "Энергии хватает, чтобы ионизировать атомы: лавина идёт за лавиной, и трубка светится."],
      ["Аргон", [800, 1], "Другие атомы – другие уровни энергии, поэтому и цвет другой."],
    ],
    knobs: [["Напряжение", "В", 0, 1000, 20, 700], ["Газ", ["Неон", "Аргон", "Ртуть"], 0]],
    make: () => ({ e: [] as { x: number; y: number; v: number; way: number }[], ions: [] as { x: number; y: number }[], flash: [] as { x: number; y: number; k: number }[], glow: 0 }),
    draw(g, [U, gas], t, s) {
      const color = [red, violet, "#7fd4ff"][gas];
      const need = [340, 420, 500][gas];
      const [x0, x1, y, h] = [120, 880, 230, 170];
      const strong = clamp((U - need) / 300);
      if (Math.random() < g.dt * 5 && s.e.length < 160) s.e.push({ x: x0 + 20 + Math.random() * 60, y: y + (Math.random() - 0.5) * (h - 30), v: 0, way: 0 });
      if (strong && Math.random() < g.dt * 14) s.e.push({ x: x0 + 14, y: y + (Math.random() - 0.5) * (h - 30), v: 0, way: 0 });
      s.glow += (strong - s.glow) * min(1, g.dt * 2);
      const { c } = g;
      c.beginPath();
      c.roundRect(x0 - 40, y - h / 2, x1 - x0 + 80, h, 60);
      c.fillStyle = fade(color, 0.06 + s.glow * 0.4);
      c.fill();
      if (s.glow > 0.02) list(9, (i) => g.shine(x0 + 60 + i * 80, y + sin(t * 7 + i) * 8, 150, color, s.glow * 0.55));
      list(90, (i) => g.ball(x0 + ((i % 18) + 0.5) * 42 + (chance(i) - 0.5) * 30, y - 62 + floor(i / 18) * 31 + (chance(i + 9) - 0.5) * 20, 7, "#66727e"));
      const born: typeof s.e = [];
      s.e = s.e.filter((e: { x: number; y: number; v: number; way: number }) => {
        e.v += U * 1.3 * g.dt;
        const step = e.v * g.dt;
        e.x += step;
        e.way += step;
        e.y = clamp(e.y + (Math.random() - 0.5) * 3, y - 72, y + 72);
        if (e.way > 95) {
          // The energy of an electron before a blow decides.
          s.flash.push({ x: e.x, y: e.y, k: strong ? 1 : 0.25 });
          if (U > need && s.e.length + born.length < 170 && Math.random() < 0.55 + strong * 0.4) {
            born.push({ x: e.x, y: e.y + 6, v: 0, way: 0 });
            s.ions.push({ x: e.x, y: e.y });
          }
          [e.v, e.way] = [e.v * 0.15, Math.random() * 25];
        }
        g.ball(e.x, e.y, 6, blue);
        return e.x < x1;
      });
      s.e.push(...born);
      s.ions = s.ions.slice(-120).filter((p: { x: number; y: number }) => {
        p.x -= U * 0.09 * g.dt;
        g.ball(p.x, p.y, 8, orange, "+", "#fff");
        return p.x > x0;
      });
      s.flash = s.flash.slice(-70).filter((f: { x: number; y: number; k: number }) => {
        f.k -= g.dt * 3;
        g.shine(f.x, f.y, 34, color, f.k);
        return f.k > 0;
      });
      g.line([[x0 - 40 + 60, y - h / 2], [x1 - 20, y - h / 2]], glass, 4);
      g.line([[x0 + 20, y + h / 2], [x1 - 20, y + h / 2]], glass, 4);
      g.box(x0 - 14, y, 18, 110, blue, 0, "", 4);
      g.box(x1 + 14, y, 18, 110, red, 0, "", 4);
      g.text("−", x0 - 60, y, blue, 40);
      g.text("+", x1 + 62, y, red, 40);
      const I = (u: number) => (u < need ? 3 * (1 - exp(-u / 70)) : 3 + 40 * ((u - need) / 400) ** 1.4 + 6);
      g.graph({ at: [130, 420, 760, 120], x: [0, 1000, "U, В"], y: [0, 100, "I"], lines: [[I, color], [[[need, 0], [need, 100]], "#ffffff50", [6, 7]]], dots: [[U, I(U), color]] });
      g.text("пробой", need / 1000 * 760 + 130, 400, white, 18);
      return [["Разряд", U > need ? "горит сам" : "только случайные электроны"], ["Электронов в трубке", String(s.e.length)], ["Начинается с", show(need, "В")]];
    },
  },
  4: {
    law: "eU = \\frac{m v^2}{2}",
    what: "В пустоте некому проводить ток. Но раскалённая нить испаряет электроны, и поле уносит их к плюсу. Поменяй знак напряжения, и электроны вернутся назад: лампа пропускает ток только в одну сторону.",
    use: "Так работали первые радиоприёмники и кинескопы. Рентгеновская трубка устроена так до сих пор.",
    tries: [
      ["Холодная нить", [300, 100], "Нить не светится, электронам не хватает энергии вырваться. Тока нет."],
      ["Нагреть", [2500, 100], "Электроны вылетают облаком и летят к аноду со скоростью почти 6000 км/с."],
      ["Сменить полюса", [2500, -60], "Анод стал отрицательным и отталкивает электроны. Ток не идёт."],
    ],
    knobs: [["Температура нити", "К", 300, 2700, 50, 2300], ["Напряжение", "В", -100, 200, 5, 100]],
    make: () => ({ e: [] as { x: number; y: number; u: number; v: number }[], I: 0 }),
    draw(g, [T, U], t, s) {
      const hot = clamp((T - 1500) / 1000) ** 2;
      const [cx, cy] = [330, 270];
      g.disc(cx, cy, 250, "#bfe6ff0c", 210);
      const { c } = g;
      c.beginPath();
      c.ellipse(cx, cy, 250, 210, 0, 0, tau);
      c.strokeStyle = fade(glass, 0.8);
      c.lineWidth = 5;
      c.stroke();
      const n = hot * 90 * g.dt;
      if (Math.random() < n && s.e.length < 140) s.e.push({ x: 190, y: cy + (Math.random() - 0.5) * 170, u: 25 + Math.random() * 60, v: (Math.random() - 0.5) * 50 });
      let got = 0;
      s.e = s.e.filter((e: { x: number; y: number; u: number; v: number }) => {
        e.u += U * 5 * g.dt;
        e.x += e.u * g.dt;
        e.y += e.v * g.dt;
        g.line([[e.x, e.y], [e.x - e.u * 0.05, e.y]], fade(blue, 0.5), 5);
        g.ball(e.x, e.y, 7, blue);
        if (e.x > 482) got++;
        return e.x < 482 && e.x > 178;
      });
      if (g.dt) s.I += (got / g.dt - s.I) * min(1, g.dt * 1.2);
      const color = blend("#6b5a50", heat(T), clamp((T - 600) / 500));
      g.shine(180, cy, 190, orange, hot);
      const coil = list(61, (i): Point => [180 + sin(i * 0.63 * 2) * 11, cy - 95 + i * 3.2]);
      g.line(coil, color, 6);
      g.box(494, cy, 20, 190, steel, 0, "", 4);
      g.text(U >= 0 ? "анод +" : "анод −", 494, cy - 118, U >= 0 ? red : blue, 20);
      g.text("катод", 180, cy - 118, white, 20);
      g.line([[180, cy + 100], [180, 530], [300, 530]], wire, 6);
      g.line([[494, cy + 96], [494, 530], [360, 530]], wire, 6);
      battery(g, 330, 530, U >= 0 ? 0 : Math.PI, `${show(U)} В`, U >= 0 ? 46 : -46);
      const full = hot * 80;
      const I = (u: number) => (u <= 0 ? 0 : min(full, 0.12 * u ** 1.5));
      g.meter(560, 480, 60, I(U) / 90, `${show(I(U))} мА`, red);
      g.graph({ at: [690, 100, 260, 380], x: [-100, 200, "U, В"], y: [0, 90, "I, мА"], lines: [[(u) => (u <= 0 ? 0 : min(80 * 0.25, 0.12 * u ** 1.5)), "#ffffff28", [5, 8]], [I, red]], dots: [[U, I(U), red]] });
      const v = U > 0 ? sqrt((2 * 1.6e-19 * U) / 9.1e-31) : 0;
      return [["Ток", show(I(U), "мА")], ["Скорость у анода", show(v / 1000, "км/с")], ["Энергия электрона", show(max(0, U), "эВ")], ["Ток ограничен", U > 0 && I(U) >= full - 1e-9 ? "нагревом нити" : "полем"]];
    },
  },
  5: {
    law: "I = I_0\\left(e^{eU/kT} - 1\\right)",
    what: "Слева в кристалле есть «дырки», то есть места без электронов, справа лишние электроны. На границе они встретились и исчезли, осталась пустая полоса. Прямое напряжение сужает её, и ток идёт. Обратное расширяет, и диод заперт.",
    use: "Это диод. Из таких переходов собраны зарядки, светодиоды, солнечные батареи и миллиарды транзисторов в телефоне.",
    tries: [
      ["Прямое", [0.75], "Поле толкает дырки и электроны навстречу. Они встречаются, исчезают и отдают свет: так светит светодиод."],
      ["Обратное", [-3], "Заряды растащило к краям, посередине пусто. Току идти не на чем."],
      ["Порог", [0.4], "До 0,6 В диод почти закрыт, а дальше ток растёт лавинообразно."],
    ],
    knobs: [["Напряжение", "В", -4, 0.8, 0.05, 0.7]],
    make: () => ({ h: list(26, (i) => ({ x: chance(i), y: chance(i + 30) })), e: list(26, (i) => ({ x: chance(i + 60), y: chance(i + 90) })), flash: [] as { x: number; y: number; k: number }[] }),
    draw(g, [U], t, s) {
      const [x0, x1, y0, h] = [80, 920, 70, 230];
      const mid = 500;
      const I = exp((U - 0.6) / 0.06);
      const open = clamp(I / 12);
      const gap = clamp(44 * sqrt(max(0.02, 0.8 - U)), 5, 190);
      g.area([[x0, y0], [mid, y0], [mid, y0 + h], [x0, y0 + h]], fade(red, 0.22), red, 3);
      g.area([[mid, y0], [x1, y0], [x1, y0 + h], [mid, y0 + h]], fade(blue, 0.22), blue, 3);
      g.area([[mid - gap, y0 + 2], [mid + gap, y0 + 2], [mid + gap, y0 + h - 2], [mid - gap, y0 + h - 2]], "#0a1016e0");
      list(10, (i) => { const y = y0 + 24 + floor(i / 2) * 46; if (gap > 16) g.text(i % 2 ? "+" : "−", mid + (i % 2 ? gap * 0.5 : -gap * 0.5), y, i % 2 ? "#ff9a8a" : "#8fd0ff", 24); });
      const move = (p: { x: number; y: number }, side: number) => {
        p.x += open * g.dt * 0.75 + (Math.random() - 0.5) * 0.006;
        p.y = clamp(p.y + (Math.random() - 0.5) * 0.02, 0.05, 0.95);
        if (open < 0.02) p.x = clamp(p.x, 0, 0.97);
        const wide = mid - gap - x0 - 14;
        if (p.x > 1) {
          if (open > 0.02 && side > 0) s.flash.push({ x: mid + (Math.random() - 0.5) * 60, y: y0 + p.y * h, k: 1 });
          Object.assign(p, { x: 0, y: Math.random() });
        }
        p.x = max(0, p.x);
        return side > 0 ? x0 + 12 + p.x * wide : x1 - 12 - p.x * wide;
      };
      for (const p of s.h) {
        const x = move(p, 1);
        g.ring(x, y0 + p.y * h, 9, "#ffb3a6", 3);
        g.text("+", x, y0 + p.y * h, "#ffb3a6", 16);
      }
      for (const p of s.e) g.ball(move(p, -1), y0 + p.y * h, 9, blue, "−", "#fff");
      s.flash = s.flash.filter((f: { x: number; y: number; k: number }) => {
        f.k -= g.dt * 2;
        g.shine(f.x, f.y, 90, green, f.k);
        return f.k > 0;
      });
      if (open > 0.05) g.shine(mid, y0 + h / 2, 260, green, open * 0.55);
      g.text("p: дырки", 200, 40, red, 22);
      g.text("n: электроны", 800, 40, blue, 22);
      g.line([[x0, 185], [40, 185], [40, 400], [140, 400]], wire, 6);
      g.line([[x1, 185], [960, 185], [960, 400], [200, 400]], wire, 6);
      battery(g, 170, 400, U >= 0 ? Math.PI : 0, `${show(U)} В`, U >= 0 ? -54 : 54);
      g.graph({ at: [440, 440, 480, 105], x: [-4, 1, "U, В"], y: [-2, 30, "I, мА"], lines: [[(u) => exp((u - 0.6) / 0.06) - 0.05, green]], dots: [[U, min(30, I), green]] });
      g.text(U > 0.55 ? "открыт" : "закрыт", 170, 540, U > 0.55 ? green : red, 28);
      return [["Ток", show(U < 0 ? -1e-6 : I, "мА")], ["Ширина пустой полосы", `×${show(gap / 39)}`], ["Диод", U > 0.55 ? "открыт" : "закрыт"]];
    },
  },
} as Scenes;
