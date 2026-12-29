import { abs, blend, blue, chance, clamp, cos, fade, floor, gold, green, hypot, list, max, min, mix, mod, orange, red, show, sin, sqrt, steel, tau, violet, water, white, type Pen, type Point, type Scenes, type Solid } from "../kit";
import { neutron, nucleus, photon, proton } from "../atomic";
import { planet } from "../shapes";

const colors = [red, green, blue];
// A spring of glue between two quarks.
function glue(g: Pen, a: Point, b: Point, t: number, color: string = gold) {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const r = hypot(dx, dy) || 1;
  g.line(list(61, (i): Point => { const q = i / 60; const w = sin(q * Math.PI) ** 0.5 * 9; const p = q * r * 0.42 - t * 7; return [a[0] + dx * q + (-dy / r) * sin(p) * w + (dx / r) * cos(p) * w * 0.7, a[1] + dy * q + (dx / r) * sin(p) * w + (dy / r) * cos(p) * w * 0.7]; }), color, 3);
}
const third = (n: number) => (n % 3 ? `${n > 0 ? "+" : "−"}${abs(n)}/3` : n ? `${n > 0 ? "+" : "−"}${abs(n / 3)}` : "0");

export default {
  1: {
    law: "E_\\gamma \\ge 2mc^2",
    what: "Если у гамма-кванта хватает энергии, рядом с ядром он превращается в пару: частицу и античастицу. Масса у них одинаковая, а заряды разные, и магнит закручивает их в разные стороны. Встретившись с веществом, античастица исчезает вместе с ним во вспышке.",
    use: "Позитроны ищут опухоли: в томографе ПЭТ они гибнут в теле, а две вспышки точно показывают место.",
    tries: [
      ["Не хватает", [0.8, 0, 50], "Квант несёт 0,82 МэВ, а нужно хотя бы 1,02. Он пролетел мимо."],
      ["Электрон и позитрон", [3, 0, 50], "Родились двое. Дорожки закрутились в разные стороны."],
      ["Протон и антипротон", [1.3, 1, 50], "Протон тяжелее в 1836 раз, и энергии нужно почти две тысячи МэВ."],
    ],
    knobs: [["Энергия кванта", "порогов", 0.1, 5, 0.05, 4], ["Пара", ["Электрон и позитрон", "Протон и антипротон"], 0], ["Магнитное поле", "%", 5, 100, 5, 50]],
    draw(g, [part, heavy, B], t) {
      const m = heavy ? 938.3 : 0.511;
      const E = part * 2 * m;
      const extra = E - 2 * m;
      const [X, Y] = [330, 300];
      list(48, (i) => { const [x, y] = [70 + (i % 8) * 100, 60 + floor(i / 8) * 96]; g.ring(x, y, 8, fade(green, 0.2 + B / 300), 2); g.disc(x, y, 2.5, fade(green, 0.2 + B / 200)); });
      nucleus(g, X, Y + 34, 26, 30, 7, t);
      const q = mod(t, 5);
      if (q < 1.1 || extra < 0) { const x = X + (q - 1.1) * 300; if (x < 1040) photon(g, x, Y - 20, 1, 0, violet, heavy ? 8 : 14, 90, 5); }
      else {
        const s = q - 1.1;
        g.shine(X, Y - 20, 140, gold, clamp(1 - s * 2));
        // The momentum gives the size of the circle.
        const p = sqrt(max(0, (extra / 2) ** 2 + extra * m));
        const R = clamp((heavy ? p / 12 : p * 28) * (50 / B), 14, 900);
        const long = 250 * min(s, 2.9);
        [1, -1].forEach((side) => {
          const path = list(90, (i): Point => { const a = ((i / 89) * long) / R; const k = 1 - 0.13 * a / tau; const r = R * max(0.3, k); return [X + sin(a) * r, Y - 20 - side * (R - cos(a) * r)]; });
          const color = side > 0 ? blue : red;
          g.line(path, fade(color, 0.35), 9);
          g.line(path, color, 3, [3, 7]);
          const end = path.at(-1)!;
          if (side < 0 && s > 2.9) {
            const d = (s - 2.9) * 460;
            g.shine(...end, 150, gold, clamp(1 - (s - 2.9) * 1.6));
            for (const w of [-1, 1]) photon(g, end[0] + w * d * 0.8, end[1] - w * d * 0.6, w * 0.8, -w * 0.6, violet, 13, 70, 5);
          } else g.ball(...end, heavy ? 16 : 11, color, side > 0 ? (heavy ? "−" : "−") : "+");
        });
      }
      g.box(885, 300, 190, 460, "#0c151c", 0, "", 14);
      g.text("энергия кванта", 885, 100, white, 16);
      const h = clamp(part / 5) * 300;
      g.box(885, 460 - h / 2, 60, h, extra >= 0 ? violet : "#6b5a7a", 0, "", 6);
      g.line([[830, 460 - 60], [940, 460 - 60]], gold, 4, [8, 6]);
      g.text("2mc²", 945, 378, gold, 18);
      g.text(extra >= 0 ? "хватает" : "мало", 885, 490, extra >= 0 ? green : red, 22);
      return [["Энергия кванта", show(E, "МэВ")], ["Нужно на пару", show(2 * m, "МэВ")], ["Осталось на движение", extra >= 0 ? show(extra, "МэВ") : "пара не родится"], ["Заряд до и после", "0 = (−1) + (+1)"]];
    },
  },
  2: {
    law: "n \\to p + e^- + \\bar\\nu",
    what: "Нейтрино почти ни с чем не сталкивается. Сквозь твой ноготь каждую секунду их пролетает 60 миллиардов, и ничего не происходит. Чтобы поймать хоть несколько, строят бак с тысячами тонн чистой воды и ждут слабое кольцо синего света.",
    use: "Нейтрино приходят прямо из центра Солнца и рассказывают, что там сейчас. А от взрыва сверхновой они прилетают раньше света.",
    tries: [
      ["Солнце", [0, 50], "Миллиарды миллиардов насквозь, и всего несколько вспышек в день."],
      ["Маленький бак", [0, 1], "Тысяча тонн воды, и поймать не удаётся почти никого."],
      ["Сверхновая", [1, 50], "Звезда взорвалась в нашей галактике, и за секунды тысячи вспышек."],
    ],
    knobs: [["Откуда", ["Солнце", "Сверхновая"], 0], ["Воды в баке", "тыс. тонн", 1, 100, 1, 50]],
    view: [0.5, 0.2],
    make: () => ({ rings: [] as { a: number; y: number; t: number }[], n: 0, late: 0 }),
    draw(g, [nova, tons], t, s) {
      g.mid = [360, 300];
      const k = 0.55 + 0.45 * (tons / 100) ** (1 / 3);
      const [R, H] = [210 * k, 210 * k];
      const day = nova ? 0 : tons * 0.6;
      const rate = nova ? 1.4 * (tons / 50) + 0.4 : day / 24;
      s.late += g.dt * rate;
      if (s.late > 1) { s.late = 0; s.n++; s.rings.push({ a: Math.random() * tau, y: (Math.random() - 0.5) * H, t: 0 }); }
      for (const r of s.rings) r.t += g.dt;
      s.rings = s.rings.filter((r: { t: number }) => r.t < 1.7);
      // Lamps on the wall of the tank, a cone of light draws a ring on them.
      list(11, (j) => list(38, (i) => {
        const a = (i / 38) * tau;
        const y = -H + (j / 10) * 2 * H;
        const p: Solid = [cos(a) * R, y, sin(a) * R];
        let on = 0;
        for (const r of s.rings) { let d = mod(a - r.a + Math.PI, tau) - Math.PI; d *= R; const far = hypot(d, y - r.y); on = max(on, clamp(1 - abs(far - 70 * k) / 22) * clamp(r.t * 6) * clamp(1.7 - r.t)); }
        g.put(p, (x, y, q) => { g.disc(x, y, 7.5 * k * q, on > 0.05 ? blend("#4a4020", "#7fe6ff", on) : "#5a4d22"); if (on > 0.3) g.shine(x, y, 24, "#5fd8ff", on); });
      }));
      const rim = (y: number) => list(41, (i): Solid => [cos((i / 40) * tau) * (R + 8), y, sin((i / 40) * tau) * (R + 8)]);
      g.wire(rim(-H - 12), steel, 5);
      g.wire(rim(H + 12), steel, 5);
      for (const r of s.rings) if (r.t < 0.9) {
        const to: Solid = [cos(r.a) * R, r.y, sin(r.a) * R];
        g.rod([0, r.y * 0.3, 0], [to[0] * 0.55, mix(r.y * 0.3, r.y, 0.55), to[2] * 0.55], gold, 5);
        g.put([0, r.y * 0.3, 0], (x, y) => g.shine(x, y, 60, "#5fd8ff", 1 - r.t));
      }
      g.flush();
      g.area([g.flat([-R, -H, 0]), g.flat([R, -H, 0]), g.flat([R, H, 0]), g.flat([-R, H, 0])], fade(water, 0.12));
      // The ghosts fly through everything.
      list(nova ? 60 : 34, (i) => { const y = 20 + chance(i) * 560; const x = mod(chance(i + 60) * 1000 + t * (560 + chance(i + 7) * 200), 1100) - 50; g.line([[x - 46, y - 10], [x, y]], fade(violet, 0.55), 2); g.disc(x, y, 2.6, "#d9c4ff"); });
      if (nova) { g.shine(860, 120, 150 + sin(t * 3) * 14, "#ffd0f0"); g.disc(860, 120, 14, white); list(8, (i) => g.line([[860, 120], [860 + cos((i * tau) / 8) * 100, 120 + sin((i * tau) / 8) * 100]], "#ffe0ff50", 3)); }
      else { g.shine(860, 120, 150, gold); g.disc(860, 120, 58, "#ffe08a"); }
      g.text(nova ? "сверхновая" : "Солнце", 860, 240, white, 20);
      g.text(String(s.n), 860, 370, "#7fe6ff", 52);
      g.text("поймано", 860, 414, white, 18);
      g.text(nova ? "идёт обычное время" : "здесь час идёт секунду", 860, 446, "#a9bfb4", 15);
      return [["Сквозь 1 см² в секунду", nova ? "до 1000 миллиардов" : "60 миллиардов"], ["Ловится", nova ? show(10000 * (tons / 50), "за взрыв") : show(day, "в день")], ["Чтобы остановить половину", "свинец толщиной в световой год"]];
    },
  },
  3: {
    law: "\\text{сильное} : \\text{эл.-магн.} : \\text{слабое} : \\text{гравитация} = 1 : 10^{-2} : 10^{-6} : 10^{-39}",
    what: "Все силы в мире сводятся к четырём. Частицы действуют друг на друга, перебрасываясь переносчиками. Кварки держит глюон, заряды – фотон, слабое взаимодействие меняет сорт частиц, а гравитация притягивает всё, но слабее всех.",
    use: "Трение, упругость, химия и свет – это всё электромагнетизм. Без слабого не горело бы Солнце, без сильного не было бы ядер.",
    tries: [
      ["Сильное", [0, 50], "Растяни кварки: сила не слабеет, как у резинки. Поэтому одиночный кварк не найти."],
      ["Слабое", [2, 50], "Нейтрон превратился в протон: один кварк сменил сорт."],
      ["Гравитация", [3, 50], "Самая слабая, но её не заслонить, и она правит планетами."],
    ],
    knobs: [["Взаимодействие", ["Сильное", "Электромагнитное", "Слабое", "Гравитация"], 0], ["Расстояние", "%", 10, 100, 5, 40]],
    draw(g, [k, far], t) {
      const [X, Y] = [350, 230];
      const d = 60 + far * 1.9;
      const name = ["глюон", "фотон", "W-бозон", "гравитон (не найден)"][k];
      const color = [gold, violet, orange, green][k];
      const F = k === 0 ? 1 : (30 / (30 + far)) ** 2 * 1.9;
      if (k === 0) {
        const p = list(3, (i): Point => { const a = t * 0.5 + (i * tau) / 3; return [X + cos(a) * d * 0.72, Y + sin(a) * d * 0.72]; });
        p.forEach((a, i) => glue(g, a, p[(i + 1) % 3], t));
        p.forEach((a, i) => { g.shine(...a, 50, colors[i], 0.6); g.ball(...a, 24, colors[i], i ? (i === 1 ? "u" : "d") : "u"); });
      } else if (k === 1) {
        const push = 6 * abs(sin(t * 2.4));
        [-1, 1].forEach((s) => { g.shine(X + s * (d + push), Y, 70, blue, 0.6); g.ball(X + s * (d + push), Y, 28, blue, "−"); g.arrow(X + s * (d + 44 + push), Y, s * 90 * F, 0, blue, "", 7); });
        const q = mod(t * 0.8, 2);
        const s = q < 1 ? 1 : -1;
        photon(g, X + s * mix(-d + 30, d - 30, mod(q, 1)), Y, s, 0, violet, 15, 60, 5);
      } else if (k === 2) {
        const q = mod(t, 5);
        const done = q > 1.7;
        const p = list(3, (i): Point => [X - 90 + cos(t * 0.8 + (i * tau) / 3) * 44, Y + sin(t * 0.8 + (i * tau) / 3) * 44]);
        g.disc(X - 90, Y, 88, fade(done ? proton : neutron, 0.3));
        g.ring(X - 90, Y, 88, done ? proton : neutron, 4);
        p.forEach((a, i) => glue(g, a, p[(i + 1) % 3], t, "#ffd23d70"));
        p.forEach((a, i) => g.ball(...a, 21, i === 0 ? (done ? red : blue) : i === 1 ? blue : red, i === 0 ? (done ? "u" : "d") : i === 1 ? "d" : "u"));
        if (done) {
          const s = q - 1.7;
          if (s < 0.6) { g.shine(...p[0], 80, orange, 1 - s); const x = mix(p[0][0], X + 130, s / 0.6); g.line([p[0], [x, Y - 60 * (s / 0.6)]], orange, 5, [9, 7]); g.ball(x, Y - 60 * (s / 0.6), 26, orange, "W"); }
          else { const v = s - 0.6; g.ball(X + 130 + v * 120, Y - 60 - v * 60, 16, blue, "−"); g.text("e", X + 130 + v * 120, Y - 92 - v * 60, white, 18); g.ball(X + 130 + v * 130, Y - 40 + v * 60, 9, violet); g.text("ν", X + 130 + v * 130, Y - 16 + v * 60, white, 18); }
        }
        g.text(done ? "протон" : "нейтрон", X - 90, Y + 116, done ? proton : neutron, 22);
      } else {
        const a = t * 1.6 * (60 / d) ** 1.5 * 2;
        g.ring(X, Y, d, "#ffffff30", 2);
        g.shine(X, Y, 110, gold, 0.7);
        g.ball(X, Y, 46, gold);
        const p: Point = [X + cos(a) * d, Y + sin(a) * d];
        planet(g, p[0], p[1], 17, blue);
        g.arrow(p[0], p[1], -cos(a) * 90 * F, -sin(a) * 90 * F, green, "", 6);
      }
      g.text(`переносчик: ${name}`, X, 432, color, 20);
      // Strength on a scale of powers.
      ["сильное", "эл.-магн.", "слабое", "гравитация"].forEach((n, i) => {
        const power = [0, -2, -6, -39][i];
        const h = 330 * (1 + power / 42);
        const x = 715 + i * 72;
        g.box(x, 60 + 165, 46, 330, "#0a1014", 0, "", 6);
        g.box(x, 390 - h / 2, 46, h, i === k ? color : "#46525c", 0, "", 6);
        g.text(i ? `10${["", "⁻²", "⁻⁶", "⁻³⁹"][i]}` : "1", x, 416, i === k ? white : "#8a9a94", 18);
        g.text(n, x, 446 + (i % 2) * 22, i === k ? white : "#8a9a94", 14);
      });
      g.graph({ at: [80, 480, 560, 80], x: [10, 100, "расстояние"], y: [0, 1.2, "сила"], lines: [[(q) => (k === 0 ? 1 : k === 2 ? (q < 14 ? 1 : 0) : (30 / (30 + q)) ** 2 * 1.9), color]], dots: [[far, k === 2 ? 0 : min(1.2, F), color]] });
      return [["Переносчик", name], ["Как далеко действует", ["внутри ядра, 10⁻¹⁵ м", "без предела", "10⁻¹⁸ м", "без предела"][k]], ["На кого", ["на кварки", "на всё с зарядом", "на все частицы", "на всё, что есть"][k]]];
    },
  },
  4: {
    law: "p = uud, \\qquad n = udd",
    what: "Протон и нейтрон – не последние кирпичики, внутри них по три кварка. У кварков дробный заряд: у u плюс две трети, у d минус одна треть. Собери свою частицу и посмотри, какой у неё получится заряд.",
    use: "Всё вокруг собрано из трёх деталей: кварков u и d и электрона. Остальные рождаются только в ускорителях и космосе.",
    tries: [
      ["Протон", [0, 0, 1], "Две трети, ещё две трети минус одна треть: заряд +1."],
      ["Нейтрон", [0, 1, 1], "Две трети минус две трети: ноль."],
      ["Странная", [0, 1, 2], "Со странным кварком s получается лямбда-частица. Она живёт доли миллиардной секунды."],
    ],
    knobs: [["Первый кварк", ["u", "d", "s"], 0], ["Второй", ["u", "d", "s"], 0], ["Третий", ["u", "d", "s"], 1]],
    draw(g, [a, b, c], t) {
      const pick = [a, b, c];
      const count = [0, 1, 2].map((q) => pick.filter((x) => x === q).length);
      const charge = count[0] * 2 - count[1] - count[2];
      const key = count.join("");
      const [name, mass, life] = ({ "300": ["дельта Δ⁺⁺", 1232, "10⁻²³ с"], "210": ["протон", 938, "вечно"], "120": ["нейтрон", 940, "15 минут вне ядра"], "030": ["дельта Δ⁻", 1232, "10⁻²³ с"], "201": ["сигма Σ⁺", 1189, "10⁻¹⁰ с"], "111": ["лямбда Λ", 1116, "10⁻¹⁰ с"], "021": ["сигма Σ⁻", 1197, "10⁻¹⁰ с"], "102": ["кси Ξ⁰", 1315, "10⁻¹⁰ с"], "012": ["кси Ξ⁻", 1322, "10⁻¹⁰ с"], "003": ["омега Ω⁻", 1672, "10⁻¹⁰ с"] } as Record<string, [string, number, string]>)[key];
      const [X, Y, R] = [270, 250, 180];
      const { c: x } = g;
      const body = x.createRadialGradient(X - 50, Y - 60, 10, X, Y, R);
      const tint = charge > 0 ? proton : charge < 0 ? blue : neutron;
      body.addColorStop(0, fade(tint, 0.5));
      body.addColorStop(1, fade(tint, 0.14));
      g.disc(X, Y, R, "#0000");
      x.fillStyle = body;
      x.fill();
      g.ring(X, Y, R, fade(tint, 0.8), 4);
      const p = pick.map((_, i): Point => { const w = t * 0.9 + (i * tau) / 3; const r = 92 + sin(t * 2.3 + i * 2) * 16; return [X + cos(w) * r, Y + sin(w) * r]; });
      p.forEach((q, i) => glue(g, q, p[(i + 1) % 3], t));
      p.forEach((q, i) => { g.shine(...q, 70, colors[i], 0.6); g.ball(...q, 36, colors[i], ["u", "d", "s"][pick[i]]); });
      g.text(name, X, 480, white, 32);
      g.text(pick.map((q) => (q ? "−1/3" : "+2/3")).join("  "), X, 525, "#a9bfb4", 21);
      g.text(`заряд ${third(charge)}`, X, 562, tint, 24);
      // The table of the smallest things.
      const cells: [string, string, string][] = [["u", "верхний", red], ["c", "очаров.", "#7a4038"], ["t", "истинный", "#7a4038"], ["d", "нижний", blue], ["s", "странный", violet], ["b", "прелест.", "#2f4a66"], ["e", "электрон", green], ["μ", "мюон", "#2f6a48"], ["τ", "тау", "#2f6a48"], ["ν", "нейтрино", gold], ["ν", "мюонное", "#70602a"], ["ν", "тау", "#70602a"]];
      cells.forEach(([sign, word, color], i) => {
        const [cx, cy] = [640 + (i % 3) * 122, 100 + floor(i / 3) * 112];
        const used = (i === 0 && count[0]) || (i === 3 && count[1]) || (i === 4 && count[2]);
        if (used) g.shine(cx, cy, 90, color, 0.7);
        g.box(cx, cy, 108, 98, used ? color : blend(color, "#0c151c", 0.62), 0, "", 12);
        g.text(sign, cx, cy - 10, white, 34);
        g.text(word, cx, cy + 32, white, 14);
      });
      g.text("кварки", 540, 156, white, 17);
      g.text("лептоны", 536, 380, white, 17);
      g.text("наш мир", 640, 516, green, 17);
      g.text("живут миг", 823, 516, "#a9bfb4", 17);
      return [["Частица", name], ["Заряд", third(charge)], ["Масса", show(mass, "МэВ")], ["Живёт", life]];
    },
  },
  5: {
    law: "\\nu = \\frac{qB}{2\\pi m}, \\qquad E = mc^2",
    what: "В циклотроне магнит водит протон по кругу, а электрическое поле подталкивает его в щели дважды за оборот. Круги растут, а время оборота нет. В коллайдере два пучка летят навстречу, и из энергии удара рождаются новые частицы.",
    use: "Циклотроны в больницах делают лекарства для томографов. А Большой адронный коллайдер в 2012 году нашёл бозон Хиггса.",
    tries: [
      ["Сильнее толчок", [0, 1.5, 90], "За каждый проход щели энергии больше, витков до выхода меньше."],
      ["Сильнее магнит", [0, 2, 50], "Магнит держит крепче, и на том же радиусе энергия больше."],
      ["Коллайдер", [1, 1.5, 50], "Два протона столкнулись, и во все стороны брызнули новые частицы."],
    ],
    knobs: [["Ускоритель", ["Циклотрон", "Коллайдер"], 0], ["Магнитное поле", "Тл", 0.5, 2, 0.1, 1.5], ["Напряжение", "кВ", 10, 100, 5, 50]],
    make: () => ({ a: 0, E: 0.1, old: [] as Point[], out: 0, burst: 0, seed: 1, n: 1 }),
    draw(g, [kind, B, U], t, s) {
      if (kind) {
        const [X, Y] = [400, 290];
        const q = mod(t, 4);
        if (q < s.burst) { s.seed += 97; s.n++; }
        s.burst = q;
        g.ring(X, Y, 262, "#39444e", 34);
        g.ring(X, Y, 262, "#9fb4c4", 3, [16, 14]);
        for (const r of [90, 150, 205]) g.ring(X, Y, r, "#ffffff22", 10);
        g.line([[0, Y], [800, Y]], "#56626c", 14);
        if (q < 1) for (const d of [-1, 1]) { const x = X + d * (1 - q) * 420; g.line([[x + d * 90, Y], [x, Y]], fade(d > 0 ? red : blue, 0.6), 5); nucleus(g, x, Y, 1, 0, 11, t); }
        else {
          const u = q - 1;
          g.shine(X, Y, 240, gold, clamp(1 - u * 1.8));
          const n = 26;
          list(n, (i) => {
            const c = (j: number) => chance(s.seed + i * 5 + j);
            const a = c(0) * tau;
            const long = (90 + c(1) * 190) * clamp(u * 2.4);
            const bend = ((c(2) - 0.5) * 0.02 * B) / (0.4 + c(3));
            let [x, y, w] = [X, Y, a];
            const path: Point[] = [[x, y]];
            for (let d = 0; d < long; d += 8) { w += bend * 8; x += cos(w) * 8; y += sin(w) * 8; path.push([x, y]); }
            g.line(path, fade([red, blue, green, gold, violet, orange][i % 6], clamp(3.2 - u)), 2 + c(4) * 3);
            if (c(3) > 0.6 && u > 0.4) g.box(...path.at(-1)!, 26, 16, fade(gold, clamp(3 - u)), w, "", 2);
          });
        }
        g.text("6,8 ТэВ", 880, 130, gold, 30);
        g.text("на каждый протон", 880, 168, white, 17);
        g.text(String(s.n), 880, 300, green, 46);
        g.text("столкновений", 880, 344, white, 17);
        g.text("на самом деле – миллиард в секунду", 400, 582, "#a9bfb4", 16);
        return [["Энергия удара", "13 600 000 МэВ"], ["Скорость протонов", "0,99999999 скорости света"], ["Откуда новые частицы", "энергия стала массой"]];
      }
      const [X, Y, top] = [370, 300, 245];
      // The radius of the real machine is half a metre.
      const most = ((1.602e-19 * B * 0.5) ** 2 / (2 * 1.6726e-27) / 1.602e-13);
      const gain = U / 1000;
      const { c } = g;
      for (const d of [-1, 1]) {
        c.beginPath();
        c.arc(X + d * 14, Y, top + 18, d > 0 ? -tau / 4 : tau / 4, d > 0 ? tau / 4 : (3 * tau) / 4);
        c.closePath();
        c.fillStyle = "#c98a4a40";
        c.fill();
        c.strokeStyle = "#e8b27a";
        c.lineWidth = 5;
        c.stroke();
      }
      list(40, (i) => { const [x, y] = [X - 220 + (i % 8) * 63, Y - 160 + floor(i / 8) * 80]; if (hypot(x - X, y - Y) < top) { g.ring(x, y, 6, fade(green, 0.15 + B / 5), 2); g.disc(x, y, 2, fade(green, 0.2 + B / 5)); } });
      const turn = B * 3.4;
      const old = s.a;
      if (!s.out) {
        s.a += turn * g.dt;
        // Half a turn is one jump through the gap.
        const jumps = floor(s.a / Math.PI) - floor(old / Math.PI);
        // A real machine needs hundreds of turns, here every push counts for several.
        s.E += jumps * gain * (8 + most * 0.6);
        const r = min(1, sqrt(s.E / most)) * top;
        s.old.push([X + sin(s.a) * r, Y - cos(s.a) * r]);
        if (s.old.length > 900) s.old.shift();
        if (s.E >= most) s.out = 0.001;
      } else {
        s.out += g.dt;
        const last = s.old.at(-1)!;
        const a = s.a;
        if (s.out < 1.2) s.old.push([last[0] + cos(a) * 620 * g.dt, last[1] + sin(a) * 620 * g.dt]);
        if (s.out > 2.4) { s.out = 0; s.E = 0.1; s.a = 0; s.old = []; s.n++; }
      }
      const sign = sin(s.a) > 0 ? 1 : -1;
      g.shine(X, Y, 60, sign > 0 ? red : blue, 0.5);
      list(5, (i) => g.arrow(X - sign * 13, Y - 200 + i * 100, sign * 26, 0, gold, "", 4));
      if (s.old.length > 1) g.line(s.old, fade(gold, 0.75), 3);
      const p: Point | undefined = s.old.at(-1);
      if (p) { g.shine(...p, 44, red); g.ball(...p, 11, red, "+"); }
      g.meter(850, 150, 82, clamp(s.E / most), show(min(s.E, most), "МэВ"), gold);
      const v = sqrt((2 * min(s.E, most)) / 938.3) * 299792;
      g.graph({ at: [745, 330, 210, 160], x: [0.5, 2, "B, Тл"], y: [0, 50, "МэВ на выходе"], lines: [[(b) => (1.602e-19 * b * 0.5) ** 2 / (2 * 1.6726e-27) / 1.602e-13, green]], dots: [[B, most, green]] });
      return [["Энергия на выходе", show(most, "МэВ")], ["Скорость сейчас", show(v, "км/с")], ["Оборотов нужно", show(Math.ceil(most / (2 * gain)))], ["Оборотов в секунду", show((1.602e-19 * B) / (tau * 1.6726e-27) / 1e6, "млн")]];
    },
  },
} as Scenes;
