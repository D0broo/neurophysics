export const optics = `
vec3 spectrum(float u) { return clamp(abs(mod(u * 4.9 + vec3(0, 4, 2), 6.) - 3.) - 1., 0., 1.); }

// Light in the plane of the beam. The angles are those of a real glass prism (n = 1.5), only the fan is wider.
vec3 beam(vec2 q) {
  vec2 a = q + vec2(.098, 0), fan = q - vec2(.07, 0);
  if (dot(q, vec2(.866, .5)) > .085) {
    float u = (-.10 - atan(fan.y, fan.x)) / .42;
    float inside = smoothstep(-.03, .06, u) * smoothstep(1.03, .94, u);
    float glow = exp(-max(abs(u - .5) - .5, 0.) * length(fan) * 14.);
    return spectrum(clamp(u, 0., 1.)) * (inside * 1.1 + glow * .12) / (.75 + 1.6 * length(fan));
  }
  bool before = a.x < 0.;
  float off = abs(before ? dot(a, vec2(-.319, .948)) : q.y), wide = before ? .009 : .009 + .05 * a.x;
  vec3 hue = before ? vec3(1.) : mix(vec3(1.), spectrum(clamp(.5 - q.y / wide * .5, 0., 1.)), clamp(a.x * 5., 0., .8));
  return hue * (smoothstep(wide, wide * .5, off) * 1.3 + .22 * exp(-off * 45.));
}

vec4 face(int i) {
  float a = .5236 + 2.0944 * float(i);
  return i < 3 ? vec4(cos(a), sin(a), 0, .085) : vec4(0, 0, i == 3 ? 1 : -1, .11);
}

vec3 prism(vec3 c, vec3 p, vec3 rd) {
  float grow = smoothstep(.35, 1., tint);
  if (grow < .02) return c;
  float turn = .28 * sin(time * .4), lean = .30 + .12 * sin(time * .27);
  mat3 m = mat3(cos(turn), 0, -sin(turn), 0, 1, 0, sin(turn), 0, cos(turn)) *
           mat3(1, 0, 0, 0, cos(lean), sin(lean), 0, -sin(lean), cos(lean));
  vec3 o = (p - spots[4]) * m / (1.16 * grow) + vec3(.07, -.015, 0), d = rd * m, n = vec3(0);
  float near = 0., far = 2.;
  for (int i = ZERO; i < 5; i++) {
    vec4 f = face(i);
    float side = dot(f.xyz, d), t = (f.w - dot(f.xyz, o)) / side;
    if (side < 0. && t > near) { near = t; n = f.xyz; }
    if (side > 0.) far = min(far, t);
  }
  bool hit = near < far && near > 0.;

  c *= mix(1., .4, grow);
  vec3 from = hit ? o + d * near : o, way = hit ? refract(d, n, .88) : d;
  float t = -from.z / way.z;
  vec3 q = from + way * t;
  float fade = smoothstep(.47, .37, length(q - vec3(.07, -.015, 0))) * smoothstep(0., .14, near * float(hit) + t);
  if (fade > 0.) c += beam(q.xy) * min(1. / abs(way.z), 1.5) * fade * grow;
  if (!hit) return c;

  // How close the entry and exit points are to an edge: the second nearest face tells.
  vec2 first = vec2(1), next = vec2(1);
  for (int i = ZERO; i < 5; i++) {
    vec4 f = face(i);
    vec2 gap = abs(f.w - vec2(dot(f.xyz, from), dot(f.xyz, o + d * far)));
    next = min(next, max(gap, first));
    first = min(first, gap);
  }
  vec2 rim = smoothstep(vec2(.007), vec2(.002), next);
  vec3 r = m * reflect(d, n);
  float fres = .06 + .94 * pow(1. - abs(dot(n, d)), 4.);
  c = c * vec3(.86, .93, .96) + vec3(.020, .032, .040);
  c += studio(r) * (fres + .06);
  c += spectrum(fract(dot(r, vec3(.9, .7, .4)) * 1.3)) * (fres * .35 + rim.y * .30);
#if WORLD == 4
  // Marks engraved on the glass, inner reflections and coloured fringes at the edges.
  vec3 on = abs(n.z) > .5 ? from : vec3(from.z, dot(from.xy, vec2(-n.y, n.x)), 0);
  vec2 mark = abs(fract(on.xy * 60.) - .5);
  c += fine * vec3(.35, .55, .75) * step(max(mark.x, mark.y), .10) * .16 * (.4 + step(.86, hash(floor(on.xy * 60.))) * 3. * (.5 + .5 * sin(time * 1.5 + on.y * 60.)));
  vec3 deep = o + d * far;
  c += fine * spectrum(fract(deep.y * 5. + deep.x * 3. + time * .04)) * pow(max(1. - abs(noise(deep * 16. + time * .1)), 0.), 8.) * .22;
  c += fine * spectrum(fract(next.x * 90.)) * smoothstep(.013, .004, next.x) * .22;
#endif
  return c + vec3(.80, .93, 1.) * rim.x * .75;
}
`;
