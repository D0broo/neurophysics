export const waves = `
const float WAVE = 92., BEAT = 6.;
vec2 second = vec2(0), crests = vec2(0);

// Height of the film and its slope: waves from the ember and from the second source add up.
vec3 swell(vec2 p) {
  vec3 sum = vec3(0);
  for (int i = ZERO; i < 2; i++) {
    vec2 w = i == 0 ? p : p - second;
    float r = sqrt(dot(w, w) + .0006), a = (i == 0 ? .0085 : .0060) * exp(-r * 1.6), turn = r * WAVE - time * BEAT;
    crests[i] = pow(.5 + .5 * sin(turn), 7.) * exp(-r * (i == 0 ? 1.4 : 2.6)) * 1.25;
    sum += a * vec3(sin(turn), cos(turn) * WAVE * w / r);
  }
  return sum;
}

vec3 film(vec3 c, vec3 o, vec3 into, float th, vec3 middle) {
  float slope = min(into.y, -.05), t = -o.y / slope;
  vec3 x, s;
  for (int i = ZERO; i < 5; i++) {
    x = o + into * t;
    s = swell(x.xz);
    t += (s.x - x.y) / slope * .8;
  }
  if (t < 0. || t > th) return c;
  float glint = pow(max(dot(reflect(into, normalize(vec3(-s.y, 1, -s.z))), normalize(vec3(-.4, .8, .45))), 0.), 24.);
  vec3 hue = vec3(.00, .07, .10) + vec3(.10, 1., .70) * crests.x + vec3(.08, .55, 1.) * crests.y * 1.1;
  hue += vec3(.8, 1., .9) * (crests.x * crests.y * 1.6 + glint * .35);
#if WORLD == 3
  // The film is a screen of square dots, the wave lights them up.
  vec2 g = x.xz * 74., dot_ = abs(fract(g) - .5), id = floor(g);
  float own = hash(id), lift = smoothstep(-.006, .012, s.x), size = .10 + .30 * lift;
  float near = smoothstep(.62, .30, t);
  hue += fine * near * mix(vec3(.05, .85, .62), vec3(.25, .65, 1.), own) * smoothstep(size + .07, size, max(dot_.x, dot_.y)) * (.10 + .75 * lift * lift + .5 * step(.93, own) * (.5 + .5 * sin(time * 3. + own * 90.)));
  // A ball that lands leaves a ring on the film.
  for (int i = ZERO; i < PODS; i++) {
    float l = distance(x.xz, orbits[i].xy), fly = orbits[i].z;
    hue += podHue[i] * fine * step(.001, pods[i].w) * (exp(-abs(l - .012 - .07 * fly) * 260.) * 1.6 * pow(1. - fly, 1.5) + .5 * exp(-l * 55.) * (1. - 2.4 * fly * (1. - fly)));
  }
  hue += fine * near * vec3(.03, .30, .24) * smoothstep(.44, .49, max(dot_.x, dot_.y));
#endif
  return mix(c, hue, smoothstep(.44, .32, distance(x, middle)) * min(.55 + crests.x + crests.y, .94));
}

vec3 ripples(vec3 c, vec3 p, vec3 into, float th) {
  float grow = smoothstep(.35, 1., tint);
  if (grow < .02) return c;
  float lean = .92 + .10 * sin(time * .4), roll = -.25;
  mat3 m = mat3(1, 0, 0, 0, cos(lean), sin(lean), 0, -sin(lean), cos(lean)) *
           mat3(cos(roll), sin(roll), 0, -sin(roll), cos(roll), 0, 0, 0, 1);
  second = .21 * vec2(cos(time * .23 + 2.4), sin(time * .23 + 2.4));
  vec3 o = (p - clumps[3]) * m / grow, d = into * m;
  c = film(c, o, d, th / grow, (spots[3] - clumps[3]) * m / grow);

  vec3 bead = vec3(second.x, .015 - .006 * sin(time * BEAT), second.y) - o;
  float s = clamp(dot(bead, d), 0., th / grow), gap = length(bead - d * s);
  c += (vec3(.10, .55, 1.) * exp(-gap * 30.) * .5 + vec3(.75, .92, 1.) * smoothstep(.020, .008, gap)) * grow;

  float near = length(o - d * dot(o, d));
  for (int i = ZERO; i < 3; i++) {
    float age = fract(time * .22 + float(i) / 3.);
    c += vec3(.12, .85, .70) * exp(-abs(near - age * .55) * 90.) * smoothstep(0., .15, age) * pow(1. - age, 1.5) * .7 * grow;
  }
  return c;
}

vec3 shiver(vec3 p) {
  vec3 w = p - spots[3] - vec3(-.18, .22, .36);
  float r = length(w);
  return w / (r + .02) * cos(r * 75. - time * BEAT) * .05 * exp(-r * 2.5);
}
`;
