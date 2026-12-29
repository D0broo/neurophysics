import { Vector3 } from "three";

// The colours of the slime of every section.
export const dyes = [
  [0.62, 0.7, 0.8],
  [0.25, 0.74, 1],
  [0.68, 0.24, 1],
  [0.05, 0.98, 0.72],
  [0.9, 0.92, 1],
  [0.12, 0.32, 1],
].map((c) => new Vector3(...c));

// The same for the arms and their drops: there glass is the colour of the name of optics.
export const tones = dyes.map((dye, i) => (i === 4 ? new Vector3(1, 0.84, 0.3) : dye));
