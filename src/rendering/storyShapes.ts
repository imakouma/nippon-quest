import * as T from 'three';

type Shape = 'block' | 'oval' | 'post' | 'peak';
type Stamp = { matrix: T.Matrix4; color: number };
export function batch(root: T.Group) {
  const stamps: Record<Shape, Stamp[]> = { block: [], oval: [], post: [], peak: [] };
  const place = new T.Object3D();
  function add(
    shape: Shape,
    color: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    roll = 0,
    pitch = 0,
    yaw = 0,
  ) {
    place.position.set(x, y, z);
    place.rotation.set(pitch, yaw, roll);
    place.scale.set(w, h, d);
    place.updateMatrix();
    stamps[shape].push({ color, matrix: place.matrix.clone() });
  }
  // Keep the diorama down to one draw per primitive, with local geometry
  // and materials that can be released on the next shot.
  function finish() {
    if (!Object.values(stamps).some((list) => list.length)) return;
    const material = new T.MeshLambertMaterial();
    for (const type of Object.keys(stamps) as Shape[]) {
      const list = stamps[type];
      if (!list.length) continue;
      const geometry =
        type === 'block'
          ? new T.BoxGeometry()
          : type === 'oval'
            ? new T.SphereGeometry(0.5, 10, 7)
            : type === 'post'
              ? new T.CylinderGeometry(0.5, 0.5, 1, 12)
              : new T.ConeGeometry(0.5, 1, 9);
      const mesh = new T.InstancedMesh(geometry, material, list.length);
      list.forEach(({ matrix, color }, i) => {
        mesh.setMatrixAt(i, matrix);
        mesh.setColorAt(i, new T.Color(color));
      });
      root.add(mesh);
    }
  }
  return { add, finish };
}
export type StampShape = ReturnType<typeof batch>['add'];

export function disposeStoryObjects(root: T.Object3D) {
  const resources = new Set<T.BufferGeometry | T.Material>();
  root.traverse((node) => {
    if (!(node instanceof T.Mesh)) return;
    if (node instanceof T.InstancedMesh) node.dispose();
    if (node instanceof T.SkinnedMesh) node.skeleton.dispose();
    resources.add(node.geometry);
    for (const m of Array.isArray(node.material) ? node.material : [node.material]) resources.add(m);
  });
  for (const resource of resources) resource.dispose();
}
