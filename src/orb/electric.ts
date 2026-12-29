export const electric = `
const int BOLTS = 6;
const float PITCH = .085;

float zig(float x) {
  float i = floor(x);
  return 2. * mix(hash(vec2(i, 1.7)), hash(vec2(i + 1., 1.7)), x - i) - 1.;
}

vec3 bolt(float d, float force) {
  return (vec3(.93, .86, 1.) * exp(-d * 230.) * 2.2 + vec3(.50, .22, 1.) * exp(-d * 38.) * .42) * force;
}

vec3 lightning(vec3 p, vec3 into, float th, vec3 core, float grow) {
  vec3 light = vec3(0);
  for (int i = ZERO; i < BOLTS; i++) {
    float n = float(i), period = 1.5 + .27 * n;
    float cycle = time / period + n * .37, age = fract(cycle), id = floor(cycle) * 7. + n;
    float a = 6.2832 * (n / float(BOLTS) + .16 * hash(vec2(id, 2.))), z = 1.3 * hash(vec2(id, 5.)) - .5;
    vec3 line = spots[2] + normalize(vec3(cos(a), sin(a), z)) * .45 * grow - core;

    // Closest points of the view ray and the straight bolt. The zigzag is added across both of them.
    vec3 w = p - core;
    float b = dot(into, line), d = dot(into, w), e = dot(line, w);
    float h = clamp((e - b * d) / max(dot(line, line) - b * b, 1e-4), 0., 1.);
    float s = clamp(h * b - d, 0., th);
    w += into * s - line * h;
    vec3 across = normalize(cross(into, line) + 1e-5);
    float off = dot(w, across), rest = length(w - across * off);

    float path = smoothstep(0., .2, h) * smoothstep(1., .8, h) *
      (.075 * zig(h * 5. + id * 3. - time * .9) + .03 * zig(h * 13. + id + time * 1.7) + .012 * zig(h * 31. - id));
    float fork = max(h - .3 - .3 * hash(vec2(id, 8.)), 0.);
    float branch = path + (fork * .5 + min(fork * 8., 1.) * .035 * zig(h * 15. + id * 5. + time)) * sign(hash(vec2(id, 9.)) - .5);

    float force = smoothstep(0., .03, age) * smoothstep(1., .6, age) * (.6 + 1.1 * exp(-age * period * 7.)) * exp(-s * .8);
    light += bolt(length(vec2(off - path, rest)), force);
    if (fork > 0.) light += bolt(length(vec2(off - branch, rest)), force * .65 * smoothstep(.92, .6, h));
    light += vec3(.75, .45, 1.) * exp(-length(vec2(off, rest)) * 26.) * smoothstep(.8, 1., h) * force * .6;
  }
  return light;
}

// A glowing glass coil. Returns the distance and the place along the tube in turns.
vec2 coil(vec3 p) {
  float a = atan(p.x, p.z) / 6.2832;
  float turn = clamp(round(p.y / PITCH - a), -2., 2.) + a;
  return vec2(length(vec2(length(p.xz) - .215, p.y - turn * PITCH)) - .0105 * sqrt(clamp((2.5 - abs(turn)) * 120., 0., 1.)), turn);
}

vec3 neon(vec3 o, vec3 into, float th, float pixel) {
  vec3 light = vec3(0);
  float t = 0.;
  vec2 last = vec2(1e3, 0);
  bool closer = false;
  for (int i = ZERO; i < 64 && t < th; i++) {
    vec2 now = coil(o + into * t);
    float far = max(now.x * .7, .004);
    vec3 hue = mix(vec3(1., .10, .50), vec3(.08, .62, 1.), smoothstep(-1.6, 1.6, last.y));
    float charge = .75 + .9 * pow(.5 + .5 * sin(last.y * 6.2832 - time * 2.6), 6.);
    charge *= (.15 + .85 * smoothstep(2.5, 2.25, abs(last.y))) * exp(-t * 1.1);
    light += hue * exp(-max(now.x, 0.) * 32.) * far * 4.8 * charge;
    if (closer && now.x > last.x) {
      float tube = smoothstep(pixel, -pixel, last.x);
      vec3 glass = hue * 1.1 + smoothstep(0., -.0085, last.x) * vec3(.75, .70, .80);
#if WORLD == 2
      // A white wire inside the tube and a crackling charge.
      float wire = smoothstep(-.0078, -.0098, last.x);
      glass += fine * vec3(1., .95, 1.) * wire * (.6 + .6 * step(.55, hash(vec2(floor(last.y * 90.), floor(time * 14.)))));
#endif
      light = light * (1. - tube * .8) + glass * tube * charge;
    }
    closer = now.x < last.x;
    last = now;
    t += far;
  }
  return light;
}

vec3 discharge(vec3 p, vec3 into, float th, float pixel) {
  float grow = smoothstep(.35, 1., tint);
  if (grow < .02) return vec3(0);
  float lean = .5 + .12 * sin(time * .5), roll = .35;
  mat3 m = mat3(1, 0, 0, 0, cos(lean), sin(lean), 0, -sin(lean), cos(lean)) *
           mat3(cos(roll), sin(roll), 0, -sin(roll), cos(roll), 0, 0, 0, 1);
  float zoom = max(grow, .1);
  return lightning(p, into, th, clumps[2], grow) +
         neon((p - spots[2]) * m / zoom, into * m, th / zoom, pixel) * grow;
}
`;
