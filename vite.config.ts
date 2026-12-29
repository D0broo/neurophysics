import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import words from "./scripts/words.mjs";

const books = "public/sources";
// Cloudflare does not take bigger files.
const limit = 25 * 2 ** 20;

// Static hosting ignores Range requests, so the build also publishes each book in parts.
function bookParts(size: number): Plugin {
  const files: Record<string, [hash: string, length: number]> = {};
  return {
    name: "book-parts",
    config(_, { command }) {
      if (command === "build" && existsSync(books))
        for (const name of readdirSync(books, { recursive: true, encoding: "utf8" })) {
          if (!name.endsWith(".pdf")) continue;
          const data = readFileSync(`${books}/${name}`);
          files[`/sources/${name.replaceAll("\\", "/")}`] = [createHash("sha256").update(data).digest("hex").slice(0, 16), data.length];
        }
      // A build without the books hides everything that opens them.
      return { define: { __BOOKS__: existsSync(books), __BOOK_PARTS__: JSON.stringify({ size, limit, files }) } };
    },
    writeBundle({ dir }) {
      for (const [url, [hash, length]] of Object.entries(files)) {
        const data = readFileSync(`public${url}`);
        const folder = `${dir}/assets/books/${hash}`;
        mkdirSync(folder, { recursive: true });
        for (let at = 0; at < length; at += size) writeFileSync(`${folder}/${at / size}`, data.subarray(at, at + size));
        if (length > limit) rmSync(dir + url, { force: true });
      }
    },
  };
}

// The minifier loses "translate" next to "transform: none", so the styles stay as they are.
export default defineConfig({ plugins: [words(), react(), bookParts(2 ** 17)], build: { cssMinify: false } });
