import { EventEmitter } from 'node:events';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type Phaser from 'phaser';
import { createBattle } from '../../src/core/battle/engine';
import { makeMonster } from '../../src/core/battle/factory';
import { partyFromGameState } from '../../src/core/battle/setup';
import { beginBattleResume } from '../../src/core/state/battleResume';
import { migrate } from '../../src/core/state/migrations';
import { content as loadContent, deps } from './helpers';
import { preloadOpeningGuest } from '../../src/scenes/battle/aomoriOpeningEncounter';
import { createNewGame } from '../../src/core/state/newGame';
import { AOMORI_FIRST_WILD_COUNTER } from '../../src/core/progression/battleTutorial';
import { placeRegionBoss, preloadRegionBossVisuals } from '../../src/scenes/overworld/bossMarker';
import type { RegionBoss } from '../../src/scenes/overworld/sceneTypes';
import type { ContentIndex } from '../../src/core/content/loader';
import { preloadAomoriRescueVisuals } from '../../src/scenes/overworld/aomoriRescueRoute';
import * as monsterStage from '../../src/scenes/battle/monsterStage';
import { setAssetCatalog } from '../../src/rendering/assetCatalog';
import {
  preloadMapEncounterImages,
  preloadMonsterImages,
  preloadMonsterVisual,
  prepareEncounterImages,
} from '../../src/scenes/battle/preloadMonsterImages';

vi.mock('../../src/scenes/battle/heroAnimation', () => ({ prepareHeroBattleTexture: vi.fn() }));

describe('戦闘の完成モンスター画像', () => {
  beforeEach(() => setAssetCatalog({ files: ['sprites/monsters/iwate-kagurabi.png'] }, '/game'));

  function owned(monsterId: string) {
    return { uid: monsterId + '#1', monsterId, level: 1, levelCap: 10, xp: 0 };
  }

  function scene(cached = false) {
    const load = vi.fn();
    const game = createNewGame({ grade: 1, name: 'ハル' }, 1);
    const lead = owned('iwate-kagurabi');
    game.party.owned.push(lead);
    game.party.team.push(lead.uid);
    game.party.bagPlacements['mon:' + lead.uid] = { x: 1, y: 0, rotated: false };
    const values: Record<string, unknown> = {
      content: {
        monsters: new Map([
          ['iwate-kagurabi', { spriteKey: 'mon.iwate-kagurabi' }],
          ['iwate-izumiko', { spriteKey: 'mon.iwate-izumiko' }],
          ['iwate-kodamaru', { spriteKey: 'mon.iwate-kodamaru' }],
          ['aomori-ringoron', { spriteKey: 'mon.aomori-ringoron' }],
        ]),
      },
      game,
    };
    const spritesheet = vi.fn();
    const events = new EventEmitter();
    const loader = Object.assign(new EventEmitter(), {
      list: { size: cached ? 0 : 1 },
      isLoading: (): boolean => false,
      image: load,
      spritesheet,
      start: vi.fn(),
    });
    const stub = {
      registry: { get: (key: string) => values[key] },
      textures: { exists: () => cached },
      load: loader,
      events,
    };
    return { stub: stub as unknown as Phaser.Scene, load, loader, events, spritesheet, game, values };
  }

  it('フィールドの読込中に確定した初戦の敵を準備し、同じシートを戦闘直前に再取得しない', async () => {
    const { stub, spritesheet, loader } = scene();
    setAssetCatalog({ files: ['sprites/animations/aomori-ringoron-v1.png'] });
    preloadMapEncounterImages(stub, 'aomori-field', undefined, 'aomori-ringoron');
    expect(spritesheet).toHaveBeenCalledOnce();
    expect(loader.start).not.toHaveBeenCalled();
    vi.spyOn(stub.textures, 'exists').mockReturnValue(true);
    loader.list.size = 0;
    await prepareEncounterImages(stub, 'aomori-ringoron');
    expect(spritesheet).toHaveBeenCalledOnce();
    expect(loader.start).not.toHaveBeenCalled();
  });

  it('ロード終了時に使えるアニメの最初の身体枠だけを先に調べる', () => {
    const bounds = vi.spyOn(monsterStage, 'monsterFrameVisibleBounds').mockReturnValue({
      x: 0,
      y: 0,
      width: 64,
      height: 64,
    });
    try {
      const { stub, loader } = scene(true);
      preloadMapEncounterImages(stub, 'aomori-field', undefined, 'aomori-ringoron');
      expect(bounds).not.toHaveBeenCalled();
      loader.emit('postprocess');
      expect(bounds).toHaveBeenCalledWith(stub.textures, 'mon.animation.aomori-ringoron.v1', 0, 128, 128);
      vi.spyOn(stub.textures, 'exists').mockReturnValue(false);
      preloadMapEncounterImages(stub, 'aomori-field', undefined, 'aomori-ringoron');
      loader.emit('postprocess');
      expect(bounds).toHaveBeenCalledOnce();
    } finally {
      bounds.mockRestore();
    }
  });

  it('先読みのシートと立ち絵には期限を設け、欠けた画像は本来の戦闘ロードで再試行する', () => {
    const { stub, spritesheet, load } = scene();
    setAssetCatalog({
      files: ['sprites/animations/aomori-ringoron-v1.png', 'sprites/monsters/aomori-ringoron.png'],
    });
    preloadMapEncounterImages(stub, 'aomori-field', undefined, 'aomori-ringoron');
    const optional = { responseType: 'blob', timeout: 12_000 };
    expect(spritesheet.mock.calls[0]?.[3]).toEqual(optional);
    expect(load.mock.calls[0]?.[2]).toEqual(optional);

    preloadMonsterImages(stub, 'aomori-ringoron');
    expect(spritesheet).toHaveBeenCalledTimes(2);
    expect(load).toHaveBeenCalledTimes(2);
    expect(spritesheet.mock.calls[1]?.[3]).toBeUndefined();
    expect(load.mock.calls[1]?.[2]).toBeUndefined();
  });

  it('通常の初戦では最初のマップの出現表から解放済みの敵だけを準備する', async () => {
    const { stub, values, spritesheet } = scene();
    const content = await loadContent();
    const area = content.areas.get('aomori')!;
    values.content = { ...content, unlockableMonsters: new Set(['aomori-nebutan']) };
    setAssetCatalog({
      files: [
        'sprites/animations/aomori-ringoron-v1.png',
        'sprites/animations/batch-01/aomori-nebutan-v1.png',
      ],
    });
    preloadMapEncounterImages(stub, 'aomori-town', area);
    expect(spritesheet).not.toHaveBeenCalled();
    preloadMapEncounterImages(stub, 'aomori-field', area);
    expect(spritesheet.mock.calls.map(([, url]) => url)).toEqual([
      '/assets/sprites/animations/aomori-ringoron-v1.png',
    ]);
    expect(spritesheet.mock.calls[0]?.[3]).toEqual({ responseType: 'blob', timeout: 12_000 });
    preloadMapEncounterImages(stub, 'aomori-field', area);
    expect(spritesheet).toHaveBeenCalledOnce();
  });

  it('仲間と敵で同じIDがあっても完成PNGは1回だけ読み込む', () => {
    const { stub, load } = scene();
    preloadMonsterImages(stub, 'iwate-kagurabi');
    expect(load.mock.calls.map(([key, url]) => [key, url])).toEqual([
      ['mon.iwate-kagurabi', '/game/assets/sprites/monsters/iwate-kagurabi.png'],
    ]);
  });

  it('完成画像がない敵は仮絵のまま、完成画像のある仲間だけ読み込む', () => {
    const { stub, load } = scene();
    preloadMonsterImages(stub, 'aomori-ringoron');
    expect(load).toHaveBeenCalledTimes(1);
  });

  it('敵の前面アニメと味方の背面用静止画を読み込む', () => {
    setAssetCatalog({
      files: [
        'sprites/monsters/iwate-kagurabi.png',
        'sprites/animations/aomori-ringoron-v1.png',
        'sprites/animations/batch-01/iwate-kagurabi-v1.png',
      ],
    });
    const { stub, spritesheet, load } = scene();
    preloadMonsterImages(stub, 'aomori-ringoron');
    expect(spritesheet.mock.calls.map(([, url]) => url)).toEqual([
      '/assets/sprites/animations/aomori-ringoron-v1.png',
    ]);
    expect(load.mock.calls.map(([, url]) => url)).toEqual(['/assets/sprites/monsters/iwate-kagurabi.png']);
  });

  it('交代できる控えの画像を用意し、編成外の仲間の画像は読まない', () => {
    setAssetCatalog({
      files: ['iwate-kagurabi', 'iwate-izumiko', 'iwate-kodamaru'].map((id) => `sprites/monsters/${id}.webp`),
    });
    const { stub, load, game } = scene();
    const reserve = owned('iwate-izumiko');
    game.party.owned.push(reserve, owned('iwate-kodamaru'));
    game.party.reserve.push(reserve.uid);
    preloadMonsterImages(stub, 'aomori-ringoron');
    expect(load.mock.calls.map(([key]) => key)).toEqual(['mon.iwate-kagurabi', 'mon.iwate-izumiko']);
  });

  it('旧バッグを移行したセーブでは、移行済みの編成を使う', () => {
    setAssetCatalog({
      files: ['sprites/monsters/iwate-kagurabi.webp', 'sprites/monsters/iwate-kodamaru.webp'],
    });
    const { stub, load, game, values } = scene();
    game.party.owned.push(owned('iwate-kodamaru'));
    values.game = migrate({
      ...game,
      schemaVersion: 1,
      party: {
        ...game.party,
        bagPlacements: undefined,
        reserve: undefined,
      },
    }).state;
    preloadMonsterImages(stub, 'aomori-ringoron');
    expect(load.mock.calls.map(([key]) => key)).toEqual(['mon.iwate-kagurabi']);
  });

  it('指定パーティーと戦闘再開時は実際の味方を読む', async () => {
    setAssetCatalog({
      files: ['iwate-kagurabi', 'iwate-izumiko', 'iwate-kodamaru'].map((id) => `sprites/monsters/${id}.webp`),
    });
    const { stub, load, game, values } = scene();
    const content = await loadContent();
    const party = partyFromGameState(game, content);
    party.monsters = [makeMonster(content.monsters.get('iwate-izumiko')!, 2, 'guest')];
    preloadMonsterImages(stub, 'aomori-ringoron', party);
    expect(load.mock.calls.map(([key]) => key)).toEqual(['mon.iwate-izumiko']);

    const enemy = makeMonster(content.monsters.get('aomori-ringoron')!, 2, 'enemy');
    const battle = createBattle({ ally: party, enemy, seed: 'preload' }, await deps());
    battle.ally.monsters = [makeMonster(content.monsters.get('iwate-kodamaru')!, 2, 'saved-guest')];
    const { state } = beginBattleResume(game, {
      launch: {
        enemyId: enemy.refId,
        level: 2,
        zone: 'field',
        encounterId: 'resume',
        encounterSource: { type: 'random' },
      },
      battleState: battle,
      questionSeed: 'preload',
      questionRngState: 1,
      perfectBySubject: {},
    });
    values.game = migrate({ ...state, schemaVersion: 17 }).state;
    load.mockClear();
    preloadMonsterImages(stub, enemy.refId, party);
    expect(load.mock.calls.map(([key]) => key)).toEqual(['mon.iwate-kodamaru']);
  });

  it('リク再戦の助っ人は編成外でも画像を用意する', () => {
    setAssetCatalog({ files: ['sprites/monsters/iwate-kodamaru.webp'] });
    const { stub, load, game } = scene();
    game.party.owned.push(owned('iwate-kodamaru'));
    game.progress.counters['story.aomori.riku'] = 1;
    game.progress.eventsDone.push('story.aomori.musubi.iwate-kodamaru.1');
    preloadOpeningGuest(stub, {
      enemyId: 'aomori-ringoron',
      encounterSource: { type: 'aomori-rival' },
      encounterId: 'riku',
      zone: 'field',
      level: 4,
    });
    expect(load.mock.calls.map(([key]) => key)).toEqual(['mon.iwate-kodamaru']);
  });

  it.each(['complete', 'shutdown'])('フィールドで画像取得を開始し %s で待機を終了する', async (event) => {
    const { stub, loader, events } = scene();
    const pending = prepareEncounterImages(stub, 'aomori-ringoron');
    expect(loader.start).toHaveBeenCalledOnce();
    (event === 'complete' ? loader : events).emit(event);
    await pending;
    expect(loader.listenerCount('complete')).toBe(0);
    expect(loader.listenerCount('filecomplete')).toBe(0);
    expect(loader.listenerCount('loaderror')).toBe(0);
    expect(events.listenerCount('shutdown')).toBe(0);
  });

  it('他のボスを読み込み中でも、敵のシートと味方の立ち絵が成功・失敗した時点で進める', async () => {
    setAssetCatalog({
      files: ['sprites/animations/aomori-ringoron-v1.png', 'sprites/monsters/iwate-kagurabi.png'],
    });
    const { stub, loader, events } = scene();
    vi.spyOn(loader, 'isLoading').mockReturnValue(true);
    const ready = vi.fn();
    void prepareEncounterImages(stub, 'aomori-ringoron').then(ready);
    loader.emit('filecomplete', 'unrelated', 'image');
    loader.emit('loaderror', { key: 'unrelated', type: 'image' });
    loader.emit('filecomplete', 'mon.animation.aomori-ringoron.v1', 'spritesheet');
    await Promise.resolve();
    expect(ready).not.toHaveBeenCalled();
    loader.emit('loaderror', { key: 'mon.iwate-kagurabi', type: 'image' });
    await Promise.resolve();
    expect(ready).toHaveBeenCalledOnce();
    expect(loader.start).not.toHaveBeenCalled();
    expect(loader.listenerCount('filecomplete')).toBe(0);
    expect(events.listenerCount('shutdown')).toBe(0);
  });

  it('参加者の画像がキャッシュ済みなら、無関係な画像の読み込みを待たない', async () => {
    const { stub, loader } = scene(true);
    vi.spyOn(loader, 'isLoading').mockReturnValue(true);
    const ready = vi.fn();
    void prepareEncounterImages(stub, 'aomori-ringoron').then(ready);
    await Promise.resolve();
    expect(ready).toHaveBeenCalledOnce();
    expect(loader.start).not.toHaveBeenCalled();
  });

  it('マーカーの待機キーには、そのモンスターの未取得の配信画像だけを含める', () => {
    const { stub } = scene();
    const content = stub.registry.get('content') as ContentIndex;
    setAssetCatalog({
      files: ['sprites/animations/aomori-ringoron-v1.png', 'sprites/monsters/aomori-ringoron.png'],
    });
    expect(preloadMonsterVisual(stub, content, 'aomori-ringoron')).toEqual([
      'mon.animation.aomori-ringoron.v1',
      'mon.aomori-ringoron',
    ]);
    vi.spyOn(stub.textures, 'exists').mockImplementation((key) => key === 'mon.animation.aomori-ringoron.v1');
    expect(preloadMonsterVisual(stub, content, 'aomori-ringoron')).toEqual(['mon.aomori-ringoron']);
    expect(preloadMonsterVisual(stub, content, 'iwate-izumiko')).toEqual([]);
  });

  it('青森に入った段階では同行用の静止画を読み、救出マーカーは進行に合わせる', () => {
    const { stub, loader } = scene();
    const content = {
      monsters: new Map([['iwate-kagurabi', { spriteKey: 'mon.iwate-kagurabi' }]]),
      areas: new Map([['aomori', { regions: [{ id: 'nebuta', boss: { monsterId: 'aomori-ringoron' } }] }]]),
    } as unknown as ContentIndex;
    setAssetCatalog({
      files: [
        'sprites/monsters/iwate-kagurabi.webp',
        'sprites/animations/batch-01/iwate-kagurabi-v1.png',
        'sprites/animations/batch-01/aomori-nebuta-musha-v1.png',
        'sprites/animations/aomori-ringoron-v1.png',
      ],
    });
    preloadAomoriRescueVisuals(stub, content, 'aomori-field');
    expect(loader.image.mock.calls.map(([, url]) => url)).toEqual([
      '/assets/sprites/monsters/iwate-kagurabi.webp',
    ]);
    expect(loader.spritesheet).not.toHaveBeenCalled();

    const game = createNewGame({ grade: 1, name: 'ハル' }, 1);
    preloadRegionBossVisuals(stub, content, 'aomori', game);
    game.progress.counters[AOMORI_FIRST_WILD_COUNTER] = 2;
    preloadRegionBossVisuals(stub, content, 'aomori', game);
    expect(loader.spritesheet.mock.calls.map(([, url]) => url)).toEqual([
      '/assets/sprites/animations/aomori-ringoron-v1.png',
      '/assets/sprites/animations/batch-01/aomori-nebuta-musha-v1.png',
    ]);
  });

  async function savedOpening(game: ReturnType<typeof createNewGame>, content: ContentIndex) {
    const enemy = makeMonster(content.monsters.get('aomori-ringoron')!, 1, 'enemy');
    return beginBattleResume(game, {
      launch: {
        enemyId: enemy.refId,
        level: 1,
        zone: 'field',
        encounterId: 'opening',
        encounterSource: { type: 'aomori-first-wild' },
      },
      battleState: createBattle(
        { ally: partyFromGameState(game, content), enemy, seed: 'opening' },
        await deps(),
      ),
      questionSeed: 'opening',
      questionRngState: null,
      perfectBySubject: {},
    });
  }

  it('通常配置・仮表示・フィールド復帰後の画像にネブタムシャのIDを渡す', async () => {
    const { stub, game, events } = scene();
    const content = await loadContent();
    const { state } = await savedOpening(game, content);
    const area = content.areas.get('aomori')!;
    const id = 'aomori-nebuta-musha';
    const texture = content.monsters.get(id)!.spriteKey;
    vi.spyOn(stub.textures, 'exists').mockImplementation((key) => key === texture);
    const image = vi.fn((_x: number, _y: number, key: string) => ({
      active: true,
      texture: { key },
      frame: { name: 0 },
      setData: vi.fn().mockReturnThis(),
      setDepth: vi.fn().mockReturnThis(),
      setOrigin: vi.fn().mockReturnThis(),
      setScale: vi.fn().mockReturnThis(),
      setName: vi.fn().mockReturnThis(),
      destroy: vi.fn(),
    }));
    Object.assign(stub, { add: { image } });
    const bounds = vi.spyOn(monsterStage, 'monsterFrameVisibleBounds').mockReturnValue({
      x: 0,
      y: 0,
      width: 64,
      height: 64,
    });
    try {
      const placement = {
        x: 8,
        y: 8,
        tile: 0,
        bosses: new Map<number, RegionBoss>(),
        blocked: new Set<number>(),
        revealAll: false,
      };
      placeRegionBoss(stub, content, game, area, 'nebuta', { ...placement, deferred: undefined });
      const deferred = preloadRegionBossVisuals(stub, content, 'aomori', state, { allowResume: true });
      placeRegionBoss(stub, content, state, area, 'nebuta', { ...placement, deferred });
      events.emit('resume');
      const parts = image.mock.results.map(({ value }) => value);
      expect(parts.map((part) => part.texture.key)).toEqual([texture, 'fld.boss.q', texture]);
      for (const part of parts) expect(part.setData).toHaveBeenCalledWith('fieldBossId', id);
      expect(parts[1]!.destroy).toHaveBeenCalledOnce();
      expect(placement.bosses.get(0)?.boss.parts[0]).toBe(parts[2]);
    } finally {
      bounds.mockRestore();
    }
  });

  it.each([
    ['再開可能な戦闘の途中', true],
    ['決着済みの戦闘', false],
    ['保存時の敵が教材から削除済み', false],
    ['デバッグ戦闘を優先', false],
  ] as const)('%sの地域ボス画像の先読みを判定する', async (scenario, deferred) => {
    const { stub, game, spritesheet } = scene();
    const content = await loadContent();
    const { state, snapshot } = await savedOpening(game, content);
    if (scenario === '決着済みの戦闘')
      snapshot.phase = { kind: 'settled', result: { outcome: 'victory', goldLost: 0 } };
    const monsters = new Map(content.monsters);
    if (scenario === '保存時の敵が教材から削除済み') monsters.delete(snapshot.launch.enemyId);

    const sheet = 'sprites/animations/batch-01/aomori-oka-musha-v1.png';
    setAssetCatalog({ files: [sheet] });
    const visuals = preloadRegionBossVisuals(stub, { ...content, monsters }, 'aomori', state, {
      allowResume: scenario !== 'デバッグ戦闘を優先',
    });
    expect(Boolean(visuals)).toBe(deferred);
    expect(spritesheet.mock.calls.map(([, url]) => url)).toEqual(deferred ? [] : ['/assets/' + sheet]);
  });

  it('画像が揃っている戦闘ではローダーを起動しない', async () => {
    const { stub, loader } = scene(true);
    await prepareEncounterImages(stub, 'aomori-ringoron');
    expect(loader.start).not.toHaveBeenCalled();
  });

  it('読み込み済みの画像を再リクエストしない', () => {
    const { stub, load } = scene(true);
    preloadMonsterImages(stub, 'iwate-kagurabi');
    expect(load).not.toHaveBeenCalled();
  });
});
