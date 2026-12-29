export type Drip = {
  section: number;
  x: number;
  y: number;
  vy: number;
  size: number;
  turn: number;
  trail: number[][];
};

// Draws one passing effect. t is its age in seconds, k goes from 0 to 1 over its life.
type Draw = (t: number, k: number) => void;
export type Play = (life: number, draw: Draw) => void;

type Effect = {
  inside(ctx: CanvasRenderingContext2D, d: Drip, time: number): void;
  fly?(ctx: CanvasRenderingContext2D, d: Drip, play: Play, dt: number): void;
  // The drop has dissolved on the floor, and its insides fall apart.
  burst(ctx: CanvasRenderingContext2D, d: Drip, play: Play): void;
};

const { PI, sin, cos, random } = Math;
const between = (a: number, b: number) => a + (b - a) * random();
const rainbow = [0, 28, 52, 130, 200, 235, 280].map((h) => `hsl(${h} 100% 60%)`);

export function glow(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, alpha: number) {
  const light = ctx.createRadialGradient(x, y, 0, x, y, r);
  light.addColorStop(0, color);
  light.addColorStop(1, "transparent");
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.globalAlpha *= alpha;
  ctx.fillStyle = light;
  ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
  ctx.restore();
}

function dot(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 2 * PI);
  ctx.fill();
}

function bolt(ctx: CanvasRenderingContext2D, x: number, y: number, dx: number, dy: number, width: number) {
  const points = Array.from({ length: 6 }, (_, i) => {
    const off = i && i < 5 ? between(-0.16, 0.16) : 0;
    return [x + (dx * i) / 5 - dy * off, y + (dy * i) / 5 + dx * off];
  });
  for (const [w, color] of [[width * 4, "#a03cff55"], [width, "#f3e4ff"]] as const) {
    ctx.lineWidth = w;
    ctx.strokeStyle = color;
    ctx.beginPath();
    points.forEach(([px, py]) => ctx.lineTo(px, py));
    ctx.stroke();
  }
}

// Small drops or sparks that fly up from the place of the hit.
function splash(ctx: CanvasRenderingContext2D, d: Drip, play: Play, count: number, power: number, draw: (x: number, y: number, vx: number, vy: number, k: number) => void) {
  const { x, size: s } = d;
  const y = d.y + s;
  for (let i = 0; i < count; i++) {
    const angle = between(-0.92, -0.08) * PI;
    const speed = between(0.5, 1) * power * s;
    const vx = cos(angle) * speed;
    const vy = sin(angle) * speed;
    play(between(0.35, 0.6), (t, k) => {
      ctx.globalAlpha = 1 - k * k;
      draw(x + vx * t, y + vy * t + 45 * s * t * t, vx, vy + 90 * s * t, k);
    });
  }
}

// Pieces of the insides: they fly apart, jump on the floor a little and fade.
function scatter(ctx: CanvasRenderingContext2D, d: Drip, play: Play, count: number, power: number, draw: (i: number, k: number) => void) {
  const s = d.size;
  for (let i = 0; i < count; i++) {
    const angle = -PI * (0.15 + (0.7 * (i + random())) / count);
    const speed = between(0.65, 1) * power * s;
    let x = d.x + cos(angle) * s * 0.4;
    let y = d.y + sin(angle) * s * 0.3;
    let vx = cos(angle) * speed;
    let vy = sin(angle) * speed;
    let last = 0;
    play(between(0.8, 1.25), (t, k) => {
      const dt = t - last;
      last = t;
      vy += 90 * s * dt;
      x += vx * dt;
      y += vy * dt;
      if (y > d.y + s * 0.8 && vy > 0) {
        y = d.y + s * 0.8;
        vy *= -0.5;
        vx *= 0.7;
      }
      ctx.save();
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = Math.min(1, 3 * (1 - k));
      ctx.translate(x, y);
      ctx.rotate((x - d.x) / (s * 0.5));
      draw(i, k);
      ctx.restore();
    });
  }
}

function gear(ctx: CanvasRenderingContext2D, r: number, teeth: number, color: string) {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < teeth * 4; i++) {
    const a = (i / teeth / 4) * 2 * PI;
    const reach = i % 4 < 2 ? r : r * 0.72;
    ctx.lineTo(cos(a) * reach, sin(a) * reach);
  }
  ctx.closePath();
  ctx.arc(0, 0, r * 0.28, 0, 2 * PI, true);
  ctx.fill();
}

function steam(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, play: Play) {
  const drift = between(-1.2, 1.2) * s;
  const rise = between(1.2, 2.6) * s;
  const bend = between(0, 6);
  play(between(0.6, 1.1), (t, k) =>
    glow(ctx, x + drift * t + sin(t * 4 + bend) * s * 0.5, y - rise * t, s * (0.7 + 2.2 * k), "#a8daf4", 0.27 * sin(PI * Math.sqrt(k))),
  );
}

const mechanics: Effect = {
  inside(ctx, d) {
    ctx.rotate(d.turn);
    gear(ctx, d.size * 0.66, 8, "#e58a4a");
  },
  burst(ctx, d, play) {
    play(0.2, (_, k) => glow(ctx, d.x, d.y + d.size, d.size * 2.5, "#ffb45a", 0.8 * (1 - k)));
    scatter(ctx, d, play, 5, 20, (i) => {
      if (i % 2) return gear(ctx, d.size * 0.36, 6, "#c9d6e4");
      gear(ctx, d.size * (0.3 + 0.08 * i), 6 + i, i ? "#e58a4a" : "#ffc861");
    });
    splash(ctx, d, play, 10, 26, (x, y, vx, vy, k) => {
      ctx.lineWidth = d.size * 0.13;
      ctx.strokeStyle = k < 0.35 ? "#fff0c0" : "#ff9a3c";
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - vx * 0.022, y - vy * 0.022);
      ctx.stroke();
    });
  },
};

const molecular: Effect = {
  inside(ctx, d, time) {
    const r = d.size;
    for (let i = 0; i < 3; i++) {
      const up = (time * 0.9 + i / 3) % 1;
      dot(ctx, sin(i * 2.4 + time * 3) * r * 0.35, r * (0.6 - 1.2 * up), r * 0.13, "#c9f0ff");
    }
  },
  fly(ctx, d, play, dt) {
    const clear = d.vy > 25 * d.size; // not right under the letters
    if (clear && random() < 24 * dt) steam(ctx, d.x + between(-0.5, 0.5) * d.size, d.y - d.size * 0.5, d.size, play);
  },
  burst(ctx, d, play) {
    for (let i = 0; i < 5; i++) steam(ctx, d.x + between(-1.6, 1.6) * d.size, d.y + d.size * 0.6, d.size, play);
    splash(ctx, d, play, 9, 20, (x, y, _, __, k) => dot(ctx, x, y, d.size * 0.2 * (1 - 0.6 * k), "#8fdcff"));
    for (let i = 0; i < 5; i++) {
      const x = d.x + between(-1.4, 1.4) * d.size;
      const r = d.size * between(0.12, 0.42);
      const rise = d.size * between(2, 8);
      play(between(0.5, 0.9), (t, k) => {
        ctx.globalAlpha = 1 - k ** 4;
        ctx.lineWidth = d.size * 0.07;
        ctx.strokeStyle = "#bfeaff";
        ctx.beginPath();
        ctx.arc(x + sin(t * 9 + i) * r * 0.5, d.y + d.size * 0.7 - t * rise, r * (k < 0.9 ? 1 : 1 + (k - 0.9) * 8), 0, 2 * PI);
        ctx.stroke();
      });
    }
  },
};

const electric: Effect = {
  inside(ctx, d) {
    glow(ctx, 0, 0, d.size * 0.9, "#d79aff", 1);
    glow(ctx, 0, 0, d.size * 0.4, "#ffffff", 0.9);
  },
  fly(ctx, d, play, dt) {
    if (random() > 28 * dt) return;
    const a = between(0, 2 * PI);
    const b = a + between(1, 2.2);
    const r = d.size * between(1.1, 1.7);
    const seed = [cos(a) * r, sin(a) * r, (cos(b) - cos(a)) * r, (sin(b) - sin(a)) * r];
    play(0.09, (_, k) => {
      ctx.globalAlpha = 1 - 0.6 * k;
      bolt(ctx, d.x + seed[0], d.y + seed[1], seed[2], seed[3], d.size * 0.1);
    });
  },
  burst(ctx, d, play) {
    const { x, size: s } = d;
    const y = d.y + s;
    for (const side of [-1, 1, -0.6, 0.6]) {
      const dx = side * between(3.5, 5.5) * s;
      const dy = -between(0, 1.4) * s;
      play(0.2, (_, k) => {
        ctx.globalAlpha = 1 - k;
        bolt(ctx, x, y, dx, dy, s * 0.13);
      });
    }
    play(0.3, (_, k) => glow(ctx, x, y, s * 4, "#a64dff", 0.6 * (1 - k)));
    scatter(ctx, d, play, 6, 22, (_, k) => {
      glow(ctx, 0, 0, s * 0.75, "#b866ff", 0.9);
      dot(ctx, 0, 0, s * 0.16, "#ffffff");
      const a = Math.floor(k * 24) * 2.4;
      bolt(ctx, 0, 0, cos(a) * s * 0.9, sin(a) * s * 0.9, s * 0.06);
    });
  },
};

const waves: Effect = {
  inside(ctx, d, time) {
    ctx.lineWidth = d.size * 0.12;
    ctx.strokeStyle = "#a5ffe6";
    const shown = ctx.globalAlpha;
    for (let i = 0; i < 3; i++) {
      const k = (time * 1.4 + i / 3) % 1;
      ctx.globalAlpha = shown * (1 - k);
      ctx.beginPath();
      ctx.arc(0, 0, d.size * 0.9 * k, 0, 2 * PI);
      ctx.stroke();
    }
    ctx.globalAlpha = shown;
  },
  burst(ctx, d, play) {
    const { x, size: s } = d;
    const y = d.y + s;
    play(1.1, (t, k) => {
      for (let i = 0; i < 4; i++) {
        const r = (t - i * 0.12) * 9 * s;
        if (r <= 0) continue;
        ctx.globalAlpha = (1 - k) * (1 - i * 0.2);
        ctx.lineWidth = s * 0.16;
        ctx.strokeStyle = i % 2 ? "#3aa8ff" : "#35ffc8";
        ctx.beginPath();
        ctx.ellipse(x, y, r, r * 0.3, 0, 0, 2 * PI);
        ctx.stroke();
      }
    });
    // Every piece that lands gives a small ring of its own.
    scatter(ctx, d, play, 5, 19, (i) => {
      dot(ctx, 0, 0, s * 0.25, i % 2 ? "#3aa8ff" : "#35ffc8");
    });
    for (let i = 0; i < 4; i++) {
      const side = x + (i - 1.5) * s * 2.6;
      play(1, (t) => {
        const r = Math.max(0, t - 0.4 - 0.05 * i) * 4 * s;
        ctx.globalAlpha = Math.max(0, 1 - t) * 0.9;
        ctx.lineWidth = s * 0.1;
        ctx.strokeStyle = "#35ffc8";
        ctx.beginPath();
        ctx.ellipse(side, y, r, r * 0.3, 0, 0, 2 * PI);
        ctx.stroke();
      });
    }
  },
};

const optics: Effect = {
  inside(ctx, d) {
    const r = d.size * 0.62;
    ctx.lineWidth = d.size * 0.1;
    ctx.strokeStyle = "#ffffffcc";
    ctx.beginPath();
    for (let i = 0; i < 3; i++) ctx.lineTo(sin((i * 2 * PI) / 3) * r, -cos((i * 2 * PI) / 3) * r);
    ctx.closePath();
    ctx.stroke();
  },
  fly(ctx, d) {
    ctx.lineWidth = d.size * 0.2;
    d.trail.slice(1).forEach(([x, y], i) => {
      const [px, py] = d.trail[i];
      const far = Math.hypot(x - px, y - py) + 0.01;
      ctx.globalAlpha = 0.75 * (i / d.trail.length) ** 1.5;
      rainbow.forEach((color, j) => {
        const off = ((j - 3) * d.size * 0.2) / far;
        ctx.strokeStyle = color;
        ctx.beginPath();
        ctx.moveTo(px + (y - py) * off, py - (x - px) * off);
        ctx.lineTo(x + (y - py) * off, y - (x - px) * off);
        ctx.stroke();
      });
    });
    ctx.globalAlpha = 1;
  },
  burst(ctx, d, play) {
    const { x, size: s } = d;
    const y = d.y + s;
    const lean = random() < 0.5 ? -1 : 1;
    scatter(ctx, d, play, 7, 21, (i) => {
      const r = s * (0.28 + 0.05 * (i % 3));
      ctx.fillStyle = rainbow[i];
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = s * 0.06;
      ctx.beginPath();
      ctx.moveTo(-r, r * 0.7);
      ctx.lineTo(r * 0.2, -r);
      ctx.lineTo(r, r * 0.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    });
    play(0.75, (_, k) => {
      const reach = s * 6.5 * (1 - (1 - k) ** 3);
      rainbow.forEach((color, i) => {
        const a = lean * (0.35 + i * 0.13);
        const ray = ctx.createLinearGradient(x, y, x + sin(a) * reach, y - cos(a) * reach);
        ray.addColorStop(0, color);
        ray.addColorStop(0.55, color);
        ray.addColorStop(1, "transparent");
        ctx.globalAlpha = 0.85 * (1 - k * k);
        ctx.fillStyle = ray;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + sin(a - 0.07) * reach, y - cos(a - 0.07) * reach);
        ctx.lineTo(x + sin(a + 0.07) * reach, y - cos(a + 0.07) * reach);
        ctx.fill();
      });
    });
  },
};

const atomic: Effect = {
  inside(ctx, d, time) {
    const r = d.size;
    glow(ctx, 0, 0, r, "#7fb4ff", 0.6);
    for (let i = 0; i < 5; i++) dot(ctx, cos(i * 1.26) * r * 0.2, sin(i * 1.26) * r * 0.2, r * 0.17, i % 2 ? "#ff6a5a" : "#a9c4ff");
    for (let i = 0; i < 2; i++) {
      ctx.save();
      ctx.rotate(i ? 0.9 : -0.9);
      ctx.lineWidth = r * 0.07;
      ctx.strokeStyle = "#6fb0ffaa";
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 1.7, r * 0.6, 0, 0, 2 * PI);
      ctx.stroke();
      const a = time * (i ? 9 : -11);
      dot(ctx, cos(a) * r * 1.7, sin(a) * r * 0.6, r * 0.17, "#e6f3ff");
      ctx.restore();
    }
  },
  burst(ctx, d, play) {
    const { x, size: s } = d;
    const y = d.y + s;
    play(0.45, (_, k) => {
      glow(ctx, x, y, s * (2 + 5 * k), "#2f7bff", 0.85 * (1 - k));
      glow(ctx, x, y, s * 1.6, "#d5ecff", 0.9 * (1 - k) ** 3);
    });
    scatter(ctx, d, play, 7, 23, (i) => {
      glow(ctx, 0, 0, s * 0.5, "#2f7bff", 0.6);
      dot(ctx, 0, 0, s * 0.27, i % 2 ? "#ff6a5a" : "#a9c4ff");
      dot(ctx, -s * 0.06, -s * 0.07, s * 0.06, "#ffffff");
    });
    for (let i = 0; i < 4; i++)
      play(0.8, (t, k) => {
        const turn = i * 1.57 + t * 13;
        const r = s * (1.7 + 5 * k);
        ctx.globalAlpha = 1 - k;
        dot(ctx, x + cos(turn) * r, d.y + sin(turn) * r * 0.45, s * 0.13, "#e6f3ff");
      });
  },
};

export const effects = [mechanics, molecular, electric, waves, optics, atomic];
