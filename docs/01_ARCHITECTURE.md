# 01 — アーキテクチャ仕様

> Antigravity に **コードを書かせる前に必ず読ませる** 技術仕様。GDD（`00_GAME_DESIGN.md`）が「何を作るか」、このファイルは「どう分けて作るか」。特に §3 の **問題コンテンツ／問題UI／ゲーム本体の三分割** はこのプロジェクトの生命線なので、AIがここを崩そうとしたら止めてください。

---

## 1. 技術スタック

| 項目 | 選定 | 理由 |
|---|---|---|
| ゲームエンジン | **Phaser 3**（3.80 以降） | シーン進行・地形判定・入力・音を管理し、立体の表示は Three.js と WebGL 2 が担当する |
| 言語 | **TypeScript**（`strict: true`） | AIが書いたコードの型崩れを早期に検出。JSONスキーマから型を生成できる |
| ビルド | **Vite** | 速い。GitHub Pages / Cloudflare Pages にそのままデプロイ可 |
| UIレイヤ | **Phaser の上に DOM オーバーレイ**（`Phaser.GameObjects.DOMElement` ではなく、Canvas の上に絶対配置した通常の HTML/CSS） | 問題UI（ドラッグ／なぞり／スライダー）は DOM の方が圧倒的に作りやすく、**UI担当がゲームエンジンを知らなくても Web の知識だけで作れる** |
| 問題UIのフレームワーク | **Preact**（React 互換・軽量） | UI担当が React 経験者でも入りやすい。必要なら素の DOM でも可 |
| マップ | **Tiled**（`.tmj` JSON 形式） | Phaser ネイティブ対応。マップ編集を非エンジニアにも渡せる |
| 状態管理 | 自前の `GameState`（プレーンオブジェクト）＋ Zod でバリデーション | セーブデータ＝GameState の JSON |
| 保存 | `localStorage`（設定）＋ `IndexedDB`（セーブスロット・図鑑）。`localforage` 使用可 | ゲスト利用とオフライン保存 |
| テスト | **Vitest**（ロジック）＋ **Playwright**（E2E スモーク） | バトル計算・ドロップ抽選・スキーマ検証はユニットテスト必須 |
| バリデーション | **Zod**（実行時）＋ `zod-to-json-schema` で JSON Schema を書き出し | 問題作成者のエディタ補完（VS Code の `$schema`）と CI の両方に効く |
| Lint/Format | ESLint + Prettier | AIの出力を揃える |
| 音 | Phaser 標準（Web Audio） | — |
| 読み上げ | Web Speech API（`speechSynthesis`, `ja-JP`） | 音声ファイルを作らずに済む。英単語は事前録音 mp3 を優先 |

Node 22.10 以上。パッケージマネージャは **pnpm**。

---

## 2. ディレクトリ構成

```
nihonquest/
├── docs/                         ← このドキュメント一式（AIのコンテキスト）
│   ├── 00_GAME_DESIGN.md
│   ├── 01_ARCHITECTURE.md
│   └── ...
├── .agent/                       ← Antigravity のルール／ワークフロー（02_ANTIGRAVITY_PROMPTS.md 参照）
├── content/                      ★ 問題作成者・コンテンツ担当の領域（コード禁止、JSONのみ）
│   ├── world/japan.json          ← 島（地方）と area（都道府県）の一覧・順序
│   ├── prefectures/
│   │   ├── aomori.json           ← 名所・敵・ボス・イベント・ショップ・ミッション
│   │   ├── iwate.json
│   │   └── ...
│   ├── monsters/*.json           ← モンスター定義（県をまたいで使うものはここ）
│   ├── items/*.json              ← アイテム・装備・素材
│   ├── recipes.json              ← 合成レシピ
│   ├── skills.json               ← わざ（教科・学年帯・威力・属性）
│   ├── questions/                ★★ 問題作成者の主戦場
│   │   ├── sansu/g1/<unit>/set-*.json
│   │   ├── kokugo/g2/<unit>/set-*.json
│   │   ├── rika/g4/<unit>/set-*.json
│   │   └── ...
│   ├── balance/                  ← 経験値テーブル、エンカウント率、ドロップ率補正
│   └── i18n/ja.json              ← システムUIの文言（ボタン名など）
├── schemas/                      ← content/ のJSONスキーマ（コードから自動生成、手で編集しない）
│   ├── questions/choice.schema.json
│   ├── questions/picture-word.schema.json
│   ├── prefecture.schema.json
│   └── ...
├── assets/                       ← 画像・音（03_IMAGE_PROMPTS.md の命名規則）
│   ├── sprites/                   ← 制作・検査用の原本、配布対象外
│   ├── tilesets/
│   ├── ui/
│   ├── items/
│   ├── portraits/
│   └── audio/{bgm,se,words}/
├── maps/                         ← Tiled の .tmj / .tsj
├── src/
│   ├── main.ts
│   ├── core/                     ← ゲーム本体（バトル・進行・セーブ）
│   │   ├── state/                ← GameState、セーブ/ロード、Zodスキーマ
│   │   ├── battle/               ← バトルエンジン（純粋ロジック、Phaser非依存）
│   │   ├── progression/          ← レベル・習熟度・ミッション判定
│   │   ├── content/              ← content/ の読み込み・索引・型
│   │   └── rng.ts                ← シード付き乱数（対戦の決定論性）
│   ├── scenes/                   ← Phaser の Scene（Boot / Title / Overworld / Battle / Menu / Arena）
│   ├── questions/                ★ 問題システム
│   │   ├── engine/               ← 出題選択（アダプティブ）、QuestionResult、レジストリ
│   │   ├── renderers/            ★★ UI担当の主戦場（タイプごとに1フォルダ）
│   │   │   ├── choice/
│   │   │   ├── picture-word/
│   │   │   ├── number-build/
│   │   │   ├── sort-order/
│   │   │   ├── map-tap/
│   │   │   ├── experiment/
│   │   │   ├── kanji-trace/
│   │   │   └── pair-match/
│   │   └── contracts.ts          ← 両チームの契約（型定義）。変更はレビュー必須
│   ├── ui/                       ← 共通UI（ふりがな表示、ダイアログ、メニュー）
│   └── tools/                    ← 開発用ツール（後述の問題レビューなど）
├── tests/
├── scripts/                      ← スキーマ生成、コンテンツ検証、画像後処理
└── package.json
```

---

## 3. 三分割の契約（最重要）

### 描画素材の解像度と表示サイズ

マナビモノの戦闘・図鑑詳細・相棒選択には [共通モデル](../src/rendering/orchardBattle/battleModel.ts)を使う。
小さな一覧には同じモデルから生成した[縮小画像](../src/ui/orchardBattle/castAtlas.ts)を使う。
ハルとミチルは [3Dモデル](../src/rendering/aomoriAvatar/)を使い、目標欄や地図には必要な時だけモデルを撮影する。
Phaser は移動、判定、戦闘の進行とポーズ番号を管理する。ポーズ用の透明領域は全コマで共用し、旧画像を読み込まない。
本編の人物・マナビモノ・装備・地形・建物に2D専用データは不要。歩行用・戦闘用の別絵や2Dへの切り替えを作らない。WebGL 2 が使えない場合は再読み込みを案内する。
店・バッグ・試着の装備は [共通の描画処理](../src/rendering/aomoriAvatar/gearPortrait.ts) で着用時と同じ部品を撮影する。[アイコン取得処理](../src/rendering/itemIcons.ts) は結果をページ内で再利用し、別の画像ファイルやドット絵の定義を参照しない。
旧モンスターの描画原本は `scripts/animation-production/monster-references/` で保管する。本編は `portraitOrder.ts` と地域別の3Dモデルの一覧を使う。教材画像は `scripts/game-asset-policy.ts` で元の問題と表示用コードから選び、開発サーバー・配信カタログ・権利監査・ビルドの基準を揃える。名所の配置定義は ID と `frame.w`、`frame.h` だけを使う。

旧アニメーションの制作検査用原本はゲーム用カタログ、先読み、配布物から除外する。敵の`spriteKey`、方向・ポーズ番号、マップ上の座標・通行判定、3Dの材質は引き続き使用する。
青森の会話・カットシーンは `storyStage.ts` の舞台を場面IDで切り替える。紙芝居の資料原本は `assets/story/aomori/` に保管し、配信しない。教材、地図と操作記号は用途に応じた平面表示を続ける。

### 3.1 登場人物

```
[問題作成者]  ──編集──▶  content/questions/**/*.json
                             │ 検証: schemas/questions/<type>.schema.json
                             ▼
[問題エンジン] src/questions/engine  ── 選んだ問題を ──▶ [レンダラー] src/questions/renderers/<type>
      ▲                                                          │ 編集: UI担当
      │ pick({subject, gradeRange, tags})                        │
      │                                                          ▼ QuestionResult
[ゲーム本体] src/core, src/scenes  ◀─────────────────────────────┘
```

### 3.2 `src/questions/contracts.ts`（この形を守る）

```ts
// ── 問題データ（content/questions の1要素） ──────────────────
export type Subject = 'kokugo' | 'sansu' | 'rika' | 'shakai' | 'seikatsu' | 'eigo';
export type Grade = 1 | 2 | 3 | 4 | 5 | 6;

export interface QuestionBase {
  id: string;                 // 例 "sansu.g1.tashizan.0001"（一意。ファイル名と一致させる）
  type: string;               // レンダラーのキー。例 "choice"
  subject: Subject;
  grade: Grade;
  unit: string;               // 単元コード。例 "sansu.g1.tashizan"
  tags?: string[];            // 例 ["prefecture:aomori", "theme:apple"]
  timeLimitSec?: number;      // 省略時は学年帯のデフォルト
  payload: unknown;           // タイプ固有。各タイプの Zod スキーマで検証
  explanation?: RubyText;     // 解説（正解後に任意表示）
}

// ふりがな付きテキスト。"漢字[かんじ]" 形式の文字列（描画側でルビ化）
export type RubyText = string;

// ── レンダラーがゲーム本体に返すもの ───────────────────────
export interface QuestionResult {
  questionId: string;
  score: number;      // 0.0〜1.0。戦闘の採点・コンボ・ゲージに使用
  timeMs: number;     // 回答確定まで。戦闘では出題時の制限時間と合わせて満点攻撃の倍率に使用
  attempts: number;
  detail?: Record<string, unknown>;  // 分析用（保護者メニューの習熟度など）
}

// ── レンダラーの契約 ─────────────────────────────────────
export interface RendererContext {
  container: HTMLElement;       // ここに描画する（Canvas の上のオーバーレイ）
  question: QuestionBase;
  grade: Grade;                 // プレイヤーの学年設定（漢字表示レベルに使う）
  assets: AssetResolver;        // 画像・音声のURL解決（例 assets.image('items/apple')）
  speak: (text: string) => void;// 読み上げ
  timeLimitMs: number;
  onProgress?: (p: { attempts: number }) => void;
}

export interface QuestionRenderer {
  type: string;                                   // "choice" など
  schema: import('zod').ZodTypeAny;               // payload のスキーマ（ここが唯一の正）
  mount(ctx: RendererContext): Promise<QuestionResult>;  // 解答確定 or 時間切れで resolve
  unmount?(): void;
}

// ── ゲーム本体が問題エンジンに頼むもの ───────────────────
export interface QuestionQuery {
  subject: Subject;
  gradeRange: [Grade, Grade];
  tags?: string[];             // 県イベントなどで指定
  units?: string[];            // 技ごとの対象単元を指定
  excludeIds?: string[];       // 直近出題の除外
  preferUnits?: string[];      // 習熟度の低い単元
}
```

### 3.3 ルール

1. **バトル・イベントのコードは `QuestionResult.score` 以外を見ない。** タイプ名で分岐するコードが `src/core` や `src/scenes` に現れたら設計違反。
2. **レンダラーは `RendererContext` の外の世界を知らない。** Phaser を import しない。`GameState` を触らない。
3. **`schema` はレンダラーが所有する。** `scripts/gen-schemas.ts` が全レンダラーの `schema` から `schemas/questions/*.schema.json` を生成し、問題作成者はそれで補完・検証する。
4. **問題JSONが増えてもビルド不要。** `content/` は Vite の `import.meta.glob` で読むか、`public/content` に置いて fetch する。MVPでは後者（問題作成者がファイルを置くだけでリロードで反映）。
5. 新タイプ追加の手順（UI担当）：`renderers/<type>/` を作る → `index.ts` で `QuestionRenderer` を export → `renderers/registry.ts` に1行追加 → `content/questions/_samples/<type>.json` にサンプル問題を3問 → `pnpm gen:schemas`。**これ以外のファイルを触らずに済むこと。**
6. 本番問題は `questions/<subject>/g<grade>/<unit-slug>/set-<NNN>.json` に置く。1セットは同じ単元の1〜30問とし、`unit-slug` は単元IDの末尾と一致させる。
7. `pnpm gen:manifest` は、実行時の平坦な索引に加えて `questionCatalog`（教科→学年→単元→セット）を生成する。カタログとbundleは生成物であり、手編集しない。

バトル開始時とコマンド表示時は、出題用乱数のコピーで技ごとの次の問題を予測し、画像を裏で先読みする。出題時は読み込み中・読み込み済みの画像を再利用し、写真の表示準備が整ってから解答タイマーを始める。

### 3.5 教材の学術レビュー

- 自動検査は構造・参照・正解形式を保証するが、設問内容の学術的正確性を承認しない。
- 公式出典と承認記録は `content/quality/academic-reviews.json` に集約する。
- 人間が30問以下の問題セットを確認したら、担当者・確認日・出典ID・ファイルの SHA-256 を `reviews` に記録する。
- 有効な承認は、対象ファイルが現存し、SHA-256 が一致し、レビュー日・出典確認日が未来日でも期限切れでもなく、参照する全出典が台帳に存在して対象ファイルの全教科を扱うものだけ。同一ファイルの重複記録も無効とする。
- 記録は `pnpm academic-review:record -- ...` でプレビューし、人間が内容と根拠を確認したあと `--apply` を付ける。詳細は `docs/quality/ACADEMIC_REVIEW_WORKFLOW.md`。
- 承認済みファイルの内容が変わると `pnpm validate:content` が失敗する。変更内容を再確認してからハッシュと確認日を更新する。
- 統計、制度、地名など変化し得る事実は、台帳の `changingFactsRequireCurrentSource` に従い、確認時点で最新の一次資料を使う。
- 未承認ファイル数は検証時に情報として表示する。未承認を「確認済み」とみなしてはならない。
- 未承認数は通常の `validate:content` では情報として表示し、ビルド不具合の警告と混ぜない。
  人による承認をリリース条件にする場合は `pnpm audit:academic-review:strict` を使う。
- 道具・名所・紋章は立体モデルを使う。一覧表示はモデルから生成する。敵の`spriteKey` は進行用の識別子として維持する。キャラクターはモデルと一覧画像の両方を検査する。

### 3.4 問題レビュー（両チームの共通デバッグ画面）

`/playground.html` — AI で編集した問題を「探す → 実際に解く → 結果を確認する」ための開発用レビューワークスペース。左に問題ライブラリ、右に問題プレビューと人間向けの採点結果を置く。821px 以上は左右配置を維持し、820px 以下では縦に並べる。

**問題ライブラリ**（`src/tools/QuestionList.tsx`）は、生成済み `questionCatalog` を正とする教科 → 学年 → 単元 → セットのフォルダを主導線にし、初期状態で開いた折りたたみ領域として広く表示する。検索・絞り込みは初期状態で閉じる。最大200件の問題要約は同じナビゲーション内に表示する。カタログがない旧 manifest ではフォルダだけを隠し、一覧と検索は維持する。問題を選ぶとプレビューし、URL を `?q=<問題 id>` へ更新する。 選択した標準フォルダは対応する問題ファイルを先に取得して表示する。全件の検索・重複判定・フォルダ管理に使う残りのファイルは、初回のフォルダ表示後または初期画面で4秒経過後に取得する。検索パネルと全件が必要なフォルダは全体の読み込みを開始する。

算数以外の単元内表示順は `content/review/*-order.json` の基礎・標準・応用の明示順を使う。フォルダ・検索の絞り込み後、200件制限前に適用し、複数単元が混ざる場合も元の単元の表示位置を保つ。未登録問題と不正データはその位置に残す。算数の「学ぶ順」は既存の算数用定義を使う。

開発用のフォルダ整理はカタログとは別の表示上の構成として管理し、問題ファイルや単元 ID は変更しない。教科・学年は固定し、その下のフォルダを作成・削除できる。削除したフォルダの問題は未整理に移す。構成と復元ポイントは作業環境の `.nq-folder-state.json` に保存し、Git や公開ビルドには含めない。保存時には版を照合し、別画面の変更を上書きしない。

プレビューは問題文・教科・学年・タイプを先に示し、採点後は正答度・所要時間・回答回数を生 JSON なしで確認できる。実問題プレビューを右側の先頭に置き、その下に編集フォームを表示する。問題 ID と単元コードは確認専用とし、基本情報は幅に応じて横並びにする。旧来のファイル選択、生 JSON 編集、生の `QuestionResult` 表示は置かない。スキーマ不適合・未登録タイプ・ID 重複の監査と再読込、学年別漢字表示は維持する。一覧は問題タイプで分岐せず、共通的な payload だけから要約を作る。

`playground.html` は通常のゲーム用 `pnpm build` には含めず、`VITE_NQ_DEV_TOOLS=1` のレビュー用ビルド（`pnpm dev` / `pnpm nrd` / GitHub Pages 配信）だけがこの入力を生成する。GitHub Pages では問題確認用の静的ページとして公開し、保存 API は提供しない。ゲーム内ではローカル URL かつ開発者モード ON のときだけ、メニューに「問題一覧」「問題編集」を表示し、どちらも同じ統合済み問題レビューを開く。公開ホストでは `?dev` を付けても開発者モードを開放しない。

開発者モードでは、Tiled に配置された地方ボスを討伐状態にかかわらずフィールドと県地図に表示する。フィールドでは表示専用とし、通行や戦闘の判定には登録しない。

---

## 4. コンテンツデータの型（要点。全文は `04_CONTENT_TEMPLATES.md`）

```ts
// content/world/japan.json
interface World { id: 'japan'; islands: Island[] }
interface Island { id: 'tohoku'; name: RubyText; order: number; areas: string[]; bossId: string; mapKey: string }

// content/prefectures/<code>.json
interface Area {
  id: 'aomori'; name: RubyText; island: 'tohoku';
  motifs: Motif[];                 // 名所・特産品（図鑑・イベント・出題の共通ソース）
  encounters: EncounterTable[];    // ゾーンごとの出現テーブル
  boss: string;                    // monsters の id
  events: AreaEvent[];
  shop: ShopEntry[];
  missions: Mission[];
  town: { name: RubyText; npcs: Npc[] };
}
interface Motif { id: string; name: RubyText; kind: 'landmark'|'food'|'craft'|'nature'|'festival'|'history'; blurb: RubyText }

// content/monsters/*.json
interface Monster {
  id: string; name: RubyText; area: string; motifId: string;
  element: Element; baseStats: Stats; growth: Growth; skills: string[];
  drops: { itemId: string; rate: number }[]; recruitRate: number; recruitItem?: string;
  xp: number; gold: number; spriteKey: string; dexBlurb: RubyText;
  isBoss?: boolean; bossPhases?: BossPhase[];
}

// content/items/*.json
interface Item {
  id: string; name: RubyText; kind: 'weapon'|'head'|'chest'|'legs'|'feet'|'consumable'|'material'|'key';
  stats?: Partial<Stats>; element?: Element; grantsSkill?: string; setId?: string;
  price?: number; blurb: RubyText; areaOrigin?: string;
}

// content/skills.json（わざ）
interface Skill {
  id: string; name: RubyText; subject: Subject; gradeRange: [Grade, Grade];
  power: number; element: Element; mp: number; questionTags?: string[];
  accuracy?: number; // 命中率 0〜100。省略時は100
  additionalEffect?: { stat: 'atk'|'def'; target: 'self'|'target'; multiplier: number; chance: number; turns: number };
  effect?: 'damage'|'heal'|'buff'|'debuff';
}
```

すべての `id` は **小文字英数字とドット・ハイフンのみ**、全ファイル横断で一意。`scripts/validate-content.ts` が重複・参照切れ（存在しない `itemId` など）を CI で落とす。

---

## 5. ゲーム本体の設計メモ

- **バトルエンジンは Phaser 非依存の純粋関数群**（`src/core/battle`）。リアルタイム・コマンドゲージバトル（GDD §4）：`tick(state, dtMs)` で 時間を すすめ（敵・オトモの タイマー、コマンドゲージ）、`act(state, command)` で プレイヤーの コマンド → 新状態＋演出イベント列（`BattleEvent[]`）。Scene は `settings.realtime.tickMs` ごとに tick を よび、イベント列を再生するだけ。同じ 乱数シード＋同じ「時刻つき コマンド列」（`replay`）なら 同じ 結果 → ユニットテスト可能、対戦のリプレイ可能。
- **乱数は必ず `rng.ts`（seedrandom 等）経由。** `Math.random` 禁止（ESLint ルールで弾く）。
- **Scene 構成**：`Boot`（アセット）→ `Title` → `Overworld`（島マップ、エリア内マップを切替）→ `Battle` → `Menu`（装備・図鑑・仲間）→ `Arena`（対戦）→ `Parent`（保護者メニュー）。`Battle` と各種メニューは `Overworld` を pause して上に重ねる。
- **Scene の表示処理**：戦闘でモチーフを描くテクスチャは [monsterStage.ts](../src/scenes/battle/monsterStage.ts)、日本地図に表示するフィールド内の相対位置は [mapModels.ts](../src/scenes/overworld/mapModels.ts) が担当する。
- **GameState**（セーブデータ）は1つの Zod スキーマ。`schemaVersion` を持ち、マイグレーション関数を用意（子どものセーブを壊さない）。
- 起動時は辞書の読み込みと並行して保存先を確認し、認証と初回同期の完了後にスロットを調べる。現行形式の端末セーブと予備データは一覧で全項目を検証し、全教科の進捗同期は実際のロード時に行う。旧形式は一覧でも移行処理を通す。確認中や読み取り失敗時は新規開始と続行を無効にする。
- 「つづきから」の一覧を開いたら、移行・フィールド・戦闘・3D描画に共通して必要なコードを先読みする。選択後に保存先から読み直し、復旧と検証を経て学年と再開地点を確定する。問題・現在地・ミニマップを並行して読み、3D表示と操作の準備が整ってから歩行を受け付ける。
- 保存地点での再開時は、中央の地名表示で最初の一歩を隠さないようにする。現在地はミニマップで確認できる。復旧で別のマップへ出る場合と通常の移動時には到着演出を維持する。
- 全国47都道府県で、県のフィールドと町・通常ダンジョン・隠しダンジョンを結ぶ出入口では、非表示のPhaser画面のフェードを待たずにWebGL描画先を引き継ぐ。原図は3D表示で読み込んだものをPhaserでも利用し、屋内で再開した場合は県の名所配置もミニマップと一緒に読み込む。原図の出入口から横4マス・縦9マス以内で、通行できる最寄りの行き先を選ぶ。現在の画面を描いた後に地形を分割して準備し、入場時は残りだけを仕上げる。保持するのは現在地と行き先の2枚まで。時間では破棄せず、別の入口を選ぶ、入口から縦横いずれかに16マスを超えて離れる、またはタブを隠すと予備を解放する。別地域への移動では両方を解放する。再入場時に現在の主人公、住人、宝箱、ボス、出入口を反映し、到着時の地名は最初の一歩で閉じる。
- 町と建物の往復では、町の最終フレームを室内の背後に残す。町ごとに、玄関の手前（横1マス、正面2マス以内）で一室分の3D描画を準備し、次のフレームで家具や人物を試し描きする。玄関から5マスを超えて離れる、別の建物を選ぶ、町を離れる、または屋外でタブを隠すと予備を解放する。再入室のたびに歩行・会話・入力状態を初期化し、ハルの外見・装備の変更も反映する。
- **ふりがな**：`RubyText`（`"漢字[かんじ]"`）を `<ruby>` に変換する共通コンポーネント `RubyLabel`。学年設定が漢字配当学年未満なら、漢字を消してかなだけにする（配当表は `content/i18n/kanji-grades.json`）。Phaser 側（Canvas）の文字は BitmapText でルビ描画するのが面倒なので、**会話・メニューなど文章はすべて DOM オーバーレイ側で描画** する方針。
- **アセット読み込み**：Phaser の `pixelArt: true`、`roundPixels: true`、`zoom` は整数。CSS 側も `image-rendering: pixelated`。
- BGM は初回のセーブ一覧の取得に成功し、タップ・クリック・キー操作があった時点で現在のシーンの曲だけを開く。制限時間を過ぎて一覧が届いた場合も同じ条件で再開する。WebKit では効果音と共通の AudioContext で曲を非同期に読み込み、停止時に再生位置を残して音声バッファを解放する。セーブの読み書きや画面遷移は曲の準備を待たない。

---

## 6. 開発ワークフロー（人間 × Antigravity）

1. `docs/` を更新 → 2. Antigravity にステップ単位のプロンプト（`02_ANTIGRAVITY_PROMPTS.md`）→ 3. Implementation Plan を **人間がレビュー**（三分割が崩れていないか、`content/` にコードが混ざっていないか）→ 4. 実装 → 5. `pnpm check:fast` が通る → 6. Walkthrough（Antigravity が生成する動作説明）を確認 → 7. コミット。全件監査と全E2Eはnightlyまたはリリース前に実行する。
- ブランチ：`main`（常に動く）／`feat/<step>`。Antigravity には feat ブランチで作業させる。
- コミットは小さく。1ステップ＝1PR 相当。
# 文理戦闘契約（v10）

主人公の習得済み技と戦闘用の技編成は別々に保存する。通常技4枠・チャージ技2枠の検証は `src/core/progression/heroSkillLoadout.ts`、戦闘用の適用は `src/core/battle/setup.ts`、編成画面はメニューの5番目から開く `src/ui/field/HeroSkillScreen.tsx` と `HeroSkillEditor.tsx` に分離する。旧セーブはv15へ移行し、中断中の戦闘は保存済みの戦闘状態を保持する。

能力値の正は `src/core/content/schemas.ts` の8能力契約、成長は `{ base, every5, every10 }` です。文理ペア選択とポケモン型基礎式は `src/core/battle/damage.ts`、行動順は `src/core/battle/initiative.ts` に分離します。Sceneは計算せず、BattleEventをエンジンが返した順に再生します。旧セーブの6能力は `src/core/state/migrations.ts` で一度だけv10へ変換します。

### ランダム算数の出題

`random-calculation` は整数四則の演算・学習段階・数の範囲・繰り上がり／繰り下がり・余り・回答形式をpayloadに保存する。小1は加減、小2は加減乗、小3は加減乗除を許可し、保存と読み込み・出題時に学年と単元の整合性を検証する。4桁の全組合せは列挙せず、桁ごとの候補数から有限回で抽選する。余りありは商と余りの2欄、または組合せ4択に変換する。stageのない旧足し算は1桁の条件として読む。出題時にシード付き乱数で1問を生成し、登録前のchoice/text-inputレンダラーへ渡す。共通viewportはregistryで1回だけ適用する。生成した式・正解・シードをQuestionResult.detail.generatedへ残し、解答中やリサイズで再生成しない。問題IDはルールIDなので、間違いノートからの再出題も同条件の新しい式になる。


## 任意ログインとクラウド保存

Vercel 本番の予備サイトは `server/backup-account.ts` で公式の認証・保存 API のみを中継する。Google から公式に戻る際、予備で開始した認証だけを固定の予備サイトへ戻す。予備サーバーは経路識別子を外し、元の state と署名付き Cookie を公式の Better Auth に渡して検証する。セッション Cookie は各サイトのホストに限り、両方で同じユーザー ID と保存先を使う。プレビューは中継対象外。

Google OAuth は `server/auth.ts` の Better Auth、セッションとセーブは PostgreSQL。`server/http.ts` が API とゲームのビルド成果物を同一 origin で配信する。`src/core/state/save.ts` を保存入口として維持し、ログイン時だけ `AccountSaves` に振り分ける。ゲストとアカウント別の IndexedDB 領域、サーバーの所有者照合と revision、削除マーカーによりデータの混入・古い端末の上書きを防ぐ。設定と実アカウント検証は `docs/ACCOUNT_SETUP.md` を参照。
