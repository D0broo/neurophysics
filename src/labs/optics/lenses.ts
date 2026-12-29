import { abs, blend, blue, clamp, cos, fade, gold, green, light, list, max, min, orange, red, show, sin, steel, tau, violet, water, white, type Pen, type Point, type Scenes } from "../kit";
import { axis, bend, candle, lens, screen, unit } from "../optics";
import { eye } from "../shapes";

// A letter on the screen, blurred by so many points.
function letter(g: Pen, x: number, y: number, size: number, blur: number, text = "Ж", color: string = white) {
  const { c } = g;
  c.save();
  c.filter = blur > 0.6 ? `blur(${min(30, blur)}px)` : "none";
  c.font = `${size}px Arial, sans-serif`;
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillStyle = color;
  c.fillText(text, x, y);
  c.restore();
}

export default {
  1: {
    law: "\\frac{1}{F} = \\left(\\frac{n}{n_0} - 1\\right)\\left(\\frac{1}{R_1} + \\frac{1}{R_2}\\right)",
    what: "Если середина линзы толще краёв, она собирает лучи, если тоньше – рассеивает. Но это в воздухе. Опусти линзу в жидкость, где свет идёт ещё медленнее, чем в стекле, и всё станет наоборот!",
    use: "Собирающие линзы стоят в лупе и фотоаппарате, рассеивающие – в очках для близоруких и в дверном глазке.",
    tries: [
      ["Собирающая", [0, 0], "Параллельные лучи сошлись в фокусе."],
      ["Рассеивающая", [3, 0], "Лучи разошлись, будто вышли из точки слева."],
      ["В сероуглероде", [0, 2], "Показатель жидкости 1,63 больше, чем у стекла. Выпуклая линза стала рассеивать."],
    ],
    knobs: [["Форма", ["Двояковыпуклая", "Плоско-выпуклая", "Выпукло-вогнутая", "Двояковогнутая", "Плоско-вогнутая"], 0], ["Вокруг", ["Воздух", "Вода", "Сероуглерод"], 0]],
    draw(g, [kind, around], t) {
      const [left, right] = [[1, 1], [0, 1], [-0.45, 1], [-1, -1], [0, -1]][kind];
      const n0 = [1, 1.33, 1.63][around];
      const [x, y, h] = [380, 300, 190];
      if (around) g.area([[0, 0], [1000, 0], [1000, 600], [0, 600]], fade(around === 1 ? water : gold, 0.16));
      const D = (1.5 / n0 - 1) * (left + right);
      const F = 112 / D;
      axis(g, y, x, abs(F) < 600 ? abs(F) : NaN);
      list(9, (i) => {
        const q = (i - 4) * 36;
        const s = -q / F;
        g.ray([[0, y + q], [x, y + q]], red, 3, i % 2 === 0);
        g.ray([[x, y + q], [x + 700, y + q + s * 700]], orange, 3, i % 2 === 0);
        if (F < 0) g.line([[x, y + q], [x + F, y]], fade(orange, 0.35), 2, [7, 7]);
      });
      lens(g, x, y, h, left * 38, right * 38, 14);
      if (F > 0 && F < 620) g.shine(x + F, y, 60 + sin(t * 5) * 4, gold);
      return [["Линза", F > 0 ? "собирает" : "рассеивает"], ["Фокусное расстояние", show(abs(F) / 10, "см")], ["Оптическая сила", show(1000 / F, "дптр")]];
    },
  },
  2: {
    law: "\\Gamma = \\frac{H}{h} = \\frac{|f|}{|d|}",
    what: "Чтобы найти изображение, хватает двух лучей от верхушки свечи. Первый идёт параллельно оси и после линзы проходит через фокус. Второй идёт через центр и не поворачивает. Где они встретятся, там изображение. Подвигай свечу.",
    use: "Дальше двойного фокуса – фотоаппарат. Между F и 2F – проектор. Ближе фокуса – лупа.",
    tries: [
      ["Фотоаппарат", [380, 1], "Дальше 2F: изображение перевёрнутое, уменьшенное, настоящее."],
      ["Проектор", [195, 1], "Между F и 2F: изображение перевёрнутое и увеличенное."],
      ["Лупа", [75, 1], "Ближе фокуса лучи не встречаются, но глаз продолжает их назад и видит большую прямую свечу."],
    ],
    knobs: [["До линзы", "", 40, 420, 5, 250], ["Линза", ["Рассеивающая", "Собирающая"], 1]],
    draw(g, [d, plus], t) {
      const F = plus ? 130 : -130;
      const [x, y, h] = [460, 300, 85];
      const f = abs(d - F) < 0.5 ? 1e7 : (d * F) / (d - F);
      const H = (f / d) * h;
      axis(g, y, x, 130);
      for (const s of [-2, 2]) { g.disc(x + s * 130, y, 5, white); g.text("2F", x + s * 130, y + 26, white, 18); }
      const top: Point = [x - d, y - h];
      const image: Point = [x + f, y + H];
      const beam = (at: Point, color: string) => {
        g.ray([top, at], color, 4);
        let [ux, uy] = unit(image[0] - at[0], image[1] - at[1]);
        if (ux < 0) [ux, uy] = [-ux, -uy];
        g.ray([at, [at[0] + ux * 800, at[1] + uy * 800]], color, 4);
        if (f < 0) g.line([at, image], fade(color, 0.6), 3, [9, 8]);
      };
      beam([x, y - h], red);
      beam([x, y], blue);
      if (plus && d > 135 && f < 900) beam([x, y + H], green);
      if (abs(H) < 1500) candle(g, x + f, y, -H, t, f > 0 ? 0.9 : 0.5);
      candle(g, x - d, y, h, t);
      lens(g, x, y, 200, plus ? 24 : -20, plus ? 24 : -20, 8);
      g.grab(x - d, y - h * 0.4, (px) => ({ 0: x - px }), 30);
      const G = abs(f / d);
      return [["До изображения", abs(f) > 1e5 ? "лучи параллельны" : show(abs(f))], ["Увеличение", abs(f) > 1e5 ? "нет" : `×${show(G)}`], ["Изображение", abs(f) > 1e5 ? "нет" : f > 0 ? "настоящее, перевёрнутое" : "мнимое, прямое"]];
    },
  },
  3: {
    law: "\\frac{1}{d} + \\frac{1}{f} = \\frac{1}{F} = D",
    what: "Линза показывает на экране букву. Резко она видна только на одном расстоянии, которое даёт формула. Сдвинь экран, и каждая точка превратится в пятно. Поймай резкость ползунком «До экрана».",
    use: "Именно это делает автофокус камеры: двигает линзу, пока картинка не станет резкой.",
    tries: [
      ["Поймано", [30, 10, 15], "1/30 + 1/15 = 1/10. Экран стоит на нужном месте."],
      ["Экран не там", [30, 10, 24], "Лучи встретились раньше экрана и снова разошлись: размытое пятно."],
      ["d = 2F", [20, 10, 20], "Предмет и изображение одинаковы, расстояния тоже."],
    ],
    knobs: [["До предмета", "см", 12, 40, 1, 30], ["Фокусное расстояние", "см", 5, 20, 1, 10], ["До экрана", "см", 5, 60, 0.5, 20]],
    draw(g, [d, F, s]) {
      const k = 10;
      const [x, y] = [400, 200];
      const f = d === F ? Infinity : (d * F) / (d - F);
      axis(g, y, x, F * k);
      const h = 60;
      const R = 110;
      const X = x - d * k;
      const S = x + s * k;
      for (const [py, color] of [[y - h, red], [y + h, blue]] as const) for (const q of [-R, 0, R]) {
        const at: Point = [x, y + q];
        g.line([[X, py], at], fade(color, 0.7), 2);
        const iy = y - ((py - y) * f) / d;
        const slope = Number.isFinite(f) ? (iy - at[1]) / (f * k) : -(py - y) / (d * k);
        g.line([at, [S, at[1] + slope * s * k]], fade(color, 0.7), 2);
      }
      letter(g, X, y, 120, 0, "Ж", gold);
      lens(g, x, y, 150, 5 + 170 / F, 5 + 170 / F, 6);
      screen(g, S, y, 260);
      g.grab(S, y, (px) => ({ 2: (px - x) / k }), 26);
      if (Number.isFinite(f) && f > 0 && x + f * k < 1000) { g.line([[x + f * k, 50], [x + f * k, 350]], fade(green, 0.8), 3, [8, 8]); g.text("здесь резко", x + f * k, 34, green, 17); }
      const blur = Number.isFinite(f) ? abs(s / f - 1) * 34 : 34;
      // What is on the screen, seen from the front.
      g.box(860, 470, 240, 210, "#e8eef0", 0, "", 6);
      const { c } = g;
      c.save();
      c.beginPath();
      c.rect(742, 366, 236, 206);
      c.clip();
      c.translate(860, 470);
      c.rotate(Math.PI);
      letter(g, 0, 0, clamp((s / d) * 150, 14, 260), blur, "Ж", "#1a2228");
      c.restore();
      g.graph({ at: [120, 420, 500, 125], x: [5, 40, "d, см"], y: [0, 60, "f, см"], lines: [[[[F, 0], [F, 60]], "#ffffff40", [6, 6]], [list(140, (i): Point => { const q = F + 0.3 + ((40 - F) * i) / 139; return [q, min(70, (q * F) / (q - F))]; }), green]], dots: f > 0 && f <= 60 ? [[d, f, green]] : [] });
      return [["Нужно до экрана", f > 0 && Number.isFinite(f) ? show(f, "см") : "изображения нет"], ["Оптическая сила", show(100 / F, "дптр")], ["Картинка", blur < 1.5 ? "резкая" : blur < 8 ? "немного размыта" : "размыта"]];
    },
  },
  4: {
    law: "\\Delta F_{сф} \\sim h^2, \\qquad F_{син} < F_{кр}",
    what: "Настоящая линза не идеальна. Крайние лучи она гнёт слишком сильно, и вместо точки выходит пятно: это сферическая аберрация. А ещё синий свет преломляется сильнее красного, и у каждого цвета свой фокус. Здесь лучи посчитаны через настоящие поверхности стекла.",
    use: "Поэтому объектив камеры собирают из 5–15 линз, которые исправляют друг друга. А диафрагма отрезает крайние лучи.",
    tries: [
      ["Сферическая", [150, 0], "Крайние лучи встретились раньше средних. В фокусе размытое пятно."],
      ["Закрыть диафрагму", [50, 0], "Остались только лучи около оси, и пятно сжалось. Но и света стало вдевятеро меньше."],
      ["Цветная", [110, 1], "Синий фокус ближе красного, поэтому у дешёвых биноклей видна радужная кайма."],
    ],
    knobs: [["Открытие линзы", "", 20, 160, 5, 120], ["Искажение", ["Сферическое", "Цветное"], 0]],
    draw(g, [open, chroma]) {
      const [x, y, R] = [260, 270, 340];
      const H = 170;
      const half = 56; // half of the thickness on the axis
      const [c1, c2] = [x - half + R, x + half - R];
      g.line([[0, y], [1000, y]], "#ffffff50", 2, [12, 8]);
      const trace = (h: number, n: number): [Point[], Point, number] => {
        const p: Point = [c1 - Math.sqrt(R * R - h * h), y + h];
        const a = bend([1, 0], unit(p[0] - c1, p[1] - y), n)!;
        // Into the second face.
        const [ox, oy] = [p[0] - c2, p[1] - y];
        const b = ox * a[0] + oy * a[1];
        const k = -b + Math.sqrt(b * b - (ox * ox + oy * oy - R * R));
        const q: Point = [p[0] + a[0] * k, p[1] + a[1] * k];
        const d = bend(a, unit(q[0] - c2, q[1] - y), 1 / n)!;
        return [[p, q], d, q[0] - ((q[1] - y) * d[0]) / d[1]];
      };
      const ray = (h: number, n: number, color: string, width: number) => {
        const [[p, q], d, f] = trace(h, n);
        g.line([[0, p[1]], p, q, [q[0] + d[0] * 900, q[1] + d[1] * 900]], color, width);
        return f;
      };
      const all: number[] = [];
      if (chroma) {
        for (const [n, nm] of [[1.545, 440], [1.52, 540], [1.495, 650]] as const) for (const h of [-1, 1]) {
          const f = ray((h * open) / 1.6, 1 + (n - 1) * 1 + (n - 1.52) * 1.6, fade(light(nm), 0.9), 3);
          if (h > 0) { all.push(f); g.shine(f, y, 26, light(nm)); }
        }
      } else list(15, (i) => { const h = ((i - 7) / 7) * open; if (h) all.push(ray(h, 1.52, fade(blend(green, red, abs(h) / 160), 0.85), 2.5)); });
      const inner = trace(4, 1.52)[2];
      const bulge = R - Math.sqrt(R * R - H * H);
      const rim = half - bulge;
      lens(g, x, y, H, bulge, bulge, rim * 2);
      const cut = chroma ? open / 1.6 : open;
      for (const s of [-1, 1]) g.box(x - 100, y + s * (cut + 6 + (200 - cut) / 2), 14, 200 - cut, "#39444e", 0, "", 3);
      const [near, most] = [min(...all), chroma ? max(...all) : inner];
      g.span(near, y + 130, most, y + 130, "разброс фокуса", gold, 26);
      g.line([[near, y], [near, y + 130]], fade(gold, 0.5), 2, [5, 6]);
      g.line([[most, y], [most, y + 130]], fade(gold, 0.5), 2, [5, 6]);
      // The spot in the focus.
      g.disc(890, 475, 92, "#05080b");
      const spot = chroma ? 30 : clamp((open / 160) ** 3 * 82, 3, 82);
      if (chroma) for (const [nm, r] of [[650, 1.5], [540, 1], [440, 0.6]] as const) g.shine(890, 475, spot * r * 2 * (open / 110), light(nm));
      else { g.shine(890, 475, spot * 1.5, "#ffe9b0"); g.shine(890, 475, max(14, spot * 0.6), white); }
      g.ring(890, 475, 92, steel, 7);
      g.text("точка на экране", 890, 588, white, 17);
      return [["Разброс фокуса", show(abs(most - near))], ["Света проходит", `${show(Math.round((open / 160) ** 2 * 100))} %`], ["Причина", chroma ? "у каждого цвета свой n" : "края гнут сильнее"]];
    },
  },
  5: {
    law: "D_{очков} = \\frac{1}{d} - \\frac{1}{d_{дальней}}",
    what: "Глаз – это линза и экран-сетчатка. У близорукого глаза лучи сходятся раньше сетчатки, у дальнозоркого – за ней. На сетчатке вместо точки пятно, и буква размыта. Очки заранее чуть разводят или сводят лучи.",
    use: "Рецепт −3 значит: рассеивающие линзы силой 3 диоптрии. Без них такой человек видит резко только до 33 сантиметров.",
    tries: [
      ["Близорукий без очков", [1, 0], "Лучи встретились перед сетчаткой, вдаль всё размыто."],
      ["Надеть −3", [1, -3], "Рассеивающая линза отодвинула фокус точно на сетчатку."],
      ["Дальнозоркий с +3", [2, 3], "Глаз слишком короткий, собирающая линза ему помогает."],
    ],
    knobs: [["Глаз", ["Здоровый", "Близорукий", "Дальнозоркий"], 0], ["Очки", "дптр", -6, 6, 0.5, 0]],
    draw(g, [kind, D]) {
      const [ex, y, r] = [600, 250, 165];
      const need = [0, -3, 3][kind];
      const miss = D - need;
      // The eyeball is longer for the short-sighted.
      const long = [0, 34, -30][kind];
      const { c } = g;
      c.beginPath();
      c.ellipse(ex + long / 2, y, r + long / 2, r, 0, 0, tau);
      const fill = c.createRadialGradient(ex, y, 20, ex, y, r + 30);
      fill.addColorStop(0, "#4a2a26");
      fill.addColorStop(0.85, "#7a3a30");
      fill.addColorStop(1, "#f1e6e0");
      c.fillStyle = fill;
      c.fill();
      c.strokeStyle = "#f6eeea";
      c.lineWidth = 9;
      c.stroke();
      g.line(list(21, (i): Point => { const a = (i / 10 - 1) * 1.05; return [ex + long / 2 + cos(a) * (r + long / 2 - 9), y + sin(a) * (r - 9)]; }), "#ff8a6a", 7);
      const back = ex + r + long - 10;
      // The cornea and the lens.
      const front = ex - r;
      c.beginPath();
      c.ellipse(front + 22, y, 46, 74, 0, tau / 4, (3 * tau) / 4);
      c.fillStyle = "#bfe8ff70";
      c.fill();
      c.strokeStyle = "#dff4ff";
      c.lineWidth = 4;
      c.stroke();
      for (const s of [-1, 1]) g.line([[front + 34, y + s * 34], [front + 24, y + s * 84]], "#3f8ac0", 12);
      lens(g, front + 62, y, 52, 15, 15, 6);
      const gx = 300;
      const lx = front + 62;
      const focus = back + (miss < 0 ? 1 : -1) * abs(miss) * 22;
      const spread = (D * (lx - gx)) / 1000;
      list(5, (i) => {
        const h = (i - 2) * 17;
        const at: Point = [lx, y + h * (1 - spread)];
        g.line([[0, y + h], [gx, y + h], at], red, 3);
        const end = max(back, 0);
        g.line([at, [end, at[1] + ((y - at[1]) * (end - lx)) / (focus - lx)]], orange, 3);
        if (focus > back) g.line([[back, at[1] + ((y - at[1]) * (back - lx)) / (focus - lx)], [focus, y]], fade(orange, 0.4), 2, [6, 6]);
      });
      if (abs(miss) < 0.01) g.shine(back, y, 50, gold);
      if (D) lens(g, gx, y, 92, D > 0 ? 4 + D * 3 : D * 3, D > 0 ? 4 + D * 3 : D * 3, 5);
      if (D) g.text(`${D > 0 ? "+" : ""}${show(D)}`, gx, y - 118, white, 24);
      // What the eye sees.
      g.box(250, 498, 420, 150, "#f2f5f2", 0, "", 6);
      c.save();
      c.beginPath();
      c.rect(42, 425, 416, 146);
      c.clip();
      const blur = abs(miss) * 2.6;
      letter(g, 250, 462, 62, blur, "Ш Б М", "#1a2228");
      letter(g, 250, 522, 36, blur, "Н К И Ы Б", "#1a2228");
      letter(g, 250, 556, 18, blur, "Ш И М К Н Б Ы", "#1a2228");
      c.restore();
      const sight = max(0.05, 1 / (1 + abs(miss) * 1.3));
      return [["Лучи сходятся", abs(miss) < 0.01 ? "на сетчатке" : miss < 0 ? "за сетчаткой" : "перед сетчаткой"], ["Нужны очки", need ? `${need > 0 ? "+" : "−"}3 дптр` : "не нужны"], ["Резкость", `${show(Math.round(sight * 100))} %`]];
    },
  },
  6: {
    law: "\\Gamma_{лупы} = \\frac{25\\ \\text{см}}{F}, \\qquad \\Gamma_{тел} = \\frac{F_1}{F_2}",
    what: "Лупа поворачивает лучи так, что предмет виден под большим углом. Микроскоп делает это дважды: первая линза строит увеличенное изображение, вторая рассматривает его как лупа. Телескоп собирает параллельные лучи звезды и тоже отдаёт их окуляру.",
    use: "Микроскоп показал бактерии, а телескоп Галилея – горы на Луне и спутники Юпитера.",
    tries: [
      ["Лупа", [0, 10, 5], "Фокус 5 см: увеличение в 5 раз."],
      ["Микроскоп", [1, 1, 2], "Объектив увеличил в 16 раз, окуляр ещё в 12,5. Вместе 200."],
      ["Телескоп", [2, 40, 2], "Длинный объектив и короткий окуляр: увеличение 20 раз. Картинка перевёрнута, но для звёзд это неважно."],
    ],
    knobs: [["Прибор", ["Лупа", "Микроскоп", "Телескоп"], 2], ["Фокус объектива", "см", 0.5, 60, 0.5, 40], ["Фокус окуляра", "см", 1, 10, 0.5, 4]],
    draw(g, [kind, F1, F2], t) {
      const y = 230;
      g.line([[0, y], [1000, y]], "#ffffff40", 2, [12, 8]);
      const G = kind === 0 ? 25 / F2 : kind === 1 ? (16 / F1) * (25 / F2) : F1 / F2;
      const { c } = g;
      if (kind === 0) {
        const [x, f] = [430, 90 + F2 * 9];
        const d = f * 0.72;
        const v = (d * f) / (f - d);
        const h = 48;
        const H = (h * v) / d;
        candle(g, x - v, y, H, t, 0.4);
        candle(g, x - d, y, h, t);
        for (const [q, color] of [[-h, red], [0, blue]] as const) { const s = (y - h - (y + q)) / -d; void s; const at: Point = [x, y + q]; const u = unit(at[0] - (x - v), at[1] - (y - H)); g.ray([[x - d, y - h], at, [at[0] + u[0] * 330, at[1] + u[1] * 330]], color, 3); g.line([at, [x - v, y - H]], fade(color, 0.5), 2, [7, 7]); }
        lens(g, x, y, 130, 6 + 60 / F2, 6 + 60 / F2, 6);
        g.line([[x, y + 130], [x, y + 200]], "#6a4a2c", 14);
        eye(g, 730, y + 6, 1.3, -1);
      } else {
        // Two lenses, the sizes are free: only the turn of the rays matters.
        const scope = kind === 2;
        const [x1, x2] = scope ? [180, 740] : [230, 740];
        const f2 = 40 + F2 * 9;
        const mid = x2 - f2;
        g.area([[x1 - 14, y - 92], [mid, y - (scope ? 74 : 60)], [x2 + 16, y - 44], [x2 + 16, y + 44], [mid, y + (scope ? 74 : 60)], [x1 - 14, y + 92]], "#8fa0ae1c", "#8fa0ae90", 3);
        const h = scope ? 26 : 40;
        const image = y + h;
        const heights = scope ? [-66, 0, 66] : [-46, 0, 46];
        heights.forEach((q, i) => {
          const color = [red, gold, blue][i];
          const at: Point = [x1, y + q];
          // From a star the rays are parallel, from a little thing they come from one point.
          const from: Point = scope ? [x1 - 300, at[1] - (h / (mid - x1)) * 300] : [x1 - 74, y - 10];
          const next: Point = [x2, at[1] + ((image - at[1]) * (x2 - x1)) / (mid - x1)];
          const out = -h / f2;
          g.ray([from, at], color, 3);
          g.line([at, next], color, 3);
          g.ray([next, [x2 + 190, next[1] + out * 190]], color, 3);
        });
        g.arrow(mid, y, 0, h, green, "", 5);
        g.text("изображение", mid, y + h + 26, green, 16);
        if (!scope) g.arrow(x1 - 74, y, 0, -12, white, "", 4);
        lens(g, x1, y, scope ? 92 : 64, scope ? 14 : 24, scope ? 14 : 24, 6);
        lens(g, x2, y, 46, 8 + 30 / F2, 8 + 30 / F2, 5);
        g.text("объектив", x1, y - 114, white, 18);
        g.text("окуляр", x2, y - 68, white, 18);
        eye(g, 955, y + (h * (x2 - x1)) / (mid - x1) - (h / f2) * 215, 1, -1);
      }
      // By the naked eye and through the device.
      const look = (x: number, k: number, name: string) => {
        c.save();
        c.beginPath();
        c.arc(x, 478, 88, 0, tau);
        c.fillStyle = kind === 2 ? "#04060e" : "#dfe9d8";
        c.fill();
        c.clip();
        if (kind === 2) {
          list(24, (i) => g.disc(x + ((i * 53) % 170) - 85, 478 + ((i * 97) % 170) - 85, 1.5, "#ffffff90"));
          const r = clamp(2.2 * k, 2, 74);
          g.ball(x, 478, r, "#e0b98a");
          if (r > 14) { g.disc(x, 478 - r * 0.25, r * 0.97, "#a8744860", r * 0.09); g.disc(x, 478 + r * 0.25, r * 0.97, "#a8744860", r * 0.09); }
          list(4, (i) => g.disc(x + (i - 1.7) * r * 1.9, 478 + (i - 1.7) * r * 0.2, max(1, r * 0.08), "#fff3d8"));
        } else if (kind === 1) {
          const r = clamp(0.32 * k, 0.8, 70);
          list(r > 14 ? 7 : 60, (i) => { const a = i * 2.4; const q = r > 14 ? (i ? r * 1.9 : 0) : 10 * Math.sqrt(i); g.disc(x + cos(a) * q, 478 + sin(a) * q, r, fade(green, 0.55)); if (r > 14) { g.ring(x + cos(a) * q, 478 + sin(a) * q, r, "#2c7a45", 4); g.disc(x + cos(a) * q + r * 0.2, 478 + sin(a) * q, r * 0.28, violet); } });
        } else letter(g, x, 478, 14 * k, 0, "книга", "#1a2228");
        c.restore();
        g.ring(x, 478, 88, steel, 7);
        g.text(name, x, 582, white, 17);
      };
      look(330, 1, "глазом");
      look(640, kind === 1 ? min(230, G) : G, "в прибор");
      return [["Увеличение", `×${show(G)}`], ["Объектив", kind ? show(F1, "см") : "нет"], ["Окуляр", show(F2, "см")]];
    },
  },
} as Scenes;
