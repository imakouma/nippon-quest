import { preloadRoadmapCovers } from './ui/field/roadmapCoverArt';
import Phaser from 'phaser';
import './questions/renderers/shared/questions.css';
import { BootScene } from './scenes/entries/boot';
import { TitleScene } from './scenes/entries/title';
import { ensureGameplayScenes, prepareResumeScenes } from './scenes/gameplayLoader';
import { isModuleLoadError } from './shared/moduleLoadError';
import { attachOverlay, STAGE_H, STAGE_W } from './ui/overlay';
import { createNewGame, INITIAL_FIELD_MAP, type NewGameOptions } from './core/state/newGame';
import {
  clearStaleChunkReloadChance,
  initializeSaveAccount,
  load,
  loadSaveMigrations,
  save,
  storeStartupRetryAction,
  takeStaleChunkReloadChance,
  takeStartupRetryAction,
  type SlotId,
  type StartupRetryAction,
} from './core/state/save';
import { accountSession } from './core/state/accountSession';
import { AutosaveCoordinator } from './core/state/autosave';
import { barberPreview, equipmentPreview, isOrchardPreview } from './scenes/battle/orchardSelection';
import { GROUNDS } from './core/world/ground';
import { resumeGameAudio, setSfxVolume } from './ui/sfx';
import { music } from './ui/bgm';
import { bundledFetchReader, loadContent, type ContentIndex } from './core/content/loader';
import type { QuestionBank } from './questions/engine/bank';
import { isLocalDevelopmentUrl } from './core/localDevelopment';
import { setDictionary, t } from './ui/i18n';
import { recordPlayInterval } from './core/state/playTime';
import { normalizeLevelCaps } from './core/state/levelCaps';
import { BOOTSTRAP_JA } from './ui/bootstrapI18n';
import { enableMobileFullscreen, registerAppServiceWorker } from './ui/mobileAppShell';
import { showLearningRewardNotice, type LearningRewardNotice } from './ui/learningRewardNotice';
import { ENCLAVES } from '../scripts/data/prefectures';
import { prepareResumeGame } from './scenes/overworld/fieldMapCatalog';
import { prepareStartupMaps } from './scenes/overworld/startupMaps';
import { GAME_PERSISTENCE_PORT_KEY, type GamePersistencePort } from './core/state/persistence';

performance.mark('nq:module-ready');
if (performance.getEntriesByName('nq:boot-start', 'mark').length)
  performance.measure('nq:module-load', 'nq:boot-start', 'nq:module-ready');

// 通常辞書を読み込めない起動失敗でも、再試行画面だけは日本語で表示する。
setDictionary(BOOTSTRAP_JA);
enableMobileFullscreen();
registerAppServiceWorker();

/** デバッグ起動で初期設定画面を通らない場合の既定値。 */
const DEV_NEW_GAME = { name: 'ハル', grade: 1 } as const;

/**
 * ?debug=battle[&enemy=<monsterId>][&lv=<n>][&zone=dungeon][&ground=beach][&battleView=3d]
 * でタイトルを飛ばしてすぐバトル（確認・E2E 用）。battleView=3d はセーブを変更しない体験戦を開く。
 * ground は フィールドの 地面（src/core/world/ground.ts）ごとの 背景を 見る ため
 */
const params = new URLSearchParams(location.search);
/**
 * ?grade=<1〜6> で「はじめから」の学年（出題の学年と漢字表示レベル）を決める。学年の設定画面ができるまでの確認用。
 * 漢字表示レベルより上の学年の漢字は、ルビではなく ひらがなで出る（src/ui/ruby.ts）
 */
const grade = Math.min(6, Math.max(1, Math.round(Number(params.get('grade')) || 1))) as Parameters<
  typeof createNewGame
>[0]['grade'];
const debugBattle =
  params.get('debug') === 'battle'
    ? {
        enemyId: params.get('enemy') ?? 'aomori-ringoron',
        level: Math.max(1, Number(params.get('lv')) || 1),
        zone: params.get('zone') === 'dungeon' ? ('dungeon' as const) : undefined,
        ground: GROUNDS.find((g) => g === params.get('ground')),
        forceRecruitOffer: params.get('recruit') === '1',
      }
    : null;

// The 3D practice battle uses the real battle scene without replacing the player's save.
const orchardPreview = isOrchardPreview(new URL(location.href));
const barberLook = barberPreview(new URL(location.href));
const tryingGear = equipmentPreview(new URL(location.href));
const tryingLook = barberLook || tryingGear;

const gameRoot = document.getElementById('game-root')!;
const uiLayer = document.getElementById('ui-layer')!;
function reloadForRetry(action: StartupRetryAction): void {
  if (!tryingLook) storeStartupRetryAction(action);
  location.reload();
}

/** 再ビルドで古いハッシュ付き JS が消えた場合だけ、一度だけ最新版へ自動更新する。 */
function reloadStaleChunkOnce(error: unknown, retry: () => void): boolean {
  if (!isModuleLoadError(error)) return false;
  if (!takeStaleChunkReloadChance()) return false;
  retry();
  return true;
}

const loading = document.createElement('div');
loading.className = 'nq-loading';
loading.innerHTML =
  '<div class="nq-loading-label">よみこみちゅう…</div><div class="nq-loading-bar"><div></div></div>';
uiLayer.append(loading);

function showLoading(label: string): void {
  const text = loading.querySelector<HTMLDivElement>('.nq-loading-label');
  const bar = loading.querySelector<HTMLDivElement>('.nq-loading-bar > div');
  if (text) text.textContent = label;
  if (bar) bar.style.width = '100%';
  if (!loading.isConnected) uiLayer.append(loading);
}

function hideLoading(): void {
  loading.remove();
}

function showOrientationNotice(): void {
  const notice = document.createElement('aside');
  notice.id = 'nq-orientation-notice';
  notice.setAttribute('role', 'status');
  notice.setAttribute('aria-label', t('ui.turnScreen'));

  const icon = document.createElement('span');
  icon.className = 'nq-orientation-icon';
  icon.setAttribute('aria-hidden', 'true');
  icon.textContent = '↻ ▭';

  const message = document.createElement('p');
  message.textContent = t('ui.turnScreen');
  notice.append(icon, message);
  document.body.append(notice);
}

let errorBox: HTMLElement | null = null;

function clearError(): void {
  errorBox?.remove();
  errorBox = null;
}

function showError(messageText: string, retry: () => void): void {
  hideLoading();
  clearError();
  const box = document.createElement('section');
  box.className = 'nq-error';
  const message = document.createElement('p');
  message.textContent = messageText;
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'nq-btn nq-error-retry';
  button.textContent = t('ui.retry');
  button.addEventListener('click', () => {
    clearError();
    retry();
  });
  box.append(message, button);
  errorBox = box;
  uiLayer.append(box);
}

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: gameRoot,
  // 縦長PCで16:9のキャンバス外に広がったフィールドでも長押し移動を受け取る。
  input: { mouse: { target: gameRoot } },
  width: STAGE_W,
  height: STAGE_H,
  backgroundColor: '#0b0d16',
  antialias: true,
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  physics: { default: 'arcade', arcade: { gravity: { x: 0, y: 0 }, debug: false } },
  scene: [BootScene, TitleScene],
});

attachOverlay(gameRoot, uiLayer, (width, height) => {
  if (game.isBooted) game.scale.setParentSize(width, height);
});
document.getElementById('nq-startup')?.remove();

game.events.on('boot:progress', (v: number) => {
  const bar = loading.querySelector<HTMLDivElement>('.nq-loading-bar > div');
  if (bar) bar.style.width = `${Math.round(v * 100)}%`;
});
game.events.on('boot:stage', (text: string) => {
  const label = loading.querySelector<HTMLDivElement>('.nq-loading-label');
  if (label) label.textContent = text;
});
game.events.on('boot:done', () => {
  hideLoading();
  showOrientationNotice();
  if (tryingLook) return;
  try {
    const action = takeStartupRetryAction();
    if (!action) return;
    // BootScene がこのイベントの直後に TitleScene を開始するため、次のタスクで再開する。
    setTimeout(() => {
      void initializeSaveAccount()
        .then(() => {
          const session = accountSession();
          if (session.blocked || (action.owner ?? null) !== (session.saves?.owner ?? null)) return;
          if (action.type === 'start') game.events.emit('title:start', action.options, action.slot);
          else if (action.type === 'continue') game.events.emit('title:continue', action.slot);
        })
        .catch(() => undefined);
    });
  } catch (error) {
    console.warn('[startup] 再試行情報を復元できませんでした', error);
  }
});
game.events.on('boot:error', (e: unknown) => {
  console.error('[boot] よみこみに失敗しました', e);
  showError(t('ui.loadError'), () => location.reload());
});
let activeSlot: SlotId = 1;
const autosave = new AutosaveCoordinator(orchardPreview || tryingLook ? () => Promise.resolve() : save);
let explicitGameCommit = false;
const gamePersistence: GamePersistencePort = {
  async commit(state) {
    explicitGameCommit = true;
    try {
      game.registry.set('game', state);
    } finally {
      explicitGameCommit = false;
    }
    await persistGameState('戦闘状態の保存', activeSlot, state);
  },
};
game.registry.set(GAME_PERSISTENCE_PORT_KEY, gamePersistence);
function reportSaveFailure(context: string, error: unknown, slot: SlotId): void {
  console.error(`[save] ${context}に失敗しました`, error);
  showError(t('ui.saveError'), () => {
    void autosave.retryFailed(slot).catch((nextError) => reportSaveFailure(context, nextError, slot));
  });
}

/** Sceneの安全境界は保存成功まで先へ進めず、同じstateを利用者の操作で再試行する。 */
async function persistGameState(
  context: string,
  slot: SlotId,
  state: Parameters<typeof save>[1],
): Promise<void> {
  try {
    await autosave.request(slot, state);
  } catch (error) {
    console.error(`[save] ${context}に失敗しました`, error);
    await new Promise<void>((resolve) => {
      showError(t('ui.saveError'), () => {
        const latest = (game.registry.get('game') as Parameters<typeof save>[1] | undefined) ?? state;
        void persistGameState(context, slot, latest).then(resolve);
      });
    });
  }
}
let contentPromise: Promise<ContentIndex> | undefined;
function ensureContent(): Promise<ContentIndex> {
  const loaded = game.registry.get('content') as ContentIndex | undefined;
  if (loaded) return Promise.resolve(loaded);
  if (contentPromise) return contentPromise;
  performance.mark('nq:content-load-start');
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  const read = bundledFetchReader(`${base}/content`);
  const pending = loadContent(read)
    .then((content) => {
      game.registry.set('content', content);
      game.registry.set('questionFiles', content.questionFiles);
      game.registry.set('questionFilesByGrade', content.questionFilesByGrade);
      performance.mark('nq:content-ready');
      performance.measure('nq:content-load', 'nq:content-load-start', 'nq:content-ready');
      return content;
    })
    .catch((error) => {
      if (contentPromise === pending) contentPromise = undefined;
      throw error;
    });
  contentPromise = pending;
  return pending;
}
let bankPromise: { grade: NewGameOptions['grade']; promise: Promise<QuestionBank> } | undefined;
function readGradeQuestions(grade: NewGameOptions['grade']) {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  return bundledFetchReader(`${base}/content`, `questions-g${grade}-bundle.json`);
}

let firstMapPreparation: Promise<void> | undefined;
let preparedGrade:
  { grade: NewGameOptions['grade']; read: ReturnType<typeof readGradeQuestions> } | undefined;
game.events.on('title:prepare-start', (grade: NewGameOptions['grade']) => {
  // The grade is final, so its bundle can load during the title transition.
  preparedGrade = { grade, read: readGradeQuestions(grade) };
  firstMapPreparation ??= prepareStartupMaps(game.cache, INITIAL_FIELD_MAP);
  void ensureGameplayScenes(game).catch(() => undefined);
});

async function loadQuestionBank(
  grade: NewGameOptions['grade'],
  read = readGradeQuestions(grade),
): Promise<QuestionBank> {
  const [content, { QuestionBank }] = await Promise.all([ensureContent(), import('./questions/engine/bank')]);
  const files = content.questionFilesByGrade?.[String(grade)] ?? [];
  const { bank, report } = await QuestionBank.load(files, read);
  if (report.skipped.length) console.warn('[questions] 読み込めなかった問題:', report.skipped);
  if (report.omitted)
    console.warn(`[questions] 表示材料が足りない旧問題を ${report.omitted} 件 除外しました`);
  return bank;
}

function ensureQuestionBank(grade: NewGameOptions['grade']): Promise<QuestionBank> {
  const loadedGrade = game.registry.get('bankGrade') as NewGameOptions['grade'] | undefined;
  if (loadedGrade === grade && game.registry.get('bank'))
    return Promise.resolve(game.registry.get('bank') as QuestionBank);
  if (bankPromise?.grade === grade) return bankPromise.promise;
  const read = preparedGrade?.grade === grade ? preparedGrade.read : readGradeQuestions(grade);
  preparedGrade = undefined;
  const promise = loadQuestionBank(grade, read).then((bank) => {
    game.registry.set('bank', bank);
    game.registry.set('bankGrade', grade);
    return bank;
  });
  bankPromise = { grade, promise };
  return promise.catch((error) => {
    if (bankPromise?.promise === promise) bankPromise = undefined;
    throw error;
  });
}

game.registry.set('ensureQuestionBank', ensureQuestionBank);

let advancedPracticeBank: Promise<QuestionBank> | undefined;
game.registry.set('loadAdvancedPracticeBank', () => {
  if (game.registry.get('bankGrade') === 6) return Promise.resolve(game.registry.get('bank') as QuestionBank);
  advancedPracticeBank ??= loadQuestionBank(6).catch((error) => {
    advancedPracticeBank = undefined;
    throw error;
  });
  return advancedPracticeBank;
});

game.events.on('title:ready', (checked: Promise<void>) => {
  if (tryingLook) {
    document.title =
      t(debugBattle ? 'cmd.attack' : 'field.kindField') +
      '｜' +
      t(tryingGear ? 'menu.equip' : 'field.roleBarber');
    if (!debugBattle) setTimeout(() => game.events.emit('title:start'), 0);
  }
  performance.mark('nq:title-ready');
  performance.measure('nq:title-ready-time', 'nq:boot-start', 'nq:title-ready');
  // タイトルの操作が可能になってから教材を先読みし、セーブ確認と競合させない。
  if (import.meta.env.PROD) void checked.then(ensureContent).catch(() => undefined);
});

let titleAction: Promise<void> | null = null;

function runTitleAction(label: string, action: () => Promise<void>, retry: () => void): void {
  if (titleAction) return;
  clearError();
  showLoading(label);
  titleAction = initializeSaveAccount()
    .then(async () => {
      if (accountSession().blocked) {
        hideLoading();
        return;
      }
      await action();
    })
    .then(clearStaleChunkReloadChance)
    .catch((error) => {
      if (!reloadStaleChunkOnce(error, retry)) {
        console.error(`[startup] ${label}で失敗しました`, error);
        showError(t('ui.loadError'), retry);
      }
    })
    .finally(() => {
      titleAction = null;
    });
}

function startField(data: object): void {
  const field = game.scene.getScene('Overworld');
  field.sys.events.once(Phaser.Scenes.Events.CREATE, () => {
    performance.mark('nq:gameplay-ready');
    hideLoading();
    preloadRoadmapCovers();
  });
  game.scene.stop('Title');
  game.scene.start('Overworld', data);
}

game.events.on('title:start', async (options?: NewGameOptions, slot: SlotId = 1) => {
  const selectedOptions = options ?? { ...DEV_NEW_GAME, grade };
  const retry = () => reloadForRetry({ type: 'start', options: selectedOptions, slot });
  runTitleAction(
    'もんだいを よみこんでいるよ…',
    async () => {
      const [content] = await Promise.all([
        ensureContent(),
        ensureGameplayScenes(game),
        firstMapPreparation ?? prepareStartupMaps(game.cache, INITIAL_FIELD_MAP),
        ensureQuestionBank(selectedOptions.grade),
      ]);
      firstMapPreparation = undefined;
      activeSlot = slot;
      let next = createNewGame(selectedOptions, Date.now(), content.settings.levelCaps.heroInitial);
      if (barberLook) {
        next.player.appearance = { ...barberLook };
        next.progress.counters['story.prologue'] = 1;
      }
      if (tryingGear) {
        const { previewEquipment } = await import('./scenes/battle/orchardPreview');
        next = previewEquipment(next, content, params.get('gear'));
      }
      if (orchardPreview && debugBattle) {
        const { previewParty } = await import('./scenes/battle/orchardPreview');
        if (params.get('party') === 'aomori') next = previewParty(next, content);
        const { mountOrchardPicker } = await import('./scenes/battle/orchardPicker');
        const afterBattle = mountOrchardPicker(uiLayer, content, debugBattle);
        if (afterBattle) game.events.once('battle:end', afterBattle);
      }
      setSfxVolume(next.settings.seVolume);
      game.registry.remove('adventureGoal');
      game.registry.set('game', next);
      // 新規開始直後に再読み込みしても続きから遊べるよう、初回保存の成功を待つ。
      await persistGameState('はじめのセーブ', slot, next);
      startField({
        mapKey: next.progress.currentMap,
        spawnName: 'spawn',
        debugBattle,
      });
    },
    retry,
  );
});

game.events.on('title:prepare-continue', () => {
  // 一覧ではスロット共通のコードだけを準備する。失敗時は選択後の通常の読込で扱う。
  void prepareResumeScenes(game).catch(() => undefined);
  void loadSaveMigrations().catch(() => undefined);
});

game.events.on('title:continue', async (slot: SlotId = 1) => {
  const retry = () => reloadForRetry({ type: 'continue', slot });
  runTitleAction(
    'セーブと もんだいを よみこんでいるよ…',
    async () => {
      const loaded = await load(slot);
      if (!loaded) {
        hideLoading();
        const title = game.scene.getScene('Title');
        if (title instanceof TitleScene && title.scene.isActive()) title.refreshSaveMenu();
        return;
      }
      const [resume] = await Promise.all([
        ensureContent().then(async (content) => {
          const normalized = normalizeLevelCaps(
            loaded,
            content.monsters,
            content.settings.levelCaps.heroInitial,
          );
          const resume = prepareResumeGame(normalized, content.areas, ENCLAVES);
          await prepareStartupMaps(game.cache, resume.mapKey, content.areas);
          return resume;
        }),
        prepareResumeScenes(game),
        ensureQuestionBank(loaded.learning.grade),
      ]);
      const saved = resume.game;
      activeSlot = slot;
      setSfxVolume(saved.settings.seVolume);
      game.registry.remove('adventureGoal');
      game.registry.set('game', saved);
      void autosave.request(slot, saved).catch((error) => reportSaveFailure('移行後のセーブ', error, slot));
      // 同じ場所での再開は到着演出を繰り返さず、最初の一歩からハルを見せる。
      if (!resume.usedFallback) game.registry.set('lastPlaceTitle', resume.mapKey);
      startField({
        transitionRequest: {
          targetMap: resume.mapKey,
          ...(resume.usedFallback ? { spawnName: 'spawn' } : {}),
          reason: 'script',
        },
      });
    },
    retry,
  );
});

// GameState が更新されるたび、選択中のスロットへ自動保存する。
game.registry.events.on('changedata-game', (_parent: unknown, value: unknown) => {
  const state = value as Parameters<typeof save>[1];
  setSfxVolume(state.settings.seVolume);
  if (explicitGameCommit) return;
  const slot = activeSlot;
  void autosave.request(slot, state).catch((error) => reportSaveFailure('オートセーブ', error, slot));
});

// 問題への解答は戦闘・イベントの完了を待たず、その場で保存する。
// タブ終了や例外が直後に起きても、学習履歴を失わないための専用経路。
window.addEventListener('nq:learning-changed', (event) => {
  const state = (event as CustomEvent<Parameters<typeof save>[1]>).detail;
  const slot = activeSlot;
  void autosave.request(slot, state).catch((error) => reportSaveFailure('学習履歴の保存', error, slot));
});
window.addEventListener('nq:learning-reward', (event) => {
  showLearningRewardNotice(uiLayer, (event as CustomEvent<LearningRewardNotice>).detail);
});

// 実際に表示していた時間を日別に記録する。非表示中の時間は数えない。
let visiblePlayStartedAt: number | null = null;
game.registry.events.on('setdata', (_parent: unknown, key: string) => {
  if (key === 'game' && document.visibilityState === 'visible') visiblePlayStartedAt ??= Date.now();
});
const flushVisiblePlayTime = () => {
  if (visiblePlayStartedAt === null) return;
  const now = Date.now();
  const startedAt = visiblePlayStartedAt;
  const seconds = Math.floor((now - startedAt) / 1_000);
  if (seconds <= 0) return;
  visiblePlayStartedAt += seconds * 1_000;
  const current = game.registry.get('game') as Parameters<typeof save>[1] | undefined;
  if (!current) return;
  game.registry.set('game', recordPlayInterval(current, startedAt, seconds, now));
};
setInterval(flushVisiblePlayTime, 60_000);
let inBackground = false;
let windowFocused = document.hasFocus();
let anotherPagePlaying = false;
let savesReady = false;
let hasMusicInput = false;
const musicChannel = typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel('nq:bgm');
// 自動フォーカスや起動中のタップだけでは音源を開かない。待機中の選曲は最後の一曲だけ再生する。
const syncMusicFocus = () =>
  music.setSuspended(!savesReady || !hasMusicInput || inBackground || !windowFocused || anotherPagePlaying);
game.events.once('title:saves-ready', () => {
  savesReady = true;
  syncMusicFocus();
});
const claimMusicFocus = () => {
  if (document.visibilityState !== 'visible' || inBackground) return;
  windowFocused = true;
  anotherPagePlaying = false;
  musicChannel?.postMessage('claim');
  syncMusicFocus();
};
musicChannel?.addEventListener('message', ({ data }) => {
  if (data !== 'claim') return;
  anotherPagePlaying = true;
  syncMusicFocus();
});
window.addEventListener('blur', () => {
  windowFocused = false;
  syncMusicFocus();
});
window.addEventListener('focus', claimMusicFocus);
const onMusicInput = () => {
  hasMusicInput = true;
  resumeGameAudio();
  claimMusicFocus();
};
window.addEventListener('pointerup', onMusicInput, { capture: true });
window.addEventListener('keydown', onMusicInput, { capture: true });
const enterBackground = () => {
  if (inBackground) return;
  inBackground = true;
  syncMusicFocus();
  game.pause();
  flushVisiblePlayTime();
  visiblePlayStartedAt = null;
  const state = game.registry.get('game') as Parameters<typeof save>[1] | undefined;
  if (!state) return;
  const slot = activeSlot;
  void autosave
    .request(slot, state)
    .catch((error) => reportSaveFailure('バックグラウンド移行時のセーブ', error, slot));
};
const syncPageVisibility = () => {
  if (document.visibilityState !== 'visible') {
    enterBackground();
  } else if (inBackground) {
    inBackground = false;
    visiblePlayStartedAt = game.registry.get('game') ? Date.now() : null;
    game.resume();
    if (document.hasFocus()) claimMusicFocus();
    else syncMusicFocus();
  }
};
document.addEventListener('visibilitychange', syncPageVisibility);
window.addEventListener('pagehide', enterBackground);
window.addEventListener('pageshow', syncPageVisibility);
syncPageVisibility();
if (windowFocused) claimMusicFocus();
else syncMusicFocus();

// 開発サーバーとローカル preview だけ、コンソールや E2E からゲーム内部を確認できるようにする。
// 公開サイトでは本番ビルドかどうかにかかわらず露出させない。
if (isLocalDevelopmentUrl(new URL(location.href), import.meta.env.DEV) || import.meta.env.VITE_E2E === '1') {
  (window as unknown as { __nq?: Phaser.Game }).__nq = game;
}

export { game };
