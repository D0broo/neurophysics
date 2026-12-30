type Point = { toArray(to: Float32Array, at: number): unknown };
type Value = number | Point | readonly (number | Point)[] | WebGLTexture;
export type Uniforms = Record<string, Value>;

// One triangle that covers the whole canvas.
const vertex = `#version 300 es
void main() { gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1., 0., 1.); }`;
const head = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
out vec4 outColor;
`;

const flat = new Float32Array(1024);

export function link(gl: WebGL2RenderingContext, fragment: string) {
  const program = gl.createProgram();
  const shaders = [gl.VERTEX_SHADER, gl.FRAGMENT_SHADER].map((type) => {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, type === gl.VERTEX_SHADER ? vertex : head + fragment);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    return shader;
  });
  gl.linkProgram(program);
  return { program, shaders };
}

// Waits without stopping the page while the card builds the program.
export async function finish(gl: WebGL2RenderingContext, program: WebGLProgram) {
  const parallel = gl.getExtension("KHR_parallel_shader_compile");
  while (parallel && !gl.isContextLost() && !gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR)) await new Promise((done) => setTimeout(done, 15));
  return gl.getProgramParameter(program, gl.LINK_STATUS) as boolean;
}

// Shaders without a library: a picture over the whole canvas with uniforms taken by their names.
export function createPainter(gl: WebGL2RenderingContext) {
  // Only Chrome needs the worker, see there.
  let keeper: Worker | undefined;
  const keep = (fragment: string) =>
    new Promise<unknown>((done) => {
      if (!("userAgentData" in navigator)) return done(0);
      keeper ??= new Worker(new URL("./keep.ts", import.meta.url), { type: "module" });
      const { port1, port2 } = new MessageChannel();
      port1.onmessage = done;
      keeper.addEventListener("error", done);
      keeper.postMessage(fragment, [port2]);
    });

  async function build(fragment: string) {
    await keep(fragment);
    const { program, shaders } = link(gl, fragment);
    // The results are read at once: when the next build has started, this would stop the page until all the builds end.
    if (!(await finish(gl, program)) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(shaders[1]) || gl.getProgramInfoLog(program) || "shader");
    shaders.forEach((shader) => gl.deleteShader(shader));
    const count = gl.isContextLost() ? 0 : gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS);
    const fields = Array.from({ length: count }, (_, i) => {
      const { name, type, size } = gl.getActiveUniform(program, i)!;
      return { name: name.replace("[0]", ""), type, size, at: gl.getUniformLocation(program, name) };
    });
    return { program, fields };
  }

  function draw({ program, fields }: Program, uniforms: Uniforms) {
    gl.useProgram(program);
    let unit = 0;
    for (const { name, type, size, at } of fields) {
      const value = uniforms[name];
      if (type === gl.SAMPLER_2D) {
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, value as WebGLTexture);
        gl.uniform1i(at, unit++);
        continue;
      }
      if (type === gl.INT) {
        gl.uniform1i(at, value as number);
        continue;
      }
      const wide = type === gl.FLOAT ? 1 : type === gl.FLOAT_VEC2 ? 2 : type === gl.FLOAT_VEC3 ? 3 : type === gl.FLOAT_VEC4 ? 4 : 9;
      const list = (Array.isArray(value) ? value : [value]) as (number | Point)[];
      for (let i = 0; i < size; i++) {
        const v = list[i];
        if (typeof v === "number") flat[i] = v;
        else v.toArray(flat, i * wide);
      }
      if (wide === 1) gl.uniform1fv(at, flat, 0, size);
      else if (wide === 2) gl.uniform2fv(at, flat, 0, 2 * size);
      else if (wide === 3) gl.uniform3fv(at, flat, 0, 3 * size);
      else if (wide === 4) gl.uniform4fv(at, flat, 0, 4 * size);
      else gl.uniformMatrix3fv(at, false, flat, 0, 9 * size);
    }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  function texture(small: number, large: number) {
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, small);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, large);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return texture;
  }

  function rest() {
    keeper?.terminate();
    keeper = undefined;
  }

  return { build, draw, texture, rest };
}

export type Painter = ReturnType<typeof createPainter>;
export type Program = Awaited<ReturnType<Painter["build"]>>;
