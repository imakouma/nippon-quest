import { applyImportedGame, loadQuestionGrade } from './overworld/parentSave';
import { attachAomoriView } from './overworld/attachAomoriView';
import { aomoriKagurabiPhase } from '../core/progression/aomoriKagurabi';
import {
  aomoriChapterAfter,
  aomoriChapterBefore,
  aomoriGateOverride,
  aomoriStoryActive,
  AOMORI_FINAL_BATTLE,
  registerAomoriStorySign,
  aomoriFinalBattleLines,
  visitAomoriStoryPlace,
  aomoriFestivalBattle,
  presentAomoriFestivalNight,
} from './overworld/aomoriChapter';
import { aomoriPlaza, applyAomoriEncounter, aomoriNickname } from './overworld/aomoriPlaza';
import {
  aomoriTemporaryDeparture,
  presentAomoriTemporaryDeparture,
  aomoriRescueAt,
  preloadAomoriRescueVisuals,
} from './overworld/aomoriRescueRoute';
import {
  prepareRegionStoryBattle,
  settleRegionStoryBattle,
  finishRegionStoryBattle,
  resumeRegionStoryBattle,
} from './overworld/regionStoryBattle';
import {
  aomoriPlazaPending,
  aomoriMusubiPending,
  AOMORI_MUSUBI_WILD,
} from '../core/progression/aomoriKodamaru';
import type {
  OverworldSceneData,
  DebugBattle,
  TiledProperty,
  TiledObject,
  BaseMap,
  RootName,
  FieldTrigger,
  Chest,
  MidBoss,
  RegionGate,
  RegionBoss,
  Sign,
} from './overworld/sceneTypes';
import { HERO_DETAIL_W, HERO_DETAIL_H, heroDetailSheet, heroWalkArtUrl } from '../rendering/heroHighDetail';
import { createBossMarker, preloadRegionBossVisuals } from './overworld/bossMarker';
/** フィールド・町・ダンジョン・離島をマス移動で調停する Scene。 */
import Phaser from 'phaser';
import { isLocalDevelopmentUrl } from '../core/localDevelopment';
import { h, render, type ComponentChild } from 'preact';
import type { ContentIndex } from '../core/content/loader';
import type { Area, AreaEvent, Item, Monster, Motif, Region } from '../core/content/schemas';
import { makeMonster } from '../core/battle/factory';
import { encounterLevel, enemyScalingLevel, heroFromGameState } from '../core/battle/setup';
import { zoneForMap } from '../core/encounter/contentAdapter';
import {
  beginEncounterCooldown,
  createEncounterPolicyState,
  type EncounterPolicyState,
} from '../core/encounter/policy';
import { groundOfTile, type Ground } from '../core/world/ground';
import type { LocomotionEvent } from '../core/world/playerLocomotion';
import {
  canTraverseElevation,
  elevationAt,
  terrainElevationFromObjects,
  type TerrainElevation,
} from '../core/world/terrainElevation';
import { evolutionOf } from '../core/progression/evolution';
import { normalizeHeroLoadout, showHeroSkillEditor } from './overworld/heroSkillEditor';
import { showSettings } from './overworld/settingsMenu';
import {
  activeEquipment,
  adjacencyBonus,
  bagContext,
  bagMonsterUids,
  bagUsage,
  evolveRoom,
  equipmentUnlocked,
  moveBagThing,
  monsterCost,
  monsterSize,
  nextSlotLevel,
  putEquip,
  removeFromRoster,
  setLeader,
  toggleBattleItem,
} from '../core/progression/bag';
import { heroLevel, syncHeroLevel } from '../core/progression/battleResult';
import { EQUIP_SLOTS, isEquip, unequip, useItem } from '../core/progression/inventory';
import {
  acceptMission,
  completeMission,
  craft,
  DEX_STEP,
  evaluateDexClerk,
  giftKey,
  knownRecipes,
  missionsFor,
  missionStatus,
  shopStock,
  buyItem,
  sellItem,
  villagerGift,
} from '../core/progression/town';
import { openReviewExchange } from './overworld/reviewExchange';
import { GAME_PERSISTENCE_PORT_KEY, type GamePersistencePort } from '../core/state/persistence';
import { recordMusubiDamaPurchase } from '../core/progression/musubiDamaOnboarding';
import { markDone, applyReward, rewardAreaBoss, rewardMarkedBoss } from '../core/progression/eventReward';
import {
  allRegionBossesDefeated,
  areaBossFlag,
  lastBossFlag,
  midBossFlag,
  motifStamp,
  regionBossDefeated,
} from '../core/progression/route';
import { developerTravelActive, toggleDeveloperTravel } from '../core/progression/developerTravel';
import { canChallengeIslandBoss, rewardIslandBoss } from '../core/progression/island';
import { specialtyTreasureGain } from '../core/progression/specialty';
import { applyArenaVictory, arenaPrize, arenaVictoryXp } from '../core/progression/arena';
import { createRng, freshSeed, type Rng } from '../core/rng';
import type { GameState } from '../core/state/schema';
import type { QuestionBank } from '../questions/engine';
import { ENCLAVES } from '../core/content/enclaves';
import type { DialogueLine } from '../ui/dialogue';
import { AreaMapOverlay, type AreaMapView } from '../ui/field/AreaMap';
import type { RegionMiniView } from '../ui/field/RegionMiniMap';
import { AreaTitle, FieldHud, LandmarkCutin } from '../ui/field/FieldUi';
import { BagOverlay, type BagThing } from '../ui/field/BagOverlay';
import { bagCells } from '../ui/field/bagLayout';
import { saveFromFieldMenu } from './overworld/manualSave';
import { MenuOverlay, type MenuEntry, type MenuTab } from '../ui/field/MenuOverlay';
import type { RoadmapViewModel } from '../shared/menuModel';
import { ParentOverlay } from '../ui/field/ParentOverlay';
import { unavailableDeveloperSceneRecovery } from './overworld/developerScene';
import { accessibleLastInn, persistOverworldLocation } from './overworld/locationPersistence';
import { WorldMapOverlay, type MapRegionInfo, type WorldMapData } from '../ui/field/WorldMapOverlay';
import { t, tOpt } from '../ui/i18n';
import { createSpeaker } from '../ui/overlay';
import { stripRuby } from '../ui/ruby';
import { playSfx } from '../ui/sfx';
import { heroKey, heroLook, walkFrame, type Dir } from '../rendering/characters';
import { itemIconUrl } from '../rendering/itemIcons';
import { giveMeisan, meisanEarned } from '../core/progression/meisan';
import { motifArtUrl } from '../rendering/motifArt';
import { monsterMenuArtUrl } from '../rendering/menuArt';
import { addSheet } from '../rendering/sheet';
import type { BattleEndEvent, BattleLaunchData, BattleSceneData } from './battle/contracts';
import { preloadOrchardBattle } from './battle/orchardConnection';
import { preloadMapEncounterImages, prepareEncounterImages } from './battle/preloadMonsterImages';
import { buildFieldTextures } from '../rendering/overworld/fieldArt';
import {
  attachPlayerContactEffects,
  type PlayerContactEffects,
} from '../rendering/overworld/playerContactEffects';
import {
  areaMapView,
  mapPlaces,
  mapBaseFromTiled,
  mapEntranceTile,
  parseRegionPartition,
  regionMiniMapView,
  visitedAreaIds,
  worldMapArea,
  worldMapRegionViews,
  worldMapFieldPosition,
  type MapPlace,
  type TiledMapSource,
} from './overworld/mapModels';
import { buildRuntimeRoadmapViewModel } from './overworld/roadmap';
import { runRoadmapPractice } from './overworld/roadmapPractice';
import { menuParty } from './overworld/menuParty';
import { adjacencyBonusText, buildMenuView, menuTabs, motifKindLabelKey } from './overworld/menuEntries';
import { chooseArenaRival } from './overworld/arenaFlow';
import { missionRows, shopPurchaseBlockLabel, shopRows, smithRows } from './overworld/townMenuViews';
import { presentTownMenu, type TownMenuAction, type TownMenuViewFactory } from './overworld/townMenuFlow';
import { openBarberFlow } from './overworld/barberFlow';
import { commitInnStay, runInnTalk } from './overworld/innFlow';
import * as bagItems from './overworld/bagItems';
import { areaIdFromMapKey, mapKind, type MapKind } from './overworld/geography';
import { isTransitionLocked, syncTransitionLocks, transitionLock } from './overworld/transitionLock';
import { mapMusicTrack } from './overworld/music';
import { attachFieldSounds, playFieldFootstep, playEntranceSound } from './overworld/sounds';
import { attachSceneMusic } from './shared/music';
import { openMistakeNotebook, runInnQuizChallenge, runInnReview } from './overworld/openMistakeNotebook';
import { dispatchMapObjects } from './overworld/objectDispatch';
import { storyInterPrefectureLink } from './overworld/interPrefectureSceneFlow';
import { PhaserInterPrefectureController } from './overworld/phaserInterPrefectureController';
import { npcModel, shouldNpcWander, shouldPersistNpcState } from './overworld/npcModel';
import { applyChestReward, chestModel, specialtyChestModel } from './overworld/chestModel';
import {
  regularChestRewardLines,
  itemKindPresentation,
  specialtyRewardLines,
} from './overworld/treasurePresentation';
import { movementDecision } from './overworld/movementDecision';
import { locomotionCommandFromDecision } from './overworld/playerLocomotionAdapter';
import type { PlayerLocomotionController } from './overworld/playerLocomotionController';
import { createHeroActor } from './overworld/heroActor';
import { FieldInputController } from './overworld/fieldInput';
import { attachFieldCamera, type FieldCameraController } from './overworld/fieldCameraController';
import { FieldContextActions } from './overworld/fieldContextActions';
import { createMapLayers } from './overworld/mapLayers';
import { queueFieldMaps, WORLD_MAP_KEY } from './overworld/fieldMaps';
import { addTransitionMarker } from './overworld/transitionMarker';
import { buildStructureArt, structureKey, type StructureKind } from '../rendering/overworld/structureArt';
import { fieldRewardDialogue } from './overworld/eventRewardText';
import { createFieldFlowRuntime, type FieldFlowRuntime } from './overworld/fieldFlowRuntime';
import { askEventQuestion, runAreaEventFlow } from './overworld/eventRuntimePorts';
import { createPhaserMapObjectMovementRunner } from './overworld/phaserMapObjectMovementPorts';
import {
  resolveFieldInteraction,
  type FieldInteractionIntent,
  type FieldPosition,
} from './overworld/fieldInteractionRouter';
import { executeFieldInteractionDecision } from './overworld/fieldInteractionRuntime';
import {
  collectOverworldFieldInteractionCandidates,
  createContextChestFilter,
  availableChests,
  dispatchOverworldFieldInteraction,
  isHarborTransition,
} from './overworld/overworldFieldInteraction';
import { runMapTransition, type MapTransitionRequest } from './overworld/mapTransitionPipeline';
import { createPhaserMapTransitionPorts } from './overworld/phaserMapTransitionPorts';
import { mapTransitionRequestFromSceneData, resolveOverworldMapEntry } from './overworld/mapSceneEntry';
import {
  applyEncounterResultPolicy,
  createEncounterLifecycle,
  resolveEncounterStep,
  type EncounterContext,
  type EncounterLifecycle,
  type EncounterSource,
} from './overworld/encounterLifecycle';
import { createEncounterResultHandlers } from './overworld/encounterResultHandlers';
import { aomoriFirstWild } from './overworld/aomoriOpeningBattle';
import {
  runCompanionRite,
  runOpeningSequence,
  runPendingMusubiDamaInstructions,
} from './overworld/storyFlow';
import { hasStoryCompanion, storyCompanionId } from '../core/progression/storyCompanion';
import {
  areaBossStoryLines,
  islandBossIntroLines,
  islandBossVictoryLines,
  lastBossStoryLines,
  midBossStoryLines,
} from './overworld/chapterMilestones';
import { presentDialogue } from './overworld/dialogueFlow';
import { currentMichiruGuideKeyFromLinks } from './overworld/michiruGuide';
import { playHirosakiBridgePuzzle } from '../ui/cutscene/HirosakiBridgePuzzle';
import { aomoriGuidePoints, resolveQuestGuidance } from './overworld/questGuidance';
import { directionToTile, guidanceMarker } from './overworld/questDirection';
import { journalMapProps, journalOpenProps } from './overworld/adventureJournal';
import type { FieldPartner } from './overworld/fieldPartner';
import { createMichiruFollower, positionMichiruFollower } from './overworld/michiruFollower';
import { MichiruGuidanceController } from './overworld/michiruGuidanceController';
import { fieldPlaceName } from './overworld/placeName';
import { haruDialogue } from './overworld/haruDialogue';
import { advanceWanderingNpcs, isNpcDestinationReserved } from './overworld/npcWander';
import type { WanderingNpc as Npc } from './overworld/npcWander';
import { FieldResumeRuntime } from './overworld/fieldResumeRuntime';
import { createPhaserHarbor } from './overworld/phaserHarbor';
import { addNpcRoleSign, createPhaserNpc } from './overworld/phaserNpc';
import { createPersistedEncounterRuntime } from './overworld/persistedEncounterRuntime';

const TILE = 16;
const STEP_MS = 160;
/** 人物の絵（16×24）の中で、マスの中心にあたる高さ（足もとがマスの下のふちに来る） */
const DELTA: Record<Dir, [number, number]> = { down: [0, 1], left: [-1, 0], right: [1, 0], up: [0, -1] };
const BLOCK_TILE = 3;
const TRIGGER_RADIUS = 1;
/** にほんちずの地図データ（scripts/scaffold-maps.ts が public/worldmap.json に作る）の cache キー */
type HeroLookIndex = GameState['player']['appearance'];
/** 特産品（イベントの無い たべもの・こうげいひん）は ★ 看板ではなく宝箱（scripts/scaffold-maps.ts） */
/** たいせんじょうで かったときの しょうきん（ふつうの ごほうびの ほかに） */

const prop = (obj: TiledObject, name: string): unknown =>
  ((obj.properties ?? []) as TiledProperty[]).find((p) => p.name === name)?.value;
const kana = (ruby: string): string => stripRuby(ruby, 'kana');

export class OverworldScene extends Phaser.Scene {
  private mapKey = 'aomori-field';
  private entryRequest: MapTransitionRequest = { targetMap: 'aomori-field', reason: 'script' };
  private pendingInterPrefectureArrival = false;
  private pendingDebugBattle: DebugBattle | null = null;
  private map!: Phaser.Tilemaps.Tilemap;
  private colLayer: Phaser.Tilemaps.TilemapLayer | null = null;
  private terrainElevation: TerrainElevation = terrainElevationFromObjects(0, 0, TILE);
  private player!: Phaser.GameObjects.Sprite;
  private shadow!: Phaser.GameObjects.Image;
  private michiru!: Phaser.GameObjects.Sprite;
  private michiruGuide!: MichiruGuidanceController;
  private contactEffects!: PlayerContactEffects;
  private fieldCamera!: FieldCameraController;
  private heroTex = '';
  private facing: Dir = 'down';
  private playerLocomotion!: PlayerLocomotionController;
  private fieldInput!: FieldInputController;
  private readonly portraitViewport = window.matchMedia('(orientation: portrait)');
  private fieldActions!: FieldContextActions<Npc, Chest, RegionBoss>;
  readonly rng: Rng = createRng(freshSeed());
  readonly speak = createSpeaker();
  private readonly roots = new Map<RootName, HTMLDivElement>();
  private fieldFlow!: FieldFlowRuntime;
  private readonly fieldResume = new FieldResumeRuntime();
  private encounters!: EncounterLifecycle;
  private encounterSequence = 0;
  private readonly encounterResults = createEncounterResultHandlers(
    {
      lastInn: () => {
        const game = this.gs();
        const content = this.content();
        return game && content ? accessibleLastInn(game, content.world, content.areas) : null;
      },
      currentMap: () => this.mapKey,
      transition: (request, { signal, scope }) => {
        this.checkpointField();
        return runMapTransition(
          request,
          createPhaserMapTransitionPorts(this, () => this.cleanupTransientUi(), scope),
          signal,
        );
      },
      completeArena: (opponentId, won) => this.arenaAfter(opponentId, won),
      completeMidBoss: () => this.midBossDefeated(),
      completeAreaBoss: () => this.areaBossDefeated(),
      completeLastBoss: () => this.lastBossDefeated(),
      completeRegionBoss: async (regionId) => {
        const boss = [...this.regionBosses.values()].find((candidate) => candidate.regionId === regionId);
        if (boss) await this.regionBossDefeated(boss);
        else await resumeRegionStoryBattle(this.plazaField(), this.areaId(), regionId);
      },
      completeIslandBoss: (islandId, flow) => this.islandBossDefeated(islandId, flow.signal),
    },
    TILE,
  );
  // ↓ マップが変わるたびに resetMapState() で作り直す
  busy = false;
  private awaitingPrologue = false;
  private inBattle = false;
  private canWarp = false;
  private waitRelease = false;
  private inputLockUntil = 0;
  private lastInteractionFrame: number | null = null;
  private lastBump = 0;
  private encounterPolicyState: EncounterPolicyState = createEncounterPolicyState();
  private blocked = new Set<number>();
  private transitions = new Map<number, { map: string; spawn: string }>();
  private triggers = new Map<number, FieldTrigger>();
  private insideTrigger: string | null = null;
  private signs = new Map<number, () => Promise<void>>();
  private npcs = new Map<number, Npc>();
  private readonly npcObjects = new Map<string, Npc>();
  private chests = new Map<number, Chest>();
  private midBoss: MidBoss | null = null;
  private readonly interPrefecture = new PhaserInterPrefectureController(this);
  /** 名所エリア（マップの regions：エリアの id と、マスごとの エリアの 文字 a, b, …） */
  private regionIds: string[] = [];
  private regionRows: string[] = [];
  /** いま いる エリア（入ると 名前が 出る） */
  private currentRegion: string | null = null;
  private regionGates = new Map<number, RegionGate>();
  private regionBosses = new Map<number, RegionBoss>();
  private fieldPartner!: FieldPartner;
  /** ダンジョンの おくに いる 県ボス（中ボスと同じ「？」マーク） */
  /** 裏ステージの ラスボス（歴史上の 人物） */
  private lastBoss: MidBoss | null = null;
  /** かぎの かかった 入口（マス → 何で ひらくか。'areaSign' は その県の 県ボスを 倒すと） */
  private lockedGates = new Map<number, string>();
  /** ロック解除時に、入口の暗い色をその場で戻すための画像。 */
  private transitionIcons = new Map<number, Phaser.GameObjects.Image>();
  private areaBoss: MidBoss | null = null;
  /** 右上の 表示に 出している 地面（かわったら かきなおす） */
  private stampIds: string[] = [];
  private baseMap: BaseMap | null = null;

  private get moving(): boolean {
    return this.playerLocomotion?.moving ?? false;
  }

  constructor() {
    super('Overworld');
  }

  init(data?: OverworldSceneData): void {
    this.entryRequest = mapTransitionRequestFromSceneData(data, this.mapKey);
    this.mapKey = this.entryRequest.targetMap;
    this.pendingInterPrefectureArrival = this.entryRequest.interPrefectureArrival ?? false;
    this.pendingDebugBattle = data?.debugBattle ?? null;

    const recovery = unavailableDeveloperSceneRecovery(
      this.gs(),
      this.content()?.world,
      this.devAvailable(),
      TILE,
      Date.now(),
      this.content()?.areas,
    );
    if (recovery) {
      this.registry.set('game', recovery.game);
      this.entryRequest = {
        targetMap: recovery.scene.mapKey,
        spawnName: recovery.scene.spawnName,
        tile: recovery.scene.spawnTile,
        exactSpawn: recovery.scene.exactSpawn,
        reason: 'script',
      };
      this.mapKey = this.entryRequest.targetMap;
      this.pendingInterPrefectureArrival = false;
    }
  }

  preload(): void {
    buildFieldTextures(this);
    const game = this.gs();
    const enemy = this.pendingDebugBattle?.enemyId ?? (game && aomoriFirstWild(this.mapKey, game)?.enemyId);
    preloadMapEncounterImages(this, this.mapKey, this.currentArea(), enemy);
    preloadAomoriRescueVisuals(this, this.content(), this.mapKey);
    if (this.kind() === 'field')
      preloadRegionBossVisuals(this, this.content(), this.areaId(), game, this.devAll());
    queueFieldMaps(this, this.mapKey, this.baseKey(), this.currentArea()?.mapKeys);
  }

  create(): void {
    this.resetMapState();
    attachSceneMusic(this, mapMusicTrack(this.mapKey));
    attachFieldSounds(this);
    this.fieldFlow = createFieldFlowRuntime({
      lockInput: () => {
        this.busy = true;
      },
      releaseInput: () => {
        this.busy = false;
      },
      cleanupTransientUi: () => this.cleanupTransientUi(),
      reportError: (error, reason) => console.error(`[Overworld] field flow failed: ${reason}`, error),
    });
    this.encounters = createEncounterLifecycle({
      flow: this.fieldFlow,
      prepareField: (context) => this.prepareEncounter(context),
      launchBattle: (context) => this.launchEncounter(context),
      restoreField: () => this.restoreEncounter(),
      applyResult: async (context, result, policy, flow) => {
        if (!(await applyAomoriEncounter(this.plazaField(), this.areaId(), context, result.outcome)))
          await applyEncounterResultPolicy(context, policy, this.encounterResults, flow);
      },
    });
    const persistedEncounters = createPersistedEncounterRuntime(this.encounters, this.registry);
    for (const r of ['hud', 'title', 'fx', 'dialogue', 'travel'] as const) this.root(r);

    const onBattleEnd = (event: BattleEndEvent) => void persistedEncounters.finish(event);
    this.game.events.on('battle:end', onBattleEnd);
    // タブが うしろに あると Phaser の カメラの フェードも 時間も 止まり、黒い まくが かかった ままに なる。
    // 画面に もどってきたら 消す（Phaser の タイマーは 止まるので、DOM の イベントで 受ける）
    const onVisible = () => this.clearStuckFade();
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', onVisible);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      const hadFieldFlow = this.fieldFlow.isRunning;
      this.encounters.cancel();
      this.fieldFlow.cancel('scene-shutdown');
      this.game.events.off('battle:end', onBattleEnd);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', onVisible);
      if (!hadFieldFlow) this.cleanupTransientUi();
    });

    const presentedMap = createMapLayers(this, this.mapKey, this.kind(), TILE);
    if (!presentedMap) return;
    [this.map, this.terrainElevation, this.colLayer] = presentedMap;

    const objects = this.map.getObjectLayer('objects');
    this.setupObjects(objects);
    presentedMap[3](this.blocked, this.signs, async (lines) => {
      await this.fieldFlow.run('landmark', () => this.talk(lines));
    });
    this.fieldResume.restorePhaser({
      mapKey: this.mapKey,
      map: this.map,
      objects: objects?.objects ?? [],
      collision: this.colLayer,
      fieldGroundRequired: this.kind() === 'field' || this.kind() === 'enclave',
      progress: this.gs()?.progress,
    });
    const [sx, sy] = this.findSpawn(objects);
    this.createHero(sx, sy);
    this.createMichiru();
    if (this.mapKey === 'aomori-field' && !this.pendingDebugBattle)
      attachAomoriView(
        this,
        this.playerLocomotion,
        TILE,
        () => this.inBattle,
        () => this.gs()?.player.appearance,
      );
    this.contactEffects = attachPlayerContactEffects(this);
    this.fieldActions = new FieldContextActions<Npc, Chest, RegionBoss>({
      playerTile: () => this.playerTile(),
      facing: () => this.facing,
      indexOf: (x, y) => this.idx(x, y),
      isCounter: (x, y) => this.colLayer?.getTileAt(x, y)?.index === BLOCK_TILE,
      phase: () => this.playerLocomotion.phase,
      busy: () => this.busy,
      inBattle: () => this.inBattle,
      inputLocked: () => this.time.now < this.inputLockUntil,
      overlayOwnsInput: () =>
        (['dialogue', 'travel', 'fx'] as const).some(
          (name) => (this.roots.get(name)?.childElementCount ?? 0) > 0,
        ),
      npcs: () => this.npcs,
      chests: () => this.chests,
      signs: () => this.signs,
      midBoss: () => this.midBoss,
      regionBosses: () => this.regionBosses,
      areaBoss: () => this.areaBoss,
      lastBoss: () => this.lastBoss,
      chestUnavailable: this.chestUnavailable,
      activate: () => this.routeFieldInteraction('context-button'),
    });
    this.enterRegion(sx, sy);
    this.insideTrigger = this.triggers.get(this.idx(sx, sy))?.id ?? null;

    const cam = this.cameras.main;
    this.fieldCamera = attachFieldCamera(this, this.playerLocomotion.cameraTarget, this.map);
    // 前の 画面の フェードが のこっていたら 消してから 明るくする
    cam.resetFX();
    cam.fadeIn(250, 0, 0, 0);
    // フェードが 止まった ままでも 黒い まくが のこらないように（window の タイマーは タブが うしろでも 動く）
    const fadeGuard = window.setTimeout(() => this.clearStuckFade(), 800);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => window.clearTimeout(fadeGuard));

    const persistedBattle = this.gs()?.battle.active ?? null;
    this.awaitingPrologue =
      !persistedBattle &&
      !this.pendingDebugBattle &&
      this.mapKey === 'aomori-field' &&
      !this.gs()?.progress.counters['story.prologue'];
    this.game.canvas.dataset.inputReady = this.awaitingPrologue ? 'false' : 'true';
    if (this.awaitingPrologue) this.busy = true;
    this.fieldInput = new FieldInputController(this, {
      canInteract: () => !this.busy && !this.inBattle,
      player: () => this.player,
      movementKeys: () => this.gs()?.settings.movementKeys ?? 'both',
      onInteract: () => this.routeFieldInteraction('interact'),
      onAreaMap: () => this.openAreaMap(),
      onMenu: () => this.routeFieldInteraction('menu'),
    });
    this.time.delayedCall(400, () => (this.canWarp = true));
    this.rememberLocation(sx, sy);
    this.baseMap = this.readBaseMap();
    this.renderHud();
    if (!this.pendingDebugBattle && !persistedBattle) this.showPlaceTitle();
    if (!this.pendingDebugBattle && !persistedBattle)
      this.time.delayedCall(0, () => void this.showPrologue());

    if (persistedBattle && !this.pendingDebugBattle)
      this.time.delayedCall(0, () => void persistedEncounters.resume(persistedBattle));

    const debug = this.pendingDebugBattle;
    if (debug) {
      this.pendingDebugBattle = null;
      const zone = debug.zone ?? zoneForMap(this.mapKey) ?? 'field';
      this.time.delayedCall(300, () =>
        this.startBattle({
          enemyId: debug.enemyId,
          level: debug.level,
          zone,
          ...(debug.ground ? { ground: debug.ground } : {}),
          forceRecruitOffer: debug.forceRecruitOffer,
          presentation: debug.presentation,
        }),
      );
    }
  }
  private resetMapState(): void {
    this.busy = false;
    this.awaitingPrologue = false;
    this.inBattle = false;
    this.canWarp = false;
    this.waitRelease = false;
    this.inputLockUntil = 0;
    this.lastInteractionFrame = null;
    this.encounterPolicyState = createEncounterPolicyState();
    this.blocked = new Set();
    this.transitions = new Map();
    this.triggers = new Map();
    this.insideTrigger = null;
    this.signs = new Map();
    this.npcs = new Map();
    this.npcObjects.clear();
    this.chests = new Map();
    this.midBoss = null;
    this.interPrefecture.reset();
    this.regionIds = [];
    this.regionRows = [];
    this.currentRegion = null;
    this.regionGates = new Map();
    this.regionBosses = new Map();
    this.areaBoss = null;
    this.lastBoss = null;
    this.lockedGates = new Map();
    this.transitionIcons = new Map();
    this.stampIds = [];
    this.baseMap = null;
    this.terrainElevation = terrainElevationFromObjects(0, 0, TILE);
    this.fieldResume.reset();
  }

  // ───────────────────────── 主人公と移動 ─────────────────────────

  private findSpawn(layer: Phaser.Tilemaps.ObjectLayer | null): [number, number] {
    const entry = resolveOverworldMapEntry({
      request: this.entryRequest,
      key: this.mapKey,
      width: this.map.width,
      height: this.map.height,
      objects: layer?.objects ?? [],
      isBlocked: (x, y) => this.isBlocked(x, y),
      terrainAt: (x, y) => this.map.getTileAt(x, y, true, 'background')?.index,
      fieldGroundRequired: this.kind() === 'field' || this.kind() === 'enclave',
      saved: this.gs()?.progress,
    });
    this.facing = entry.facing;
    return [entry.x, entry.y];
  }
  private createHero(tx: number, ty: number): void {
    this.heroTex = this.heroSheet();
    const actor = createHeroActor(this, [tx, ty], this.heroTex, this.facing, {
      elevation: (x, y) => elevationAt(this.terrainElevation, x, y),
      passable: (x, y, px, py) => this.movementDecisionAt([px, py], [x - px, y - py]).kind === 'move',
    });
    ({
      player: this.player,
      shadow: this.shadow,
      locomotion: this.playerLocomotion,
      partner: this.fieldPartner,
    } = actor);
  }
  private createMichiru(): void {
    this.michiruGuide = new MichiruGuidanceController(
      this.map.width,
      this.map.height,
      (x, y, fromX, fromY) => {
        const tile = this.idx(x, y);
        return (
          !this.transitions.has(tile) &&
          !this.interPrefecture.at(tile) &&
          this.movementDecisionAt([fromX, fromY], [x - fromX, y - fromY]).kind === 'move'
        );
      },
      (x, y) => elevationAt(this.terrainElevation, x, y),
    );
    this.michiru = createMichiruFollower(this, this.player, () => void this.openMichiruGuide());
  }

  /**
   * 主人公の 歩行シート（見た目 と 着ている めいさんひんの そうびで きまる）を 用意して キーを かえす。
   * ap を わたすと その 見た目の 見本（みため タブ）
   */
  private heroSheet(ap?: HeroLookIndex): string {
    const gs = this.gs();
    const look = ap ?? gs?.player.appearance ?? { hair: 0, skin: 0, cloth: 0 };
    const eq = gs ? activeEquipment(gs) : {};
    const key = heroKey(look, eq);
    addSheet(this.textures, key, () => heroDetailSheet(heroLook(look, eq)), HERO_DETAIL_W, HERO_DETAIL_H);
    if (!ap) heroWalkArtUrl(look, eq, this.textures.get(key).getSourceImage());
    return key;
  }

  /** 見た目・そうびが かわったら 歩いている 主人公の 絵を つけかえる */
  private refreshHeroLook(): void {
    if (!this.player?.active) return;
    const key = this.heroSheet();
    if (key === this.heroTex) return;
    this.heroTex = key;
    this.playerLocomotion.setTexture(key);
  }

  /** みための 見本（正面の 立ち絵）を data URL に */
  private heroFrameUrl(ap?: HeroLookIndex): string {
    return this.textures.getBase64(this.heroSheet(ap), walkFrame('down', 1)) as string;
  }
  override update(time: number, delta: number): void {
    if (!this.player?.active) return;
    const orientationNotice = this.portraitViewport.matches;
    if (orientationNotice) this.waitRelease = true;
    const inputLocked = this.inBattle || this.busy;
    if (
      inputLocked &&
      this.playerLocomotion.phase !== 'frozen' &&
      this.playerLocomotion.phase !== 'scripted'
    ) {
      this.applyLocomotion(this.playerLocomotion.dispatch({ type: 'freeze' }));
    } else if (
      !inputLocked &&
      (this.playerLocomotion.phase === 'frozen' || this.playerLocomotion.phase === 'scripted')
    ) {
      this.applyLocomotion(this.playerLocomotion.dispatch({ type: 'resume' }));
    }
    if (inputLocked || this.moving) this.syncContextAction();
    if (inputLocked) {
      this.fieldInput.clearPendingStep();
      this.playerLocomotion.present();
      return;
    }

    const advancedMovement = this.moving;
    if (advancedMovement) this.applyLocomotion(this.playerLocomotion.advance(delta));
    this.playerLocomotion.present();
    if (this.michiru?.active) {
      if (this.michiruGuide.viewChanged(this.cameras.main.worldView)) this.renderHud();
      if (!this.michiruGuide.update(this.michiru, this.playerTile(), delta, time))
        positionMichiruFollower(this.michiru, this.player, this.facing, time, delta);
    }
    this.fieldPartner.update(delta, this.gs(), this.content(), this.mapKey, this.currentRegion, this.kind());
    if (advancedMovement) return;

    this.updateWanderingNpcs(time);
    this.syncContextAction();
    const dir = this.fieldInput.readDirection(this.facing, this.waitRelease);
    if (this.waitRelease) {
      // 会話や縦向き案内をまたいで残った入力は、一度離してから受け付ける。
      if (dir || orientationNotice) return;
      this.waitRelease = false;
      this.game.canvas.dataset.inputReady = 'true';
    }
    if (!dir) return;
    const decision = this.movementDecisionAt(this.playerTile(), DELTA[dir]);
    this.game.canvas.dataset.lastMovement = decision.kind;
    const command = locomotionCommandFromDecision(dir, this.playerTile(), decision);
    if (command) {
      this.applyLocomotion(this.playerLocomotion.dispatch(command));
      if (
        decision.kind === 'blocked' &&
        this.playerLocomotion.phase === 'bumping' &&
        this.time.now - this.lastBump > 300
      ) {
        this.lastBump = this.time.now;
        playSfx('bump');
      }
      return;
    }
    if (dir !== this.facing) {
      this.applyLocomotion(this.playerLocomotion.dispatch({ type: 'bump', direction: dir }));
      return;
    }
    switch (decision.kind) {
      case 'midboss':
        this.standStill();
        void this.confrontMidBoss();
        return;
      case 'regionBoss':
        this.standStill();
        void this.confrontRegionBoss(decision.boss);
        return;
      case 'lockedGate':
        void this.talkGateLocked(decision.gate);
        return;
      case 'areaBoss':
        this.standStill();
        void this.confrontAreaBoss();
        return;
      case 'lastBoss':
        this.standStill();
        void this.confrontLastBoss();
        return;
      case 'lockedInterPrefecture':
        this.standStill();
        void this.interPrefecture.enter(decision.link);
        return;
      case 'stand':
      case 'blocked':
      case 'move':
        return;
    }
  }
  private applyLocomotion(events: LocomotionEvent[]): void {
    this.facing = this.playerLocomotion.facing;
    for (const event of events) this.handleLocomotionEvent(event);
    this.syncContextAction();
  }
  private handleLocomotionEvent(event: LocomotionEvent): void {
    if (event.type === 'turned') {
      this.checkpointField();
      return;
    }
    if (event.type === 'footPlanted') {
      const tile = this.map.getTileAt(event.at.x, event.at.y, true, 'background')?.index;
      playFieldFootstep(this.mapKey, tile);
      this.contactEffects.present({
        type: 'footPlanted',
        ground: this.kind() === 'field' || this.kind() === 'enclave' ? groundOfTile(tile) : null,
        x: event.at.x * TILE + TILE / 2,
        y: (event.at.y + 1) * TILE,
        elevation: elevationAt(this.terrainElevation, event.at.x, event.at.y),
      });
      return;
    }
    if (event.type !== 'stepCompleted') return;
    this.rememberLocation(event.to.x, event.to.y);
    this.renderHud(); // 左上の地図の主人公を動かす
    this.arrive(event.to.x, event.to.y);
  }
  private face(dir: Dir): void {
    if (dir === this.facing && this.playerLocomotion.phase === 'scripted') return;
    const facingChanged = dir !== this.facing;
    this.applyLocomotion(this.playerLocomotion.dispatch({ type: 'script', facing: dir }));
    if (facingChanged) this.checkpointField();
  }
  standStill(): void {
    if (!this.busy && !this.inBattle) {
      this.playerLocomotion.present();
      return;
    }
    this.applyLocomotion(this.playerLocomotion.dispatch({ type: 'freeze' }));
  }
  /** 1 マス歩き終えたときの候補をrouterへ渡し、一件だけ実行する。 */
  private arrive(x: number, y: number): void {
    this.enterRegion(x, y);
    const index = this.idx(x, y);
    const interPrefecture = this.interPrefecture.at(index);
    if (interPrefecture) {
      void this.interPrefecture.enter(interPrefecture);
      return;
    }
    if (this.devAll() && !this.transitions.has(index)) return;
    this.routeFieldInteraction('arrive', { x, y });
  }
  private routeFieldInteraction(
    input: FieldInteractionIntent | 'context-button',
    position?: FieldPosition,
  ): void {
    if (input !== 'arrive' && this.portraitViewport.matches) return;
    const intent = input === 'context-button' ? 'interact' : input;
    const locked =
      this.busy ||
      this.inBattle ||
      this.moving ||
      this.fieldFlow.isRunning ||
      (intent !== 'menu' && this.time.now < this.inputLockUntil);
    const [playerX, playerY] = this.playerTile();
    const player = position ?? { x: playerX, y: playerY };
    const interPrefecture = this.interPrefecture.at(this.idx(player.x, player.y));
    if (intent === 'interact' && interPrefecture) {
      if (!locked) void this.interPrefecture.enter(interPrefecture);
      return;
    }
    const [dx, dy] = DELTA[this.facing];
    const frontTile = { x: player.x + dx, y: player.y + dy };
    const frame = this.game.loop.frame;
    const collected = collectOverworldFieldInteractionCandidates(
      {
        width: this.map.width,
        canWarp: this.canWarp,
        transitions: this.transitions,
        isLocked: (tile) => this.isLocked(tile),
        warpTile: null,
        triggers: this.triggers,
        insideTrigger: this.insideTrigger,
        midBossTile: this.midBoss?.tile ?? null,
        regionBosses: this.regionBosses,
        areaBossTile: this.areaBoss?.tile ?? null,
        lastBossTile: this.lastBoss?.tile ?? null,
        npcs: this.npcs,
        chests:
          input === 'context-button' ? availableChests(this.chests, this.chestUnavailable) : this.chests,
        signs: this.signs,
      },
      intent,
      player,
      frontTile,
    );
    this.insideTrigger = collected.insideTrigger;
    const decision = resolveFieldInteraction({
      intent,
      player: { position: player, facing: this.facing },
      frontTile: {
        position: frontTile,
        isCounter: this.colLayer?.getTileAt(frontTile.x, frontTile.y)?.index === BLOCK_TILE,
      },
      flow: {
        locked,
        frame,
        lastHandledFrame: this.lastInteractionFrame,
      },
      candidates: collected.candidates,
    });
    if (decision.kind === 'none') return;
    this.lastInteractionFrame = frame;
    void executeFieldInteractionDecision(decision, {
      flow: this.fieldFlow,
      mapTransition: ({ scope }) =>
        createPhaserMapTransitionPorts(this, () => this.cleanupTransientUi(), scope),
      beforeMapTransition: ({ request }) => {
        this.checkpointField();
        this.canWarp = false;
        playEntranceSound(this.mapKey, request.targetMap);
      },
      dispatch: (candidate) => this.dispatchFieldInteraction(candidate),
    });
  }
  private dispatchFieldInteraction(candidate: Parameters<typeof dispatchOverworldFieldInteraction>[0]): void {
    dispatchOverworldFieldInteraction(candidate, {
      menu: () => this.openMenu(),
      lockedTransition: (tile) => void this.talkLocked(tile),
      warp: () => undefined,
      fieldEvent: (id) => {
        const [x, y] = this.playerTile();
        const trigger = this.triggers.get(this.idx(x, y));
        if (!trigger || trigger.id !== id) return;
        this.insideTrigger = trigger.id;
        void trigger.run();
        this.checkRandomEncounter(true);
      },
      battle: (type, tile) => {
        if (type === 'mid-boss') void this.confrontMidBoss();
        else if (type === 'region-boss') {
          const boss = this.regionBosses.get(tile);
          if (boss) void this.confrontRegionBoss(boss);
        } else if (type === 'area-boss') void this.confrontAreaBoss();
        else if (type === 'last-boss') void this.confrontLastBoss();
        else this.checkRandomEncounter();
      },
      npc: (tile) => {
        const npc = this.npcs.get(tile);
        if (npc) void this.talkNpc(npc);
      },
      chest: (tile) => {
        const chest = this.chests.get(tile);
        if (chest) void this.openChest(chest);
      },
      sign: (tile) => void this.signs.get(tile)?.(),
    });
  }
  private readonly activateContextAction = (): void => {
    if (this.fieldActions.activate()) this.renderHud();
  };
  private readonly chestUnavailable = createContextChestFilter(
    () => this.gs(),
    () => this.content()?.items,
    (id) => this.stampsOf(id),
  );
  private syncContextAction(): void {
    if (this.fieldActions.sync()) this.renderHud();
  }

  // ───────────────────────── マップの物体 ─────────────────────────

  private setupObjects(layer: Phaser.Tilemaps.ObjectLayer | null): void {
    const area = this.currentArea();
    dispatchMapObjects(layer?.objects ?? [], {
      beforeAll: () => this.readRegions(),
      transition: (object, x, y) => this.addTransition(object, x, y),
      interPrefectureLink: (object, x, y) =>
        this.interPrefecture.register(object, x, y, this.map.width, TILE),
      npc: (object, x, y) => this.addNpc(object, x, y, area),
      chest: (object, x, y) => this.addChest(object, x, y),
      midboss: (_object, x, y) => this.addMidBoss(x, y, area),
      regionGate: (object, x, y) => this.addRegionGate(object, x, y),
      structure: (object, x, y) => this.addStructure(object, x, y),
      regionBoss: (object, x, y) => this.addRegionBoss(object, x, y, area),
      boss: (_object, x, y) => this.addAreaBoss(x, y, area),
      lastboss: (_object, x, y) => this.addLastBoss(x, y, area),
      event: (object, x, y) => this.addEvent(object, x, y, area),
      landmark: (object, x, y) => this.addLandmark(object, x, y, area),
      specialty: (object, x, y) => this.addSpecialty(object, x, y, area),
    });
  }
  private addTransition(obj: TiledObject, tx: number, ty: number): void {
    const target = prop(obj, 'targetMap');
    if (typeof target !== 'string') return;
    const spawn = String(prop(obj, 'targetSpawn') ?? 'spawn');
    // 県 ⇄ 離島 は ふむと ワープ ではなく、港の せんどうさんに たのんで 船で わたる
    if (isHarborTransition(this.kind(), target, ENCLAVES)) {
      this.addHarbor(tx, ty, target, spawn);
      return;
    }
    const area = this.currentArea();
    const lock = transitionLock({
      explicitLock: prop(obj, 'lock'),
      mapKind: this.kind(),
      targetMap: target,
      areaId: area?.id ?? this.areaId(),
      hasRegionBosses: area?.regions.some((region) => !!region.boss) ?? false,
    });
    const w = Math.max(1, Math.round((obj.width ?? TILE) / TILE));
    for (let k = 0; k < w; k++) {
      const i = this.idx(tx + k, ty);
      this.transitions.set(i, { map: target, spawn });
      if (typeof lock === 'string') this.lockedGates.set(i, lock);
      const elevation = elevationAt(this.terrainElevation, tx + k, ty);
      const pad = addTransitionMarker(this, {
        kind: this.kind(),
        target,
        x: tx + k,
        y: ty,
        tileSize: TILE,
        elevation,
        locked: this.isLocked(i),
      });
      this.transitionIcons.set(i, pad);
    }
  }

  /**
   * 離島への 港（ハーバー）：もとの 入口の マスに せんどうさんが 立ち、海の 方へ さんばしが のびて、先に 船が うかぶ。
   * せんどうさんに 話すと「〇〇ゆきの ふねが でるよ。のっていくかい？」→ はい で 島へ（ferryTalk）
   */
  private addHarbor(tx: number, ty: number, target: string, spawn: string): void {
    const back = this.kind() === 'enclave';
    const enclave = ENCLAVES.find((e) => e.enclaveId === (back ? this.mapKey : target));
    const place = back
      ? (this.content()?.areas.get(enclave?.prefId ?? '')?.name ?? target)
      : (enclave?.name ?? target);
    const i = this.idx(tx, ty);
    this.blocked.add(i);
    const npc = createPhaserHarbor(this, {
      map: this.map,
      tile: [tx, ty],
      target,
      spawn,
      place,
      back,
      ferryName: t('field.roleFerry'),
      inside: (x, y) => this.inside(x, y),
    });
    this.npcs.set(i, npc);
    this.npcObjects.set(npc.key, npc);
    this.fieldResume.registerNpc(this.map.width, npc, this.npcs, this.blocked);
  }
  /** せんどうさん：「〇〇ゆきの ふねが でるよ。のっていくかい？」→ はい で 船に のって わたる。わたったら true */
  private async ferryTalk(npc: Npc): Promise<boolean> {
    const f = npc.ferry;
    if (!f) return false;
    const go = await this.choose(
      [{ speaker: npc.name, text: t(f.back ? 'field.ferryAskBack' : 'field.ferryAsk', { place: f.place }) }],
      [t('ui.yes'), t('ui.no')],
    );
    if (go !== 0) {
      await this.talk([{ speaker: npc.name, text: t('field.ferryLater') }]);
      return false;
    }
    await this.talk([{ speaker: npc.name, text: t('field.ferryGo') }]);
    playSfx('select');
    this.switchMap({ targetMap: f.map, spawnName: f.spawn, reason: 'warp' });
    return true;
  }
  private addNpc(obj: TiledObject, tx: number, ty: number, area: Area | undefined): void {
    const model = npcModel({ area, objectName: obj.name, objectRole: prop(obj, 'role'), text: t });
    const i = this.idx(tx, ty);
    this.blocked.add(i);
    const npc = createPhaserNpc(this, {
      key: obj.name,
      appearanceKey: this.kind() === 'town' ? `${this.mapKey}:${obj.name || obj.id}` : undefined,
      tile: [tx, ty],
      mapWidth: this.map.width,
      facing: 'down',
      persistState: shouldPersistNpcState(prop(obj, 'persistState')),
      wanders: shouldNpcWander(prop(obj, 'wander')),
      role: model.role,
      name: model.name,
      lines: model.lines,
      nextMoveAt: this.time.now + this.rng.int(600, 1800),
    });
    this.npcs.set(i, npc);
    this.npcObjects.set(npc.key, npc);
    this.fieldResume.registerNpc(this.map.width, npc, this.npcs, this.blocked);
    addNpcRoleSign(this, model.role, prop(obj, 'signX'), prop(obj, 'signY'));
  }
  private addChest(obj: TiledObject, tx: number, ty: number): void {
    const model = chestModel({
      mapKey: this.mapKey,
      objectName: obj.name,
      itemId: prop(obj, 'itemId'),
      itemName: prop(obj, 'itemName'),
      count: prop(obj, 'count'),
      game: this.gs(),
      items: this.content()?.items ?? new Map(),
      fallbackName: t('field.chest'),
    });
    const x = tx * TILE + 8;
    const y = ty * TILE + 8;
    const sprite = this.add.image(x, y, model.opened ? 'fld.chest.open' : 'fld.chest').setDepth(y);
    const i = this.idx(tx, ty);
    this.blocked.add(i);
    this.chests.set(i, { ...model, sprite });
  }

  /**
   * 特産品の宝箱：あけると 特産品の説明が出て、その特産品（アイテム `<県>-<motif の id>`）が もらえる。
   * あけた特産品は 名所と同じく 図鑑（dex.motifs）にのり、にほんちずの数にも入る
   */
  private addSpecialty(obj: TiledObject, tx: number, ty: number, area: Area | undefined): void {
    const model = specialtyChestModel({
      mapKey: this.mapKey,
      objectName: obj.name,
      motifId: prop(obj, 'motifId'),
      area,
      game: this.gs(),
      items: this.content()?.items ?? new Map(),
    });
    if (!model) return;
    const x = tx * TILE + 8;
    const y = ty * TILE + 8;
    const sprite = this.add.image(x, y, model.opened ? 'fld.chest.open' : 'fld.chest').setDepth(y);
    const i = this.idx(tx, ty);
    this.blocked.add(i);
    this.chests.set(i, { ...model, sprite });
    this.stampIds.push(model.specialty!.stamp);
  }

  /**
   * 中ボス：フィールドでは 1 マスの「？」マーク（だれがいるかは戦うまでわからない。地図でも「？」）。
   * 小物に見えないよう、まわりに光のわっか・足もとの光る輪・立ちのぼる光のつぶ（オーラ）。
   * ぶつかると「たたかう？」。ボスの姿はバトルで はじめて見える（バトルでは一回り大きく出す）
   */
  // ───────────────────────── 名所エリア（関所・エリアの ぬし） ─────────────────────────

  /**
   * 名所エリアの 建物（やぐら・竪穴住居・高床倉庫 など）。通れないのは collision の マス（scaffold-maps が きめる）。
   * 絵の 足もとを 建物の マスの 下に あわせ、上へ のびる（うしろを 歩くと かくれる）
   */
  private addStructure(obj: TiledObject, tx: number, ty: number): void {
    const kind = String(prop(obj, 'kind') ?? '') as StructureKind;
    const h = Number(prop(obj, 'h') ?? 1);
    buildStructureArt(this);
    if (!this.textures.exists(structureKey(kind))) return;
    const bottom = (ty + h) * TILE;
    this.add
      .image(tx * TILE, bottom, structureKey(kind))
      .setOrigin(0, 1)
      .setDepth(bottom);
  }

  /** マップの regions（scaffold-maps の regionPartition）を よむ */
  private readRegions(): void {
    // Tiled の プロパティが 無い マップ（町・ダンジョン・ほかの 県）は Phaser が {}（配列で ない）に する
    const props = this.map.properties;
    if (!Array.isArray(props)) return;
    const raw = (props as { name: string; value: unknown }[]).find((p) => p.name === 'regions')?.value;
    const data = parseRegionPartition(raw);
    this.regionIds = data?.ids ?? [];
    this.regionRows = data?.rows ?? [];
  }

  /** その マスの 名所エリア（かべ・海・エリアの 無い マップは null） */
  private regionAt(x: number, y: number): string | null {
    const ch = this.regionRows[y]?.[x];
    if (!ch || ch === '.') return null;
    return this.regionIds[ch.charCodeAt(0) - 97] ?? null;
  }
  private regionDef(id: string | null): Region | undefined {
    return id ? this.currentArea()?.regions.find((r) => r.id === id) : undefined;
  }

  /** 関所が ひらいているか（ぬしを たおした。開発者モードでは いつでも） */
  private gateOpen(g: RegionGate): boolean {
    const area = this.currentArea();
    const game = this.gs();
    const override = area?.id === 'aomori' ? aomoriGateOverride(game, g.between) : undefined;
    return this.devAll() || (override ?? (!!area && regionBossDefeated(game?.progress, area.id, g.openedBy)));
  }
  private addRegionGate(obj: TiledObject, tx: number, ty: number): void {
    const between = String(prop(obj, 'between') ?? '').split(',') as [string, string];
    const openedBy = String(prop(obj, 'openedBy') ?? '');
    const tile = this.idx(tx, ty);
    const sprite = this.add.image(tx * TILE + 8, ty * TILE + 8, 'fld.gate.closed').setDepth(ty * TILE + 4);
    const g: RegionGate = { tile, between, openedBy, sprite };
    this.regionGates.set(tile, g);
    this.syncGate(g);
  }

  /** 関所の 見た目と 通れるか を いまの ようすに あわせる */
  private syncGate(g: RegionGate): void {
    const open = this.gateOpen(g);
    g.sprite.setTexture(open ? 'fld.gate.open' : 'fld.gate.closed');
    if (open) this.blocked.delete(g.tile);
    else this.blocked.add(g.tile);
  }

  /** とじた 関所に ぶつかった：どこへの 関所で、どの ぬしを たおせば ひらくか */
  private async talkGateLocked(g: RegionGate): Promise<void> {
    this.busy = true;
    this.standStill();
    const game = this.gs();
    if (this.areaId() === 'aomori' && g.openedBy === 'tsugaru' && game && aomoriPlazaPending(game)) {
      try {
        await aomoriPlaza(this.plazaField());
      } finally {
        this.busy = false;
      }
      return;
    }
    const [x, y] = this.playerTile();
    const here = this.regionAt(x, y);
    const to = this.regionDef(g.between.find((id) => id !== here) ?? g.between[1]);
    const by = this.regionDef(g.openedBy);
    playSfx('bump');
    await this.talk([
      {
        speaker: t('field.gateSpeaker'),
        text: t('field.gateLocked', { to: to?.name ?? '', by: by?.name ?? '' }),
      },
    ]);
    this.busy = false;
  }

  /** エリアの ぬし：名所の そばに ぬしが立つ（たおしたら 出ない） */
  private addRegionBoss(obj: TiledObject, tx: number, ty: number, area: Area | undefined): void {
    const regionId = String(prop(obj, 'region') ?? '');
    const region = area?.regions.find((r) => r.id === regionId);
    const rescue = area && aomoriRescueAt(this.gs(), area.id, regionId);
    const def = region?.boss && this.content()?.monsters.get(rescue?.enemy ?? region.boss.monsterId);
    if (!area || !region || !def) return;
    if (this.devAll()) {
      const marker = createBossMarker(this, tx * TILE + 8, ty * TILE + 8, this.rng, def);
      for (const part of marker.parts) part.setName(`region-boss:${regionId}`);
      return;
    }
    if (regionBossDefeated(this.gs()?.progress, area.id, regionId)) return;
    const boss = this.bossMarker(tx, ty, def, true);
    this.regionBosses.set(boss.tile, { regionId, region, boss });
  }

  /** ぬしに はなしかけた・ぶつかった：ひとこと →「たたかう？」→ にげられない たたかい */
  private async confrontRegionBoss(rb: RegionBoss): Promise<void> {
    if (this.busy || this.inBattle) return;
    this.busy = true;
    this.standStill();
    try {
      const battle = await prepareRegionStoryBattle(this.plazaField(), this.areaId(), rb, this.heroLevel());
      if (battle) this.startBattle(battle, { type: 'region-boss', regionId: rb.regionId });
    } finally {
      this.busy = false;
    }
  }

  /** ぬしを たおした：しるしを つけ、この エリアが openedBy の 関所を ひらく */
  private async regionBossDefeated(rb: RegionBoss): Promise<void> {
    const area = this.currentArea();
    const gs = this.gs();
    if (!area || !gs) return;
    this.busy = true;
    const towadaGate =
      area.id === 'aomori'
        ? [...this.regionGates.values()].find(
            (g) =>
              g.between.includes('towada') &&
              g.between.includes('hirosaki') &&
              aomoriGateOverride(gs, g.between) === false,
          )
        : undefined;
    const { state, rescue, lines } = settleRegionStoryBattle(gs, area.id, rb);
    this.setGame(state);
    if (rescue) this.checkpointField();
    this.regionBosses.delete(rb.boss.tile);
    this.dismissBoss(rb.boss);
    const opened = [...this.regionGates.values()].filter(
      (g) => g !== towadaGate && g.openedBy === rb.regionId && this.gateOpen(g),
    );
    for (const g of this.regionGates.values()) this.syncGate(g);
    const dungeonOpened = this.syncLockedTransitions();
    this.renderHud();
    await this.wait(650);
    playSfx('victory');
    for (const g of opened) {
      const to = this.regionDef(g.between.find((id) => id !== rb.regionId) ?? g.between[1]);
      lines.push({ text: t('field.gateOpened', { to: to?.name ?? '' }) });
    }
    if (towadaGate && this.gateOpen(towadaGate)) lines.push({ text: t('field.aomoriTowada.opened') });
    if (dungeonOpened) lines.push({ text: t('field.dungeonOpened') });
    await finishRegionStoryBattle(this.plazaField(), rescue, lines);
  }

  /** エリアに 入った：名前を 出す（おなじ エリアの 中では 出さない） */
  private enterRegion(x: number, y: number): void {
    const id = this.regionAt(x, y);
    if (!id || id === this.currentRegion) return;
    const first = this.currentRegion === null;
    this.currentRegion = id;
    const game = this.gs();
    const departure = game && aomoriTemporaryDeparture(game, this.mapKey, id);
    if (departure) {
      void this.fieldFlow.run('aomori-departure', (flow) => {
        this.fieldPartner.clearStory();
        return presentAomoriTemporaryDeparture(this.plazaField(), this.mapKey, id, flow.signal);
      });
    }
    this.renderHud();
    const def = this.regionDef(id);
    // マップに 入った ときは 県の 名前が 出るので、エリアの 名前は エリアを こえた ときだけ
    if (!def || first) return;
    playSfx('select');
    void this.show('title', (done) =>
      h(AreaTitle, { key: id, name: def.name, sub: this.currentArea()?.name ?? '', onDone: done }),
    );
  }
  private addMidBoss(tx: number, ty: number, area: Area | undefined): void {
    const def = area?.midBoss ? this.content()?.monsters.get(area.midBoss) : undefined;
    if (!area || !def) return;
    const defeated =
      this.gs()?.progress.eventsDone.includes(midBossFlag(area.id)) ||
      (area.id === 'aomori' && aomoriStoryActive(this.gs()));
    if (defeated || this.devAll()) return;
    this.midBoss = this.bossMarker(tx, ty, def);
  }

  /** 県ボス：ダンジョンの おくの へや（さいだんの 前）に 立つ。見た目と ぶつかったときは 中ボスと同じ。倒すと 県のしるし */
  private addAreaBoss(tx: number, ty: number, area: Area | undefined): void {
    const def = area?.boss ? this.content()?.monsters.get(area.boss) : undefined;
    if (
      !area ||
      !def ||
      this.devAll() ||
      this.gs()?.progress.eventsDone.some(
        (id) => id === areaBossFlag(area.id) || (area.id === 'aomori' && id === AOMORI_FINAL_BATTLE),
      )
    )
      return;
    this.areaBoss = this.bossMarker(tx, ty, def);
  }

  private bossMarker(tx: number, ty: number, def: Monster, showMonster = false): MidBoss {
    const tile = this.idx(tx, ty);
    this.blocked.add(tile);
    const monster = showMonster ? def : undefined;
    return { tile, def, ...createBossMarker(this, tx * TILE + 8, ty * TILE + 8, this.rng, monster) };
  }
  private addEvent(obj: TiledObject, tx: number, ty: number, area: Area | undefined): void {
    if (obj.name?.startsWith('story.') && this.gs()?.progress.counters['story.aomori.first-wild'] === 2) {
      const name = obj.name;
      registerAomoriStorySign(this, name, tx * TILE + 8, ty * TILE + 8, this.idx(tx, ty), this.signs, () =>
        this.playAomoriStoryPlace(name),
      );
      return;
    }
    const ev = area?.events.find((e) => e.trigger.map === this.mapKey && e.trigger.objectName === obj.name);
    if (!area || !ev) return;
    const motif = area.motifs.find((m) => m.id === ev.motifId);
    const challenged = () => this.gs()?.progress.eventsDone.includes(ev.id) ?? false;
    const done = () => ev.once && challenged();
    const sign = this.addSign(tx, ty, motifStamp(area.id, ev.motifId), challenged);
    const run = () => this.runEvent(area, ev, motif, sign);
    this.addTrigger(tx, ty, { id: ev.id, auto: () => !done(), run });
    this.signs.set(this.idx(tx, ty), run);
    if (this.kind() === 'field') this.stampIds.push(sign.stamp);
  }
  private async playAomoriStoryPlace(name: string): Promise<void> {
    let festival = false;
    const field = this.plazaField();
    await this.fieldFlow.run('aomori-story-place', async () => {
      festival = (await visitAomoriStoryPlace(field, name)) === 'festival';
    });
    if (festival) this.startBattle(aomoriFestivalBattle(this.heroLevel()), { type: 'aomori-festival' });
  }
  private addLandmark(obj: TiledObject, tx: number, ty: number, area: Area | undefined): void {
    const motif = area?.motifs.find((m) => m.id === prop(obj, 'motifId'));
    if (!area || !motif) return;
    // チャレンジの無い名所は、見つけたら終わり（すぐ金色）
    const sign = this.addSign(tx, ty, motifStamp(area.id, motif.id), () => true);
    const run = () => this.visitLandmark(area, motif, sign);
    this.addTrigger(tx, ty, { id: `lm.${motif.id}`, auto: () => !sign.found(), run });
    this.signs.set(this.idx(tx, ty), run);
    this.stampIds.push(sign.stamp);
  }

  /** 名所の★看板。灰色=未発見、白＋!=未挑戦、金色=完了。 */
  private addSign(tx: number, ty: number, stamp: string, challenged: () => boolean): Sign {
    const x = tx * TILE + 8;
    const y = ty * TILE + 8;
    const found = () => this.gs()?.dex.motifs.includes(stamp) ?? false;
    const texture = () => (!found() ? 'fld.sign' : challenged() ? 'fld.sign.done' : 'fld.sign.todo');
    const img = this.add.image(x, y, texture()).setDepth(y);
    let mark: Phaser.GameObjects.Image | null = null;
    const syncMark = () => {
      const todo = found() && !challenged();
      if (todo && !mark) {
        mark = this.add
          .image(x, y - 8, 'fld.sign.mark')
          .setOrigin(0.5, 1)
          .setDepth(y + 1);
        this.tweens.add({
          targets: mark,
          y: y - 11,
          yoyo: true,
          repeat: -1,
          duration: 400,
          ease: 'Stepped',
          easeParams: [1],
        });
      } else if (!todo && mark) {
        mark.destroy();
        mark = null;
      }
    };
    syncMark();
    return {
      stamp,
      found,
      refresh: () => {
        const next = texture();
        syncMark();
        if (img.texture.key === next) return;
        img.setTexture(next);
        this.tweens.add({
          targets: img,
          y: y - 3,
          yoyo: true,
          duration: 120,
          ease: 'Stepped',
          easeParams: [3],
        });
      },
    };
  }

  /** 名所を見つけた：スタンプを押し、看板の ★ を白（チャレンジがまだ）か金色に。はじめて見つけたときだけ true */
  private discover(sign: Sign): boolean {
    const gs = this.gs();
    if (!gs || sign.found()) return false;
    this.setGame(markDone(gs, { stamp: sign.stamp }));
    playSfx('stamp');
    sign.refresh();
    this.renderHud();
    return true;
  }

  private addTrigger(tx: number, ty: number, tr: FieldTrigger): void {
    for (let dy = -TRIGGER_RADIUS; dy <= TRIGGER_RADIUS; dy++)
      for (let dx = -TRIGGER_RADIUS; dx <= TRIGGER_RADIUS; dx++) {
        if (!this.inside(tx + dx, ty + dy)) continue;
        const i = this.idx(tx + dx, ty + dy);
        if (!this.triggers.has(i)) this.triggers.set(i, tr);
      }
  }

  // ───────────────────────── 名所イベント ─────────────────────────

  private async arriveAt(area: Area, motif: Motif | undefined, sign: Sign): Promise<DialogueLine[]> {
    if (sign.found()) return [];
    playSfx('discover');
    await this.cutin(area.id, motif);
    return this.discover(sign) ? [{ text: t('field.stampGet', this.stampCount()) }] : [];
  }

  private async visitLandmark(area: Area, motif: Motif, sign: Sign): Promise<void> {
    await this.fieldFlow.run('landmark', async ({ throwIfCancelled }) => {
      this.standStill();
      const stampLine = await this.arriveAt(area, motif, sign);
      throwIfCancelled();
      await this.talk([
        { speaker: t('field.landmarkSpeaker'), text: motif.blurb },
        ...(stampLine.length ? stampLine : [{ text: t('field.stampHave') }]),
      ]);
      throwIfCancelled();
      await this.checkMeisan();
    });
  }

  private async runEvent(area: Area, ev: AreaEvent, motif: Motif | undefined, sign: Sign): Promise<void> {
    await runAreaEventFlow({
      event: ev,
      flowRuntime: this.fieldFlow,
      motifBlurb: motif?.blurb ?? '',
      standStill: () => this.standStill(),
      arrive: () => this.arriveAt(area, motif, sign),
      checkSpecialty: () => this.checkMeisan(),
      landmarkSpeaker: t('field.landmarkSpeaker'),
      stampOwned: t('field.stampHave'),
      legacyPrompt: {
        ask: t('field.eventAsk'),
        choices: [t('ui.yes'), t('ui.no')],
        later: t('field.eventLater'),
      },
      encounter: this.encounters,
      transitions: ({ scope }) => {
        this.checkpointField();
        return createPhaserMapTransitionPorts(this, () => this.cleanupTransientUi(), scope);
      },
      eventId: ev.id,
      stamp: sign.stamp,
      getGame: () => this.gs(),
      setGame: (next) => this.setGame(next),
      dialogue: (lines) => this.talk([...lines]),
      choose: (lines, choices) => this.choose([...lines], [...choices]),
      question: (request) =>
        askEventQuestion({
          request,
          title: motif?.name ?? '',
          hint: t('field.questionHint'),
          root: this.root('fx'),
          getGame: () => this.gs(),
          content: this.content(),
          bank: this.registry.get('bank') as QuestionBank | undefined,
          rng: this.rng,
          speak: this.speak,
          noQuestion: () => this.talk([{ text: t('field.noQuestion') }]),
        }),
      movement: createPhaserMapObjectMovementRunner({
        scene: this,
        objects: this.npcs,
        objectsById: this.npcObjects,
        blocked: this.blocked,
        tileSize: TILE,
        stepMs: STEP_MS,
        inside: (x, y) => this.inside(x, y),
        indexOf: (x, y) => this.idx(x, y),
        isBlocked: (x, y) => this.isBlocked(x, y),
        isTransition: (tile) => this.transitions.has(tile),
        playerTile: () => this.playerTile(),
        frame: walkFrame,
        onComplete: () => this.checkpointField(),
      }),
      showReward: async (lines) => {
        playSfx('recruit');
        this.renderHud();
        await this.talk(fieldRewardDialogue(lines, this.content()));
      },
      onFlagSet: (flag) => {
        if (flag === ev.id) sign.refresh();
        this.renderHud();
      },
      nextEncounterId: () => `${this.mapKey}:event:${++this.encounterSequence}`,
      battleData: (command) => ({
        enemyId: command.enemyId,
        level: command.level ?? encounterLevel(this.heroLevel(), this.rng),
        zone: zoneForMap(this.mapKey) ?? 'field',
        ...(this.groundHere() ? { ground: this.groundHere()! } : {}),
        ...(command.isBoss !== undefined ? { isBoss: command.isBoss } : {}),
      }),
    });
  }
  /** image を わたすと その絵（特産品は どうぐの アイコン）。無ければ 名所の絵 assets/motifs/<県>/<id>.png */
  private cutin(
    areaId: string,
    motif: Motif | undefined,
    title = t('field.landmarkFound'),
    image?: string,
  ): Promise<void> {
    if (!motif) return Promise.resolve();
    const base = import.meta.env.BASE_URL.replace(/\/$/, '');
    // 絵の じゅん：わたされた 絵 → 特産品の どうぐの アイコン（<県>-<motif>）→ 名所の えはがき（motifArt）→ 本番の 絵（assets）。
    // ※ 以前は 絵が読めないと 種類のアイコン（たべもの＝おにぎり、名所＝どれも同じ 建物）になり、意味が わからなかった
    const item = this.content()?.items.get(`${areaId}-${motif.id}`);
    return this.show('fx', (done) =>
      h(LandmarkCutin, {
        title,
        name: motif.name,
        kind: motif.kind,
        kindLabel: t(motifKindLabelKey(motif.kind)),
        image:
          image ??
          (item ? itemIconUrl(item) : undefined) ??
          motifArtUrl(areaId, motif) ??
          `${base}/assets/motifs/${areaId}/${motif.id}.png`,
        onDone: done,
      }),
    );
  }
  /** 名所スタンプの数。県のフィールドと離島の ★ 看板ぜんぶ（にほんちずと同じ数え方。地図データが無ければ このマップだけ） */
  private stampCount(): { n: number; total: number } {
    const have = this.gs()?.dex.motifs ?? [];
    const area = this.currentArea();
    const data = this.cache.json.get(WORLD_MAP_KEY) as WorldMapData | undefined;
    const entry = area ? worldMapArea(data, area.id) : undefined;
    const all = area && entry ? entry.stamps.map((m) => motifStamp(area.id, m)) : this.stampIds;
    return { n: all.filter((s) => have.includes(s)).length, total: all.length };
  }
  private stampsOf(areaId: string): readonly string[] {
    const data = this.cache.json.get(WORLD_MAP_KEY) as WorldMapData | undefined;
    return worldMapArea(data, areaId)?.stamps ?? [];
  }
  private async checkMeisan(): Promise<void> {
    const c = this.content();
    const gs = this.gs();
    if (!c || !gs) return;
    for (const it of meisanEarned(gs, c.items.values(), (id) => this.stampsOf(id))) {
      this.setGame(giveMeisan(this.gs()!, it));
      playSfx('discover');
      await this.itemCutin(it, it.name, t('field.meisanFound'));
      const area = it.areaOrigin ? c.areas.get(it.areaOrigin)?.name : undefined;
      await this.talk([
        { text: t('field.meisanGet', { area: area ?? '', item: it.name }) },
        { text: t('field.meisanHowTo') },
      ]);
    }
  }
  // ───────────────────────── 中ボスとワープホール ─────────────────────────

  private async confrontMidBoss(): Promise<void> {
    const mb = this.midBoss;
    if (!mb || this.busy || this.inBattle) return;
    const area = this.currentArea();
    if (area && !(await this.requireRegionBosses(area))) return;
    if (!(await this.askBossBattle(mb.def))) return;
    this.startBattle(
      { enemyId: mb.def.id, level: this.heroLevel(), zone: 'field', isBoss: true },
      { type: 'mid-boss' },
    );
  }
  private async confrontAreaBoss(): Promise<void> {
    const ab = this.areaBoss;
    if (!ab || this.busy || this.inBattle) return;
    const area = this.currentArea();
    if (area && !(await this.requireRegionBosses(area))) return;
    const game = this.gs();
    if (area?.id === 'aomori' && game && aomoriChapterAfter(game, 'final')) {
      this.busy = true;
      const ready = await aomoriChapterBefore(this.plazaField(), 'final');
      this.busy = false;
      if (!ready) return;
    } else if (!(await this.askBossBattle(ab.def))) return;
    this.startBattle(
      { enemyId: ab.def.id, level: this.heroLevel(), zone: 'dungeon', isBoss: true },
      { type: 'area-boss' },
    );
  }

  /** 地域制のある県では、すべての地域のぬしを倒すまで本編ボス戦を始めない。 */
  private async requireRegionBosses(area: Area): Promise<boolean> {
    const required = area.regions.filter((region) => region.boss).map((region) => region.id);
    if (this.devAll() || allRegionBossesDefeated(this.gs()?.progress, area.id, required)) return true;
    this.busy = true;
    this.standStill();
    await this.talk([{ text: t('field.regionBossesRemain') }]);
    this.busy = false;
    return false;
  }

  /**
   * だれがいるかは戦うまでわからない：名前は「？？？」、文はボス本人のセリフ（fieldLine。無ければ共通のセリフ）。
   * 「たたかう？」で はい なら true
   */
  private async askBossBattle(def: Monster): Promise<boolean> {
    this.busy = true;
    this.standStill();
    const choice = await this.choose(
      [
        { speaker: t('field.bossSpeaker'), text: def.fieldLine ?? t('field.bossBlock') },
        { text: t('field.bossAsk') },
      ],
      [t('ui.yes'), t('ui.no')],
    );
    if (choice !== 0) await this.talk([{ text: t('field.bossLater') }]);
    this.busy = false;
    return choice === 0;
  }

  /** 倒したボスの表示を 消して、そのマスを 通れるように する */
  private dismissBoss(b: MidBoss): void {
    this.blocked.delete(b.tile);
    b.sparks?.remove();
    for (const part of b.parts)
      this.tweens.add({
        targets: part,
        alpha: 0,
        duration: 600,
        ease: 'Stepped',
        easeParams: [6],
        onComplete: () => part.destroy(),
      });
  }

  private async midBossDefeated(): Promise<void> {
    const mb = this.midBoss;
    const area = this.currentArea();
    const gs = this.gs();
    if (!area || !gs || (!mb && !gs.progress.eventsDone.includes(midBossFlag(area.id)))) return;
    this.busy = true;
    const reward = rewardMarkedBoss(gs, midBossFlag(area.id), 1);
    if (reward.state !== gs) this.setGame(reward.state);
    this.midBoss = null;
    if (mb) this.dismissBoss(mb);
    this.interPrefecture.sync();
    await this.wait(650);
    playSfx('victory');
    const world = this.content()?.world;
    const nextLink = world ? storyInterPrefectureLink(world, this.interPrefecture.values(), area.id) : null;
    const lines = [
      ...midBossStoryLines(area.id, this.gs() ?? gs, this.storyCompanion()),
      ...(reward.awarded > 0 ? [{ text: t('field.trialCoreReward', { n: reward.awarded }) }] : []),
    ];
    if (nextLink)
      lines.push({
        text: t('field.interPrefecture.opened', {
          to: this.content()?.areas.get(nextLink.targetArea)?.name ?? nextLink.targetArea,
        }),
      });
    if (lines.length) await this.talk(lines);
  }

  /** 県ボスを倒した：県のしるし（progress.areaSigns）を もらう。「？」は 消えて、さいだんの 前が 通れるように なる */
  private async areaBossDefeated(): Promise<void> {
    const ab = this.areaBoss;
    const area = this.currentArea();
    const gs = this.gs();
    if (!ab || !area || !gs) return;
    this.busy = true;
    const closing = area.id === 'aomori' && aomoriStoryActive(gs);
    const reward = closing
      ? { state: markDone(gs, { eventId: AOMORI_FINAL_BATTLE }), awarded: 0 }
      : rewardAreaBoss(gs, area.id);
    this.setGame(reward.state);
    this.areaBoss = null;
    this.dismissBoss(ab);
    this.renderHud();
    await this.wait(650);
    playSfx('victory');
    if (closing) {
      await this.talk([
        ...aomoriFinalBattleLines(gs),
        { speaker: t('field.aomoriRoute.kanae'), text: t('field.aomoriRoute.bossReturn') },
      ]);
      return;
    }
    const epilogue = tOpt(`field.areaBossAfter.${area.id}`);
    await this.talk([
      ...(epilogue ? [{ speaker: ab.def.name, text: epilogue }] : []),
      ...areaBossStoryLines(area.id, this.gs() ?? gs, this.storyCompanion()),
      { text: t('field.areaSign', { name: area.name }) },
      ...(reward.awarded > 0 ? [{ text: t('field.trialCoreReward', { n: reward.awarded }) }] : []),
    ]);
  }

  private async chooseStoryCompanion(aomoriPlaza = false): Promise<void> {
    const game = this.gs();
    const content = this.content();
    if (game && content) {
      await runCompanionRite({
        aomoriPlaza,
        game,
        content,
        root: this.root('travel'),
        talk: (storyLines) => this.talk(storyLines),
        save: (state) => this.setGame(state),
        getGame: () => this.gs() ?? game,
        afterOverlay: () => {
          this.inputLockUntil = this.time.now + 250;
          this.waitRelease = true;
        },
      });
    }
  }
  private plazaField() {
    const monsterName = (id: string) => this.content()?.monsters.get(id)?.name;
    return {
      gs: this.gs.bind(this),
      night: (lines: DialogueLine[]) => presentAomoriFestivalNight(this, () => this.talk(lines)),
      setGame: this.setGame.bind(this),
      choose: this.choose.bind(this),
      talk: this.talk.bind(this),
      repairHirosakiBridge: () => playHirosakiBridgePuzzle(this.root('travel')),
      chooseCompanion: () => this.chooseStoryCompanion(true),
      companionName: (id: string) => monsterName(id) ?? id,
      nickname: (id: string, art: string) =>
        aomoriNickname(this.root('travel'), monsterName(id), art, this.renderHud.bind(this)),
      startRival: (data: BattleSceneData) => this.startBattle(data, { type: 'aomori-rival' }),
      refresh: () => {
        for (const gate of this.regionGates.values()) this.syncGate(gate);
        this.syncLockedTransitions();
        this.renderHud();
      },
    };
  }
  private storyCompanion(): { id: string; name: string } | undefined {
    const game = this.gs();
    const id = game ? storyCompanionId(game) : null;
    return id ? { id, name: this.content()?.monsters.get(id)?.name ?? id } : undefined;
  }

  /** 裏ステージの ラスボス（歴史上の 人物）：いちばん おくの へやに 立つ。見た目は ほかの ボスと 同じ「？」マーク */
  private addLastBoss(tx: number, ty: number, area: Area | undefined): void {
    const def = area?.secret ? this.content()?.monsters.get(area.secret.boss) : undefined;
    if (!area || !def || this.devAll() || this.gs()?.progress.eventsDone.includes(lastBossFlag(area.id)))
      return;
    this.lastBoss = this.bossMarker(tx, ty, def);
  }

  /** ラスボスは 名前を かくさない（その土地の 歴史上の 人物が 名のって しょうぶを いどむ） */
  private async confrontLastBoss(): Promise<void> {
    const lb = this.lastBoss;
    if (!lb || this.busy || this.inBattle) return;
    this.busy = true;
    this.standStill();
    const choice = await this.choose(
      [
        { speaker: lb.def.name, text: lb.def.fieldLine ?? t('field.bossBlock') },
        { text: t('field.bossAsk') },
      ],
      [t('ui.yes'), t('ui.no')],
    );
    if (choice !== 0) await this.talk([{ text: t('field.bossLater') }]);
    this.busy = false;
    if (choice !== 0) return;
    this.startBattle(
      { enemyId: lb.def.id, level: this.heroLevel(), zone: 'dungeon', isBoss: true },
      { type: 'last-boss' },
    );
  }

  /** ラスボスに かった：しるし（progress.eventsDone）を のこして「？」を けす */
  private async lastBossDefeated(): Promise<void> {
    const lb = this.lastBoss;
    const area = this.currentArea();
    const gs = this.gs();
    if (!lb || !area || !gs) return;
    this.busy = true;
    const reward = rewardMarkedBoss(gs, lastBossFlag(area.id), 3);
    this.setGame(reward.state);
    this.lastBoss = null;
    this.dismissBoss(lb);
    await this.wait(650);
    playSfx('victory');
    const epilogue = tOpt(`field.lastBossAfter.${area.id}`);
    await this.talk([
      ...(epilogue ? [{ speaker: lb.def.name, text: epilogue }] : []),
      ...lastBossStoryLines(area.id, gs.player.name),
      { text: t('field.lastBossDown', { name: lb.def.name, stage: area.secret?.name ?? area.name }) },
      ...(reward.awarded > 0 ? [{ text: t('field.trialCoreReward', { n: reward.awarded }) }] : []),
    ]);
  }

  /** かぎの かかった入口がまだ開いていないか。 */
  private isLocked(tile: number): boolean {
    return isTransitionLocked(
      this.lockedGates.get(tile),
      this.currentArea(),
      this.gs()?.progress,
      this.devAll(),
    );
  }

  /** 進行や開発者モードが変わった直後に、入口の暗い表示をロック状態へそろえる。 */
  private syncLockedTransitions(): boolean {
    return syncTransitionLocks(this.lockedGates, this.transitionIcons, (tile) => this.isLocked(tile));
  }

  /** まだ開かない入口に乗った理由を伝える。 */
  private async talkLocked(tile: number): Promise<void> {
    if (this.busy) return;
    this.busy = true;
    this.standStill();
    playSfx('miss');
    const key =
      this.lockedGates.get(tile) === 'regionBosses' ? 'field.regionBossesRemain' : 'field.secretLocked';
    await this.talk([{ text: t(key) }]);
    this.busy = false;
  }

  // ───────────────────────── 町の人・宝箱 ─────────────────────────

  private async talkNpc(npc: Npc): Promise<void> {
    this.busy = true;
    const [px, py] = this.playerTile();
    const nx = Math.floor(npc.sprite.x / TILE);
    const ny = Math.floor(npc.sprite.y / TILE);
    const toward: Dir =
      Math.abs(px - nx) > Math.abs(py - ny) ? (px < nx ? 'left' : 'right') : py < ny ? 'up' : 'down';
    npc.sprite.setFrame(walkFrame(toward, 1));
    npc.facing = toward;
    const currentGame = this.gs();
    const sourceLines = (currentGame && haruDialogue(npc.key, currentGame)) ?? npc.lines;
    const lines = sourceLines.map((l) => ({ ...l, speaker: l.speaker ?? npc.name }));
    if (npc.key === 'npc-iwate-musubi' && currentGame && !hasStoryCompanion(currentGame)) {
      await this.talk(lines);
      await this.chooseStoryCompanion();
      npc.sprite.setFrame(walkFrame('down', 1));
      npc.facing = 'down';
      this.busy = false;
      return;
    }
    // しごとの ある人は、あいさつの あとに しごとを してくれる
    switch (npc.role) {
      case 'review-exchange':
        await this.talk(lines);
        await openReviewExchange({
          getGame: () => this.gs()!,
          items: this.content()!.items,
          persistence: this.registry.get(GAME_PERSISTENCE_PORT_KEY) as GamePersistencePort | undefined,
          townMenu: (make, act) => this.townMenu(make, act),
        });
        break;
      case 'shop':
        await this.talk(lines);
        await this.openShop(npc.name);
        break;
      case 'smith':
        await this.talk(lines);
        if (equipmentUnlocked(this.gs()!)) await this.openSmith(npc.name);
        else await this.talk([{ speaker: npc.name, text: t('field.equipLocked') }]);
        break;
      case 'barber':
        await this.talk(lines);
        await this.openBarber(npc.name);
        break;
      case 'board':
        await this.talk(lines);
        await this.openBoard(npc.name);
        break;
      case 'inn':
        await this.innTalk(npc.name, lines);
        break;
      case 'dex':
        await this.dexTalk(npc.name, lines);
        break;
      case 'arena':
        // しょうぶが はじまったら バトルへ（busy は arenaTalk が もどす）
        if (await this.arenaTalk(npc.name, lines)) return;
        break;
      case 'ferry':
        // 船に のったら マップが かわる（busy は switchMap が もつ）
        if (await this.ferryTalk(npc)) return;
        break;
      default:
        await this.talk(lines);
        await this.villagerGiftTalk(npc);
    }
    npc.sprite.setFrame(walkFrame('down', 1));
    npc.facing = 'down';
    this.busy = false;
  }

  /** 一般の町人だけが、壁や出入口を避けて初期位置の近くをゆっくり歩く。 */
  private updateWanderingNpcs(time: number): void {
    if (this.kind() !== 'town') return;
    advanceWanderingNpcs({
      time,
      npcs: this.npcs,
      blocked: this.blocked,
      player: this.playerTile(),
      tileSize: TILE,
      stepMs: STEP_MS,
      inside: (x, y) => this.inside(x, y),
      indexOf: (x, y) => this.idx(x, y),
      isBlocked: (x, y) => this.isBlocked(x, y),
      isTransition: (index) => this.transitions.has(index),
      randomInt: (min, max) => this.rng.int(min, max),
      frame: walkFrame,
      tweens: this.tweens,
      now: () => this.time.now,
      onSettled: (npc) => {
        if (npc.persistState) this.checkpointField();
      },
    });
  }

  /** 町の人（talk）：はじめて 話したときだけ、しごとに おうじた おみやげを くれる（カットイン → 説明 → もらった！） */
  private async villagerGiftTalk(npc: Npc): Promise<void> {
    const gs = this.gs();
    const c = this.content();
    if (!gs || !c) return;
    const key = giftKey(this.mapKey, npc.key);
    if (gs.progress.counters[key]) return;
    const reward = villagerGift(this.currentArea(), npc.key, c.items);
    await this.talk([{ speaker: npc.name, text: t('field.townGift') }]);
    const first = reward.items?.[0];
    const item = first && c.items.get(first.itemId);
    playSfx('discover');
    if (item) await this.itemCutin(item, item.name, t('field.giftFound'));
    const current = this.gs();
    if (!current || current.progress.counters[key]) return;
    const applied = applyReward(current, reward);
    applied.state.progress.counters[key] = 1;
    this.setGame(applied.state);
    playSfx('select');
    const out: DialogueLine[] = [];
    if (item?.blurb) out.push({ speaker: npc.name, text: item.blurb });
    out.push(...fieldRewardDialogue(applied.lines, this.content()));
    await this.talk(out);
  }

  /**
   * 町の人の しごとの画面（おみせ・かじや・けいじばん）を出して、とじるまで待つ。
   * act が 中身を かえたら（かった・つくった）同じ画面を 作りなおし、act の ひとことを 出す
   */
  private townMenu(make: TownMenuViewFactory, act: TownMenuAction): Promise<void> {
    return presentTownMenu({
      root: this.root('travel'),
      makeView: make,
      act,
      onClose: () => {
        this.inputLockUntil = this.time.now + 250;
        this.waitRelease = true;
      },
    });
  }
  private async openShop(speaker: string): Promise<void> {
    const c = this.content();
    const area = this.currentArea();
    if (!c || !area) return;
    const stock = shopStock(area, c.items);
    while (true) {
      await runPendingMusubiDamaInstructions(
        () => this.gs(),
        (game) => this.setGame(game),
        (lines) => this.talk(lines),
      );
      const choice = await this.choose(
        [{ speaker, text: t('field.townShopAsk') }],
        [t('field.townShopBuyChoice'), t('field.townSell'), t('field.townShopLeave')],
      );
      if (choice < 0 || choice === 2) break;
      const mode = choice === 0 ? 'buy' : 'sell';
      await this.townMenu(
        () => {
          const gs = this.gs()!;
          const rows = shopRows(stock, c.items, gs, mode);
          return {
            title: t(mode === 'buy' ? 'field.townShopBuyChoice' : 'field.townSell'),
            icon: 'role-shop',
            gold: gs.player.gold,
            rows,
            empty: t(mode === 'buy' ? 'field.townLater' : 'field.townNothingToSell'),
            purchase: mode === 'buy',
            keys: mode === 'sell' ? t('field.townShopKeys') : undefined,
          };
        },
        (key) => {
          const gs = this.gs();
          if (key.startsWith('sell:')) {
            const itemId = key.slice('sell:'.length);
            const item = c.items.get(itemId);
            const next = gs && item && sellItem(gs, item);
            if (!next) {
              playSfx('miss');
              return t('field.townCantSell');
            }
            this.setGame(next);
            playSfx('select');
            return t('field.townSold', { item: item.name });
          }
          const e = stock.find((s) => s.itemId === key);
          const next = gs && e && buyItem(gs, e);
          if (!next) {
            playSfx('miss');
            return shopPurchaseBlockLabel(gs, e) ?? t('field.townPoor');
          }
          this.setGame(recordMusubiDamaPurchase(next, key));
          playSfx('select');
          return t('field.townBought', { item: c.items.get(key)?.name ?? key });
        },
      );
    }
    await this.talk([{ speaker, text: t('field.townShopBye') }]);
  }

  private async openBarber(speaker: string): Promise<void> {
    await openBarberFlow({
      speaker,
      getGame: () => this.gs()!,
      setGame: (game) => this.setGame(game),
      heroArt: (look) => this.heroFrameUrl(look),
      townMenu: (make, act) => this.townMenu(make, act),
      talk: (lines) => this.talk(lines),
    });
  }

  /** かじや：レシピと ざいりょうで そうびを つくる */
  private async openSmith(speaker: string): Promise<void> {
    const c = this.content();
    if (!c) return;
    await this.townMenu(
      () => {
        const gs = this.gs()!;
        const rows = smithRows(knownRecipes(c.recipes.values(), gs), c.items, gs);
        return {
          title: t('field.roleSmith'),
          icon: 'role-smith',
          gold: gs.player.gold,
          rows,
          empty: t('field.townSmithEmpty'),
          keys: t('field.townSmithKeys'),
        };
      },
      (key) => {
        const gs = this.gs();
        const r = c.recipes.get(key);
        const next = gs && r && craft(gs, r);
        if (!next || !r) {
          playSfx('miss');
          return t('field.townCantCraft');
        }
        this.setGame(next);
        playSfx('recruit');
        this.cameras.main.flash(200, 255, 255, 255);
        return t('field.townCrafted', { item: c.items.get(r.result.itemId)?.name ?? key });
      },
    );
    await this.talk([{ speaker, text: t('field.townLater') }]);
  }

  /** けいじばん：たのみごとを うける → たっせいしたら ほうこくして ごほうび */
  private async openBoard(speaker: string): Promise<void> {
    const c = this.content();
    const area = this.currentArea();
    if (!c || !area) return;
    const missions = missionsFor(area, c.monsters, c.items, {
      defeat: (name, n) => t('field.missionDefeat', { name, n }),
      collect: (item, n) => t('field.missionCollect', { item, n }),
    });
    const rewards: DialogueLine[] = [];
    await this.townMenu(
      () => {
        const gs = this.gs()!;
        const rows = missionRows(missions, c, gs);
        return {
          title: t('field.roleBoard'),
          icon: 'role-board',
          gold: gs.player.gold,
          rows,
          empty: t('field.townBoardEmpty'),
          keys: t('field.townBoardKeys'),
        };
      },
      (key) => {
        const gs = this.gs();
        const m = missions.find((x) => x.id === key);
        if (!gs || !m) return null;
        if (missionStatus(gs, m) === 'new') {
          this.setGame(acceptMission(gs, m));
          playSfx('select');
          return t('field.townAccepted', { title: m.title });
        }
        const done = completeMission(gs, m);
        if (!done) {
          playSfx('miss');
          return null;
        }
        this.setGame(done.state);
        playSfx('recruit');
        rewards.push(...fieldRewardDialogue(done.lines, this.content()));
        return t('field.townThanks');
      },
    );
    this.renderHud();
    await this.talk([...rewards, { speaker, text: t('field.townLater') }]);
  }

  /** やどや：とまると HP・MP が ぜんかい。負けたら ここに もどる（会話フローは overworld/innFlow） */
  private innTalk(speaker: string, lines: DialogueLine[]): Promise<void> {
    return runInnTalk(
      {
        gs: () => this.gs(),
        bank: () => this.registry.get('bank') as QuestionBank | undefined,
        choose: (l, choices) => this.choose(l, choices),
        talk: (l) => this.talk(l),
        reviewMistakes: (s, bank) => this.reviewMistakes(s, bank),
        quizChallenge: () => this.innQuizChallenge(),
        stay: (reviewed, price, onFree) => this.stayAtInn(reviewed, price, onFree),
        restScene: async () => {
          const cam = this.cameras.main;
          cam.fade(400, 0, 0, 0);
          await this.wait(900);
          playSfx('recruit');
          cam.fadeIn(400, 0, 0, 0);
          await this.wait(400);
          this.renderHud();
        },
      },
      speaker,
      lines,
      this.registry.get('loadAdvancedPracticeBank') as (() => Promise<QuestionBank>) | undefined,
    );
  }
  /** 宿泊を確定して保存する。price を渡すとその金額で泊まる（0＝無料宿泊）。 */
  private async stayAtInn(
    reviewed: number,
    price: number | undefined,
    onFree: () => Promise<void>,
  ): Promise<GameState | null> {
    const c = this.content();
    const persistence = this.registry.get(GAME_PERSISTENCE_PORT_KEY) as GamePersistencePort | undefined;
    if (!c || !persistence) return null;
    const [x, y] = this.playerTile();
    return commitInnStay({
      getGame: () => this.gs(),
      persist: async (state) => {
        await persistence.commit(this.prepareFieldState(state));
        this.refreshHeroLook();
      },
      max: (game) => heroFromGameState(game, c).stats,
      inn: { map: this.mapKey, x: x * TILE + 8, y: y * TILE + 8 },
      reviewed,
      ...(price === undefined ? {} : { price }),
      onFree,
    });
  }

  /** やどやのチャレンジ問題を1問出す。正解なら true、間違いなら false、出題できなければ null。 */
  private async innQuizChallenge(): Promise<boolean | null> {
    const runtime = this.reviewRuntime();
    return runtime ? runInnQuizChallenge(this.root('fx'), runtime) : null;
  }

  private reviewRuntime(bank = this.registry.get('bank') as QuestionBank | undefined) {
    const content = this.content();
    return content && bank
      ? {
          content,
          bank,
          gs: () => this.gs(),
          setGame: (gs: GameState) => this.setGame(gs),
          rng: this.rng,
          speak: this.speak,
        }
      : undefined;
  }

  private async reviewMistakes(speaker: string, bank?: QuestionBank): Promise<number> {
    const runtime = this.reviewRuntime(bank);
    return runtime
      ? runInnReview(this.root('fx'), runtime, (n) =>
          this.talk([{ speaker, text: t('field.townInnReviewStart', { n }) }]),
        )
      : 0;
  }

  /** ずかんがかり：その県で 見つけた めいしょ・とくさんの数を おしえて、DEX_STEP こ ごとに ごほうび */
  private async dexTalk(speaker: string, lines: DialogueLine[]): Promise<void> {
    const gs = this.gs();
    const area = this.currentArea();
    if (!gs || !area) {
      await this.talk(lines);
      return;
    }
    const { progress: p, reward: got } = evaluateDexClerk(gs, area);
    const out: DialogueLine[] = [
      ...lines,
      { speaker, text: t('field.townDexCount', { area: area.name, n: p.found, total: p.total }) },
      { speaker, text: t('field.townDexMonsters', { n: gs.dex.monsters.length }) },
    ];
    if (got) {
      this.setGame(got.state);
      playSfx('recruit');
      out.push(
        { speaker, text: t('field.townDexReward') },
        ...fieldRewardDialogue(got.lines, this.content()),
      );
    }
    if (p.found >= p.total) out.push({ speaker, text: t('field.townDexAll') });
    else
      out.push({
        speaker,
        text: t('field.townDexNext', { n: Math.min(DEX_STEP - (p.found % DEX_STEP), p.total - p.found) }),
      });
    await this.talk(out);
  }

  /** たいせんじょう：content/arena/rivals.json のライバルを選んで対戦する。 */
  private async arenaTalk(speaker: string, lines: DialogueLine[]): Promise<boolean> {
    const c = this.content();
    if (!c) return false;
    const rival = await chooseArenaRival(c, this.gs(), speaker, lines, {
      choose: (dialogue, choices) => this.choose(dialogue, choices),
      talk: (dialogue) => this.talk(dialogue),
    });
    if (rival === null) return false;
    const lead = rival?.monsters[0];
    if (!rival || !lead || !c.monsters.has(lead.monsterId)) {
      await this.talk([{ speaker, text: t('field.townLater') }]);
      return false;
    }
    await this.talk([
      { speaker: rival.name, text: rival.intro },
      {
        speaker,
        text: t('field.townArenaMatch', {
          name: rival.name,
          monster: c.monsters.get(lead.monsterId)?.name ?? lead.monsterId,
        }),
      },
    ]);
    this.busy = false;
    this.startBattle(
      { enemyId: lead.monsterId, level: lead.level, zone: 'field' },
      { type: 'arena', opponentId: rival.id },
    );
    return true;
  }

  private async arenaAfter(opponentId: string, won: boolean): Promise<void> {
    await this.wait(350);
    const gs = this.gs();
    // ライバルが 見つからないときは これまでの Lv3・60G そうとうで あつかう
    const rival = this.content()?.rivals.get(opponentId) ?? { id: opponentId, heroLevel: 3 };
    if (won && gs) {
      this.setGame(applyArenaVictory(gs, rival));
      playSfx('recruit');
    }
    const speaker =
      [...this.npcs.values()].find((npc) => npc.role === 'arena')?.name ??
      this.content()?.rivals.get(opponentId)?.name ??
      opponentId;
    await this.talk([
      {
        speaker,
        text: won
          ? t('field.townArenaWin', { n: arenaPrize(rival.heroLevel), x: arenaVictoryXp(rival.heroLevel) })
          : t('field.townArenaLose'),
      },
    ]);
  }

  /** 宝箱：なにが出ても 特産品と同じように カットイン「たからもの ゲット！」→ どうぐの説明 → てに いれた！ */
  private async openChest(chest: Chest): Promise<void> {
    if (chest.specialty) return this.openSpecialty(chest, chest.specialty);
    const gs = this.gs();
    if (!gs) return;
    await this.fieldFlow.run('chest', async ({ throwIfCancelled }) => {
      this.standStill();
      const speaker = t('field.chest');
      if (gs.progress.chestsOpened.includes(chest.key)) {
        await this.talk([{ speaker, text: t('field.chestEmpty') }]);
        return;
      }
      const item = this.chestItem(chest);
      const name = item?.name ?? chest.itemName;
      chest.sprite.setTexture('fld.chest.open');
      playSfx('chest');
      await this.itemCutin(item, name);
      throwIfCancelled();
      const current = this.gs();
      if (!current || current.progress.chestsOpened.includes(chest.key)) return;
      const { state: next, received } = applyChestReward(current, chest, item);
      this.setGame(next);
      playSfx('select');
      await this.talk(regularChestRewardLines(speaker, name, received, item?.blurb, t));
    });
  }

  /**
   * 宝箱の中身のどうぐ。マップの itemId が content に無いときは、
   * 名前（itemName）が同じどうぐにする（りんご → aomori-ringo）
   */
  private chestItem(chest: Chest): Item | undefined {
    const items = this.content()?.items;
    return (
      items?.get(chest.itemId) ??
      [...(items?.values() ?? [])].find((it) => kana(it.name) === kana(chest.itemName))
    );
  }

  /** 宝箱から出たものの カットイン（特産品と同じ見た目）。絵は その どうぐの アイコン（itemIcons）、無ければ宝箱のアイコン */
  private itemCutin(item: Item | undefined, name: string, title = t('field.treasureFound')): Promise<void> {
    const presentation = itemKindPresentation(item?.kind, t);
    return this.show('fx', (done) =>
      h(LandmarkCutin, {
        title,
        name,
        ...presentation,
        image: item ? itemIconUrl(item) : undefined,
        icon: 'chest',
        onDone: done,
      }),
    );
  }

  /** 特産品の宝箱：（はじめてなら カットイン）→ 特産品の説明 → アイテムを もらう → 図鑑にのる */
  private async openSpecialty(chest: Chest, sp: NonNullable<Chest['specialty']>): Promise<void> {
    const gs = this.gs();
    if (!gs) return;
    await this.fieldFlow.run('chest', async ({ throwIfCancelled }) => {
      this.standStill();
      const guide: DialogueLine = { speaker: t('field.specialtySpeaker'), text: sp.motif.blurb };
      const box = t('field.chest');
      if (gs.dex.motifs.includes(sp.stamp)) {
        await this.talk([guide, { speaker: box, text: t('field.chestEmpty') }]);
        return this.checkMeisan();
      }
      playSfx('discover');
      // 特産品の カットインの絵は、その どうぐの アイコン
      const spItem = this.content()?.items.get(chest.itemId);
      await this.cutin(
        sp.area.id,
        sp.motif,
        t('field.specialtyFound'),
        spItem ? itemIconUrl(spItem) : undefined,
      );
      throwIfCancelled();
      const item = this.content()?.items.get(chest.itemId);
      const current = this.gs();
      if (!current || current.dex.motifs.includes(sp.stamp)) return;
      const content = this.content();
      const gain = content
        ? specialtyTreasureGain(current, chest.itemId, content.areas, content.items)
        : null;
      const { state: next, received } = applyChestReward(current, chest, item);
      this.setGame(next);
      playSfx('chest');
      chest.sprite.setTexture('fld.chest.open');
      this.renderHud();
      // 説明を先に出してから、アイテムを わたす
      const lines = specialtyRewardLines({
        guide,
        box,
        itemName: chest.itemName,
        count: received,
        heal: item?.use?.heal,
        stampCount: this.stampCount(),
        gain,
        translate: t,
      });
      await this.talk(lines);
      throwIfCancelled();
      await this.checkMeisan();
    });
  }

  /** 歩数エンカウント。フィールドでは現在の地面に対応する出現表を使う。 */
  private checkRandomEncounter(suppressed = false): void {
    if (this.devAll()) return;
    const area = this.currentArea();
    const gs = this.gs();
    if (!area || !gs) return;
    const firstWild = aomoriFirstWild(this.mapKey, gs);
    if (firstWild && !suppressed) this.startBattle(firstWild, { type: 'aomori-first-wild' });
    if (
      firstWild ||
      (this.mapKey === 'aomori-field' &&
        this.currentRegion === 'nebuta' &&
        aomoriKagurabiPhase(gs) !== 'inactive')
    )
      return;
    const [x, y] = this.playerTile();
    const backgroundTile = this.map.getTileAt(x, y, true, 'background')?.index;
    const ground = zoneForMap(this.mapKey) === 'field' && this.player ? groundOfTile(backgroundTile) : null;
    const result = resolveEncounterStep({
      state: this.encounterPolicyState,
      context: {
        mapKey: this.mapKey,
        area,
        backgroundTile,
        ground,
        region: this.currentRegion,
        unlocks: {
          gated: this.content()!.unlockableMonsters,
          unlocked: gs.progress.unlockedMonsters,
        },
      },
      rng: this.rng,
      heroLevel: () => this.heroLevel(),
      suppressed,
    });
    this.encounterPolicyState = result.state;
    if (result.battle)
      this.startBattle(
        this.mapKey === 'aomori-field' && this.currentRegion === 'sannai' && aomoriMusubiPending(gs)
          ? { ...result.battle, enemyId: this.rng.pick(AOMORI_MUSUBI_WILD), level: 3 }
          : result.battle,
      );
  }

  /** 立っている マスの 地面（フィールド・島だけ。町・ダンジョンは null） */
  private groundHere(): Ground | null {
    const k = this.kind();
    if ((k !== 'field' && k !== 'enclave') || !this.player) return null;
    const [x, y] = this.playerTile();
    return groundOfTile(this.map.getTileAt(x, y, true, 'background')?.index);
  }
  /** 白く 2 回ちらついてから 暗転 → バトルへ（画面は回さない。Overworld は pause して下に残す） */
  private startBattle(data: BattleSceneData, source: EncounterSource = { type: 'random' }): void {
    if (this.inBattle || this.encounters.active) return;
    this.checkpointField();
    const id = `${this.mapKey}:${++this.encounterSequence}`;
    void this.encounters.start({ id, battle: data, source });
  }

  private async prepareEncounter({ battle, source }: EncounterContext): Promise<void> {
    preloadOrchardBattle({ ...battle, encounterSource: source });
    this.inBattle = true;
    this.standStill();
    render(null, this.root('dialogue'));
    this.renderHud();
    playSfx('encounter');
    const cam = this.cameras.main;
    cam.flash(90, 255, 255, 255);
    this.time.delayedCall(180, () => cam.flash(90, 255, 255, 255));
    this.time.delayedCall(360, () => cam.fade(360, 0, 0, 0));
    await Promise.all([this.wait(760), prepareEncounterImages(this, battle.enemyId, battle.party)]);
  }
  /** encounter id/source を Battle に渡し、Overworld を下層で停止する。 */
  private launchEncounter(context: EncounterContext): void {
    const launch: BattleLaunchData = {
      ...context.battle,
      encounterId: context.id,
      encounterSource: context.source,
      devMode: this.devAll(),
    };
    this.scene.launch('Battle', launch);
    this.scene.pause();
  }
  /** 結果に関係なくフィールドの見た目と入力状態を一度だけ戻す。 */
  private restoreEncounter(): void {
    if (this.scene.isActive('Battle') || this.scene.isPaused('Battle')) this.scene.stop('Battle');
    if (this.scene.isPaused()) this.scene.resume();
    this.inBattle = false;
    this.encounterPolicyState = beginEncounterCooldown(this.encounterPolicyState);
    const cam = this.cameras.main;
    cam.resetFX();
    this.fieldCamera.resetForMap();
    this.fieldCamera.followPlayer(this.playerLocomotion.cameraTarget);
    this.applyLocomotion(this.playerLocomotion.dispatch({ type: 'resume' }));
    cam.fadeIn(300, 0, 0, 0);
    this.renderHud();
  }
  // ───────────────────────── 画面（DOM） ─────────────────────────

  root(name: RootName): HTMLDivElement {
    let el = this.roots.get(name);
    if (!el) {
      el = document.createElement('div');
      el.className = `nq-root-${name}`;
      document.getElementById('ui-layer')!.appendChild(el);
      this.roots.set(name, el);
    }
    return el;
  }

  private cleanupTransientUi(): void {
    for (const name of ['title', 'fx', 'dialogue', 'travel'] as const) render(null, this.root(name));
  }

  /** DOM の部品を出して、閉じられるまで待つ */
  private show(name: RootName, make: (done: () => void) => ComponentChild): Promise<void> {
    return new Promise((resolve) => {
      const root = this.root(name);
      render(
        make(() => {
          render(null, root);
          resolve();
        }),
        root,
      );
    });
  }

  talk(lines: DialogueLine[]): Promise<void> {
    return this.choose(lines).then(() => undefined);
  }

  private async showPrologue(): Promise<void> {
    const gs = this.gs();
    // 操作可能になるまで待ち、到着物語が永久に始まらない状態を防ぐ。
    if ((this.busy && !this.awaitingPrologue) || this.inBattle || !gs) {
      this.time.delayedCall(300, () => void this.showPrologue());
      return;
    }
    this.awaitingPrologue = false;
    this.busy = true;
    this.standStill();
    try {
      await runOpeningSequence({
        mapKey: this.mapKey,
        game: gs,
        root: this.root('dialogue'),
        getGame: () => this.gs() ?? gs,
        setGame: (state) => this.setGame(state),
        talk: (lines) => this.talk(lines),
        afterCutscene: () => {
          this.inputLockUntil = this.time.now + 250;
          this.waitRelease = true;
        },
      });
    } finally {
      this.busy = false;
      this.renderHud();
    }
  }

  private choose(lines: DialogueLine[], choices?: string[]): Promise<number> {
    return presentDialogue(this.root('dialogue'), lines, choices, () => {
      this.inputLockUntil = this.time.now + 250;
      this.waitRelease = true;
      this.game.canvas.dataset.inputReady = 'false';
    });
  }

  renderHud(): void {
    const root = this.root('hud');
    if (this.inBattle) {
      render(null, root);
      return;
    }
    const mapName = this.currentArea()?.name ?? this.placeName().title;
    const action = this.player?.active ? this.fieldActions.view(t, this.activateContextAction) : null;
    let guidance = resolveQuestGuidance({
      game: this.gs(),
      content: this.content(),
      area: this.currentArea(),
      active: this.player?.active,
      kind: this.kind(),
      region: this.currentRegion,
      bosses: this.regionBosses,
      gates: this.regionGates,
      blocked: this.blocked,
      transitions: this.transitions,
      locked: (tile) => this.isLocked(tile),
      areaBoss: this.areaBoss,
      midBoss: this.midBoss,
      links: this.interPrefecture.entries(),
      player: this.player?.active ? this.playerTile() : [0, 0],
      ...aomoriGuidePoints(this.mapKey, this.map, this.roots.get('travel')),
      gateExit: (destination) => {
        const from = this.playerTile();
        for (const delta of [
          [0, -1],
          [1, 0],
          [0, 1],
          [-1, 0],
        ] as const) {
          const [x, y] = [from[0] + delta[0], from[1] + delta[1]];
          if (
            this.regionAt(x, y) === destination &&
            this.movementDecisionAt(from, [...delta]).kind === 'move'
          )
            return this.idx(x, y);
        }
      },
      tracked: this.registry.get('adventureGoal') as
        { areaId: string; id: string; regionId?: string } | undefined,
    });
    const target = guidance?.target;
    const targetVisible =
      this.michiruGuide?.setViewTarget(target, this.playerTile(), this.cameras.main.worldView) ?? false;
    if (guidance && target && this.michiruGuide && (guidance.forceArrow || !targetVisible)) {
      const player = this.playerTile();
      const waypoint = this.michiruGuide.arrowTarget(player, target);
      guidance = {
        ...guidance,
        direction: waypoint ? (directionToTile(player, waypoint) ?? 'none') : 'none',
        marker: waypoint ? (guidanceMarker(player, waypoint) ?? undefined) : undefined,
      };
    }
    render(
      h(FieldHud, {
        map: this.regionMiniView(),
        mapName,
        mapAreaName:
          this.kind() === 'field' ? this.regionDef(this.currentRegion)?.name : this.placeName().title,
        mapLabel: t('field.areaMapOpenFor', { area: mapName }),
        onAreaMap: () => this.openAreaMap(),
        onJournal: (label: string) => this.openAreaMap(true, label),
        menuLabel: t('field.menu'),
        onMenu: () => this.routeFieldInteraction('menu'),
        movementControl: this.gs()?.settings.movementControl,
        touchLayout: this.gs()?.settings.touchLayout,
        onMove: (direction, singleStep) => this.fieldInput.setTouchDirection(direction, singleStep),
        action,
        guidance,
        showDirection: guidance?.direction === 'map' || guidance?.forceArrow || (!!target && !targetVisible),
        dev: this.devAvailable()
          ? {
              label: t(this.devAll() ? 'field.devOn' : 'field.devLabel'),
              on: this.devAll(),
              onToggle: () => this.toggleDev(),
            }
          : undefined,
      }),
      root,
    );
  }

  private movementDecisionAt(from: [number, number], delta: [number, number]) {
    return movementDecision({
      from,
      delta,
      inside: (x, y) => this.inside(x, y),
      indexOf: (x, y) => this.idx(x, y),
      midBossTile: this.midBoss?.tile ?? null,
      regionBossAt: (index) => this.regionBosses.get(index),
      gateAt: (index) => this.regionGates.get(index),
      gateOpen: (gate) => this.gateOpen(gate),
      interPrefectureAt: (index) => this.interPrefecture.at(index),
      interPrefectureOpen: (link) => this.interPrefecture.isOpen(link),
      areaBossTile: this.areaBoss?.tile ?? null,
      lastBossTile: this.lastBoss?.tile ?? null,
      blocked: (x, y) =>
        this.isBlocked(x, y) ||
        (this.kind() === 'town' && isNpcDestinationReserved(this.npcs.values(), this.idx(x, y))),
      canTraverse: (fromX, fromY, toX, toY) =>
        canTraverseElevation(
          elevationAt(this.terrainElevation, fromX, fromY),
          elevationAt(this.terrainElevation, toX, toY),
        ),
    });
  }

  private async openMichiruGuide(): Promise<void> {
    if (this.busy || this.inBattle || this.moving) return;
    const areaId = this.currentArea()?.id;
    const world = this.content()?.world;
    const links = this.interPrefecture.values();
    const key = currentMichiruGuideKeyFromLinks([this.gs(), this.kind(), areaId, world, links]);
    this.busy = true;
    this.standStill();
    await this.talk([{ speaker: t('field.prologueFairy'), text: t(`field.michiruGuide.${key}.text`) }]);
    this.busy = false;
  }

  /** 開発者モードのボタンを出すか。本番ホストではクエリ指定でも公開しない。 */
  private devAvailable(): boolean {
    return isLocalDevelopmentUrl(new URL(location.href), import.meta.env.DEV);
  }

  /** 開発者モード中：全地域へ移動でき、教材ロードマップも全開放する（counters の dev:all）。 */
  devAll(): boolean {
    return developerTravelActive(this.gs(), this.devAvailable());
  }
  private toggleDev(): void {
    const gs = this.gs();
    if (!gs || this.busy || this.inBattle || this.moving) return;
    const world = this.content()?.world;
    if (!world) return;
    const change = toggleDeveloperTravel(gs, world, this.mapKey, this.playerTile(), this.content()?.areas);
    this.setGame(change.game);
    for (const gate of this.regionGates.values()) this.syncGate(gate);
    this.syncLockedTransitions();
    this.interPrefecture.sync();
    playSfx(change.enabled ? 'recruit' : 'back');
    if (change.enabled) this.cameras.main.flash(200, 255, 255, 255);
    this.renderHud();
    this.busy = true;
    this.standStill();
    void this.talk([{ text: t(change.enabled ? 'field.devEnabled' : 'field.devDisabled') }]).then(() => {
      this.busy = false;
      this.switchMap({
        targetMap: change.targetMap,
        spawnName: 'spawn',
        tile: change.targetTile,
        exactSpawn: true,
        reason: 'script',
      });
    });
  }

  private openMenu(playOpenSfx = true): void {
    const c = this.content();
    if (!c || this.inBattle || this.busy || this.moving) return;
    this.busy = true;
    this.standStill();
    if (playOpenSfx) playSfx('select');
    const root = this.root('travel');
    const close = () => {
      playSfx('back');
      render(null, root);
      this.busy = false;
      this.inputLockUntil = this.time.now + 250;
      this.waitRelease = true;
      this.renderHud();
    };
    const draw = (tab: MenuTab, focusKey?: string, message: string | null = null, initialHome = true) => {
      if (tab === 'mistakes') {
        const runtime = this.reviewRuntime();
        if (runtime)
          return openMistakeNotebook(
            root,
            runtime,
            () => draw('bag'),
            close,
            this.registry.get('loadAdvancedPracticeBank') as (() => Promise<QuestionBank>) | undefined,
          );
      }
      const view = this.menuView(tab);
      render(
        h(MenuOverlay, {
          tab,
          tabs: menuTabs(this.gs()?.learning.mistakes.length ?? 0),
          entries: view.entries,
          party: menuParty(this.gs(), c, () => this.heroFrameUrl()),
          roadmapView: (bookshelfOnly) => this.roadmapViewModel(bookshelfOnly),
          developerMode: this.devAll(),
          summary: view.summary,
          empty: view.empty,
          message,
          focusKey,
          initialHome,
          onTab: (next: MenuTab) => draw(next),
          onBag: () => {
            render(null, root);
            this.busy = false;
            this.openBag(undefined, null, undefined, true);
          },
          onSettings: () => drawSettings(tab),
          onSkills: () => showHeroSkillEditor(root, c, this, () => draw(tab)),
          onAct: (key: string) => draw(tab, key, this.menuAct(tab, key)),
          onRoadmapSelect: (unitId: string) => {
            render(null, root);
            void runRoadmapPractice(this, unitId).finally(() => draw('roadmap', unitId, null, false));
          },
          onSave: () => {
            const game = this.gs();
            return saveFromFieldMenu(
              this.registry,
              game && this.captureFieldState(game),
              () => render(null, root),
              (text, choices) => this.choose([{ text }], choices),
              close,
            );
          },
          onClose: close,
        }),
        root,
      );
    };
    const drawSettings = (tab: MenuTab) =>
      showSettings(
        root,
        this,
        () => draw(tab),
        () => drawParent(tab),
      );
    const drawParent = (tab: MenuTab) => {
      const game = this.gs()!;
      render(
        h(ParentOverlay, {
          game,
          getGame: () => this.gs() ?? game,
          mastery: this.roadmapViewModel().nodes,
          onChange: (next: GameState) => {
            this.setGame(next);
            drawParent(tab);
          },
          onGradeChange: async (grade: GameState['learning']['grade']) => {
            await loadQuestionGrade(this.registry, grade);
            const current = this.gs()!;
            this.setGame({ ...current, updatedAt: Date.now(), learning: { ...current.learning, grade } });
            drawParent(tab);
          },
          onImport: (next: GameState) => applyImportedGame(this, next),
          onClose: () => drawSettings(tab),
        }),
        root,
      );
    };
    draw('roadmap');
  }

  /** タブの 中身 */
  private menuView(tab: MenuTab): { entries: MenuEntry[]; summary?: string; empty: string } {
    const c = this.content()!;
    const gs = this.gs()!;
    return buildMenuView({
      content: c,
      game: gs,
      tab,
      getStats: () => bagItems.heroStats(gs, c),
      revealAll: this.devAll(),
      bank: this.registry.get('bank') as QuestionBank | undefined,
      heroArt: (look) => this.heroFrameUrl(look),
      monsterArt: (monster) => this.monsterArtUrl(monster),
    });
  }
  private roadmapViewModel(bookshelfOnly?: boolean): RoadmapViewModel {
    return buildRuntimeRoadmapViewModel({
      bookshelfOnly,
      content: this.content()!,
      game: this.gs()!,
      questionBank: this.registry.get('bank') as QuestionBank | undefined,
      revealAll: this.devAll(),
      now: Date.now(),
      subjectLabel: (subject: string) => t(`subjects.${subject}`),
    });
  }
  private menuAct(tab: MenuTab, key: string): string | null {
    const c = this.content()!;
    const gs = this.gs()!;
    const max = bagItems.heroStats(gs, this.content()!);
    if (tab === 'equip') {
      const slot = EQUIP_SLOTS.find((s) => `slot:${s}` === key);
      const id = slot && gs.player.equipment[slot];
      const next = slot && unequip(gs, slot);
      if (!next || !id) return null;
      this.commitBagChange(next);
      playSfx('select');
      return t('field.bagUnequipped', { item: c.items.get(id)?.name ?? id });
    }
    const it = c.items.get(key);
    if (!it) return null;
    if (isEquip(it)) return this.equipToBag(gs, it).msg;
    const used = useItem(gs, it, { hp: max.hp, mp: max.mp });
    if (!used) {
      playSfx('miss');
      return t('field.bagFull');
    }
    this.setGame(used.state);
    playSfx('recruit');
    return t('field.bagUsed', { item: it.name, n: used.healed });
  }

  // ───────────────────────── バッグ（なかまと そうびの マス）・しんか ─────────────────────────

  /**
   * バッグ：主人公と、バッグの マス（仲間・そうび）と、あずけている 仲間・そうび を見て、
   * バッグに いれる ⇄ だす、せんとう（バトルで さいしょに出る）を えらぶ、しんかさせる。
   * そのあとは 同じ ものを えらんだまま ひらき直す（message に ひとこと）。
   * key は 'hero' / 'mon:<uid>' / 'eq:<部位>'（バッグの そうび）/ 'inv:<itemId>'（あずけている そうび）
   */
  private openBag(
    focusKey?: string,
    message: string | null = null,
    flashKey?: string,
    returnToMenu = false,
  ): void {
    const c = this.content();
    const gs = this.gs();
    if (!c || !gs || this.inBattle) return;
    const reopen = focusKey !== undefined;
    if (!reopen && (this.busy || this.moving)) return;
    this.busy = true;
    this.standStill();
    if (!reopen) playSfx('select');
    const root = this.root('travel');
    const close = () => {
      render(null, root);
      this.busy = false;
      if (returnToMenu) {
        this.openMenu(false);
        return;
      }
      this.inputLockUntil = this.time.now + 250;
      this.waitRelease = true;
    };
    const view = this.bagView(gs);
    const nameOf = (key: string) => view.all.get(key)?.name ?? '';
    const again = (key: string, msg: string | null, flash?: string) =>
      this.openBag(key, msg, flash, returnToMenu);
    render(
      h(BagOverlay, {
        ...view.props,
        focusKey,
        message,
        flashKey,
        onToggle: (key: string, position?: { x: number; y: number }) => {
          const cur = this.gs();
          const x = view.all.get(key);
          if (!cur || !x) return;
          if (x.kind === 'item') {
            const it = c.items.get(key.slice('item:'.length));
            if (!it) return;
            const next = toggleBattleItem(cur, it);
            if (next === cur) return;
            this.setGame(next);
            playSfx('recruit');
            again(
              key,
              t(next.party.bagItems.includes(it.id) ? 'field.bagAdded' : 'field.bagRemoved', {
                name: it.name,
              }),
            );
            return;
          }
          if (x.kind === 'monster') {
            const changed = bagItems.toggleBagCompanion(cur, key, x.name, c, position);
            if (changed) {
              if (changed.state !== cur) this.commitBagChange(changed.state);
              again(key, changed.message);
            }
            return;
          }
          const slot = EQUIP_SLOTS.find((s) => `eq:${s}` === key);
          const id = slot && cur.player.equipment[slot];
          if (slot && id) {
            const next = unequip(cur, slot);
            if (!next) return;
            this.commitBagChange(next);
            again(`inv:${id}`, t('field.bagRemoved', { name: x.name }));
            return;
          }
          const it = c.items.get(key.slice('inv:'.length));
          if (!it || !isEquip(it)) return;
          const put = this.equipToBag(cur, it, position);
          again(put.ok ? `eq:${it.kind}` : key, put.msg);
        },
        onUse: (key: string) => bagItems.useBagItem(this, c, key, again),
        onLeader: (key: string) => {
          const cur = this.gs();
          if (!cur) return;
          this.setGame(setLeader(cur, key.slice('mon:'.length)));
          again(key, t('field.partyLeaderSet', { name: nameOf(key) }));
        },
        onEvolve: (key: string) => {
          const cur = this.gs();
          const result = cur && bagItems.evolveBagThing(cur, key, nameOf(key), c);
          if (!result) {
            playSfx('miss');
            return;
          }
          this.commitBagChange(result.state);
          playSfx('recruit');
          this.cameras.main.flash(300, 255, 255, 255);
          again(key, result.message, key);
        },
        onGrow: (key: string) => {
          const cur = this.gs();
          if (!cur) return;
          const result = bagItems.growBagThing(cur, key, nameOf(key), c);
          if (result.success) this.setGame(result.state);
          playSfx(result.success ? 'recruit' : 'miss');
          again(result.focusKey, result.message);
        },
        onMove: (key: string, x: number, y: number) => {
          const cur = this.gs();
          if (!cur) return;
          const next = moveBagThing(cur, key, { x, y }, bagContext(cur, c));
          if (!next) {
            playSfx('miss');
            again(key, t('field.bagPlaceBlocked'));
            return;
          }
          this.commitBagChange(next);
          playSfx('move');
          again(key, null);
        },
        onRosterRemove: (key: string) => {
          const cur = this.gs();
          if (!cur) return;
          this.setGame(removeFromRoster(cur, key.slice('mon:'.length)));
          playSfx('back');
          again(key, t('field.bagRosterRemoved', { name: nameOf(key) }));
        },
        onClose: () => (playSfx('back'), close()),
      }),
      root,
    );
  }

  private bagView(gs: GameState) {
    const c = this.content()!;
    const ctx = bagContext(gs, c);
    const usage = bagUsage(gs, ctx);
    const level = heroLevel(gs, c.xp.hero);
    const skills = (ids: string[]) =>
      ids.flatMap((id) => {
        const sk = c.skills.get(id);
        return sk ? [{ name: sk.name, gauge: sk.gauge, scan: sk.effect === 'scan' }] : [];
      });
    const heroC = heroFromGameState(gs, c);
    const heroGrowth = bagItems.heroLevelCapBagThing(gs, level, c, [
      ...gs.progress.titles.map((title) => t('field.bagOwnedTitle', { title })),
      ...adjacencyBonus(gs, ctx, gs.player.baseStats).labels.map(adjacencyBonusText),
    ]);
    const hero: BagThing = {
      key: 'hero',
      kind: 'hero',
      name: gs.player.name,
      icon: null,
      art: this.textures.exists(this.heroTex)
        ? this.textures.getBase64(this.heroTex, walkFrame('down', 1))
        : null,
      cost: 1,
      size: { w: 1, h: 1 },
      inBag: true,
      level,
      ...heroGrowth,
      stats: heroC.stats,
      hp: gs.player.hp,
      experience: {
        current: Math.max(0, gs.player.xp - (c.xp.hero[level - 1] ?? 0)),
        total: Math.max(0, (c.xp.hero[level] ?? c.xp.hero[level - 1] ?? 0) - (c.xp.hero[level - 1] ?? 0)),
        capped: level >= gs.player.levelCap,
      },
      skills: skills(heroC.skills),
    };
    const bagUids = bagMonsterUids(gs);
    const roster = new Set([...bagUids, ...gs.party.reserve]);
    const monster = (o: GameState['party']['owned'][number]): BagThing[] => {
      const def = c.monsters.get(o.monsterId);
      if (!def) return [];
      const m = makeMonster(def, o.level, o.uid);
      const evo = evolutionOf(gs, o, c.monsters);
      const room = evolveRoom(gs, o.uid, ctx);
      const art = this.monsterArtUrl(def);
      const inBag = bagUids.includes(o.uid);
      return [
        {
          key: `mon:${o.uid}`,
          kind: 'monster',
          name: o.nickname ?? def.name,
          icon: art,
          art,
          cost: monsterCost(def.id, c.monsters),
          size: monsterSize(def.id, c.monsters),
          inBag,
          roster: roster.has(o.uid),
          leader: inBag && gs.party.activeUid === o.uid,
          level: o.level,
          ...bagItems.monsterLevelCapBagThing(gs, o, c),
          element: def.element,
          stats: m.stats,
          skills: skills(m.skills),
          blurb: def.dexBlurb,
          evolve: evo
            ? {
                toName: evo.to.name,
                itemName: c.items.get(evo.itemId)?.name ?? evo.itemId,
                need: evo.need,
                have: evo.have,
                ok: evo.ok,
                room: room.ok,
                extra: room.extra,
              }
            : null,
        },
      ];
    };
    const owned = new Map(gs.party.owned.map((o) => [o.uid, o]));
    const stored = bagItems.usableStoredBagThings(gs, c, heroC.stats);
    const inBag = [
      ...bagUids.flatMap((u) => monster(owned.get(u)!)),
      ...bagItems.equippedBagThings(gs, c),
      ...stored.filter((item) => item.kind === 'item' && item.inBag),
    ];
    const outside = [
      ...gs.party.owned.filter((o) => !bagUids.includes(o.uid)).flatMap(monster),
      ...stored.filter((item) => !item.inBag),
    ];
    return {
      all: new Map([hero, ...inBag, ...outside].map((x) => [x.key, x])),
      props: {
        hero,
        inBag,
        outside,
        cells: bagCells(
          [hero, ...inBag].flatMap((x) => {
            const p = gs.party.bagPlacements[x.key];
            const s = x.size ?? { w: 1, h: 1 };
            return p ? [{ key: x.key, x: p.x, y: p.y, w: s.w, h: s.h }] : [];
          }),
          ctx.cols,
          ctx.rows,
        ),
        cols: ctx.cols,
        rows: ctx.rows,
        used: usage.used,
        capacity: usage.capacity,
        over: usage.over,
        nextLevel: nextSlotLevel(level, c.settings.bag),
      },
    };
  }

  /** そうびを バッグに いれる（＝そうびする）。マスが たりなければ いれない。ひとことを かえす */
  private equipToBag(
    gs: GameState,
    it: Item,
    position?: { x: number; y: number },
  ): { ok: boolean; msg: string | null } {
    const c = this.content()!;
    const ctx = bagContext(gs, c);
    const put = putEquip(gs, it, ctx, Date.now(), position);
    if (put.result === 'none') return { ok: false, msg: null };
    if (put.result === 'full') {
      playSfx('miss');
      return {
        ok: false,
        msg: position ? t('field.bagPlaceBlocked') : t('field.bagFullMsg', { free: bagUsage(gs, ctx).free }),
      };
    }
    this.commitBagChange(put.state);
    playSfx('recruit');
    return {
      ok: true,
      msg: t(put.result === 'swapped' ? 'field.bagEquipSwapped' : 'field.bagEquipAdded', { name: it.name }),
    };
  }

  private commitBagChange(next: GameState): void {
    this.setGame(bagItems.clampBagVitals(next, this.content()!));
  }

  /** モンスターの絵（手描き、無ければ属性の形で自動生成）を data URL に。バッグ・ずかんで使う */
  private monsterArtUrl(def: Monster): string {
    return monsterMenuArtUrl(def);
  }

  // ───────────────────────── 県の地図（左上の小さな地図・ワープ） ─────────────────────────

  private regionMiniView(): RegionMiniView | null {
    const base = this.baseMap?.key.endsWith('-field') ? this.baseMap : null;
    return regionMiniMapView({
      data: this.cache.json.get(WORLD_MAP_KEY) as WorldMapData | undefined,
      areaId: this.areaId(),
      base,
      heroOnBase: this.heroOnBase(),
      fallbackAt: () => this.whereAmI()?.at,
      area: this.currentArea(),
      game: this.gs(),
      revealAll: this.devAll(),
    });
  }

  private visitedAreas(): Set<string> {
    return visitedAreaIds(this.areaId(), this.gs(), this.content(), this.devAll());
  }

  private heroOnBase(): [number, number] | null {
    const base = this.baseMap;
    if (base?.key === this.mapKey) return this.player?.active ? this.playerTile() : null;
    return base?.indoorEntrance ?? null;
  }

  /** 地図に出すマップのキー：フィールド・島ならそのマップ、町・ダンジョンなら その県のフィールド */
  private baseKey(): string {
    const k = this.kind();
    if (k === 'field' || k === 'enclave') return this.mapKey;
    return this.currentArea()?.mapKeys?.field ?? `${this.areaId()}-field`;
  }

  private readBaseMap(): BaseMap | null {
    const key = this.baseKey();
    const json = this.cache.tilemap.get(key)?.data as TiledMapSource<TiledObject> | undefined;
    const map = mapBaseFromTiled(key, json);
    if (!map) return null;
    return {
      name: ENCLAVES.find((e) => e.enclaveId === key)?.name ?? this.currentArea()?.name ?? key,
      indoorEntrance: mapEntranceTile(map, this.mapKey),
      ...map,
    };
  }

  private areaMapView(): AreaMapView | null {
    const base = this.baseMap;
    return areaMapView({
      base,
      area: this.currentArea(),
      game: this.gs(),
      currentMapKey: this.mapKey,
      heroTile: this.player?.active ? this.playerTile() : null,
      region: base?.key.endsWith('-field') ? this.regionMiniView() : null,
      revealAll: this.devAll(),
    });
  }

  /** ワープできる「いったことの ある ばしょ」：入ったことのある町・ダンジョン・島と、見つけた名所 */
  private places(): MapPlace[] {
    return mapPlaces({
      base: this.baseMap,
      area: this.currentArea(),
      game: this.gs(),
      revealAll: this.devAll(),
      enclaves: ENCLAVES,
      labels: { town: t('field.kindTown'), dungeon: t('field.toDungeon') },
    });
  }

  /** ひらいた地図：県の全体を見て、いったことの ある ばしょ へワープする */
  private openAreaMap(openJournal = false, guidanceLabel?: string): void {
    if (this.busy || this.inBattle || this.moving || this.portraitViewport.matches) return;
    const map = this.areaMapView();
    if (!map || !this.baseMap) return;
    const places = this.places();
    const journal = journalMapProps(map, this.currentArea(), this.gs(), this.content(), this.registry);
    this.busy = true;
    this.standStill();
    playSfx('select');
    const root = this.root('travel');
    const close = () => {
      render(null, root);
      this.busy = false;
      this.inputLockUntil = this.time.now + 250;
      this.waitRelease = true;
    };
    render(
      h(AreaMapOverlay, {
        map,
        title: t('field.areaMap', { name: this.baseMap.name }),
        heroArt: this.heroFrameUrl(),
        places,
        ...journalOpenProps(journal, openJournal, guidanceLabel, this.currentRegion, () => this.renderHud()),
        onGo: (id: string) => {
          const p = places.find((q) => q.id === id);
          if (!p) return;
          close();
          playSfx('warp');
          this.cameras.main.flash(200, 255, 255, 255);
          this.switchMap({ targetMap: p.map, spawnName: p.spawn, tile: p.tile, reason: 'world-map' });
        },
        // 左上の地図から にほんちずへ（ほかの県へ ワープ）
        worldLabel: t('field.worldMap'),
        onWorldMap: () => {
          close();
          playSfx('select');
          this.openWorldMap();
        },
        onClose: () => {
          playSfx('back');
          close();
        },
      }),
      root,
    );
  }

  /** いまいる場所の名前（RubyText）と種類。HUD の窓と、移動したときの場所の名前で使う */
  private placeName(): { title: string; sub: string } {
    return fieldPlaceName(
      this.kind(),
      this.currentArea(),
      this.mapKey,
      this.kind() === 'field' ? this.regionDef(this.currentRegion)?.name : undefined,
    );
  }

  /** 別マップへ移動したときだけ、画面中央に場所の名前を出す。 */
  private showPlaceTitle(): void {
    if (this.registry.get('lastPlaceTitle') === this.mapKey) return;
    this.registry.set('lastPlaceTitle', this.mapKey);
    const { title, sub } = this.placeName();
    void this.show('title', (done) => h(AreaTitle, { key: this.mapKey, name: title, sub, onDone: done }));
  }

  /** にほんちず：地方ごとの地図で、県の進みぐあい（名所・中ボス）を見て、行ったことのある県のフィールドへ行ける */
  private openWorldMap(): void {
    if (this.busy || this.inBattle) return;
    this.busy = true;
    const root = this.root('travel');
    const close = () => {
      render(null, root);
      this.busy = false;
      this.inputLockUntil = this.time.now + 250;
      this.waitRelease = true;
    };
    render(
      h(WorldMapOverlay, {
        regions: this.worldMapRegions(),
        here: this.whereAmI(),
        onGo: (areaId: string) => {
          close();
          this.switchMap({
            targetMap: this.content()?.areas.get(areaId)?.mapKeys?.field ?? `${areaId}-field`,
            spawnName: 'spawn',
            reason: 'world-map',
          });
        },
        onChallengeIslandBoss: (islandId: string) => {
          close();
          void this.challengeIslandBoss(islandId);
        },
        onClose: close,
      }),
      root,
    );
  }

  /** にほんちずの城から地方ボスへ挑戦する。県のしるし不足・クリア済みなら開始しない。 */
  private async challengeIslandBoss(islandId: string): Promise<void> {
    if (this.devAll()) return;
    const content = this.content();
    const gs = this.gs();
    const island = content?.world.islands.find((candidate) => candidate.id === islandId);
    const boss = island ? content?.monsters.get(island.bossId) : undefined;
    if (!content || !gs || !island || !boss || !canChallengeIslandBoss(content.world, islandId, gs.progress))
      return;

    this.busy = true;
    this.standStill();
    const choice = await this.choose(islandBossIntroLines(islandId, boss.name, gs.player.name), [
      t('ui.yes'),
      t('ui.no'),
    ]);
    if (choice !== 0) {
      this.busy = false;
      return;
    }
    this.busy = false;
    this.startBattle(
      { enemyId: boss.id, level: Math.max(1, this.heroLevel()), zone: 'field', isBoss: true },
      { type: 'island-boss', islandId },
    );
  }
  private async islandBossDefeated(islandId: string, signal: AbortSignal): Promise<void> {
    const content = this.content();
    const gs = this.gs();
    if (!content || !gs) return;
    const reward = rewardIslandBoss(gs, content.world, islandId);
    const settled = gs.battle.active;
    const source = settled?.launch.encounterSource;
    const interruptedLegacyEpilogue =
      settled?.phase.kind === 'settled' &&
      source?.type === 'island-boss' &&
      source.islandId === islandId &&
      gs.progress.islandsCleared.includes(islandId);
    if (reward.state === gs && !interruptedLegacyEpilogue) return;
    await this.wait(650);
    playSfx('victory');
    await this.talk(islandBossVictoryLines(islandId, gs, content, reward.awarded));
    signal.throwIfAborted();
    const current = this.gs();
    if (!current) return;
    const completed = rewardIslandBoss(current, content.world, islandId);
    if (completed.state !== current) this.setGame(completed.state);
    this.interPrefecture.sync();
    this.renderHud();
  }
  /** にほんちずの地方と県。地図は public/worldmap.json、名前は content、進みぐあいはセーブから */
  private worldMapRegions(): MapRegionInfo[] {
    return worldMapRegionViews({
      data: this.cache.json.get(WORLD_MAP_KEY) as WorldMapData | undefined,
      content: this.content(),
      game: this.gs(),
      visited: this.visitedAreas(),
      kana,
    });
  }

  /** にほんちずの「いま いる ところ」。フィールドなら、県の陸地の中でのだいたいの位置（左上 0 〜 右下 1）も */
  private whereAmI(): { areaId: string; at?: [number, number] } | null {
    const areaId = this.areaId();
    if (!this.content()?.areas.has(areaId)) return null;
    const col = this.colLayer;
    if (this.kind() !== 'field' || !col) return { areaId };
    const at = worldMapFieldPosition(col, BLOCK_TILE, () => this.playerTile());
    return at ? { areaId, at } : { areaId };
  }

  switchMap(request: MapTransitionRequest, checkpoint = true): void {
    if (checkpoint) this.checkpointField();
    void this.fieldFlow.run('map-transition', ({ signal, scope }) =>
      runMapTransition(
        request,
        createPhaserMapTransitionPorts(this, () => this.cleanupTransientUi(), scope),
        signal,
      ),
    );
  }

  /**
   * 止まった ままの フェードイン（画面に かかった 黒い まく）を 消す。
   * タブが うしろに あると Phaser の カメラの フェードは 進まないので、もどってきた ときなどに よぶ
   */
  private clearStuckFade(): void {
    const fx = this.cameras?.main?.fadeEffect;
    if (fx?.isRunning && !fx.direction) this.cameras.main.resetFX();
  }

  // ───────────────────────── 小道具 ─────────────────────────

  content(): ContentIndex | undefined {
    return this.registry.get('content') as ContentIndex | undefined;
  }

  gs(): GameState | undefined {
    return this.registry.get('game') as GameState | undefined;
  }

  setGame(gs: GameState): void {
    this.registry.set('game', this.prepareFieldState(gs));
    this.refreshHeroLook();
  }
  private prepareFieldState(gs: GameState): GameState {
    const content = this.content();
    const normalized = normalizeHeroLoadout(gs, content);
    const xp = content?.xp.hero;
    return this.captureFieldState(xp ? syncHeroLevel(normalized, xp) : normalized);
  }
  private rememberLocation(x: number, y: number): void {
    this.game.canvas.dataset.playerTile = `${x},${y}`;
    const gs = this.gs();
    const content = this.content();
    if (!gs || !content) return;
    const areaId = this.areaId();
    const interPrefectureArrival = this.pendingInterPrefectureArrival;
    this.pendingInterPrefectureArrival = false;
    const next = persistOverworldLocation(gs, content.world, {
      mapKey: this.mapKey,
      areaId,
      islandId: content.areas.get(areaId)?.island ?? gs.progress.currentIsland,
      areaExists: content.areas.has(areaId),
      tile: [x, y],
      devAll: this.devAll(),
      interPrefectureArrival,
      now: Date.now(),
    });
    if (next !== gs) this.registry.set('game', this.captureFieldState(next, x, y));
  }
  private captureFieldState(gs: GameState, x?: number, y?: number): GameState {
    if (!this.player?.active) return gs;
    const [tileX, tileY] = x === undefined || y === undefined ? this.playerTile() : [x, y];
    return this.fieldResume.captureGameState(gs, {
      mapKey: this.mapKey,
      currentArea: this.areaId(),
      position: { x: tileX * TILE, y: tileY * TILE },
      facing: this.facing,
    });
  }
  private checkpointField(): void {
    const game = this.gs();
    if (game) this.registry.set('game', this.captureFieldState(game));
  }
  private heroLevel(): number {
    const gs = this.gs();
    const xp = this.content()?.xp.hero;
    return enemyScalingLevel(gs && xp ? heroLevel(gs, xp) : (gs?.player.level ?? 1));
  }
  private kind(): MapKind {
    return mapKind(this.mapKey);
  }
  areaId(): string {
    return areaIdFromMapKey(this.mapKey);
  }
  /** このマップの県（content/prefectures） */
  private currentArea(): Area | undefined {
    return this.content()?.areas.get(this.areaId());
  }
  private idx(x: number, y: number): number {
    return y * this.map.width + x;
  }
  private inside(x: number, y: number): boolean {
    return x >= 0 && y >= 0 && x < this.map.width && y < this.map.height;
  }
  private playerTile(): [number, number] {
    return this.playerLocomotion.tile();
  }
  private isBlocked(x: number, y: number): boolean {
    if (this.blocked.has(this.idx(x, y))) return true;
    return this.colLayer?.getTileAt(x, y)?.index === BLOCK_TILE;
  }
  private wait(ms: number): Promise<void> {
    return new Promise((resolve) => this.time.delayedCall(ms, () => resolve()));
  }
  private tweenP(cfg: Phaser.Types.Tweens.TweenBuilderConfig): Promise<void> {
    return new Promise((resolve) => this.tweens.add({ ...cfg, onComplete: () => resolve() }));
  }
}
