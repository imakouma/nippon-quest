# NIHON QUEST repository guide

このファイルは、リポジトリを扱う AI と開発者向けの最短の入口です。
作業前に `.agent/rules/nihonquest.md` を読み、仕様判断が必要なら
`docs/00_GAME_DESIGN.md` と `docs/01_ARCHITECTURE.md` を正としてください。

## 資料・データを探すとき

最初に [資料とデータの入口](docs/PROJECT_SOURCE_INDEX.md) を開く。
ストーリーの調査・改稿では、物語仕様、関連章の台本、序盤計画、現行イベント、
資料室のソースを照合する。青森の冒頭は目覚め前の V00 と目覚めの V01 の両方を確認する。
映像台本は `docs/cinematics/`、制作原本は Git 管理外の `assets/cinematics/` にある。
資料が見つからない場合は、検索した作業場所、ブランチ、サービスと未確認の範囲を記録する。
新しい機能の正本や検証入口を追加・移動したときは、索引の該当行も更新する。

## ディレクトリの責務

| パス                     | 責務                                  | 注意                                                               |
| ------------------------ | ------------------------------------- | ------------------------------------------------------------------ |
| `src/core/`              | Phaser・Preact 非依存のゲームロジック | `scenes/`、`ui/` に依存しない                                      |
| `src/questions/`         | 出題エンジン、契約、問題レンダラー    | 接点の正は `contracts.ts`                                          |
| `src/rendering/`         | 共通描画・仮ドット絵生成              | Scene・UI実装へ依存しない                                          |
| `src/scenes/`            | Phaser Sceneとゲーム進行の調停        | 新機能を巨大 Scene に直接足さず、機能別モジュールへ分ける          |
| `src/ui/`                | Preact の DOM オーバーレイ            | Scene 実装や保存先へ直接依存しない                                 |
| `src/shared/`            | 層をまたぐ型・純粋な契約              | 実装層へ依存しない                                                 |
| `src/tools/`             | Playground、エディタなど開発専用 UI   | ゲーム本体の入口に混ぜない                                         |
| `content/`               | ゲーム・教材データ                    | JSON と画像パスだけ。ロジック禁止                                  |
| `assets/`                | 配信する画像・音声                    | 概要は生成物 `catalog.json`、命名規則は `docs/03_IMAGE_PROMPTS.md` |
| `maps/`                  | マップの唯一の編集・生成元            | devで直接配信し、build時に `dist/maps/` へコピーする               |
| `schemas/`               | エディタ補完用 JSON Schema            | `pnpm gen:schemas` の生成物。直接編集しない                        |
| `scripts/`               | 生成、検証、監査、移行ツール          | 地理などの生成元データは `scripts/data/`                           |
| `imports/`               | 旧データの移行記録・レビュー          | ランタイムから参照しない                                           |
| `docs/specs/`            | 機能別仕様の置き場                    | 実装計画・TODO・検証記録は `tasks/`                                |
| `raw/`                   | 未加工素材の一時置き場                | Git 管理対象外（`.gitkeep` を除く）                                |
| `dist/`, `test-results/` | ビルド・テスト生成物                  | 直接編集・レビュー対象にしない                                     |

## 依存方向

基本方向は `content -> loader/engine -> scenes -> ui`、描画は `core -> rendering -> scenes/ui` です。ただし UI は callback や
純粋なモデルだけを受け取り、Scene や永続化実装へ逆依存させません。

- `src/core/` は表示ライブラリと表示層を import しない。
- `src/questions/renderers/` は Phaser、Scene、GameState を import しない。
- `src/core/` と `src/scenes/` は問題タイプ名で分岐せず、`QuestionResult.score` だけを見る。
- 永続化 API は `src/core/state/save.ts` に集約する。
- 乱数は `src/core/rng.ts` 経由とし、`Math.random` は使わない。

`pnpm check:architecture` がこれらの境界と巨大ファイルの増加を検査します。

## 変更時の判断

- `src/scenes/Overworld.ts` と `src/scenes/Battle.ts` は既存の大きな統合点です。
  新しい責務は近接する `overworld/`、`battle/`、または用途名のモジュールへ抽出します。
- マップは `maps/` だけを編集します。`public/maps/` のコピーは廃止済みです。
- `content/manifest.json` と bundle 類は生成物です。問題追加後は `pnpm gen:manifest` を使います。
- `assets/catalog.json` も `pnpm gen:manifest` で再生成します。直接編集しません。
- `contracts.ts` や schema の変更は広範囲に影響します。プロジェクトルールに従い、先に理由と影響を確認します。
- 作業ツリーに既存変更がある場合は、それを保持し、無関係な整形や移動を混ぜません。

## 外部参考資料（開発中のみ）

- Pokémon HeartGold / SoulSilver の逆コンパイルソースを設計参考にする場合は、
  作業前に `docs/references/POKEHEARTGOLD.md` を読む。
- 参考は責務分割・状態遷移・処理順序に限定し、キャラクター、名称、文言、画像、
  音楽、マップ、数値データ、ROM、原文コードのまとまった複製を取り込まない。
- 外部リポジトリは読み取り専用とし、NIHON QUEST の submodule や symlink にしない。
- ゲーム完成時は、同文書の「完成時の削除手順」を必ず実行し、完成版と公開物から
  参考の形跡を除去する。ただし必要なライセンス表示や出典は隠さない。Git 履歴まで
  除去する場合は、破壊的操作のため別途明示承認を得る。

## 並行チャットと統合

複数の Codex チャットで同時に作業するときは、次の運用を必須とします。

- 各作業チャットは専用の Git worktree と `codex/` で始まる専用ブランチを使う。同じチェックアウトを複数チャットで同時編集しない。
- 作業開始前に現在のブランチ、基点コミット、`git status` を確認する。担当範囲を明示し、別チャットと同じファイルを同時に変更しないようにする。
- 作業チャットは担当変更を検査してコミットし、完了報告にブランチ名、コミット ID、変更概要、実行した検査を記載する。統合担当の指示なしに共有ブランチへ直接マージまたは push しない。
- 統合は一つの統合用チャットに集約する。統合担当は各作業コミットを取り込み、競合を内容に基づいて解消し、下記の必須検査を統合後の状態で再実行する。
- 統合後も作業を続けるチャットは、未コミット変更を保護したうえで統合済みブランチへ同期する。`reset --hard` や他チャットの変更を消す操作は禁止する。
- ユーザーに見せる正規プレビューは統合済みブランチから起動した `127.0.0.1:4174` とする。作業チャットの一時プレビューには `4175` 以降の重複しないポートを使い、検証後に停止する。
- 正規プレビューは必ず `pnpm nrd` で起動する。どのworktreeから実行しても `codex/publish-problem-review-20261116` のcheckoutを参照し、統合コミット更新後のリクエストでは再ビルドする。既存の正規サーバーをkillして作業版へ置き換えることは禁止。`/__integrated-preview` のroot/headで配信元を確認する。作業版は4175以降を使う。統合ブランチ名を変更する場合は `scripts/integrated-preview.ts` も更新する。
- マージ前の変更は他の worktree へ自動共有されない。別チャットの成果が必要な場合は、統合済みコミットを取り込んでから実装・プレビューを続ける。

## NIHON QUEST の休止チャット・旧ブランチ再開時

対象は NIHON QUEST（education-2d-RPG / nippon-quest）とその全worktree。この規則は古いcheckout内の起動手順より優先する。

- 休止・完了したチャットの再開時、および別ブランチへ切り替えた直後は、編集・検証・プレビュー起動の前に現行ブランチ、HEAD、git statusを確認する。
- 未コミット変更（未追跡ファイルを含む）を復元可能な形で保護し、その時点の統合ブランチ `codex/publish-problem-review-20261116` のHEADを取得して、専用作業ブランチへ通常mergeする。古い固定コミットとの比較だけで済ませない。`reset --hard`・変更破棄・共有checkoutの直接編集は禁止。
- 同期後は、取得した統合HEADが現行HEADの祖先であること、未解消競合がないこと、保護した変更が復元されていること、`pnpm nrd` が `scripts/start-integrated-preview.ts` を使いViteに `integratedPreview()` があることを確認する。同期できない場合はプレビューを起動せず、阻害要因を報告する。
- 正規プレビューは `pnpm --dir /private/tmp/nq-integrate-open-prs-20261114 nrd` を使用する。統合checkoutの場所が変わった場合は `git worktree list --porcelain` で上記統合ブランチのcheckoutを特定する。存在しない場合は作業版で代用しない。
- `127.0.0.1:4174` の既存プロセスをkill・置換しない。古いcheckoutの `pnpm nrd` や直接の `vite` 起動を正規プレビューに使わない。`/__integrated-preview` のroot/headが統合checkoutとその時点のHEADに一致することを確認してから「最新版」と案内する。
- 作業用プレビューは同期完了後に空いている4175以降で起動し、最新版とは案内しない。作業完了時にも未同期の旧ブランチへ戻さない。main向けの独立PRなどで別基点が必要なら別の専用worktreeで隔離し、正規起動は必ず統合checkout経由にする。

## 最低限の確認

変更範囲に応じて個別検査を先に実行し、完了時は原則として次を実行します。

```bash
pnpm lint
pnpm check:architecture
pnpm test
pnpm validate:content
pnpm build
```

## 検査の速度と所有権

- 作業中は `pnpm check:fast` と、変更したソースを渡す
  `pnpm test:related <files...>` を使う。データ全件監査が必要な変更だけ
  `pnpm test:data` を追加する。
- `pnpm check:full` は統合担当が統合後の状態で一度実行する。複数チャットで
  `pnpm check:full`、`pnpm test`、`pnpm build` を同時実行しない。
- `test:fast` は日常の回帰検査、`test:data` はマップ・コンテンツ・描画資産の
  全件監査である。どちらも `pnpm test` の代替ではなく、完全ゲートでは全件を実行する。
- `assets/cinematics/` は制作原本、`graphify-out/`、`dist/`、`test-results/` は生成物である。
  通常の整形・監視・エージェント探索対象に含めない。削除やリポジトリ外への移動は
  所有者の明示指示がある場合だけ行う。

## 修正完了時のプレビュー

- ユーザー向けの修正が完了したら、検査だけで終えず `pnpm nrd` などで最新版の確認用サーバーを起動する。
- Codex の右側にあるアプリ内ブラウザで、修正箇所をすぐ確認できる画面を開いてから完了報告する。
- 古い開発サーバーを使い回さず、必要に応じて終了してから最新版を起動する。
- 問題データ・分類・編集UIの修正は、作業中のworktreeから起動した `/playground.html` の統合「問題レビュー」で確認する。完了報告前に見出しが「問題レビュー」であることを確かめる。
- `/battle-question-audit.html` は本番問題枠のレイアウト全件監査に限定し、問題の整理・分類・内容確認の完了画面に代用しない。
- 古いセーブデータとの不整合が疑われる場合は `?resetSaves=1` を付けた開発用URLで開き、初期化後の新しい状態を確認する。
- 入力欄などの状態を残す必要がある検証を除き、完了時のプレビューは再現可能な初期状態にする。

## 資料室と会話内容の同期

NIHON QUEST に関する会話で決定・修正・検討案や制作／実装状況が変わった場合は、ユーザーから毎回依頼されなくても、該当する計画書とストーリー・アート・技・ポータルの各資料室を照合し、関連するものを同じターンで更新・確認する。決定／案／未決／現行実装を区別する。具体的な対象、公開手順、例外や報告は `docs/REFERENCE_ROOM_SYNC.md` に従う。更新できない対象は未反映と理由を報告する。
