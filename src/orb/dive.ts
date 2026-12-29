import { calm } from "../prefs";
import { Vector2, Vector3, Vector4 } from "three";
import { ease } from "./pieces";

const far = 5;
const near = 0.4;
// How far the camera stops from an open part, in its sizes.
const close = 3.2;
const narrow = 0.31;
// How wide the camera looks inside every ball.
export const wide = [0.95, 0.72, 0.8, 0.72, 0.74, 0.8];
const flight = 1.7;
const approach = 1.1;

const slide = (value: number, up: boolean, step: number) => Math.min(1, Math.max(0, value + (up ? step : -step)));

// The camera: it hangs in front of the scene, flies through the shell into one of the balls and there up to one of its parts.
export function createDive() {
  const eye = new Vector3(0, 0, far);
  const aim = new Vector2();
  const look = new Vector2();
  const shot = new Vector3();
  const state = { target: -1, part: -1, ball: 0, depth: 0, near: 0, lens: narrow, still: false, stop: close, lift: 0 };
  let last = 0;
  let reach = 0;
  let free = 1;

  // Returns true at the moment when the camera goes through the shell.
  function move(dt: number) {
    const { target, depth } = state;
    if (target >= 0 && depth === 0) state.ball = target;
    // From one ball to another the way leads through the common view.
    const inward = target === state.ball;
    const inside = inward && state.part >= 0;
    if (inside && state.near === 0) last = state.part;
    state.depth = slide(depth, inward, calm() ? 1 : dt / flight);
    state.near = slide(state.near, inside && depth > 0.9 && state.part === last, calm() ? 1 : dt / approach);
    return inward && depth < 0.82 && state.depth >= 0.82;
  }

  function place(dt: number, spots: Vector3[], center: Vector3, pointer: Vector2, pods: Vector4[], portrait: boolean, whole: number) {
    const u = ease(state.depth);
    const away = far * (near / far) ** u;
    const spot = spots[state.ball];
    const shift = ((1 - ease(u * 1.3)) * away) / far;
    state.lens = narrow + (wide[state.ball] - narrow) * ease((u - 0.55) / 0.45);
    if (Number.isFinite(pointer.x) && !calm()) look.lerp(pointer, 1 - Math.exp(-dt * 3));
    const n = ease(state.near);
    // While a topic is read, the camera does not sway.
    free += (Number(!state.still) - free) * (1 - Math.exp(-dt * 6));
    const sway = (free * 0.035 * u * (1 - 0.8 * n)) / Math.max(1.5, look.length());
    eye.set(spot.x - (spot.x + center.x) * shift, spot.y - (spot.y + center.y) * shift, spot.z * u + away);
    const { x, y, z, w } = pods[last];
    // On a tall screen the ball makes room for the text of the topic.
    const back = portrait ? 1 - free : 0;
    state.stop = close * (1 + 0.8 * back);
    if (state.part === last) reach = state.stop * w;
    eye.lerp(shot.set(x, y + 0.015, z + reach), n);
    eye.x += look.x * sway;
    eye.y += look.y * sway;
    // Inside, the scene hangs a little lower to leave room for the title. A part moves aside for its topics.
    aim.copy(look).multiplyScalar((-0.8 * sway) / near);
    aim.x += portrait ? 0 : 0.42 * n;
    // On a tall screen the whole orb hangs higher, over the names of the sections.
    state.lift = portrait ? 0.6 * whole * (1 - u) : 0;
    aim.y -= state.lift / far;
    aim.y += u * (portrait ? 0.05 - (0.7 + 0.12 * back) * n : 0.07 * (1 - n));
  }

  return { eye, aim, state, move, place };
}
