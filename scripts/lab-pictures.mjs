// Draws the pictures of the laboratory cards: npm run dev, then node scripts/lab-pictures.mjs [mechanics/statics …]
import { mkdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
// shortcut: Playwright is borrowed from the maths site next door, install it here once the folders part.
const { chromium } = createRequire(new URL("../../neurolearn/package.json", import.meta.url))("@playwright/test");

// The best moment and preset for lessons where the usual ones show too little.
const best = { "molecular/matter/1": [2.6, 2], "atomic/reactions/1": [2.3, 1], "atomic/reactions/2": [3.8, 0], "atomic/reactions/3": [4, 2] };
const browser = await chromium.launch({ channel: "chrome" });
const site = "http://localhost:5190";
async function draw(paths, code) {
  const page = await browser.newPage();
  await page.addInitScript((code) => localStorage.setItem("neurophysics-lang", code), code);
  await page.route("**/empty.html", (r) =>
    r.fulfill({ contentType: "text/html", body: '<script type="module">import R from "/@react-refresh"; R.injectIntoGlobalHook(window); window.$RefreshReg$=()=>{}; window.$RefreshSig$=()=>(t)=>t; window.__vite_plugin_react_preamble_installed__=true; window.ok=1</script>' }),
  );
  await page.goto(`${site}/empty.html`);
  await page.waitForFunction("window.ok");
  for (const path of paths) {
    const pictures = await page.evaluate(async ([path, best]) => {
      for (const [file, unicodeRange] of [["minecraft.woff2", "U+0-B1, U+B4-10FFFF"], ["ukrainian.woff", "U+404, U+406, U+407, U+454, U+456, U+457, U+490, U+491"]]) document.fonts.add(await new FontFace("Minecraft Rus", `url("/src/${file}")`, { unicodeRange }).load());
      const { Pen } = await import("/src/labs/kit.ts");
      const { paint, starts } = await import("/src/labs/Stage.tsx");
      const { lessonOf } = await import("/src/labs/Trial.tsx");
      const scenes = (await import(`/src/labs/${path}.ts`)).default;
      return Object.entries(scenes).map(([number, scene]) => {
        const canvas = document.createElement("canvas");
        [canvas.width, canvas.height] = [1000, 600];
        const pen = new Pen(canvas.getContext("2d"), lessonOf(`${path}/${number}`).hue);
        [pen.yaw, pen.pitch] = scene.view ?? [0, 0];
        const [time, preset] = best[`${path}/${number}`] ?? [2.6];
        const values = scene.tries[preset]?.[1] ?? starts(scene.knobs);
        const state = scene.make?.(values);
        pen.dt = 1 / 60;
        for (let t = scene.make ? pen.dt : time; t <= time + 1e-6; t += pen.dt) paint(pen, scene, values, t, state);
        const small = document.createElement("canvas");
        [small.width, small.height] = [480, 288];
        const c = small.getContext("2d");
        c.imageSmoothingQuality = "high";
        c.drawImage(canvas, 0, 0, 480, 288);
        return [number, small.toDataURL("image/webp", 0.8).split(",")[1]];
      });
    }, [path, best]);
    const folder = new URL(`../public/labs/${code}/${path}/`, import.meta.url);
    mkdirSync(folder, { recursive: true });
    for (const [number, data] of pictures) writeFileSync(new URL(`${number}.webp`, folder), Buffer.from(data, "base64"));
    console.log(code, path, pictures.length);
  }
  await page.close();
}
const { sections } = await (async () => {
  const page = await browser.newPage();
  await page.goto(site);
  const found = await page.evaluate(() => import("/src/sections.ts").then((m) => ({ sections: m.sections })));
  await page.close();
  return found;
})();
const all = process.argv.length > 2 ? process.argv.slice(2) : sections.flatMap((s) => s.parts.map((p) => `${s.path.slice(1)}/${p.path}`));
await Promise.all(["uk", "ru", "en", "de"].map((code) => draw(all, code)));
await browser.close();
