# スマホ相当テストの検証記録

- 対象: `codex/mobile-game-testing-20261130`、テスト変更 `59c68dc4`。統合変更を取り込んだ `352014c2` で確認。
- 追加内容: タイトルの縦画面案内と横画面のセーブ枠、戦闘の技選択、フィールドのメニューをタップ操作で検証。既存のモバイル CI に組み込み、AI と開発者の実施・報告手順を記載。
- Android 相当: Pixel 5 + Chromium、縦画面の案内、横画面のタイトル・戦闘・フィールドの 3 テストが成功。
- iPhone 相当: iPhone 13 + WebKit、同じ 3 テストが公式 Playwright 1.63.0 の Linux コンテナで成功。Mac の WebKit は起動前に異常終了したため、コンテナからローカル開発サーバーに接続して検証した。
- 画面画像: 実行時のタイトル・戦闘・フィールド画像を `/private/tmp/nq-webkit-verify/test-results/` に保存。CI では `mobile-layout-report` に保存する。
- 静的検査: `pnpm check:fast`、追加テストの ESLint・Prettier・`pnpm typecheck:tests` が成功。統合ブランチの後続変更を取り込んだ後、Android 相当の 3 テストを再実行して成功。
- 制限: 実機の iOS Safari / Android Chrome は使っていない。共通テストは代表画面の操作であり、変更箇所ごとの追加確認は必要。CI での全モバイルテストは未実行。
