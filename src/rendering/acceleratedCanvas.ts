/** A software-backed WebGL 2 context can still display the same 3D world. */
export function createAcceleratedContext(canvas: HTMLCanvasElement, options: WebGLContextAttributes) {
  return canvas.getContext('webgl2', options) ?? undefined;
}
