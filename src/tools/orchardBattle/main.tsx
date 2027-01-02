import { render } from 'preact';
import { useState } from 'preact/hooks';
import type { Command } from '../../core/battle/types';
import { stripRuby } from '../../ui/ruby';
import { STAGE_H, STAGE_W } from '../../ui/overlay';
import { battle, ui } from '../../../content/i18n/ja.json';
import ja from '../../../content/i18n/orchard-battle.json';
import { startOrchard, nextTurn, orchardItems, skills } from './trial';
import { Status } from '../../ui/orchardBattle/Status';
import { Icon, Controls, Quiz, type Challenge, type Menu } from './controls';
import { stage } from '../../rendering/orchardBattle/stage';
import './style.css';

document.documentElement.style.setProperty('--aspect', String(STAGE_W / STAGE_H));
document.querySelector('#nq-orientation-notice p')!.textContent = ui.turnScreen;
const canvas = document.querySelector('canvas')!;
canvas.setAttribute('aria-label', ja.drag);
document.title = stripRuby(ja.title);
const field = stage(canvas, document.querySelector<HTMLElement>('#damage')!);
const endings = { victory: ja.won, defeat: ja.lost, fled: ja.fled, recruited: ja.recruited };
const pause = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms));

function App() {
  const [state, set] = useState(startOrchard);
  const [busy, lock] = useState(false);
  const [menu, open] = useState<Menu>('commands');
  const [challenge, ask] = useState<Challenge>();
  const [caption, say] = useState('');
  if (!field) return <p role="alert">{ja.unavailable}</p>;
  const active = state.ally.monsters[state.ally.activeMonsterIndex]!;
  const over = state.outcome !== 'ongoing';
  const lineup = menu === 'commands' && !over;
  async function play(command: Command) {
    if (busy || over || !field) return;
    ask(undefined);
    open('commands');
    lock(true);
    try {
      const result = nextTurn(state, command);
      let showing = state.ally.activeMonsterIndex;
      const party = state.ally.monsters.map((m) => ({ ...m }));
      const hero = { ...state.ally.hero };
      const enemy = { ...state.enemy };
      let player = state.player;
      const actors = new Map([hero, enemy, ...party].map((actor) => [actor.id, actor]));
      function update() {
        set({
          ...state,
          player,
          enemy: { ...enemy },
          ally: {
            ...state.ally,
            hero: { ...hero },
            monsters: party.map((m) => ({ ...m })),
            activeMonsterIndex: showing,
          },
        });
      }
      for (const event of result.events) {
        if (event.t === 'gaugeCharge' || event.t === 'gaugeUse') {
          player = { ...player, subjectGauges: { ...player.subjectGauges, [event.subject]: event.value } };
          update();
        }
        if (event.t === 'swap') {
          showing = party.findIndex((m) => m.id === event.to);
          say(party[showing]!.name + '！');
          await field.swap(showing, event.auto, update);
        }
        if (event.t === 'itemUsed') {
          const entry = orchardItems(state).find((o) => o.item.id === event.itemId);
          if (entry) say(stripRuby(entry.item.name, 'kana') + ja.used);
          await pause(590);
        }
        if (event.t === 'heal') {
          const target = actors.get(event.targetId)!;
          target.hp += event.amount;
          update();
          say(target.name + '　' + ja.hp + ' +' + event.amount);
          await pause(710);
        }
        if ((event.t === 'fleeAttempt' || event.t === 'recruitAttempt') && !event.success) {
          say(event.t === 'fleeAttempt' ? ja.missed : ja.declined);
          await pause(930);
        }
        if (event.t === 'ko' && event.targetId === party[showing]!.id && !result.state.companion)
          field.hidePartner();
        if (event.t !== 'act') continue;
        const damage = result.events.find((e) => e.t === 'damage' && e.actionId === event.actionId);
        const amount = damage?.t === 'damage' ? damage.amount : 0;
        const targetId = damage?.t === 'damage' ? damage.targetId : event.targetIds[0];
        const skill = skills.get(event.skillId ?? '');
        const actor = actors.get(event.actorId)!;
        const move =
          actor.name +
          ja.go +
          ' ' +
          (skill?.name ?? (event.command === 'defend' ? ja.defend : ja.attack)) +
          '！';
        say(move);
        await field.attack(
          event.side === 'enemy',
          amount,
          skill,
          event.command === 'defend',
          () => {
            const victim = targetId && actors.get(targetId);
            if (victim && damage?.t === 'damage') {
              victim.hp = Math.max(0, victim.hp - amount);
              const line = damage.side === 'enemy' ? battle.damageToEnemy : battle.damageToAlly;
              say(line.replace('{name}', victim.name).replace('{n}', String(amount)));
            } else if (result.events.some((e) => e.t === 'miss' && e.actionId === event.actionId)) {
              say(battle.skillMiss);
            }
            update();
          },
          actor.isHero || targetId === hero.id,
        );
        await pause(740);
      }
      await field.finish(result.state.outcome === 'victory');
      set(result.state);
    } finally {
      lock(false);
      say('');
    }
  }
  return (
    <>
      <div class="topline">
        {state.player.comboCount >= 2 && (
          <span class="combo">
            {state.player.comboCount} {ja.combo}
          </span>
        )}
      </div>
      {!over && <Status actor={state.enemy} side="enemy" />}
      <div class="team">
        <Status actor={state.ally.hero} side="player" />
        {state.companion && <Status actor={active} side="ally" />}
        {lineup && state.companion && (
          <div class="bench" role="group" aria-label={ja.bench}>
            {field.reserves.map((i, slot) => {
              const m = state.ally.monsters[i]!;
              return m.hp > 0 && <Status key={m.id} actor={m} side={slot === 0 ? 'left' : 'right'} />;
            })}
          </div>
        )}
      </div>
      <div class={lineup ? 'dock lineup' : 'dock'}>
        <div class="caption" role="status">
          {state.outcome === 'ongoing' ? caption : endings[state.outcome]}
        </div>
        {over ? (
          <button
            class="retry"
            onClick={() => {
              field.reset();
              set(startOrchard());
            }}
          >
            <Icon kind="swap" />
            {ja.retry}
          </button>
        ) : (
          !challenge && <Controls busy={busy} state={state} menu={menu} open={open} play={play} ask={ask} />
        )}
      </div>
      {challenge && (
        <Quiz challenge={challenge} turn={state.turn} onAnswer={play} cancel={() => ask(undefined)} />
      )}
    </>
  );
}
const hud = document.querySelector('#hud')!;
hud.classList.add('orchard-plates');
render(<App />, hud);
