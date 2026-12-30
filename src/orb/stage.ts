import type { RefObject } from "react";
import { Vector2, Vector3 } from "three";
import { calm, pocket, prefs } from "../prefs";
import { sections } from "../sections";
import { maxCubes, maxFlocks } from "./crumbs";
import { createDrips } from "./drips";
import { dyes, tones } from "./dyes";
import { createPainter, type Program } from "./gl";
import { createLabels } from "./labels";
import { createLand } from "./land";
import type { createMotion } from "./motion";
import { createPace } from "./pace";
import { createMeter } from "./meter";
import { ease, roomOf } from "./pieces";
import { drawSigns } from "./signs";
import { fragment } from "./slime";
import { createWeb, type Hole } from "./web";
import { createZoom } from "./zoom";

export type Motion = ReturnType<typeof createMotion>;
export type Web = ReturnType<typeof createWeb>;
export type Refs = { labels: RefObject<HTMLElement | null>; view: RefObject<number>; web: RefObject<Web | null>; covered: RefObject<boolean>; onPhase: (phase: string) => void };
type Parts = { canvas: HTMLCanvasElement; net: HTMLCanvasElement; names: HTMLElement; wet: HTMLCanvasElement; floating: HTMLElement };

const colors = [
  [1, 0.42, 0.12],
  [0.3, 0.72, 1],
  [0.72, 0.25, 1],
  [0.05, 0.95, 0.8],
  [0.95, 0.92, 1],
  [0.16, 0.34, 1],
].map((c) => new Vector3(...c));
const glows = colors.map((c) => c.clone());

// The side of the screen that fits 2 * half scene units. In a nearly square window it is smaller, so that six balls fit.
export const half = 1.55;
const fitOf = (width: number, height: number) => Math.min(width, height, Math.max(width, height) / 1.4);

// The builds of the shader, see WORLD there. The numbers from 0 to 5 are the sections, light is the six balls without the things inside.
const [plain, whole, six, light] = [-2, -1, 6, 7];

// How many details the shader has, see DETAIL there.
const detailNow = () => (prefs.quality < 0.7 ? 0 : prefs.quality < 1 ? 1 : 2);

// Stands for the card where there is no WebGL: every call does nothing, so all but the picture still works.
const nothing = new Proxy({}, { get: () => () => true }) as WebGL2RenderingContext;

// Draws the orb until the returned function is called.
export function createStage(motion: Motion, { canvas, net, names, wet, floating }: Parts, refs: Refs) {
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, depth: false, powerPreference: "high-performance" }) ?? nothing;
  const painter = createPainter(gl);
  const land = createLand(gl, painter);
  const zoom = createZoom(gl, painter);
  const labels = createLabels(motion);
  const drips = createDrips(wet);
  const web = (refs.web.current = createWeb(net));
  const crumbs = painter.texture(gl.NEAREST, gl.NEAREST);
  const signs = painter.texture(gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, drawSigns());
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  gl.generateMipmap(gl.TEXTURE_2D);
  const uniforms = {
    land: land.texture,
    scenery: 0,
    glitter: 1,
    day: 0,
    surges: web.rings,
    size: new Vector2(),
    fit: 0,
    time: 0,
    jelly: 0,
    count: 0,
    open: 0,
    tint: 0,
    eye: motion.eye,
    aim: motion.aim,
    angle: 0,
    toLocal: motion.toLocal,
    from: motion.arms.uniforms.from,
    to: motion.arms.uniforms.to,
    bow: motion.arms.uniforms.bow,
    snake: motion.arms.uniforms.snake,
    slabs: motion.arms.uniforms.slabs,
    twist: motion.arms.uniforms.twist,
    grip: 0,
    stir: 0,
    rich: 1,
    crumbs,
    flocks: motion.crumbs.flocks,
    rolls: motion.crumbs.rolls,
    inks: motion.drops.inks,
    splashes: motion.drops.splashes,
    lobes: motion.lobes,
    pulls: motion.pulls,
    spots: motion.spots,
    clumps: motion.clumps,
    bubbles: motion.bubbles,
    heads: motion.drops.heads,
    tails: motion.drops.tails,
    colors: glows,
    dyes,
    tones,
    lit: motion.lit,
    pods: motion.pods,
    podLit: motion.podLit,
    tilts: motion.tilts,
    orbits: motion.orbits,
    podHue: motion.podHue,
    spins: motion.spins,
    whirl: motion.whirl,
    within: 0,
    signs,
    row: 0,
    born: 1,
    dim: 1,
    fine: 0,
    unit: 0.05,
    roots: labels.roots,
    tags: labels.tags,
    tagHue: labels.tagHue,
    beads: labels.beads.heads,
    beadTails: labels.beads.tails,
    beadInks: labels.beads.inks,
    beadCount: 0,
  };
  const shift = new Vector2();
  const ground = new Vector2();
  // On a phone the high quality may get as small as the middle one.
  const lowest = () => (pocket ? Math.min(0.5, 0.375 / prefs.quality) : 0.5);
  const pace = createPace(lowest());
  const meter = createMeter(gl);
  const programs = new Map<number, Program>();
  let phase = "";
  let bare = true;
  let early = false;
  let live = true;
  let next = 0;
  let last = performance.now();

  const zoomed = zoom.build();
  async function build(world: number, detail: number) {
    const program = await painter.build(`#define DETAIL ${detail}\n#define FAST ${Number(pocket || detail < 2)}\n#define WORLD ${Math.min(world, six)}\n#define LIGHT ${Number(world === light)}\n${fragment}`);
    await zoomed;
    const old = programs.get(world);
    if (detail !== wanted && old) return void gl.deleteProgram(program.program);
    programs.set(world, program);
    if (old) gl.deleteProgram(old.program);
    if (world === whole) motion.arms.ready();
  }
  // The details take seconds to build, so a plain orb is shown at once. Later the arms grow out of it.
  // Then three builds go at a time, on a phone one. The world to which the camera flies is built first, the others wait for the six balls
  // and on a phone until they are opened, because every build slows it down.
  // After a change of the quality everything is built anew, and until then the old builds are drawn.
  let wanted = -1;
  async function buildAll() {
    const detail = (wanted = detailNow());
    if (!programs.size) await Promise.all([land.build(), build(plain, detail)]);
    const queue = [whole, light, six, ...sections.keys()];
    const work = async () => {
      while (live && queue.length && detail === wanted) {
        const goal = queue.indexOf(motion.wish());
        if (goal < 0 && queue[0] < six && queue[0] >= 0 && (pocket || !programs.has(six))) {
          await new Promise((done) => setTimeout(done, 100));
          continue;
        }
        await build(queue.splice(Math.max(0, goal), 1)[0], detail);
        // The build has slowed the frames down, now the size may grow back.
        pace.free();
      }
    };
    await Promise.all(pocket ? [work()] : [work(), work(), work()]);
    if (detail !== wanted) return;
    painter.rest();
  }

  function step(dt: number, width: number, height: number) {
    // After the split the view moves back a little, so that the names fit too.
    const back = uniforms.open * (1 - motion.dive.depth);
    const short = fitOf(width, height) + (roomOf(width, height) - fitOf(width, height)) * back;
    refs.view.current = short;
    const scale = short / (2 * half);
    const em = parseFloat(names.style.fontSize);
    const { ball, depth, near } = motion.dive;
    const goal = motion.wish();
    // The camera does not wait for the things of a section: they come out later, and till then its names have plates.
    const ready = programs.has(six) || programs.has(light);
    motion.allowSplit(ready || programs.has(goal));
    const { time, within, jelly, count, open, tint, grip, stir, rich } = motion.step(dt, (half * width) / short, (half * height) / short);
    const { lens } = motion.dive;
    uniforms.angle = lens;
    uniforms.count = count;
    uniforms.open = open;
    uniforms.tint = tint;
    uniforms.time = time;
    uniforms.within = within;
    uniforms.row = ball;
    uniforms.dim = 1 - 0.25 * within - 0.3 * near;
    uniforms.jelly = jelly;
    uniforms.grip = grip;
    uniforms.stir = stir;
    uniforms.rich = rich;
    zoom.begin(ground, canvas.width, canvas.height, prefs.quality, 1);
    zoom.begin(uniforms.size, canvas.width, canvas.height, prefs.quality, pace.part());
    uniforms.fit = (short * uniforms.size.x) / width;
    uniforms.glitter = prefs.effects / 75;
    uniforms.day = prefs.night ? 0 : 1;
    uniforms.scenery = Math.max(0, 1 - 1.6 * depth);
    const inner = programs.has(ball) && (depth > 0.6 || !ready);
    const ways = tint > 0 ? [inner ? ball : six, six, light, goal, whole] : [whole];
    const chosen = ways.find((way) => programs.has(way)) ?? plain;
    const program = programs.get(chosen);
    uniforms.born = chosen === light ? 0 : calm() ? 1 : Math.min(1, uniforms.born + dt / 1.2);
    uniforms.fine = !inner || depth < 0.6 ? 0 : calm() ? 1 : Math.min(1, uniforms.fine + dt / 1.1);
    uniforms.unit = (2 * Math.min(40, Math.max(16, 0.028 * Math.min(width, height)))) / short;
    glows.forEach((c, i) => c.copy(colors[i]).multiplyScalar(1 + 1.8 * motion.called[i]));

    const now = !program ? "" : motion.whole() ? "whole" : "apart";
    if (now !== phase) refs.onPhase((phase = now));
    // A name is never seen without slime: until the shader is ready it has a plate of its own, and the slime grows in its place.
    if (grip === 1 && motion.whole()) bare = false;
    [...floating.children].forEach((name, i) => {
      const { style } = name as HTMLElement;
      const out = motion.arms.out(i);
      style.opacity = String(motion.split() ? 0 : bare ? Number(motion.whole()) : ease(out * 3 - 2));
      style.setProperty("--plate", String(bare ? 1 - out : 0));
      if (!grip || motion.split()) return;
      const { x, y } = motion.arms.shift(i, shift);
      style.transform = `translate(${x * scale}px, ${-y * scale}px)`;
    });

    // The names go together with their slime.
    names.style.opacity = String(ease(grip * 2.5));
    [...names.children].forEach((name, i) => {
      const { style, classList } = name as HTMLElement;
      classList.toggle("shown", motion.split() && grip > 0.5);
      if (!motion.split() || !grip) return;
      const { x, y } = motion.arms.seat(i);
      const midX = width / 2 + (x + motion.center.x) * scale;
      const midY = height / 2 - (y + motion.center.y) * scale;
      style.transform = `translate(${midX}px, ${midY}px) translate(-50%, -50%)`;
    });
    const shown = ease(uniforms.fine * 1.6);
    // While the world of the section is being built, its names have plates too.
    if (depth < 0.6) early = false;
    else if (depth === 1 && !inner) early = true;
    const list = refs.labels.current;
    if (!list) labels.fold(dt);
    const balls = list ? labels.follow([...list.children] as HTMLElement[], dt, width, height, short, shown, early) : [];
    const { lift } = motion.dive;
    const circles: Hole[] = open < 0.3 ? [{ x: width / 2, y: height / 2 - lift * scale, radius: 1.1 * scale }] : motion.spots.map((p) => ({ x: width / 2 + p.x * scale, y: height / 2 - p.y * scale, radius: 0.5 * scale }));
    if (!calm()) {
      web.step(dt, width, height, short, depth ? sections[ball].hue : "#6be024", depth ? balls : circles, prefs.effects / 75);
      const frame = Math.min(dt, 1 / 30);
      uniforms.beadCount = labels.leak(frame, height / short, uniforms.unit, depth === 1 && near === 0 && shown === 1 ? balls.length : 0);
      const { eye, aim } = motion;
      const unit = short / 2;
      drips.step(frame, width, height, em, [
        [motion.drops, ({ x, y, z }) => {
          const far = Math.max(0.05, eye.z - z);
          return [width / 2 + ((x - eye.x) / far - aim.x) * (unit / lens), height / 2 - ((y - eye.y) / far - aim.y) * (unit / lens), unit / lens / far];
        }],
        [labels.beads, ({ x, y }) => [width / 2 + x * unit, height / 2 - y * unit, unit]],
      ]);
    }
    if (!program) return;
    if (depth > 0.5) {
      gl.bindTexture(gl.TEXTURE_2D, crumbs);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, maxCubes, maxFlocks, 0, gl.RGBA, gl.FLOAT, motion.crumbs.data);
    }
    land.draw(ground, (short * ground.x) / width);
    zoom.target(uniforms.size);
    painter.draw(program, uniforms);
    zoom.finish();
  }

  // Asking the page for a size in every frame would lay it out again and again.
  let [width, height] = [canvas.clientWidth, canvas.clientHeight];
  const sizes = new ResizeObserver(([{ contentRect }]) => ([width, height] = [contentRect.width, contentRect.height]));
  sizes.observe(canvas);

  let seen = 0;
  let sharp = prefs.quality;
  let touched = 0;
  const touch = () => (touched = performance.now());
  const events = ["pointermove", "pointerdown", "keydown"];
  events.forEach((name) => addEventListener(name, touch));

  function frame(now: number) {
    next = requestAnimationFrame(frame);
    const fast = now - seen < 10;
    seen = now;
    // A fast screen asks for 144 frames a second, slime needs no more than 75, and 50 while nobody touches it.
    // A phone always keeps 60, otherwise the pace could not tell a pause from a late card.
    // Behind a window and while another program is used it takes still fewer.
    const rest = now - touched > 3000 || (motion.dive.still && motion.dive.near === 1);
    // Browsers of phones often say that the page has no focus while it is being used.
    const aside = refs.covered.current || !(pocket || document.hasFocus());
    const pause = aside ? 30 : fast && rest && !pocket ? 16 : 9.5;
    // Two frames may get the same time, and then the speeds would be divided by zero.
    if (now - last <= pause || !width) return;
    if (pause < 10 && programs.size) pace.count(now - last);
    if (sharp !== prefs.quality) {
      sharp = prefs.quality;
      pace.again(lowest());
      if (wanted !== detailNow()) void buildAll();
    }
    const dpr = Math.min(2, devicePixelRatio);
    const [w, h] = [Math.floor(width * dpr), Math.floor(height * dpr)];
    if (canvas.width !== w || canvas.height !== h) [canvas.width, canvas.height] = [w, h];
    step((now - last) / 1000, width, height);
    meter?.(now - last, performance.now() - now, `${uniforms.size.x}x${uniforms.size.y}, ${Math.round(100 * pace.part())} %, ${prefs.quality}, ${[...programs.keys()].join(" ")}`);
    last = now;
  }
  void buildAll();
  next = requestAnimationFrame(frame);
  return () => {
    live = false;
    painter.rest();
    sizes.disconnect();
    events.forEach((name) => removeEventListener(name, touch));
    cancelAnimationFrame(next);
  };
}
