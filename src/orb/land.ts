import { Vector2 } from "three";
import type { Painter, Program } from "./gl";

// A valley of wet slime under the orb. It does not move, so it is drawn once for every size of the window.
const fragment = `
uniform vec2 size;
uniform float fit;

const vec3 lamp = vec3(0., 2.1, -6.5);
const mat2 turn = mat2(.8, .6, -.6, .8);

float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec4 h = fract(sin(vec4(0., 1., 57., 58.) + dot(i, vec2(1., 57.))) * 43758.5453);
  f = f * f * f * (f * (f * 6. - 15.) + 10.);
  return mix(mix(h.x, h.y, f.x), mix(h.z, h.w, f.x), f.y);
}

// Swollen folds: round on top, with narrow creases between them.
float folds(vec2 p) { return sqrt(pow(2. * noise(p) - 1., 2.) + .012); }

float height(vec2 p) {
  float side = p.x + 1.1 * sin(p.y * .33);
  float bank = smoothstep(1.3, 8.5, abs(side));
  float h = 3.1 * bank * (.45 + .85 * noise(p * vec2(.3, .36) + 3.));
  vec2 q = p + 1.1 * vec2(noise(p * .7 + 9.), noise(p * .6 + 20.));
  h += (.16 + .5 * bank) * folds(q * vec2(.42, .75));
  h += (.05 + .13 * bank) * folds(turn * q * vec2(1.1, 1.5) + 4.);
  h += .02 * folds(turn * turn * q * 2.9);
  return h - .75;
}

vec3 sky(vec3 rd, vec2 uv) {
  float cloud = noise(rd.xy * vec2(2.6, 6.) + 3.) * .65 + noise(turn * rd.xy * vec2(6., 13.)) * .35;
  vec3 c = vec3(.003, .009, .006) + vec3(.010, .075, .022) * exp(-abs(rd.y - .02) * 6.);
  return c + vec3(.006, .034, .016) * smoothstep(.35, .9, cloud) * smoothstep(-.1, .3, rd.y) + vec3(.004, .024, .010) * exp(-dot(uv, uv) * .7);
}

void main() {
  vec2 uv = (gl_FragCoord.xy * 2. - size) / fit;
  vec3 ro = vec3(0., 1.25, 0.);
  vec3 rd = normalize(vec3(uv.x * .82, uv.y * .82 + .02, -1.));
  vec3 c = sky(rd, uv);
  float t = .4, glow = 0.;
  for (int i = 0; i < 260; i++) {
    vec3 p = ro + rd * t;
    float gap = p.y - height(p.xz);
    if (gap < .0008 * t || t > 40.) break;
    t += max(gap * .36, .003 * t);
  }
  if (t < 40.) {
    vec3 p = ro + rd * t;
    vec2 e = vec2(.0016 * t + .006, 0.);
    float here = height(p.xz);
    vec3 N = normalize(vec3(height(p.xz - e.xy) - height(p.xz + e.xy), 2. * e.x, height(p.xz - e.yx) - height(p.xz + e.yx)));
    vec3 toLamp = lamp - p;
    float far = length(toLamp);
    toLamp /= far;
    float light = 14. / (5. + far * far);
    float side = pow(1. - max(dot(N, -rd), 0.), 3.);
    vec3 R = reflect(rd, N);
    // The orb is a big soft lamp. Two cold lamps above give the wet shine.
    float orb = smoothstep(.72, .99, dot(R, toLamp));
    float left = smoothstep(.90, .985, dot(R, normalize(vec3(-.5, .75, -.45))));
    float right = smoothstep(.93, .99, dot(R, normalize(vec3(.62, .6, -.5))));
    // Creases stay dark, the swellings let the light through.
    float crease = smoothstep(-.10, .10, here - .25 * (height(p.xz + vec2(.3, 0.)) + height(p.xz - vec2(.3, 0.)) + height(p.xz + vec2(0., .3)) + height(p.xz - vec2(0., .3))));
    vec3 s = vec3(.002, .010, .005) + vec3(.012, .070, .010) * max(dot(N, toLamp), 0.) * light;
    s += vec3(.03, .13, .012) * crease * light * .8;
    s *= .35 + .65 * crease;
    s += vec3(.26, .70, .05) * orb * light * (.4 + side);
    s += (vec3(.42, .66, .50) * left + vec3(.12, .46, .32) * right) * (.22 + .6 * side);
    s += vec3(.03, .15, .03) * side * .5;
    glow = smoothstep(.55, .95, crease) * light * .25;
    c = mix(s, c, 1. - exp(-t * t * .0028));
  }
  outColor = vec4(c, glow);
}
`;

export function createLand(gl: WebGL2RenderingContext, { build, draw, texture }: Painter) {
  gl.getExtension("EXT_color_buffer_float");
  const target = texture(gl.LINEAR, gl.LINEAR);
  const frame = gl.createFramebuffer();
  const uniforms = { size: new Vector2(), fit: 1 };
  let program: Program | undefined;

  return {
    texture: target,
    async build() {
      program = await build(fragment);
    },
    draw(size: Vector2, fit: number) {
      if (!program || uniforms.size.equals(size)) return;
      uniforms.size.copy(size);
      uniforms.fit = fit;
      gl.bindTexture(gl.TEXTURE_2D, target);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, size.x, size.y, 0, gl.RGBA, gl.HALF_FLOAT, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
      gl.viewport(0, 0, size.x, size.y);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, target, 0);
      draw(program, uniforms);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    },
  };
}
