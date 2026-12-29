import { finish, link } from "./gl";

// Chrome keeps a built program for the next visits only if the extension that tells about its end was off when the build began.
// So every program is first built here in a spare context, and then the main one gets it ready.
onmessage = async ({ data, ports }: MessageEvent<string>) => {
  const gl = new OffscreenCanvas(1, 1).getContext("webgl2") as unknown as WebGL2RenderingContext | null;
  if (gl) {
    await finish(gl, link(gl, data).program);
    gl.getExtension("WEBGL_lose_context")?.loseContext();
  }
  ports[0].postMessage(0);
};
