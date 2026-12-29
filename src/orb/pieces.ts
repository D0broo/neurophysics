import { calm } from "../prefs";
import { Matrix4, Quaternion, Vector3, Vector4 } from "three";

// Seen along (1, 1, 1), the six directions form a hexagon in the order of the sections.
export const anchors = [
  [0.36, 0.05, 0.03],
  [-0.05, -0.35, 0.07],
  [0.06, -0.04, 0.37],
  [-0.35, 0.08, -0.04],
  [0.04, 0.36, -0.06],
  [-0.03, 0.03, -0.36],
].map((p) => new Vector3(...p));

const hexagon = new Quaternion()
  .setFromRotationMatrix(
    new Matrix4().makeBasis(
      new Vector3(2, -1, -1).normalize(),
      new Vector3(0, 1, -1).normalize(),
      new Vector3(1, 1, 1).normalize(),
    ),
  )
  .invert();

const swellTime = 0.6;
export const ease = (x: number) => {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
};

// The side of the screen that fits the balls with their names after the split.
export const roomOf = (width: number, height: number) => (width > height ? Math.min(height, width / 1.9) : Math.min(width, height / 1.75));

type Phase = "whole" | "swell" | "apart" | "join";

export function createPieces(home: (i: number) => Vector3) {
  const spots = anchors.map((p) => p.clone());
  const speeds = anchors.map(() => new Vector3());
  // xyz is the direction of stretching, w is its amount.
  const pulls = anchors.map(() => new Vector4(0, 1, 0, 0));
  const pullSpeeds = anchors.map(() => 0);
  const pose = new Quaternion();
  const goal = new Vector3();
  const state = { phase: "whole" as Phase, open: 0, tint: 0, ready: false };
  let clock = 0;
  let time = 0;

  function enter(phase: Phase) {
    state.phase = phase;
    clock = 0;
  }

  function slot(i: number, wide: number, tall: number) {
    const side = i > 0 && i < 4 ? 1 : -1;
    // From the top row to the bottom one.
    const row = [0, 0, 1, 2, 2, 1][i] - 1;
    // In a wide window the names hang at the sides of the balls, as around the whole orb, otherwise under them.
    if (wide > tall) goal.set(side * (row ? 0.69 : 1.33), -0.86 * row - 0.08, 0);
    else goal.set(side * 0.78, 0.36 - Math.min(1.95, tall - 1.4) * row, 0);
    if (!calm()) goal.y += 0.02 * Math.sin(time * 0.9 + i * 1.7);
    return goal;
  }

  function step(dt: number, wide: number, tall: number) {
    clock += dt;
    time += dt;
    pose.setFromAxisAngle(goal.set(0, 0, 1), (120 * Math.PI) / 180).multiply(hexagon);

    const { phase } = state;
    const moving = phase === "apart" || phase === "join";
    let far = 0;
    let reach = 0;
    spots.forEach((p, i) => {
      const v = speeds[i];
      if (moving) {
        const to = phase === "apart" ? slot(i, wide, tall) : home(i);
        if (calm()) p.copy(to);
        else {
          const [k, c] = phase === "apart" ? [1 + 13 * ease(clock / 1.1), 4] : [14, 5.2];
          v.addScaledVector(goal.copy(to).sub(p), k * dt).multiplyScalar(Math.exp(-c * dt));
          p.addScaledVector(v, dt);
        }
        far = Math.max(far, p.distanceTo(phase === "apart" ? p : home(i)));
      } else {
        p.copy(home(i));
        if (phase === "swell" && !calm()) p.multiplyScalar(1 + 0.3 * ease(clock / swellTime));
        v.set(0, 0, 0);
      }
      reach += p.length() / 6;

      const fast = v.length();
      const pull = pulls[i];
      if (fast > 0.15) pull.set(v.x / fast, v.y / fast, v.z / fast, pull.w);
      pullSpeeds[i] += ((Math.min(0.32, fast * 0.11) - pull.w) * 330 - pullSpeeds[i] * 5) * dt;
      pull.w = Math.min(0.4, Math.max(-0.35, pull.w + pullSpeeds[i] * dt));
    });
    state.open = ease((reach - 0.46) / 0.5);
    state.tint = Math.min(1, Math.max(0, state.tint + (phase === "apart" ? dt / 1.1 : -dt / 1.1)));

    if (phase === "swell" && state.ready && clock > (calm() ? 0 : swellTime)) {
      enter("apart");
      if (!calm()) spots.forEach((p, i) => speeds[i].set(p.x, p.y, 0).setLength(0.9));
      return "tear";
    }
    if (phase === "join" && clock > 0.4 && (far < 0.012 || clock > 2.5)) {
      enter("whole");
      return "joined";
    }
  }

  const settled = () => state.phase === "apart" && clock > 0.7;

  function at(x: number, y: number) {
    if (!settled()) return -1;
    return spots.findIndex((p) => Math.hypot(x - p.x, y - p.y) < 0.52);
  }

  function tap(x: number, y: number) {
    if (state.phase === "whole" && Math.hypot(x, y) < 1.05) enter("swell");
    else if (at(x, y) < 0 && (settled() || (state.phase === "swell" && !state.ready))) enter("join");
    return state.phase;
  }

  // The shell trembles when the camera goes through it and when a drop falls on it.
  function poke(i: number, y = 0, force = 2.5) {
    pulls[i].set(0, y, 1 - y, pulls[i].w);
    pullSpeeds[i] += force;
  }

  return { spots, pulls, pose, state, step, settled, at, tap, poke };
}
