import { Vector4 } from "three";
import { calm } from "../prefs";
import { bubble } from "../sound";

type Grain = { u: number; v: number; x: number; y: number; vx: number; vy: number; size: number; seen: number };
export type Hole = { x: number; y: number; radius: number };

const lasting = 62;

// A web of slime over the background, unseen at rest. It parts before the pointer, a press sends a wave through it,
// and while the button is held it winds around the pointer. Forces are counted in frames of 1/60 second.
export function createWeb(canvas: HTMLCanvasElement) {
  const c = canvas.getContext("2d")!;
  const grains: Grain[] = [];
  const waves: { x: number; y: number; t: number }[] = [];
  // The same waves for the valley: the place in the units of the shader, the radius and the strength.
  const rings = Array.from({ length: 4 }, () => new Vector4());
  let [w, h, cols, gap] = [0, 0, 0, 0];
  let [mx, my, life] = [0, 0, 0];
  let held = false;
  let balls: Hole[] = [];
  const covered = (x: number, y: number) => balls.some((b) => Math.hypot(x - b.x, y - b.y) < b.radius);
  let awake = false;

  function resize(width: number, height: number) {
    [w, h] = [width, height];
    const ratio = Math.min(devicePixelRatio, 2);
    canvas.width = w * ratio;
    canvas.height = h * ratio;
    c.setTransform(ratio, 0, 0, ratio, 0, 0);
    gap = Math.max(30, Math.sqrt((w * h) / 1300));
    cols = Math.ceil(w / gap) + 2;
    grains.length = 0;
    for (let j = -1; j < h / gap + 1; j++)
      for (let i = -1; i < cols - 1; i++) {
        const u = i * gap + Math.sin(j * 1.9 + i) * gap * 0.28;
        const v = j * gap + Math.sin(i * 2.3 + j * 0.7) * gap * 0.28;
        grains.push({ u, v, x: u, y: v, vx: 0, vy: 0, size: 1.6 + 2.6 * Math.random() ** 2, seen: 0 });
      }
  }

  // A strand sags in width towards its middle and gets thinner when it is stretched.
  function strand(a: Grain, b: Grain) {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const long = Math.hypot(dx, dy) || 1;
    if (long > gap * 2.6) return;
    const [nx, ny] = [-dy / long, dx / long];
    const middle = Math.max(0.3, 1.5 - long / gap) * 1.6;
    const [ra, rb] = [a.size * (0.4 + a.seen), b.size * (0.4 + b.seen)];
    const [x, y] = [a.x + dx / 2, a.y + dy / 2];
    const bend = 2 * middle - (ra + rb) / 2;
    c.globalAlpha = 0.7 * Math.min(1, a.seen + 0.1, b.seen + 0.1);
    c.beginPath();
    c.moveTo(a.x + nx * ra, a.y + ny * ra);
    c.quadraticCurveTo(x + nx * bend, y + ny * bend, b.x + nx * rb, b.y + ny * rb);
    c.lineTo(b.x - nx * rb, b.y - ny * rb);
    c.quadraticCurveTo(x - nx * bend, y - ny * bend, a.x - nx * ra, a.y - ny * ra);
    c.fill();
  }

  function step(frame: number, width: number, height: number, short: number, hue: string, holes: Hole[], power: number) {
    balls = holes;
    if (w !== width || h !== height) resize(width, height);
    if (!awake && !life && !waves.length) return;
    const dt = Math.min(1.8, frame * 60);
    c.clearRect(0, 0, w, h);
    if (!held) life = Math.max(0, life - dt * 0.019);
    waves.forEach((wave) => (wave.t += dt));
    while (waves.length && waves[0].t > lasting) waves.shift();
    rings.forEach((ring, i) => {
      const wave = waves[i];
      if (wave) ring.set((wave.x * 2 - w) / short, (h - wave.y * 2) / short, (wave.t * 14) / short, (1 - wave.t / lasting) * Math.min(1, wave.t / 5) * power);
      else ring.w = 0;
    });
    awake = false;
    const damping = 0.82 ** dt;
    for (const p of grains) {
      const dx = p.x - mx;
      const dy = p.y - my;
      const d = Math.hypot(dx, dy) || 1;
      const near = Math.max(0, 1 - d / (held ? 250 : 175)) ** 2 * life * power;
      const [away, spin] = held ? [-8, 5] : [6, 1];
      let fx = (near * (dx * away - dy * spin)) / d;
      let fy = (near * (dy * away + dx * spin)) / d;
      for (const wave of waves) {
        const a = p.u - wave.x;
        const b = p.v - wave.y;
        const l = Math.hypot(a, b) || 1;
        const kick = Math.max(0, 1 - Math.abs(l - wave.t * 7) / 48) * (1 - wave.t / lasting) * 2.4 * power;
        fx += (kick * a) / l;
        fy += (kick * b) / l;
      }
      p.vx = (p.vx + (fx + (p.u - p.x) * 0.054) * dt) * damping;
      p.vy = (p.vy + (fy + (p.v - p.y) * 0.054) * dt) * damping;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      let seen = Math.min(1, near * 3 + Math.hypot(p.u - p.x, p.v - p.y) * 0.036);
      if (seen > 0.012) awake = true;
      // The web lies behind the balls.
      for (const { x, y, radius } of holes) seen *= Math.min(1, Math.max(0, (Math.hypot(p.x - x, p.y - y) - radius) / 24));
      p.seen = seen > 0.012 ? seen : 0;
    }
    c.fillStyle = hue;
    grains.forEach((p, i) => {
      if (i % cols && (p.seen || grains[i - 1].seen)) strand(p, grains[i - 1]);
      if (i >= cols && (p.seen || grains[i - cols].seen)) strand(p, grains[i - cols]);
    });
    for (const p of grains) {
      if (!p.seen) continue;
      const r = p.size * (0.7 + 1.1 * p.seen);
      c.globalAlpha = p.seen;
      c.fillStyle = hue;
      c.beginPath();
      c.arc(p.x, p.y, r, 0, 7);
      c.fill();
      if (r < 2) continue;
      c.fillStyle = "#04140a";
      c.beginPath();
      c.arc(p.x + r * 0.1, p.y + r * 0.12, r * 0.62, 0, 7);
      c.fill();
      c.fillStyle = "#f2ffe6";
      c.beginPath();
      c.arc(p.x - r * 0.3, p.y - r * 0.35, r * 0.24, 0, 7);
      c.fill();
    }
  }

  return {
    rings,
    step,
    // Over a ball the web calms down.
    point(x: number, y: number, free: boolean) {
      if ((!free || covered(x, y)) && !held) return void (life = Math.min(life, 0.3));
      [mx, my, life] = [x, y, 1];
    },
    press(x: number, y: number) {
      if (covered(x, y) || calm()) return;
      bubble(150, 0.06);
      [mx, my, life, held] = [x, y, 1, true];
      waves.push({ x, y, t: 0 });
      if (waves.length > 4) waves.shift();
    },
    release() {
      held = false;
    },
  };
}
