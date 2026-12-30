import { Color, Matrix3, Vector3, Vector4 } from "three";
import { wide } from "./dive";
import { createDrops } from "./drops";
import { tones } from "./dyes";
import type { createMotion } from "./motion";
import { textWidth } from "./Names";
import { ease } from "./pieces";
import { maxBeads, maxTags } from "./tags";
import { sizeOf } from "./worlds";

// Between two names, with the slime around them.
const gap = 24;

// The names inside a section move together with their balls. When two of them meet, the lower one hangs down.
// The slime under them is drawn by the shader, here it learns where the names are.
export function createLabels({ pods, tilts, podHue, eye, aim, dive, wish }: ReturnType<typeof createMotion>) {
  const slides = pods.map(() => 0);
  const shifts = pods.map(() => 0);
  const roots = Array.from({ length: maxTags }, () => new Vector4());
  const tags = Array.from({ length: maxTags }, () => new Vector4());
  const tagHue = Array.from({ length: maxTags }, () => new Color());
  // The drops that run off the names, in the units of the screen. The ink of a drop is the number of its name.
  const beads = createDrops((v) => v, maxBeads);
  const [still, plain] = [new Vector3(), new Matrix3()];
  let next = 0;
  let title: Element | null = null;
  let age = 0;
  let bloom = 0;
  // Sizes on the page are read only sometimes: a reading after a change makes the browser lay the page out at once.
  // tall is without the slide, which changes in every frame.
  let sizes: { half: number; high: number; tall: number }[] = [];
  let sign = { left: 0, wide: 0, middle: 0, tall: 0, first: null as Element | null, name: null as Element | null, usual: 0, width: 0, frames: 0 };

  function measure(labels: HTMLElement[], name: HTMLElement, usual: number, width: number) {
    if (sign.first === labels[0] && sign.name === name && sign.usual === usual && sign.width === width && sign.frames++ < 30) return;
    sizes = labels.map((label) => {
      const text = label.querySelector("b")!;
      return { half: (text.firstElementChild as HTMLElement).offsetWidth / 2, high: text.offsetHeight, tall: label.offsetHeight - (parseFloat(label.style.getPropertyValue("--slide")) || 0) };
    });
    const letters = [...name.querySelectorAll<HTMLElement>("i")];
    const [first, last] = [letters[0], letters[letters.length - 1]];
    const size = parseFloat(getComputedStyle(name).fontSize);
    const wide = textWidth(letters) / 2;
    const bottom = last.offsetTop + last.offsetHeight;
    const mid = Math.min(...letters.map((l) => l.offsetLeft)) + wide;
    name.style.setProperty("--from", `${mid - wide - 0.55 * size}px`);
    name.style.setProperty("--wide", `${2 * wide + 1.1 * size}px`);
    sign = {
      left: mid - name.offsetWidth / 2 + name.offsetLeft - width / 2,
      wide: wide + 0.55 * size,
      middle: name.offsetTop + (first.offsetTop + bottom) / 2,
      tall: (bottom - first.offsetTop) / 2 + 0.05 * size,
      first: labels[0],
      name,
      usual,
      width,
      frames: 0,
    };
  }

  // Returns the places of the balls and of their names on the screen. A name is never seen without slime, early tells that it still needs a plate of its own. shown is how much of the names has come out.
  function follow(labels: HTMLElement[], dt: number, width: number, height: number, short: number, shown: number, early: boolean) {
    // From pixels to the units of the shader.
    const to = 2 / short;
    const em = Math.min(40, Math.max(16, 0.028 * Math.min(width, height)));
    // The names are laid out for a usual ball once and then only scaled.
    const usual = Math.round((sizeOf(height > width) * short) / 2);
    const page = labels[0].closest("main")!;
    const name = page.querySelector<HTMLElement>(".title")!;
    measure(labels, name, usual, width);
    const boxes = labels.map((label, i) => {
      const { x, y, z, w } = pods[i];
      const away = Math.max(0.05, eye.z - z);
      const toPixels = short / 2 / dive.lens;
      const scale = ((w / away) * toPixels) / usual;
      const midX = width / 2 + ((x - eye.x) / away - aim.x) * toPixels;
      const midY = height / 2 - ((y - eye.y) / away - aim.y) * toPixels;
      const half = sizes[i].half * scale;
      const high = sizes[i].high * scale;
      const top = midY + (sizes[i].tall - usual - em) * scale - high;
      return { i, label, scale, midX, midY, half, high, top, r: scale * usual, x: midX };
    });
    // A name moves aside along its slime from the other balls and from the edge of the screen.
    for (const box of boxes) {
      const { i, midX, half, top, high } = box;
      let aside = 0;
      for (const { midX: x, midY: y, r } of boxes)
        if (x !== midX && y + r > top + slides[i] && y - r < top + slides[i] + high) aside += Math.sign(midX - x) * Math.max(0, half + r + 12 - Math.abs(midX - x));
      aside = Math.max(-0.8 * half, Math.min(0.8 * half, aside));
      shifts[i] += (aside - shifts[i]) * (1 - Math.exp(-dt * 5));
      box.x = Math.min(width - 14 - half, Math.max(14 + half, midX + shifts[i]));
    }
    page.style.setProperty("--r", `${usual}px`);
    // The topics of an open part grow out of its ball. A sheet with a text waits until the ball stops.
    const open = boxes[dive.part];
    if (open && (dive.near === 1 || !dive.still)) {
      const size = Math.round(short / 2 / wide[dive.ball] / dive.stop);
      // Only for those who need it: a change on the page itself would restyle every letter in every frame.
      for (const { style } of page.querySelectorAll<HTMLElement>(":scope > :is(.topics, .lesson)")) {
        style.setProperty("--ball", `${Math.round(open.midX)}px ${Math.round(open.midY)}px`);
        style.setProperty("--size", `${size}px`);
        style.setProperty("--under", `${Math.round(open.midY) + size}px`);
      }
    }
    const seen = ease((dive.depth - 0.85) / 0.15) * (1 - ease(dive.near * 3));
    boxes.sort((a, b) => a.top - b.top);
    boxes.forEach((box, k) => {
      const { i, label, scale, midX, midY, half, high, r, x } = box;
      let y = box.top;
      for (const above of boxes.slice(0, k))
        if (Math.abs(above.x - x) < above.half + half + 24 && y < above.top + above.high + gap) y = above.top + above.high + gap;
      slides[i] += (y - box.top - slides[i]) * (1 - Math.exp(-dt * 8));
      box.top += slides[i];
      const grown = seen * ease((shown - 0.07 * i) / 0.6);
      const lean = tilts[i] * (1 - dive.near);
      label.style.setProperty("--slide", `${Math.round(slides[i] / Math.max(scale, 0.1))}px`);
      label.style.setProperty("--shift", `${Math.round((x - midX) / Math.max(scale, 0.1))}px`);
      label.style.transform = `translate(${midX}px, ${midY}px) scale(${scale}) rotate(${lean}rad) translate(-50%, calc(-1 * var(--r) - 0.5em))`;
      label.style.zIndex = String(Math.round(pods[i].z * 50) + 50);
      label.style.opacity = String(early ? seen : ease(grown * 3 - 2));
      label.style.setProperty("--plate", String(early ? 1 - grown : 0));
      const pad = 0.42 * em * scale;
      roots[i].set((midX - width / 2) * to, (height / 2 - midY) * to, r * to, lean);
      tags[i].set(x - midX, midY - box.top - high / 2 + 0.12 * em * scale, half + pad, high / 2 + pad * 0.7).multiplyScalar(to * grown);
      tagHue[i].copy(podHue[i]);
    });
    for (let i = boxes.length; i < maxTags; i++) tags[i].w = 0;

    // The topics hang on the ball of their part.
    const topics = [...page.querySelectorAll<HTMLElement>(".topics li a")];
    bloom = topics.length && dive.near > 0.85 ? Math.min(1, bloom + dt / 0.9) : 0;
    topics.forEach((topic, i) => {
      topic.style.opacity = String(ease((bloom - 0.08 * i) / 0.55 * 3 - 2));
      topic.style.setProperty("--plate", String(early ? 1 - shown : 0));
    });
    if (open && bloom)
      topics.forEach((topic, i) => {
        const { left, top, width: w, height: h } = topic.getBoundingClientRect();
        const grown = ease((bloom - 0.08 * i) / 0.55);
        roots[i].set((open.midX - width / 2) * to, (height / 2 - open.midY) * to, open.r * to, 0);
        tags[i].set(left + w / 2 - open.midX, open.midY - top - h / 2, w / 2 + 0.6 * em, h / 2 + 0.25 * em).multiplyScalar(to * grown);
        tagHue[i].copy(podHue[dive.part]);
      });

    age = name === title ? age + dt : 0;
    title = name;
    name.style.opacity = String(early ? 1 : ease(shown * 3 - 2));
    name.style.setProperty("--plate", String(early ? 1 - shown : 0));
    const grown = ease((age - (name.classList.contains("inner") ? 0.1 : 0.9)) / 0.5);
    roots[maxTags - 1].set(0, 0, 0, 0);
    tags[maxTags - 1].set(sign.left * to, (height / 2 - sign.middle * grown) * to, sign.wide * to * grown, sign.tall * to * grown);
    const { x, y, z } = tones[wish() < 0 ? dive.ball : wish()];
    tagHue[maxTags - 1].setRGB(x, y, z);

    return boxes.filter(({ r }) => r > 1).map(({ midX, midY, r }) => ({ x: midX, y: midY, radius: r }));
  }

  // The section is left: its names are gone from the page, so their slime goes back into the balls, and that of the title up.
  function fold(dt: number) {
    const left = Math.exp(-dt * 14);
    tags.forEach((tag, i) => {
      const { x, y } = tag;
      tag.multiplyScalar(left);
      if (i === maxTags - 1) [tag.x, tag.y] = [x, y + dt * 2];
      if (tag.w < 0.006) tag.w = 0;
    });
  }

  // A place on the lower edge of a name, s goes from -1 to 1.
  function below(i: number, s: number, out: Vector3) {
    const { x, y, w: lean } = roots[i];
    const g = tags[i];
    const [right, up] = [g.x + s * g.z, g.y - g.w];
    return out.set(x + Math.cos(lean) * right + Math.sin(lean) * up, y - Math.sin(lean) * right + Math.cos(lean) * up, 0);
  }

  function hit(at: Vector3, own?: number) {
    for (let i = 0; i < maxTags - 1; i++) {
      const [b, g] = [roots[i], tags[i]];
      if (i === own || g.w <= 0) continue;
      if (Math.hypot(at.x - b.x, at.y - b.y) < b.z) return "ball";
      if (Math.abs(at.x - b.x - g.x) < g.z && Math.abs(at.y - b.y - g.y) < g.w) return "name";
    }
  }

  // Returns the number of the drops. tall is the half height of the screen, unit is the size of the letters, names is how many names leak.
  function leak(dt: number, tall: number, unit: number, names: number) {
    next -= dt;
    if (names && next < 0) {
      next = 0.25 + 0.4 * Math.random();
      const i = Math.floor(names * Math.random());
      const s = 1.5 * Math.random() - 0.75;
      beads.leak((out) => below(i, s, out), new Vector3(i, 0, 0), tall, unit * (0.5 + 0.26 * Math.random()), i, dive.ball);
    }
    if (!names) beads.shed();
    return beads.step(dt, still, plain, tall, false, names ? hit : undefined);
  }

  return { follow, fold, leak, beads, roots, tags, tagHue };
}
