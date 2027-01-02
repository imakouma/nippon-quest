import type { Strike } from '../../rendering/orchardBattle/battleBlocking';
import { playSfx } from '../../ui/sfx';
import type { HeroAppearance, HeroBattlePose } from '../../rendering/characters';
import { render } from 'preact';
import { isMusubiDama } from '../../shared/musubiDama';
import type { BattleEvent, BattleState } from '../../core/battle/types';
import type { ContentIndex } from '../../core/content/loader';
import type { BackdropKind } from '../../rendering/battle/pixelArt';
import { stage } from '../../rendering/orchardBattle/stage';
import type { HudStore } from '../../ui/battle/store';
import { Status } from '../../ui/orchardBattle/Status';
import ja from '../../../content/i18n/orchard-battle.json';
import './orchardField.css';

export function mountField(
  root: HTMLElement,
  hud: HudStore,
  state: () => BattleState,
  content: ContentIndex,
  kind: BackdropKind,
  lost: () => void,
  appearance: HeroAppearance,
  heroPose?: () => HeroBattlePose,
) {
  const { enemy, ally } = state();
  const layer = document.createElement('div');
  layer.className = 'nq-orchard-field';
  layer.dataset.ground = kind;
  layer.dataset.enemy = enemy.refId;
  layer.dataset.party = ally.monsters.map((m) => m.refId).join(' ');
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-label', ja.drag);
  const plates = document.createElement('div');
  plates.className = 'orchard-plates';
  layer.append(canvas, plates);
  // The battle HUD owns damage popups and health changes. Here only the movement is animated.
  const field = stage(canvas, undefined, {
    hud: plates,
    intro: hud.get().intro,
    slash: () => playSfx('slash'),
    appearance,
    heroPose,
    kind,
    enemy: enemy.refId,
    party: ally.monsters.map((m) => m.refId),
    active: ally.activeMonsterIndex,
    fainted: ally.monsters.flatMap((m, i) => (m.hp <= 0 ? [i] : [])),
  });
  if (!field) return;
  function showPhase(index: number) {
    if (index >= 0) field?.phase(enemy.refId + '.p' + index);
  }
  showPhase(enemy.phaseIndex);
  // The engine has already resolved the turn. Keep the HP shown by playback when a partner goes to the bench.
  const party = ally.monsters.map(({ id, name, level, element, hp, stats }) => ({
    id,
    name,
    level,
    element,
    hp,
    maxHp: stats.hp,
  }));
  let joined = false;
  let fleeing = false;
  const draw = () => {
    const { enemy, allies, menu, result, question, intro } = hud.get();
    const [player, hudPartner] = allies;
    if (hudPartner) {
      const member = party.find((m) => m.id === hudPartner.id);
      if (member) member.hp = hudPartner.hp;
    }
    const lead = party[field.activeIndex];
    const lineup = !intro && (menu === 'commands' || menu === 'none');
    render(
      !result && !question ? (
        <>
          {!joined && enemy && enemy.hp > 0 && <Status actor={enemy} side="enemy" />}
          {!intro && !fleeing && player && <Status actor={player} side="player" />}
          {!intro && !fleeing && lead && lead.hp > 0 && <Status actor={lead} side="ally" />}
          {lineup && !fleeing && (
            <div class="bench" role="group" aria-label={ja.bench}>
              {field.reserves.map((i, j) => {
                const m = party[i];
                return m && m.hp > 0 && <Status key={m.id} actor={m} side={j === 0 ? 'left' : 'right'} />;
              })}
            </div>
          )}
        </>
      ) : null,
      plates,
    );
  };
  root.prepend(layer);
  root.classList.add('nq-orchard');
  canvas.addEventListener('webglcontextlost', lost);
  const unsubscribe = hud.subscribe(draw);
  draw();
  return {
    dispose() {
      unsubscribe();
      canvas.removeEventListener('webglcontextlost', lost);
      field.dispose();
      render(null, plates);
      layer.remove();
      root.classList.remove('nq-orchard');
    },
    levelUp(uid?: string) {
      if (!uid) field.level('hero');
      else {
        const slot = party.findIndex((member) => member.id === uid);
        if (slot >= 0) field.level(slot);
      }
    },
    enter: field.enter,
    step: field.step,
    victory: field.victory,
    setGuard(id?: string) {
      field?.setGuard(id);
      if (id) layer.dataset.guard = id;
      else delete layer.dataset.guard;
    },
    anchor(id: string) {
      const slot = id === enemy.id ? 'enemy' : id === ally.hero.id ? 'player' : 'ally';
      const point = field.anchor(slot);
      return point && { x: point.x, y: Math.max(72, point.y - 64) };
    },
    async play(e: BattleEvent, strike?: Strike) {
      if (e.t === 'bossTargetWarning') return field.cue({ kind: 'aim' });
      if (
        e.t === 'act' ||
        e.t === 'swap' ||
        e.t === 'fleeAttempt' ||
        e.t === 'itemUsed' ||
        e.t === 'recruitGift'
      )
        field.clearWarning();
      if (e.t === 'recruitGift') return field.cue({ kind: 'gift', id: e.itemId });
      if (e.t === 'itemUsed' && e.side !== 'enemy') {
        const use = content.items.get(e.itemId)?.use;
        if (use?.mp && !use.heal) {
          const target = e.targetId === ally.hero.id ? 'player' : party.findIndex((m) => m.id === e.targetId);
          if (target !== -1) return field.cue({ kind: 'drink', id: e.itemId, target });
        }
      }
      if (e.t === 'fleeAttempt' && e.success) {
        fleeing = true;
        draw();
        return field.escape();
      }
      if (e.t === 'itemUsed' && e.side === 'enemy' && isMusubiDama(e.itemId)) {
        return field.cue({ kind: 'throw', id: e.itemId });
      }
      if (e.t === 'recruitAttempt') {
        return field.cue({
          kind: 'resolve',
          success: e.success,
          shakes: 'shakes' in e ? (e.shakes ?? 0) : 0,
        });
      }
      if (e.t === 'recruited') {
        joined = true;
        draw();
        return field.cue({ kind: 'join' });
      }
      if (e.t === 'heal' || e.t === 'buff') {
        const target =
          e.side === 'enemy'
            ? 'enemy'
            : e.targetId === ally.hero.id
              ? 'player'
              : party.findIndex((member) => member.id === e.targetId);
        const kind =
          e.t === 'heal' ? 'heal' : e.mult < 1 ? 'weaken' : e.stat === 'atk' ? 'attackUp' : 'guardUp';
        return field.cue({ kind, target });
      }
      if (e.t === 'status' || e.t === 'skipTurn') return field.cue({ kind: 'stop', target: 'enemy' });
      if (e.t === 'weaknessRevealed') return field.cue({ kind: 'scan', target: 'enemy' });
      if (e.t === 'act') {
        if (e.command === 'scan') return field.cue({ kind: 'scan', target: 'enemy' });
        const skill = e.skillId ? content.skills.get(e.skillId) : undefined;
        const hero = e.side === 'enemy' ? e.targetIds.includes(ally.hero.id) : e.actorId === ally.hero.id;
        const hit = state().log.find((item) => item.t === 'damage' && item.actionId === e.actionId);
        await field.attack(
          e.side === 'enemy',
          hit?.t === 'damage' ? hit.amount : 0,
          skill,
          e.command === 'defend',
          undefined,
          hero,
          state().log.some((item) => item.t === 'miss' && item.actionId === e.actionId),
          strike,
        );
      }
      if (e.t === 'swap') {
        const next = party.findIndex((m) => m.id === e.to);
        await field.swap(next, e.auto, () => {
          party[next]!.hp = e.toHp;
          draw();
        });
      }
      if (e.t === 'bossPhase') return field.cue({ kind: 'phase', change: () => showPhase(e.phaseIndex) });
      if (e.t === 'ko') {
        if (e.side === 'enemy') await field.finish(true);
        else if (e.targetId === ally.hero.id) field.fall('hero');
        else {
          const slot = party.findIndex((member) => member.id === e.targetId);
          if (slot >= 0) field.fall(slot);
          if (!state().companion) await field.retire();
        }
      }
    },
  };
}
