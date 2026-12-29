import type { Vector3 } from "three";
import type { createDrops } from "./drops";
import { effects, type Play } from "./effects";
import { ease } from "./pieces";

// Drops of slime and where a point of theirs is on the screen: x, y and the size of one unit there.
type Load = [ReturnType<typeof createDrops>, (at: Vector3) => [number, number, number]];

// The things of the sections that the drops of slime carry inside. The slime itself is drawn by the shader.
export function createDrips(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d")!;
  const shows: { age: number; life: number; draw: Parameters<Play>[1] }[] = [];
  let time = 0;
  let clean = true;

  const play: Play = (life, draw) => shows.push({ age: 0, life, draw });

  function step(dt: number, width: number, height: number, em: number, loads: Load[]) {
    time += dt;
    const full = loads.flatMap(([{ drops }, view]) => drops.flatMap(({ cargo, ...d }) => (cargo ? [{ d, cargo, view }] : [])));
    for (const [{ broken }] of loads) {
      for (const cargo of broken) effects[cargo.section].burst(ctx, { ...cargo, size: Math.min(cargo.size, em * 0.6) }, play);
      broken.length = 0;
    }
    if (!full.length && !shows.length && clean) return;
    clean = !full.length && !shows.length;

    const dpr = Math.min(2, devicePixelRatio);
    const w = Math.round(width * dpr);
    const h = Math.round(height * dpr);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);
    ctx.globalCompositeOperation = "lighter";
    ctx.lineCap = ctx.lineJoin = "round";
    for (const { d, cargo, view } of full) {
      const [x, y, unit] = view(d.head);
      cargo.vy = (y - cargo.y) / dt;
      cargo.x = x;
      cargo.y = y;
      cargo.size = d.size * unit;
      if (d.held) continue;
      cargo.turn += 3 * dt;
      cargo.trail.push([x, y]);
      if (cargo.trail.length > 16) cargo.trail.shift();
      effects[cargo.section].fly?.(ctx, cargo, play, dt);
    }
    for (let i = shows.length - 1; i >= 0; i--) {
      const s = shows[i];
      s.age += dt;
      if (s.age >= s.life) shows.splice(i, 1);
      else s.draw(s.age, s.age / s.life);
      ctx.globalAlpha = 1;
    }
    ctx.globalCompositeOperation = "source-over";
    for (const { d, cargo } of full) {
      const grown = ease(d.grown * 1.3 - 0.15);
      ctx.save();
      ctx.translate(cargo.x, cargo.y);
      ctx.scale(0.4 + 0.6 * grown, 0.4 + 0.6 * grown);
      ctx.globalAlpha = grown;
      effects[cargo.section].inside(ctx, cargo, time);
      ctx.restore();
    }
  }

  return { step };
}
