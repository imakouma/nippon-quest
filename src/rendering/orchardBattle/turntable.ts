import { renderer, type Mesh } from './renderer';
import { westJapanModel } from './westJapan';
import { aomoriModel } from './aomoriCast';
import type { Vec } from './geometry';

// Use the battle geometry, light and shadows. Nothing is redrawn while the view is at rest.
export function turntable(canvas: HTMLCanvasElement) {
  const gpu = renderer(canvas);
  const gl = canvas.getContext('webgl2');
  if (!gpu || !gl) return;
  const outside: Vec = [300, 0, 300];
  const eye: Vec = [0, 2.08, 6.75];
  const focus: Vec = [0, 0.96, 0];
  let mesh: Mesh | undefined,
    lens = 5.22;
  const distance = Math.hypot(eye[1] - focus[1], eye[2]);
  const sin = (eye[1] - focus[1]) / distance,
    cos = eye[2] / distance;
  const release = () => {
    if (!mesh) return;
    // The preview context owns just this one VAO. Release its buffers on each
    // selection, even when the browser defers JavaScript garbage collection.
    gl.bindVertexArray(mesh.vao);
    const indices = gl.getParameter(gl.ELEMENT_ARRAY_BUFFER_BINDING);
    const vertices = gl.getVertexAttrib(0, gl.VERTEX_ATTRIB_ARRAY_BUFFER_BINDING);
    const parts = gl.getVertexAttrib(3, gl.VERTEX_ATTRIB_ARRAY_BUFFER_BINDING);
    gl.bindVertexArray(null);
    gl.deleteBuffer(indices);
    gl.deleteBuffer(vertices);
    if (parts) gl.deleteBuffer(parts);
    gl.bindBuffer(gl.ARRAY_BUFFER, null);
    gl.deleteVertexArray(mesh.vao);
    mesh = undefined;
  };
  return {
    select(id: string) {
      const model = westJapanModel(id) ?? aomoriModel(id);
      if (!model || gl.isContextLost()) return false;
      release();
      // Hold the scale constant while turning. Check the entire orbit for wings and long tails.
      lens = 5.32;
      const v = model.vertices;
      for (let i = 0; i < v.length; i += 9) {
        const radius = Math.hypot(v[i]!, v[i + 2]!);
        const height = v[i + 1]! - focus[1];
        // The closest point gives both the smallest depth and a safe upper
        // bound for the vertical projection at every yaw.
        const depth = distance - height * sin - radius * cos;
        const maxY = Math.abs(height) * cos + radius * sin;
        lens = Math.min(
          lens,
          (0.96 * depth) / maxY,
          (0.96 * depth * canvas.width) / (radius * canvas.height),
        );
      }
      mesh = gpu.upload(model);
      return true;
    },
    draw(yaw: number) {
      if (!mesh || gl.isContextLost()) return;
      gpu.draw(
        [{ mesh, origin: [0, 0, 0], yaw, material: 2 }],
        { eye, focus, lens },
        outside,
        undefined,
        outside,
        0,
      );
    },
    dispose() {
      release();
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}
