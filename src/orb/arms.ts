import { Quaternion, Vector2, Vector3, Vector4 } from "three";
import { calm } from "../prefs";
import { ease } from "./pieces";

// A name in the units of the scene: its middle and half sizes. from is the name above it on a tall screen, -1 for the orb.
export type Seat = { x: number; y: number; wide: number; high: number; from: number };

// One spring for every coordinate.
function spring(at: Vector3, speed: Vector3, goal: Vector3, force: number, drag: number, dt: number) {
  speed.x += ((goal.x - at.x) * force - speed.x * drag) * dt;
  speed.y += ((goal.y - at.y) * force - speed.y * drag) * dt;
  speed.z += ((goal.z - at.z) * force - speed.z * drag) * dt;
  at.addScaledVector(speed, dt);
}

const six = <T,>(make: () => T) => Array.from({ length: 6 }, make);

// Arms of slime that grow out of the orb and hold the names. The orb drags them along, they stretch, lag behind and swing.
export function createArms() {
  const arms = six(() => ({ off: new Vector3(), speed: new Vector3(), mid: new Vector3(), midSpeed: new Vector3(), half: new Vector3(), halfSpeed: new Vector3(), rest: 0 }));
  const uniforms = {
    // Both ends of an arm, how far it bends in the middle and in the shape of an S, and the plate of its name.
    from: six(() => new Vector4()),
    to: six(() => new Vector4()),
    bow: six(() => new Vector3()),
    snake: six(() => new Vector3()),
    slabs: six(() => new Vector4()),
    twist: new Vector3(),
  };
  // The names around the orb and, after the split, the names under the six balls.
  let around: Seat[] = [];
  let under: Seat[] = [];
  let upright = false;
  let shown = false;
  let built = false;
  let fresh = true;
  let grip = 0;
  let hung = false;
  const { twist } = uniforms;
  // How much of an arm has grown.
  const out = (i: number) => ease(grip * 1.25 - 0.05 * i);
  const [mid, half, turn] = [new Vector3(), new Vector3(), new Quaternion()];

  // spots are the balls after the split, room and high are the half sizes of the screen.
  function step(dt: number, center: Vector3, spin: Vector3, still: boolean, room: number, high: number, spots?: Vector3[]) {
    const seats = spots ? under : around;
    const tall = spots ? high > room : upright;
    if (Boolean(spots) !== hung) {
      hung = Boolean(spots);
      fresh = true;
      grip = 0;
    }
    const on = (built || hung) && shown && still && seats.length > 0;
    grip = calm() ? Number(on) : Math.min(1, Math.max(0, grip + (on ? dt / 1.1 : -dt / 0.35)));
    if (!seats.length) return 0;
    // The roots stick to the turning skin for a while and slide back.
    twist.addScaledVector(spin, dt * 0.9).multiplyScalar(Math.exp(-dt * 2.6)).clampLength(0, 0.6);
    turn.setFromAxisAngle(mid.copy(twist).normalize(), twist.length());
    seats.forEach((seat, i) => {
      const { off, speed, mid: m, midSpeed, half: h, halfSpeed } = arms[i];
      const [from, to] = [uniforms.from[i], uniforms.to[i]];
      const side = Math.sign(spots ? spots[i].x : seat.x) || 1;
      const row = Math.sign(Math.round(seat.y / 0.4));
      const grown = out(i);
      if (spots) half.copy(spots[i]);
      else half.copy(center).multiplyScalar(calm() ? 0 : 0.3);
      if (spots && (fresh || calm())) off.copy(half);
      else spring(off, speed, half, 70, 5, dt);
      const edge = spots ? room - seat.wide - 0.1 : Infinity;
      const x = spots ? Math.min(edge, Math.max(-edge, off.x + (tall ? 0 : side * (0.64 + seat.wide)))) : seat.x + off.x - center.x;
      const y = spots ? off.y - (tall ? 0.56 + seat.high : 0) : seat.y + off.y - center.y;

      if (spots) from.set(spots[i].x + (tall ? 0 : side * 0.38), spots[i].y - (tall ? 0.38 : 0), spots[i].z, 0);
      else if (seat.from >= 0) from.set(uniforms.slabs[seat.from].x, uniforms.slabs[seat.from].y - uniforms.slabs[seat.from].w, 0, 0);
      else {
        mid.set(tall ? side * 0.42 : side * (row ? 0.74 : 0.84), tall ? -0.68 : row * 0.46, 0).applyQuaternion(turn);
        from.set(mid.x, mid.y, mid.z, 0);
      }
      to.set(tall ? x : x - side * (seat.wide - 0.08), y, 0, 0);
      mid.set(from.x, from.y, from.z);
      // It starts a little outside its root: an arm without any length would cut the orb.
      to.lerp(new Vector4(mid.x + (tall ? 0 : side * 0.12), mid.y - (tall ? 0.12 : 0), 0, 0), 1 - grown);
      uniforms.slabs[i].set(to.x + (tall ? 0 : side * (seat.wide - 0.08) * grown), to.y, seat.wide * grown, seat.high * grown);

      // The middle of the arm and its length follow the ends as if on springs.
      half.set(to.x, to.y, to.z).sub(mid).multiplyScalar(0.5);
      mid.add(half);
      if (fresh || calm() || grip < 0.05) {
        m.copy(mid);
        h.copy(half);
        midSpeed.set(0, 0, 0);
        halfSpeed.set(0, 0, 0);
      }
      spring(m, midSpeed, mid, 62 + 6 * i, 3.2, dt);
      spring(h, halfSpeed, half, 130 + 9 * i, 4.5, dt);
      uniforms.bow[i].copy(m).sub(mid).clampLength(0, 0.3);
      uniforms.snake[i].copy(half).sub(h).clampLength(0, 0.2);
      // An arm bends only across itself, otherwise it would tear in the middle.
      for (const bend of [uniforms.bow[i], uniforms.snake[i]]) bend[tall ? "y" : "x"] = 0;
      const length = half.length();
      if (fresh || grip < 1) arms[i].rest = length;
      // A stretched arm gets thinner.
      from.w = Math.min(1, grown * 2.5) * (seat.from < 0 ? 1 : 0.4) * Math.min(1.25, Math.max(0.78, Math.sqrt(arms[i].rest / Math.max(length, 0.05))));
      to.w = tall ? 1 : 0;
    });
    fresh = false;
    return grip;
  }

  // A place on the lower side of an arm, where a drop can hang. From 1 to 2 it runs along the plate of the name.
  function below(i: number, t: number, out: Vector3) {
    const [from, to] = [uniforms.from[i], uniforms.to[i]];
    if (t > 1) {
      const { x, y, z, w } = uniforms.slabs[i];
      return out.set(x + z * (t - 1.5) * 1.6, y - w - 0.02, 0.03);
    }
    const s = to.w ? t : t * t * (3 - 2 * t);
    out.set(from.x + (to.x - from.x) * t, from.y + (to.y - from.y) * s, from.z * (1 - s));
    return out.addScaledVector(uniforms.bow[i], 4 * t * (1 - t)).addScaledVector(uniforms.snake[i], Math.sin(2 * Math.PI * t)).setY(out.y - 0.04);
  }

  return {
    uniforms,
    step,
    below,
    out,
    // How far every name has moved from its usual place.
    shift: (i: number, out: Vector2) => out.set(arms[i].off.x, arms[i].off.y),
    lay(next: Seat[], portrait: boolean) {
      around = next;
      upright = portrait;
      fresh = true;
    },
    // The place of a name under a ball: its middle and half of its width.
    seat: (i: number) => uniforms.slabs[i],
    layUnder(next: Seat[]) {
      under = next;
    },
    // The names wait for the slime under them.
    ready() {
      built = true;
    },
    show(on: boolean) {
      shown = on;
    },
  };
}

export const armsCode = `
uniform vec4 from[6], to[6], slabs[6];
uniform vec3 bow[6], snake[6];
uniform float grip, stir;
// The arms that the ray can touch, one bit for each.
int arms = 0;
int held = 0;
int owner = 0;

float arm(vec3 p, int i) {
  vec3 a = from[i].xyz, way = to[i].xyz - a;
  bool tall = to[i].w > .5;
  vec3 axis = tall ? way / max(dot(way, way), 1e-4) : vec3(1. / way.x, 0, 0);
  float t = clamp(dot(p - a, axis), 0., 1.), s = tall ? t : t * t * (3. - 2. * t), n = float(i);
  vec3 c = a + way * vec3(tall ? t : t, s, s) + 4. * t * (1. - t) * bow[i] + sin(6.2832 * t) * snake[i];
  float shake = stir * .14 * sin(t * 13. - time * 15. + n * 2.) * t * (1. - t);
  c += tall ? vec3(shake, 0, 0) : vec3(0, shake, 0);
  float slope = tall ? 0. : (6. * t * (1. - t) * way.y + 4. * (1. - 2. * t) * bow[i].y) * axis.x;
  vec3 q = p - c;
  // Thick at the orb, thin in the middle. Lumps of slime run along it.
  float r = .040 + .17 * exp(-t * t * 34.) + .045 * t * t * t;
  r += .017 * pow(.5 + .5 * sin(t * 8. - time * 1.5 + n * 2.1), 5.) + .008 * sin(t * 23. + time * .8 + n);
  r *= from[i].w;
  float low = smoothstep(.2 * r, -r, q.y);
  r += .034 * low * smoothstep(.35, 1., sin(p.x * 17. + n) * sin(p.x * 7.3 + n * 5. + time * .25)) * from[i].w;
  float d = length(q * vec3(1, vec2(1. / sqrt(1. + slope * slope)))) - r;
  // A swinging arm is steeper than it seems, so the ray goes with care.
  if (tall) d *= .65;

  vec4 b = slabs[i];
  float round_ = min(b.w, .13);
  vec3 e = p - vec3(b.xy, 0);
  e.z *= 1.7;
  float under = smoothstep(0., -b.w, e.y);
  float runs = smoothstep(.1, 1., sin(e.x * 21. + n * 3.) * sin(e.x * 8.7 + n * 7. + time * .2) + .25 * sin(e.x * 47.));
  round_ += .05 * under * runs * step(.01, b.w);
  vec2 w = abs(e.xy) - b.zw + min(b.w, .13);
  float plate = length(vec3(max(w, 0.), e.z)) + min(max(w.x, w.y), 0.) * .25 - round_ - .006 * sin(e.x * 9. + time * .9 + n);
  return b.w > .01 ? merge(d, plate * .8, .11) : d;
}

void grab(vec2 p) {
  for (int i = ZERO; i < 6 && grip > 0. && held < 4; i++) {
    vec2 low = min(min(from[i].xy, to[i].xy), slabs[i].xy - slabs[i].zw), high = max(max(from[i].xy, to[i].xy), slabs[i].xy + slabs[i].zw);
    vec2 out_ = max(low - p, p - high);
    if (max(out_.x, out_.y) < .5) { arms |= 1 << i; held++; }
  }
}
`;
