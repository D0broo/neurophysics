// Real numbers from a device that is not at hand: open the site with ?fps in its address. Nothing is sent anywhere.
const asked = new URLSearchParams(location.search).has("fps");

export function createMeter(gl: WebGL2RenderingContext) {
  if (!asked) return;
  const names = gl.getExtension("WEBGL_debug_renderer_info");
  const card = names && gl.getParameter(names.UNMASKED_RENDERER_WEBGL);
  const id = "meter";
  const box = document.getElementById(id) ?? document.body.appendChild(Object.assign(document.createElement("output"), { id }));
  box.style.cssText = "position:fixed;z-index:99;left:4px;top:72px;padding:4px 6px;background:#000c;color:#fff;font:12px/1.3 monospace;white-space:pre-wrap;pointer-events:none";
  let [count, time, work, long] = [0, 0, 0, 0];

  return (gap: number, cost: number, scene: string) => {
    count++;
    time += gap;
    work += cost;
    long = Math.max(long, gap);
    if (time < 1000) return;
    box.textContent = `${Math.round((1000 * count) / time)} fps, longest ${Math.round(long)} ms, page ${(work / count).toFixed(1)} ms\n${scene}\n${card} ${devicePixelRatio}`;
    count = time = work = long = 0;
  };
}
