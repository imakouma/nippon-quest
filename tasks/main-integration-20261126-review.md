# main と統合版の統合記録（2026-11-26）

基点: 統合版 `5161a543`、main `9650d81f`。作業ブランチの統合直前 HEAD は `ce5ae2ca`。元の両版は merge commit の親に残る。

- 教材は `nonmath-audit-repair-20261124-result.md` の監査済み版を優先し、main 側のみの変更は採用。両方で異なった問題は本文・選択肢・正答・解説・音声を一組として保持した。該当21問を下に記録する。
- 学習順は監査修復後に再分類した統合版を維持。技データは3方向で項目ごとに統合し、main の割り当てと統合版の変更を保持。てこ問題は統合版の新しい図と代替文を維持。
- 技の画面と算数の進捗表示は main の構成を維持し、CIに教材修復の回帰検査を残した。素材 catalog は再生成。
- Google ログインとクラウド保存は main の実装と仕様を取り込む。認証後 callback の実環境検証は別途必要。

## 双方が変更した問題

- `legacy.kokugo.g3.jpn-3-16.0cc07d0d5f15` (`content/questions/kokugo/g3/legacy-jpn-3-16/set-001.json`)
- `legacy.kokugo.g3.jpn-3-19.2f10f53b2af5` (`content/questions/kokugo/g3/legacy-jpn-3-19/set-001.json`)
- `legacy.kokugo.g3.jpn-3-19.79f54db33e7d` (`content/questions/kokugo/g3/legacy-jpn-3-19/set-001.json`)
- `legacy.kokugo.g3.jpn-3-19.848362467da6` (`content/questions/kokugo/g3/legacy-jpn-3-19/set-001.json`)
- `legacy.kokugo.g3.jpn-3-20.b7adfb821ddb` (`content/questions/kokugo/g3/legacy-jpn-3-20/set-001.json`)
- `legacy.kokugo.g3.jpn-3-20.c7c16f373027` (`content/questions/kokugo/g3/legacy-jpn-3-20/set-001.json`)
- `legacy.kokugo.g3.jpn-3-4.1bc2578e027c` (`content/questions/kokugo/g3/legacy-jpn-3-4/set-001.json`)
- `legacy.kokugo.g3.jpn-3-4.6c6faa38d290` (`content/questions/kokugo/g3/legacy-jpn-3-4/set-001.json`)
- `legacy.kokugo.g3.jpn-3-4.72fbcbc2c72f` (`content/questions/kokugo/g3/legacy-jpn-3-4/set-001.json`)
- `legacy.kokugo.g3.jpn-3-4.d2c8f30eef1d` (`content/questions/kokugo/g3/legacy-jpn-3-4/set-001.json`)
- `legacy.kokugo.g3.jpn-3-7.51a081fff200` (`content/questions/kokugo/g3/legacy-jpn-3-7/set-001.json`)
- `legacy.kokugo.g3.jpn-3-7.530cc8361ed8` (`content/questions/kokugo/g3/legacy-jpn-3-7/set-001.json`)
- `legacy.kokugo.g3.jpn-3-7.98feb53edf80` (`content/questions/kokugo/g3/legacy-jpn-3-7/set-001.json`)
- `legacy.kokugo.g4.jpn-4-31.c4499447c517` (`content/questions/kokugo/g4/legacy-jpn-4-31/set-001.json`)
- `legacy.kokugo.g4.jpn-4-31.e392172ca672` (`content/questions/kokugo/g4/legacy-jpn-4-31/set-001.json`)
- `legacy.kokugo.g4.jpn-4-32.6b30823de3da` (`content/questions/kokugo/g4/legacy-jpn-4-32/set-001.json`)
- `legacy.kokugo.g4.jpn-4-32.70d7c5b1832e` (`content/questions/kokugo/g4/legacy-jpn-4-32/set-001.json`)
- `legacy.kokugo.g4.jpn-4-39.6d99d371877a` (`content/questions/kokugo/g4/legacy-jpn-4-39/set-001.json`)
- `legacy.kokugo.g4.jpn-4-40.8a4784d5eb93` (`content/questions/kokugo/g4/legacy-jpn-4-40/set-001.json`)
- `source.kokugo.g6.jpn-6-2.c4d48e6fc1be` (`content/questions/kokugo/g6/legacy-jpn-6-2/set-001.json`)
- `source.kokugo.g6.jpn-6-2.6739f15cc737` (`content/questions/kokugo/g6/legacy-jpn-6-2/set-001.json`)

## 検証

- `pnpm check:fast` 成功。アプリ・サーバー双方の型検査と lint、境界検査を含む。
- `pnpm test:fast`: 21ファイル・312テスト成功。認証・保存・戦闘・技・問題関連43ファイル・369テスト、教材修復・技レベル・学習画面関連7ファイル・241テストも成功（対象は重複し得る）。
- `pnpm validate:content` と `pnpm build` 成功。教材の人間による承認は469ファイルで待機中。
- 作業版4175で新規開始・技編成・詳細を実画面確認。`hero-skill-loadout.spec.ts` の技編成と再読込、`nonmath-audit-repair.spec.ts` の修復教材4サイズ描画が成功。画像は `test-results/hero-skill-loadout-5番目の技メニューで編成し、再読み込み後も保持する/hero-skill-loadout.png` に一時生成された。
- 本番の Google アカウントでの認証 callback、実サービスへのデータ保存、全教材の教育監修は未実施。
