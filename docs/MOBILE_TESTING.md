# スマホ相当の画面検証

WISDOM MASTERS の画面変更では、Playwright でスマホの画面サイズ・タッチ・回転を再現して操作を確認する。これはパソコン上のブラウザによる検証であり、iPhone や Android の実機検証とは分けて報告する。

## 共通の自動検査

```bash
pnpm exec playwright install chromium webkit
pnpm test:e2e:mobile
```

`tests/e2e/playwright.mobile.config.ts` は iPhone 13 相当の WebKit と Pixel 5 相当の Chromium で、問題レビューとゲーム本体のモバイルテストを実行する。ゲーム本体では、縦画面の回転案内、横画面でのタイトル・セーブ枠のタップ、戦闘メッセージ・技メニューとフィールドメニューのタップを確認する。各検査は分離されたブラウザデータを使う。スクリーンショットと失敗時の記録は `test-results/` にあり、CI では `mobile-layout-report` として保存される。

ゲーム本体の短い確認だけを実行する場合：

```bash
pnpm exec playwright test --config tests/e2e/playwright.mobile.config.ts game-mobile.spec.ts
```

`E2E_USE_DEV_SERVER=1` を指定すると開発サーバーで確認できる。新しい checkout では先に `pnpm gen:manifest` を実行する。公開版に近い確認には省略し、設定が起動するビルド済みプレビューを使う。ポートが使用中なら `E2E_PORT=4175` 以降の空き番号を指定する。正規の 4174 は使わない。

## 変更ごとの追加検証

上記は代表的な操作の回帰検査であり、全ての画面を網羅しない。Codex、Muse、その他の開発者は、変更した画面について以下も行う。

1. iPhone 相当と Android 相当で、変更した画面と関連する主要操作を実行する。縦画面は回転案内、横画面は実際の操作を確認する。
2. 画面の見切れ、重なり、タップできない要素を調べ、必要に応じてスクリーンショットを残す。画面に合わせたサイズ変更だけを行い、操作確認済みと扱わない。
3. 再現可能な重要な不具合や繰り返し必要な操作には Playwright テストを追加する。ゲーム本体のモバイル検査は `game-mobile.spec.ts`、教材の画面検査は `question-mobile.spec.ts` を入口とする。
4. PR や完了報告に、確認した画面・端末プロファイル・向き・操作・実行したコマンドと結果を書く。失敗、未実行、利用できないブラウザも明記する。WebKit 再現を「実機 Safari」と表現しない。

Playwright の WebKit は iOS Safari の実機ではない。OS のキーボード、実機固有のタッチ・性能・音声・描画などは別途実機確認が必要になる。実機で試した場合だけ、端末名・OS・ブラウザと結果を「実機確認」として記録する。外部の実機サービスやユーザーの端末に勝手に接続しない。
