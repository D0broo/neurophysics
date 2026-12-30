export const mechanics = `
// Hub x and y, number of teeth, radius. The last gear sits behind the second one on the same axle.
const vec4 GEARS[4] = vec4[4](
  vec4(-.11, -.03, 14, .175), vec4(.125, .135, 9, .1125), vec4(.128, -.1675, 8, .10), vec4(.125, .135, 13, .1625));
vec4 turns;
vec3 embers = vec3(0);
#if WORLD >= 0 && WORLD < 6
uniform float fine;
#endif
int metal = 0;

float gear(vec3 p, float teeth, float r, float turn) {
  float a = atan(p.y, p.x) - turn;
  float l = length(p.xy);
  float d = max(l - r - .016 * clamp(1.7 * cos(a * teeth) - .25, -1., 1.), .2 * r - l);
  float b = mod(a, 1.2566) - .6283;
  d = max(d, .17 * r - length(vec2(l * cos(b) - .56 * r, l * sin(b))));
  float half_ = .017 + .011 * smoothstep(.0, .012, abs(l - .56 * r) - .24 * r);
  vec2 e = vec2(d, abs(p.z) - half_) + .005;
  float axle = max(l - .14 * r, abs(p.z) - .05);
  return min(axle, min(max(e.x, e.y), 0.) + length(max(e, 0.)) - .005);
}

// The phase that puts the teeth of the driven gear into the gaps of the driving one.
float mesh(float turn, vec4 driven) {
  vec2 way = driven.xy - GEARS[0].xy;
  float a = atan(way.y, way.x);
  return a + 3.14159 - (3.14159 - GEARS[0].z * (a - turn)) / driven.z;
}

float machine(vec3 p) {
  float d = 1e3;
  for (int i = ZERO; i < 4; i++) {
    vec4 g = GEARS[i];
    float e = gear(p - vec3(g.xy, i == 3 ? -.08 : 0.), g.z, g.w, turns[i]);
    if (e < d) { d = e; metal = i; }
  }
  return d;
}

vec3 studio(vec3 r) {
  vec3 c = mix(vec3(.015, .017, .022), vec3(.30, .34, .40), smoothstep(-.2, .9, r.y));
  c += vec3(1.1, 1.14, 1.2) * smoothstep(.26, .1, abs(r.y - .5 + .3 * r.x));
  c += vec3(.5, .55, .62) * smoothstep(.12, .04, abs(r.x - .72));
  return c + vec3(.55, .19, .04) * smoothstep(.0, -.9, r.y);
}

mat3 tilt() {
  float a = .5 + .22 * sin(time * .37), b = -.32 + .12 * sin(time * .29);
  return mat3(cos(a), 0, sin(a), 0, 1, 0, -sin(a), 0, cos(a)) * mat3(1, 0, 0, 0, cos(b), -sin(b), 0, sin(b), cos(b));
}

// Colour and coverage of the gears on the ray inside the slime. The ray then ends at the metal.
vec4 gears(vec3 p, vec3 into, inout float th, float pixel) {
  float size = smoothstep(.35, 1., tint);
  if (size < .05) return vec4(0);
  mat3 m = tilt();
  float turn = time * .45;
  turns = vec4(turn, mesh(turn, GEARS[1]), mesh(turn, GEARS[2]), 0);
  turns.w = turns.y;
  vec3 o = (p - spots[0]) * m / size, d = into * m;
  // All the gears lie in this box.
  vec3 low = (vec3(-.32, -.30, -.14) - o) / d, high = (vec3(.32, .33, .06) - o) / d, into_ = min(low, high), out_ = max(low, high);
  float best = 1e3, at = 0., end = th / size, t = max(0., max(into_.x, max(into_.y, into_.z))), stop = min(end, min(out_.x, min(out_.y, out_.z)));
  for (int i = 0; i < (DETAIL == 2 ? 90 : 45) && t < stop; i++) {
    float e = machine(o + d * t);
    if (e < best) { best = e; at = t; }
    if (e < .0008) break;
    t += max(e * mix(DETAIL == 2 ? .36 : .5, .55, shell), mix(.0008, .002, shell));
  }
  float cover = 1. - smoothstep(.0008, max(pixel * 1.5, .0018), best);
#if WORLD == 0
  // Square sparks fly from the places where the teeth meet.
  for (int i = ZERO; i < 22; i++) {
    float n = float(i), clock = time * (1.1 + .4 * fract(n * .37)) + n * .383, age = fract(clock), id = floor(clock);
    vec4 g = GEARS[1 + i % 2];
    vec2 way = normalize(g.xy - GEARS[0].xy), v = way.yx * vec2(1, -1) * (i % 2 == 0 ? 1. : -1.);
    v = v * (.18 + .30 * hash(vec2(id, n))) + (vec2(hash(vec2(n, id)), hash(vec2(id + 5., n))) - .5) * .32;
    vec3 w = vec3(GEARS[0].xy + way * GEARS[0].w + v * age - vec2(0, .30 * age * age), .02 + .22 * age * (hash(vec2(n, id + 9.)) - .2)) - o;
    float s = dot(w, d);
    if (s < .04 || s > (cover > .5 ? at : end)) continue;
    vec2 e = abs((w - d * s).xy);
    float r = .0034 * (1. - .7 * age);
    embers += vec3(1.6, .75 - .45 * age, .22 - .2 * age) * (smoothstep(r + .0008, r, max(e.x, e.y)) * 1.5 + .35 * exp(-length(e) * 90.)) * (1. - age) * fine;
  }
#endif
  if (cover == 0.) return vec4(0);

  vec3 q = o + d * at;
  float e = max(.0012, pixel * .7);
  vec3 n = vec3(0);
  for (int i = ZERO; i < 4; i++) n += corner(i) * machine(q + corner(i) * e);
  n = normalize(n);
  vec2 hub = GEARS[metal].xy;
  float groove = sin(length(q.xy - hub) * 900.) * .035 * step(.8, abs(n.z));
  vec3 base = metal == 1 ? vec3(.95, .62, .26) : metal == 2 ? vec3(.80, .45, .30) : vec3(.72, .77, .84);
  vec3 bump = vec3(normalize(q.xy - hub + 1e-4) * groove, 0);
#if WORLD == 0
  // Bolts on the rim, a ring of square marks, scratches and stains of oil.
  vec2 w = (q.xy - hub) / GEARS[metal].w;
  float l = length(w), a = atan(w.y, w.x) - turns[metal], flat_ = step(.8, abs(n.z)) * fine;
  float b = mod(a, .5236) - .2618;
  vec2 nut = (l * vec2(cos(b), sin(b)) - vec2(.835, 0)) / .042;
  float head = length(nut), turned = a - b + turns[metal];
  nut = mat2(cos(turned), sin(turned), -sin(turned), cos(turned)) * nut;
  bump.xy += flat_ * nut * smoothstep(1., .5, head) * step(head, 1.) * 1.3;
  base *= 1. - flat_ * .75 * smoothstep(.95, 1.05, head) * smoothstep(1.35, 1.15, head);
  float mark = step(.5, fract(a * 5.7296)) * step(.255, l) * step(l, .315) + step(.5, fract(a * 9.549)) * step(.90, l) * step(l, .925);
  base *= 1. - flat_ * mark * .65;
  bump.xy += flat_ * .05 * (vec2(hash(floor(w * vec2(160., 9.))), hash(floor(w.yx * vec2(150., 11.)))) - .5);
  vec3 oil = .5 + .5 * cos(6.2832 * (noise(vec3(w * 2.2, float(metal) * 4.)) * 1.3 + l) + vec3(0, 2.1, 4.2));
  base = mix(base, base * (.55 + 1.1 * oil), .45 * flat_ * smoothstep(-.1, .7, noise(vec3(w * 3.1, 7.))));
#endif
  vec3 world = m * normalize(n + bump);

  vec3 heat = clumps[0] - (p + into * at * size);
  float warm = max(dot(world, normalize(heat)), 0.) * .7 + .3;
  vec3 c = base * studio(reflect(into, world)) * 1.1 + base * .10 * max(world.y + .4, 0.);
  c += base * .30 * pow(max(dot(world, normalize(vec3(-.35, .45, .8))), 0.), 3.);
  c += base * vec3(1.5, .5, .1) * warm * exp(-dot(heat, heat) * 26.);
  c *= smoothstep(0., .22, -dot(world, into));
  if (cover > .5) th = at * size;
  return vec4(c * exp(-at * size * .55), cover);
}
`;
