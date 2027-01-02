import { MeshLambertMaterial, Texture, Vector3, type WebGLRenderer } from 'three';
import { expect, test } from 'vitest';
import { surfaceDetail } from './renderer';

test('主人公の前にある建物と壁にも表面の模様を残し、画素を抜かない', () => {
  const material = new MeshLambertMaterial();
  surfaceDetail(material, new Vector3(), new Texture());
  const shader = {
    uniforms: {},
    vertexShader: '#include <project_vertex>',
    fragmentShader: '#include <clipping_planes_fragment>\n#include <color_fragment>',
  } as Parameters<typeof material.onBeforeCompile>[0];
  material.onBeforeCompile(shader, {} as WebGLRenderer);
  expect(shader.fragmentShader).toContain('texture2D(grainMap');
  expect(shader.fragmentShader).not.toContain('discard');
  expect(material.transparent).toBe(false);
  expect(material.opacity).toBe(1);
});
