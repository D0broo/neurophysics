import { existsSync } from "node:fs";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import words from "./scripts/words.mjs";

// The books are not in the repository: a build without them hides everything that opens them.
const define = { __BOOKS__: existsSync("public/sources") };

// The minifier loses "translate" next to "transform: none", so the styles stay as they are.
export default defineConfig({ define, plugins: [words(), react()], build: { cssMinify: false } });
