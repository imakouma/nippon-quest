import { merchantCap, elderMerchant } from './interior/vendors';
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Keep the distinctive silhouettes of the town and harbor sprite sheets.
interface Look {
  hair: number;
  coat: number;
  trim: number;
  height: number;
  style: 'bob' | 'brim' | 'kerchief' | 'bun' | 'band' | 'cap' | 'tuft' | 'sailor';
  glasses?: boolean;
  beard?: boolean;
  apron?: number;
  apple?: boolean;
  skirt?: boolean;
  pack?: boolean;
  capColor?: number;
}

const cream = 0xffebcd;
const leather = 0x663f32;
const gold = 0xf6b74c;
const ink = 0x312133;
const visor = 0x282338;
const looks = new Map<string, Look>([
  // Aomori story cast, matching the plaza and opening-market model sheets.
  [
    'story-kanae',
    { hair: 0x322536, coat: 0x823345, trim: 0xffdaaa, height: 0.98, style: 'bob', skirt: true },
  ],
  [
    'story-shiori',
    {
      hair: 0x62352c,
      coat: 0x697535,
      trim: cream,
      height: 0.9,
      style: 'brim',
      skirt: true,
      capColor: 0xc1433d,
    },
  ],
  [
    'story-riku',
    {
      hair: 0x573327,
      coat: 0xd68829,
      trim: cream,
      height: 0.94,
      style: 'cap',
      capColor: 0x26345c,
      pack: true,
    },
  ],
  ['story-child', { hair: 0x392735, coat: 0xf0a836, trim: cream, height: 0.78, style: 'bob' }],
  [
    'story-grower',
    { hair: 0x4f3031, coat: 0xbf4a40, trim: cream, height: 0.97, style: 'bun', skirt: true, apron: 0xf7d69e },
  ],
  ['ferry', { hair: 0x57383a, coat: 0x38334e, trim: 0xfff3e9, height: 0.93, style: 'sailor' }],
  ['npc_talk_1', { hair: 0xb8a6b1, coat: 0x78845d, trim: cream, height: 0.94, style: 'bob', skirt: true }],
  ['npc_talk_2', { hair: 0x663530, coat: 0xe06c26, trim: 0xe8bc7a, height: 0.99, style: 'brim', pack: true }],
  [
    'npc_talk_3',
    { hair: 0x844938, coat: 0xe1a139, trim: cream, height: 0.93, style: 'kerchief', skirt: true },
  ],
  [
    'npc-aomori-haru',
    { hair: 0x4b3331, coat: 0x316957, trim: cream, height: 0.89, style: 'tuft', glasses: true, pack: true },
  ],
  [
    'npc-aomori-shop',
    {
      hair: 0x674d53,
      coat: cream,
      trim: 0xc33142,
      height: 0.92,
      style: 'kerchief',
      apron: 0x34436d,
      apple: true,
      skirt: true,
    },
  ],
  [
    'npc-aomori-inn',
    { hair: 0x564357, coat: 0x863d60, trim: cream, height: 0.96, style: 'bun', apron: 0xecc5a0, skirt: true },
  ],
  [
    'npc-aomori-smith',
    { hair: ink, coat: cream, trim: 0xc53e37, height: 1.02, style: 'band', apron: leather, beard: true },
  ],
  ['npc-aomori-board', { hair: 0x3c3040, coat: 0xdf9926, trim: cream, height: 1, style: 'band' }],
  [
    'npc-aomori-dex',
    { hair: 0x663648, coat: 0x873552, trim: cream, height: 0.98, style: 'bun', glasses: true, skirt: true },
  ],
  ['npc-aomori-arena', { hair: 0x372835, coat: 0x263552, trim: gold, height: 1, style: 'cap', beard: true }],
  [
    'npc_barber',
    {
      hair: 0x4f3145,
      coat: 0xac618d,
      trim: cream,
      height: 0.96,
      style: 'kerchief',
      apron: 0x894269,
      skirt: true,
    },
  ],
  [
    'npc-review-exchange',
    { hair: 0x593535, coat: 0xaf3045, trim: gold, height: 0.91, style: 'cap', pack: true },
  ],
]);

type Triple = [number, number, number];
const ball = new T.SphereGeometry(1, 12, 8);
const detail = new T.SphereGeometry(1, 8, 5);
const hoop = new T.TorusGeometry(9, 1.2, 5, 20);
const box = new T.BoxGeometry();
// A folded hem rises over the fringe and slopes down to the knot at the nape.
// A full ellipsoid here would show through the parting and cover the forehead.
const kerchief = new T.LatheGeometry(
  [
    new T.Vector2(0, 0),
    new T.Vector2(35, 0),
    new T.Vector2(38, 1),
    new T.Vector2(39, 3),
    new T.Vector2(38, 5),
    new T.Vector2(36, 6),
    new T.Vector2(36, 10),
    new T.Vector2(33, 17),
    new T.Vector2(27, 23),
    new T.Vector2(19, 28),
    new T.Vector2(10, 31),
    new T.Vector2(0, 32),
  ],
  24,
).rotateX(-0.29);

// Batch by joint, so buttons, hair locks and facial features add no draw calls.
function joint(parent: T.Object3D, cloth: T.Material, pivot: Triple) {
  const pieces: T.BufferGeometry[] = [];
  const transform = new T.Object3D();
  function add(tint: number, at: Triple, size: Triple, roll = 0, shape?: T.BufferGeometry) {
    transform.position.set(...at);
    transform.scale.set(...size);
    transform.rotation.z = roll;
    transform.updateMatrix();
    const g = shape ?? (Math.max(...size) < 10 ? detail : ball);
    const piece = new T.BufferGeometry().copy(g).deleteAttribute('uv').applyMatrix4(transform.matrix);
    const color = new T.Color(tint);
    const rgb = new Float32Array(piece.getAttribute('position').count * 3);
    for (let i = 0; i < rgb.length; i += 3) color.toArray(rgb, i);
    piece.setAttribute('color', new T.BufferAttribute(rgb, 3));
    pieces.push(piece);
  }
  function taper(tint: number, y: number, top: number, bottom: number, height: number, depth = 0.8) {
    add(tint, [0, y, 0], [1, 1, depth], 0, new T.CylinderGeometry(top, bottom, height, 16));
  }
  function finish() {
    const mesh = new T.Mesh(mergeGeometries(pieces), cloth);
    mesh.receiveShadow = true;
    mesh.position.set(...pivot);
    parent.add(mesh);
    return mesh;
  }
  return { add, taper, finish };
}

function makeHead(torso: T.Mesh<T.BufferGeometry, T.Material>, look: Look, skin: number) {
  const { style, hair, trim, coat } = look;
  const head = joint(torso, torso.material, [0, 80, 0]);
  const { add, taper } = head;
  add(skin, [0, 1, 2], [29, 28, 27]);
  add(skin, [0, -9, 28], [2.2, 2.4, 2.7]);
  add(hair, [0, 9, -6], [34, 32, 31]);
  const hairLight = new T.Color(hair).multiplyScalar(1.35).getHex();
  for (const s of [-1, 1]) {
    add(skin, [s * 28, -5, 1], [5.6, 7, 5]);
    add(0xa9483c, [s * 2.2, -15, 24.1], [2.9, 0.92, 1], s * 0.25);
    add(0xeb9478, [s * 17, -10, 21.4], [3.8, 1.7, 1.5]);
    add(hair, [s * 11, 6, 26.3], [6.8, 1.4, 1.4], s * 0.11);
    add(hair, [s * 27, 11, 7], [6, 17, 12], s * 0.25);
    if (style === 'kerchief') add(hairLight, [s * 13, 17, 20], [9, 19, 9], s * 0.89);
    else if (style !== 'band') add(hairLight, [s * 15, 19, 20], [10, 21, 9], s * 0.89);
    if (style === 'bob' || style === 'brim' || style === 'kerchief') {
      add(hair, [s * 24, -7, -13], [12, 18, 16], s * 0.28);
      add(hairLight, [s * 30, -8, -10], [7, 13, 14], s * 0.58);
    }
    if (look.glasses) add(leather, [s * 11, -3, 30], [1, 0.92, 1], 0, hoop);
    if (look.beard) add(hair, [s * 7, -13, 25], [10, 3.7, 4], -s * 0.27);
  }
  if (look.glasses) add(leather, [0, -3, 30], [3, 1, 1]);
  if (look.beard) add(hair, [0, -21, 12], [22, 10, 12]);
  if (style === 'sailor') {
    // town-npcs/07: low tied hair, flared white crown and gold braid above a dark peak.
    for (const s of [-1, 1]) {
      add(hairLight, [s * 22, -9, -19], [13, 16, 13], s * 0.5);
      add(gold, [s * 30, -11, 4], [2.3, 3.1, 2.3]);
    }
    add(hair, [0, -13, -33], [14, 13, 12]);
    taper(visor, 22, 38, 36, 10, 1.04);
    taper(trim, 32, 42, 38, 14, 0.96);
    add(trim, [0, 39, 0], [42, 9, 40]);
    add(visor, [0, 18, 29], [32, 3.8, 19]);
    add(gold, [0, 23, 30], [33, 1.6, 11]);
    for (const s of [-1, 1]) add(gold, [s * 32, 22, 21], [3.5, 3.5, 3.5]);
    add(gold, [0, 31, 39], [8.5, 8.5, 3]);
    add(visor, [0, 31, 41], [6.6, 6.6, 2]);
    add(gold, [0, 31, 43], [1.4, 4, 1]);
    add(gold, [0, 29, 43], [4, 1.3, 1]);
  } else if (style === 'brim' || style === 'cap') {
    const hat = look.capColor ?? (style === 'brim' ? trim : coat);
    add(hat, [0, 28, -1], [38, 18, 37]);
    taper(style === 'brim' ? leather : ink, 22, 38, 37, 8, 1.03);
    if (style === 'brim') add(hat, [0, 19, 0], [46, 3.4, 46]);
    else add(ink, [0, 18, 26], [30, 3, 17]);
    add(gold, [0, 27, 37], [5.2, 5.2, 2.1]);
    if (look.beard) {
      add(cream, [3, 46, -3], [5, 13, 5], -0.38);
      add(cream, [-4, 45, -3], [4, 11, 4], 0.62);
    }
  } else if (style === 'bun') {
    add(hairLight, [0, 37, -17], [18, 16, 17]);
    add(trim, [10, 35, -2], [12, 4, 5], 0.24);
  } else if (style === 'kerchief') {
    add(trim, [0, 14, -4], [1, 1, 1], 0, kerchief);
    add(trim, [0, 4, -40], [9, 8, 8]);
    for (const s of [-1, 1]) add(trim, [s * 10, -2, -40], [12, 5, 4], -s * 0.6);
  } else if (style === 'band') {
    taper(trim, 17, 36, 36, 11, 1.07);
    add(trim, [30, 18, -17], [14, 5, 6], 0.45);
    add(trim, [30, 23, -17], [6, 12, 6], 0.19);
  }
  if (style === 'band' || style === 'tuft') {
    for (const s of [-1, 1]) add(hairLight, [s * 7, 39, -3], [5, 13, 7], -s * 0.79);
  }
  const face = head.finish();
  face.name = 'head';
  const eyes = joint(face, face.material, [0, -3, 0]);
  for (const s of [-1, 1]) {
    eyes.add(cream, [s * 11, 0, 26.1], [5.8, 6.6, 2.3]);
    eyes.add(ink, [s * 11, 0, 27.1], [4.4, 6, 2.4]);
    eyes.add(0xffffff, [s * 11 + 1.2, 2, 29.5], [1.3, 1.5, 0.8]);
  }
  return { face, gaze: eyes.finish() };
}

function makeCoat(root: T.Group, cloth: T.Material, look: Look, skin: number) {
  const { coat, trim, apron, skirt } = look;
  const body = joint(root, cloth, [0, 58, 0]);
  body.add(skin, [0, 54, 0], [11, 15, 11]);
  body.add(ink, [0, 1, 0], [22, 12, 16]);
  body.taper(coat, 25, 19, 27, 45);
  body.add(coat, [0, 44, 0], [24, 10, 16]);
  const sailor = look.style === 'sailor';
  body.taper(sailor ? visor : trim, 5, 27, 28, 4);
  if (skirt) {
    body.taper(coat, 3, 23, 32, 29);
    body.taper(trim, -10, 32, 32, 3);
  }
  if (apron) {
    body.taper(apron, 12, 26, 31, 25);
    body.add(apron, [0, 30, 17], [30, 30, 5], 0, box);
    body.add(cream, [0, 14, 22], [21, 4, 3], 0, box);
    if (look.apple) {
      body.add(trim, [0, 8, 24], [7, 6, 2]);
      body.add(0x58823b, [3, 14, 25], [4, 2, 1.5], 0.5);
    }
  } else if (sailor) {
    for (const side of [-1, 1]) {
      for (const y of [13, 23]) body.add(gold, [side * 7, y, 21 - y * 0.14], [2.4, 2.4, 2]);
    }
    body.add(visor, [0, 36, 16], [6, 17, 3], 0.7);
    body.add(trim, [0, 36, 18], [1.5, 17, 2], 0.7);
  } else {
    for (const y of [14, 24, 34]) body.add(gold, [0, y, 22 - y * 0.14], [2.4, 2.4, 1.9]);
  }
  for (const s of [-1, 1]) body.add(trim, [s * 9, 47, 11], [15, 6, 9], s * 0.54);
  if (look.pack) {
    body.add(leather, [0, 24, -19], [21, 21, 10]);
    body.add(0xa9633d, [0, 32, -24], [21, 11, 7]);
    body.add(gold, [0, 26, -30], [4, 4, 2]);
    for (const s of [-1, 1]) body.add(leather, [s * 16, 35, 10], [3, 17, 6], s * 0.15);
  }
  return body.finish();
}

function makeLimbs(
  root: T.Group,
  torso: T.Mesh<T.BufferGeometry, T.Material>,
  look: Look,
  skin: number,
  side: number,
) {
  const cloth = torso.material;
  const sleeve = joint(torso, cloth, [side * 21, 42, 0]);
  sleeve.add(look.coat, [side * 3.5, -7, 0], [10, 14, 12], side * 0.35);
  const shoulder = sleeve.finish();
  const forearm = joint(shoulder, cloth, [side * 7, -15, 0]);
  forearm.add(look.coat, [side * 2, -4, 0], [9.5, 12, 11], side * 0.32);
  forearm.add(look.trim, [side * 4, -11, 1], [10, 6, 11], side * 0.23);
  if (look.style === 'sailor') forearm.add(gold, [side * 3, -7, 1], [11, 3, 12], side * 0.23);
  const elbow = forearm.finish();
  const palm = joint(elbow, cloth, [side * 4, -14, 1]);
  palm.add(skin, [side, -5, 2], [7, 9, 8]);
  const wrist = palm.finish();
  const thigh = joint(root, cloth, [side * 12, 58, 0]);
  thigh.taper(ink, -11, 11, 9, 30, 1.08);
  thigh.add(ink, [0, -26, 0], [9, 8, 9]);
  const hip = thigh.finish();
  const shin = joint(hip, cloth, [0, -26, 0]);
  shin.taper(ink, -10, 9, 8, 22, 1.05);
  shin.taper(leather, -17, 10, 9, 17, 1.11);
  shin.taper(0x995e40, -9, 11, 11, 5, 1.09);
  const knee = shin.finish();
  const boot = joint(knee, cloth, [0, -26, 0]);
  boot.add(leather, [0, 2, 4], [10.6, 8, 16]);
  boot.add(0xd8ad76, [0, -4, 4], [11, 2, 17]);
  const ankle = boot.finish();
  const name = side > 0 ? 'left' : 'right';
  shoulder.name = name + 'Shoulder';
  elbow.name = name + 'Elbow';
  wrist.name = name + 'Wrist';
  hip.name = name + 'Hip';
  knee.name = name + 'Knee';
  ankle.name = name + 'Ankle';
  return { side, shoulder, elbow, wrist, hip, knee, ankle };
}

function residentLook(id: string): Look {
  const known = looks.get(id);
  if (known) return known;
  const role = id.split(/[-_]/).at(-1);
  if (role === 'shop') {
    const town = id.split('-')[1] ?? '';
    const vendor = merchantCap(town);
    return {
      ...looks.get('npc-aomori-shop')!,
      apple: false,
      style: vendor ? 'cap' : 'kerchief',
      skirt: !vendor,
      beard: vendor,
      hair: elderMerchant(town) ? 0x968695 : 0x452627,
      trim: vendor ? 0x253864 : cream,
      apron: id.includes('yamagata') ? 0xb55261 : 0x315968,
    };
  }
  return (
    looks.get('npc-aomori-' + role) ?? looks.get(id === 'npc_talk_4' ? 'npc-aomori-haru' : 'npc_talk_1')!
  );
}

export function createTownResident(npcId: string) {
  const look = residentLook(npcId);
  const root = new T.Group();
  root.name = npcId;
  // One tile is 100 model units. This keeps feet on the same plane as Haru.
  root.scale.setScalar(look.height / 100);
  const cloth = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.84 });
  const skin = look.beard ? 0xd88d5b : 0xffb887;
  const torso = makeCoat(root, cloth, look, skin);
  torso.name = 'torso';
  const { face, gaze } = makeHead(torso, look, skin);
  const limbs = [-1, 1].map((side) => makeLimbs(root, torso, look, skin, side));
  const shadow = new T.Mesh(
    new T.CircleGeometry(33, 24),
    new T.MeshBasicMaterial({ color: 0x3c1709, transparent: true, opacity: 0.22, depthWrite: false }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 2.5;
  root.add(shadow);

  let lastTime: number | undefined;
  let attention = 0,
    greetingTime = 0;
  const offset = Array.from(npcId).reduce((sum, letter) => sum + letter.charCodeAt(0), 0) * 1.61;
  function animate(
    seconds: number,
    travel: number,
    moving: boolean,
    heading = root.rotation.y,
    reduced = false,
    nearby = false,
  ) {
    const dt = T.MathUtils.clamp(seconds - (lastTime ?? seconds), 0, 0.1);
    if (lastTime === undefined || reduced) root.rotation.y = heading;
    lastTime = seconds;
    const yaw = heading - root.rotation.y;
    const turn = Math.atan2(Math.sin(yaw), Math.cos(yaw));
    root.rotation.y += T.MathUtils.damp(0, turn, 24, dt);
    const t = reduced ? 0 : seconds;
    attention = reduced ? 0 : T.MathUtils.damp(attention, nearby && !moving ? 1 : 0, nearby ? 6 : 12, dt);

    // A patrol tween spans one tile. Plant each sole in world space, using shorter
    // first and last swings to start and finish with both boots together.
    const step = moving && !reduced ? (travel - Math.floor(travel)) * 3 : 0;
    const plant = Math.round(step);
    const swingSide = plant % 2 ? -1 : 1;
    const swing = T.MathUtils.smoothstep(step, Math.max(0, plant - 0.5), Math.min(3, plant + 0.5));
    const reach = 1 / (3 * root.scale.x);
    const fixed = (plant - step) * reach;
    const free = (T.MathUtils.lerp(Math.max(0, plant - 1), Math.min(3, plant + 1), swing) - step) * reach;
    const lift = Math.sin(Math.PI * swing);
    const stride = (swingSide * (free - fixed)) / (2 * reach);
    const passing = swingSide * lift;
    const breath = reduced ? 0 : Math.sin(t * 2.5 + offset);
    const height = 6 + Math.sqrt(52 ** 2 - fixed ** 2);
    greetingTime = attention < 0.01 ? 0 : greetingTime + dt;
    const wave =
      attention *
      (1 - 0.87 * T.MathUtils.smoothstep(greetingTime, 1, 1.8)) *
      (0.82 + 0.18 * Math.sin(t * 6 + offset));
    torso.position.set(-1.4 * passing, height + breath * 0.64, 0);
    torso.rotation.set(0.05 * lift + 0.04 * wave, 0.11 * stride, 0.032 * passing);
    face.rotation.set(-0.16 + 0.02 * breath + 0.055 * wave, 0.18 * turn - 0.08 * stride, -0.02 * passing);
    gaze.scale.y = reduced ? 1 : Math.min(1, 0.06 + Math.abs(((t + offset) % 4.2) - 4) * 13);
    for (const { side, shoulder, elbow, wrist, hip, knee, ankle } of limbs) {
      const signal = side < 0 ? wave : 0;
      shoulder.rotation.set(0.42 * side * stride - 0.52 * signal + 0.03 * breath, 0, side * 0.48 * signal);
      elbow.rotation.x = -0.12 - 0.22 * Math.max(0, -side * stride) - 1.07 * signal;
      wrist.rotation.set(-0.13 * side * stride, 0, side * signal * (0.45 + 0.24 * Math.sin(t * 11)));
      const forward = side === swingSide ? free : fixed;
      const down = height - 6 - (side === swingSide ? 8 * lift : 0);
      const bend = Math.acos(Math.min(1, Math.hypot(forward, down) / 52));
      hip.position.y = height;
      hip.rotation.x = -Math.atan2(forward, down) - bend;
      knee.rotation.x = 2 * bend;
      ankle.rotation.x = -hip.rotation.x - knee.rotation.x;
    }
  }
  return { root, animate };
}
