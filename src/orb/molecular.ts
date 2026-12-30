export const molecular = `
const int RAIN = 4;
// The water leans towards the viewer, otherwise its surface would be seen edge-on.
const float SLOPE = .42;
// Falling drops (xyz, radius) and the rings they leave on the water (x, z, age).
vec4 rain[RAIN];
vec3 rims[RAIN];
float level = 0.;

float water(vec2 p) {
  float h = level - SLOPE * p.y + .010 * sin(p.x * 9. + time * 1.7) + .008 * sin(p.y * 12. - time * 1.4 + p.x * 5.);
  for (int i = ZERO; i < RAIN; i++) {
    float d = distance(p, rims[i].xy) - rims[i].z * .26;
    h += .022 * exp(-rims[i].z * 2.4 - abs(d) * 16.) * sin(d * 60.) * step(0., rims[i].z);
  }
  return h;
}

void pour() {
  for (int i = ZERO; i < RAIN; i++) {
    float n = float(i), period = 2.3 + .41 * n;
    float cycle = time / period + n * .37, age = fract(cycle) * period;
    vec2 at = .19 * vec2(sin(floor(cycle) * 12.9 + n * 4.1), cos(floor(cycle) * 7.3 + n * 2.7));
    float drop = max(age - .9, 0.);
    float y = .37 - 1.9 * drop * drop;
    bool landed = y < level - SLOPE * at.y;
    rain[i] = vec4(at.x, y, at.y, landed ? 0. : .026 * smoothstep(0., .9, age));
    float fall = sqrt((.37 - level + SLOPE * at.y) / 1.9);
    rims[i] = vec3(at, landed ? drop - fall : -1.);
  }
}

vec4 steam(vec3 o, vec3 into, float from, float to) {
  const int steps = DETAIL == 2 ? 24 : DETAIL == 1 ? 18 : 14;
  float dt = (to - from) / float(steps), t = from + dt * hash(gl_FragCoord.xy);
  vec3 light = vec3(0);
  float clear = 1.;
  for (int i = ZERO; i < steps && clear > .02; i++) {
    vec3 x = o + into * t;
    float up = x.y - level + SLOPE * x.z;
    vec3 q = vec3(x.x * 8., x.y * 6. - time * 1.1, x.z * 8.);
    q += 1.1 * vec3(noise(q * .7 + 5.), 0, noise(q * .7 + 11.));
    float den = noise(q) + .28 - 1.3 * length(x.xz) - .7 * up;
    t += dt;
    // The other noises are never above 1.5, so they cannot add enough here.
    if (den < -1.175) continue;
    den = smoothstep(.1, 1.15, den + .55 * noise(q * 2.1 - time * .3) + .3 * noise(q * 4.7));
    float a = 1. - exp(-den * dt * 12.);
    float lit = smoothstep(-.35, .4, x.y - .6 * x.x) + .35 * den;
    light += clear * a * mix(vec3(.04, .20, .32), vec3(.72, .92, 1.), lit);
    clear *= 1. - a;
  }
  return vec4(light, 1. - clear);
}

// Condensation on the shell: xy is the place inside a bead, z is its strength.
vec3 bead(vec2 u, float cells, float slide) {
  vec2 g = u * cells;
  float column = hash(vec2(floor(g.x), cells));
  float run = time * (.12 + .25 * column) + column * 20.;
  g.y += slide * (run + .8 * sin(run)) + column * 7.;
  vec2 id = floor(g);
  float r = .11 + .20 * hash(id + 3.);
  vec2 q = fract(g) - .5 - (.5 - r * 1.6) * (vec2(hash(id), hash(id + 7.)) * 2. - 1.);
  q.y *= q.y > 0. ? 1. - .35 * slide : 1.;
  return vec3(q / r, step(.38, hash(id + 11.)) * smoothstep(1., .85, length(q) / r));
}

vec3 lens(vec3 c, vec2 q, float a) {
  float low = smoothstep(.1, -1., q.y), edge = smoothstep(.55, 1., length(q));
  vec3 drop = c * (1.05 - .55 * edge) + vec3(.22, .62, .85) * low * (.35 + .5 * edge);
  drop += vec3(.9, 1., 1.) * smoothstep(.30, .12, length(q - vec2(-.34, .40)));
  return mix(c, drop, a);
}

vec3 vapour(vec3 c, vec3 p, vec3 into, float th) {
  float grow = smoothstep(.35, 1., tint);
  if (grow < .02) return c;
  level = mix(-.6, -.11 + .05 * within, grow);
  pour();
  vec3 o = p - spots[1];

  float dt = th / 12., top = 0., was = 0., meet = -1.;
  for (int i = ZERO; i < 13; i++) {
    vec3 x = o + into * dt * float(i);
    float f = x.y - water(x.xz);
    if (i == 0) top = f;
    if (f * was < 0.) { meet = dt * (float(i - 1) + was / (was - f)); break; }
    was = f;
  }
  bool under = top < 0.;
  bool hit = meet > 0.;
  float wet = under ? (hit ? meet : th) : (hit ? th - meet : 0.);
  vec2 air = under ? vec2(hit ? meet : th, th) : vec2(0, hit ? meet : th);
  vec4 fog = steam(o, into, air.x, air.y) * grow;

  if (under) c = c * (1. - fog.a) + fog.rgb;
  vec3 x = o + into * (under ? wet * .5 : meet + wet * .4);
  float web = pow(1. - abs(noise(vec3(x.x * 24., x.y * 9. + time * .6, x.z * 24.))), 7.);
  vec3 blue = mix(vec3(.02, .26, .46), vec3(.004, .07, .17), smoothstep(.0, .3, level - x.y)) + vec3(.02, .13, .18) * web;
  c = mix(c, blue, 1. - exp(-wet * 6.));
  if (hit) {
    vec3 s = o + into * meet, n = vec3(0, .008, 0);
    for (int i = ZERO; i < 4; i++) {
      vec3 e = vec3(i - 1, 0, 2 - i) * vec3(i % 2 == 0, 0, i % 2);
      n -= e * water(s.xz + e.xz * .004);
    }
    n = normalize(n);
    if (under) n = -n;
    vec3 r = reflect(into, n);
    float fres = .06 + .94 * pow(1. - abs(dot(n, into)), 4.);
    vec3 sky = mix(vec3(.06, .22, .32), vec3(.65, .92, 1.), smoothstep(.0, .8, r.y));
    // Foam and rings around the balls that float here.
    for (int i = ZERO; i < PODS && within > .5; i++) {
      float d = distance(s, pods[i].xyz - spots[1]) - pods[i].w, run = fract(time * .35 + float(i) * .3);
      c += vec3(.35, .80, 1.) * step(.001, pods[i].w) * (.8 * exp(-abs(d) * 160.) + .5 * exp(-abs(d - run * .10) * 150.) * (1. - run));
    }
#if WORLD == 1
    // Light gathered by the waves draws a net on the water, foam breaks into pixels.
    vec3 k = vec3(s.xz * 17., time * .35);
    float net = pow(max(1. - abs(noise(k + .8 * noise(k * .9))), 0.), 12.) + .6 * pow(max(1. - abs(noise(k * 2.1 + 5.)), 0.), 16.);
    c += fine * vec3(.25, .75, 1.) * net * .38 * exp(-meet * 1.1);
    vec2 g = s.xz * 120., pix = abs(fract(g) - .5);
    c += fine * vec3(.7, .95, 1.) * step(max(pix.x, pix.y), .36) * step(.90 - .5 * net, hash(floor(g) + floor(time * 1.5))) * .11;
#endif
    c = mix(c, sky, fres * .75 * smoothstep(0., .12, wet)) + vec3(.8, .97, 1.) * pow(max(dot(r, L), 0.), 60.);
  }
  c += vec3(.35, .80, 1.) * smoothstep(.013, .0, abs(top)) * .8 * grow;
  if (!under) c = c * (1. - fog.a) + fog.rgb;

  for (int i = ZERO; i < RAIN; i++) {
    float s = dot(rain[i].xyz - o, into);
    if (rain[i].w == 0. || s < 0. || s > th) continue;
    vec2 q = (o + into * s - rain[i].xyz).xy / rain[i].w;
    q.y *= q.y > 0. ? .62 : 1.;
    c = lens(c, q, smoothstep(1., .9, length(q)) * exp(-s * .6));
  }

  vec2 u = o.xy / .46;
  float front = (1. - smoothstep(.6, .92, length(u))) * smoothstep(-.01, .03, top) * grow * shell;
  for (int i = ZERO; i < 2; i++) {
    vec3 b = bead(u, i == 0 ? 13. : 5., float(i));
    c = lens(c, b.xy, b.z * front * (i == 0 ? .75 : 1.));
  }
  return c;
}
`;
