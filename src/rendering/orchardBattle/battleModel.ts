import { creatureRig } from './creatureRig';
import { aomoriModel } from './aomoriCast';
import { eastForms, hasEastJapanModel, starters } from './eastRoster';
import { easternLeader } from './eastLeaders';
import { fitBattleModel } from './geometry';
import { regalia } from './bossRegalia';
import { dressBoss } from './dressBoss';
import { highlandModel } from './highlandParts';
import { kagurabi } from './kagurabi';
import { kantoModel } from './kantoParts';
import { northModel } from './northParts';
import { izumiko, kodamaru } from './starters';
import { westJapanModel } from './westJapan';

/** The chooser and the battle always use the same model, including intermediate boss phases. */
export function battleModel(id: string) {
  const mesh = staticBattleModel(id);
  if (mesh) mesh.rig = creatureRig(id, mesh);
  return mesh;
}

export function staticBattleModel(id: string) {
  const look = Object.hasOwn(regalia, id) ? regalia[id] : undefined;
  if (!look) return authoredModel(id);
  const base = authoredModel(id.split('.p')[0]!);
  return base && dressBoss(base, look, id.endsWith('.p1'));
}

function authoredModel(id: string) {
  if (id === starters[0]) return kagurabi();
  if (id === starters[1]) return kodamaru();
  if (id === starters[2]) return izumiko();
  if (!hasEastJapanModel(id) && !eastForms.includes(id)) return aomoriModel(id) ?? westJapanModel(id);
  const mesh = easternLeader(id) ?? northModel(id) ?? kantoModel(id) ?? highlandModel(id);
  return mesh && fitBattleModel(mesh);
}
