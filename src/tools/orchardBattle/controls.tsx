import { useState } from 'preact/hooks';
import type { ActionResult, BattleState, Combatant, Command } from '../../core/battle/types';
import type { Subject } from '../../core/content/schemas';
import { stripRuby } from '../../ui/ruby';
import { cmd, subjects } from '../../../content/i18n/ja.json';
import ja from '../../../content/i18n/orchard-battle.json';
import { orchardMoves, orchardCommands, orchardCharges, orchardItems } from './trial';
import { orchardQuestion } from './questions';
import kagurabi from '../../../assets/sprites/monsters/iwate-kagurabi.webp?inline';
import kodamaru from '../../../assets/sprites/monsters/iwate-kodamaru.webp?inline';
import izumiko from '../../../assets/sprites/monsters/iwate-izumiko.webp?inline';

const portraits: Record<string, string> = {
  'iwate-kagurabi': kagurabi,
  'iwate-kodamaru': kodamaru,
  'iwate-izumiko': izumiko,
};

const icons = {
  hero: 'M12 3a5 5 0 1 1 0 10a5 5 0 1 1 0-10M3 22a9 8 0 0 1 18 0Z',
  item: 'M3 10Q3 7 6 7H18Q21 7 21 10V19Q21 21 19 21H5Q3 21 3 19ZM8 7V5Q8 3 10 3H14Q16 3 16 5V7M3 12Q12 16 21 12M12 13V16',
  flee: 'M11 3H5Q3 3 3 5V19Q3 21 5 21H11M10 12H22M17 7L22 12L17 17',
  recruit: 'M12 21C9 18 1 13 1 7C1 1 9 0 12 6C15 0 23 1 23 7C23 13 15 18 12 21Z',
  skill: 'M13 1L3 13H10L8 23L21 9H14L17 1Z',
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
export function Icon({ kind }: { kind: string }) {
  const line = ['swap', 'camera', 'back', 'item', 'flee'].includes(kind);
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

function Health({ actor }: { actor: Combatant }) {
  const fraction = actor.hp / actor.stats.hp;
  return (
    <div
      class="bar"
      role="meter"
      aria-label={actor.name + ' ' + ja.hp}
      aria-valuemin={0}
      aria-valuemax={actor.stats.hp}
      aria-valuenow={actor.hp}
    >
      <div
        style={{
          width: fraction * 100 + '%',
          backgroundColor: fraction <= 0.2 ? '#ff6852' : fraction <= 0.5 ? '#ffca4d' : '#4be5a1',
        }}
      />
      <span>
        {actor.hp} / {actor.stats.hp}
      </span>
    </div>
  );
}

export function Status({ actor, side }: { actor: Combatant; side: string }) {
  const portrait = portraits[actor.refId];
  const icon = actor.isHero ? 'hero' : actor.element;
  return (
    <section class={'status ' + side} aria-label={actor.name}>
      {portrait ? (
        <img class="portrait" alt="" src={portrait} />
      ) : (
        <div class={'badge ' + icon}>
          <Icon kind={icon} />
        </div>
      )}
      <div class="stats">
        <div class="row">
          <strong>{actor.name}</strong>
          {side === 'ally' && <small class="lead">{ja.lead}</small>}
          <span class="level">
            {ja.level}
            {actor.level}
          </span>
        </div>
        <Health actor={actor} />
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

export type Menu = 'commands' | 'skill' | 'item' | 'swap' | 'charge';
export interface Challenge {
  subject: Subject;
  name: string;
  resolve: (result: ActionResult) => Command;
}

export function Quiz({
  challenge,
  turn,
  onAnswer,
  cancel,
}: {
  challenge: Challenge;
  turn: number;
  onAnswer: (choice: Command) => void;
  cancel: () => void;
}) {
  const [start] = useState(() => performance.now());
  const [picked, select] = useState<number>();
  const q = orchardQuestion(challenge.subject, turn);
  function answer(index: number) {
    if (picked !== undefined) return;
    select(index);
    const result = {
      score: index === q.correctIndex ? 1 : 0,
      timeMs: Math.round(performance.now() - start),
      attempts: 1,
    };
    window.setTimeout(() => onAnswer(challenge.resolve(result)), result.score ? 690 : 1450);
  }
  return (
    <div class="quiz">
      <section aria-label={challenge.name}>
        <div class="row">
          <strong>
            {subjects[challenge.subject]} {challenge.name}
          </strong>
          <button disabled={picked !== undefined} onClick={cancel}>
            <Icon kind="back" />
            {ja.close}
          </button>
        </div>
        <p>{q.prompt}</p>
        <div class="answers">
          {q.choices.map((label, i) => (
            <button
              key={i}
              disabled={picked !== undefined}
              class={
                picked === undefined ? '' : i === q.correctIndex ? 'correct' : i === picked ? 'wrong' : ''
              }
              onClick={() => answer(i)}
            >
              {label}
            </button>
          ))}
        </div>
        <div role="status">
          {picked !== undefined &&
            (picked === q.correctIndex ? ja.correct : ja.answer + q.choices[q.correctIndex])}
        </div>
      </section>
    </div>
  );
}

export function Controls({
  state,
  menu,
  busy,
  open,
  play,
  ask,
}: {
  state: BattleState;
  menu: Menu;
  busy: boolean;
  open: (menu: Menu) => void;
  play: (command: Command) => void;
  ask: (challenge: Challenge) => void;
}) {
  const charges = orchardCharges(state);
  const ready = charges.some((c) => c.ready);
  const title = menu === 'commands' ? ja.menu : menu === 'charge' ? ja.charge : cmd[menu];
  function cast(skillId: string, subject: Subject, name: string) {
    ask({ subject, name, resolve: (result) => ({ kind: 'skill', skillId, result }) });
  }
  return (
    <>
      <div class={'tools ' + menu}>
        {menu === 'charge' && !ready && <span class="hint">{ja.chargeHint}</span>}
        {menu !== 'commands' && (
          <button class="back" onClick={() => open('commands')}>
            <Icon kind="back" />
            {ja.close}
          </button>
        )}
        {(menu === 'commands' || menu === 'skill') && (
          <button
            class={'gauge' + (ready ? ' ready' : '')}
            disabled={busy || !state.ally.hero.hp}
            aria-label={ja.charge}
            aria-description={charges
              .map(({ skill, value }) => subjects[skill.subject] + ' ' + value + '/' + skill.costGauge)
              .join(', ')}
            onClick={() => open('charge')}
          >
            <strong>
              <Icon kind="skill" />
              {ja.charge}
            </strong>
            {menu === 'commands' &&
              charges.map(({ skill, value, boosted }) => (
                <span
                  class={'subject ' + skill.subject + (boosted ? ' boosted' : '')}
                  key={skill.id}
                  title={boosted ? ja.boost : undefined}
                >
                  <span>{subjects[skill.subject]}</span>
                  <span
                    class="track"
                    role="meter"
                    aria-label={subjects[skill.subject]}
                    aria-valuemin={0}
                    aria-valuemax={skill.costGauge}
                    aria-valuenow={value}
                  >
                    <span style={{ width: (100 * value) / skill.costGauge + '%' }} />
                  </span>
                  <b>{value}</b>
                </span>
              ))}
          </button>
        )}
      </div>
      {!busy && (
        <div class={'actions ' + menu} role="group" aria-label={title}>
          {menu === 'commands' &&
            (state.ally.hero.hp <= 0 ? (
              <button onClick={() => play({ kind: 'wait' })}>{ja.wait}</button>
            ) : (
              orchardCommands(state).map(({ kind, disabled, glow }) => (
                <button
                  key={kind}
                  disabled={disabled}
                  class={glow ? 'lit' : ''}
                  onClick={() => {
                    if (kind === 'skill' || kind === 'swap' || kind === 'item') open(kind);
                    else if (kind === 'recruit')
                      ask({
                        name: cmd.recruit,
                        subject: 'seikatsu',
                        resolve: (result) => ({ kind, result }),
                      });
                    else play({ kind });
                  }}
                >
                  <span class={'badge ' + kind}>
                    <Icon kind={kind} />
                  </span>
                  {cmd[kind]}
                </button>
              ))
            ))}
          {menu === 'skill' &&
            orchardMoves(state).map((m) => (
              <MoveButton
                key={m.id}
                move={m}
                onPlay={() =>
                  m.skill ? cast(m.id, m.skill.subject, m.skill.name) : play({ kind: 'attack' })
                }
              />
            ))}
          {menu === 'swap' &&
            state.ally.monsters.map(
              (m, i) =>
                i !== state.ally.activeMonsterIndex && (
                  <button
                    key={m.id}
                    aria-label={m.name}
                    disabled={!m.hp}
                    onClick={() => play({ kind: 'swap', monsterIndex: i })}
                  >
                    <Status actor={m} side="reserve" />
                  </button>
                ),
            )}
          {menu === 'item' &&
            orchardItems(state).map(({ item, count, disabled }) => {
              const name = stripRuby(item.name, 'kana');
              const detail = item.use?.heal
                ? ja.hp + ' +' + item.use.heal
                : item.use?.mp
                  ? ja.mp + ' +' + item.use.mp
                  : ja.recruitItem;
              return (
                <button
                  key={item.id}
                  disabled={disabled}
                  onClick={() =>
                    item.use?.recruit
                      ? ask({
                          subject: 'seikatsu',
                          name,
                          resolve: (result) => ({ kind: 'item', itemId: item.id, result }),
                        })
                      : play({ kind: 'item', itemId: item.id })
                  }
                >
                  <span class="move-info">
                    <strong>{name}</strong>
                    <small>
                      <span>{detail}</span>×{count}
                    </small>
                  </span>
                </button>
              );
            })}
          {menu === 'charge' &&
            charges.map(({ skill, value, ready }) => (
              <button
                key={skill.id}
                disabled={!ready}
                class={ready ? 'lit' : ''}
                onClick={() => cast(skill.id, skill.subject, skill.name)}
              >
                <span class="move-info">
                  <strong>{skill.name}</strong>
                  <small class={'subject ' + skill.subject}>
                    <span class="track">
                      <span style={{ width: (100 * value) / skill.costGauge + '%' }} />
                    </span>
                    {value}/{skill.costGauge}
                  </small>
                </span>
              </button>
            ))}
        </div>
      )}
    </>
  );
}
