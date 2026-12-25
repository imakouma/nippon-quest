/** Optional 3D layers must not stall the underlying game on a software renderer. */
export function createAcceleratedContext(canvas: HTMLCanvasElement, options: WebGLContextAttributes) {
  const gl = canvas.getContext('webgl2', { ...options, failIfMajorPerformanceCaveat: true });
  if (!gl) return;
  // Chromium can still supply SwiftShader. Browsers with private adapter names use the native check.
  const debug = gl.getExtension('WEBGL_debug_renderer_info');
  const adapter: unknown = debug && gl.getParameter(debug.UNMASKED_RENDERER_WEBGL);
  if (typeof adapter === 'string' && /swiftshader|llvmpipe|softpipe|software rasterizer/i.test(adapter)) {
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return;
  }
  return gl;
}
