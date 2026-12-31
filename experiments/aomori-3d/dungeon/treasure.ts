import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Hundredths of a tile. Bake each rigid part into a single draw call.
function part() {
  const pieces: T.BufferGeometry[] = [];
  function add(shape: T.BufferGeometry, tint: number, x: number, y: number, z: number) {
    const color = new T.Color(tint);
    const rgb = new Float32Array(shape.getAttribute('position').count * 3);
    for (let i = 0; i < rgb.length; i += 3) color.toArray(rgb, i);
    shape.setAttribute('color', new T.BufferAttribute(rgb, 3));
    pieces.push(shape.translate(x, y, z));
  }
  function box(color: number, x: number, y: number, z: number, w: number, h: number, d: number) {
    add(new T.BoxGeometry(w, h, d), color, x, y, z);
  }
  return { add, box, finish: () => mergeGeometries(pieces).scale(0.01, 0.01, 0.01) };
}

const brass = 0xffbc42;
const glint = 0xffe692;
const bronze = 0x9c4e21;
const ebony = 0x38172a;

function buildChest() {
  const base = part();
  const lid = part();
  base.box(ebony, 0, 5, 0, 93, 10, 62);
  base.box(brass, 0, 10, 0, 95, 5, 64);
  base.box(0x210f21, 0, 14, 0, 84, 5, 54);
  for (const side of [-1, 1]) {
    base.box(0x762332, side * 42, 26, 0, 6, 30, 58);
    base.box(brass, side * 43, 41, 0, 8, 5, 62);
    base.box(0xad2e2d, 0, 19, side * 27, 85, 13, 5);
    base.box(0xd8432e, 0, 32, side * 27, 85, 12, 5);
    base.box(brass, 0, 41, side * 28, 94, 5, 7);
    base.box(bronze, 0, 37, side * 29, 90, 3, 3);
    for (const x of [-34, 34]) {
      base.box(bronze, x, 25, side * 30, 12, 30, 4);
      base.box(brass, x, 25, side * 31, 8, 31, 4);
      for (const y of [17, 33]) base.add(new T.SphereGeometry(2.4, 7, 4), glint, x, y, side * 33);
    }
  }

  // The hinge sits on the rear lip. A separate inner panel is exposed when the lid opens.
  lid.box(ebony, 0, 2, 30, 92, 4, 61);
  lid.box(0x702334, 0, 0, 30, 77, 2, 46);
  const arch = (radius: number, width: number) =>
    new T.CylinderGeometry(radius, radius, width, 10, 1, false, 0, Math.PI).rotateZ(Math.PI / 2);
  lid.add(arch(29, 89), 0xd32e28, 0, 4, 30);
  for (const side of [-1, 1]) {
    lid.add(arch(30, 12), bronze, side * 34, 4, 30);
    lid.add(arch(31, 8), brass, side * 34, 4, 30);
    lid.add(arch(30, 4), brass, side * 45, 4, 30);
    lid.add(arch(24, 2), 0x902034, side * 47, 4, 30);
    lid.box(brass, 0, 5, 30 + side * 30, 95, 6, 4);
  }
  lid.box(ebony, 0, 0, 63, 21, 22, 4);
  lid.box(brass, 0, 0, 65, 17, 18, 4);
  lid.add(new T.SphereGeometry(3.5, 8, 6), ebony, 0, 2, 67);
  lid.box(ebony, 0, -3, 67, 4, 7, 2);
  return { base: base.finish(), lid: lid.finish() };
}

let chest: ReturnType<typeof buildChest> | undefined;
const lacquer = new T.MeshLambertMaterial({ vertexColors: true, emissive: 0x210a08 });

export function makeTreasure() {
  chest ??= buildChest();
  const root = new T.Group();
  const base = new T.Mesh(chest.base, lacquer);
  const lid = new T.Mesh(chest.lid, lacquer);
  base.castShadow = base.receiveShadow = lid.castShadow = lid.receiveShadow = true;
  lid.position.set(0, 0.45, -0.3);
  root.add(base, lid);
  return {
    root,
    setOpen(open: boolean) {
      lid.rotation.x = open ? -Math.PI * 0.54 : 0;
    },
  };
}

export function makeGuardian() {
  const root = new T.Group();
  const light = new T.MeshBasicMaterial({ vertexColors: true });
  const aura = part();
  for (const r of [37, 48]) {
    aura.add(new T.TorusGeometry(r, 1.5, 5, 36).rotateX(Math.PI / 2), 0xc097ff, 0, 4, 0);
  }
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    aura.add(
      new T.BoxGeometry(7, 2, 7).rotateY(a + Math.PI / 4),
      0xffecad,
      48 * Math.sin(a),
      5,
      48 * Math.cos(a),
    );
  }
  root.add(new T.Mesh(aura.finish(), light));
  const medallion = part();
  medallion.add(new T.CylinderGeometry(45, 45, 10, 32).rotateX(Math.PI / 2), 0x361457, 0, 0, 0);
  medallion.add(new T.CircleGeometry(40, 32), 0x7940d9, 0, 0, 6);
  medallion.add(new T.TorusGeometry(41, 2.2, 6, 32), 0xe4bfff, 0, 0, 6);
  const curve = new T.CatmullRomCurve3(
    [
      [-14, 12],
      [-10, 21],
      [2, 24],
      [13, 18],
      [14, 8],
      [2, -2],
      [0, -10],
    ].map(([x, y]) => new T.Vector3(x, y, 0)),
  );
  medallion.add(new T.TubeGeometry(curve, 24, 5.5, 8), 0xfff9ee, 0, 0, 8);
  medallion.add(new T.SphereGeometry(6, 12, 8), 0xfff9ee, 0, -23, 8);
  const seal = new T.Mesh(medallion.finish(), light);
  seal.name = 'seal';
  seal.position.y = 0.44;
  seal.rotation.x = -Math.PI / 4;
  root.add(seal);
  return root;
}

export function mountChests(
  scene: T.Scene,
  placements: readonly { id: string; x: number; z: number }[],
  refreshShadows: () => void,
  height: (x: number, z: number) => number = () => 0,
  landmarks: readonly T.Box3[] = [],
) {
  const chestBounds: T.Box3[] = [];
  const chests = placements.map(({ x, z, id }) => {
    const chest = makeTreasure();
    chest.root.name = id;
    chest.root.position.set(x, height(x, z), z);
    if (landmarks.length) {
      chest.setOpen(true);
      const open = new T.Box3().setFromObject(chest.root);
      chest.setOpen(false);
      // Leave the hinge clear of a facade behind the box, keeping both states on its tile.
      if (landmarks.some((b) => b.intersectsBox(open))) {
        chest.root.scale.z = 0.85;
        chest.root.position.z += 0.14;
      }
    }
    // Keep the actor placement stable when a saved or newly opened lid swings back.
    const bounds = new T.Box3().setFromObject(chest.root);
    chest.setOpen(true);
    chestBounds.push(bounds.expandByObject(chest.root));
    chest.setOpen(false);
    scene.add(chest.root);
    return { ...chest, x, z, opened: false };
  });
  return {
    chestBounds,
    setChest(x: number, z: number, opened: boolean) {
      const chest = chests.find((c) => c.x === Math.round(x) && c.z === Math.round(z));
      if (!chest || chest.opened === opened) return;
      chest.opened = opened;
      chest.setOpen(opened);
      refreshShadows();
    },
    // Follow the sight line, not Haru's facing. A chest directly behind his head needs a steeper view.
    chestOverlap(x: number, z: number, angle: number) {
      const targetX = x - Math.sin(angle),
        targetZ = z - Math.cos(angle);
      let nearest = 2;
      for (const c of chests) nearest = Math.min(nearest, Math.hypot(c.x - targetX, c.z - targetZ));
      return 1 - T.MathUtils.smoothstep(nearest, 0, 1.32);
    },
  };
}
