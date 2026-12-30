import { Vector2 } from "three";
import { pocket } from "../prefs";
import type { Painter, Program } from "./gl";

// The scene is soft, so it is drawn smaller than a big screen and enlarged here. As in FSR 1 of AMD, the points
// are gathered along the edge that passes through the place, so slanted edges come out sharp and without steps.
const fragment = `
uniform sampler2D picture;
uniform vec2 small, large;

vec3 at(vec2 p) { return texelFetch(picture, ivec2(clamp(p, vec2(0), small - 1.)), 0).rgb; }
float light(vec2 p) { return dot(at(p), vec3(.5, 1., .5)); }

void main() {
  vec2 place = gl_FragCoord.xy / large * small - .5, base = floor(place), f = place - base;
  vec2 way = vec2(0);
  float edge = 0.;
  for (int i = 0; i < 4; i++) {
    vec2 o = vec2(i & 1, i >> 1), p = base + o, share = mix(1. - f, f, o);
    float c = light(p), l = light(p - vec2(1, 0)), r = light(p + vec2(1, 0)), d = light(p - vec2(0, 1)), u = light(p + vec2(0, 1));
    vec2 slope = vec2(r - l, u - d), most = max(vec2(max(abs(r - c), abs(c - l)), max(abs(u - c), abs(c - d))), 1e-4);
    vec2 clear = min(abs(slope) / most, 1.);
    way += slope * share.x * share.y;
    edge += dot(clear * clear, vec2(.5)) * share.x * share.y;
  }
  float steep = dot(way, way);
  way = steep < 1e-5 ? vec2(1, 0) : way / sqrt(steep);
  edge *= edge;
  vec2 stretch = vec2(1. + (1. / max(abs(way.x), abs(way.y)) - 1.) * edge, 1. - .5 * edge);
  float lobe = .5 - .29 * edge;
  vec4 sum = vec4(0);
  vec3 low = vec3(1), high = vec3(0);
  for (int j = -1; j < 3; j++) for (int i = -1; i < 3; i++) {
    vec2 o = vec2(i, j), v = o - f;
    vec3 c = at(base + o);
    v = vec2(dot(v, way), dot(v, vec2(-way.y, way.x))) * stretch;
    float d = min(dot(v, v), 1. / lobe), wide = .4 * d - 1., narrow = lobe * d - 1.;
    sum += vec4(c, 1) * (1.5625 * wide * wide - .5625) * narrow * narrow;
    // Without the limits of the four nearest points every edge would get a halo.
    if (min(i, j) >= 0 && max(i, j) < 2) low = min(low, c), high = max(high, c);
  }
  outColor = vec4(clamp(sum.rgb / sum.a, low, high), 1.);
}
`;

// The same for a phone, where that takes a quarter of the whole time: Catmull-Rom in five readings.
const light = `
uniform sampler2D picture;
uniform vec2 small, large;

void main() {
  vec2 p = gl_FragCoord.xy / large * small, c = floor(p - .5) + .5, f = p - c;
  vec2 a = f * (-.5 + f * (1. - .5 * f)), b = f * (.5 + f * (2. - 1.5 * f)), d = f * f * (-.5 + .5 * f), m = 1. - a - d;
  vec2 low = (c - 1.) / small, high = (c + 2.) / small, mid = (c + b / m) / small;
  vec4 sum = vec4(texture(picture, mid).rgb, 1) * m.x * m.y;
  sum += vec4(texture(picture, vec2(mid.x, low.y)).rgb, 1) * m.x * a.y + vec4(texture(picture, vec2(low.x, mid.y)).rgb, 1) * a.x * m.y;
  sum += vec4(texture(picture, vec2(high.x, mid.y)).rgb, 1) * d.x * m.y + vec4(texture(picture, vec2(mid.x, high.y)).rgb, 1) * m.x * d.y;
  outColor = vec4(sum.rgb / sum.a, 1);
}
`;

// How many points of the scene are counted, at the high quality about 1690x950. A phone has a small screen and a weak card.
const most = (quality: number) => (pocket ? 8e5 * quality ** 2 : 1.6e6 * quality);

export function createZoom(gl: WebGL2RenderingContext, { build, draw, texture }: Painter) {
  const filter = pocket ? gl.LINEAR : gl.NEAREST;
  const picture = texture(filter, filter);
  const frame = gl.createFramebuffer();
  const uniforms = { picture, small: new Vector2(), large: new Vector2() };
  const now = new Vector2();
  let program: Program;

  return {
    async build() {
      program = await build(pocket ? light : fragment);
    },
    // Sets the size of the scene for a canvas. pace is below 1 when the card is late.
    begin(size: Vector2, width: number, height: number, quality: number, pace: number) {
      const part = Math.min(quality, Math.sqrt(most(quality) / (width * height))) * pace;
      size.set(Math.round(width * part), Math.round(height * part));
      uniforms.large.set(width, height);
    },
    // The scene is drawn between target and finish.
    target(size: Vector2) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
      gl.viewport(0, 0, size.x, size.y);
      if (now.equals(size)) return;
      now.copy(size);
      uniforms.small.copy(size);
      gl.bindTexture(gl.TEXTURE_2D, picture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, size.x, size.y, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, picture, 0);
    },
    finish() {
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, uniforms.large.x, uniforms.large.y);
      draw(program, uniforms);
    },
  };
}
