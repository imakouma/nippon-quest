import * as T from 'three';
import { aomoriModel } from '../orchardBattle/aomoriCast';

export function createFieldBoss(id: string) {
  const model = aomoriModel(id);
  if (!model) return;

  const data = new Float32Array(model.vertices);
  // Battle paint is stored in sRGB. Three lights vertex colors in linear space.
  const color = new T.Color();
  for (let i = 6; i < data.length; i += 9) {
    color.fromArray(data, i).convertSRGBToLinear().toArray(data, i);
  }
  const buffer = new T.InterleavedBuffer(data, 9);
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.InterleavedBufferAttribute(buffer, 3, 0));
  geometry.setAttribute('normal', new T.InterleavedBufferAttribute(buffer, 3, 3));
  geometry.setAttribute('color', new T.InterleavedBufferAttribute(buffer, 3, 6));
  geometry.setIndex(model.indices);
  const boss = new T.Mesh(geometry, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }));
  boss.castShadow = boss.receiveShadow = true;
  return boss;
}
