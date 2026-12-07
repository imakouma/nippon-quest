import { HERO_DETAIL, HERO_DETAIL_W, HERO_DETAIL_H, heroDetailSheet } from '../rendering/heroHighDetail';
import { prepareNewDexCelebration } from './battle/newDexCelebration';
import { subjectBurstForGrade, trainedAssignedSkill } from '../core/progression/assignedSkillTraining';
/** ターン制バトルの Scene。計算は core、文字と操作は DOM、Scene は演出と進行を担当する。 */
import Phaser from 'phaser';
import { h, render } from 'preact';
import type { ContentIndex } from '../core/content/loader';
import type { Element, Monster, Skill } from '../core/content/schemas';
import { comboBonus } from '../core/battle/damage';
import { act, battleSkills, createBattle, isHeroReady, type BattleDeps } from '../core/battle/engine';
import type { BattleCommandEvaluationContext } from '../core/battle/commandEvaluation';
import { shouldPersistBattleResult } from '../core/battle/ruleset';
import { partyFromGameState, resolveBattleParty } from '../core/battle/setup';
import type { ActionResult, BattleEvent, BattleState, Command } from '../core/battle/types';
import { awardedBattleDrops, battleDefeatGoldLoss } from '../core/progression/battleResult';
import { evolutionStage } from '../core/progression/bag';
import type { BattleSettlement } from '../core/progression/battleSettlement';
import { createRng, freshSeed, type Rng } from '../core/rng';
import type { ActiveBattleResume, BattleResumePhase } from '../core/state/battleResume';
import { GAME_PERSISTENCE_PORT_KEY, type GamePersistencePort } from '../core/state/persistence';
import type { GameState } from '../core/state/schema';
import { scoreBand, type QuestionQuery } from '../questions/contracts';
import { filterCandidates, hasCandidate, MasteryStore, type QuestionBank } from '../questions/engine';
import { BattleHud } from '../ui/battle/BattleHud';
import {
  HudStore,
  type BannerKind,
  type CommandOption,
  type EnemyView,
  type ItemOption,
  type PopupView,
  type SkillOption,
  type StripPopView,
  type SubjectGaugeView,
  type SwapOption,
  type UiAction,
} from '../ui/battle/store';
import { t, tOpt } from '../ui/i18n';
import { createSpeaker } from '../ui/overlay';
import { playSfx, prepareBattleSfx } from '../ui/sfx';
import { BATTLE_POSE, heroKey, heroLook } from '../rendering/characters';
import { itemIconGrid, itemIconUrl } from '../rendering/itemIcons';
import { addImage, addSheet } from '../rendering/sheet';
import { Motions, type EnemyStyle, type MotifFx, type SwingKind } from './battle/motions';
import { toCanvas } from '../rendering/grid';
import { motifArtGrid } from '../rendering/motifArt';
import { skillLook } from '../rendering/battle/skillLook';
import { normalizeEvents } from './battle/narrate';
import { buildNarrateContext } from './battle/narrateContext';
import { BattlePresentationRuntime } from './battle/presentationRuntime';
import { battleMonstersWithSpecialtyDrops, specialtyRewardViews } from './battle/specialtyRewards';
import {
  ELEMENT_FX,
  MONSTER_SIZE,
  backdropArt,
  particleArt,
  shadowArt,
  slashSheet,
  type BackdropKind,
} from '../rendering/battle/pixelArt';
import {
  buildAllyViews,
  swapPartnerView,
  buildCommandOptions,
  buildEnemyView,
  buildGaugeViews,
  buildItemOptions,
  buildSkillOptions,
  buildSwapOptions,
} from './battle/hudViews';
import type { BattleEndEvent, BattleEndPayload, BattleLaunchData } from './battle/contracts';
export type { BattleEndEvent, BattleEndPayload, BattleLaunchData, BattleSceneData } from './battle/contracts';
import { battleSummary, capturedTalismanId, defeatResultView, victoryResultView } from './battle/resultView';
import {
  questionQueryForSkill,
  recruitQuestionQuery,
  selectBattleQuestionQuery,
} from './battle/questionQueries';
import { prepareMusubiDamaCommand } from './battle/musubiDamaFlow';
import { recruitGiftId } from './battle/recruitFlow';
import { runBattleQuestion } from './battle/questionFlow';
import { BattleHudFlow } from './battle/hudFlow';
import { hasStoryCompanion } from '../core/progression/storyCompanion';
import { resolveCharacterBodySize } from '../core/content/characterBodySizes';
import { monsterMenuArtUrl } from '../rendering/menuArt';
import { monsterBodyImageScale, monsterBodyOrigin, monsterImageScale } from '../rendering/monsterImageScale';
import { preloadMonsterImages } from './battle/preloadMonsterImages';
import * as opening from './battle/aomoriOpeningEncounter';
import {
  createMonsterSprite,
  playMonsterAttack,
  startMonsterIdle,
  stopMonsterAnimation,
} from './battle/monsterAnimation';
import { BattleIdleMotion } from './battle/idleMotion';
import { createHeroBattleSprite, playHeroBattleAnimation } from './battle/heroAnimation';
import { BATTLE_SCALE as S, battleLayout, type BattleLayout, OFF_RIGHT, READY_STEP } from './battle/layout';
import { createBattleClouds, createBattleWinds, moveBattleClouds, moveBattleWinds } from './battle/clouds';
import { attachBattleBgm, finishBattleBgm, withBattleMusicDucked } from './battle/bgm';
import {
  BAND_TEXT,
  skillAnswerMultiplierText,
  battleSkillStillUsable,
  combatantName,
  type Intent,
  type MenuAction,
  type Phase,
} from './battle/sceneModel';
import { BattleEventAnimator } from './battle/eventAnimator';
import { resolveBattleLaunchRuleset } from './battle/rulesetSetup';
import { BattleResumeRuntime, resumeLaunch, runCheckpointedBattleCommand } from './battle/resumeRuntime';
import {
  createStageEnemy,
  ensureMonsterTexture,
  monsterBodyGroundY,
  monsterBodyTargetHeight,
  monsterFrameVisibleBounds,
  monsterStageSize,
} from './battle/monsterStage';
type Sprite = Phaser.GameObjects.Image;
export class BattleScene extends Phaser.Scene {
  private content!: ContentIndex;
  private bank!: QuestionBank;
  private gs!: GameState;
  private deps!: BattleDeps;
  private state!: BattleState;
  private opts!: BattleLaunchData;
  private mastery!: MasteryStore;
  private readonly speak = createSpeaker();
  private qRng!: Rng;
  private resumeRuntime!: BattleResumeRuntime;
  private resumeSnapshot: ActiveBattleResume | null = null;

  // ↓ シーンのインスタンスは使い回されるので、1 戦ごとに init() で作り直す
  private hud = new HudStore();
  private hudFlow!: BattleHudFlow;
  private hudRoot: HTMLDivElement | null = null;
  private enemySprite!: Sprite;
  private heroSprite!: Sprite;
  private palSprite: Sprite | null = null;
  private enemySize: number = MONSTER_SIZE.normal;
  /** 演出位置用。enemySizeとの積が、設定身長から求めた身体表示高になる。 */
  private enemyScale: number = S;
  private enemyDef!: Monster;
  private layout!: BattleLayout;
  private shadows = new Map<Sprite, Phaser.GameObjects.Image>();
  private clouds: Phaser.GameObjects.Image[] = [];
  private winds: Phaser.GameObjects.Image[] = [];
  private readonly idleMotion = new BattleIdleMotion(this, S);
  private perfectBySubject: Record<string, number> = {};
  private lastElement: Element = 'none';
  /** いまの 行動の モンスターの モチーフ（主人公の 行動は null）。ふつうの こうげきが 当たった ときに アイコンが とぶ */
  private lastMotif: MotifFx | null = null;
  /** 攻撃・必殺技などの 動き（battle/motions.ts） */
  private fx!: Motions;
  private animator!: BattleEventAnimator;
  /** 動きを かわりばんこに するための 回数 */
  private swings = 0;
  private enemyAttacks = 0;
  /** 敵の さいごの こうげきの しかた（味方に 当たったときの しるしが かわる） */
  private lastEnemyStyle: EnemyStyle = 'claw';
  private victory: Extract<BattleEvent, { t: 'victory' }> | null = null;
  private scriptedQuestionIndex = 0;

  // ── ターンの 進行 ──
  private phase: Phase = 'intro';
  private presentation!: BattlePresentationRuntime;
  /** 主人公の 行動（問題・演出）を 実行中 */
  private busy = false;
  private overResolve: (() => void) | null = null;
  /** 問題を とじる（全滅したとき） */
  private abort: AbortController | null = null;
  /** 主人公が 一歩 前に 出て いるか（えらべる） */
  private stepped = false;
  private cmdCursor = 0;
  /** シーンが おわった あと（もう さわらない） */
  private stopped = false;
  /** 例外後の終了処理を一度だけ行う。 */
  private recovering = false;

  constructor() {
    super('Battle');
  }

  init(data: BattleLaunchData): void {
    this.opts = { ...data, presentation: data.presentation ?? 'depth' };
    this.hud = new HudStore();
    this.hudFlow = new BattleHudFlow(
      this.hud,
      (ms) => this.wait(ms),
      (ms, done) => void this.time.delayedCall(ms, done),
    );
    this.hudRoot = null;
    this.palSprite = null;
    this.shadows = new Map();
    this.clouds = [];
    this.winds = [];
    this.idleMotion.reset();
    this.perfectBySubject = {};
    this.lastElement = 'none';
    this.swings = 0;
    this.enemyAttacks = 0;
    this.lastEnemyStyle = 'claw';
    this.victory = null;
    this.scriptedQuestionIndex = 0;
    this.phase = 'intro';
    this.busy = false;
    this.overResolve = null;
    this.abort = null;
    this.stepped = false;
    this.cmdCursor = 0;
    this.stopped = false;
    this.recovering = false;
    this.resumeSnapshot = null;
    this.presentation = new BattlePresentationRuntime(
      {
        text: {
          log: (text) => this.log(text),
          say: (text, mode) => this.say(text, mode),
        },
        clock: {
          wait: (ms) => this.wait(ms),
        },
        visual: {
          play: ({ event }) => this.animate(event),
        },
        audio: {
          withDucked: (play) => withBattleMusicDucked(play),
        },
        lifecycle: {
          cleanup: () => this.cleanupPresentation(),
        },
      },
      { onIdle: () => this.afterPlay() },
    );
  }

  preload(): void {
    preloadMonsterImages(this, this.opts.enemyId);
    opening.preloadOpeningGuest(this, this.opts);
  }

  create(): void {
    this.content = this.registry.get('content') as ContentIndex;
    this.bank = this.registry.get('bank') as QuestionBank;
    this.gs = this.registry.get('game') as GameState;
    const persistence = this.registry.get(GAME_PERSISTENCE_PORT_KEY) as GamePersistencePort | undefined;
    const active = this.gs?.battle.active;
    if (active?.phase.kind === 'settled' && active.launch.encounterId === this.opts.encounterId) {
      this.scene.stop();
      this.game.events.emit('battle:end', {
        encounterId: active.launch.encounterId,
        result: active.phase.result,
      } satisfies BattleEndEvent);
      return;
    }
    if (active && active.launch.encounterId !== this.opts.encounterId) {
      console.error('[battle] 別の進行中戦闘があります', active.battleId);
      this.scene.stop();
      this.game.events.emit('battle:end', {
        encounterId: this.opts.encounterId,
        result: { outcome: 'fled', goldLost: 0 },
      } satisfies BattleEndEvent);
      return;
    }
    if (active) this.opts = resumeLaunch(active.launch, this.opts.devMode);
    const def = this.content?.monsters.get(this.opts.enemyId);
    if (!def || !this.gs || !persistence) {
      console.error('[battle] 敵かセーブデータが見つかりません', this.opts);
      this.scene.stop();
      this.game.events.emit('battle:end', {
        encounterId: this.opts.encounterId,
        result: { outcome: 'fled', goldLost: 0 },
      } satisfies BattleEndEvent);
      return;
    }
    this.enemyDef = def;
    this.layout = battleLayout(this.opts.presentation);
    const c = this.content;
    this.deps = {
      settings: c.settings,
      heroXp: c.xp.hero,
      elements: c.elements,
      skills: c.skills,
      heroSkill: (skill) =>
        subjectBurstForGrade(
          trainedAssignedSkill(skill, this.gs.progress.counters),
          this.gs.learning.grade,
          c.settings.subjectGauge.uniqueSkills,
        ),
      items: c.items,
      // モンスターは その県の特産品も落とす（合わせて settings.specialtyDropRate の確率）
      monsters: battleMonstersWithSpecialtyDrops(c),
    };
    this.resumeRuntime = new BattleResumeRuntime(() => this.syncGame(), persistence);
    this.mastery = new MasteryStore(this.gs.learning.mastery);
    void prepareBattleSfx(this.gs.settings.seVolume);
    const isBoss = this.opts.isBoss ?? def.isBoss;
    const ruleset = resolveBattleLaunchRuleset({
      kind: this.opts.kind,
      encounterSource: this.opts.encounterSource,
      isBoss,
      devMode: this.opts.devMode,
    });
    const questionSeed = active?.questionSeed ?? freshSeed();
    this.qRng = createRng(questionSeed, active?.questionRngState);
    if (active) {
      this.state = structuredClone(active.battleState);
      this.perfectBySubject = { ...active.perfectBySubject };
      this.resumeSnapshot = active;
    } else {
      const ally = resolveBattleParty(ruleset, {
        saved: () => partyFromGameState(this.gs, c),
        provided: this.opts.party,
      });
      const enemy = opening.prepareOpeningEncounter(this.opts, this.gs, c, ally, def, ruleset.id);
      this.state = createBattle(
        {
          ally,
          enemy,
          seed: freshSeed(),
          isBossBattle: isBoss,
          ruleset,
        },
        this.deps,
      );
      if (this.opts.forceRecruitOffer) this.state.enemy.hp = 1;
      opening.applyAomoriBattleTutorial(this.opts, this.gs, c, this.state);
    }
    this.cameras.main.setBackgroundColor('#000000');
    this.fx = new Motions(this, (x, y, tint, texture, count, gravityY) =>
      this.burst(x, y, tint, texture, count, gravityY),
    );
    this.animator = this.createEventAnimator();
    this.buildStage(isBoss);
    this.mountHud();
    // タブを ほかに して いる あいだは Phaser の フェードや タイマーが とまるので、もどったら 立て直す
    document.addEventListener('visibilitychange', this.onVisible);
    window.addEventListener('focus', this.onVisible);
    attachBattleBgm(this, isBoss, () => this.teardown());
    void this.resumeRuntime
      .initialize({
        launch: this.opts,
        battleState: this.state,
        questionSeed,
        questionRngState: this.qRng.state(),
        perfectBySubject: this.perfectBySubject,
      })
      .then(({ snapshot }) => {
        this.resumeSnapshot = snapshot;
        return this.run();
      })
      .catch((e: unknown) => {
        void this.recoverFromError('進行中', e);
      });
  }

  override update(_time: number, delta: number): void {
    // 足もとのかげは、走ったり跳んだりしても地面にとどまる
    for (const [sp, sh] of this.shadows) {
      sh.x = sp.x;
      const visible = sp.active && sp.alpha > 0.05;
      if (sh.visible !== visible) sh.setVisible(visible);
    }
    moveBattleClouds(this.clouds, this.scale.width, delta);
    moveBattleWinds(this.winds, this.scale.width, delta);
  }

  // ───────────────────────── 舞台づくり ─────────────────────────

  private buildStage(isBoss: boolean): void {
    const ground = this.opts.ground;
    const kind: BackdropKind = isBoss
      ? 'boss'
      : this.opts.zone === 'dungeon'
        ? 'dungeon'
        : ground && ground !== 'grass'
          ? ground
          : 'field';
    const bgKey = `bt.bg.${kind}`;
    addImage(this.textures, bgKey, () => backdropArt(kind));
    this.add.image(0, 0, bgKey).setOrigin(0).setScale(S).setDepth(0);
    this.clouds = createBattleClouds(this, kind);
    this.winds = createBattleWinds(this, kind);
    for (const p of ['px', 'star', 'heart'] as const)
      addImage(this.textures, `bt.fx.${p}`, () => particleArt(p));
    addSheet(this.textures, 'bt.fx.slash', slashSheet, 32, 32);
    const def = this.enemyDef;
    this.enemySize = monsterStageSize(def, this.content, isBoss);
    const bodySize = resolveCharacterBodySize(def.id);
    if (!bodySize) throw new Error(`Missing character body size: ${def.id}`);
    const targetBodyHeight = monsterBodyTargetHeight(bodySize.heightCm, this.layout);
    const enemyGroundY = monsterBodyGroundY(targetBodyHeight, this.layout);
    this.enemyScale = targetBodyHeight / this.enemySize;
    const { x } = this.layout.enemy;
    this.enemySprite = createStageEnemy(this, def, this.state.enemy, this.enemySize, isBoss, x, enemyGroundY);
    const bodyBounds = monsterFrameVisibleBounds(
      this.textures,
      this.enemySprite.texture.key,
      this.enemySprite.frame.name,
      this.enemySprite.width,
      this.enemySprite.height,
    );
    const bodyOrigin = monsterBodyOrigin(bodyBounds, this.enemySprite.width, this.enemySprite.height);
    const imageScale = monsterBodyImageScale(bodyBounds, targetBodyHeight);
    this.enemySprite
      .setOrigin(bodyOrigin.x, bodyOrigin.y)
      .setScale(imageScale)
      .setData('bodyHeightCm', bodySize.heightCm)
      .setData('targetBodyHeight', targetBodyHeight)
      .setData('visibleBodyBounds', bodyBounds);
    this.addShadow(
      this.enemySprite,
      enemyGroundY,
      Math.max(8, Math.round((bodyBounds.width * imageScale * 0.7) / S)),
    );

    const ap = this.gs.player.appearance;
    const eq = this.gs.player.equipment;
    const hk = heroKey(ap, eq, true);
    addSheet(this.textures, hk, heroDetailSheet(heroLook(ap, eq), true), HERO_DETAIL_W, HERO_DETAIL_H);
    this.heroSprite = createHeroBattleSprite(this, this.layout.hero.x, this.layout.hero.y, hk)
      .setOrigin(0.5, 1)
      .setScale(this.layout.hero.scale / HERO_DETAIL)
      .setDepth(12);
    this.addShadow(this.heroSprite, this.layout.hero.y, 12);
    this.palSprite = this.makePartnerSprite(this.layout.partner.x);
  }
  private makePartnerSprite(x: number, enteringId?: string): Sprite | null {
    const { monsters, activeMonsterIndex } = this.state.ally;
    const m =
      enteringId === undefined ? monsters[activeMonsterIndex] : monsters.find((m) => m.id === enteringId);
    const def = m && this.content.monsters.get(m.refId);
    if (!m || !def) return null;
    const sp = createMonsterSprite(
      this,
      def.id,
      x,
      this.layout.partner.y,
      ensureMonsterTexture(this.textures, def, def.element, MONSTER_SIZE.normal, false),
      enteringId === undefined ? m.hp : undefined,
    )
      .setOrigin(0.5, 1)
      .setDepth(11);
    sp.setScale(monsterImageScale(sp.width, sp.height, MONSTER_SIZE.normal, this.layout.partner.scale));
    if (sp.getData('monsterIdle')) sp.setFlipX(true);
    if (enteringId === undefined && m.hp <= 0) stopMonsterAnimation(sp);
    this.addShadow(sp, this.layout.partner.y, 22);
    return sp;
  }

  private addShadow(sp: Sprite, y: number, w: number): void {
    const key = `bt.shadow.${w}`;
    addImage(this.textures, key, shadowArt(w));
    this.shadows.set(sp, this.add.image(sp.x, y, key).setScale(S).setAlpha(0.3).setDepth(5));
  }

  private destroySprite(sp: Sprite): void {
    this.idleMotion.destroy(sp);
    this.shadows.get(sp)?.destroy();
    this.shadows.delete(sp);
    sp.destroy();
  }

  private startIdle(): void {
    startMonsterIdle(this, this.enemySprite);
    this.idleBob(this.heroSprite, this.layout.hero.y);
    if (this.palSprite) this.idleBob(this.palSprite, this.layout.partner.y);
  }
  /** 待機中は 1 ドットだけ上下（コマ送り） */
  private idleBob(sp: Sprite, baseY: number): void {
    this.idleMotion.start(sp, baseY);
  }

  private stopBob(sp: Sprite, baseY: number): void {
    this.idleMotion.stop(sp, baseY);
  }

  // ───────────────────────── HUD ─────────────────────────

  private mountHud(): void {
    const layer = document.getElementById('ui-layer');
    if (!layer) return;
    this.hudRoot = document.createElement('div');
    this.hudRoot.className = `nq-battle-root nq-battle-root-${this.opts.presentation}`;
    layer.appendChild(this.hudRoot);
    this.hud.onAction = (a) => this.onUi(a);
    render(h(BattleHud, { store: this.hud }), this.hudRoot);
  }

  private teardown(): void {
    this.stopped = true;
    void this.presentation.dispose('shutdown');
    document.removeEventListener('visibilitychange', this.onVisible);
    window.removeEventListener('focus', this.onVisible);
    this.abort?.abort();
    this.hud.onAction = null;
    this.hudFlow.dispose();
    this.overResolve = null;
    if (this.hudRoot) {
      render(null, this.hudRoot);
      this.hudRoot.remove();
      this.hudRoot = null;
    }
  }
  /** runtime の中断時に、Phaser 側へ残った演出だけを安全な見た目へ戻す。 */
  private cleanupPresentation(): void {
    this.tweens?.killAll();
    this.cameras?.main?.resetFX();
    for (const sprite of [this.enemySprite, this.heroSprite, this.palSprite]) {
      if (!sprite?.active) continue;
      sprite.clearTint();
      sprite.setFlipX(false);
    }
    this.hud.set({ banner: null, popups: [], stripPops: [], shake: 0 });
  }

  private onUi(a: UiAction): void {
    if (a.t === 'command' || a.t === 'skill' || a.t === 'item' || a.t === 'swap' || a.t === 'back') {
      if (this.phase === 'command' && !this.busy) this.onMenu(a);
      return;
    }
    this.hudFlow.receive(a);
  }

  private waitFor(pred: (a: UiAction) => boolean): Promise<UiAction> {
    return this.hudFlow.waitFor(pred);
  }

  private say(text: string, mode: 'auto' | 'wait' = 'auto'): Promise<void> {
    return this.hudFlow.say(text, mode);
  }

  /** たたかいの ようす（待たない。次の 文が きたら 入れかわる） */
  private log(text: string): void {
    this.hudFlow.log(text);
  }

  private async showBanner(
    kind: BannerKind,
    text: string,
    sub?: string,
    subject?: string,
    ms = 1000,
  ): Promise<void> {
    await this.hudFlow.showBanner(kind, text, sub, subject, ms);
  }

  private popup(x: number, y: number, text: string, kind: PopupView['kind']): void {
    this.hudFlow.popup(x, y, text, kind);
  }

  /** 問題の 枠の 見出しの 帯に「-12」など */
  private stripPop(text: string, kind: StripPopView['kind']): void {
    this.hudFlow.stripPop(text, kind);
  }

  // ───────────────────────── 表示用の状態 ─────────────────────────

  private enemyView(hp = this.state.enemy.hp): EnemyView {
    return buildEnemyView(this.state, hp);
  }

  /** 教科ゲージ：低学年は3教科、高学年は増えた教科も表示する。 */
  private gaugeViews(): SubjectGaugeView[] {
    return buildGaugeViews(
      this.state,
      this.deps,
      this.content,
      this.hud.get().gauges,
      this.gs.learning.grade,
    );
  }

  /** 演出に あわせて 教科ゲージの 1 本を 書きかえる（gain = 「+n」を 出す） */
  private patchGauge(subject: string, value: number, gain?: number): void {
    this.hud.set((s) => ({
      gauges: s.gauges.map((g) =>
        g.subject === subject
          ? { ...g, value, gain: gain ? { id: this.hudFlow.nextGainId(), amount: gain } : g.gain }
          : g,
      ),
    }));
  }

  private syncViews(): void {
    const s = this.state;
    const c = s.player.comboCount;
    this.hud.set({
      enemy: this.enemyView(),
      turn: s.outcome === 'ongoing' ? s.turn : null,
      allies: buildAllyViews(s, this.gs, this.content),
      gauges: this.gaugeViews(),
      gaugeLayout: this.gs.learning.grade <= 2 ? 'frame' : 'bars',
      combo: { count: c, percent: Math.round((comboBonus(c, this.content.settings) - 1) * 100) },
    });
  }

  private patchAllyHp(id: string, delta: number): void {
    this.hud.set((s) => ({
      allies: s.allies.map((a) =>
        a.id === id ? { ...a, hp: Math.max(0, Math.min(a.maxHp, a.hp + delta)) } : a,
      ),
    }));
  }

  private patchEnemy(patch: Partial<EnemyView>): void {
    this.hud.set((s) => ({ enemy: s.enemy ? { ...s.enemy, ...patch } : s.enemy }));
  }

  /** 問題の 問い合わせ。教科の 固有スキルは プレイヤーの 学年（と ひとつ下）から。無ければ だんだん ひろげる */
  private queryFor(sk: Skill): QuestionQuery {
    return selectBattleQuestionQuery(
      this.state.ruleset.questions,
      () =>
        questionQueryForSkill({
          skill: sk,
          grade: this.gs.learning.grade,
          uniqueSkillIds: Object.values(this.content.settings.subjectGauge.uniqueSkills),
          hasCandidate: (query) => hasCandidate(this.bank, query),
        }),
      this.opts.scriptedQuestions,
      this.scriptedQuestionIndex,
    );
  }

  private hasQuestion(sk: Skill, query = this.queryFor(sk)): boolean {
    return hasCandidate(this.bank, query);
  }

  private commandEvaluationContext(
    phase: BattleCommandEvaluationContext['phase'] = 'selection',
    queryFor?: (skill: Skill, actorId: string) => QuestionQuery,
  ): BattleCommandEvaluationContext {
    const questionSkillKeys = new Set(
      battleSkills(this.state, this.deps)
        .filter(({ actorId, skill }) => this.hasQuestion(skill, queryFor?.(skill, actorId)))
        .map(({ actorId, skill }) => `${actorId}:${skill.id}`),
    );
    return {
      phase,
      questionSkillKeys,
      storyCompanionUnlocked: hasStoryCompanion(this.gs),
    };
  }

  private itemOptions(): ItemOption[] {
    return buildItemOptions(this.state, this.content);
  }

  private swapOptions(): SwapOption[] {
    return buildSwapOptions(this.state, this.deps);
  }

  private skillOptions(): SkillOption[] {
    return buildSkillOptions({
      state: this.state,
      deps: this.deps,
      context: (queryFor) => this.commandEvaluationContext('selection', queryFor),
      queryFor: (skill) => this.queryFor(skill),
      nameOf: (id) => combatantName(this.state, id),
      preparingLabel: t('battle.preparing'),
    });
  }

  private commandOptions(): CommandOption[] {
    return buildCommandOptions({
      state: this.state,
      deps: this.deps,
      context: this.commandEvaluationContext(),
    });
  }

  private narrateCtx() {
    return buildNarrateContext(this.state, this.content, (id) => combatantName(this.state, id));
  }

  // ───────────────────────── 進行 ─────────────────────────

  private async run(): Promise<void> {
    await this.intro();
    if (this.state.turn === 1)
      await opening.guard(this, this.opts, this.gs, this.layout.partner, this.say.bind(this));
    this.hud.set({ intro: false });
    const resumePhase = this.resumeSnapshot?.phase;
    if (resumePhase?.kind === 'awaiting-result') this.victory = resumePhase.victory ?? null;
    if (resumePhase?.kind === 'resolved-command') await this.executeCommand(resumePhase.command, false);
    if (this.state.outcome === 'ongoing') {
      this.phase = 'command';
      this.syncViews();
      this.showCommands();
      await new Promise<void>((resolve) => {
        this.overResolve = resolve;
        this.checkOver();
      });
    }
    this.phase = 'over';
    this.setStep(false);
    this.hud.set({ turn: null, menu: 'none', actorId: null });
    await this.finish();
  }

  /** 暗転からあける → 敵がちらちら光って現れ、味方は右から歩いて入ってくる */
  private async intro(): Promise<void> {
    // まえの フェードが のこって いる ことが ある（タブを ほかに して いた とき）ので、まず 消す
    this.cameras.main.resetFX();
    this.cameras.main.fadeIn(350, 0, 0, 0);
    const allies: [Sprite, number][] = [[this.heroSprite, this.layout.hero.x]];
    if (this.palSprite) allies.push([this.palSprite, this.layout.partner.x]);
    allies.forEach(([sp], i) => (sp.x = OFF_RIGHT + i * 120));
    this.enemySprite.setAlpha(0);
    await this.wait(250);
    const shimmer = async () => {
      this.enemySprite.setAlpha(1);
      for (let i = 0; i < 3; i++) {
        this.enemySprite.setTintFill(0xffffff);
        await this.wait(70);
        this.enemySprite.clearTint();
        await this.wait(70);
      }
    };
    await Promise.all([shimmer(), ...allies.map(([sp, x], i) => this.walk(sp, x, 650 + i * 150))]);
    this.startIdle();
    this.syncViews();
    const name = this.state.enemy.name;
    await this.say(t(this.state.isBossBattle ? 'battle.appearBoss' : 'battle.appear', { name }), 'wait');
  }
  /** 演出を じゅんばんに 再生する */
  private async enqueue(events: BattleEvent[]): Promise<void> {
    await this.presentation.enqueue(normalizeEvents(events), this.narrateCtx());
    await opening.explainRival(this, this.opts, this.gs, events, this.say.bind(this));
    this.game.events.emit('battle:presented', events);
  }

  private afterPlay(): void {
    if (this.presentation.activeTaskCount > 0 || this.phase === 'over') return;
    this.syncViews();
    if (this.state.outcome !== 'ongoing') {
      this.checkOver();
      return;
    }
    if (this.phase === 'command' && !this.busy) {
      if (this.hud.get().menu === 'none') this.showCommands();
      else {
        this.refreshMenu();
        this.refreshPrompt();
      }
    }
  }

  /** ひらいて いる 窓の 中身を 今の 状態に（オトモが 入れかわった・さそえるように なった など） */
  private refreshMenu(): void {
    const cur = this.hud.get();
    const clampCursor = (n: number) => Math.max(0, Math.min(cur.cursor, n - 1));
    if (cur.menu === 'skills') {
      const skills = this.skillOptions();
      this.hud.set({ skills, cursor: clampCursor(skills.length) });
    } else if (cur.menu === 'items') {
      const items = this.itemOptions();
      this.hud.set({ items, cursor: clampCursor(items.length) });
    } else if (cur.menu === 'swap') {
      const swaps = this.swapOptions();
      this.hud.set({ swaps, cursor: clampCursor(swaps.length) });
    }
  }

  private checkOver(): void {
    if (
      this.state.outcome === 'ongoing' ||
      this.presentation.activeTaskCount > 0 ||
      this.busy ||
      this.phase === 'question'
    )
      return;
    const resolve = this.overResolve;
    this.overResolve = null;
    resolve?.();
  }

  private canActNow(): boolean {
    return (
      isHeroReady(this.state) &&
      this.presentation.activeTaskCount === 0 &&
      !this.busy &&
      this.phase === 'command'
    );
  }

  /** コマンドの 窓を 出す（主人公の 行動の あと・もどる） */
  private showCommands(): void {
    if (this.state.outcome !== 'ongoing' || this.phase !== 'command') return;
    // 主人公が たおれて いる ターンは えらべないので、オトモ → てき だけ すすめる
    if (this.state.ally.hero.hp <= 0) {
      void this.waitTurn();
      return;
    }
    this.hud.set({ menu: 'commands', cursor: this.cmdCursor, commands: this.commandOptions() });
    this.refreshPrompt();
  }

  /** 主人公が たおれて いる ターン：コマンドを 出さずに ターンだけ すすめる */
  private async waitTurn(): Promise<void> {
    if (this.busy || this.presentation.activeTaskCount > 0 || this.phase !== 'command') return;
    this.busy = true;
    this.hud.set({ menu: 'none', actorId: null });
    try {
      await this.executeCommand({ kind: 'wait' });
    } catch (e) {
      await this.recoverFromError('ターンの すすめかた', e);
    } finally {
      this.busy = false;
      this.showCommands();
      this.checkOver();
    }
  }

  /** 「〇〇は どうする？」（行動を 待たせて いる ときは「じゅんびちゅう…」）。演出中は ようすの 文を のこす */
  private refreshPrompt(): void {
    const s = this.state;
    if (s.outcome !== 'ongoing' || this.phase !== 'command' || this.busy) return;
    const hero = s.ally.hero;
    const ready = isHeroReady(s) && this.presentation.activeTaskCount === 0;
    const commands = this.commandOptions();
    this.setStep(ready);
    this.hud.set({ actorId: ready ? hero.id : null, commands });
    if (this.presentation.activeTaskCount > 0) return;
    const giftId = recruitGiftId(this.state, this.enemyDef);
    const recruitHint = giftId
      ? t('battle.recruitGiftHint', { item: this.content.items.get(giftId)?.name ?? giftId })
      : t('battle.recruitHint');
    const text = ready
      ? t('battle.whatWillDo', { name: hero.name }) +
        (commands.some((command) => command.kind === 'recruit' && !command.disabled)
          ? `\n${recruitHint}`
          : '')
      : null;
    const cur = this.hud.get().message;
    if (text && !(cur?.mode === 'prompt' && cur.text === text)) this.hudFlow.prompt(text);
  }

  /** 動ける ときは 主人公が 一歩 前に 出る（SFC の RPG のように） */
  private setStep(on: boolean): void {
    if (on === this.stepped) return;
    this.stepped = on;
    const sp = this.heroSprite;
    if (!sp?.active) return;
    this.tweens.add({
      targets: sp,
      x: on ? this.layout.hero.x - READY_STEP : this.layout.hero.x,
      duration: 120,
      ease: 'Stepped',
      easeParams: [3],
    });
  }

  private onMenu(a: MenuAction): void {
    switch (a.t) {
      case 'command':
        this.cmdCursor = this.hud.get().cursor;
        if (a.kind === 'skill') this.hud.set({ menu: 'skills', cursor: 0, skills: this.skillOptions() });
        else if (a.kind === 'item') {
          const items = this.itemOptions();
          if (items.length === 0) this.hudFlow.prompt(t('battle.noItems'));
          else this.hud.set({ menu: 'items', cursor: 0, items });
        } else if (a.kind === 'swap') {
          const swaps = this.swapOptions();
          if (!swaps.some((option) => !option.disabled)) this.hudFlow.prompt(t('battle.noPartner'));
          else this.hud.set({ menu: 'swap', cursor: 0, swaps });
        } else void this.runIntent({ kind: a.kind });
        return;
      case 'skill': {
        const entry = battleSkills(this.state, this.deps).find((b) => `${b.actorId}:${b.skill.id}` === a.key);
        if (entry) void this.runIntent({ kind: 'skill', entry });
        return;
      }
      case 'item':
        void this.runIntent({ kind: 'item', itemId: a.id });
        return;
      case 'swap':
        void this.runIntent({ kind: 'swap', index: a.index });
        return;
      case 'back':
        this.showCommands();
        return;
    }
  }

  /** 行動を 出す（ターン制：主人公の ばんなので すぐ 動く。そのあと オトモ → てき が 1 回ずつ） */
  private async runIntent(intent: Intent): Promise<void> {
    if (this.busy || this.phase !== 'command' || !this.canActNow()) return;
    this.busy = true;
    try {
      await this.execute(intent);
    } catch (e) {
      await this.recoverFromError('行動中', e);
    } finally {
      this.busy = false;
      this.showCommands();
      this.checkOver();
    }
  }

  private async execute(intent: Intent): Promise<void> {
    // 「◯◯は どうする？」を消してから行動に移る
    this.hud.set({ menu: 'none', message: null, actorId: null });
    this.setStep(false);
    await this.wait(130);
    let cmd: Command;
    switch (intent.kind) {
      case 'attack':
        cmd = { kind: 'attack' };
        break;
      case 'flee':
        cmd = { kind: 'flee' };
        break;
      case 'item': {
        const item = this.content.items.get(intent.itemId);
        if (!item?.use?.recruit) {
          cmd = { kind: 'item', itemId: intent.itemId };
          break;
        }
        const prepared = await prepareMusubiDamaCommand(
          item,
          this.state.ally.hero.skills,
          this.content.skills,
          this.gs.learning.grade,
          this.enemyDef.area,
          this.gs.settings.timeLimitScale,
          t('battle.musubiQuestionHint'),
          (query) => filterCandidates(this.bank, query),
          (query, title, subject, hint) => this.runQuestion(query, title, subject, hint),
        );
        if (!prepared || this.state.outcome !== 'ongoing') return;
        cmd = prepared;
        break;
      }
      case 'swap':
        cmd = { kind: 'swap', monsterIndex: intent.index };
        break;
      case 'recruit': {
        const itemId = recruitGiftId(this.state, this.enemyDef);
        const result = itemId ? { score: 1, timeMs: 0, attempts: 0 } : await this.askRecruit();
        if (this.state.outcome !== 'ongoing') return;
        cmd = { kind: 'recruit', result, itemId };
        break;
      }
      case 'skill': {
        const { skill: sk, actorId } = intent.entry;
        await this.showBanner('skill', sk.name, t('battle.questionLead'), sk.subject, 900);
        const result = await this.askSkill(sk);
        // 問題の あいだに 決着（オトモが たおした・全滅）したら、そのまま 決着の 演出へ
        if (this.state.outcome !== 'ongoing') return;
        // 問題の あいだに オトモが たおれて いたら、その オトモの 必殺技は もう 使えない
        if (
          !battleSkillStillUsable(
            this.state,
            intent.entry,
            this.deps,
            this.commandEvaluationContext('execution'),
          )
        ) {
          this.log(t('battle.skillGone'));
          await this.wait(900);
          return;
        }
        cmd = { kind: 'skill', skillId: sk.id, result, actorId };
        await this.checkpoint({ kind: 'resolved-command', command: cmd });
        const band = scoreBand(result.score);
        playSfx(band === 'perfect' ? 'combo' : band === 'miss' ? 'miss' : 'select');
        const m = skillAnswerMultiplierText(sk.effect, result, this.content.settings);
        await this.showBanner(
          band,
          t(BAND_TEXT[band]),
          t(band === 'miss' ? 'battle.bandSubMiss' : 'battle.bandSub', { m }),
          undefined,
          900,
        );
        return this.executeCommand(cmd, false);
      }
    }
    await this.executeCommand(cmd);
  }
  /** act/Tween中はresolved-commandを維持し、演出完了後だけ次の安全境界へ進める。 */
  private async executeCommand(cmd: Command, persistResolved = true): Promise<void> {
    this.state = await runCheckpointedBattleCommand({
      command: cmd,
      persistResolved,
      checkpointResolved: (command) => this.checkpoint({ kind: 'resolved-command', command }),
      resolve: () => {
        const resolved = act(this.state, cmd, this.deps, this.commandEvaluationContext('execution'));
        this.state = resolved.state;
        return resolved;
      },
      present: (events) => this.enqueue(events),
      checkpointSafe: async (state) => {
        this.state = state;
        await this.checkpoint(
          state.outcome === 'ongoing'
            ? { kind: 'awaiting-command' }
            : { kind: 'awaiting-result', ...(this.victory ? { victory: this.victory } : {}) },
        );
      },
    });
  }

  private async checkpoint(phase: BattleResumePhase): Promise<void> {
    const snapshot = this.resumeSnapshot;
    if (!snapshot) throw new Error('戦闘snapshotが初期化されていません');
    this.gs = await this.resumeRuntime.checkpoint(snapshot.battleId, {
      battleState: this.state,
      questionRngState: this.qRng.state(),
      perfectBySubject: this.perfectBySubject,
      phase,
    });
    const active = this.gs.battle.active;
    if (!active || active.battleId !== snapshot.battleId)
      throw new Error('戦闘snapshotを更新できませんでした');
    this.resumeSnapshot = active;
  }

  // ───────────────────────── 問題 ─────────────────────────

  /**
   * 問題を出して 成績を返す。回答時点のスコアと時間を返す。
   * 出せる問題が無ければ score 0（行動は必ず成立する）。問題の あいだも 時間は すすむ
   */
  private async runQuestion(
    query: QuestionQuery,
    title: string,
    subject: string,
    hint: string,
  ): Promise<ActionResult> {
    this.phase = 'question';
    try {
      return await runBattleQuestion({
        query,
        questionRule: this.state.ruleset.questions,
        title,
        subject,
        hint,
        content: this.content,
        bank: this.bank,
        mastery: this.mastery,
        rng: this.qRng,
        speak: this.speak,
        getGame: () => this.syncGame(),
        port: {
          show: ({ host, skillName, subject: questionSubject, hint: questionHint, abort }) => {
            this.abort = abort;
            this.hud.set({
              menu: 'none',
              message: null,
              stripPops: [],
              shake: 0,
              question: { host, skillName, subject: questionSubject, hint: questionHint },
            });
          },
          hide: () => {
            this.abort = null;
            this.hud.set({ question: null, stripPops: [] });
          },
        },
      });
    } finally {
      this.phase = 'command';
      this.syncViews();
    }
  }

  private async askSkill(sk: Skill): Promise<ActionResult> {
    const hint = t(sk.effect === 'scan' ? 'battle.scanHint' : 'battle.powerUpHint');
    const query = this.queryFor(sk);
    const result = await this.runQuestion(query, sk.name, query.subject, hint);
    if (this.state.ruleset.questions.mode === 'scripted') this.scriptedQuestionIndex += 1;
    if (result.score >= 1) this.perfectBySubject[sk.subject] = (this.perfectBySubject[sk.subject] ?? 0) + 1;
    return result;
  }

  /** なかまにさそう：主人公の わざ の教科で、敵の県にちなんだ問題を 1 問 */
  private async askRecruit(): Promise<ActionResult> {
    const sk = this.state.ally.hero.skills
      .map((id) => this.content.skills.get(id))
      .find((x): x is Skill => !!x && this.hasQuestion(x));
    if (!sk) return { score: 0, timeMs: 0, attempts: 0 };
    return this.runQuestion(
      recruitQuestionQuery(sk, this.enemyDef.area),
      t('cmd.recruit'),
      sk.subject,
      t('battle.recruitQuestionHint'),
    );
  }

  // ───────────────────────── 演出 ─────────────────────────

  private spriteOf(id: string): Sprite | null {
    const s = this.state;
    if (id === s.enemy.id) return this.enemySprite;
    if (id === s.ally.hero.id) return this.heroSprite;
    return this.palSprite;
  }

  private anchorOf(id: string): { x: number; y: number } {
    const sp = this.spriteOf(id) ?? this.heroSprite;
    return { x: sp.x, y: sp.y - sp.displayHeight * 0.6 };
  }

  private createEventAnimator(): BattleEventAnimator {
    return new BattleEventAnimator({
      state: () => this.state,
      layout: () => this.layout,
      enemyDefinition: () => this.enemyDef,
      skill: (id) => this.content.skills.get(id),
      allyElement: (id) => this.allyElement(id),
      monsterDefinition: (id) => this.monsterDefOf(id),
      tier: (definition) => this.tierOf(definition),
      motif: (definition) => this.motifFx(definition),
      lastEnemyStyle: () => this.lastEnemyStyle,
      setLastElement: (element) => (this.lastElement = element),
      lastElement: () => this.lastElement,
      setLastMotif: (motif) => (this.lastMotif = motif),
      lastMotif: () => this.lastMotif,
      sprites: {
        enemy: () => this.enemySprite,
        hero: () => this.heroSprite,
        partner: () => this.palSprite,
        setPartner: (sprite) => (this.palSprite = sprite),
        of: (id) => this.spriteOf(id),
        anchor: (id) => this.anchorOf(id),
        makePartner: (x, id) => this.makePartnerSprite(x, id),
        destroy: (sprite) => this.destroySprite(sprite),
        walk: (sprite, x, ms) => this.walk(sprite, x, ms),
        stopBob: (sprite, baseY) => this.stopBob(sprite, baseY),
        idleBob: (sprite, baseY) => this.idleBob(sprite, baseY),
        flash: (sprite, color, times) => this.flash(sprite, color, times),
        shake: (sprite, amount) => this.shake(sprite, amount),
        blink: (sprite) => this.blink(sprite),
        knock: (sprite, dx) => this.knock(sprite, dx),
        tween: (config) => this.tweenP(config),
        killTweens: (sprite) => {
          stopMonsterAnimation(sprite);
          this.tweens.killTweensOf(sprite);
        },
        monsterTexture: (definition, element, suffix) =>
          ensureMonsterTexture(this.textures, definition, element, this.enemySize, true, suffix),
      },
      motion: {
        effects: () => this.fx,
        heroAttack: () => this.heroAttack(),
        partnerAttack: (sprite) => this.partnerTackle(sprite),
        enemyAttack: (sprite) => this.enemyAttack(sprite),
        skill: (actorId, enemySide, sprite, stars, targetId, skill, tier, motif) =>
          this.skillMotion(actorId, enemySide, sprite, stars, targetId, skill, tier, motif),
      },
      hud: {
        popup: (x, y, text, kind) => this.popup(x, y, text, kind),
        currentEnemy: () => this.hud.get().enemy,
        patchEnemy: (patch) => this.patchEnemy(patch),
        patchAllyHp: (id, delta) => this.patchAllyHp(id, delta),
        patchGauge: (subject, value, gain) => this.patchGauge(subject, value, gain),
        setTurn: (turn) => this.hud.set({ turn }),
        showCombo: (count, powerPercent) =>
          this.showBanner(
            'combo',
            t('battle.comboBanner', { n: count }),
            t('battle.comboPower', { p: powerPercent }),
            undefined,
            800,
          ),
        swapPartner: (id, hp) =>
          this.hud.set((s) => ({ allies: swapPartnerView(s.allies, this.state, this.deps, id, hp) })),
      },
      effects: {
        burst: (x, y, tint, texture, count, gravityY) => this.burst(x, y, tint, texture, count, gravityY),
      },
      camera: {
        shake: (duration, intensity) => this.cameras.main.shake(duration, intensity),
        flash: (duration, red, green, blue) => this.cameras.main.flash(duration, red, green, blue),
        fadeOut: (duration, red, green, blue) => this.cameras.main.fadeOut(duration, red, green, blue),
      },
      audio: {
        play: (name) => playSfx(name),
        finish: (outcome) => finishBattleBgm(outcome),
      },
      clock: {
        wait: (ms) => this.wait(ms),
      },
      setVictory: (event) => (this.victory = event),
    });
  }

  private animate(event: BattleEvent): Promise<void> {
    return this.animator.play(event);
  }
  private async heroSlash(): Promise<void> {
    const sp = this.heroSprite;
    await this.walk(sp, this.layout.enemy.x + 136, 260);
    playHeroBattleAnimation(sp, 'attack');
    playSfx('slash');
    const fx = this.add
      .sprite(
        this.layout.enemy.x,
        this.enemySprite.y - (this.enemySize * this.enemyScale) / 2,
        'bt.fx.slash',
        0,
      )
      .setScale(S)
      .setDepth(25)
      .setTint(ELEMENT_FX[this.lastElement]);
    for (let f = 0; f < 3; f++) {
      fx.setFrame(f);
      await this.wait(60);
    }
    fx.destroy();
    // もどるのはダメージの演出と同時（待たない）
    void this.walk(sp, this.layout.hero.x, 260).then(() => {
      if (sp.active && this.state.ally.hero.hp > 0) this.idleBob(sp, this.layout.hero.y);
    });
  }

  /** 主人公の「たたかう」（2 回に 1 回）：敵の 前で 高く とびあがって、上から 切りおろす */
  private async heroJumpSlash(): Promise<void> {
    const sp = this.heroSprite;
    await this.walk(sp, this.layout.enemy.x + 190, 220);
    playHeroBattleAnimation(sp, 'attack');
    await this.fx.hopTo(sp, this.layout.enemy.x + 128, this.layout.hero.y, 22 * S, 260);
    playSfx('slash');
    const fx = this.add
      .sprite(
        this.layout.enemy.x,
        this.enemySprite.y - (this.enemySize * this.enemyScale) / 2,
        'bt.fx.slash',
        0,
      )
      .setScale(S)
      .setDepth(25)
      .setFlipY(true)
      .setTint(ELEMENT_FX[this.lastElement]);
    for (let f = 0; f < 3; f++) {
      fx.setFrame(f);
      await this.wait(60);
    }
    fx.destroy();
    void this.walk(sp, this.layout.hero.x, 300).then(() => {
      if (sp.active && this.state.ally.hero.hp > 0) this.idleBob(sp, this.layout.hero.y);
    });
  }

  /** 主人公の「たたかう」：5 しゅるいを じゅんばんに（横切り → ジャンプ切り → 二連切り → つき → 回転切り） */
  private heroAttack(): Promise<void> {
    const k = this.swings++ % 5;
    if (k === 0) return this.heroSlash();
    if (k === 1) return this.heroJumpSlash();
    return this.heroSwing(k === 2 ? 'cross' : k === 3 ? 'thrust' : 'spin');
  }

  /** 主人公の 二連切り・つき・回転切り：敵の 前まで 走って（つきは ふみこんで）斬る。もどるのは ダメージの演出と同時 */
  private async heroSwing(kind: SwingKind): Promise<void> {
    const sp = this.heroSprite;
    await this.walk(sp, this.layout.enemy.x + (kind === 'thrust' ? 200 : 136), kind === 'thrust' ? 200 : 260);
    playHeroBattleAnimation(sp, 'attack');
    if (kind === 'thrust') await this.fx.hopTo(sp, this.layout.enemy.x + 150, this.layout.hero.y, 2 * S, 100);
    playSfx('slash');
    if (kind === 'cross') this.time.delayedCall(150, () => playSfx('slash'));
    const at = {
      x: this.layout.enemy.x,
      y: this.enemySprite.y - (this.enemySize * this.enemyScale) / 2,
    };
    await this.fx.swing(kind, at, ELEMENT_FX[this.lastElement]);
    void this.walk(sp, this.layout.hero.x, 280).then(() => {
      if (sp.active && this.state.ally.hero.hp > 0) this.idleBob(sp, this.layout.hero.y);
    });
  }

  /** 味方の 属性（仲間モンスターなら その属性、主人公は むぞくせい）。エフェクトの 色と かけらに 使う */
  private allyElement(id: string): Element {
    return this.state.ally.monsters.find((m) => m.id === id)?.element ?? 'none';
  }

  /** 仲間の「たたかう」：ぴょんと はねて 敵へ たいあたり。もどるのは ダメージの演出と同時 */
  private async partnerTackle(sp: Sprite): Promise<void> {
    this.stopBob(sp, this.layout.partner.y);
    playMonsterAttack(sp);
    await this.fx.hopTo(sp, this.layout.enemy.x + 200, this.layout.partner.y, 16 * S, 260);
    void this.fx.hopTo(sp, this.layout.partner.x, this.layout.partner.y, 8 * S, 260).then(() => {
      if (sp.active) this.idleBob(sp, this.layout.partner.y);
    });
  }

  /**
   * 敵の「こうげき」：白く 2 回光ってから、とびかかって ひっかく → つっこんで たいあたり → とびかかって かみつく を じゅんばんに。
   * ボスは 2 回に 1 回、とびあがって ドシン（画面が ゆれて 地ひびき）。味方に 当たったときの しるしも これで かわる
   */
  private async enemyAttack(sp: Sprite): Promise<void> {
    playMonsterAttack(sp);
    await this.flash(sp, 0xffffff, 2);
    const k = this.enemyAttacks++;
    if (this.state.isBossBattle && k % 2 === 1) {
      this.lastEnemyStyle = 'quake';
      await this.fx.stomp(sp, 40 * S, this.enemySprite.y);
    } else if (k % 3 === 1) {
      this.lastEnemyStyle = 'bash';
      await this.fx.dash(sp, 30 * S);
    } else {
      this.lastEnemyStyle = k % 3 === 2 ? 'bite' : 'claw';
      await this.lunge(sp, 1);
    }
  }

  /** 行動した モンスターの データ（敵・仲間。主人公は undefined） */
  private monsterDefOf(actorId: string): Monster | undefined {
    if (actorId === this.state.enemy.id) return this.enemyDef;
    const m = this.state.ally.monsters.find((x) => x.id === actorId);
    return m ? this.content.monsters.get(m.refId) : undefined;
  }

  /**
   * 演出の はでさ：主人公・ボス＝3。モンスターは しんか前＝1、とちゅう＝2、さいごの すがた（しんかした あと もう しんかしない）＝3。
   * しんかしない モンスターは 1（のら モンスター）
   */
  private tierOf(def: Monster | undefined): number {
    if (!def || def.isBoss) return 3;
    const stage = evolutionStage(def.id, this.content.monsters);
    if (stage >= 2 && !def.evolution) return 3;
    return Math.min(3, stage);
  }

  /** モンスターの モチーフの 絵：名産の どうぐの アイコン（16）と 名所の 絵（32）。どちらかが あれば つかう */
  private motifFx(def: Monster): MotifFx | null {
    const motif = this.content.areas.get(def.area)?.motifs.find((m) => m.id === def.motifId);
    if (!motif) return null;
    const tag = `${def.area}-${def.motifId}`;
    const item = this.content.items.get(tag);
    const iconKey = `bt.motif.icon.${tag}`;
    const bigKey = `bt.motif.big.${tag}`;
    if (item) addImage(this.textures, iconKey, toCanvas(itemIconGrid(item)));
    const scene = motifArtGrid(def.area, motif);
    if (scene) addImage(this.textures, bigKey, toCanvas(scene));
    const icon = item ? iconKey : scene ? bigKey : null;
    const big = scene ? bigKey : icon;
    if (!icon || !big) return null;
    return { icon, big, iconScale: item ? 1 : 0.5, bigScale: scene ? 1 : 2 };
  }

  /**
   * 必殺技：光って ためる（味方は その場で ジャンプ、敵は とびかかる）→ 属性ごとの 動きが あいて（targetId）へ。
   * 自分への 回復・まもり（targetId が 自分）は あいてへ とばさず、自分に 光を あつめるだけ
   * ※ 以前は あいてを 陣営で きめつけていたので、敵の 回復が 主人公に とび、主人公の 回復が 敵に とび、
   *   仲間を ねらった 敵の 必殺技も 主人公に 当たって 見えていた
   */
  private async skillMotion(
    actorId: string,
    enemySide: boolean,
    sp: Sprite,
    stars: number,
    targetId?: string,
    sk?: Skill,
    tier = 3,
    motif: MotifFx | null = null,
  ): Promise<void> {
    const hero = sp === this.heroSprite;
    // 技の タイプ・教科・単元の 見た目（とぶ 字・きめ）。こうげき・よわらせる だけ 画面を くらくして あいてへ とばす
    const look = sk ? skillLook(sk, tOpt) : null;
    const attack = !look || look.kind === 'attack' || look.kind === 'weaken';
    // はでさ：しんか前の モンスター（tier 1）は ぶたい なし・字の 演出 なし、1 かい しんか（tier 2）は うすい ぶたい
    const mid = tier >= 2;
    const full = tier >= 3;
    const baseY = hero ? this.layout.hero.y : this.layout.partner.y;
    const from = this.anchorOf(actorId);
    const toId = targetId ?? (enemySide ? this.state.ally.hero.id : this.state.enemy.id);
    const self = toId === actorId || !attack;
    const to = this.anchorOf(toId);
    const tint = ELEMENT_FX[this.lastElement];
    if (enemySide) this.lastEnemyStyle = 'skill';
    // 必殺技の ぶたい：画面が くらく なって 集中線（自分への 回復・まもりは しない）
    const stage = self || !mid ? null : await this.fx.stageIn(from, this.lastElement, sp, !full);
    this.burst(from.x, from.y, tint, 'bt.fx.star', (mid ? 8 : 4) + Math.min(stars, tier) * 4, -120);
    // ため：属性の かけらが あつまって 光る
    const charge = Promise.all([
      this.fx.charge(from, this.lastElement, Math.min(stars, tier)),
      look && mid ? this.fx.subjectCharge(from, look) : undefined,
    ]);
    if (enemySide) {
      await Promise.all([this.flash(sp, tint, 2), charge]);
      if (!self) await this.lunge(sp, 1);
    } else {
      this.stopBob(sp, baseY);
      if (hero) playHeroBattleAnimation(sp, 'attack');
      await Promise.all([this.flash(sp, tint, 2), this.fx.hop(sp, baseY), charge]);
    }
    if (!hero && attack) playMonsterAttack(sp);
    if (self)
      // まもり・かいふく・しらべる：あいて（自分・仲間・敵）に 光の わと 字の 演出
      await Promise.all([
        this.fx.guardRing(to, tint),
        look && mid ? this.fx.subjectStream(from, to, look) : undefined,
      ]);
    else {
      // 技が とぶ ときは あいても 見えるように くらさを うすく → 当たったら きめ（属性 ＋ 教科）
      await stage?.dim(0.3);
      await Promise.all([
        this.fx.skill(this.lastElement, from, to, stars, tier),
        look && mid ? this.fx.subjectStream(from, to, look) : undefined,
        // モンスターの モチーフ（ねぶたなら ねぶたの 山車）が とんで いく
        motif ? this.fx.motifStrike(from, to, motif, tier) : undefined,
      ]);
      await Promise.all([
        this.fx.finisher(to, this.lastElement, stars, tier),
        look && full ? this.fx.subjectFinish(to, look) : undefined,
      ]);
      await stage?.end();
    }
    if (!enemySide && sp.active && (!hero || this.state.ally.hero.hp > 0)) this.idleBob(sp, baseY);
  }

  /** 歩く（主人公は右足・左足のコマ、モンスターはぴょこぴょこ跳ねる） */
  private async walk(sp: Sprite, x: number, ms: number): Promise<void> {
    const hero = sp === this.heroSprite;
    const baseY = hero ? this.layout.hero.y : this.layout.partner.y;
    this.stopBob(sp, baseY);
    let k = 0;
    const timer = this.time.addEvent({
      delay: 100,
      loop: true,
      callback: () => {
        k++;
        if (hero) sp.setFrame(k % 2 ? BATTLE_POSE.stepA : BATTLE_POSE.stepB);
        else sp.y = baseY - (k % 2) * 2 * S;
      },
    });
    await this.tweenP({ targets: sp, x, duration: ms });
    timer.remove();
    if (hero) sp.setFrame(BATTLE_POSE.idle);
    sp.y = baseY;
  }

  /** とびかかる（dir = 1 右へ / -1 左へ） */
  private lunge(sp: Sprite, dir: 1 | -1): Promise<void> {
    return this.tweenP({
      targets: sp,
      x: sp.x + 48 * dir,
      y: sp.y - 12,
      duration: 90,
      yoyo: true,
      ease: 'Quad.easeOut',
    });
  }

  /** ダメージで少し後ろへはじかれる（味方は右へ） */
  private knock(sp: Sprite, dx: number): Promise<void> {
    return this.tweenP({
      targets: sp,
      x: sp.x + dx,
      duration: 70,
      yoyo: true,
      ease: 'Stepped',
      easeParams: [2],
    });
  }

  private async flash(sp: Sprite, color: number, times: number): Promise<void> {
    for (let i = 0; i < times; i++) {
      sp.setTintFill(color);
      await this.wait(60);
      sp.clearTint();
      await this.wait(60);
    }
  }

  /** 左右に揺れて、だんだん小さく */
  private async shake(sp: Sprite, amp: number): Promise<void> {
    const x0 = sp.x;
    for (const k of [1, -1, 0.7, -0.7, 0.4, -0.4, 0]) {
      sp.x = x0 + amp * k;
      await this.wait(42);
    }
  }

  private async blink(sp: Sprite): Promise<void> {
    for (let i = 0; i < 4; i++) {
      sp.setAlpha(0.2);
      await this.wait(55);
      sp.setAlpha(1);
      await this.wait(55);
    }
  }

  private burst(x: number, y: number, tint: number, texture: string, count: number, gravityY = 220): void {
    const em = this.add
      .particles(x, y, texture, {
        speed: { min: 70, max: 240 },
        angle: { min: 0, max: 360 },
        scale: { start: 3, end: 0.6 },
        lifespan: 600,
        tint,
        gravityY,
        emitting: false,
      })
      .setDepth(20);
    em.explode(count);
    this.time.delayedCall(1000, () => em.destroy());
  }

  private tweenP(cfg: Phaser.Types.Tweens.TweenBuilderConfig): Promise<void> {
    return new Promise((resolve) => this.tweens.add({ ...cfg, onComplete: () => resolve() }));
  }

  /**
   * ミリ秒 まつ。タブを ほかに して いる あいだは Scene の タイマーが とまるので、
   * もどって きても とまったままの ときのために window の タイマーでも 見はる（黒い まま 進まなく ならないように）。
   * 見えて いない あいだは 先に すすめない（もどったら つづきから）
   */
  private wait(ms: number): Promise<void> {
    return new Promise((resolve) => {
      let done = false;
      let guard = 0;
      const finish = () => {
        if (done || this.stopped) return;
        done = true;
        window.clearTimeout(guard);
        ev.remove();
        resolve();
      };
      const arm = () => {
        guard = window.setTimeout(
          () => (document.visibilityState === 'visible' ? finish() : arm()),
          ms + 400,
        );
      };
      const ev = this.time.delayedCall(ms, finish);
      arm();
    });
  }

  /** タブに もどった とき：とちゅうで とまった フェードイン（黒い まく）だけを 消す（わざとの 暗転は のこす） */
  private readonly onVisible = (): void => {
    if (this.stopped || document.visibilityState !== 'visible') return;
    const cam = this.cameras?.main;
    const fade = cam?.fadeEffect;
    if (fade?.isRunning && !fade.direction) cam.resetFX();
  };

  /** 勝ったとき：主人公はばんざいして 2 回ジャンプ、相棒もぴょんぴょん */
  private async victoryPose(): Promise<void> {
    const hero = this.heroSprite;
    this.stopBob(hero, this.layout.hero.y);
    playHeroBattleAnimation(hero, 'victory');
    const pal = this.palSprite?.active && this.palSprite.alpha > 0.5 ? this.palSprite : null;
    if (pal) this.stopBob(pal, this.layout.partner.y);
    for (let i = 0; i < 2; i++)
      await Promise.all([
        this.tweenP({
          targets: hero,
          y: this.layout.hero.y - 6 * S,
          duration: 140,
          yoyo: true,
          ease: 'Quad.easeOut',
        }),
        pal
          ? this.tweenP({
              targets: pal,
              y: this.layout.partner.y - 4 * S,
              duration: 140,
              yoyo: true,
              ease: 'Quad.easeOut',
            })
          : Promise.resolve(),
      ]);
  }

  // ───────────────────────── 終了 ─────────────────────────

  /** 途中まで進んだ状態で操作へ戻さず、安全にフィールドへ退避する。 */
  private async recoverFromError(context: string, error: unknown): Promise<void> {
    console.error(`[battle] ${context}で エラー`, error);
    if (this.recovering || this.stopped) return;
    this.recovering = true;
    this.phase = 'over';
    this.busy = true;
    this.abort?.abort();
    this.hud.set({ result: null, message: null, menu: 'none', question: null, turn: null });
    try {
      const settled = this.syncGame().battle.active;
      const result = settled?.phase.kind === 'settled' ? settled.phase.result : null;
      if (!result && settled) this.gs = await this.resumeRuntime.discard(settled.battleId);
      await this.leave(result?.outcome ?? 'fled', result?.goldLost ?? 0);
    } catch (leaveError) {
      console.error('[battle] エラーから戻れませんでした', leaveError);
      if (!this.stopped) {
        this.scene.stop();
        this.game.events.emit('battle:end', {
          encounterId: this.opts.encounterId,
          result: { outcome: 'fled', goldLost: 0 },
        } satisfies BattleEndEvent);
      }
    }
  }

  private async finish(): Promise<void> {
    this.syncGame();
    const s = this.state;
    const persist = shouldPersistBattleResult(s.ruleset);
    const forceRecruitOffer = Boolean(
      this.opts.forceRecruitOffer && s.ruleset.recruitment.mode === 'standard',
    );
    const v = forceRecruitOffer
      ? this.victory && { ...this.victory, recruitOffer: true }
      : this.gs.party.owned.length === 0 && this.victory
        ? { ...this.victory, recruitOffer: false }
        : this.victory;
    const summary = battleSummary(s, v, this.perfectBySubject);
    const resultPhase = this.resumeSnapshot?.phase;
    const savedRecruitDecision =
      resultPhase?.kind === 'awaiting-result' ? resultPhase.recruitAccepted : undefined;
    if (savedRecruitDecision !== undefined) summary.recruitAccepted = savedRecruitDecision;
    const outcome = summary.outcome;
    finishBattleBgm(outcome);
    if (outcome === 'victory') {
      await this.victoryPose();
      // 特産品を落としたら、名前の帯 → 「とくさんひん『〇〇』を てに いれた！」→ 特産品の説明（宝箱の特産品と同じ説明）
      const game = this.syncGame();
      const drops = awardedBattleDrops(game.inventory, summary);
      for (const reward of specialtyRewardViews(game, drops, this.content)) {
        playSfx('discover');
        await this.showBanner('skill', reward.name, t('field.specialtyFound'), undefined, 1300);
        await this.say(t('battle.specialtyGet', { item: reward.name }), 'wait');
        await this.say(reward.blurb, 'wait');
        if (reward.powerText) await this.say(reward.powerText, 'wait');
        if (reward.completeText) await this.say(reward.completeText, 'wait');
      }
      const result = victoryResultView(
        summary,
        v,
        s.enemy.name,
        this.syncGame(),
        this.content,
        itemIconUrl,
        forceRecruitOffer,
      );
      this.hud.set({
        menu: 'none',
        message: null,
        cursor: 0,
        result: { ...result, recruitName: undefined },
      });
      await this.waitFor((x) => x.t === 'resultClose');
      if (result.recruitName && savedRecruitDecision === undefined) {
        playSfx('discover');
        const recruitArt = monsterMenuArtUrl(this.enemyDef);
        this.hud.set({ cursor: 0, result: { ...result, recruitArt, recruitPhase: true } });
        const a = await this.waitFor((x) => x.t === 'recruitAnswer');
        summary.recruitAccepted = a.t === 'recruitAnswer' && a.yes;
        await this.checkpoint({
          kind: 'awaiting-result',
          ...(v ? { victory: v } : {}),
          recruitAccepted: summary.recruitAccepted,
        });
        if (summary.recruitAccepted) {
          playSfx('recruit');
          this.hud.set({ result: null });
          await this.say(t('battle.recruitSuccess', { name: s.enemy.name }), 'wait');
        }
      }
    } else if (outcome === 'defeat') {
      const goldLost = persist
        ? battleDefeatGoldLoss(this.syncGame().player.gold, this.content.settings.defeatGoldLossRate)
        : 0;
      this.hud.set({
        menu: 'none',
        message: null,
        result: defeatResultView(goldLost),
      });
      await this.waitFor((x) => x.t === 'resultClose');
    }

    if (!persist) {
      const snapshot = this.resumeSnapshot;
      if (!snapshot) throw new Error('戦闘snapshotが見つかりません');
      this.gs = await this.resumeRuntime.discard(snapshot.battleId);
      this.resumeSnapshot = this.gs.battle.active;
      this.registry.set('game', this.gs);
      await this.leave(outcome, 0);
      return;
    }

    const snapshot = this.resumeSnapshot;
    if (!snapshot) throw new Error('戦闘snapshotが見つかりません');
    const dexPage = prepareNewDexCelebration(outcome, summary.enemyRefId, this.syncGame(), this.content);
    const decision = await this.resumeRuntime.settle(
      snapshot.battleId,
      snapshot.sequence,
      summary,
      this.content,
    );
    if (!decision.result) throw new Error('戦闘結果を確定できませんでした');
    this.gs = decision.state;
    this.resumeSnapshot = decision.state.battle.active;
    const talismanId = capturedTalismanId(s);
    const talisman = talismanId ? this.content.items.get(talismanId) : undefined;
    if (decision.settlement && talisman) {
      this.hud.set({
        menu: 'none',
        message: null,
        cursor: 0,
        result: {
          ...defeatResultView(0),
          kind: 'recruited',
          capturedTalisman: {
            id: talisman.id,
            name: talisman.name,
            icon: itemIconUrl(talisman),
            monsterName: s.enemy.name,
            monsterArt: monsterMenuArtUrl(this.enemyDef),
          },
        },
      });
      await this.waitFor((intent) => intent.t === 'resultClose');
      this.hud.set({ result: null });
    }
    if (decision.settlement && dexPage && decision.state.dex.monsters.includes(summary.enemyRefId)) {
      playSfx('discover');
      await this.hudFlow.showDex(s.enemy.name, t('battle.dexRegistered'), dexPage);
    }
    if (decision.settlement) await this.announceSettlement(decision.settlement);
    await this.leave(decision.result.outcome, decision.result.goldLost);
  }

  /** バトル後の成長と、仲間のバッグ格納・預かりを知らせる。 */
  private async announceSettlement(settled: BattleSettlement): Promise<void> {
    const say = async (text: string) => {
      this.hud.set({ result: null });
      await this.say(text, 'wait');
    };
    if (settled.level.after > settled.level.before) {
      playSfx('discover');
      await say(t('battle.levelUp', { name: settled.state.player.name, lv: settled.level.after }));
      if (settled.level.bagGrew) await say(t('battle.bagGrew', { n: settled.level.bagCapacity }));
    }
    for (const levelUp of settled.monsterLevelUps) {
      const owned = settled.state.party.owned.find((monster) => monster.uid === levelUp.uid);
      const name = owned
        ? owned.nickname || this.content.monsters.get(owned.monsterId)?.name || owned.monsterId
        : levelUp.uid;
      await say(t('battle.monsterLevelUp', { name, lv: levelUp.after }));
    }
    if (settled.recruitStored) await say(t('battle.recruitStored', { name: this.state.enemy.name }));
  }

  /** 長い戦闘中にタイマーなどが更新した最新の GameState を取り込む。 */
  private syncGame(): GameState {
    this.gs = (this.registry.get('game') as GameState | undefined) ?? this.gs;
    return this.gs;
  }

  private async leave(outcome: BattleEndPayload['outcome'], goldLost: number): Promise<void> {
    this.hud.set({ result: null, message: null, menu: 'none', question: null, turn: null });
    this.cameras.main.fadeOut(280, 0, 0, 0);
    await this.wait(300);
    this.scene.stop();
    this.game.events.emit('battle:end', {
      encounterId: this.opts.encounterId,
      result: { outcome, goldLost },
    } satisfies BattleEndEvent);
  }
}
