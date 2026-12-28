import * as T from 'three';
import { dungeonPlan, type DungeonPlan } from './plan';
import type { DungeonId } from '../../../src/shared/walkDungeons';
import { buildHalls } from './halls';
import { buildCavern } from './cavern';
import { buildLimestone } from './limestone';
import { buildQuarry } from './quarry';
import { buildForest } from './forest';
import { buildGorge } from './gorge';
import { lavaWalls } from './basalt';
import { craterFloor } from './floor';
import { shrine, exitSteps } from './shrine';
import { volcanicAir } from './mist';
import { makeGuardian, makeTreasure } from './treasure';

function volcano(scene: T.Scene, plan: DungeonPlan) {
  const rock = lavaWalls(plan);
  const floor = craterFloor(plan);
  scene.add(floor, rock.walls, rock.cracks);
  const altar = shrine(scene, plan);
  const air = volcanicAir(scene, plan, rock.vents, altar, rock.seamLights);
  return {
    floor: floor.material,
    stone: rock.paint,
    animate(t: number, angle: number) {
      rock.glow.color.setScalar(0.93 + 0.07 * Math.cos(t * 2.7));
      altar.animate(t);
      air(t, angle);
    },
  };
}

// Pair each map with its surface and daylight so new regions cannot silently fall back to a generic cave.
const landscapes = {
  hokkaido: [volcano, false],
  aomori: [volcano, false],
  iwate: [buildHalls, false],
  miyagi: [buildCavern, true],
  akita: [buildCavern, true],
  yamagata: [buildCavern, true],
  fukushima: [buildHalls, false],
  ibaraki: [buildGorge, true],
  tochigi: [buildQuarry, true],
  gunma: [buildLimestone, false],
  saitama: [buildLimestone, true],
  chiba: [buildQuarry, false],
  tokyo: [buildLimestone, true],
  kanagawa: [volcano, false],
  niigata: [buildGorge, true],
  toyama: [buildGorge, true],
  ishikawa: [buildQuarry, false],
  fukui: [buildCavern, true],
  yamanashi: [buildCavern, true],
  nagano: [buildGorge, true],
  gifu: [buildLimestone, false],
  shizuoka: [buildCavern, true],
  aichi: [buildHalls, false],
  mie: [buildGorge, false],
  shiga: [buildLimestone, true],
  kyoto: [buildForest, true],
  osaka: [buildGorge, false],
  hyogo: [buildQuarry, true],
  nara: [buildLimestone, false],
  wakayama: [buildGorge, true],
  tottori: [buildCavern, true],
  shimane: [buildQuarry, true],
  okayama: [buildLimestone, true],
  hiroshima: [buildGorge, false],
  yamaguchi: [buildLimestone, false],
  tokushima: [buildGorge, true],
  kagawa: [buildForest, false],
  ehime: [buildQuarry, false],
  kochi: [buildLimestone, false],
  fukuoka: [buildLimestone, true],
  saga: [buildCavern, true],
  nagasaki: [volcano, false],
  kumamoto: [volcano, false],
  oita: [buildCavern, true],
  miyazaki: [buildGorge, true],
  kagoshima: [volcano, false],
  okinawa: [buildLimestone, true],
} satisfies Record<DungeonId, [typeof volcano, boolean]>;

export function buildDungeon(scene: T.Scene, refreshShadows: () => void, id: DungeonId) {
  const plan = dungeonPlan(id);
  const [build, cool] = landscapes[id];
  const terrain = build(scene, plan);
  exitSteps(scene, plan);
  const guardian = makeGuardian();
  guardian.position.set(plan.boss.x, 0, plan.boss.z);
  const seal = guardian.getObjectByName('seal')!;
  seal.scale.setScalar(0.63);
  guardian.visible = false;
  scene.add(guardian);
  const chests = plan.chests.map(({ x, z, id }) => {
    const chest = makeTreasure();
    chest.root.name = id;
    chest.root.position.set(x, 0, z);
    scene.add(chest.root);
    return { ...chest, x, z, opened: false };
  });
  const lamp = new T.PointLight(0xffbd70, 5, 6.8, 1.6);
  scene.add(lamp);
  return {
    floor: terrain.floor,
    stone: terrain.stone,
    cool,
    setChest(x: number, z: number, opened: boolean) {
      const chest = chests.find((c) => c.x === Math.round(x) && c.z === Math.round(z));
      if (!chest || chest.opened === opened) return;
      chest.opened = opened;
      chest.setOpen(opened);
      refreshShadows();
    },
    setBoss(visible: boolean) {
      guardian.visible = visible;
    },
    // Follow the sight line, not Haru's facing. A chest directly behind his head needs a steeper view.
    chestOverlap(x: number, z: number, angle: number) {
      const targetX = x - Math.sin(angle),
        targetZ = z - Math.cos(angle);
      let nearest = 2;
      for (const c of chests) nearest = Math.min(nearest, Math.hypot(c.x - targetX, c.z - targetZ));
      return 1 - T.MathUtils.smoothstep(nearest, 0, 1.32);
    },
    animate(t: number, angle: number, x: number, z: number) {
      guardian.rotation.y = angle;
      seal.position.y = 0.44 + 0.033 * Math.sin(t * 2.5);
      lamp.position.set(x + Math.sin(angle) * 0.6, 2.43, z + Math.cos(angle) * 0.6);
      terrain.animate(t, angle);
    },
  };
}
