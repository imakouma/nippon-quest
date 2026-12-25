# Spec: Battle presentation runtime

## 全国の3D戦闘

青森30体、岩手の御三家と地方ボスを含む東日本の残り191体、西日本321体の計542体と、青森のライバル戦に対応する。敵と味方のモデルがそろい、ハードウェアで WebGL 2 が利用できるときに3Dの戦闘を表示する。描画に失敗した場合は従来の戦闘画面で続行する。技・問題・報酬・フィールド復帰は通常の戦闘処理を使う。通常の冒険ではセーブと出現場所に応じた背景を維持する。

[北海道から始める体験バトル](https://nippon-quest-bay.vercel.app/?debug=battle&battleView=3d&party=aomori&enemy=hokkaido-kitakon&arena=forest&lv=5&pick=1)と[大阪から始める体験バトル](https://nippon-quest-bay.vercel.app/?debug=battle&battleView=3d&party=aomori&enemy=osaka-juwanasu-zamurai&arena=farm&lv=5&pick=1)はセーブを更新しない。相手と8種類の背景を選べる。変身後の姿は青森1種類、東日本の残り22種類、西日本29種類。ロクフユノオウは2段階の変身を順に見比べられる。戦闘では通常の変身条件に従う。3D表示ができない場合、一覧では静止画で姿を確認できる。

## Objective

`src/core/battle` が生成した `BattleEvent[]` を、戦闘結果を変更せず、順序保証された表示コマンドへ変換して再生する runtime を `src/scenes/battle/` に置く。Phaser Scene は core の状態と入力を調停し、runtime は表示バッチの直列化、キャンセル、cleanup、skip/fast-forward の範囲だけを担当する。

## Tech Stack

- TypeScript strict / Phaser 3 / Vitest
- 新規依存なし
- core battle、`QuestionResult`、content/schema は変更しない

## Commands

- Focused test: `pnpm vitest run tests/unit/battlePresentationRuntime.test.ts`
- Battle regression: `pnpm vitest run tests/unit/battleUi.test.ts tests/unit/battlePresentationRuntime.test.ts`
- Required gates: `pnpm lint`, `pnpm check:architecture`, `pnpm test`, `pnpm validate:content`, `pnpm build`
- Runtime verification: `pnpm test:e2e:battle`
- Preview: `pnpm exec vite preview --host 127.0.0.1 --port 4175 --strictPort`

## Project Structure

- `src/scenes/battle/presentationRuntime.ts`: BattleEvent から表示コマンドへの純粋変換と直列 runtime
- `src/scenes/battle/eventAnimator.ts`: sprite/tween/camera/audio/HUD を扱う Phaser port 実装
- `src/scenes/Battle.ts`: core battle、入力、runtime の結線
- `tests/unit/battlePresentationRuntime.test.ts`: runtime 契約

## Code Style

```ts
const task = runtime.enqueue(events, narrateContext);
await task;
```

- 表示コマンドは discriminated union とし、暗黙の callback 配列にしない。
- runtime は Phaser を import しない。
- port は text / clock / visual（sprite・tween・camera）/ audio / lifecycle を型で分ける。

## Testing Strategy

- RED を確認してから実装する。
- unit test でイベント順序、キャンセル、port 例外、二重完了、shutdown、skip 範囲を固定する。
- 既存 battle unit/E2E で見た目、効果音、BGM、敵 KO、勝敗復帰の回帰を確認する。
- `Battle.ts` の行数が変更前 1,730 行より確実に減ることを確認する。

## Runtime Contract

- 必殺技の発動は「{name}は {skill}を くりだした！」、敵へのダメージは「{name}に {n}の ダメージを あたえた！」と表示する。文言の正本は `content/i18n/ja.json`。
- バッチは enqueue 順に直列再生する。後続イベントは前イベントの blocking command がすべて完了するまで開始しない。
- `TALK_FIRST` のイベントだけ、同一イベント内の text と visual を並列にする。次イベントへの順序は維持する。
- `activeTaskCount` は待機中と実行中のバッチ数。各バッチは成功・失敗・キャンセルのいずれでも一度だけ完了する。
- `cancel()` と `dispose('shutdown')` は実行中・待機中を中断し、lifecycle cleanup を一度だけ呼ぶ。dispose 後は enqueue できない。
- port 例外は呼び出し元へ伝播し、runtime は残りの表示をキャンセルして cleanup する。
- `skipSkippable()` と fast-forward が省略できるのは自動ウェイトだけ。手動確認 text、visual の最終状態反映、audio scope、core battle は省略しない。

## Boundaries

- Always: BattleEvent の入力順と既存の narration/animation 意味を維持し、AbortSignal を port に渡し、異常終了時に cleanup する。
- Ask first: BattleEvent 契約、content/schema、外部依存、戦闘ルールの変更。
- Never: runtime で HP、ダメージ、勝敗、行動順、乱数を計算しない。参照作品のコード・データ・資産を取り込まない。

## Success Criteria

1. BattleEvent が型付き表示コマンドへ変換され、enqueue 順に再生される。
2. active task、cancel、port error cleanup、二重完了、scene shutdown が unit test で証明される。
3. skip/fast-forward の対象が自動ウェイトに限定され、手動 text と visual は維持される。
4. Battle Scene shutdown が runtime を dispose し、未完了 task を残さない。
5. `Battle.ts` から独自 chain/play と大きなイベント演出責務が移り、行数が 1,730 行未満になる。
6. 戦闘ルールと BattleEvent 生成に差分がなく、必須検査と battle E2E が通る。

## Open Questions

なし。通常の設計判断は委譲文で事前承認済み。
