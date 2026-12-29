export const maxTags = 7;
export const maxBeads = 16;

// The names inside a section: one body of slime with their balls. The last one is the title, it hangs from the upper edge.
export const tagsCode = `
const int TAGS = ${maxTags};
// The ball of a name: its place on the screen, radius and lean. Then the plate of the name: its middle from the ball and half sizes.
uniform vec4 roots[TAGS], tags[TAGS];
uniform vec3 tagHue[TAGS];
// The size of the letters on the screen.
uniform float unit;
int whose = 0;
// The drops that run off the names: the head, the tail and the number of the name.
uniform vec4 beads[${maxBeads}], beadTails[${maxBeads}];
uniform vec3 beadInks[${maxBeads}];
uniform int beadCount;
// The names and the drops near this pixel. The glow of the others is too weak to be seen.
int around[TAGS];
int names = 0;
int close[4];
int closest = 0;

float flesh(vec2 p) {
  float best = 1e3;
  for (int k_ = ZERO; k_ < names; k_++) {
    int i = around[k_];
    vec4 b = roots[i], g = tags[i];
    float n = float(i);
    vec2 q = mat2(cos(b.w), sin(b.w), -sin(b.w), cos(b.w)) * (p - b.xy), w = q - g.xy;
    float u = w.x / unit, round_ = min(g.w * .85, unit * 1.2);
    float runs = smoothstep(.1, 1., sin(u * 1.9 + n * 3.) * sin(u * .8 + n * 7. + time * .2) + .25 * sin(u * 4.3));
    vec2 e = abs(w) - g.zw + round_;
    float d = length(max(e, 0.)) + min(max(e.x, e.y), 0.) - round_;
    d -= unit * (.6 * runs * smoothstep(g.w * .2, -g.w, w.y) + .05 * sin(u * 1.1 + time * .9 + n));
    if (i == TAGS - 1) {
      // Three threads from the upper edge.
      float k = clamp(round(w.x / (g.z * .5)), -1., 1.), top = (size.y / fit - p.y) / unit;
      float thick = unit * (.24 + .08 * k + .9 * exp(-max(top, 0.) * 1.5) + .05 * sin(top * 3. - time * 1.3 + k * 2.));
      d = merge(d, max(abs(w.x - k * g.z * .5 - unit * .1 * sin(top * 1.7 + time * .7 + k)) - thick, -w.y), unit * 1.1);
    } else {
      vec2 to = clamp(vec2(0), g.xy - max(g.zw - unit * .7, 0.), g.xy + max(g.zw - unit * .7, 0.));
      vec2 from = normalize(to) * b.z * .8, way = to - from;
      float h = clamp(dot(q - from, way) / dot(way, way), 0., 1.), o = 2. * h - 1.;
      float thick = min(b.z * .42, unit * .85) * (.55 + .45 * o * o + .08 * sin(h * 9. - time * 1.6 + n * 2.));
      d = merge(d, length(q - from - way * h) - thick, unit * .9);
      d = merge(d, length(q) - b.z * 1.05, unit * .9);
    }
    if (d < best) { best = d; whose = i; }
  }
  for (int k = 0; k < closest; k++) {
    int i = close[k];
    vec4 a = beads[i], b = beadTails[i];
    vec2 o = p - a.xy, along = b.xy - a.xy;
    float h = clamp(dot(o, along) / (dot(along, along) + 1e-6), 0., 1.);
    float d = merge(length(o) - a.w, length(o - along * h) - mix(a.w * .7, b.w, sqrt(h)), a.w);
    if (d < best) whose = int(beadInks[i].x);
    best = merge(best, d, unit * .6);
  }
  return best;
}

vec3 slimed(vec3 c, vec2 uv) {
  for (int i = ZERO; i < TAGS; i++) {
    vec4 b = roots[i], g = tags[i];
    if (g.w <= 0.) continue;
    vec2 q = uv - b.xy, low = min(g.xy - g.zw, -b.z), high = max(g.xy + g.zw, b.z);
    if (i == TAGS - 1) low = g.xy - g.zw, high = vec2(g.x + g.z, 1e3);
    else q = mat2(cos(b.w), sin(b.w), -sin(b.w), cos(b.w)) * q;
    vec2 out_ = max(low - q, q - high);
    if (max(out_.x, out_.y) < unit * 4.5) around[names++] = i;
  }
  for (int i = 0; i < beadCount && closest < 4; i++)
    if (distance(uv, (beads[i].xy + beadTails[i].xy) * .5) < distance(beads[i].xy, beadTails[i].xy) * .5 + beads[i].w + unit * 1.5) close[closest++] = i;
  if (names + closest == 0) return c;
  float d = flesh(uv), blur = 1.6 / fit;
  int who = whose;
  vec3 hue = tagHue[who];
  c += hue * .13 * exp(-max(d, 0.) / unit * 2.4) * smoothstep(-blur, blur, d) * step(d, 1e2);
  if (d > blur) return c;
  vec2 f = vec2(0);
  for (int k = ZERO; k < 2; k++) f[k] = flesh(uv + unit * .05 * vec2(k == 0, k == 1));
  // How near the edge is: 1 at the edge itself.
  float x = clamp(1. + d / (unit * .75), 0., 1.);
  vec3 q = vec3(uv / unit, time * .15);
  vec2 slope = (f - d) / (unit * .05) * x + .07 * vec2(noise(q * 1.3), noise(q * 1.3 + 7.));
  vec3 n = normalize(vec3(slope, sqrt(1. - x * x) + .10)), r = reflect(vec3(0, 0, -1), n);
  float murk = max(1. - abs(noise(q * vec3(.7, 1.1, 1.))), 0.);
  // Bright light behind the slime does not drown the letters.
  vec3 s = .26 * c / (1. + 1.6 * max(c.r, max(c.g, c.b))) + hue * (.035 + .10 * pow(murk, 6.));
  s += hue * (.90 * pow(x, 3.5) + .35 * x * max(-n.y, 0.)) + (hue * .4 + .6) * smoothstep(.80, 1., x) * .28;
  s += studio(r) * (.05 + .22 * x * x);
  s += vec3(.92, 1., .95) * (pow(max(dot(n, normalize(L + vec3(0, 0, 1))), 0.), 70.) * .8 + .5 * smoothstep(.10, .0, abs(r.y - .62)) * smoothstep(-.9, .1, -r.x));
  return mix(c, s, smoothstep(blur, -blur, d));
}
`;
