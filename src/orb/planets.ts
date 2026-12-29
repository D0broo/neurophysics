import type { Vector3 } from "three";

const { sin, cos, PI, hypot, round, atan2 } = Math;

// Mechanics: a big ring with teeth inside. Every ball sits in its own small gear that rolls along the ring.
const teeth = 12;
export const speedOfRing = 0.17;

// The length of an arc of the ellipse from the angle 0, as a short series. The shader counts the teeth with the same one.
function arc(a: number, b: number) {
  const parts = [0, 0, 0, 0, 0];
  const steps = 64;
  for (let i = 0; i < steps; i++) {
    const t = (2 * PI * i) / steps;
    const v = hypot(a * sin(t), b * cos(t));
    parts.forEach((_, k) => (parts[k] += ((k ? 2 : 1) * v * cos(2 * k * t)) / steps));
  }
  return parts;
}
const lengthTo = (parts: number[], t: number) => parts.reduce((sum, part, k) => sum + (k ? (part * sin(2 * k * t)) / (2 * k) : part * t), 0);
const speedAt = (parts: number[], t: number) => parts.reduce((sum, part, k) => sum + part * cos(2 * k * t), 0);

let kept = { a: 0, b: 0, parts: [0, 0, 0, 0, 0] };

// Fills the numbers of the ring for the shader and returns the places of the balls from its middle. unit is one half of the screen there.
export function rollPlanets(a: number, b: number, radius: number, n: number, time: number, unit: number, orbits: Vector3[], spins: number[]) {
  if (kept.a !== a || kept.b !== b) kept = { a, b, parts: arc(a, b) };
  const { parts } = kept;
  const around = 2 * PI * parts[0];
  const step = around / round(around / ((2 * PI * 1.32 * radius) / teeth));
  const wheel = (step * teeth) / (2 * PI);
  orbits[0].set(a * unit, b * unit, 0);
  orbits[2].set(parts[0] * unit, parts[1] * unit, parts[2] * unit);
  orbits[3].set(parts[3] * unit, parts[4] * unit, step * unit);
  orbits[4].set(wheel / radius, radius * unit, 0);
  return Array.from({ length: n }, (_, i) => {
    const s = (((time * speedOfRing + (around * i) / n) % around) + around) % around;
    let t = s / parts[0];
    for (let k = 0; k < 5; k++) t -= (lengthTo(parts, t) - s) / speedAt(parts, t);
    const out = atan2(a * sin(t), b * cos(t));
    // A tooth of the ring always meets a gap of the small gear.
    spins[i] = out - ((2 * PI * s) / step + PI) / teeth;
    return [a * cos(t) - wheel * cos(out), b * sin(t) - wheel * sin(out)];
  });
}

export const planetsCode = `
uniform float spins[PODS];
int cog = 0;

float tooth(float x) { return clamp(1.5 * cos(x), -1., 1.); }

// The flat drawing of the ring and of the small gears: how far a place is from their edges.
float cogs(vec2 q) {
  // The nearest place of the ellipse, so that the teeth stand straight.
  vec2 ring = orbits[0].xy, on = q;
  for (int i = ZERO; i < 3; i++) {
    vec2 e = on / ring, slope = 2. * e / ring;
    on -= slope * (dot(e, e) - 1.) / dot(slope, slope);
    vec2 along = normalize(vec2(-slope.y, slope.x));
    on += along * dot(q - on, along) * .9;
  }
  vec2 e = on / ring;
  float a = atan(e.y, e.x), off = distance(q, on) * sign(dot(q / ring, q / ring) - 1.), high = orbits[3].z * .27, size_ = orbits[4].y;
  float s = orbits[2].x * a + orbits[2].y * sin(2. * a) / 2. + orbits[2].z * sin(4. * a) / 4. + orbits[3].x * sin(6. * a) / 6. + orbits[3].y * sin(8. * a) / 8.;
  float d = max(off - high * 4.2, -off - high * tooth(6.2832 * s / orbits[3].z));
  float hole = length(vec2((fract(s / orbits[3].z / 3.) - .5) * 3. * orbits[3].z, off - high * 2.7)) - high * .75;
  d = max(d, -hole);
  cog = 0;
  for (int i = ZERO; i < PODS; i++) {
    if (pods[i].w < .001) continue;
    vec2 w = q + orbits[1].xy - (pods[i].xy - spots[0].xy);
    float l = length(w), r = pods[i].w * (1. - .12 * podLit[i]) * orbits[4].x, tall = high * min(r / (size_ * orbits[4].x), 1.);
    float e_ = max(l - r + tall * .15 - tall * tooth(12. * (atan(w.y, w.x) - spins[i])), pods[i].w - l);
    if (e_ < d) { d = e_; cog = 1 + i; }
  }
  return d;
}

// The same drawing as polished metal with bevelled edges and some thickness.
vec3 planets(vec3 c, vec3 p, vec3 into, float pixel) {
  vec3 o = p - spots[0];
  float t = (orbits[1].z - o.z) / into.z;
  vec2 q = (o + into * t).xy - orbits[1].xy;
  float size = orbits[3].z, e = size * .06, thick = size * .34;
  if (min(abs(length(q / orbits[0].xy) - 1.) * orbits[0].y, 1.) > size * 5.) return c;
  // Its own place, the lower edge and two steps aside for the slope.
  vec4 seen;
  int who = 0;
  for (int i = ZERO; i < 4; i++) {
    seen[i] = cogs(q + (i == 1 ? vec2(-.25, .97) * thick : vec2(i == 2, i == 3) * e));
    if (i == 0) who = cog;
  }
  float d = seen.x, under = seen.y, blur = pixel * t;
  vec3 brass = vec3(.95, .62, .26), iron = vec3(.72, .77, .84);
  c *= 1. - .6 * exp(-max(under, 0.) / size * 3.) * within;
  c = mix(c, (who > 0 ? brass : iron) * vec3(.10, .075, .06) * (1. + 2. * exp(-abs(under) / size * 9.)), within * smoothstep(blur, -blur, min(under, d)));
  if (d > blur) return c;
  vec2 slope = seen.zw - d;
  float bevel = smoothstep(-size * .20, -size * .02, d);
  // Brushed metal: thin scratches along the ring and around every small gear.
  vec2 at = who > 0 ? q + orbits[1].xy - (pods[who - 1].xy - spots[0].xy) : q / orbits[0].xy * orbits[0].x;
  vec2 grain_ = normalize(at) * .03 * noise(vec3(length(at) * 800., length(at) * 330., who));
  vec3 n = normalize(vec3(slope / e * bevel * 1.1 + grain_ + .10 * q / orbits[0].xy, 1.));
  vec3 base = who > 0 ? brass : iron, r = reflect(into, n);
  vec3 metal = base * studio(r) * 1.25 + base * .16 * max(n.y + .5, 0.) + base * pow(max(dot(n, normalize(L - into)), 0.), 40.) * .9;
  vec3 heat = clumps[0] - spots[0] - vec3(q + orbits[1].xy, orbits[1].z);
  metal += base * vec3(1.5, .5, .1) * (.3 + .7 * max(dot(n, normalize(heat)), 0.)) * exp(-dot(heat, heat) * 22.);
  metal *= .80 + .20 * smoothstep(-.3, .5, noise(vec3(q * 37., who)) + .5 * noise(vec3(q.yx * 91., who)));
  return mix(c, metal, within * smoothstep(blur, -blur, d));
}
`;
