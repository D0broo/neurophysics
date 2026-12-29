import { abs, asin, atan2, blend, clamp, cos, fade, gold, green, hypot, light, list, max, min, mod, orange, rad, red, show, sin, sqrt, tan, tau, white, type Pen, type Point, type Scenes } from "../kit";
import { bend, bounceOff, unit } from "../optics";
import { eye } from "../shapes";

const media: [string, number, string][] = [["вода", 1.33, "#2f86d8"], ["стекло", 1.5, "#7fd4c8"], ["алмаз", 2.42, "#b8d8ff"]];
const names = ["Вода", "Стекло", "Алмаз"];
const slab = (g: Pen, points: Point[], color: string) => g.area(points, fade(color, 0.32), fade(white, 0.75), 3);
// How much light is reflected, for the mean of both polarizations.
export function mirrored(a: number, n: number) {
  const s = sin(a) / n;
  if (s >= 1) return 1;
  const [p, q] = [cos(a), sqrt(1 - s * s)];
  return (((p - n * q) / (p + n * q)) ** 2 + ((n * p - q) / (n * p + q)) ** 2) / 2;
}

export default {
  1: {
    law: "\\frac{\\sin\\alpha}{\\sin\\gamma} = n",
    what: "На границе свет меняет направление. В воде он медленнее, и луч прижимается к перпендикуляру. Как тележка, которая одним колесом въехала в песок. Часть света всегда отражается.",
    use: "Из-за этого ложка в чае кажется сломанной, а рыба в воде не там, где видна. На преломлении работают все линзы.",
    tries: [
      ["Прямо вниз", [0, 0], "Луч идёт по перпендикуляру: он тормозит, но не поворачивает."],
      ["Полого в воду", [80, 0], "Угол падения 80°, а в воде всего 48°. Отражается уже больше трети света."],
      ["В алмаз", [60, 2], "Алмаз преломляет сильнее всех: из 60° получился 21°."],
    ],
    knobs: [["Угол падения", "°", 0, 88, 1, 50], ["Среда", names, 0]],
    draw(g, [deg, i], t) {
      const [name, n, color] = media[i];
      const a = deg * rad;
      const b = asin(sin(a) / n);
      const [x, y, r] = [430, 290, 262];
      slab(g, [[0, y], [1000, y], [1000, 620], [0, 620]], color);
      const R = mirrored(a, n);
      const from: Point = [x - sin(a) * r, y - cos(a) * r];
      // The fronts of the wave get closer together in the medium.
      const gap = 34;
      const front = (d: number, dir: Point, w: number, x0: number) => { const [cx, cy] = [x0 + dir[0] * d, y + dir[1] * d]; g.line([[cx - dir[1] * w, cy + dir[0] * w], [cx + dir[1] * w, cy - dir[0] * w]], "#ffffff70", 3); };
      const move = mod(t * 40, gap);
      list(9, (i) => front(-(i + 1) * gap + move, [sin(a), cos(a)], 24, x));
      list(8, (i) => front(((i + move / gap) * gap) / n, [sin(b), cos(b)], (24 * cos(b)) / max(0.2, cos(a)) > 60 ? 60 : (24 * cos(b)) / max(0.2, cos(a)), x));
      g.ray([from, [x, y]], red, 6);
      g.ray([[x, y], [x + sin(b) * r, y + cos(b) * r]], blend("#401410", red, sqrt(1 - R)), 6);
      g.ray([[x, y], [x + sin(a) * r, y - cos(a) * r]], fade(red, max(0.15, sqrt(R))), 1 + 5 * sqrt(R));
      g.line([[x, 20], [x, 580]], "#ffffff80", 2, [10, 8]);
      if (deg > 3) { g.angle(x, y, 96, -tau / 4 - a, -tau / 4, "α", green); g.angle(x, y, 96, tau / 4 - b, tau / 4, "γ", gold); }
      g.ball(...from, 18, red);
      g.grab(...from, (px, py) => ({ 0: abs(atan2(x - px, y - py) / rad) }), 26);
      g.text("воздух", 70, y - 26, white, 20);
      g.text(name, 70, y + 32, white, 20);
      g.graph({ at: [725, 390, 230, 150], x: [0, 90, "α"], y: [0, 60, "γ"], lines: [[(d) => asin(sin(d * rad) / n) / rad, gold]], dots: [[deg, b / rad, gold]] });
      return [["Угол преломления", show(b / rad, "°")], ["Скорость в среде", show(299792 / n, "км/с")], ["Отразилось", `${show(Math.round(R * 1000) / 10)} %`]];
    },
  },
  2: {
    law: "n = \\frac{c}{v}, \\qquad h' = \\frac{h}{n}",
    what: "Показатель преломления говорит, во сколько раз свет в веществе медленнее, чем в пустоте. Сверху бегут две вспышки: одна по воздуху, другая сквозь брусок. А внизу следствие: монета на дне кажется ближе, чем она есть.",
    use: "Поэтому речка всегда глубже, чем кажется. А по показателю преломления узнают сахар в соке и поддельные камни.",
    tries: [
      ["Вода", [0, 2], "Свет медленнее в 1,33 раза. Два метра глубины кажутся полутора."],
      ["Стекло", [1, 2], "В полтора раза медленнее: 200 000 км/с."],
      ["Алмаз", [2, 2], "Свет почти в 2,5 раза медленнее, вспышка сильно отстала."],
    ],
    knobs: [["Вещество", names, 0], ["Глубина", "м", 0.5, 3, 0.1, 2]],
    draw(g, [i, h], t) {
      const [name, n, color] = media[i];
      const [x1, x2] = [260, 620];
      const p = mod(t * 210, 1000);
      slab(g, [[x1, 92], [x2, 92], [x2, 152], [x1, 152]], color);
      const slow = p < x1 ? p : p < x1 + (x2 - x1) * n ? x1 + (p - x1) / n : x2 + p - x1 - (x2 - x1) * n;
      for (const [y, x, c] of [[50, p, gold], [122, slow, orange]] as const) {
        g.line([[0, y], [1000, y]], "#ffffff20", 2);
        const inside = y > 100 && x > x1 && x < x2;
        list(6, (k) => { const q = x - (k * 14) / (inside ? n : 1); if (q > 0) g.disc(q, y, 9 - k, fade(c, 1 - k / 6)); });
        g.shine(x, y, 40, c);
      }
      g.text(name, (x1 + x2) / 2, 168, white, 18);
      if (slow < p - 4 && p < 1000) g.span(slow, 86, p, 86, "");
      // The coin on the bottom and the coin that the eye sees.
      const [top, k] = [330, 78];
      const X = 330;
      const bottom = top + h * k;
      slab(g, [[60, top], [760, top], [760, bottom + 8], [60, bottom + 8]], color);
      g.box(410, bottom + 14, 700, 14, "#8a7a55", 0, "", 0);
      const seen = top + (h * k) / n;
      for (const b of [0.2, 0.28]) {
        const s = X + tan(b) * h * k;
        const a = asin(min(0.99, sin(b) * n));
        const up = 118;
        g.ray([[X, bottom - 4], [s, top], [s + tan(a) * up, top - up]], gold, 3);
        g.line([[s, top], [X + 6, seen]], fade(gold, 0.6), 2, [7, 7]);
      }
      eye(g, X + tan(0.24) * h * k + tan(asin(min(0.99, sin(0.24) * n))) * 118, 204, 0.9, -1);
      const coin = (y: number, a: number) => { g.disc(X, y, 36, fade("#a5701a", a), 11); g.disc(X, y - 5, 36, fade(gold, a), 11); };
      coin(bottom, 1);
      coin(seen, 0.45);
      g.span(100, top, 100, bottom, show(h, "м"), white, -46);
      g.span(700, top, 700, seen, show(h / n, "м"), gold, 40);
      g.text("кажется", 700, seen + 24, gold, 17);
      return [["Показатель", show(n)], ["Скорость света", show(299792 / n, "км/с")], ["Кажется глубиной", show(h / n, "м")]];
    },
  },
  3: {
    law: "\\sin\\alpha_0 = \\frac{1}{n}",
    what: "Фонарик под водой светит вверх. Чем больше наклон, тем сильнее вышедший луч прижимается к поверхности. После предельного угла выйти некуда, и вода становится идеальным зеркалом: отражается весь свет до последнего фотона.",
    use: "Свет внутри стекловолокна отражается миллионы раз и приносит интернет через океан. Поэтому же сверкает огранённый алмаз.",
    tries: [
      ["Почти предел", [48, 0, 0], "Для воды предельный угол 48,8°. Луч идёт вдоль самой поверхности."],
      ["Полное отражение", [60, 0, 0], "Ни капли света не вышло наружу."],
      ["Световод", [60, 1, 1], "Луч скачет от стенки к стенке и не может выйти, даже если волокно согнуто."],
    ],
    knobs: [["Угол", "°", 0, 88, 1, 35], ["Среда", names, 0], ["Опыт", ["Фонарик", "Световод"], 0]],
    draw(g, [deg, i, fibre], t) {
      const [name, n, color] = media[i];
      const a = deg * rad;
      const edge = asin(1 / n);
      if (fibre) {
        // A bent rod: a ray is traced from wall to wall.
        const mid = (x: number) => 300 + 130 * sin(x / 170 + 0.5);
        const w = 44;
        const side = (s: number) => list(101, (i): Point => { const x = i * 10; const q = (130 / 170) * cos(x / 170 + 0.5); const u = unit(-q, 1); return [x + u[0] * w * s, mid(x) + u[1] * w * s]; });
        g.area([...side(-1), ...side(1).reverse()], fade(color, 0.3), "", 0);
        g.line(side(-1), white, 3);
        g.line(side(1), white, 3);
        const slope = atan2((130 / 170) * cos(0.5), 1);
        let p: Point = [0, mid(0)];
        let d: Point = [cos(slope + tau / 4 - a), sin(slope + tau / 4 - a)];
        const path: Point[] = [p];
        let power = 1;
        let hits = 0;
        const off = (q: Point) => { const s = (130 / 170) * cos(q[0] / 170 + 0.5); return (q[1] - mid(q[0])) / hypot(1, s); };
        for (let k = 0; k < 4000 && p[0] < 1000 && p[0] > -5; k++) {
          const next: Point = [p[0] + d[0] * 1.5, p[1] + d[1] * 1.5];
          const o = off(next);
          if (abs(o) > w) {
            const s = (130 / 170) * cos(p[0] / 170 + 0.5);
            const u = unit(-s, 1);
            const fall = Math.acos(clamp(abs(d[0] * u[0] + d[1] * u[1])));
            const R = fall > edge ? 1 : mirrored(asin(min(1, n * sin(fall))), n);
            if (R < 1) { const out = bend(d, u, 1 / n); if (out) g.ray([p, [p[0] + out[0] * 220, p[1] + out[1] * 220]], fade(orange, sqrt(power * (1 - R))), 4); }
            power *= R;
            hits++;
            path.push(p);
            d = bounceOff(d, u);
            if (power < 0.01) break;
          } else p = next;
        }
        path.push(p);
        path.slice(1).forEach((q, i) => g.ray([path[i], q], power > 0.5 || i < 2 ? red : fade(red, 0.4), 4, false));
        const all = path.slice(1).reduce((s, q, i) => s + hypot(q[0] - path[i][0], q[1] - path[i][1]), 0);
        let left = mod(t * 260, all);
        for (let i = 1; i < path.length; i++) { const l = hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]); if (left < l) { const q = left / l; g.shine(path[i - 1][0] + (path[i][0] - path[i - 1][0]) * q, path[i - 1][1] + (path[i][1] - path[i - 1][1]) * q, 44, white); break; } left -= l; }
        return [["Предельный угол", show(edge / rad, "°")], ["Отражений", String(hits)], ["Дошло света", `${show(Math.round(power * 100))} %`]];
      }
      const [x, y, sy] = [500, 270, 460];
      slab(g, [[0, y], [1000, y], [1000, 620], [0, 620]], color);
      const fan = (q: number, strong: number) => {
        const long = 700;
        const X = x + tan(q) * (sy - y);
        const s = n * sin(q);
        const R = abs(s) >= 1 ? 1 : mirrored(asin(abs(s)), n);
        const beam = (p: Point[], k: number) => k > 0.02 && (strong > 0.5 ? g.ray(p, fade(gold, sqrt(k)), 1.5 + 4.5 * sqrt(k)) : g.line(p, fade(gold, strong * sqrt(k)), 2));
        beam([[x, sy], [X, y]], 1);
        if (abs(s) < 1) { const b = asin(s); beam([[X, y], [X + sin(b) * long, y - cos(b) * long]], 1 - R); }
        beam([[X, y], [X + sin(q) * long, y + cos(q) * long]], R);
        return R;
      };
      list(17, (i) => fan((i - 8) * 9.4 * rad, 0.22));
      const R = fan(a, 1);
      const ex = tan(edge) * (sy - y);
      for (const s of [-1, 1]) g.line([[x, sy], [x + s * ex, y]], fade(green, 0.8), 2, [8, 7]);
      g.line([[x - ex, y], [x + ex, y]], fade(green, 0.7), 6);
      g.text("окно в небо", x - ex / 2, y - 20, green, 17);
      g.line([[x, sy], [x, y - 60]], "#ffffff60", 2, [8, 8]);
      if (deg > 4) g.angle(x, sy, 80, -tau / 4, -tau / 4 + a, "α", white);
      g.box(x, sy + 22, 34, 44, "#26333d", 0, "", 6);
      g.shine(x, sy, 40, gold);
      g.grab(x + sin(a) * 150, sy - cos(a) * 150, (px, py) => ({ 0: atan2(abs(px - x), sy - py) / rad }), 22);
      g.text(name, 70, y + 32, white, 20);
      return [["Предельный угол", show(edge / rad, "°")], ["Угол снаружи", R === 1 ? "луч не выходит" : show(asin(min(1, n * sin(a))) / rad, "°")], ["Отразилось", `${show(Math.round(R * 100))} %`]];
    },
  },
  4: {
    law: "x = d\\,\\frac{\\sin(\\alpha - \\gamma)}{\\cos\\gamma}",
    what: "Луч преломился на входе и ровно настолько же, но в другую сторону, на выходе. Поэтому он идёт параллельно прежнему, только сдвинут вбок. Чем толще стекло и чем больше угол, тем сильнее сдвиг.",
    use: "Поэтому через окно предметы не искажаются. А фотограф, снимающий сквозь толстое стекло аквариума под углом, видит сдвиг.",
    tries: [
      ["Прямо", [0, 6, 1], "Луч идёт насквозь без сдвига."],
      ["Толстое стекло", [60, 10, 1], "Сдвиг больше 5 см: он растёт вместе с толщиной."],
      ["Тонкое окно", [60, 1, 1], "Сдвиг всего 5 мм, поэтому его и не замечают."],
    ],
    knobs: [["Угол падения", "°", 0, 85, 1, 50], ["Толщина", "см", 1, 12, 0.5, 6], ["Среда", names, 1]],
    draw(g, [deg, d, i]) {
      const [, n, color] = media[i];
      const a = deg * rad;
      const b = asin(sin(a) / n);
      const k = 26;
      const [x, y] = [430, 300 - (d * k) / 2];
      const low = y + d * k;
      slab(g, [[60, y], [940, y], [940, low], [60, low]], color);
      const X = x + tan(b) * d * k;
      const long = 420;
      const u: Point = [sin(a), cos(a)];
      const from: Point = [x - u[0] * (y - 40) / max(0.3, u[1]), max(40, y - (y - 40) * 1)];
      const start: Point = deg > 50 ? [x - u[0] * 380, y - u[1] * 380] : from;
      g.line([[x, y], [x + u[0] * 900, y + u[1] * 900]], "#ffffff70", 3, [9, 8]);
      g.ray([start, [x, y]], red, 6);
      g.ray([[x, y], [X, low]], orange, 6);
      g.ray([[X, low], [X + u[0] * long, low + u[1] * long]], red, 6);
      g.line([[x, y - 90], [x, low + 60]], "#ffffff50", 2, [8, 8]);
      g.line([[X, y - 40], [X, low + 90]], "#ffffff50", 2, [8, 8]);
      const shift = (d * sin(a - b)) / cos(b);
      if (deg > 8) {
        // The distance between the old and the new way, at a right angle to them.
        const p: Point = [X + u[0] * 90, low + u[1] * 90];
        const q: Point = [p[0] + u[1] * shift * k, p[1] - u[0] * shift * k];
        g.span(...p, ...q, show(shift, "см"), green, 30);
        g.angle(x, y, 70, -tau / 4 - a, -tau / 4, "α", green);
        g.angle(X, low, 70, tau / 4 - a, tau / 4, "α", green);
      }
      g.ball(...start, 16, red);
      g.grab(...start, (px, py) => ({ 0: abs(atan2(x - px, y - py) / rad) }), 26);
      return [["Сдвиг луча", show(shift, "см")], ["Угол внутри", show(b / rad, "°")], ["Угол на выходе", `${deg}°`]];
    },
  },
  5: {
    law: "\\delta = \\alpha_1 + \\alpha_2 - \\varphi",
    what: "Грани призмы не параллельны, поэтому второе преломление не отменяет первое, а добавляет. Луч всегда отклоняется к широкой части. Покрути угол: у отклонения есть наименьшее значение, когда луч идёт внутри симметрично.",
    use: "Призмы переворачивают картинку в биноклях и раскладывают свет в спектроскопах.",
    tries: [
      ["Наименьшее отклонение", [49, 60, 1.5], "Луч внутри призмы идёт параллельно основанию. Отклонение 37°, меньше не бывает."],
      ["Тонкая призма", [10, 10, 1.5], "Отклонение около 5°: для тонкой призмы это просто (n − 1)φ."],
      ["Луч заперт", [30, 70, 1.8], "На второй грани полное отражение, и луч наружу не вышел. На этом построены бинокли."],
    ],
    knobs: [["Угол падения", "°", 0, 85, 1, 55], ["Угол призмы", "°", 10, 90, 1, 60], ["Показатель n", "", 1.3, 2.4, 0.05, 1.5]],
    draw(g, [deg, top, n], t) {
      const phi = top * rad;
      const h = min(330, 190 / tan(phi / 2));
      const wide = h * tan(phi / 2);
      const [cx, y0] = [430, 330 - h / 2];
      const A: Point = [cx, y0];
      const B: Point = [cx - wide, y0 + h];
      const C: Point = [cx + wide, y0 + h];
      slab(g, [A, C, B], "#8fe0ff");
      const e = (a: number) => {
        const g1 = asin(sin(a) / n);
        const s = n * sin(phi - g1);
        return { g1, out: abs(s) < 1 ? asin(s) : NaN };
      };
      const a = deg * rad;
      const { g1, out } = e(a);
      // Outer normals of the left and of the right side.
      const n1: Point = [-cos(phi / 2), -sin(phi / 2)];
      const n2: Point = [cos(phi / 2), -sin(phi / 2)];
      const p: Point = [A[0] + (B[0] - A[0]) * 0.52, A[1] + (B[1] - A[1]) * 0.52];
      // The falling ray comes from below the normal.
      const base = atan2(-n1[1], -n1[0]);
      const d: Point = [cos(base - a), sin(base - a)];
      const inside: Point = [cos(base - g1), sin(base - g1)];
      g.ray([[p[0] - d[0] * 300, p[1] - d[1] * 300], p], red, 5);
      g.line([p, [p[0] + d[0] * 620, p[1] + d[1] * 620]], "#ffffff50", 2, [8, 8]);
      const cut = (q: Point, v: Point, M: Point, N: Point): number => {
        const [ex, ey] = [N[0] - M[0], N[1] - M[1]];
        const det = v[0] * ey - v[1] * ex;
        if (abs(det) < 1e-9) return Infinity;
        const k = ((M[0] - q[0]) * ey - (M[1] - q[1]) * ex) / det;
        const s = ((M[0] - q[0]) * v[1] - (M[1] - q[1]) * v[0]) / det;
        return k > 1 && s >= 0 && s <= 1 ? k : Infinity;
      };
      const [kr, kb] = [cut(p, inside, A, C), cut(p, inside, B, C)];
      const k = min(kr, kb);
      const hit: Point = Number.isFinite(k) ? [p[0] + inside[0] * k, p[1] + inside[1] * k] : p;
      g.ray([p, hit], orange, 5);
      const right = kr <= kb;
      const w = bend(inside, right ? n2 : [0, 1], 1 / n);
      if (w) g.ray([hit, [hit[0] + w[0] * 430, hit[1] + w[1] * 430]], red, 5);
      else {
        const back = bounceOff(inside, right ? n2 : [0, 1]);
        const k = min(cut(hit, back, B, C), cut(hit, back, A, B), cut(hit, back, A, C));
        if (Number.isFinite(k)) g.ray([hit, [hit[0] + back[0] * k, hit[1] + back[1] * k]], orange, 4);
        g.text("полное отражение", hit[0] + 90, hit[1] - 24, gold, 18);
      }
      for (const [q, m] of [[p, n1], [hit, n2]] as const) if (right || q === p) g.line([[q[0] + m[0] * 90, q[1] + m[1] * 90], [q[0] - m[0] * 70, q[1] - m[1] * 70]], "#ffffff70", 2, [6, 6]);
      g.text("φ", A[0], A[1] + 46, white, 22);
      g.ball(p[0] - d[0] * 300, p[1] - d[1] * 300, 15, red);
      const delta = right && w ? (a + out - phi) / rad : NaN;
      const dev = (x: number) => { const o = e(x * rad).out; return Number.isNaN(o) ? NaN : x + o / rad - top; };
      const pts = list(86, (x): Point => [x, dev(x)]).filter(([, y]) => !Number.isNaN(y));
      g.graph({ at: [755, 90, 200, 210], x: [0, 90, "α"], y: [0, 90, "δ"], lines: pts.length > 1 ? [[pts, gold]] : [], dots: Number.isNaN(delta) ? [] : [[deg, delta, gold]] });
      const least = (2 * asin(min(1, n * sin(phi / 2)))) / rad - top;
      return [["Отклонение", Number.isNaN(delta) ? "луч не вышел через вторую грань" : show(delta, "°")], ["Наименьшее возможное", n * sin(phi / 2) < 1 ? show(least, "°") : "луч не проходит"], ["Угол внутри", show(g1 / rad, "°")]];
    },
  },
  6: {
    law: "\\frac{n_1}{d} + \\frac{n_2}{f} = \\frac{n_2 - n_1}{R}",
    what: "Граница теперь изогнута, как поверхность глаза или капли. На каждой высоте перпендикуляр свой, поэтому лучи поворачивают по-разному и сходятся в одной точке. Линза – это просто две такие поверхности.",
    use: "Две трети работы в глазу делает именно выпуклая роговица, а не хрусталик. Капля на листе собирает солнце.",
    tries: [
      ["Выпуклая", [140, 1.5, 0, 0], "Лучи прижались к своим перпендикулярам и сошлись в фокусе."],
      ["Больше радиус", [240, 1.5, 0, 0], "Поверхность почти плоская, и фокус ушёл дальше."],
      ["Вогнутая", [140, 1.5, 1, 0], "Лучи разошлись, будто вышли из одной точки слева."],
    ],
    knobs: [["Радиус", "", 120, 300, 10, 170], ["Показатель n", "", 1.3, 2, 0.05, 1.5], ["Поверхность", ["Выпуклая", "Вогнутая"], 0], ["Лучи", ["Издалека", "От лампы"], 0]],
    draw(g, [R, n, hollow, near]) {
      const [x0, y] = [330, 300];
      const s = hollow ? -1 : 1;
      const [cx, H] = [x0 + s * R, 105];
      const edge = (h: number) => cx - s * sqrt(R * R - h * h);
      const face = list(41, (i): Point => { const h = (i / 20 - 1) * 118; return [edge(h), y + h]; });
      const wall = face[0][0];
      slab(g, [[wall, 20], ...face.map((p): Point => p), [wall, 580], [1000, 580], [1000, 20]], "#7fd4ff");
      g.line([[0, y], [1000, y]], "#ffffff50", 2, [12, 8]);
      g.disc(cx, y, 5, white);
      if (cx > 0) g.text("C", cx, y + 24, white, 19);
      const lamp: Point = [60, y];
      list(9, (i) => {
        const h = (i / 4 - 1) * H;
        const p: Point = [edge(h), y + h];
        const from: Point = near ? lamp : [0, y + h];
        const d = unit(p[0] - from[0], p[1] - from[1]);
        const w = bend(d, unit(p[0] - cx, p[1] - y), n);
        if (!w) return;
        g.ray([from, p], red, 3, i % 2 === 0);
        g.ray([p, [p[0] + w[0] * 900, p[1] + w[1] * 900]], orange, 3, false);
        if (w[1] * h > 0 && h) g.line([p, [p[0] - w[0] * 500, p[1] - w[1] * 500]], fade(orange, 0.35), 2, [7, 7]);
        if (i === 1) g.line([[cx, y], [p[0] - (cx - p[0]) * 0.4, p[1] - (y - p[1]) * 0.4]], fade(green, 0.7), 2, [7, 6]);
      });
      if (near) { g.shine(...lamp, 60, gold); g.disc(...lamp, 10, "#fff3c4"); }
      const F = (n * R * s) / (n - 1);
      const f = n / ((s * (n - 1)) / R - (near ? 1 / (x0 - lamp[0]) : 0));
      if (f > 0 && x0 + f < 1000) { g.shine(x0 + f, y, 50, gold); g.text("сошлись", x0 + f, y - 40, gold, 18); }
      return [["Фокус внутри", show(F)], ["Лучи сходятся", f > 0 && f < 1e5 ? `через ${show(f)}` : "расходятся"], ["Сильнее гнёт", "меньший радиус и больший n"]];
    },
  },
} as Scenes;
