import { crumbsCode } from "./crumbs";

// Small details of the inside of a section.
export const fineCode = `
#if WORLD < 6
// The wall of the ball: folds of slime with light that runs through them.
vec3 shellAt(vec3 o, vec3 into) {
  float b = dot(o, into);
  return o + into * (sqrt(max(b * b - dot(o, o) + .22, 0.)) - b);
}

vec3 wall(vec3 c, vec3 o, vec3 into, float th, vec3 hue) {
  vec3 x = shellAt(o, into), q = x * 6.5;
  q += .5 * vec3(noise(x * 5. + 3.), noise(x * 5. + 8.), 0);
  float a = max(1. - abs(noise(q + vec3(0, time * .07, 0))), 0.), b = max(1. - abs(noise(q * 2.6 - time * .05)), 0.);
  float run = .5 + .5 * sin(dot(x, vec3(11, 17, 5)) - time * 1.6);
  float fold = pow(a, 10.) * (.25 + 1.1 * run * run) + .35 * pow(b, 14.);
  return c + hue * (fold * .30 + .035 * smoothstep(-.6, .8, noise(q * .6))) * smoothstep(.15, .5, th);
}

// Square dust that hangs in the air of the world in three depths.
vec3 dust(vec3 o, vec3 into, float th, vec3 hue) {
  vec3 sum = vec3(0);
  for (int i = ZERO; i < DETAIL + 1; i++) {
    float n = float(i), s = .22 + .17 * n;
    if (s > th) break;
    float cells = 15. + 4. * n;
    vec2 q = (o - into * s / into.z).xy + vec2(.02 * sin(time * .3 + n * 2.), -time * (.012 + .006 * n));
    vec2 id = floor(q * cells);
    float h = grain(vec3(id, n + 3.));
    vec2 at = abs(fract(q * cells) - .5 - .3 * vec2(sin(h * 90. + time * .5), cos(h * 70. + time * .4))) / cells;
    float size = .0007 + .0019 * fract(h * 57.), side = max(at.x, at.y);
    float seen = step(.68, h) * (.35 + .65 * sin(time * (.6 + h) + h * 40.));
    sum += mix(hue, vec3(1), .35 * fract(h * 31.)) * max(seen, 0.) * (smoothstep(size + .0006, size, side) + .16 * exp(-dot(at, at) * 16000.));
  }
  return sum;
}

${crumbsCode}
#if WORLD == 0
// A lake of liquid metal under the gears.
vec3 lake(vec3 c, vec3 o, vec3 into, inout float th) {
  float t = (-.255 - o.y) / into.y, last = th;
  if (into.y > -.02 || t > th) return c;
  vec3 x = o + into * t, q = vec3(x.x * 11., x.z * 16., time * .35);
  float h = noise(q) + .4 * noise(q * 2.3);
  vec2 e = vec2(.25, 0);
  vec3 n = normalize(vec3(h - noise(q + e.xyy) - .4 * noise((q + e.xyy) * 2.3), 1.3, h - noise(q + e.yxy) - .4 * noise((q + e.yxy) * 2.3)));
  vec3 r = reflect(into, n);
  vec3 s = studio(r) * vec3(.72, .78, .88) + vec3(1.2, .42, .08) * pow(max(dot(r, normalize(clumps[0] - spots[0] - x)), 0.), 5.) * .8;
  s += vec3(1., .5, .15) * pow(max(1. - abs(h), 0.), 22.) * .35;
  th = t;
  return mix(c, s * (.18 + .62 * exp(-t * 1.6)), fine * smoothstep(0., .06, -into.y) * smoothstep(0., .14, last - t));
}
#elif WORLD == 1
// Molecules of water: a red ball of oxygen with two white ones.
vec3 molecules(vec3 c, vec3 o, vec3 into, float th) {
  float near = min(th, 1e2);
  vec3 seen = vec3(0);
  float cover = 0.;
  for (int i = ZERO; i < 21; i++) {
    float n = float(i / 3), k = float(i % 3), a = n * 2.4 + time * .06, spin_ = time * (.3 + .07 * n) + n * 2.;
    vec3 mid = vec3(.36 * cos(a), -.17 + .15 * sin(n * 3.7) + .02 * sin(time * .8 + n), -.12 + .15 * sin(a * 1.3));
    vec3 far_ = mid - o;
    if (length(far_ - into * dot(far_, into)) > .05) continue;
    vec3 arm_ = vec3(cos(spin_ + (k - 1.5) * 1.824), sin(spin_ + (k - 1.5) * 1.824), .35 * sin(spin_ + n)) * step(.5, k);
    float r = k < .5 ? .021 : .0135;
    vec3 w = mid + arm_ * .025 - o;
    float s = dot(w, into), deep = r * r - dot(w, w) + s * s, t = s - sqrt(max(deep, 0.));
    if (deep < 0. || t > near || t < .05) continue;
    vec3 m = (into * t - w) / r, hue = k < .5 ? vec3(1., .16, .14) : vec3(.75, .92, 1.);
    near = t;
    cover = smoothstep(0., .25, deep / (r * r));
    seen = hue * (.14 + .75 * max(dot(m, L), 0.)) + vec3(.2, .7, 1.) * pow(1. + dot(m, into), 2.) * .9 + pow(max(dot(m, normalize(L - into)), 0.), 60.);
    seen = mix(seen, vec3(.02, .30, .50), 1. - exp(-t * 1.4));
  }
  return mix(c, seen, cover * fine);
}
#elif WORLD == 2
// Electrons that run along the coil and sparks that jump off the ember.
vec3 electrons(vec3 p, vec3 into, float th) {
  vec3 sum = vec3(0);
  float lean = .5 + .12 * sin(time * .5), roll_ = .35;
  mat3 m = mat3(1, 0, 0, 0, cos(lean), sin(lean), 0, -sin(lean), cos(lean)) * mat3(cos(roll_), sin(roll_), 0, -sin(roll_), cos(roll_), 0, 0, 0, 1);
  for (int i = ZERO; i < 26; i++) {
    float n = float(i);
    vec3 at, hue;
    float r;
    if (i < 14) {
      float u = 2.45 * (2. * fract(n / 14. + time * .045) - 1.), a = u * 6.2832;
      at = m * vec3(.215 * sin(a), u * PITCH, .215 * cos(a));
      hue = vec3(.75, .95, 1.);
      r = .0052;
    } else {
      float age = fract(time * (.5 + .05 * fract(n * .37)) + n * .383), id = floor(time * (.5 + .05 * fract(n * .37)) + n * .383);
      vec3 v = normalize(vec3(hash(vec2(id, n)), hash(vec2(n, id + 3.)), hash(vec2(id + 7., n))) - .5);
      at = clumps[2] - spots[2] + v * .40 * age * (1.6 - .6 * age) - vec3(0, .16 * age * age, 0);
      hue = vec3(1., .45, .95) * (1. - age);
      r = .0036 * (1. - .6 * age);
    }
    vec3 w = at + spots[2] - p;
    float s = dot(w, into);
    if (s < .04 || s > th) continue;
    r *= min(1., s * 3.);
    vec2 q = abs((w - into * s).xy);
    sum += hue * (smoothstep(r + .0008, r, max(q.x, q.y)) * 1.3 + .4 * exp(-length(q) * 95.));
  }
  return sum * fine;
}
#elif WORLD == 3
// Drops that jump off the crests of the film.
vec3 jumps(vec3 o, vec3 into, float th) {
  vec3 sum = vec3(0);
  for (int i = ZERO; i < 16; i++) {
    float n = float(i), clock = time * (.42 + .05 * fract(n * .37)) + n * .61, age = fract(clock), id = floor(clock);
    float a = 6.2832 * hash(vec2(id, n)), l = .08 + .27 * hash(vec2(n, id + 2.));
    vec3 w = vec3(l * cos(a), .62 * age * (1. - age), l * sin(a)) - o;
    float s = dot(w, into), r = .0032 + .0045 * hash(vec2(n, 5.));
    if (s < .04 || s > th) continue;
    float gap = length(w - into * s);
    vec3 hue = mix(vec3(.08, 1., .72), vec3(.12, .55, 1.), step(.5, fract(n * .5)));
    sum += hue * (smoothstep(r, r * .7, gap) * (.5 + .8 * smoothstep(r * .3, r, gap)) + .3 * exp(-gap * 110.)) * smoothstep(0., .08, age);
  }
  return sum * fine;
}
#elif WORLD == 4
// Rainbow light on the wall, thrown there by the glass.
vec3 caustics(vec3 o, vec3 into, float th) {
  vec3 x = shellAt(o, into);
  float a = noise(x * 8. + vec3(0, 0, time * .1)), b = max(1. - abs(noise(x * 13. + a * 1.5 - time * .06)), 0.);
  return spectrum(fract(.5 + .5 * a + .8 * x.y + x.x * .5)) * (pow(b, 9.) * .15 + pow(b, 40.) * .30) * smoothstep(.2, .6, th) * fine;
}
#elif WORLD == 5
// Waves of light that leave the nucleus, and the cloud of an electron made of pixels.
vec3 cloud(vec3 o, vec3 into, float th) {
  float mid = -dot(o, into), gap = length(o + into * mid);
  vec2 x = into.xy / -into.z * .42;
  float age = fract(time * .16), ring = gap - .07 - age * .42;
  float wave = exp(-ring * ring * 1500.) * (.5 + .5 * sin(ring * 420.)) * (1. - age);
  vec2 cell = floor(x * 130.), at = abs(fract(x * 130.) - .5);
  float h = grain(vec3(cell, floor(time * 1.6 + grain(vec3(cell, 1.)) * 5.))), a = atan(x.y, x.x);
  float dense = smoothstep(.40, .16, length(x)) * exp(-pow((gap - .17) / .035, 2.)) * (.35 + .65 * pow(cos(a * 1.5 + time * .1), 2.)) + .12 * smoothstep(.40, .16, length(x));
  return (vec3(.10, .40, 1.) * wave * .5 + vec3(.25, .62, 1.) * step(1. - .22 * dense, h) * step(max(at.x, at.y), .34) * .55) * fine;
}
#endif

vec3 depths(vec3 c, vec3 p, vec3 into, float th) {
  vec3 o = p - spots[WORLD], hue = WORLD == 4 ? vec3(.35, .38, .5) : dyes[WORLD];
#if WORLD == 0
  hue = vec3(.55, .30, .16);
#endif
  float far = min(th, stop);
  if (far > .3 && DETAIL > 0) c = wall(c, o, into, far, hue * fine * (far == th ? 1. : 0.));
#if WORLD == 0
  c = lake(c, o, into, far);
#elif WORLD == 4
  c += caustics(o, into, th);
#elif WORLD == 5
  if (stop > 1.) c += cloud(o, into, th);
#endif
  c = shoal(c, p, into, far);
#if WORLD == 1
  c = molecules(c, o, into, far);
#elif WORLD == 2
  c += electrons(p, into, far);
#endif
  return c + dust(o, into, far, mix(podHue[0], podHue[1], .5)) * fine * glitter;
}
#endif
`;
