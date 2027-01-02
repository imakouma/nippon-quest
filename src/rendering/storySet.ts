import * as T from 'three';
import { buildJourneyScenery } from './storyDiorama';
import { festivalLanterns } from './festivalLighting';
import type { StoryShot } from './storyShots';
import { buildStoryProp } from './storyProps';
import { batch, disposeStoryObjects, type StampShape } from './storyShapes';

function house(add: StampShape, x: number, z: number, roof: number, night: boolean) {
  const wood = 0x844631;
  add('block', 0xffe0ac, x, 1.08, z, 3.5, 2.25, 2.2);
  add('block', wood, x, 0.2, z + 1.1, 3.64, 0.48, 0.16);
  for (const side of [-1, 1]) {
    add('block', roof, x, 2.56, z + side * 0.72, 4.03, 0.25, 1.77, 0, side * 0.52);
    add('block', wood, x + side * 1.67, 1.09, z + 1.1, 0.15, 2.1, 0.15);
    add('block', wood, x + side, 1.15, z + 1.13, 0.94, 1.1, 0.1);
    for (const dx of [-0.18, 0.18])
      for (const dy of [-0.21, 0.21])
        add('block', night ? 0xffba54 : 0x9ccbd1, x + side + dx, 1.15 + dy, z + 1.2, 0.32, 0.37, 0.06);
  }
  add('block', wood, x, 0.85, z + 1.17, 0.83, 1.72, 0.12);
  add('block', 0xf2b658, x, 1.79, z + 1.33, 1.45, 0.12, 0.56, 0, 0.17);
  for (let i = -2; i <= 2; i++) add('block', 0xb02d3c, x + i * 0.25, 1.6, z + 1.51, 0.22, 0.32, 0.04);
}
function tree(add: StampShape, x: number, z: number, scale: number, cherry: boolean, fruit: boolean) {
  const trunk = 0x664332;
  add('post', trunk, x, scale * 0.93, z, 0.34 * scale, scale * 1.9, 0.34 * scale);
  for (const side of [-1, 1])
    add(
      'post',
      trunk,
      x + side * 0.31 * scale,
      scale * 1.39,
      z,
      0.16 * scale,
      scale,
      0.18 * scale,
      -side * 0.8,
    );
  const leaves = cherry ? [0xee819c, 0xff9fb4, 0xffccd3] : [0x256858, 0x4c9753, 0x8ec053];
  for (let i = 0; i < 7; i++) {
    const a = (i * Math.PI) / 3;
    const dx = i === 6 ? 0 : Math.cos(a) * 0.68;
    const y = i === 6 ? 2.9 : 2.09 + 0.17 * Math.sin(a * 3.6);
    const dz = i === 6 ? 0 : Math.sin(a) * 0.52;
    add(
      'oval',
      leaves[i === 6 ? 2 : i % 2]!,
      x + dx * scale,
      y * scale,
      z + dz * scale,
      1.68 * scale,
      1.54 * scale,
      1.56 * scale,
    );
    if (fruit && i < 5)
      add('oval', 0xe53b37, x + dx * scale, (y - 0.32) * scale, z + (dz + 0.68) * scale, 0.21, 0.23, 0.2);
  }
}

export function buildStorySet(shot: StoryShot) {
  const { location, night, id } = shot;
  const root = new T.Group();
  const world = batch(root);
  const { add } = world;
  const ocean = location === 'sea' || location === 'harbor';
  const basin = location === 'crater' || location === 'lake';
  const water = basin || ocean || location === 'stream' || location === 'river' || location === 'castle';
  const town =
    location === 'market' || location === 'plaza' || location === 'festival' || location === 'workshop';
  const grass = location === 'crater' ? 0x919475 : night ? 0x4c775a : 0x80b957;
  const road = ocean ? 0xd59861 : town ? 0xe3b071 : 0xc3bc6b;
  const waterLevel = -0.13;
  add('block', grass, 0, -0.23, 2.59, 32, 0.46, 9);
  add('block', road, 0, -0.03, 1.85, town || ocean ? 32 : 5.7, 0.08, 7.4);
  if (town) {
    // 縦長の画面でも手前の石畳が途中で切れないよう、地面の端まで敷く。
    for (let i = 0; i < 28; i++)
      for (let j = -9; j <= 9; j++) {
        const tint = [0xefc28b, 0xd9a970, 0xe8b476, 0xecc094][(i * 13 + j * j + i * j) % 4]!;
        add('block', tint, (j + (i % 2) * 0.5) * 0.54, 0.011, i * 0.31 - 1.65, 0.526, 0.032, 0.299);
      }
    if (location === 'festival') {
      add('block', 0x9c432c, -1.28, 0.29, -3.52, 3.6, 0.49, 1.44);
      for (let j = -5; j <= 5; j++) add('oval', 0xffcd6b, -1.28 + 0.322 * j, 0.54, -2.71, 0.28, 0.32, 0.28);
    }
    if (location === 'market' || location === 'plaza') {
      for (const side of [-1, 1]) {
        add('block', 0x985633, side * 2.76, 0.41, -0.41, 1.15, 0.75, 0.7);
        for (const dy of [0.12, 0.66]) add('block', 0x5a3927, side * 2.76, dy, -0.04, 1.17, 0.07, 0.08);
        for (let j = 0; j < 8; j++)
          add(
            'oval',
            j % 2 ? 0xf2593f : 0xd73239,
            side * 2.76 + ((j % 4) - 1.5) * 0.253,
            0.89 + Math.floor(j / 4) * 0.083,
            -0.27 - Math.floor(j / 4) * 0.28,
            0.26,
            0.26,
            0.26,
          );
      }
    }
  }
  if (ocean)
    for (let i = 0; i < 16; i++)
      add('block', i % 2 ? 0x955938 : 0xaf7048, 0, 0.015, -1.65 + i * 0.32, 24, 0.04, 0.305);
  if (!water) add('block', grass, 0, -0.32, -8, 32, 0.64, 15);
  if (water) {
    add('block', ocean ? 0x297da8 : 0x238c9d, 0, waterLevel - 0.5, -13, 40, 1, 23);
    for (let i = 0; i < 62; i++)
      add(
        'oval',
        i % 3 ? 0x74d6cc : 0xb8f3ed,
        6 * Math.sin(i * 2.62),
        waterLevel + 0.01,
        -2.15 - (i % 14) * 0.67,
        0.26 + (i % 6) * 0.18,
        0.022,
        0.09,
      );
    for (let i = 0; i < 14; i++) {
      const x = (i - 6.5) * 1.28;
      if (ocean) {
        add('post', 0x77452b, x, 0.23, -1.65, 0.16, 0.9, 0.16);
        add('post', 0xffdc91, x, 0.5, -1.65, 0.18, 0.11, 0.18);
      } else add('oval', i % 2 ? 0x74867b : 0x8b9373, x, -0.05, -1.92, 1.62, 0.48, 1.21);
    }
  }
  for (let i = -5; i <= 5; i++) {
    const height = (ocean ? 2.2 : 3.17) + 0.87 * Math.cos(i * 3.1 + id * 0.4);
    add('peak', ocean ? 0x63929b : 0x3a7968, i * 3.6, height * 0.5 - 0.33, -14 - (i % 3), 10, height, 9);
    if (basin || location === 'meadow' || town)
      add('peak', 0xf4f6eb, i * 3.6, height * 0.89 - 0.28, -14 - (i % 3), 2.38, height * 0.24, 2.16);
    if (!night) add('oval', 0xfaf9f0, i * 4.18, 4.9 + Math.sin(i * 1.31), -12, 3.65, 0.82, 1.23);
  }
  if (town) {
    for (let i = -2; i <= 2; i++) {
      if (i === 0) continue;
      house(add, i * 3.45, -5.8 + Math.sin(i * 4.1), i % 2 === 0 ? 0x476080 : 0x9a483a, night);
    }
  }
  if (id === 19) {
    add('oval', 0xffe79c, 0, 2.51, -8.5, 0.74, 0.74, 0.74);
    for (const side of [-1, 1]) house(add, side * 5.9, -10.7, 0x6d4841, false);
  }
  if (location === 'castle') {
    for (let level = 0; level < 3; level++) {
      const w = 4.4 - level * 0.91;
      add('block', 0xffeed0, -1.54, level * 1.15 + 0.54, -7, w, 1.2, w * 0.84);
      add('block', 0x324f65, -1.54, level * 1.15 + 1.15, -7, w + 0.84, 0.27, w * 0.84 + 0.73);
      for (const dx of [-1, 0, 1])
        add('block', 0x34485a, -1.54 + dx * 0.75, level * 1.15 + 0.66, -7 + w * 0.42, 0.23, 0.45, 0.05);
    }
  }
  if (location === 'sea') {
    for (let i = 0; i < 5; i++)
      add(
        'post',
        i % 2 ? 0x283244 : 0xffefcf,
        2.9,
        i * 0.68 + 0.29,
        -6.5,
        0.89 - i * 0.08,
        0.7,
        0.89 - i * 0.08,
      );
    add('post', 0xcf4138, 2.9, 3.45, -6.5, 0.96, 0.15, 0.96);
    add('post', 0xffce54, 2.9, 3.72, -6.5, 0.5, 0.5, 0.5);
    add('peak', 0xcf4138, 2.9, 4.1, -6.5, 0.84, 0.38, 0.84);
  }
  if (!ocean)
    for (const side of [-1, 1]) {
      const count = town || basin ? 1 : location === 'woods' || location === 'stream' ? 7 : 4;
      for (let i = 0; i < count; i++)
        tree(
          add,
          side * ((location === 'festival' ? 4.95 : 3.05) + Math.sin(i * 2.3) * 1.28 + i * 0.35),
          -1.53 - i * 1.35,
          0.94 + 0.26 * Math.cos(2 * i),
          location === 'castle',
          location === 'orchard' || location === 'market' || location === 'plaza' || id === 19,
        );
    }
  if (!ocean && !town)
    for (let i = 0; i < 76; i++) {
      const x = (i % 2 ? 1 : -1) * (2.24 + 1.56 * Math.abs(Math.cos(i)));
      const z = 1.7 * Math.sin(i * 2.3);
      add('oval', i % 2 ? 0x76a344 : 0x96bd52, x, 0.07, z, 0.41, 0.21, 0.35);
      if (i % 3 === 0) add('oval', i % 2 ? 0xffdf70 : 0xffefce, x, 0.17, z, 0.16, 0.14, 0.17);
    }
  const lamps = location === 'festival' ? festivalLanterns() : undefined;
  if (lamps) root.add(lamps.root);
  if ((!shot.journey && night) || location === 'plaza') {
    for (let i = -6; i <= 6; i++) {
      const y = 2.39 + 0.024 * i * i;
      const x = i * 0.86;
      add('oval', night && i % 2 === 0 ? 0xffdd7a : 0xef5439, x, y, -2.4, 0.46, 0.59, 0.46);
      for (const d of [-1, 1]) add('post', 0x502e34, x, y + d * 0.27, -2.4, 0.26, 0.09, 0.26);
      add('block', 0x493232, x, y + 0.34, -2.4, 0.89, 0.035, 0.035, 0.055 * i);
    }
    if (night && !lamps) {
      const glow = new T.PointLight(0xffad48, 13, 7);
      glow.position.set(1, 2.5, -1.7);
      root.add(glow);
    }
  }
  const journeyMotion = shot.journey && buildJourneyScenery(root, shot.journey);
  const prop = new T.Group();
  root.add(prop);
  const detail = batch(prop);
  const animateProp = buildStoryProp(shot, prop, detail.add);
  detail.finish();
  world.finish();
  function animate(time: number, reading = false) {
    journeyMotion?.(time);
    lamps?.animate(time);
    animateProp(time);
    if (shot.journey && shot.prop === 'book') {
      const finale = shot.journey.kind === 'ending';
      prop.scale.setScalar(reading ? 0.57 : 0.47);
      prop.position.set(
        finale ? 1.81 : 0.94,
        (reading ? 0.81 : 0.69) + 0.028 * Math.sin(time * 2),
        finale ? 0.42 : 0.64,
      );
      prop.rotation.set(-0.41, -0.37 + 0.11 * Math.sin(time), -0.06);
    }
  }
  return { root, animate, dispose: () => disposeStoryObjects(root) };
}
