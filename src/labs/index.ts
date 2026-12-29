import { createContext } from "react";
import type { Scene, Scenes } from "./kit";

// Every part has its own file: mechanics/kinematics.ts holds the experiments of its lessons.
const files = import.meta.glob<{ default: Scenes }>("./*/*.ts");
const loaded: Record<string, Promise<Scenes>> = {};

// The path of a lesson: section/part/number.
export function loadScene(path: string): Promise<Scene | undefined> {
  const [section, part, number] = path.replace(/^\//, "").split("/");
  const file = `./${section}/${part}.ts`;
  return (loaded[file] ??= files[file] ? files[file]().then((m) => m.default) : Promise.resolve({})).then((scenes) => scenes[Number(number)]);
}
const scenes: Record<string, Promise<Scene | undefined>> = {};
export const sceneOf = (path: string) => (scenes[path] ??= loadScene(path));

// Opens the experiment of a lesson in a window.
export const Trying = createContext<(path: string) => void>(() => {});
