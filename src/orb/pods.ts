import { planetsCode } from "./planets";

// The parts of a section: a dark ball with a bright edge and its sign, made of the matter of its world.
export const podsCode = `
#if WORLD == 0
${planetsCode}
#endif
vec3 pod(vec3 c, vec2 q, vec3 rd, int i, vec3 hue, float blur) {
  float l = length(q), id = float(i);
  vec3 n = vec3(q, sqrt(max(1. - dot(q, q), 0.)));
  float side = 1. - n.z, rim = pow(side, 2.2);
  vec2 flat_ = mat2(cos(tilts[i]), sin(tilts[i]), -sin(tilts[i]), cos(tilts[i])) * q;
  vec2 at = (vec2(i, 5 - row) + .5 + clamp(flat_ * .66, -.49, .49)) / 6.;
  float line = smoothstep(.25, .6, textureLod(signs, at, blur).r), halo = textureLod(signs, at, max(blur, 4.3)).r;
  vec3 cut = n;
  if (WORLD == 4) {
    // The crystal is cut like a gem: a flat top and two rings of faces around it.
    float ring = step(.5, length(q)) + step(.78, length(q)), a = (floor(atan(q.y, q.x) * 1.5915 + .5 * ring) + .5 - .5 * ring) / 1.5915;
    cut = normalize(vec3(vec2(cos(a), sin(a)) * ring * .55, 1.));
  }
  vec3 sky = studio(reflect(rd, cut)), body = hue * .07, ink = mix(hue, vec3(1), .8) * 1.35;
  if (WORLD == 0) {
    body = vec3(.80, .85, .92) * sky * (.35 + .9 * rim);
    ink = vec3(1.7, .95, .38);
    hue = vec3(1., .40, .08);
  }
#if WORLD == 1
  body = lens(c * .5 + vec3(.01, .09, .15), n.xy, 1.);
#endif
  if (WORLD == 2) body += hue * pow(1. - abs(noise(n * 5. + vec3(0, 0, time * 1.5 + float(i)))), 9.) * smoothstep(.2, .7, side) * 1.6;
  if (WORLD == 3) body += hue * (.5 + .5 * sin(length(q) * 26. - time * 4.)) * smoothstep(.55, .95, length(q)) * .7;
  if (WORLD == 4) body = c * .15 + hue * .55 * pow(max(dot(cut, L), 0.), 3.) + sky * .22;
  if (WORLD == 5) body += vec3(.02, .06, .22);
  // Threads of light, a ring of pixels, bubbles and the light gathered at the lower side, as in the big orb.
  vec3 w = vec3(q * 2.6, time * .16 + id * 5.);
  float vein = pow(max(1. - abs(noise(w + .4 * noise(w * 2.))), 0.), 9.) + .5 * pow(max(1. - abs(noise(w * 2.4)), 0.), 13.);
  float a = time * .2 * (mod(id, 2.) * 2. - 1.) + id;
  vec2 g = mat2(cos(a), sin(a), -sin(a), cos(a)) * q * 11., at_ = abs(fract(g) - .5);
  float h = grain(vec3(floor(g), id)), crumb = step(.45, h) * step(max(at_.x, at_.y), .16 + .22 * fract(h * 37.)) * smoothstep(.60, .74, l) * smoothstep(.97, .88, l);
  vec3 more = hue * (vein * .32 * (1. - .7 * l) + crumb * (.30 + .45 * sin(time * 1.7 + h * 60.)));
  more += hue * smoothstep(.55, .0, length((q - vec2(.30, -.56)) * vec2(1., 1.7))) * .40;
  for (int k = ZERO; k < 2 * DETAIL; k++) {
    float n_ = float(k), up = fract(time * (.07 + .02 * n_) + n_ * .37 + id * .21), size = .05 + .035 * fract(n_ * .61 + id * .3);
    float b = length(q - vec2(.5 * sin(n_ * 2.1 + id + time * .2), 1.5 * up - .75)) / size;
    more += (hue * smoothstep(.6, .95, b) * smoothstep(1.05, .95, b) + hue * .06 * step(b, 1.)) * smoothstep(0., .15, up) * smoothstep(1., .8, up) * step(l, .92);
  }
  body += more * (WORLD == 0 ? .8 : 1.);
  vec3 fringe = pow(vec3(side), vec3(1.7, 2.2, 2.8)) - rim;
  vec3 ball = body * (1. - .75 * min(halo * 2.2, 1.)) + hue * (halo * .9 + rim * (WORLD == 0 ? .5 : 1.25)) + fringe * .55;
#if WORLD == 1
  {
    // The lower side of a drop is under the water.
    vec3 x = pods[i].xyz + pods[i].w * n - spots[1];
    float deep = (level - SLOPE * x.z + .010 * sin(x.x * 9. + time * 1.7) + .008 * sin(x.z * 12. - time * 1.4 + x.x * 5.) - x.y) / pods[i].w;
    ball = mix(ball, vec3(.01, .16, .30) + hue * rim * .5, .8 * smoothstep(-.03, .06, deep)) + vec3(.55, .9, 1.) * exp(-abs(deep) * 26.) * .7;
  }
#endif
  return mix(ball, ink, line) + pow(max(dot(n, normalize(L - rd)), 0.), 90.) * .8 +
    vec3(.9, 1., .95) * smoothstep(.10, .03, abs(l - .84)) * smoothstep(.55, .95, dot(normalize(q + 1e-4), vec2(-.75, .66))) * .30;
}

vec3 parts(vec3 c, vec3 p, vec3 into, vec2 uv, float pixel) {
  // Only the nearest ball on the ray is drawn, the others just glow.
  int found = 0;
  float near = 1e3, edge = 0.;
  vec2 spot;
  for (int i = ZERO; i < PODS; i++) {
    vec4 b = pods[i];
    vec3 o = b.xyz - p;
    // Measured across the screen, so a ball stays round even at its edge.
    float s = o.z / into.z, gap;
    vec2 q = (into * s - o).xy;
    gap = length(q);
    float seen = step(.001, b.w) * step(0., s);
    c += podHue[i] * seen * exp(-max(gap - b.w, 0.) * (WORLD == 0 ? 110. : 60.)) * (.22 + .6 * podLit[i]) * step(b.w, gap);
#if WORLD == 4
    // Every crystal gets a ray of its colour from the prism.
    vec3 from = spots[4] - p, line = o - from;
    float x = dot(into, line), d = dot(into, from), e = dot(line, from);
    float h = clamp((x * d - e) / max(dot(line, line) - x * x, 1e-4), 0., 1.), far = dot(from + line * h, into);
    float beam = length(from + line * h - into * far), flash = h - fract(time * .22 + float(i) * .2) / .87;
    flash = exp(-flash * flash * 260.);
    c += podHue[i] * (exp(-beam * 260.) * .9 + exp(-beam * 45.) * .16 + exp(-beam * 130.) * 2.4 * flash) * smoothstep(.3, .6, h) * step(0., far) * within;
#endif
    float t = s - sqrt(max(b.w * b.w - gap * gap, 0.)), hit = seen * smoothstep(b.w + pixel, b.w - pixel, gap);
    if (hit > 0. && t < near) {
      near = t;
      found = i;
      spot = q / b.w;
      edge = hit;
    }
  }
#if WORLD == 0
  c = planets(c, p, into, pixel);
#elif WORLD == 2
  // The ring on which the balls ride: a neon tube with a charge behind every ball.
  vec3 on = p - spots[2] + into * ((orbits[1].z - (p - spots[2]).z) / into.z);
  vec2 q = on.xy - orbits[1].xy;
  q = mat2(cos(orbits[0].z), -sin(orbits[0].z), sin(orbits[0].z), cos(orbits[0].z)) * q / orbits[0].xy;
  float k = length(q), a = atan(q.y, q.x), off = abs(k - 1.) * k / length(q / orbits[0].xy);
  float back_ = fract((a - orbits[2].x) / 1.2566), front_ = 1. - .35 * q.y, tail = exp(-back_ * 5.);
  vec3 neon_ = mix(vec3(1., .10, .50), vec3(.08, .62, 1.), smoothstep(-.8, .8, q.y));
  c += within * (neon_ * (exp(-off * 60. / front_) * (.22 + .5 * tail) + smoothstep(.0052, .0036, off / front_) * (.7 + 1.1 * tail)) + smoothstep(.0026, .0008, off / front_) * (.25 + .9 * tail));
#endif
  c = slimed(c, uv);
  if (edge == 0.) return c;
  float blur = log2(max(85. * pixel / pods[found].w, 1.));
  return mix(c, pod(c, spot, into, found, podHue[found], blur) * (1. + .3 * podLit[found]), edge * smoothstep(1., .90, length(spot) + .10 * step(tags[found].w, 0.)));
}
`;
