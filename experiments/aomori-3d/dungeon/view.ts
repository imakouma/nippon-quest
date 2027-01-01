import * as T from 'three';
import { dungeonPlan, type DungeonPlan } from './plan';
import type { DungeonId } from '../../../src/shared/walkDungeons';
import { buildHalls } from './halls';
import { buildCavern } from './cavern';
import { buildLimestone } from './limestone';
import { buildQuarry } from './quarry';
import { buildForest } from './forest';
import { buildGorge } from './gorge';
import { lavaWalls, volcanicPalette } from './basalt';
import { cavernStyle } from './cavernStyle';
import { limestoneStyle } from './limestoneStyle';
import { quarryStyle } from './quarryStyle';
import { gorgeStyle } from './gorgeStyle';
import { passageEdges } from './passageEdges';
import { craterFloor } from './floor';
import { shrine, exitSteps } from './shrine';
import { volcanicAir } from './mist';
import { makeGuardian, mountChests } from './treasure';

function volcano(scene: T.Scene, plan: DungeonPlan) {
  const rock = lavaWalls(plan);
  const floor = craterFloor(plan);
  scene.add(floor, rock.walls, rock.cracks);
  const altar = shrine(scene, plan);
  const air = volcanicAir(scene, plan, rock.vents, altar, rock.seamLights);
  return {
    floor: floor.material,
    stone: rock.paint,
    animate(t: number, _angle: number) {
      rock.glow.color.setScalar(0.93 + 0.07 * Math.cos(t * 2.7));
      altar.animate(t);
      air(t);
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

// Draw the sill and scree in the local material, including the secret room variants.
function edgeDetail(build: typeof volcano, plan: DungeonPlan) {
  const { id } = plan;
  if (build === buildHalls) return passageEdges(plan, [0x635152, 0x967459], 'hall');
  if (build === buildForest) return passageEdges(plan, [0x668356, 0x536c4e, 0x818e65], 'grove');
  if (build === buildLimestone) return passageEdges(plan, limestoneStyle(id).tints, 'rock');
  if (build === buildGorge) return passageEdges(plan, gorgeStyle(id).bank, 'rock');
  if (build === buildQuarry) return passageEdges(plan, quarryStyle(id).tones, 'rock');
  if (build === buildCavern) return passageEdges(plan, cavernStyle(id).cliffs, 'rock');
  return passageEdges(plan, volcanicPalette(id).colors, 'rock');
}

export function* prepareDungeon(scene: T.Scene, refreshShadows: () => void, id: DungeonId, secret = false) {
  const plan = dungeonPlan(id, secret);
  const sea = secret && plan.background.includes(251);
  const [build, cool] = secret ? ([sea ? buildCavern : buildHalls, sea] as const) : landscapes[id];
  const terrain = build(scene, plan);
  yield;
  scene.add(edgeDetail(build, plan));
  yield;
  exitSteps(scene, plan);
  let guardian: ReturnType<typeof makeGuardian> | undefined;
  let seal: T.Object3D | undefined;
  const lamp = new T.PointLight(0xffbd70, 5, 6.8, 1.6);
  scene.add(lamp);
  return {
    floor: terrain.floor,
    stone: terrain.stone,
    cool,
    ...mountChests(scene, plan.chests, refreshShadows),
    setBoss(visible: boolean) {
      if (!guardian) {
        if (!visible) return;
        guardian = makeGuardian();
        guardian.position.set(plan.boss.x, 0, plan.boss.z);
        seal = guardian.getObjectByName('seal')!;
        seal.scale.setScalar(0.63);
        scene.add(guardian);
      } else if (guardian.visible === visible) return;
      guardian.visible = visible;
      refreshShadows();
    },
    animate(t: number, angle: number, x: number, z: number) {
      if (guardian?.visible && seal) {
        guardian.rotation.y = angle;
        seal.position.y = 0.44 + 0.033 * Math.sin(t * 2.5);
      }
      lamp.position.set(x + Math.sin(angle) * 0.6, 2.43, z + Math.cos(angle) * 0.6);
      terrain.animate(t, angle);
    },
  };
}
