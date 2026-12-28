import * as T from 'three';
import { Scenery } from '../scenery';
import type { DungeonPlan } from './plan';
import { memorial } from './pinwheels';

export function shrine(scene: T.Scene, plan: DungeonPlan) {
  const props = new Scenery();
  const box = new T.BoxGeometry();
  const stone = new T.CylinderGeometry(0.46, 0.55, 1, 8, 1, false, Math.PI / 8);
  const nugget = new T.DodecahedronGeometry(0.5);
  const tile = plan.decor.indexOf(257);
  const x = tile % plan.width,
    z = Math.floor(tile / plan.width);
  const altar = new T.Group();
  altar.position.set(x, 0, z);
  scene.add(altar);
  if (plan.id === 'aomori') {
    // A braided sacred rope is tied into the back wall, clear of every walking tile.
    let back = z - 1;
    while (!plan.wall(x, back)) back--;
    for (const side of [-1, 1]) {
      const px = x + side * 1.71;
      props.put(stone, 0x595568, px, 0.98, back + 0.035, 0.79, 2.16, 0.82);
      props.put(stone, 0x877a79, px, 1.97, back + 0.035, 0.97, 0.18, 0.92);
      props.put(stone, 0x4e485c, px, 2.16, back + 0.035, 0.65, 0.24, 0.64);
      props.put(stone, 0xc14328, px, 1.66, back + 0.035, 0.8, 0.22, 0.8);
      for (let i = 0; i < 3; i++) {
        props.put(
          nugget,
          0x8c7a71,
          px + side * 0.61,
          1.43 + i * 0.17,
          back + 0.07,
          0.55 - i * 0.09,
          0.25,
          0.44 - i * 0.06,
        );
      }
    }
    const rope = (t: number) => 1.42 + 0.4 * t * t;
    for (let i = -20; i <= 20; i++) {
      const t = i / 20;
      props.put(
        stone,
        i % 2 === 0 ? 0xe9ac57 : 0xb56632,
        x + t * 1.72,
        rope(t),
        back + 0.46,
        0.11,
        0.106,
        0.13,
        1.94 + 0.32 * t,
      );
    }
    for (const i of [-2, -1, 0, 1, 2]) {
      const t = i * 0.37;
      for (let n = 0; n < 4; n++) {
        props.put(
          box,
          0xfff6df,
          x + t * 1.72 + (n % 2) * 0.055,
          rope(t) - 0.1 - 0.095 * n,
          back + 0.49,
          0.109,
          0.16,
          0.026,
          n % 2 === 0 ? 0.28 : -0.55,
        );
      }
    }
  } else if (plan.id === 'hokkaido') {
    // Steam has bleached the tips of the iron-rich columns around Usu's crater.
    let back = z - 1;
    while (!plan.wall(x, back)) back--;
    for (let i = -3; i <= 3; i++) {
      const px = x + i * 0.51;
      const h = [1.48, 2.04, 2.52, 1.68, 2.31, 1.96, 1.4][i + 3]!;
      const pz = back + 0.21 + 0.08 * Math.cos(i * 2.1);
      if (!plan.wall(Math.round(px), back)) continue;
      props.put(stone, 0x5d4045, px, h / 2, pz, 0.51, h, 0.52);
      props.put(stone, 0xdf7733, px, h * 0.58, pz, 0.525, 0.052, 0.53);
      props.put(stone, 0x975638, px, h * 0.77, pz, 0.53, h * 0.32, 0.54);
      props.put(stone, 0xce9353, px, h * 0.94, pz, 0.5, 0.145, 0.5);
      props.put(stone, 0xf1c77f, px, h, pz, 0.465, 0.091, 0.46);
    }
  }
  const rim =
    plan.id === 'nagasaki'
      ? [0xf5e9c8, 0xdac179]
      : plan.id === 'kanagawa'
        ? [0xffe6a1, 0xe2b334]
        : [0x583748, 0x874033];
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    props.put(
      nugget,
      rim[i % 2]!,
      x + 0.43 * Math.sin(a),
      0.095,
      z + 0.43 * Math.cos(a),
      0.35,
      0.27 + (i % 3) * 0.056,
      0.31,
      0,
      a,
    );
  }
  function lavaDisc(rad: number, h: number, color: number) {
    const disc = new T.Mesh(
      new T.CylinderGeometry(rad, rad + 0.02, 0.07, 18),
      new T.MeshBasicMaterial({ color }),
    );
    disc.position.y = h;
    altar.add(disc);
    return disc;
  }
  lavaDisc(0.409, 0.117, 0xff481e);
  const hot = lavaDisc(0.335, 0.135, 0xff9c16);
  const core = lavaDisc(0.207, 0.145, 0xffed7d);
  const flame = new T.PointLight(0xff541b, 5, 4.9, 1.6);
  flame.position.y = 0.84;
  altar.add(flame);
  const stele = plan.event ? memorial() : undefined;
  if (stele && plan.event) {
    stele.root.position.set(plan.event.x, 0, plan.event.z);
    scene.add(stele.root);
  }
  scene.add(props.finish(new T.MeshLambertMaterial()));
  return {
    x,
    z,
    animate(t: number) {
      stele?.animate(t);
      flame.intensity = 4.8 + 0.48 * Math.sin(5.6 * t) + 0.49 * Math.sin(t * 2.2);
      hot.scale.setScalar(0.97 + 0.034 * Math.sin(t * 4.5));
      core.position.set(0.055 * Math.sin(t * 3.3), 0.16, 0.032 * Math.cos(t * 4.5));
    },
  };
}

export function exitSteps(scene: T.Scene, plan: DungeonPlan) {
  const props = new Scenery();
  const box = new T.BoxGeometry();
  const { exit } = plan;
  const center = exit.x + (exit.width - 1) / 2;
  // Recess the exit steps into the last row of the original path.
  for (let i = 0; i < 5; i++) {
    props.put(
      box,
      i % 2 ? 0x95807e : 0x71667b,
      center,
      0.04 * i,
      exit.z - 0.48 + i * 0.21,
      exit.width - 0.08,
      0.07,
      0.22,
    );
  }
  for (const s of [-1, 1])
    props.put(box, 0xffd590, center + 0.13 * s, 0.103, exit.z - 0.54, 0.36, 0.04, 0.092, 0, s * 0.6);
  scene.add(props.finish(new T.MeshLambertMaterial()));
}
