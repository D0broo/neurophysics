// What is seen inside the whole orb: clumps of glowing pixels, nerves between them and folds of thick slime.
export const heartCode = `
// How much of the insides has come out after the page was opened.
uniform float rich;
// Rings on the ground where the drops have fallen: the place, the age and the strength.
uniform vec4 splashes[6];

float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float grain(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }

// A clump is a swarm of small cubes. The ray walks from cell to cell of their grid.
vec4 cubes(vec3 p, vec3 into, float th, vec3 clump, vec3 hue, float seed, mat3 m, float CUBE, float SWARM) {
  vec3 o = m * (p - clump), d = m * into;
  float dd = dot(d, d), b = dot(o, d) / dd, gap = dot(o, o) - b * b * dd;
  if (gap > SWARM * SWARM) return vec4(0);
  float reach = sqrt((SWARM * SWARM - gap) / dd), t = max(-b - reach, 0.);
  if (b > 0. && t == 0.) return vec4(0);
  vec3 q = (o + d * t) / CUBE, cell = floor(q), way = sign(d), inv = CUBE / max(abs(d), 1e-4);
  vec3 next = (way * (cell - q) + way * .5 + .5) * inv, face = vec3(0, 0, 1);
  for (int k = ZERO; k < 18 && t < th; k++) {
    float far = length((cell + .5) * CUBE) / SWARM, h = grain(cell + seed * 17.);
    if (far < 1. && h > .42 + .52 * far) {
      vec3 at = abs(fract((o + d * (t + 1e-4)) / CUBE) - .5) * (1. - face);
      float edge = smoothstep(.36, .46, max(at.x, max(at.y, at.z)));
      float beat = .55 + .45 * sin(time * (1. + 2. * h) + h * 60.);
      vec3 n = (-way * face) * m;
      vec3 c = hue * (.20 + .9 * beat * beat) + (hue * .8 + .25) * edge * (.3 + .7 * beat);
      c *= .55 + .55 * max(dot(n, L), 0.) + .3 * abs(n.y);
      return vec4(c * exp(-t * .9), 1);
    }
    face = step(next.xyz, min(next.yzx, next.zxy));
    t = max(-b - reach, 0.) + min(next.x, min(next.y, next.z));
    next += face * inv;
    cell += face * way;
  }
  return vec4(0);
}

// A glowing nerve between two places, with a pulse that runs along it.
vec3 nerve(vec3 p, vec3 into, float th, vec3 from, vec3 to, vec3 hue, float seed) {
  vec3 w = p - from, line = to - from;
  float b = dot(into, line), d = dot(into, w), e = dot(line, w);
  float h = clamp((e - b * d) / max(dot(line, line) - b * b, 1e-4), 0., 1.), s = clamp(h * b - d, 0., th);
  w += into * s - line * h;
  float loose = sin(3.1416 * h);
  w += loose * .05 * vec3(sin(h * 7. + seed + time * .5), sin(h * 9. + seed * 2. - time * .4), 0);
  w.xy += loose * .012 * vec2(sin(h * 31. + seed), cos(h * 27. - seed));
  float gap = length(w), beat = fract(h - time * .35 + seed * .37) - .5;
  float pulse = exp(-beat * beat * 260.);
  return hue * (exp(-gap * 210.) * (.35 + 1.6 * pulse) + exp(-gap * 34.) * (.05 + .22 * pulse)) * exp(-s * 1.1);
}

// The whole orb and the six balls share it, so nothing blinks while the orb tears and gathers.
vec3 heart(vec3 c, vec3 p, vec3 into, float th) {
  float apart = 0.;
  vec3 q = toLocal * (p + into * min(th, .22)), green = vec3(.10, .34, .02), own = vec3(0);
#if WORLD == 6
  apart = open * smoothstep(0., .6, tint);
  own = kind == 4 ? .6 + .4 * cos(p.x * 9. + p.y * 7. + vec3(0, 2.1, 4.2)) : dyes[kind];
  green = mix(green, own * .5, paint.a);
#endif
  vec2 crease = max(1. - abs(vec2(noise(q * 4.2 + vec3(0, time * .10, 0)), noise(q * 9. - time * .08))), 0.);
  vec3 light = green * (pow(crease.x, 9.) + .4 * pow(crease.y, 12.)) * .3;
  vec3 mid = vec3(.05 * sin(time * .6), .05 * cos(time * .47), .05 * sin(time * .39));
  // Nerves between the clumps, and in every ball threads from its clump to the shell.
  int first = open < .99 ? DETAIL == 0 ? 6 : 0 : 12, last = WORLD == 6 && apart > .01 && DETAIL > 0 ? 17 : 12;
  for (int i = first; i < last; i++) {
    bool hub = i < 6;
    int k = hub ? i : i < 12 ? i - 6 : kind;
    vec3 a = hub ? mid : clumps[k == 5 ? 0 : k + 1], b = clumps[k], hue = mix(vec3(.45, 1., .12), colors[k], .45) * (hub ? 1. : .7) * (1. - open);
    if (i > 11) {
      float n = float(i), turn = n * 1.2566 + time * .13 + float(kind) * 1.7;
      a = spots[kind] + .44 * normalize(vec3(cos(turn), sin(turn), .7 * sin(n * 2.3 + time * .2)));
      hue = (own * .5 + .12) * .7 * apart;
    }
    light += nerve(p, into, th, a, b, hue, float(i));
  }
  float s = max(dot(mid - p, into), 0.), gap = length(p + into * s - mid);
  light += vec3(.55, 1., .25) * (exp(-gap * 26.) * .55 + exp(-gap * 7.) * .10) * exp(-s * .8) * (1. - open);
  c += light * rich;
  // The two nearest clumps on the ray, the far one first. In the balls they are smaller.
  float swarm = mix(.135, .088, open);
  ivec2 hit = ivec2(-1);
  vec2 deep = vec2(1e3);
  for (int i = ZERO; i < 6; i++) {
    vec3 w = clumps[i] - p;
    float s = dot(w, into);
    if (s < -swarm || s > th + swarm || length(w - into * s) > swarm) continue;
    if (s < deep.x) { hit = ivec2(i, hit.x); deep = vec2(s, deep.x); }
    else if (s < deep.y) { hit.y = i; deep.y = s; }
  }
  for (int i = DETAIL == 0 ? 1 : ZERO; i < 2; i++) {
    int k = i == 0 ? hit.y : hit.x;
    if (k < 0) continue;
    vec4 cube = cubes(p, into, th, clumps[k], k == 5 ? mix(colors[k], vec3(.40, .75, 1.3), .7 * open) : colors[k], float(k), toLocal, swarm * .2, swarm);
    c = mix(c, cube.rgb, cube.a * rich * .87);
  }
  return c;
}

// The valley and its lights in the wet skin.
vec3 mirror(vec3 R, float side) {
  vec3 sky = texture(land, clamp(R.xy * vec2(.34, .42) + vec2(.5, .47), .01, .99)).rgb;
  float lamp = smoothstep(.10, .0, abs(R.y - .30 + .25 * R.x)) * smoothstep(-.2, .5, R.z);
  return (sky * 2.2 + vec3(.30, .55, .26) * lamp * .35) * (.05 + .95 * side * side * side);
}

// Square bits of slime that circle around the orb.
float bits(vec2 uv) {
  float r = length(uv), sum = 0.;
  if (r > 2.1) return 0.;
  for (int i = ZERO; i < 2; i++) {
    float n = float(i), turn = time * (.05 + .04 * n) * (i == 0 ? 1. : -1.) + twist.y * .8;
    mat2 m = mat2(cos(turn), sin(turn), -sin(turn), cos(turn));
    vec2 g = m * uv * (7. + 4. * n), id = floor(g);
    float h = grain(vec3(id, n));
    vec2 at = (id + .5 + .3 * vec2(sin(h * 90. + time * .6), cos(h * 70. + time * .5))) / (7. + 4. * n) * m;
    vec2 q = abs(uv - at);
    float size = .003 + .009 * fract(h * 57.);
    float seen = step(.78, h) * smoothstep(2.0, 1.2, r) * (.15 + .7 * pow(fract(h * 91.), 2.));
    sum += seen * (step(max(q.x, q.y), size) * (.8 + .4 * sin(time * 2. + h * 40.)) + .10 * exp(-dot(q, q) * 900.));
  }
  return sum;
}

vec3 rings(vec2 p) {
  vec3 c = vec3(0);
  for (int i = ZERO; i < 6; i++) {
    vec4 s = splashes[i];
    if (s.w == 0.) continue;
    vec2 o = p - s.xy;
    float l = length(o * vec2(1, 3.2)), age = s.z;
    c += vec3(.35, .95, .10) * (exp(-abs(l - age * .5) * 40.) + .5 * exp(-abs(l - age * .3) * 46.)) * pow(1. - age, 2.) * s.w;
  }
  return c;
}
`;
