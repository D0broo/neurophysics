import { Matrix3, Vector3, Vector4 } from "three";
import { calm } from "../prefs";

const { sin, cos, PI, hypot, sign, abs, max, min } = Math;

// Clumps of pixels inside a section. Every cube flies on its own: it goes around solid things,
// scatters before the pointer and comes back to its clump.
export const maxFlocks = 6;
export const maxCubes = 48;

// Places in the grid of a clump, the inner ones first.
const cells = Array.from({ length: 512 }, (_, i) => new Vector3((i % 8) - 3.5, ((i >> 3) % 8) - 3.5, (i >> 6) - 3.5))
  .map((cell, i) => ({ cell, far: cell.length() + 1.6 * abs(sin(i * 127.1)) }))
  .sort((a, b) => a.far - b.far)
  .slice(0, maxCubes)
  .map(({ cell }) => cell);
const noise = Array.from({ length: maxFlocks * maxCubes }, () => new Vector3().randomDirection());

// The same turns as in the shaders, columns first.
const turnY = (a: number) => new Matrix3().fromArray([cos(a), 0, sin(a), 0, 1, 0, -sin(a), 0, cos(a)]);
const turnX = (a: number) => new Matrix3().fromArray([1, 0, 0, 0, cos(a), -sin(a), 0, sin(a), cos(a)]);
const turnZ = (a: number) => new Matrix3().fromArray([cos(a), sin(a), 0, -sin(a), cos(a), 0, 0, 0, 1]);

export const gearTurn = (time: number) => turnY(0.5 + 0.22 * sin(time * 0.37)).multiply(turnX(-0.32 + 0.12 * sin(time * 0.29)));
const coilTurn = (time: number) => turnX(-0.5 - 0.12 * sin(time * 0.5)).multiply(turnZ(0.35));

// The gears as discs: the middle, the radius with the teeth and half of the thickness. The third one covers a pair on one axle.
const discs = [
  [-0.11, -0.03, 0, 0.2, 0.04],
  [0.128, -0.1675, 0, 0.125, 0.04],
  [0.125, 0.135, -0.04, 0.14, 0.08],
  [0.125, 0.135, -0.08, 0.19, 0.04],
];
const pitch = 0.085;

// Where a cube has to fly to get around the gears: along the face to the rim, then over it.
function detour(p: Vector3, goal: Vector3) {
  for (const [x, y, z, r, h] of discs) {
    const side = sign(p.z - z) || 1;
    const u = (p.z - z) / (p.z - goal.z);
    const crosses = side * (goal.z - z) < 0 && hypot(p.x + (goal.x - p.x) * u - x, p.y + (goal.y - p.y) * u - y) < r;
    if (crosses) {
      const l = hypot(p.x, p.y) + 1e-4;
      const free = discs.every(([x, y, , r]) => hypot(p.x - x, p.y - y) > r + 0.004);
      if (free) goal.set(p.x, p.y, z - side * (h + 0.03));
      else goal.set(p.x + (0.07 * p.x) / l, p.y + (0.07 * p.y) / l, z + side * (h + 0.01));
      return;
    }
    if (hypot(goal.x - x, goal.y - y) < r && abs(goal.z - z) < h) goal.z = z + side * h;
  }
}

function pushOut(section: number, p: Vector3) {
  if (section === 0)
    for (const [x, y, z, r, h] of discs) {
      const l = hypot(p.x - x, p.y - y) + 1e-4;
      const [rim, face] = [r - l, h - abs(p.z - z)];
      if (rim < 0 || face < 0) continue;
      if (face < rim) p.z = z + (sign(p.z - z) || 1) * h;
      else p.set(x + ((p.x - x) / l) * r, y + ((p.y - y) / l) * r, p.z);
    }
  else {
    const l = hypot(p.x, p.z) + 1e-4;
    const a = Math.atan2(p.x, p.z) / (2 * PI);
    const y = (max(-2, min(2, Math.round(p.y / pitch - a))) + a) * pitch;
    const [out, up] = [l - 0.215, p.y - y];
    const d = hypot(out, up) + 1e-4;
    if (d > 0.024) return;
    const k = 0.024 / d;
    p.set((p.x / l) * (0.215 + out * k), y + up * k, (p.z / l) * (0.215 + out * k));
  }
}

export type Ray = { from: Vector3; way: Vector3; lens: number };

export function createCrumbs() {
  const data = new Float32Array(maxFlocks * maxCubes * 4);
  // The middle and the size of every clump together with its scattered cubes.
  const flocks = Array.from({ length: maxFlocks }, () => new Vector4());
  const rolls = flocks.map(() => new Matrix3());
  const places = noise.map(() => new Vector3());
  const speeds = noise.map(() => new Vector3());
  const goal = new Vector3();
  const middle = new Vector3();
  const o = new Vector3();
  const p = new Vector3();
  let last = -1;

  function step(dt: number, section: number, time: number, spot: Vector3, clump: Vector3, ray: Ray) {
    const fresh = section !== last || calm();
    last = section;
    const solid = section === 0 || section === 2;
    const frame = section === 0 ? gearTurn(time) : coilTurn(time);
    const back = frame.clone().transpose();
    for (let i = 0; i < maxFlocks; i++) {
      const flock = flocks[i].set(0, 0, 0, 0);
      const inner = i === 5;
      if (inner && section !== 0 && section !== 2 && section !== 3) continue;
      const turn = 2.4 * i + 1.7 * section + time * 0.07;
      if (inner) middle.copy(clump).sub(spot);
      else middle.set(0.36 * cos(turn), 0.25 * sin(turn + 0.4) + 0.03 * sin(time * 0.5 + i), -0.3 + 0.085 * i);
      // In mechanics they swim to and fro through the gears.
      if (!inner && section === 0) middle.set(0.27 * cos(turn), 0.19 * sin(turn + 0.4), 0.17 * cos(time * 0.3 + i * 1.3));
      const cube = 0.26 * (inner ? 0.046 : 0.03 + 0.012 * ((i * 0.37 + section * 1.7) % 1));
      const roll = rolls[i].copy(turnY(time * 0.25 + i)).multiply(turnX(time * 0.17 + i * 2));
      const unroll = roll.clone().transpose();
      for (let k = 0; k < maxCubes; k++) {
        const n = i * maxCubes + k;
        const [place, speed, own] = [places[n], speeds[n], noise[n]];
        goal.copy(cells[k]).multiplyScalar(cube).applyMatrix3(unroll).add(middle);
        if (fresh) {
          place.copy(goal);
          speed.set(0, 0, 0);
        }
        if (!calm()) {
          // Away from the line on which the pointer looks.
          o.copy(goal).sub(ray.from);
          const along = o.dot(ray.way) / ray.way.lengthSq();
          const reach = 0.24 * ray.lens * along;
          const gap = o.addScaledVector(ray.way, -along).length();
          if (along > 0 && gap < reach) goal.addScaledVector(o, (1.35 * (1 - gap / reach) * reach * 0.6) / (gap + 0.004)).addScaledVector(own, 0.5 * (reach - gap));
          if (section === 0) {
            p.copy(place).applyMatrix3(back);
            detour(p, goal.applyMatrix3(back));
            goal.applyMatrix3(frame);
          }
          const firm = 70 + 40 * own.x;
          speed.addScaledVector(goal.sub(place), firm * dt).multiplyScalar(Math.exp(-13 * dt));
          place.addScaledVector(speed, dt);
          if (solid) {
            pushOut(section, p.copy(place).applyMatrix3(back));
            place.copy(p.applyMatrix3(frame));
          }
        }
        data.set([place.x + spot.x, place.y + spot.y, place.z + spot.z, cube / 2], n * 4);
        flock.w = max(flock.w, place.distanceTo(middle) + cube);
      }
      flock.set(middle.x + spot.x, middle.y + spot.y, middle.z + spot.z, flock.w);
    }
  }

  return { step, data, flocks, rolls };
}

export const crumbsCode = `
uniform highp sampler2D crumbs;
uniform vec4 flocks[${maxFlocks}];
uniform mat3 rolls[${maxFlocks}];

vec3 shoal(vec3 c, vec3 p, vec3 into, float th) {
  float near = th;
  vec3 at = vec3(0), way = vec3(0);
  ivec2 who = ivec2(-1);
  for (int i = ZERO; i < ${maxFlocks}; i++) {
    vec4 f = flocks[i];
    vec3 w = f.xyz - p;
    float s = dot(w, into);
    if (f.w == 0. || s < -f.w || length(w - into * s) > f.w) continue;
    vec3 d = rolls[i] * into;
    d += step(abs(d), vec3(1e-4)) * 1e-4;
    for (int k = ZERO; k < ${maxCubes}; k++) {
      vec4 b = texelFetch(crumbs, ivec2(k, i), 0);
      w = b.xyz - p;
      s = dot(w, into);
      w -= into * s;
      if (s < .03 || dot(w, w) > b.w * b.w * 3.) continue;
      vec3 o = rolls[i] * (b.xyz - p), in_ = (o - sign(d) * b.w) / d, out_ = (o + sign(d) * b.w) / d;
      float t = max(in_.x, max(in_.y, in_.z));
      if (t > min(out_.x, min(out_.y, out_.z)) || t > near) continue;
      near = t;
      who = ivec2(i, k);
      at = (d * t - o) / b.w;
      way = -sign(d) * step(vec3(t), in_);
    }
  }
  if (who.x < 0) return c;
  float h = grain(vec3(who, 3.)), beat = .55 + .45 * sin(time * (1. + 2. * h) + h * 60.);
  vec3 hue = who.x == 5 ? colors[row] : podHue[who.x], q = abs(at) * (1. - abs(way)), n = way * rolls[who.x];
  vec3 cube = hue * (.20 + .9 * beat * beat) + (hue * .8 + .25) * smoothstep(.72, .92, max(q.x, max(q.y, q.z))) * (.3 + .7 * beat);
  cube *= .55 + .55 * max(dot(n, L), 0.) + .3 * abs(n.y);
  return mix(c, cube * (who.x == 5 ? 1. : 1.8) * exp(-near * .9), fine);
}
`;
