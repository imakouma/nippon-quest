/** A software-backed WebGL 2 context can still display the same 3D world. */
export function createAcceleratedContext(canvas: HTMLCanvasElement, options: WebGLContextAttributes) {
  return canvas.getContext('webgl2', options) ?? undefined;
}

/** Only known CPU adapters need a smaller 3D render target. Keep private adapters at native quality. */
export function isSoftwareRenderer(gl: WebGL2RenderingContext): boolean {
  const debug = gl.getExtension('WEBGL_debug_renderer_info');
  const adapter: unknown = debug && gl.getParameter(debug.UNMASKED_RENDERER_WEBGL);
  return typeof adapter === 'string' && /swiftshader|llvmpipe|softpipe|software rasterizer/i.test(adapter);
}

/** Leave time for input and UI after a slow frame. Never block waiting for a GPU command. */
export function softwareFrames(gl: WebGL2RenderingContext) {
  let pending: WebGLSync | null = null;
  let submitted = -Infinity;
  let available = -Infinity;
  function dispose() {
    if (pending && !gl.isContextLost()) gl.deleteSync(pending);
    pending = null;
  }
  return {
    ready(now: number, moving: boolean, resized = false) {
      if (gl.isContextLost()) return false;
      if (pending) {
        if (!resized && gl.clientWaitSync(pending, 0, 0) === gl.TIMEOUT_EXPIRED) return false;
        dispose();
        // On a saturated CPU the first callback can be much later than the normal frame interval.
        available = now + Math.min(250, (now - submitted) * 0.5);
      }
      return resized || (now >= available && now - submitted >= (moving ? 50 : 200));
    },
    submitted(now: number) {
      pending = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      submitted = now;
    },
    dispose,
  };
}
