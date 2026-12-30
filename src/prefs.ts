import { useSyncExternalStore } from "react";

// A phone or a tablet: its card is some ten times weaker.
export const pocket = matchMedia("(pointer: coarse)").matches;

const standard = { night: true, motion: true, sound: false, quality: pocket ? 0.75 : 1, effects: 75, stars: [] as string[] };
type Prefs = typeof standard;

function read(): Prefs {
  try {
    return { ...standard, ...JSON.parse(localStorage.getItem("neurophysics") ?? "{}") };
  } catch {
    return standard;
  }
}

export let prefs = read();
const reduce = matchMedia("(prefers-reduced-motion: reduce)");
const listeners = new Set<() => void>();

// No motion: asked for by the settings of the page or of the computer.
export const calm = () => !prefs.motion || reduce.matches;

function mark() {
  document.documentElement.toggleAttribute("data-calm", calm());
  document.documentElement.toggleAttribute("data-day", !prefs.night);
}
mark();
reduce.addEventListener("change", mark);

export function change(part: Partial<Prefs>) {
  prefs = { ...prefs, ...part };
  mark();
  try {
    localStorage.setItem("neurophysics", JSON.stringify(prefs));
  } catch {
    // Without the storage the choice lasts until the page is closed.
  }
  listeners.forEach((f) => f());
}

export const restore = () => change({ ...standard, stars: prefs.stars });

export const usePrefs = () =>
  useSyncExternalStore(
    (f) => {
      listeners.add(f);
      return () => listeners.delete(f);
    },
    () => prefs,
  );
