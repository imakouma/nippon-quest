import * as T from 'three';
import { ParametricGeometry } from 'three/addons/geometries/ParametricGeometry.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { HeroEquipment } from '../characters';
import { chestgear, sleeveColor } from './chestgear';
import { boots, legwear, weapon } from './limbgear';
import { gearPart } from './gearShape';

const fleece = 0xfff2de;
const linen = 0xd9bea0;
const leather = 0x5e443c;
const gold = 0xe3a34c;
export const hipHeight = 162;
const thighLength = 70;
const ankleHeight = 32;
const shinLength = hipHeight - thighLength - ankleHeight;
const tau = Math.PI * 2;

// Width at the collar and coat hem, limb dimensions and relaxed arm angle.
// The eyes, collar and feet stay anchored independently of the coat length.
const fits = [
  { shoulder: 1, hem: 1, trunk: 1, sleeve: 1, angle: 0.62, legs: 1, stance: 1 },
  { shoulder: 0.78, hem: 0.8, trunk: 1.01, sleeve: 0.76, angle: 0.45, legs: 1.055, stance: 0.8 },
  { shoulder: 0.9, hem: 1.22, trunk: 0.94, sleeve: 0.96, angle: 0.66, legs: 0.95, stance: 1 },
  { shoulder: 0.8, hem: 0.86, trunk: 0.8, sleeve: 0.82, angle: 0.53, legs: 0.8, stance: 0.84 },
] as const;

// Revolve a radius/height profile. The folded edges turn back in toward the body.
function turned(profile: [number, number][], depth = 1) {
  return new T.LatheGeometry(
    profile.map(([r, y]) => new T.Vector2(r, y)),
    24,
  ).scale(1, 1, depth);
}

function openCoat(lining = false) {
  return new ParametricGeometry(
    (u, v, p) => {
      const gap = lining ? 0.54 - 0.19 * v : 0.06 + 0.39 * (1 - v);
      const a = gap + (tau - gap * 2) * u;
      const r = lining ? 92 - 14 * v : 56 + 32 * (1 - v) ** 1.6;
      const depth = lining ? 60 - 7 * v : 42 + 17 * (1 - v);
      const y = lining ? 185 + 37 * v : 207 + 133 * v;
      p.set(Math.sin(a) * r, y - 6 * Math.cos(a) * (1 - v), depth * Math.cos(a));
    },
    44,
    12,
  );
}

function collar() {
  // The collar rises behind the neck, folding down to a V at the clasp.
  return new ParametricGeometry(
    (u, v, p) => {
      const a = u * tau;
      const b = v * tau;
      const fold = Math.max(0, Math.cos(a)) ** 4;
      const thickness = 0.29 + 0.71 * Math.min(1, Math.sin(a / 2) * 3.5);
      const radial = (20 * Math.cos(b) + 7 * Math.sin(b)) * thickness;
      const y = 350 - 25 * fold + (20 * Math.sin(b) - 9 * Math.cos(b)) * thickness;
      p.set((49 + radial) * Math.sin(a), y, (41 + radial + 9 * fold) * Math.cos(a));
    },
    44,
    16,
  );
}

function strap() {
  const path = new T.CatmullRomCurve3(
    [
      [42, 250, 49],
      [20, 276, 49],
      [-5, 316, 47],
      [-27, 342, 29],
      [-33, 342, -22],
      [-28, 319, -40],
      [11, 281, -49],
      [56, 249, -36],
      [74, 249, -7],
      [63, 249, 34],
    ].map(([x, y, z]) => new T.Vector3(x, y, z)),
  );
  return new ParametricGeometry(
    (u, v, p) => {
      const center = path.getPoint(u);
      const tangent = path.getTangent(u);
      const normal = new T.Vector3(center.x * 0.5, 0, center.z).normalize();
      const across = tangent.clone().cross(normal).normalize();
      p.copy(center)
        .addScaledVector(across, 8.3 * Math.cos(v * tau))
        .addScaledVector(normal, 2.8 * Math.sin(v * tau));
    },
    48,
    10,
  );
}

function makeTorso(torso: T.Group, skin: number, jacket: number, id = '') {
  const body = gearPart(true);
  body.add(
    turned(
      [
        [15, 0],
        [15, 42],
        [22, 55],
        [18, 70],
      ],
      0.91,
    ),
    skin,
    [0, 329, 0],
  );
  body.oval(skin, [0, 341, 0], [33, 18, 35]);
  const custom = chestgear(id);
  if (custom) {
    custom.name = id;
    torso.add(custom);
    body.finish(custom);
    return { coat: custom, bag: undefined };
  }
  body.oval(fleece, [0, 331, 28], [22, 13, 20]);
  body.oval(linen, [0, 204, 0], [65, 25, 42]);
  body.add(
    turned(
      [
        [0, 0],
        [62, 0],
        [64, 4],
        [61, 9],
        [59, 21],
        [53, 102],
        [39, 118],
        [0, 121],
      ],
      0.79,
    ),
    fleece,
    [0, 222, 0],
  );
  body.add(openCoat(true), fleece, [0, 0, 0]);
  body.add(openCoat(), jacket, [0, 0, 0]);
  body.add(collar(), fleece, [0, 0, 0]);
  body.add(strap(), leather, [0, 0, 0]);
  body.oval(0x8a5831, [0, 319, 53], [17, 17, 9]);
  body.add(new T.TorusGeometry(16, 4.7, 10, 28), 0x966137, [0, 319, 60]);
  body.add(new T.TorusGeometry(16, 3.4, 10, 28), gold, [0, 320, 63]);
  body.oval(0xffe4b1, [0, 319, 61], [15, 15, 3]);
  body.oval(0x3467a1, [0, 320, 65], [10.7, 10.7, 8.6]);
  body.oval(0xd1efff, [-3.2, 324, 72.4], [2, 2, 1.4]);
  body.oval(0x3c5661, [-62, 241, 39], [14, 3.3, 3], 0.73, -0.46);
  const coat = body.finish(torso, [0, 0, 0]);
  coat.name = 'coat';

  const pouch = gearPart(true);
  pouch.box(0x49352f, [0, -32, 0], [58, 64, 27], 11, 0.08);
  pouch.box(leather, [0, -30, 8], [54, 55, 29], 10, 0.08);
  const flap = new RoundedBoxGeometry(53, 34, 24, 3, 11).scale(1, 1, 0.45);
  pouch.add(flap, 0x755647, [-1, -17, 20], 0.08);
  pouch.oval(0x483029, [0, -30, 26], [7.4, 8.4, 3.8]);
  pouch.oval(gold, [0, -30, 28], [6, 7, 4]);
  const bag = pouch.finish(torso, [47, 264, 54]);
  bag.rotation.y = 0.42;
  return { bag, coat };
}

// Fit the coat and its strap together. Reuse the same buffers when trying on a
// different silhouette, always measuring from the original cut to avoid drift.
function coatFitter(coat: T.Mesh) {
  const position = coat.geometry.getAttribute('position');
  const normal = coat.geometry.getAttribute('normal');
  let original: { position: T.BufferAttribute; normal: T.BufferAttribute } | undefined;
  return (shoulder: number, hem: number) => {
    if (!original && shoulder === 1 && hem === 1) return;
    original ??= { position: position.clone(), normal: normal.clone() };
    const n = new T.Vector3();
    for (let i = 0; i < position.count; i++) {
      const x = original.position.getX(i);
      const t = T.MathUtils.clamp((320 - position.getY(i)) / 128, 0, 1);
      const width = shoulder + (hem - shoulder) * t * t * (3 - 2 * t);
      const slope = ((shoulder - hem) * 6 * t * (1 - t)) / 128;
      position.setX(i, x * width);
      n.fromBufferAttribute(original.normal, i);
      if (width !== 1 || slope !== 0) {
        n.x /= width;
        n.y -= x * slope * n.x;
        n.normalize();
      }
      normal.setXYZ(i, n.x, n.y, n.z);
    }
    position.needsUpdate = normal.needsUpdate = true;
    coat.geometry.boundingBox = coat.geometry.boundingSphere = null;
  };
}

function makeArm(torso: T.Group, side: number, skin: number, jacket: number) {
  const sleeve = gearPart(true);
  sleeve.add(
    turned([
      [0, -85],
      [18, -81],
      [25, -74],
      [21, -3],
      [17, 10],
      [10, 15],
      [0, 17],
    ]),
    jacket,
    [0, 0, 0],
  );
  const shoulder = sleeve.finish(torso, [side * 46, 316, 0]);
  const arm = gearPart(true);
  arm.add(
    turned([
      [0, -119],
      [21, -119],
      [22, -116],
      [25, -74],
      [23, -67],
      [0, -67],
    ]),
    jacket,
    [0, 0, 0],
  );
  arm.add(
    turned([
      [20, -111],
      [28, -111],
      [31, -108],
      [31, -79],
      [29, -76],
      [23, -76],
    ]),
    fleece,
    [0, 0, 0],
  );
  const elbow = arm.finish(shoulder, [0, -72, 0]);
  elbow.geometry.translate(0, 72, 0);
  const hand = gearPart(true);
  hand.oval(skin, [0, -11, 1], [12, 19, 13]);
  for (let i = 0; i < 4; i++) {
    const t = i - 1.5;
    hand.oval(skin, [t * 3.1, -25 + t * t, 4 + t * 5.6], [4.3, 12 - t * t, 4.4], t * 0.1);
  }
  hand.oval(skin, [-side * 10, -16, 9], [6, 12, 6], -side * 0.24);
  const wrist = hand.finish(elbow, [0, -44, 0]);
  return { shoulder, elbow, wrist };
}

function bootCuff() {
  const cuff = turned([
    [24, 62],
    [30, 60],
    [33, 62],
    [34, 67],
    [32, 80],
    [34, 91],
    [33, 95],
    [30, 97],
    [23, 96],
    [21, 89],
    [22, 71],
    [0, 70],
  ]);
  // Two rounded folds meet in a notch over the instep.
  const pos = cuff.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    if (pos.getZ(i) < 12) continue;
    const fold = Math.max(0, 1 - Math.abs(pos.getX(i)) / 16) ** 2;
    pos.setY(i, pos.getY(i) + fold * (90 - pos.getY(i)) * 0.42);
    pos.setZ(i, pos.getZ(i) - fold * 3.5);
  }
  cuff.computeVertexNormals();
  return cuff;
}

function makeLeg(root: T.Group, side: number, skin: number, { legs, feet }: HeroEquipment) {
  const leg = gearPart(true);
  leg.oval(skin, [side * 8, -66, 0], [18, 22, 18], side * 0.096);
  const pants = legs && legwear(legs, side);
  if (!pants) {
    leg.add(
      turned(
        [
          [0, -56],
          [32, -56],
          [32, -7],
          [28, 13],
          [0, 15],
        ],
        1.2,
      ),
      linen,
      [0, 0, 0],
      side * 0.09,
    );
    leg.add(
      turned(
        [
          [28, -11],
          [34, -11],
          [36, -9],
          [36, 7],
          [33, 10],
          [28, 10],
        ],
        1.16,
      ),
      0xe6cbae,
      [side * 4, -49, 0],
      side * 0.09,
    );
  }
  const hip = leg.finish(root, [side * 33, hipHeight, 0]);
  if (pants) {
    pants.name = legs!;
    hip.add(pants);
  }
  hip.rotation.order = 'YXZ';
  hip.rotation.y = side * 0.12;
  const shin = gearPart(true);
  const x = side * 11;
  shin.oval(skin, [side * 8, -83, 0], [17, 21, 17]);
  const pair = feet && boots(feet, side);
  if (!pair) {
    shin.add(
      turned(
        [
          [0, 19],
          [22, 19],
          [27, 25],
          [28, 32],
          [27, 49],
          [25, 64],
          [0, 64],
        ],
        1.11,
      ),
      leather,
      [x, -hipHeight, -2],
    );
    shin.add(bootCuff(), 0x654b44, [x, -hipHeight - 16, 0]);
  }
  const knee = shin.finish(hip, [0, -thighLength, 0]);
  knee.geometry.translate(0, thighLength, 0);

  if (pair) {
    pair.shin.name = pair.shoe.name = feet!;
    const ankle = new T.Group();
    ankle.position.y = -shinLength;
    ankle.add(pair.shoe);
    knee.add(pair.shin, ankle);
    return { hip, knee, ankle };
  }
  const boot = gearPart(true);
  boot.add(
    turned(
      [
        [0, 0],
        [27, 0],
        [30, 2],
        [30, 10],
        [29, 13],
        [0, 13],
      ],
      1.7,
    ),
    0xf6debc,
    [x, -ankleHeight, 19],
  );
  boot.add(
    turned(
      [
        [0, 10],
        [30, 10],
        [30, 22],
        [27, 32],
        [20, 43],
        [0, 47],
      ],
      1.49,
    ),
    leather,
    [x, -ankleHeight, 13],
  );
  boot.add(new T.SphereGeometry(1, 20, 10, 0, tau, 0, Math.PI / 2).scale(27, 24, 26), 0xffedcf, [
    x,
    10 - ankleHeight,
    44,
  ]);
  const ankle = boot.finish(knee, [0, -shinLength, 0]);
  return { hip, knee, ankle };
}

function poseLeg(
  leg: ReturnType<typeof makeLeg>,
  height: number,
  stride: number,
  passing: number,
  weight: number,
) {
  const lift = Math.max(0, passing) ** 2;
  const toeDown = 0.43 * Math.max(0, -stride) ** 3 - 0.26 * Math.max(0, stride) ** 3;
  const pitch = weight * (toeDown + lift * (0.25 - 0.33 * stride));
  // Near mid-stance the foot travels backwards at one tile per half-cycle.
  const forward = weight * ((73 + 14 * passing ** 2) * stride - 7 * stride ** 2 - 9 * lift);
  placeBoot(leg, height, forward, pitch, 20 * lift * weight);
}

// Shared by field and battle. Solve the two leg segments for the sole, with the knee facing forward.
export function placeBoot(
  { hip, knee, ankle }: { hip: T.Object3D; knee: T.Object3D; ankle: T.Object3D },
  height: number,
  forward: number,
  pitch: number,
  lift: number,
) {
  const sin = Math.sin(pitch);
  const cos = Math.cos(pitch);
  // The two bottom rings of the rounded sole roll from heel to toe.
  const sole =
    19 * sin +
    Math.max(
      ankleHeight * cos + 27 * 1.7 * Math.abs(sin),
      (ankleHeight - 2) * cos + 30 * 1.7 * Math.abs(sin),
    );
  const down = height - sole - lift;
  const cosine =
    (forward ** 2 + down ** 2 - thighLength ** 2 - shinLength ** 2) / (2 * thighLength * shinLength);
  const bend = Math.acos(T.MathUtils.clamp(cosine, -1, 1));
  hip.position.y = height;
  hip.rotation.x =
    -Math.atan2(forward, down) -
    Math.atan2(shinLength * Math.sin(bend), thighLength + shinLength * Math.cos(bend));
  knee.rotation.x = bend;
  ankle.rotation.x = pitch - hip.rotation.x - bend;
}

export function createOutfit(
  root: T.Group,
  skinColor: T.ColorRepresentation = 0xffbc8d,
  clothColor: T.ColorRepresentation = 0x456877,
  equipment: HeroEquipment = {},
) {
  const skin = new T.Color(skinColor).getHex();
  const jacket = sleeveColor(equipment.chest ?? '') ?? new T.Color(clothColor).getHex();
  const waist = new T.Group();
  const torso = new T.Group();
  torso.position.y = -206;
  root.add(waist);
  waist.add(torso);
  const { bag, coat } = makeTorso(torso, skin, jacket, equipment.chest);
  const fitCoat = coatFitter(coat);
  const legs = new T.Group();
  root.add(legs);
  const limbs = [-1, 1].map((side) => {
    const arm = makeArm(torso, side, skin, jacket);
    const leg = makeLeg(legs, side, skin, equipment);
    if (side < 0 && equipment.weapon) {
      const held = weapon(equipment.weapon);
      if (held) {
        held.name = equipment.weapon;
        arm.wrist.add(held);
      }
    }
    const name = side > 0 ? 'left' : 'right';
    arm.elbow.name = name + 'Elbow';
    arm.wrist.name = name + 'Wrist';
    leg.knee.name = name + 'Knee';
    leg.ankle.name = name + 'Ankle';
    return { side, arm, leg };
  });
  let fit: (typeof fits)[number] = fits[0];
  function setBodyType(type: number) {
    fit = fits[type] ?? fits[0];
    const { shoulder, hem, trunk, sleeve, angle, stance } = fit;
    fitCoat(shoulder, hem);
    const depth = (1 + hem) / 2;
    coat.scale.set(1, trunk, depth);
    coat.position.y = 206 * (1 - trunk);
    bag?.position.set((47 * (shoulder + hem)) / 2, 206 + 58 * trunk, 54 * depth);
    bag?.scale.set(sleeve, trunk, depth);
    for (const { side, arm } of limbs) {
      arm.shoulder.position.set(side * 46 * shoulder, 206 + 110 * trunk, 0);
      arm.shoulder.scale.set(sleeve, trunk, sleeve);
      arm.shoulder.rotation.z = side * angle;
    }
    // The solver works in rig coordinates, so the contact plane remains y=0.
    legs.scale.set(stance, fit.legs, 1);
    waist.position.y = hipHeight * fit.legs;
    return 144 * (trunk - 1);
  }
  function animate(phase: number, weight: number, breath: number, turn: number) {
    const stride = Math.sin(phase);
    const passing = Math.cos(phase);
    const height = hipHeight - weight * (3 + 14 * stride ** 2);
    waist.position.set(-4 * passing * weight, height * fit.legs + 2 * breath, 0);
    waist.rotation.set(0.067 * weight, 0.095 * stride * weight, 0.03 * passing * weight - 0.31 * turn);
    if (bag) bag.rotation.x = (0.105 * stride - 0.055 * passing) * weight;
    for (const { side, arm, leg } of limbs) {
      const swing = side * stride;
      arm.shoulder.rotation.x = -0.035 + weight * (0.13 + 0.43 * swing);
      arm.shoulder.rotation.z = side * fit.angle + 0.14 * turn;
      arm.elbow.rotation.x = -weight * (0.39 - 0.19 * swing + 0.05 * side * passing);
      // The hand trails the forearm, with a shorter arc for a loaded grip.
      arm.wrist.rotation.x = (side < 0 && equipment.weapon ? 0.09 : 0.16) * side * passing * weight;
      poseLeg(leg, height, swing, side * passing, weight);
    }
  }
  return {
    torso,
    coat,
    joints: { waist, limbs },
    animate,
    setBodyType,
    get hipOffset() {
      return hipHeight * (fit.legs - 1);
    },
  };
}
