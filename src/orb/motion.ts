import { calm } from "../prefs";
import { Color, LinearSRGBColorSpace, Matrix3, Matrix4, Quaternion, Vector2, Vector3, Vector4 } from "three";
import { createArms } from "./arms";
import { createCrumbs, gearTurn } from "./crumbs";
import { createDive } from "./dive";
import { createDrops } from "./drops";
import { seats } from "../Home";
import { sections } from "../sections";
import { tones } from "./dyes";
import { anchors, createPieces, ease } from "./pieces";
import { maxPods, placePods, type World } from "./worlds";

const idle = new Vector3(0.05, 0.22, 0);
const maxSpin = 14;
// How fast the time runs inside every ball: slowly enough to click its parts.
const paces = [0.55, 1, 0.8, 0.6, 1, 1];

export function createMotion() {
  const turn = new Quaternion();
  const core = new Quaternion();
  const spin = new Vector3();
  const axis = new Vector3(0, 1, 0);
  const drag = new Vector3();
  const center = new Vector3();
  const lobes = anchors.map((p) => p.clone());
  const pulls = anchors.map(() => new Vector4(0, 1, 0, 0));
  const clumps = anchors.map(() => new Vector3());
  const seeds = Array.from({ length: 30 }, () => respawn(new Vector4(), 0.85));
  const bubbles = seeds.map((b) => b.clone());
  const owners = seeds.map(() => 0);
  const toLocal = new Matrix3();
  const drops = createDrops((local) => deform(local.applyQuaternion(turn)));
  const spot = new Vector3();
  const pieces = createPieces((i) => deform(spot.copy(anchors[i]).applyQuaternion(turn)));
  const { state } = pieces;
  const arms = createArms();
  // The orb is pulled after the pointer as if on a rubber band and springs back.
  const tug = new Vector3();
  const lean = new Vector3();
  const leanSpeed = new Vector3();
  // The small insides come out once, together with the first arms.
  let rich = 0;
  let grip = 0;
  // How strongly the slime of the arms is shaken.
  let stir = 0;
  const leaks = [0, 1, 1.6];
  const dive = createDive();
  const pointer = new Vector2(Infinity, 0);
  // How brightly each ball is lit under the pointer, from 0 to 1.
  const lit = anchors.map(() => 0);
  // The section to fly into, -1 for the common view.
  let wish = -1;
  let hot = -1;
  // The section whose name is under the pointer while the orb is whole, and how brightly its clump glows.
  let call = -1;
  const called = anchors.map(() => 0);
  let pace = 1;
  const pods = Array.from({ length: maxPods }, () => new Vector4(0, 0, -9, 0));
  const tilts = pods.map(() => 0);
  // What the balls ride on: the orbits of the atom, the ring around the coil or the places on the waves.
  const orbits = pods.map(() => new Vector3());
  // The turns of the small gears in mechanics.
  const spins = pods.map(() => 0);
  const crumbs = createCrumbs();
  const podLit = pods.map(() => 0);
  // Colours as they are seen, without the conversion that three.js does.
  const hues = sections.map(({ hues }) => pods.map((_, i) => new Color().setStyle(hues[i % hues.length], LinearSRGBColorSpace)));
  const podHue = pods.map(() => new Color());
  // The angles of the electrons on the three orbits.
  const whirl = new Vector3(0, 1, 2);
  let held = false;
  let time = 0;
  let speed = 0;
  let squash = 0;
  let squashSpeed = 0;
  let jelly = 0;
  let jellySpeed = 0;

  const scratch = new Vector3();
  const delta = new Quaternion();
  const matrix = new Matrix4();

  function respawn(b: Vector4, reach: number) {
    const v = new Vector3().randomDirection().multiplyScalar(reach * Math.cbrt(Math.random()));
    return b.set(v.x, v.y, v.z, 0.014 + 0.045 * Math.random() ** 2);
  }

  function rotate(v: Vector3, angle: number) {
    if (angle < 1e-6) return;
    turnBy(delta.setFromAxisAngle(scratch.copy(v).normalize(), angle));
  }

  function turnBy(delta: Quaternion) {
    turn.premultiply(delta).normalize();
    for (const b of seeds) {
      scratch.set(b.x, b.y, b.z).applyQuaternion(delta);
      b.set(scratch.x, scratch.y, scratch.z, b.w);
    }
  }

  function deform(v: Vector3) {
    const along = 1 - squash;
    const across = 1 / Math.sqrt(along);
    return v.multiplyScalar(across).addScaledVector(axis, (v.dot(axis) / across) * (along - across));
  }

  // Drops leak from the bottom of the orb and from the arms all the time.
  function leak(dt: number, floor: number, grip: number, whole: boolean, portrait: boolean) {
    leaks[0] -= dt;
    leaks[1] -= dt * (1 + 3 * stir);
    if (leaks[0] < 0) {
      leaks[0] = (0.5 + 0.9 * Math.random()) * (whole ? 1 : 0.6);
      const v = new Vector3((Math.random() - 0.5) * 0.9, -1, (Math.random() - 0.2) * 0.8).normalize();
      if (whole) drops.leak((out) => deform(out.copy(v)).multiplyScalar(0.96), undefined, floor, 0.03 + 0.045 * Math.random() ** 2);
      else {
        const i = Math.floor(Math.random() * 6);
        v.z = Math.abs(v.z);
        // On a tall screen the name hangs right under the ball, so the drop runs off the name.
        const s = 1.15 + 0.7 * Math.random();
        const seat = portrait ? (out: Vector3) => arms.below(i, s, out) : (out: Vector3) => out.copy(v).multiplyScalar(0.45).add(pieces.spots[i]);
        drops.leak(seat, tones[i], floor, 0.05 + 0.035 * Math.random() ** 2, i, i);
      }
    }
    if (leaks[1] < 0 && grip === 1) {
      leaks[1] = 0.22 + 0.4 * Math.random();
      const i = Math.floor(Math.random() * 6);
      const t = 0.12 + 1.88 * Math.random();
      const size = 0.02 + 0.026 * Math.random() ** (whole ? 2 : 1);
      drops.leak((out) => arms.below(i, t, out), tones[i], floor, size, i, !whole && size > 0.03 ? i : undefined);
    }
  }

  // A drop that falls on another ball makes it tremble, a name just swallows it.
  function hit(at: Vector3, own?: number) {
    const ball = pieces.spots.findIndex((p, i) => i !== own && p.distanceTo(at) < 0.45);
    if (ball >= 0) {
      pieces.poke(ball, 1, -0.9);
      return "ball";
    }
    const name = arms.uniforms.slabs.some(({ x, y, z, w }, i) => i !== own && Math.abs(at.x - x) < z && Math.abs(at.y - y) < w);
    return name ? "name" : undefined;
  }

  function placeParts(dt: number, wide: number, tall: number) {
    const { ball, depth, near, part } = dive.state;
    const u = ease(depth);
    const slow = (hot >= 0 ? 0.12 : 1) * (1 - 0.6 * near);
    pace += (1 + (paces[ball] * slow - 1) * u - pace) * (1 - Math.exp(-dt * 6));
    if (calm() && depth === 1) pace = 0;
    [1.9, 2.2, 2.5].forEach((speed, n) => whirl.setComponent(n, whirl.getComponent(n) + speed * (1 - 0.6 * u) * dt * pace));
    const world: World = { time, spot: pieces.spots[ball], clump: clumps[ball], portrait: tall > wide, room: wide / Math.min(wide, tall, Math.max(wide, tall) / 1.4) };
    placePods(ball, world, pods, tilts, orbits, spins);
    if (depth > 0.5) {
      const { eye, aim, state: { lens } } = dive;
      const way = new Vector3((pointer.x / 1.55) * lens + aim.x, (pointer.y / 1.55) * lens + aim.y, -1);
      if (!Number.isFinite(way.x)) way.set(0, 0, 1);
      crumbs.step(dt * Math.max(pace, 0.5), ball, time, pieces.spots[ball], clumps[ball], { from: eye.clone().sub(pieces.spots[ball]), way, lens });
    }
    const grown = ease((depth - 0.62) / 0.33);
    pods.forEach((p, i) => {
      podHue[i].copy(hues[ball][i]);
      podLit[i] += (Number(i === hot || i === part) - podLit[i]) * (1 - Math.exp(-dt * 9));
      p.w *= grown * (1 + 0.14 * podLit[i]) * (i === part ? 1 : 1 - ease(near));
    });
    return u;
  }

  function step(frame: number, wide: number, tall: number) {
    const dt = Math.min(frame, 1 / 30);
    time += dt * pace;

    if (state.phase !== "whole") {
      spin.set(0, 0, 0);
      const next = turn.clone().slerp(pieces.pose, calm() ? 1 : 1 - Math.exp(-dt * 8));
      turnBy(delta.copy(turn).invert().premultiply(next));
      if (state.phase === "swell") jellySpeed += Math.sin(time * 47) * 32 * dt;
    } else if (held) {
      rotate(drag, drag.length());
      spin.lerp(drag.divideScalar(dt).clampLength(0, maxSpin), 1 - Math.exp(-dt / 0.04));
      drag.set(0, 0, 0);
    } else if (call >= 0 && !calm()) {
      // The orb turns the clump of this section towards its name.
      const [side, row] = seats[call];
      const from = new Vector3().copy(anchors[call]).applyQuaternion(turn).normalize();
      const all = new Quaternion().setFromUnitVectors(from, new Vector3(0.75 * side, -0.4 * row, 0.65).normalize());
      spin.multiplyScalar(Math.exp(-dt * 6));
      turnBy(new Quaternion().slerp(all, 1 - Math.exp(-dt * 3.5)));
    } else {
      if (calm()) spin.set(0, 0, 0);
      else spin.lerp(idle, 1 - Math.exp(-dt * 2));
      rotate(spin, spin.length() * dt);
    }
    core.slerp(turn, 1 - Math.exp(-dt * 6));

    const before = speed;
    speed = spin.length();
    if (speed > 0.1) axis.lerp(scratch.copy(spin).divideScalar(speed), 1 - Math.exp(-dt * 8)).normalize();
    if (calm()) squash = jelly = 0;
    else {
      squashSpeed += ((0.3 * (1 - Math.exp(-speed / 7)) - squash) * 330 - squashSpeed * 5) * dt;
      squash = Math.min(0.45, Math.max(-0.3, squash + squashSpeed * dt));
      jellySpeed += (speed - before) * 0.35 - (jelly * 420 + jellySpeed * 5) * dt;
      jelly = Math.min(0.2, Math.max(-0.2, jelly + jellySpeed * dt));
      const goal = scratch.copy(tug).multiplyScalar(0.42 / (1 + tug.length()));
      leanSpeed.addScaledVector(goal.sub(lean), 130 * dt).multiplyScalar(Math.exp(-7 * dt));
      lean.addScaledVector(leanSpeed, dt);
      center.set(0.03 * Math.sin(time * 0.53), 0.055 * Math.sin(time * 0.9), 0).add(lean);
    }
    const whole = state.phase === "whole";
    const apart = pieces.settled() && wish < 0 && dive.state.depth < 0.1;
    grip = arms.step(dt, center, spin, whole || apart, wide, tall, state.phase === "apart" || state.phase === "join" ? pieces.spots : undefined);
    if (grip > 0) rich = Math.min(1, rich + dt / 0.8);
    stir += (Math.min(1, speed / 7 + leanSpeed.length() * 0.5) - stir) * (1 - Math.exp(-dt * (speed / 7 > stir ? 10 : 2)));
    if ((whole || apart) && !calm()) leak(dt, tall + dive.state.lift, grip, whole, tall > wide);

    if (wish >= 0 && state.phase === "whole") pieces.tap(0, 0);
    const event = pieces.step(dt, wide, tall);
    if (event === "tear") {
      seeds.forEach((b, i) => {
        const far = pieces.spots.map((p) => p.distanceTo(scratch.set(b.x, b.y, b.z)));
        owners[i] = far.indexOf(Math.min(...far));
      });
      drops.burst(pieces.spots);
    }
    if (event === "joined") jellySpeed += 1.5;

    dive.state.target = pieces.settled() ? wish : -1;
    if (dive.move(dt) && !calm()) pieces.poke(wish);
    called.forEach((v, i) => (called[i] = v + (Number(i === call) - v) * (1 - Math.exp(-dt * 7))));
    const away = wish < 0 && dive.state.depth < 0.1;
    const over = away ? pieces.at(pointer.x, pointer.y) : -1;
    lit.forEach((v, i) => (lit[i] = v + (Number(i === over) - v) * (1 - Math.exp(-dt * 10))));

    clumps.forEach((c, i) => {
      const t = time * 0.35 + i * 2.1;
      c.copy(anchors[i]).multiplyScalar(1.35 + 0.18 * Math.sin(t * 1.3));
      c.x += 0.09 * Math.sin(t);
      c.y += 0.09 * Math.cos(t * 1.17);
      c.z += 0.09 * Math.sin(t * 0.83 + 1);
      deform(c.applyQuaternion(core));
      scratch.set(Math.sin(t), Math.cos(t * 1.17), Math.sin(t * 0.83 + 1)).multiplyScalar(0.07);
      // The middle of these two is taken by the prism and by the nucleus, so the clump flies around it.
      if (i > 3) scratch.set(0.27 * Math.sin(t), 0.25 * Math.cos(t), 0.12);
      // In mechanics it keeps to the free place between the gears.
      if (i === 0) scratch.set(-0.14 + 0.02 * Math.sin(t), 0.25 + 0.02 * Math.cos(t), 0.09).applyMatrix3(gearTurn(time));
      c.lerp(scratch.add(pieces.spots[i]), state.open);
    });
    const within = placeParts(dt, wide, tall);
    dive.place(dt, pieces.spots, center, pointer, pods, tall > wide, 1 - state.open);
    seeds.forEach((b, i) => {
      if (!calm()) b.y += dt * (0.012 + b.w * 0.7);
      const r = Math.hypot(b.x, b.y, b.z);
      if (r > 0.93) respawn(b, 0.6);
      deform(scratch.set(b.x, b.y, b.z));
      scratch.lerp(spot.set(b.x, b.y, b.z).multiplyScalar(0.42).add(pieces.spots[owners[i]]), state.open);
      bubbles[i].set(scratch.x, scratch.y, scratch.z, b.w * Math.min(1, (0.93 - r) * 12));
    });

    const along = 1 / (1 - squash);
    const across = 1 / Math.sqrt(along);
    const { x, y, z } = axis;
    const k = along - across;
    toLocal
      .setFromMatrix4(matrix.makeRotationFromQuaternion(turn))
      .transpose()
      .multiply(
        new Matrix3(
          across + k * x * x, k * x * y, k * x * z,
          k * x * y, across + k * y * y, k * y * z,
          k * x * z, k * y * z, across + k * z * z,
        ),
      );
    pieces.spots.forEach((p, i) => {
      lobes[i].copy(p).applyMatrix3(toLocal);
      const { x, y, z, w } = pieces.pulls[i];
      scratch.set(x, y, z).applyMatrix3(toLocal).normalize();
      pulls[i].set(scratch.x, scratch.y, scratch.z, w);
    });
    const count = calm() ? 0 : drops.step(dt, spin, toLocal, tall, state.phase === "whole", apart ? hit : undefined);
    return { time, within, jelly, count, open: state.open, tint: state.tint, grip, stir, rich };
  }

  return {
    step,
    center,
    arms,
    lobes,
    pulls,
    spots: pieces.spots,
    tap: pieces.tap,
    at: pieces.at,
    // Whether the orb or one of the six balls is at this place.
    over: (x: number, y: number) => (state.phase === "whole" ? Math.hypot(x, y) < 1.05 : pieces.at(x, y) >= 0),
    eye: dive.eye,
    aim: dive.aim,
    dive: dive.state,
    pods,
    podLit,
    tilts,
    orbits,
    spins,
    crumbs,
    podHue,
    whirl,
    enter(section: number, part: number, still: boolean) {
      wish = section;
      dive.state.part = part;
      dive.state.still = still;
    },
    // The part under the pointer: everything slows down to let it be clicked.
    hold(part: number) {
      hot = part;
    },
    lit,
    called,
    call(section: number) {
      call = section;
    },
    // The section to which the camera flies or in which it is, -1 for the common view.
    wish: () => wish,
    whole: () => state.phase === "whole",
    // Whether the six balls are apart.
    split: () => state.phase === "apart" || state.phase === "join",
    point(x: number, y: number) {
      pointer.set(x, y);
    },
    clumps,
    bubbles,
    drops,
    toLocal,
    allowSplit(on: boolean) {
      state.ready = on;
    },
    grab() {
      if (state.phase !== "whole") return;
      held = true;
      drag.set(0, 0, 0);
      jellySpeed += 0.5;
    },
    pull(x: number, y: number) {
      if (!held) return;
      drag.add(scratch.set(y, x, 0));
      tug.add(scratch.set(x, -y, 0).multiplyScalar(0.3));
    },
    release() {
      if (!held) return;
      held = false;
      tug.set(0, 0, 0);
      jellySpeed += 1.2 + speed * 0.28;
      squashSpeed -= speed * 0.25;
    },
  };
}
