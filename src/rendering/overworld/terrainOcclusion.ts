import { projectField3dPoint, type Field3dCamera, type Field3dPoint } from './field3dProjection';

class OcclusionGroup<T> {
  triangles: Array<{ face: T; height: number }> = [];
  maxHeight = -Infinity;
  private minHeight = Infinity;
  private minX = Infinity;
  private maxX = -Infinity;
  private minZ = Infinity;
  private maxZ = -Infinity;
  left = 0;
  right = 0;
  top = 0;
  bottom = 0;

  add(vertices: readonly Field3dPoint[], face: T): void {
    this.triangles.push({ face, height: vertices[0]!.height });
    for (const p of vertices) {
      this.minX = Math.min(this.minX, p.x);
      this.maxX = Math.max(this.maxX, p.x);
      this.minZ = Math.min(this.minZ, p.z);
      this.maxZ = Math.max(this.maxZ, p.z);
      this.minHeight = Math.min(this.minHeight, p.height);
      this.maxHeight = Math.max(this.maxHeight, p.height);
    }
  }

  project(camera: Field3dCamera): void {
    this.left = this.top = Infinity;
    this.right = this.bottom = -Infinity;
    // With positive depth a perspective-projected box is contained in its projected corners.
    // A box crossing the camera plane is rare and uses the precise triangle checks directly.
    if (
      camera.focalLength -
        this.maxHeight * camera.sinPitch -
        (this.maxZ - camera.targetZ) * camera.cosPitch <=
      1
    ) {
      this.left = this.top = -Infinity;
      this.right = this.bottom = Infinity;
      return;
    }
    const point = { x: this.minX, height: 0, z: 0 };
    const projected = { x: 0, y: 0, depth: 0, scale: 0 };
    for (const height of [this.minHeight, this.maxHeight]) {
      for (const z of [this.minZ, this.maxZ]) {
        point.height = height;
        point.z = z;
        projectField3dPoint(point, camera, projected);
        this.left = Math.min(this.left, projected.x);
        this.right = Math.max(this.right, (this.maxX - camera.targetX) * projected.scale);
        this.top = Math.min(this.top, projected.y);
        this.bottom = Math.max(this.bottom, projected.y);
      }
    }
  }
}

/** Only raised terrain can cover an actor standing on or above ground level. */
export function terrainOcclusionGroups<T>(
  layers: Array<{ triangles: readonly { vertices: readonly Field3dPoint[] }[]; faces: readonly T[] }>,
  tileSize: number,
): OcclusionGroup<T>[] {
  const groups = new Map<string, OcclusionGroup<T>>();
  const size = tileSize * 4;
  for (const { triangles, faces } of layers) {
    triangles.forEach(({ vertices }, index) => {
      const first = vertices[0]!;
      if (first.height <= 0) return;
      const key = `${Math.floor(first.x / size)},${Math.floor(first.z / size)}`;
      let group = groups.get(key);
      if (!group) groups.set(key, (group = new OcclusionGroup<T>()));
      group.add(vertices, faces[index]!);
    });
  }
  return [...groups.values()];
}
