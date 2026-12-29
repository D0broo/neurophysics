export const atomic = `
// Carbon: 6 protons and 6 neutrons in the nucleus, 6 electrons around it.
vec3 atom(vec3 c, vec3 p, vec3 rd, float pixel) {
  float grow = smoothstep(.35, 1., tint);
  if (grow < .02) return c;
  vec3 o = (p - mix(clumps[5], spots[5], grow)) / grow;
  float mid = -dot(o, rd), gap = length(o + rd * mid);

  c += (vec3(.02, .24, 1.) * exp(-gap * gap * 20.) * .6 + vec3(.10, .62, 1.) * exp(-max(gap - .07, 0.) * 20.) * .75) * (.9 + .1 * sin(time * 1.7)) * grow;

  float wall = 2., cover = 1.;
  vec3 middle = vec3(0);
  int kind = 0;
  for (int i = ZERO; i < 12; i++) {
    float y = 1. - (float(i) + .5) / 6., a = float(i) * 2.4 + time * .5;
    vec3 at = .062 * vec3(sqrt(1. - y * y) * vec2(cos(a), sin(a)), y).xzy;
    at.yz = mat2(.8, .6, -.6, .8) * at.yz;
    vec3 w = at - o;
    float s = dot(w, rd), off = length(w - rd * s), deep = .040 * .040 - off * off;
    cover = min(cover, off - .040);
    if (deep > 0. && s - sqrt(deep) < wall) { wall = s - sqrt(deep); middle = at; kind = i % 2; }
  }
  if (wall < 2.) {
    vec3 x = o + rd * wall, n = (x - middle) / .040;
    vec3 hue = kind == 0 ? vec3(1., .26, .12) : vec3(.42, .60, .90);
    vec3 lit = hue * (.16 + .95 * max(dot(n, L), 0.)) * smoothstep(.045, .095, length(x));
#if WORLD == 5
    // Three quarks tied by a string shine through the skin of every particle.
    vec3 skin = n * 2.6 + float(kind) * 5.;
    lit *= 1. + fine * .45 * noise(skin * 2.3 + time * .3);
    lit += fine * hue * pow(max(1. - abs(noise(skin + vec3(0, time * .25, 0))), 0.), 12.) * .55;
    vec2 was = vec2(0);
    for (int k = ZERO; k < 4; k++) {
      float b = float(k) * 2.0944 + time * (.8 + .3 * float(kind)) + middle.x * 90.;
      vec2 at = .46 * vec2(cos(b), sin(b)), way = at - was;
      if (k < 3) lit += fine * (k == 0 ? vec3(1., .35, .25) : k == 1 ? vec3(.35, 1., .45) : vec3(.35, .55, 1.)) * (exp(-dot(n.xy - at, n.xy - at) * 60.) * .9 + smoothstep(.10, .07, max(abs(n.x - at.x), abs(n.y - at.y))) * .5);
      if (k > 0) {
        float h = clamp(dot(n.xy - was, way) / dot(way, way), 0., 1.);
        lit += fine * vec3(.9, .85, .6) * exp(-abs(length(n.xy - was - way * h) - .02 * sin(h * 30. + time * 6.)) * 38.) * .35;
      }
      was = at;
    }
#endif
    lit += vec3(.10, .45, 1.) * pow(1. + dot(n, rd), 2.) * .9;
    lit += pow(max(dot(n, normalize(L - rd)), 0.), 50.) * .7;
    c = mix(c, lit, smoothstep(0., -pixel * 1.5, cover));
  }

  stop = wall;

  // Each orbit crosses the view twice, so its nearest point is searched from the front and from the back.
  for (int i = ZERO; i < 6; i++) {
    float n = float(i / 2), a = n * 1.0472 + .3 + time * .07, tip = mix(1. + .12 * sin(time * .3 + n * 2.), .5, within), size = .30 + .018 * n, turn = whirl[i / 2];
    // Inside, the orbits spread into ellipses, so that every electron gets its own place.
    a = mix(a, orbits[i / 2].x, within);
    size = mix(size, orbits[i / 2].y, within);
    float low = mix(1., .52, within);
    vec3 u = vec3(cos(a), sin(a), 0), v = vec3(-sin(a) * cos(tip), cos(a) * cos(tip), sin(tip));
    float t = mid + (i % 2 == 0 ? -size : size);
    vec3 near;
    vec2 q;
    for (int k = ZERO; k < 16; k++) {
      q = normalize(vec2(dot(o + rd * t, u) * low, dot(o + rd * t, v)));
      near = size * (u * q.x + v * q.y * low);
      float was = t;
      t = dot(near - o, rd);
      if (abs(t - was) < 1e-5) break;
    }
    vec3 electron = size * (u * cos(turn + 3.14159 * float(i % 2)) + v * low * sin(turn + 3.14159 * float(i % 2))) - o;
    float s = dot(electron, rd), off = length(electron - rd * s);
    if (s < wall) c += vec3(.65, .88, 1.) * (smoothstep(.017, .009, off) * 1.2 + exp(-off * 48.) * .5) * exp(-max(s, 0.) * .7) * grow;

    if (t < 0. || t > wall) continue;
    float d = length(o + rd * t - near);
    float trail = exp(-fract((turn - atan(q.y, q.x)) / 3.14159) * 22. * size);
    float line = smoothstep(.0035 + pixel, .001, d) + .28 * exp(-d * 75.);
    c += vec3(.12, .42, 1.) * (.30 + 1.5 * trail) * line * exp(-t * .7) * grow;
#if WORLD == 5
    // Two thin guides and square marks along every orbit.
    float along = atan(q.y, q.x) * 14.324;
    c += fine * vec3(.10, .45, 1.) * (exp(-abs(d - .0085) * 1100.) * .32 + step(abs(fract(along) - .5), .09) * smoothstep(.0050, .0042, d) * 1.1) * exp(-t * .7) * grow;
#endif
  }
  return c;
}
`;
