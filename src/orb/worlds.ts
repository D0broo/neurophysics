import { Matrix3, Vector3, type Vector4 } from "three";
import { sections } from "../sections";
import { wide } from "./dive";
import { rollPlanets } from "./planets";

const { sin, cos, PI } = Math;

// The same turns as in the shaders of the worlds, columns first.
const aboutX = (a: number) => new Matrix3().fromArray([1, 0, 0, 0, cos(a), sin(a), 0, -sin(a), cos(a)]);
const aboutZ = (a: number) => new Matrix3().fromArray([cos(a), sin(a), 0, -sin(a), cos(a), 0, 0, 0, 1]);

// Where the balls float on the screen: 1 is half of its short side. They stand far enough apart never to touch.
const ring = [[0, 0.44], [1.12, 0.16], [0.62, -0.45], [-0.62, -0.45], [-1.12, 0.16]];
const bowl = [[-0.62, 0.4], [0.62, 0.4], [1.12, -0.24], [0, -0.48], [-1.12, -0.24]];
const pond = [[-1.02, -0.1], [0, 0.07], [1.02, -0.1], [-0.52, -0.46], [0.52, -0.46]];
const cell = [[-0.64, 0.46], [0.64, -0.46], [0.64, 0.46], [-0.64, -0.46], [-1.16, 0], [1.16, 0]];
const wides = [cell, pond, bowl, ring, bowl, cell];

const stairs = [[-0.46, 0.8], [0.46, 0.46], [-0.46, 0.12], [0.46, -0.22], [-0.46, -0.56]];
const pool = [[-0.48, 0.05], [0.48, 0], [0, -0.45], [-0.48, -0.9], [0.48, -0.95]];
const tower = [[-0.5, 0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, -0.5], [0, 1.08], [0, -1.08]];
const talls = [tower, pool, stairs, stairs, stairs, tower];

export const sizeOf = (portrait: boolean) => (portrait ? 0.135 : 0.115);

// How far the balls hang from the camera, which itself hangs at 0.4 from the middle of the world.
const depths = [0.27, 0, 0.28, 0, 0.29, 0.4];
const eye = 0.4;
// The level of the water in the shader and how much it leans to the viewer.
const level = -0.06;
const slope = 0.42;

export type World = { time: number; spot: Vector3; clump: Vector3; portrait: boolean; room: number };

export const maxPods = 6;

const v = new Vector3();

export function placePods(section: number, { time, spot, clump, portrait, room }: World, pods: Vector4[], tilts: number[], orbits: Vector3[], spins: number[]) {
  const n = sections[section].parts.length;
  const places = (portrait ? talls : wides)[section];
  const lens = wide[section];
  const [aimY, size] = [portrait ? 0.05 : 0.07, sizeOf(portrait)];
  // In a window that is not very wide the balls come closer to the middle.
  const spread = portrait ? 1 : Math.min(1.12, (room - 0.32) / 1.12);
  const low = portrait ? 0.12 : 0.02;
  const planets = section === 0 ? rollPlanets(portrait ? 0.8 : 1.27 * spread, portrait ? 0.98 : 0.6, size, n, time, lens * depths[0], orbits, spins) : [];
  pods.forEach((p, i) => {
    if (i >= n) return p.set(0, 0, -9, 0);
    const [t, phase] = [time * 0.8, i * 2.1];
    let far = depths[section];
    let x = (places[i][0] * spread + 0.022 * sin(t * 0.6 + phase)) * lens;
    let y = (places[i][1] + 0.03 * sin(t + phase * 1.3)) * lens + aimY;
    tilts[i] = 0.075 * cos(t + phase * 1.3) + 0.03 * sin(t * 0.6 + phase);
    if (section === 1) {
      // On the water: it lifts the balls and rocks them.
      y = places[i][1] * lens + aimY;
      const z = (level - eye * y) / (slope - y);
      far = eye - z;
      const wave = 0.01 * sin(x * far * 9 + time * 1.7) + 0.008 * sin(z * 12 - time * 1.4 + x * far * 5);
      y += (0.35 * size * far * lens + 1.5 * wave) / far;
      tilts[i] = 0.13 * cos(x * far * 9 + time * 1.7) + 0.05 * sin(time * 0.9 + phase);
    }
    let big = 1;
    if (section === 0) {
      [x, y] = [planets[i][0] * lens, (planets[i][1] + low) * lens + aimY];
      orbits[1].set(0, (low * lens + aimY) * far, eye - far);
    }
    if (section === 2) {
      // Around the coil on a ring of light, one after another.
      const [a, b] = portrait ? [0.6, 0.88] : [1.14 * spread, 0.46];
      const turn = -time * 0.13 + (2 * PI * i) / n;
      const roll = 0.07 + 0.03 * sin(time * 0.5);
      const [p, q] = [a * cos(turn), b * sin(turn)];
      x = (p * cos(roll) - q * sin(roll)) * lens;
      y = (p * sin(roll) + q * cos(roll) + low) * lens + aimY;
      big = 1 - 0.14 * sin(turn);
      orbits[0].set(a * lens * far, b * lens * far, roll);
      orbits[1].set(0, low * lens * far + aimY * far, eye - far);
      orbits[2].set(-time * 0.13, 0, 0);
    }
    if (section === 4) {
      // The crystals turn with the prism, and every flash that comes from it pushes its crystal.
      const since = ((time * 0.22 + i * 0.2 + 0.13) % 1) / 0.22;
      const kick = 1 + 0.32 * since * Math.exp(-2.2 * since);
      const swing = 0.09 * sin(time * 0.4);
      const [p, q] = [places[i][0] * spread, places[i][1]];
      x = (p * cos(swing) - q * sin(swing)) * kick * lens;
      y = (p * sin(swing) + q * cos(swing)) * kick * lens + aimY;
      tilts[i] = 0.9 * swing + 0.2 * since * Math.exp(-2.2 * since) * sin(since * 9);
    }
    v.set(x, y, -1);
    if (section === 3) {
      // On the glowing film: where the look at this place meets it.
      const lean = aboutX(0.92 + 0.1 * sin(time * 0.4)).multiply(aboutZ(-0.25));
      const up = new Vector3(0, 1, 0).applyMatrix3(lean);
      const from = spot.clone().sub(clump).setZ(spot.z + eye - clump.z);
      far = Math.min(0.44, Math.max(0.27, -from.dot(up) / v.dot(up)));
      if (v.dot(up) >= 0) far = 0.44;
      // Every crest that runs under a ball throws it up. The numbers are those of the film in the shader.
      const at = v.clone().multiplyScalar(far).add(from).applyMatrix3(lean.clone().transpose());
      const turn = 92 * Math.hypot(at.x, at.z) - 6 * time;
      const fly = (((PI / 2 - turn) / (2 * PI)) % 1 + 1) % 1;
      v.addScaledVector(up, (0.012 + 0.1 * fly * (1 - fly)) / far);
      tilts[i] = 0.14 * sin(2 * PI * fly) * (i % 2 ? 1 : -1);
      orbits[i].set(at.x, at.z, fly);
    }
    if (section === 5) {
      // Electrons stand at the opposite ends of their orbits, and the orbits slowly turn around the nucleus.
      const k = i >> 1;
      const along = (PI * k) / 3 - 0.06 * time;
      const [a, b] = portrait ? [0.64 * cos(along), 1.1 * sin(along)] : [1.16 * spread * cos(along), 0.52 * sin(along)];
      orbits[k].set(Math.atan2(b, a), Math.hypot(a, b) * lens * eye, 0);
      const turn = orbits[k].x + PI * (i % 2);
      v.set(cos(turn), sin(turn), 0).multiplyScalar(orbits[k].y).add(spot);
      p.set(v.x, v.y, v.z, size * lens * eye);
      return;
    }
    v.multiplyScalar(far);
    p.set(spot.x + v.x, spot.y + v.y, spot.z + eye + v.z, size * big * lens * far);
  });
}
