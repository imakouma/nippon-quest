import * as T from 'three';
import { crestModel } from './collection/crests';
import { motifModel } from './motifArt/discovery';
import { batch } from './storyShapes';
import type { Journey } from './storyJourney';

/** Frame the existing map/collection sculpture and instance its many small pieces.
 * Clone the few shared geometries so leaving a scene can't dispose the live field's buffers. */
function sculpture(source: T.Group, span: number, height: number) {
  const bounds = new T.Box3().setFromObject(source, true);
  const size = bounds.getSize(new T.Vector3());
  const center = bounds.getCenter(new T.Vector3());
  const scale = Math.min(height / size.y, span / Math.max(size.x, size.z));
  const group = new T.Group();
  const batches = new Map<T.BufferGeometry, { matrix: T.Matrix4; color: T.Color }[]>();
  source.traverse((node) => {
    if (!(node instanceof T.Mesh)) return;
    const pieces = batches.get(node.geometry) ?? [];
    pieces.push({ matrix: node.matrixWorld, color: node.material.color });
    batches.set(node.geometry, pieces);
  });
  const paint = new T.MeshLambertMaterial();
  for (const [geometry, pieces] of batches) {
    const mesh = new T.InstancedMesh(geometry.clone(), paint, pieces.length);
    pieces.forEach((piece, i) => {
      mesh.setMatrixAt(i, piece.matrix);
      mesh.setColorAt(i, piece.color);
    });
    mesh.position.set(-center.x, -bounds.min.y, -center.z);
    group.add(mesh);
  }
  group.scale.setScalar(scale);
  return group;
}

export function buildJourneyScenery(root: T.Group, { area, landmark, kind }: Journey) {
  const model = motifModel(landmark);
  if (!model) throw Error('Missing story landmark: ' + landmark);
  const vista = sculpture(model, 5.6, 2.86);
  vista.name = landmark;
  vista.position.set(0, -0.09, -5.75);
  vista.rotation.y = -0.27;
  root.add(vista);

  // The regional crest appears between the player and the prefecture guardian.
  if (kind === 'sign') {
    const crest = sculpture(crestModel(area)!, 1.18, 1.04);
    crest.name = 'crest/' + area;
    root.add(crest);
    return (time: number) => {
      crest.position.set(0, 0.59 + 0.054 * Math.sin(time * 2), 0.14);
      crest.rotation.y = 0.36 * Math.sin(time * 1.4);
    };
  }
  if (kind === 'town' || kind === 'mid') return;
  const light = new T.Group();
  root.add(light);
  const { add, finish } = batch(light);
  // Chapter title: an arc of migratory birds. Challenges: a broken barrier of
  // amber crystals. History and endings: moving traces of recovered knowledge.
  if (kind === 'chapter') {
    for (let i = -3; i <= 3; i++)
      for (const s of [-1, 1])
        add(
          'block',
          0x314965,
          i * 0.59 + s * 0.08,
          2.38 - Math.abs(i) * 0.13,
          -2.75,
          0.18,
          0.047,
          0.09,
          s * 0.37,
        );
  } else if (kind === 'challenge') {
    for (const side of [-1, 1])
      for (let i = 0; i < 7; i++)
        add(
          'peak',
          i % 2 ? 0xf5ad49 : 0xde6435,
          side * (2.38 - i * 0.15),
          0.27 + i * 0.29,
          -0.87,
          0.14,
          0.29,
          0.11,
          side * 0.68,
        );
  } else {
    for (let i = 0; i < 33; i++) {
      const a = 2.4 * i;
      const radius = 0.035 + 0.015 * (i % 3);
      add(
        'block',
        kind === 'history' ? 0xbff5ff : 0xffdf79,
        2.44 * Math.cos(a),
        0.24 + (i % 11) * 0.21,
        -1.4 + 0.71 * Math.sin(a),
        radius,
        radius,
        radius,
        a,
      );
    }
  }
  finish();
  return (time: number) => {
    light.position.y = 0.088 * Math.sin(time * 1.83);
    if (kind === 'chapter') light.position.x = 0.67 * Math.sin(time * 0.56);
    else if (kind !== 'challenge') light.rotation.y = 0.19 * Math.sin(time * 0.55);
  };
}
