import { armsCode } from "./arms";
import { atomic } from "./atomic";
import { maxDrops } from "./drops";
import { electric } from "./electric";
import { fineCode } from "./fine";
import { heartCode } from "./heart";
import { mechanics } from "./mechanics";
import { molecular } from "./molecular";
import { optics } from "./optics";
import { podsCode } from "./pods";
import { tagsCode } from "./tags";
import { waves } from "./waves";
import { maxPods } from "./worlds";

// The same text is built several times. WORLD is -2 for the plain orb, -1 for the orb with all details,
// 6 for the six balls and 0 to 5 for the inside of one of them. LIGHT is 1 for the balls without the things inside:
// this build is ready three times sooner. born is how much of the things has come out after it.
// DETAIL is 2 at the high quality, 1 at the middle one and 0 at the lowest.
// FAST is 1 on phones and below the high quality: the ray takes longer steps, and the far side of a ball is taken for a sphere.
export const fragment = `
#define ARMS (WORLD == -1 || WORLD == 6)
#define FULL (WORLD == 6 && LIGHT == 0)
uniform float born;
uniform vec2 size;
uniform float fit;
uniform float time, jelly, open, tint;
uniform vec3 eye;
uniform vec2 aim;
uniform float angle;
uniform mat3 toLocal;
uniform vec3 lobes[6];
uniform vec3 clumps[6];
uniform vec3 colors[6], dyes[6], tones[6], spots[6];
uniform vec4 pulls[6];
uniform vec4 bubbles[30];
uniform vec4 heads[${maxDrops}], tails[${maxDrops}];
uniform int count;
// The colours of the drops. A negative one stands for the colour of the slime around.
uniform vec3 inks[${maxDrops}];
uniform vec3 twist;
uniform float lit[6];
// The parts of the section in which the camera is. within is 1 inside a ball.
const int PODS = ${maxPods};
uniform vec4 pods[PODS];
uniform float podLit[PODS], tilts[PODS];
uniform vec3 orbits[PODS];
uniform vec3 podHue[PODS];
uniform sampler2D signs;
uniform int row;
// Dims the world behind the parts.
uniform float dim;
uniform float within;
uniform vec3 whirl;
// The valley behind the orb. scenery is 1 in the common view and 0 inside a ball.
uniform sampler2D land;
uniform float scenery, glitter, day;
// Waves on the slime after a press: the place, the radius and the strength.
uniform vec4 surges[4];

// Each pixel looks only at the drops that its ray can touch.
// They are kept as bits: every array here slows down all the pixels, even the empty ones.
int nearby = 0;
bool ball = true;
// How much of the shell is seen: it melts away right in front of the camera and is gone inside a ball.
float shell = 1.;
// Where the ray inside a ball meets something solid.
float stop = 1e3;

// Always 0, but the compiler cannot know it. Otherwise it unrolls the loops and the page freezes for seconds.
#define ZERO min(count, 0)
#define KNIT mix(.2, .05, open)
#define RADIUS mix(.56, .447, open)

const vec3 L = normalize(vec3(-.5, .72, .55));

float noise(vec3 p) {
  p += .7 * sin(p.yzx * 1.7);
  return dot(sin(p) * cos(p.zxy * 1.3), vec3(.5));
}

// Inside a section a ray meets one ball, then the other five are left out.
#if WORLD >= 0
int firstLobe = 0, lastLobe = 6;
#else
const int firstLobe = 0, lastLobe = 6;
#endif

float body(vec3 p) {
  vec3 q = toLocal * p;
  float sum = 0.;
  for (int i = firstLobe; i < lastLobe; i++) {
    vec3 w = q - lobes[i];
    w -= pulls[i].xyz * dot(w, pulls[i].xyz) * pulls[i].w;
    sum += exp(-length(w) / KNIT);
  }
  float d = -KNIT * log(max(sum, 1e-37)) - RADIUS - .012 * sin(time * 1.1);
  d += .022 * sin(q.x * 3.1 + time * .7) * sin(q.y * 3.4 - time * .6) * sin(q.z * 2.9 + 1.);
  d += .03 * noise(q * 2.6 + time * .1);
  d -= .055 * smoothstep(.6, -.8, p.y) * smoothstep(-.3, 1.1, noise(vec3(p.x * 4., p.y * .9 + time * .2, p.z * 4.)));
  return d + jelly * (1. - open) * (q.x * q.y * q.z * 3. + .35 * q.y * (q.x * q.x - q.z * q.z));
}

float merge(float a, float b, float k) {
  float h = max(k - abs(a - b), 0.);
  return min(a, b) - h * h / (4. * k);
}

#if ARMS
${armsCode}
#endif

float drop(vec3 p, vec4 a, vec4 b) {
  vec3 along = b.xyz - a.xyz;
  float h = clamp(dot(p - a.xyz, along) / (dot(along, along) + 1e-5), 0., 1.);
  float neck = length(p - a.xyz - along * h) - mix(a.w * .7, b.w, sqrt(h));
  return merge(length(p - a.xyz) - a.w, neck, a.w);
}

float scene(vec3 p) {
  float d = ball ? body(p) : 1e3;
#if ARMS
  float hung = 1e3;
  for (int i = 0; i < 6; i++) {
    if ((arms >> i & 1) == 0) continue;
    float e = arm(p, i);
    if (e < hung) { hung = e; owner = i; }
  }
  d = merge(d, hung, .26);
#endif
  for (int i = 0; nearby >> i != 0; i++) if ((nearby >> i & 1) == 1) d = merge(d, drop(p, heads[i], tails[i]), .09);
  return d;
}

vec3 corner(int i) { return 2. * vec3(((i + 3) >> 1) & 1, (i >> 1) & 1, i & 1) - 1.; }

vec3 normal(vec3 p, float e) {
#if FAST
  vec3 n = vec3(-scene(p));
  for (int i = ZERO; i < 3; i++) n[i] += scene(p + e * vec3(i == 0, i == 1, i == 2));
#else
  vec3 n = vec3(0);
  for (int i = ZERO; i < 4; i++) n += corner(i) * scene(p + corner(i) * e);
#endif
  return normalize(n);
}

// Sparks that rise slowly over the valley.
float sparks(vec2 uv) {
  float sum = 0.;
  for (int i = 0; i < 2; i++) {
    vec2 p = uv * (4. + 3. * float(i)) - vec2(.1 * sin(time * .2), time * (.10 + .05 * float(i)));
    float h = fract(sin(dot(floor(p), vec2(12.9898, 78.233)) + float(i)) * 43758.5453);
    vec2 o = fract(p) - .5 - .32 * vec2(sin(h * 90. + time * .4), cos(h * 50. + time * .3));
    vec2 q = abs(o);
    float light = step(.74, h) * (.3 + .5 * sin(h * 300. + time));
    sum += light * (step(max(q.x, q.y), .012 + .05 * (h - .74)) * .9 + .16 * exp(-dot(o, o) * 260.));
  }
  return max(sum, 0.);
}

vec4 valley(vec2 uv) { return texture(land, uv * fit / size * .5 + .5); }

vec3 back(vec2 uv) {
  vec3 c = mix(vec3(.004, .009, .006), vec3(.012, .045, .02), exp(-dot(uv, uv) * 1.1));
  if (scenery == 0.) return c;
  vec2 push = vec2(0);
  float crest = 0.;
  for (int i = 0; i < 4; i++) {
    if (surges[i].w == 0.) continue;
    vec2 o = uv - surges[i].xy;
    float l = length(o) + 1e-4, w = (l - surges[i].z) / .07;
    float lift = exp(-w * w) * surges[i].w;
    push += o / l * lift * w * .07;
    crest += lift * (.5 - .5 * w);
  }
  vec4 far = valley(uv - push);
  far.rgb += (far.rgb * 2.5 + vec3(.012, .05, .008)) * max(crest, 0.);
  far.rgb += vec3(.16, .52, .04) * far.a * (.35 + .3 * sin(time * .7 + uv.x * 3. + uv.y * 7.));
  return mix(c, far.rgb, scenery);
}

// How much of the green has turned into the colour of the nearest part, and that colour.
float steel = 0., mist = 0., volt = 0., sway = 0., glass = 0., core = 0., hover = 0.;
// The nearest ball.
int kind = 0;
// The colour that covers the green, and how much of it.
vec4 paint = vec4(0);
vec4 stain(vec3 p, float film) {
  hover = 0.;
  if (tint == 0.) return vec4(0);
  vec3 hue = vec3(0);
  float sum = 1e-30, far = 0., most = 0.;
  for (int i = 0; i < 6; i++) {
    float w = exp(-distance(p, spots[i]) * 14.);
    vec3 dye = i == 4 ? .72 + .32 * cos(film * 6. + time * .3 + vec3(0, 2.1, 4.2)) : dyes[i];
    hue += dye * w;
    far += distance(p, clumps[i]) * w;
    if (i == 0) steel = w;
    if (i == 1) mist = w;
    if (i == 2) volt = w;
    if (i == 3) sway = w;
    if (i == 4) glass = w;
    if (i == 5) core = w;
    hover += lit[i] * w;
    if (w > most) { most = w; kind = i; }
    sum += w;
  }
  float dyed = smoothstep(0., .35, tint * 1.7 - far / sum + .1 * noise(p * 6.));
  steel *= dyed / sum;
  mist *= dyed / sum;
  volt *= dyed / sum;
  sway *= dyed / sum;
  glass *= dyed / sum;
  core *= dyed / sum;
  hover *= dyed / sum;
  return vec4(hue / sum, dyed);
}

#if WORLD > -2
${heartCode}
#endif

#if ARMS
// Slime far from the orb takes the colour of its section. Under the letters it shines less.
float gloss = 1.;
vec4 coat(vec3 p) {
  vec3 hue = tones[owner];
  float best = .02, off = body(p);
  float a = held > 0 ? smoothstep(.02, WORLD == 6 ? .16 : .42, off) : 0.;
  gloss = 1. - .72 * a;
  for (int k = 0; nearby >> k != 0; k++) {
    if ((nearby >> k & 1) == 0) continue;
    float d = drop(p, heads[k], tails[k]);
    if (d < best && inks[k].x >= 0.) { best = d; hue = inks[k]; a = max(a, smoothstep(0., .05, off)); }
  }
  return vec4(hue, a);
}
#endif

vec3 dyed(vec3 green) { return mix(green, paint.rgb * green.g, paint.a); }

#if WORLD >= 0
${mechanics}
${molecular}
${electric}
${waves}
${optics}
${atomic}
${fineCode}
#endif
#if WORLD >= 0 && WORLD < 6
${tagsCode}
${podsCode}
#endif

vec3 shade(vec3 p, vec3 rd, vec2 uv, float pixel) {
  vec3 N = normal(p, .004);
  vec3 behind = back(uv - .5 * scenery * N.xy);
  paint = stain(p, N.y + 1.6 * dot(N, rd));
#if WORLD == -1
  paint = coat(p);
#elif WORLD == 6
  // The names under the balls are covered with the same slime, but the world of the ball ends at its shell.
  vec4 k = coat(p);
  paint = vec4(mix(paint.rgb, k.rgb, k.a), max(paint.a, k.a));
  float own = LIGHT == 1 ? 0. : born - born * smoothstep(0., .5, k.a);
  steel *= own, mist *= own, volt *= own, sway *= own, glass *= own, core *= own;
#endif
#if ARMS && DETAIL == 2
  // Glass splits the light: every colour bends in its own way.
  behind.r = mix(behind.r, valley(uv - .42 * N.xy).r, scenery);
  behind.b = mix(behind.b, valley(uv - .58 * N.xy).b, scenery);
#endif
  vec3 into = shell > 0. ? refract(rd, N, mix(1., .76, shell)) : rd;

#if FAST
  vec3 mid = p - spots[kind] * open;
  float half_ = dot(mid, into), side_ = mix(.93, .5, open), cut = half_ * half_ - dot(mid, mid) + side_ * side_, th = cut > 0. ? max(sqrt(cut) - half_, .08) : .2;
#else
  float th = .05;
  for (int i = ZERO; i < 20; i++) {
    float d = scene(p + into * th);
    if (d > -.004) {
      th -= max(d, 0.) * (1. - shell);
      break;
    }
    th += max(-d, .03);
  }
#endif
#if WORLD < 0 && !FAST
  vec3 far = normal(p + into * th, .01);
#elif WORLD < 0
  vec3 far = normalize(p + into * th);
#else
  vec3 far = normalize(p + into * th - spots[kind] * open);
#endif

  float side = (1. - clamp(-dot(N, rd), 0., 1.)) * shell;
  float thick = smoothstep(.1, 1.5, th * (1. + open + 6. * smoothstep(.05, .2, body(p))));
  float up = dot(N, L);
  vec3 q = toLocal * (p + into * .35);
  float murk = noise(q * 3.2 + time * .12) + .5 * noise(q * 7. - time * .1);

  vec3 deep = mix(dyed(vec3(.13, .42, .02)), dyed(vec3(.004, .036, .010)), thick);
  vec3 c = mix(behind * 2. + deep * .55, deep, .5 + .45 * thick);
  c *= 1. + .9 * murk;
  c += dyed(vec3(.02, .10, .01)) * smoothstep(.35, 1.1, murk);
  c += dyed(vec3(.02, .10, .01)) * max(up, 0.);

  float glow = pow(clamp(dot(N.xy, -L.xy) * .9 + .28, 0., 1.), 1.6);
  c += dyed(vec3(.40, .74, .02)) * glow * smoothstep(.12, .75, side) * .8;
  c += dyed(vec3(.20, .50, .03)) * pow(1. - abs(dot(into, far)), 2.) * exp(-th * .9);

#if FULL || WORLD == 0
  if (steel > .01) {
    vec4 g = gears(p, into, th, pixel);
    c = mix(c, g.rgb, g.a * steel) + embers;
  }
#endif
#if FULL || WORLD == 1
  if (mist > .01) c = mix(c, vapour(c, p, into, th), mist);
#endif
#if FULL || WORLD == 2
  if (volt > .01) c += discharge(p, into, th, pixel) * volt;
#endif
#if FULL || WORLD == 3
  if (sway > .01) c = mix(c, ripples(c, p, into, th), sway);
#endif
#if FULL || WORLD == 4
  if (glass > .01) c = mix(c, prism(c, p, rd), glass);
#endif
#if FULL || WORLD == 5
  if (core > .01) c = mix(c, atom(c, p, rd, pixel), core);
#endif

#if WORLD == -1
  if (rich > 0. && ball) c = heart(c, p, into, th);
#elif FULL
  if (own > 0. && ball) c = mix(c, heart(c, p, into, th), own);
#elif WORLD >= 0 && WORLD < 6
  if (within > .5 && fine > 0.) c = depths(c, p, into, th);
#endif
  for (int i = firstLobe; i < lastLobe; i++) {
    float s = clamp(dot(clumps[i] - p, into), 0., th);
    vec3 w = p + into * s - clumps[i];
    float r = length(w) * (1. + .55 * noise(toLocal * w * 11. + float(i) * 4. + time * .3));
    vec3 hue = i == 4 ? .62 + .38 * cos(r * 26. - time * .5 + vec3(0, 2.1, 4.2)) : colors[i];
    float pulse = .8 + .2 * sin(time * 1.3 + float(i) * 2.);
#if WORLD >= 0
    if (i == 5) pulse *= 1. - .9 * core;
#endif
    c += (hue * exp(-r * r * 60.) * .55 + (hue + .25) * exp(-r * r * 420.) * .8) * pulse * exp(-s * 1.5);
  }

  for (int i = 0; i < (DETAIL == 2 ? 30 : DETAIL == 1 ? 18 : 8); i++) {
    vec4 b = bubbles[i];
    float s = dot(b.xyz - p, into);
    if (s < 0. || s > th) continue;
    vec2 o = (p + into * s - b.xyz).xy / b.w;
    float d = length(o);
    if (d > 1.) continue;
#if FULL || WORLD == 1
    if (mist > .5 && b.y + b.w > spots[1].y + water(b.xz - spots[1].xz)) continue;
#endif
    float ring = smoothstep(.62, .95, d) * smoothstep(1., .93, d);
    float low = smoothstep(.3, -.9, o.y) * (1. - d);
    float dot_ = smoothstep(.24, .08, length(o - vec2(-.36, .4)));
    c += (dyed(vec3(.75, 1., .25)) * (ring * .9 + low * .5) + vec3(.95, 1., .9) * dot_ * .85) * exp(-s * 1.5);
  }

  c *= 1. - .4 * smoothstep(.25, .6, side) * (1. - smoothstep(.6, .85, side));
  c += dyed(vec3(.52, 1.12, .10)) * pow(side, 2.6) * (.5 + .5 * smoothstep(-.7, .5, N.y));

  c = c * (1. + .22 * hover) + dyed(vec3(.52, 1.12, .10)) * pow(side, 1.4) * .75 * hover;

  vec3 skin = toLocal * p * 5.;
  vec3 wet = normalize(N + .07 * vec3(noise(skin), noise(skin + 9.), noise(skin + 17.)));
#if WORLD > -2 && DETAIL == 2
  wet = normalize(wet + .035 * vec3(noise(skin * 3.1), noise(skin * 3.1 + 9.), 0));
#endif
#if FULL || WORLD == 3
  if (sway > .01) wet = normalize(wet + shiver(p) * sway);
#endif
  vec3 R = reflect(rd, wet);
#if WORLD >= 0
  if (steel > .01) c += studio(R) * vec3(.80, .86, .95) * (.05 * shell + .85 * pow(side, 2.2)) * steel;
#endif
  float front = smoothstep(0., .25, R.z);
#if ARMS
  c += mix(mirror(R, side), dyed(mirror(R, side)), .5 * paint.a) * gloss * shell;
  front *= gloss;
#endif
  float box = smoothstep(.17, .06, abs(R.x + .45)) * smoothstep(.28, .1, abs(R.y - .6)) * front;
  float strip = smoothstep(.06, .02, abs(R.x - .8)) * smoothstep(.4, .2, abs(R.y - .05)) * front;
  float spark = pow(max(dot(wet, normalize(L - rd)), 0.), 160.);
  return c + vec3(.86, 1., .78) * (box * .7 + strip * .3 + spark * .7) * shell;
}

void main() {
  vec2 uv = (gl_FragCoord.xy * 2. - size) / fit;
  vec3 ro = eye;
  vec3 rd = normalize(vec3(uv * angle + aim, -1.));
  float pixel = 2. * angle / fit;

  vec3 c = back(uv), plane = ro - rd * ro.z / rd.z;
  if (scenery > 0.) c += vec3(.30, .75, .14) * sparks(uv) * scenery * glitter;
#if ARMS
  if (scenery > 0.) c += ((DETAIL == 0 ? vec3(0) : vec3(.42, 1., .12) * bits(uv) * rich) + rings(plane.xy)) * scenery * glitter;
#endif
  paint = stain(plane, 0.);
  c += dyed(vec3(.05, .20, .03)) * exp(-max(body(plane), 0.) * 5.) * (.7 + 1.5 * hover);

#if ARMS
  grab(plane.xy);
#endif
  ball = false;
  int met = 0, one = 0;
  float t = 1e3, end = 0.;
  for (int i = 0; i < 6; i++) {
    float reach = RADIUS / (1. - max(pulls[i].w, 0.)) + 3.5 * KNIT;
    float s = dot(spots[i] - ro, rd);
    if (length(spots[i] - ro - rd * s) > reach) continue;
    ball = true;
    met++;
    one = i;
    t = min(t, s - reach);
    end = max(end, s + reach);
  }
#if WORLD >= 0
  if (met == 1 && open > .99) firstLobe = one, lastLobe = one + 1;
#endif
#if ARMS
  if (held > 0) {
    float s = length(plane - ro);
    float deep = .4 + length(twist) + .4 * stir;
    t = min(t, s - deep);
    end = max(end, s + deep);
  }
#endif
  float shine = 0.;
  for (int i = 0; i < count; i++) {
    vec4 a = heads[i], b = tails[i];
    vec3 o = (a.xyz + b.xyz) * .5 - ro;
    float reach = distance(a.xyz, b.xyz) * .5 + a.w + .06;
    float s = dot(o, rd);
    float gap = length(o - rd * s);
    vec3 toHead = a.xyz - ro;
    shine += a.w * exp(-max(length(toHead - rd * dot(toHead, rd)) - a.w, 0.) * 16.);
    if (gap > reach) continue;
    nearby |= 1 << i;
    t = min(t, s - reach);
    end = max(end, s + reach);
  }
  c += dyed(vec3(.05, .20, .03)) * min(shine * 9., 1.);

  t = max(t, 0.);
  // A drop that the ray only grazes gets a soft edge over whatever is behind it.
  float best = 1e3, at = t, edge = pixel * (t + RADIUS), skim = 1e3, skimAt = 0.;
  for (int i = 0; i < (FAST == 1 ? 40 : 80) && t < end; i++) {
    float d = scene(ro + rd * t);
    if (d < best) { best = d; at = t; }
    if (d < edge * .25) break;
    if (best < edge * 1.5 && d > edge * 3.) { skim = best; skimAt = at; best = 1e3; }
    t += max(d * (FAST == 1 ? .85 : .62), .008);
  }
  if (best < edge * .25) for (int i = ZERO; i < (FAST == 1 ? 1 : 3); i++) at += scene(ro + rd * at) * .8;
  for (int i = ZERO; i < 2; i++) {
    float cover = 1. - smoothstep(edge * .25, edge * 1.5, i == 0 ? best : skim);
    if (cover == 0.) continue;
    float s = max(i == 0 ? at : skimAt, 0.);
    shell = smoothstep(0., .3, s);
    c = mix(c, shade(ro + rd * s, rd, uv, edge), cover);
  }
#if WORLD >= 0 && WORLD < 6
  if (within > 0.) {
    // Near a ball the light of the world is held back.
    c *= dim / (1. + clamp((.75 - dim) / .3, 0., 1.) * 1.1 * max(max(c.r, max(c.g, c.b)) - .3, 0.));
    c = parts(c, ro, rd, uv, pixel);
  }
#endif

  c += day * vec3(.10, .17, .16) * (1. + .5 * uv.y);
  c = pow(c / (1. + c * .16), vec3(.88 - .2 * day));
  c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 255.;
  outColor = vec4(c, 1.);
}
`;
