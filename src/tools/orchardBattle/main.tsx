import { render } from 'preact';
import { useState } from 'preact/hooks';
import type { Combatant } from '../../core/battle/types';
import ja from '../../../content/i18n/orchard-battle.json';
import { startOrchard, nextTurn, orchardMoves, skills } from './trial';
import { stage } from './stage';
import './style.css';

const canvas = document.querySelector('canvas')!;
canvas.setAttribute('aria-label', ja.drag);
document.title = ja.title;
const field = stage(canvas, document.querySelector<HTMLElement>('#damage')!);

const icons = {
  denki: 'M14 1L3 14H11L9 23L21 9H13Z',
  hino: 'M12 1C15 9 22 10 20 17A8.5 8.5 0 0 1 4 17C3 13 5 10 7 8C7 11 8 12 9 12Q8 6 12 1M12 13C12 16 8 17 10 20Q12 23 15 20C17 18 14 15 12 13',
  mori: 'M3 17Q0 3 22 2Q22 23 7 20L17 7L3 21L1 20L13 9Z',
  mizu: 'M12 1Q21 11 20 16A8 8 0 1 1 4 16Q3 11 12 1M7 13Q6 18 11 19L11 17Q8 17 9 13Z',
  swap: 'M2 8H20M15 3L20 8L15 13M22 16H4M9 11L4 16L9 21',
  camera:
    'M3 6.5H7L9 3.5H15L17 6.5H21Q22 6.5 22 8V19Q22 20 21 20H3Q2 20 2 19V8Q2 6.5 3 6.5M16 13A4 4 0 1 1 8 13A4 4 0 1 1 16 13',
  back: 'M20 12H4L11 5M4 12L11 19',
  hit: 'M12 0L15 8L23 5L19 13L24 18L15 17L12 24L9 17L0 19L5 12L0 5L9 8Z',
};
function Icon({ kind }: { kind: string }) {
  const line = ['swap', 'camera', 'back'].includes(kind);
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      fill={line ? 'none' : 'currentColor'}
      stroke={line ? 'currentColor' : 'none'}
      stroke-width="2.25"
      stroke-linecap="round"
      stroke-linejoin="round"
    >
      <path fill-rule="evenodd" d={icons[kind as keyof typeof icons] ?? icons.hit} />
    </svg>
  );
}

function Status({ actor, side }: { actor: Combatant; side: string }) {
  const fraction = actor.hp / actor.stats.hp;
  return (
    <section class={'status ' + side} aria-label={actor.name}>
      <div class={'badge ' + actor.element}>
        <Icon kind={actor.element} />
      </div>
      <div class="stats">
        <div class="row">
          <strong>{actor.name}</strong>
          <span class="level">
            {ja.level}
            {actor.level}
          </span>
        </div>
        <div
          class="bar"
          role="meter"
          aria-label={ja.hp}
          aria-valuemin={0}
          aria-valuemax={actor.stats.hp}
          aria-valuenow={actor.hp}
        >
          <div
            style={{
              width: fraction * 100 + '%',
              backgroundColor: fraction <= 0.22 ? '#ff6852' : fraction < 0.5 ? '#ffca4d' : '#4be5a1',
            }}
          />
        </div>
        <div class="row totals">
          <b>{ja.hp}</b>
          <span>
            {actor.hp} <small>/ {actor.stats.hp}</small>
          </span>
        </div>
      </div>
    </section>
  );
}

function MoveButton({ move, onPlay }: { move: ReturnType<typeof orchardMoves>[number]; onPlay: () => void }) {
  const { skill, mp, limit, multiplier } = move;
  const name = skill?.name ?? ja.attack;
  const points = mp === null ? ja.free : `${ja.mp} ${mp}/${limit}`;
  const match = multiplier > 1 ? 'strong' : multiplier < 1 ? 'weak' : 'normal';
  return (
    <button
      disabled={mp === 0}
      onClick={onPlay}
      aria-label={name}
      aria-description={points + ' ' + ja[match]}
    >
      <span class={'badge ' + (skill?.element ?? '')}>
        <Icon kind={skill?.element ?? 'hit'} />
      </span>
      <span class="move-info">
        <strong>{name}</strong>
        <small>
          <span>{points}</span>
          <span class={match}>{ja[match]}</span>
        </small>
      </span>
    </button>
  );
}

function App() {
  const [state, set] = useState(startOrchard);
  const [busy, lock] = useState(false);
  const [party, show] = useState(false);
  const [caption, say] = useState('');
  const [view, setView] = useState(0);
  if (!field) return <p role="alert">{ja.unavailable}</p>;
  const active = state.ally.monsters[state.ally.activeMonsterIndex]!;
  const over = state.outcome !== 'ongoing' || !state.companion;
  async function play(choice: number | string) {
    if (busy || over) return;
    lock(true);
    show(false);
    try {
      const result = nextTurn(state, choice);
      let showing = state.ally.activeMonsterIndex;
      const party = state.ally.monsters.map((m) => ({ ...m }));
      const enemy = { ...state.enemy };
      function update() {
        set({
          ...state,
          enemy: { ...enemy },
          ally: { ...state.ally, monsters: [...party], activeMonsterIndex: showing },
        });
      }
      for (const event of result.events) {
        if (event.t === 'swap') {
          showing = party.findIndex((m) => m.id === event.to);
          say(party[showing]!.name + '！');
          await field!.swap(showing);
          update();
        }
        if (event.t !== 'act') continue;
        const target = result.events.find((e) => e.t === 'damage' && e.actionId === event.actionId);
        const amount = target?.t === 'damage' ? target.amount : 0;
        const skill = skills.get(event.skillId ?? '');
        const opponent = event.side === 'enemy';
        const who = opponent ? enemy : party[showing]!;
        say(
          who.name +
            ja.go +
            ' ' +
            (skill?.name ?? (event.command === 'defend' ? ja.defend : ja.attack)) +
            '！',
        );
        await field!.attack(opponent, amount, skill, event.command === 'defend', () => {
          const victim = opponent ? party[showing]! : enemy;
          victim.hp = Math.max(0, victim.hp - amount);
          update();
        });
      }
      await field!.finish(result.state.outcome === 'victory');
      set(result.state);
    } finally {
      lock(false);
      say('');
    }
  }
  return (
    <>
      <button
        type="button"
        class={busy ? 'camera busy' : 'camera'}
        disabled={busy}
        aria-label={ja.view}
        title={ja.drag}
        onClick={() => setView(field.camera())}
      >
        <Icon kind="camera" />
        <span>{ja.camera}</span>
        <i>
          {[0, 1, 2].map((j) => (
            <b key={j} class={view === j ? 'on' : ''} />
          ))}
        </i>
      </button>
      {state.outcome === 'ongoing' && <Status actor={state.enemy} side="enemy" />}
      <div class="team">
        <Status actor={active} side="ally" />
        {!busy && !over && (
          <button class="swap" onClick={() => show(!party)} aria-expanded={party}>
            <Icon kind={party ? 'back' : 'swap'} />
            {party ? ja.close : ja.swap}
          </button>
        )}
      </div>
      <div class="caption" role="status">
        {over ? (state.outcome === 'victory' ? ja.won : ja.lost) : caption}
      </div>
      {over ? (
        <div class="actions">
          <button
            class="primary"
            onClick={() => {
              field.reset();
              setView(0);
              set(startOrchard());
            }}
          >
            <Icon kind="swap" />
            {ja.retry}
          </button>
        </div>
      ) : (
        !busy && (
          <div
            class={'actions ' + (party ? 'roster' : 'moves')}
            role="group"
            aria-label={party ? ja.swap : ja.moves}
          >
            {party ? (
              <>
                {state.ally.monsters.map(
                  (m, i) =>
                    i !== state.ally.activeMonsterIndex && (
                      <button key={m.id} disabled={!m.hp} onClick={() => void play(i)}>
                        <span class={'badge ' + m.element}>
                          <Icon kind={m.element} />
                        </span>
                        {m.name}
                        <small>
                          {m.hp}/{m.stats.hp}
                        </small>
                      </button>
                    ),
                )}
              </>
            ) : (
              orchardMoves(state).map((move) => (
                <MoveButton key={move.id} move={move} onPlay={() => void play(move.id)} />
              ))
            )}
          </div>
        )
      )}
    </>
  );
}
render(<App />, document.querySelector('#hud')!);
