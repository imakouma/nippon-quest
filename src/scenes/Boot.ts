import Phaser from 'phaser';
import { fetchReader } from '../core/content/loader';
import type { GameState } from '../core/state/schema';
import { setDictionary, type I18nDict } from '../ui/i18n';
import { kanjiGradeTable, setKanjiLevel, type KanjiGradeTable } from '../ui/ruby';
import { setAssetCatalog, type AssetCatalog } from '../rendering/assetCatalog';
import { loadTitleSaves } from './title/saveCheck';

/** アセット・コンテンツの読み込み。進捗は DOM 側に出す */
export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  preload(): void {
    const base = import.meta.env.BASE_URL.replace(/\/$/, '');
    this.load.on('progress', (v: number) => this.game.events.emit('boot:progress', v));
    this.load.setBaseURL(base);
  }

  async create(): Promise<void> {
    const base = import.meta.env.BASE_URL.replace(/\/$/, '');
    // タイトルに必要な小さい設定だけを読む。全ゲームコンテンツはタイトル表示後に
    // main.ts が単一Promiseで背景読込し、開始・続行時に同じ結果を再利用する。
    const read = fetchReader(`${base}/content`);
    try {
      // 認証とスロット確認は辞書の読み込み中に進め、起動自体は止めない。
      const saves = loadTitleSaves();
      const [dict, grades, proper, assets] = await Promise.all([
        read('i18n/ja.json'),
        read('i18n/kanji-grades.json'),
        read('i18n/proper-nouns.json'),
        fetch(`${base}/assets/catalog.json`, { cache: 'no-cache' })
          .then(async (response) => (response.ok ? ((await response.json()) as AssetCatalog) : {}))
          .catch(() => ({})),
      ]);
      setAssetCatalog(assets, base);
      setDictionary(dict as I18nDict);
      this.watchKanjiLevel(
        kanjiGradeTable((grades as { byGrade: Record<string, string> }).byGrade),
        new Set((proper as { names: string[] }).names),
      );
      this.game.events.emit('boot:stage', 'もうすぐ はじまるよ…');
      this.game.events.emit('boot:progress', 1);
      this.game.events.emit('boot:done');
      this.scene.start('Title', { saves });
    } catch (e) {
      this.game.events.emit('boot:error', e);
    }
  }

  /**
   * 漢字表示レベル（GameState の learning.kanjiLevel）に合わせて、まだ習っていない漢字の ことばを
   * ひらがなで出す（src/ui/ruby.ts）。GameState が入れかわるたびに合わせなおす
   */
  private watchKanjiLevel(table: KanjiGradeTable, names: ReadonlySet<string>): void {
    const apply = () => {
      const gs = this.registry.get('game') as GameState | undefined;
      setKanjiLevel(gs ? { grade: gs.learning.kanjiLevel, table, names } : null);
    };
    apply();
    this.registry.events.on('setdata', apply);
    this.registry.events.on('changedata-game', apply);
  }
}
