import { Matrix3, Vector3, Vector4 } from "three";
import type { Drip } from "./effects";

// The shader keeps them as the bits of one number.
export const maxDrops = 31;

export type Drop = {
  held: boolean;
  ends?: [Vector3, Vector3];
  // A drop that leaks by itself: the place where it hangs, which may move.
  seat?: (out: Vector3) => Vector3;
  ink: Vector3;
  // The ball or the name from which it runs, and the thing of its section that it carries.
  own?: number;
  cargo?: Drip;
  // The height at which it breaks on the ground. Its splashes just fall down.
  ground?: number;
  limit?: number;
  root: Vector3;
  head: Vector3;
  tail: Vector3;
  speed: Vector3;
  size: number;
  grown: number;
};

// What a falling drop has met on its way.
export type Hit = (at: Vector3, own?: number) => "ball" | "name" | undefined;

const green = new Vector3(-1, 0, 0);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

export function createDrops(place: (local: Vector3) => Vector3, max = maxDrops) {
  const heads = Array.from({ length: max }, () => new Vector4());
  const tails = Array.from({ length: max }, () => new Vector4());
  const inks = Array.from({ length: max }, () => new Vector3());
  // Rings on the ground: the place, the age and the strength.
  const splashes = Array.from({ length: 6 }, () => new Vector4(0, 0, 1, 0));
  const drops: Drop[] = [];
  // The things of the drops that have just broken.
  const broken: Drip[] = [];
  let due = 0;

  const base = new Vector3();
  const flow = new Vector3();
  const v = new Vector3();

  function sprout(spin: Vector3, rate: number) {
    let best = -Infinity;
    const root = new Vector3();
    for (let i = 0; i < 5; i++) {
      const local = new Vector3().randomDirection();
      const world = place(v.copy(local));
      const swing = flow.crossVectors(spin, world).length();
      const score = swing * 0.3 - world.y + Math.random() * 0.8;
      if (score > best) {
        best = score;
        root.copy(local);
      }
    }
    const head = place(root.clone()).multiplyScalar(0.92);
    const size = 0.036 + 0.07 * Math.random() ** 2 + Math.min(0.02, rate * 0.001);
    drops.push({ held: true, root, head, tail: head.clone(), speed: spin.clone().cross(head), size, grown: 0, ink: green });
  }

  // A drop leaks out of the slime without any turning.
  function leak(seat: (out: Vector3) => Vector3, ink: Vector3 | undefined, floor: number, size: number, own?: number, section?: number) {
    if (drops.length > max - 8) return;
    const head = seat(new Vector3());
    drops.push({ held: true, seat, root: head, head, tail: head.clone(), speed: new Vector3(), size, grown: 0, ink: ink ?? green, ground: -floor * (0.8 + 0.16 * Math.random()), own, cargo: section === undefined ? undefined : { section, x: 0, y: 0, vy: 0, size: 0, turn: 0, trail: [] } });
  }

  function hang(d: Drop, dt: number, spin: Vector3, turning: number) {
    d.grown += dt * (d.seat ? 0.55 : turning > 0.4 || d.grown > 0.6 ? 0.7 + turning * 0.3 : -1.5);
    if (d.grown < 0) return false;
    const grown = Math.min(1, d.grown);
    if (d.seat) d.seat(base);
    else place(base.copy(d.root)).multiplyScalar(0.98);
    d.speed.addScaledVector(v.subVectors(base, d.head), mix(170, 11, grown) * dt);
    d.speed.addScaledVector(flow.crossVectors(spin, d.head).sub(d.speed), 1 - Math.exp(-9 * dt));
    d.speed.y -= 3.2 * dt;
    d.head.addScaledVector(d.speed, dt);
    d.tail.copy(base);
    if (d.seat) d.tail.y += 0.03;
    else d.tail.multiplyScalar(0.86);
    if (d.head.distanceTo(base) > (d.seat ? 0.09 : 0.16) + 2.4 * d.size) tear(d, turning);
    return true;
  }

  function tear(d: Drop, turning: number) {
    d.held = false;
    d.grown = 1;
    d.speed.multiplyScalar(0.42).clampLength(0, 5);
    d.speed.z *= 0.25;
    d.tail.lerpVectors(base, d.head, 0.4);
    const bits = Math.min(3, Math.floor(Math.random() * (0.8 + turning * 0.35)));
    for (let i = 0; i < bits && drops.length < max; i++) {
      const head = new Vector3().lerpVectors(base, d.head, mix(0.35, 0.8, Math.random()));
      drops.push({
        ...d,
        ground: undefined,
        cargo: undefined,
        head,
        tail: head.clone(),
        speed: d.speed.clone().multiplyScalar(mix(0.5, 1.1, Math.random())).add(v.randomDirection().multiplyScalar(0.12 * turning)),
        size: d.size * mix(0.2, 0.45, Math.random()),
      });
    }
  }

  // A drop breaks on the ground: a ring of light and small splashes.
  function splash(d: Drop, tall: number) {
    const ring = splashes.reduce((a, b) => (b.z > a.z ? b : a));
    ring.set(d.head.x, d.head.y, 0, Math.min(1, d.size * 16));
    for (let i = 0; i < 4 && drops.length < max; i++) {
      const head = d.head.clone();
      const speed = new Vector3((i - 1.5) * 0.45 + 0.3 * (Math.random() - 0.5), (0.9 + 0.7 * Math.random()) * Math.min(1.2, tall), 0.3 * (Math.random() - 0.5));
      drops.push({ held: false, root: head, head, tail: head.clone(), speed, size: d.size * mix(0.22, 0.42, Math.random()), grown: 1, ink: d.ink });
    }
  }

  function string(d: Drop, dt: number) {
    const [from, to] = d.ends!;
    const length = from.distanceTo(to);
    d.head.lerpVectors(from, to, 0.5);
    d.head.y -= 0.05 * length;
    d.tail.copy(from);
    d.grown += dt;
    d.size = (0.085 * (1 - 0.35 * (d.grown - 1))) / (0.5 + length);
    if (length < d.limit! && d.grown < d.limit! + 1) return;
    d.held = false;
    d.ends = undefined;
    d.head.lerp(from, 0.45 * Math.random());
    d.tail.lerp(d.head, 0.35);
    d.speed.randomDirection().multiplyScalar(0.5);
    d.grown = 1;
    d.size *= 0.6 + 0.7 * Math.random();
  }

  // The six parts stay tied by strings for a moment, and small splashes fly out of the gaps.
  function burst(spots: Vector3[]) {
    for (const d of [...drops])
      if (d.held) {
        place(base.copy(d.root));
        tear(d, 2);
      }
    // The six parts add 24 drops.
    drops.length = Math.min(drops.length, max - 24);
    spots.forEach((from, i) => {
      const to = spots[(i + 1) % spots.length];
      const limit = 1.1 + 0.5 * Math.random();
      for (const ends of [[from, to], [to, from]] as [Vector3, Vector3][])
        drops.push({ held: true, ends, limit, root: from, head: new Vector3(), tail: new Vector3(), speed: new Vector3(), size: 0.06, grown: 1, ink: green });
      for (const reach of [0.5, 0.75]) {
        const head = new Vector3().addVectors(from, to).multiplyScalar(reach);
        const speed = head.clone().setLength(1 + 1.6 * Math.random()).add(v.randomDirection().multiplyScalar(0.5));
        speed.y += 0.6;
        drops.push({ held: false, root: from, head, tail: head.clone(), speed, size: 0.018 + 0.03 * Math.random(), grown: 1, ink: green });
      }
    });
  }

  function fall(d: Drop, dt: number, toLocal: Matrix3, floor: number, whole: boolean, hit?: Hit) {
    d.speed.y -= 4.2 * dt;
    d.tail.sub(d.head);
    d.head.addScaledVector(d.speed, dt);
    const trail = Math.min(0.05, (1.7 * d.size) / (d.speed.length() + 0.01));
    d.tail.lerp(v.copy(d.speed).multiplyScalar(-trail), 1 - Math.exp(-11 * dt)).add(d.head);
    if (d.ground && d.head.y < d.ground) {
      splash(d, floor);
      if (d.cargo) broken.push(d.cargo);
      return false;
    }
    // The slime below swallows the drop.
    const met = hit?.(d.head, d.own);
    if (met === "ball" && d.cargo) broken.push(d.cargo);
    if (met) return false;
    const inside = !d.seat && whole && v.copy(d.head).applyMatrix3(toLocal).length() < 0.8;
    return !inside && d.head.y > (-floor * (5 - d.head.z)) / 5 - 0.25;
  }

  function step(dt: number, spin: Vector3, toLocal: Matrix3, floor: number, whole: boolean, hit?: Hit) {
    const turning = spin.length();
    const rate = 0.4 * Math.max(0, turning - 0.5) ** 1.6;
    due = rate ? due + dt * rate : 0;
    for (; due > 1; due--) if (drops.length < max) sprout(spin, rate);

    for (let i = drops.length - 1; i >= 0; i--) {
      const d = drops[i];
      if (d.ends) string(d, dt);
      const alive = d.ends || (d.held ? hang(d, dt, spin, turning) : fall(d, dt, toLocal, floor, whole, hit));
      if (!alive) drops.splice(i, 1);
    }
    for (const s of splashes) {
      s.z = Math.min(1, s.z + dt * 0.9);
      if (s.z === 1) s.w = 0;
    }
    drops.forEach((d, i) => {
      inks[i].copy(d.ink);
      const r = d.size * (0.35 + 0.65 * Math.min(1, d.grown));
      const stretch = Math.min(1, d.head.distanceTo(d.tail) / (r * 4));
      heads[i].set(d.head.x, d.head.y, d.head.z, r);
      tails[i].set(d.tail.x, d.tail.y, d.tail.z, r * mix(1, d.held ? 0.3 : 0.2, stretch));
    });
    return drops.length;
  }

  // All the hanging drops fall at once.
  function shed() {
    for (const d of drops) {
      if (!d.held) continue;
      base.copy(d.tail);
      tear(d, 0);
    }
  }

  return { drops, broken, heads, tails, inks, splashes, step, burst, leak, shed };
}
