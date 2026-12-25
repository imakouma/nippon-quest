import { useState } from 'preact/hooks';
import settings from '../../content/balance/settings.json';
import xp from '../../content/balance/xp.json';
import { hero as name } from '../../content/i18n/orchard-battle.json';
import skillData from '../../content/skills.json';
import { skillMpLimit } from '../../src/core/battle/skillMp';
import { skillSchema } from '../../src/core/content/schemas';
import {
  availableLoadoutSkills,
  defaultSkillLoadout,
  setLoadoutSkill,
} from '../../src/core/progression/heroSkillLoadout';
import { createNewGame } from '../../src/core/state/newGame';
import { heroLook, walkFrame, walkFrames } from '../../src/rendering/characters';
import { toCanvas } from '../../src/rendering/grid';
import type { MenuPartyMember } from '../../src/shared/menuModel';
import { BagOverlay } from '../../src/ui/field/BagOverlay';
import { bagCells } from '../../src/ui/field/bagLayout';
import { HeroSkillScreen } from '../../src/ui/field/HeroSkillScreen';
import { t } from '../../src/ui/i18n';

export const trialGame = createNewGame({
  name,
  grade: 1,
  appearance: { hair: 1, hairStyle: 1, skin: 1, cloth: 5 },
});
const { player } = trialGame;
const look = heroLook(player.appearance);
const art = toCanvas(walkFrames(look, true)[walkFrame('down', 1)]!).toDataURL();
export const party: MenuPartyMember[] = [
  { id: 'hero', name, art, hp: player.hp, maxHp: player.baseStats.hp },
];

const bySubject = import.meta.glob<{ id: string }[]>('../../content/*-skills.json', {
  eager: true,
  import: 'default',
});
const bursts = settings.subjectGauge.uniqueSkills;
const initial = new Set([...player.skills, ...Object.values(bursts)]);
const skills = new Map(
  [...skillData, ...Object.values(bySubject).flat()]
    .filter((skill) => initial.has(skill.id))
    .map((skill) => [skill.id, skillSchema.parse(skill)]),
);
const available = availableLoadoutSkills(player.skills, [], skills, bursts);
const skillMp = Object.fromEntries(
  available.map((id) => [id, { current: skillMpLimit(id), max: skillMpLimit(id) }]),
);
// Keep edits across menu visits, without opening a save slot.
let loadout = defaultSkillLoadout(player.skills, skills, bursts);

export function TrialSkills({ onClose }: { onClose: () => void }) {
  return (
    <HeroSkillScreen
      initial={loadout}
      skills={available.map((id) => skills.get(id)!)}
      skillMp={skillMp}
      onChange={(category, index, id) => {
        const next = setLoadoutSkill(loadout, category, index, id, skills, available);
        if (next) loadout = next;
        return next;
      }}
      onClose={onClose}
    />
  );
}

export function TrialBag({ onClose }: { onClose: () => void }) {
  const [message, setMessage] = useState<string | null>(null);
  // A fresh formation has only the fixed hero. No reserves or items can be modified yet.
  const blocked = () => setMessage(t('field.bagPlaceBlocked'));
  return (
    <BagOverlay
      hero={{
        key: 'hero',
        kind: 'hero',
        name,
        art,
        icon: art,
        cost: 0,
        level: player.level,
        hp: player.hp,
        stats: player.baseStats,
        experience: { current: 0, total: xp.hero[1]!, capped: false },
        inBag: true,
      }}
      inBag={[]}
      outside={[]}
      cells={bagCells([{ key: 'hero', x: 1, y: 1, w: 1, h: 1 }], 3, 3)}
      cols={3}
      rows={3}
      used={1}
      capacity={9}
      over={false}
      nextLevel={null}
      message={message}
      onToggle={blocked}
      onUse={blocked}
      onLeader={blocked}
      onEvolve={blocked}
      onGrow={blocked}
      onMove={blocked}
      onRosterRemove={blocked}
      onClose={onClose}
    />
  );
}
