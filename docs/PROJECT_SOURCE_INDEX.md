# WISDOM MASTERS の資料・データの入口

作業開始時に、探している情報の行から資料を開く。採否やゲーム内への反映は、台本・計画・実装を照合して判断する。

| 探す内容 | 最初に開く資料 | 確認先 |
| --- | --- | --- |
| ゲーム全体の仕様・技術 | [ゲーム設計](00_GAME_DESIGN.md)・[技術構成](01_ARCHITECTURE.md) | 共有統合ブランチの実装と検査 |
| 全国の3D戦闘 | [表示条件と体験バトル](specs/battle-presentation-runtime-spec.md) | [青森](../src/rendering/orchardBattle/aomoriCast.ts)・[東日本](../src/rendering/orchardBattle/eastRoster.ts)・[西日本](../src/rendering/orchardBattle/westRoster.ts)・[キャラと背景の選択](../src/scenes/battle/orchardPicker.tsx)・[スマホ操作の検査](../tests/e2e/game-mobile.spec.ts)・[西日本の操作とセーブの検査](../tests/e2e/orchard-west.spec.ts) |
| 主人公ハルの見た目 | [開始時の7項目と床屋限定の髪型・髪色](00_GAME_DESIGN.md)・[3D表示と確認手順](../tasks/aomori-3d-walk.md) | [試着画面](../local-tools/haru/index.html)・[新規作成](../src/ui/title/NewGameSetup.tsx)・[床屋](../src/ui/field/TownOverlay.tsx)。ローカルの `/local-tools/haru/index.html` はセーブと独立している。床屋の試着は `?barber=1` を付ける |
| 世界観・章の流れ | [物語仕様](09_STORY.md)・[東北の場面別台本](10_TOHOKU_SCENARIO.md) | [章別シナリオの目次](README.md)・[イベント台帳](cinematics/EVENT_PRODUCTION_INVENTORY.md) |
| 青森が始まる前の導入 | [V00「日本から知識が消えた日」](cinematics/VIDEO_SCRIPT_00_KNOWLEDGE_LOSS.md) | [台詞原本](cinematics/V00_DIALOGUE_BOARD_REVISION_V1.json)・[絵コンテ](cinematics/V00_STORYBOARD_REVIEW.md)・[仮動画の記録](cinematics/V00_ANIMATIC_REVIEW.md) |
| 青森での目覚め・ミチル | [V01映像台本](cinematics/VIDEO_SCRIPTS_01_OPENING_COMPANIONS.md#v01-風の中の目覚め)・[ミチルの映像設計](cinematics/PROLOGUE_MICHIRU_TREATMENT.md) | ゲームの台詞とイベントは次の行 |
| ゲームで現在再生する物語 | [日本語台詞](../content/i18n/ja.json)・[場面順](../src/scenes/overworld/storyScenes.ts)・[発生条件](../src/scenes/overworld/storyFlow.ts) | [ボス前後の台詞](../src/scenes/overworld/chapterMilestones.ts)・[マップ](../maps/) |
| 青森編・岩手（盛岡と遠野）の紙芝居 | [序盤計画書](../tasks/opening-companion-encounters-plan.md) | [青森の紙芝居](https://nihon-quest-story-guide.imamurakouma623.chatgpt.site/#opening-latest)・[岩手の紙芝居](https://nihon-quest-story-guide.imamurakouma623.chatgpt.site/#iwate-story)・[公開版77の本文・台詞・場所の控え](story/PAPER_THEATER_V77.json) |
| 青森90ページのゲーム実装差分 | [実装差分と着手順](../tasks/aomori-story-implementation-audit.md) | [青森のゲーム内台本](../content/story/aomori-field-story.json)・[青森県のイベント・関所・ぬし](../content/prefectures/aomori.json)・[地域進行のE2E](../tests/e2e/regional-progression.spec.ts) |
| 動画・設定画・画像生成の記録 | [映像マスター](cinematics/VIDEO_MASTER_34.md)・[V00の画像参照](cinematics/V00_REFERENCE_PACK.md) | [旧原本台帳](../imports/cinematic-assets-manifest.json)と下記の制作原本 |
| 教材・ゲームデータ | [コンテンツ規格](04_CONTENT_TEMPLATES.md)・[学習エンジン](10_LEARNING_ENGINE.md) | [問題](../content/questions/)・[県データ](../content/prefectures/)・[モンスター](../content/monsters/)・[教育理念](intent/NIHON_QUEST_INTENT.md) |
| 6教科233技の習得・成長とロードマップ | ゲーム内「がくしゅう」の本棚で教科を選ぶ（技・単元の全体図を切り替え、単元から練習へ進める）・[全教科の確認用マップ](../public/learning-atlas/math-atlas.html)・[たしざんぎり体験](../addition-trial.html)・[そろばんはじきの技詳細](../public/learning-atlas/math-atlas.html?subject=sansu&map=skills&skill=sk-math-3-04)から「そろばんはじきをためす」。問題中・戦闘中も元の技詳細に戻れる。 | [国・理・社・生・英の条件](../content/subject-skill-unit-rules.json)・[算数の習得](../content/math-skill-prerequisites.json)・[算数の成長](../content/math-skill-level-units.json)・[全教科の問題照合](../tests/unit/mathRoadmap.test.ts)・[成長の検証](../tests/unit/subjectRoadmap.test.ts)・[技のつながりを決める処理](../scripts/roadmap-atlas-links.ts)。技別MPは [上限データ](../content/skill-mp-limits.json) と [仕様](specs/skill-mp.md) を参照。教材変更時は `pnpm gen:manifest`、`pnpm gen:roadmap` で両方の地図を再生成する。 |
| 旧ブランチ・未統合資料 | [回収資料の入口](recovered/README.md)・[前回の全体目録](recovered/inventory-20261126/README.md) | 下記の確認結果 |
| 全国47町・746軒の室内3D | [町と建物の対応](../tasks/aomori-3d-walk.md#全国の町と建物の中)・[東京の工房](https://nippon-quest-bay.vercel.app/experiments/aomori-3d/index.html?town=tokyo&room=smith)・[札幌の市場](https://nippon-quest-bay.vercel.app/experiments/aomori-3d/index.html?town=hokkaido&room=shop)・[りんごの町](https://nippon-quest-bay.vercel.app/experiments/aomori-3d/index.html?town=apple) | [原図と室内配置](../experiments/aomori-3d/interior/plan.ts)・[青森18戸](../experiments/aomori-3d/check-interiors.mjs)・[ほかの46町728軒](../experiments/aomori-3d/check-northern-interiors.mjs)・[本編の操作検査](../tests/e2e/apple-town-interiors.spec.ts) |
| 全国47都道府県と離島の3D散策体験 | [概要と検査](../tasks/aomori-3d-walk.md) | [専用ページ](../experiments/aomori-3d/index.html)・[全国の原図と名所](../experiments/aomori-3d/regions.ts)・[地域切替と往復の検査](../experiments/aomori-3d/check-regions.mjs)・[本編と共通の地図](../maps/aomori-field.json)・[3Dの配置と通行判定](../experiments/aomori-3d/field.ts) |
| りんごの町の3D表示 | [表示範囲と確認地点](../tasks/aomori-3d-walk.md#本編のりんごの町)・[町の原図](../maps/aomori-town.json) | [町並み](../experiments/aomori-3d/appleTown.ts)・[住人のモデルと歩行](../experiments/aomori-3d/townResident.ts)・[地面と水際](../experiments/aomori-3d/appleTownGround.ts)・[外周](../experiments/aomori-3d/appleTownScenery.ts)・[地形の検査](../tests/unit/appleTownLandscape.test.ts) |
| 捕獲率シミュレーター・属性相性表・相性図・札の一覧 | [ローカル確認ツールの入口](../local-tools/index.html) | 統合ブランチを取り込んだ作業ツリーのVite、または正規ローカルの `/local-tools/index.html` で開く。捕獲・属性の値はゲームと共通。[旧試作の保存版](recovered/capture-tools-20261208.zip) |

旧版から引き継いだ英語50問・生活科36問の技は、教科別の `*-skill-assignments.json` で管理する。学習ロードマップへの接続は `content/curriculum/*-legacy-regional-questions.json` に記録し、教材のレビュー状態は下書きとする。

## 機能別の調べ方

| 機能 | 仕様・作業の入口 | 編集元と実装 | 検査・見分け方 |
| --- | --- | --- | --- |
| 問題・問題レビュー | [教材の書き方](04_CONTENT_TEMPLATES.md)・[統合レビュー仕様](specs/question-workspace-unification-spec.md)・[国語のレビュー手順](KOKUGO_REVIEW_WORKFLOW.md) | [問題JSON](../content/questions/)・[契約](../src/questions/contracts.ts)・[表示](../src/questions/renderers/)・[レビュー画面](../src/tools/playground.tsx)・[保存](../src/tools/questionSave.ts) | 統合プレビューの /playground.html にある「問題レビュー」。pnpm validate:content。battle-question-audit.html は本番問題枠の監査。[公開版](https://imakouma.github.io/nippon-quest/playground.html)・[配信コミット](https://imakouma.github.io/nippon-quest/__deployment.txt) |
| カリキュラム・学習記録・ロードマップ | [学習設計](10_LEARNING_ENGINE.md)・[カリキュラム契約](specs/SPEC-curriculum-model.md)・[ロードマップ表示モデル](specs/SPEC-roadmap-view-model.md) | [カリキュラムJSON](../content/curriculum/)・[学習ロジック](../src/core/learning/)・[ロードマップ表示](../src/scenes/overworld/roadmap.ts) | pnpm validate:curriculum-graph、pnpm audit:roadmap-graph --strict |
| 戦闘・技・相性 | [ゲーム設計](00_GAME_DESIGN.md)・[能力値仕様](specs/SPEC-academic-battle-stats.md)・[戦闘演出仕様](specs/battle-presentation-runtime-spec.md) | [技データ](../content/skills.json)・[相性](../content/balance/elements.json)・[戦闘計算](../src/core/battle/)・[画面と演出](../src/scenes/battle/) | pnpm audit:battle-balance、pnpm test:e2e:battle。教科別の技・対応表は content/ の *-skills.json と *-skill-assignments.json |
| 地図・町・進行 | [東北の素材・名所](05_TOHOKU_SEED.md)・[現行設計](00_GAME_DESIGN.md)・[目的の方向表示](specs/quest-direction-guidance.md)・[ぼうけんのてちょう（試作）](specs/adventure-journal.md) | [Tiledマップ](../maps/)・[地理生成元](../scripts/data/geo.ts)・[全国の構造](../content/world/japan.json)・[県の定義](../content/prefectures/)・[移動と解放](../src/core/progression/) | pnpm audit:worldmap、pnpm test:e2e:progression。public/worldmap.json は生成地図 |
| 岩手のフィールド装飾 | [東北の素材・名所](05_TOHOKU_SEED.md#21-岩手県iwate) | [配置](../maps/iwate-field.json)・[描画素材](../assets/field-objects/iwate/landmarks.json) | [岩手の名所描画テスト](../tests/e2e/iwate-landmarks.spec.ts)・[青森・岩手の道路回避検査](../tests/unit/landmarkRoadClearance.test.ts) |
| 宮城のフィールド装飾 | [東北の素材・名所](05_TOHOKU_SEED.md#22-宮城県miyagi) | [配置](../maps/miyagi-field.json)・[描画素材](../assets/field-objects/miyagi/landmarks.json) | [宮城の名所描画テスト](../tests/e2e/miyagi-landmarks.spec.ts)・[道路回避検査](../tests/unit/landmarkRoadClearance.test.ts) |
| 秋田のフィールド装飾 | [東北の素材・名所](05_TOHOKU_SEED.md#23-秋田県akita) | [配置](../maps/akita-field.json)・[描画素材](../assets/field-objects/akita/landmarks.json) | [秋田の名所描画テスト](../tests/e2e/akita-landmarks.spec.ts)・[道路回避検査](../tests/unit/landmarkRoadClearance.test.ts) |
| 山形・福島のフィールド装飾 | [東北の素材・名所](05_TOHOKU_SEED.md) | [山形](../maps/yamagata-field.json)・[福島](../maps/fukushima-field.json)・[ゲーム画面の検証](../tests/e2e/tohoku-field-landmarks.spec.ts)・[道路回避検査](../tests/unit/landmarkRoadClearance.test.ts) |
| 全国のフィールド装飾 | [都道府県ごとの配置点数](NATIONAL_FIELD_LANDMARKS.md)・[名所画像の出典と利用条件](release/field-landmark-atlas-provenance.md) | [フィールド・離島](../maps/)・[道路回避検査](../tests/unit/landmarkRoadClearance.test.ts) |
| アート・アニメーション・音 | [アート規格](06_ART_BIBLE.md)・[アニメ仕様](specs/SPEC-animation-coverage.md)・[主人公・ミチルのピクセル制作資料](../tasks/character-pixel-reference-20261130.md)・[戦闘BGM計画](../tasks/battle-bgm-plan.md) | [配信スプライト](../assets/sprites/)・[音](../assets/audio/)・[描画実装](../src/rendering/)・[映像マスター](cinematics/VIDEO_MASTER_34.md) | pnpm audit:assets、pnpm check:animation-production。Git管理外の制作原本とサイト側の画像は下記参照 |
| セーブ・アカウント | [保存の設計](00_GAME_DESIGN.md)・[クラウド保存仕様](specs/SPEC-account-cloud-save.md)・[運用と実ログイン検証](ACCOUNT_SETUP.md) | [端末保存](../src/core/state/save.ts)・[アカウント同期](../src/core/state/accountSaves.ts)・[API](../server/account-api.ts)・[DB保存](../server/save-repository.ts)・[予備サイトの中継](../server/backup-account.ts) | [認証の往復](../tests/unit/backupGoogleFlow.test.ts)・[両サイトの保存](../tests/unit/sharedSiteSaves.test.ts)・[E2E](../tests/e2e/account-cloud-save.spec.ts)。テスト結果と実環境の設定・疎通は別に確認する |
| スマホ画面の検証 | [スマホ相当の画面検証](MOBILE_TESTING.md) | [端末設定](../tests/e2e/playwright.mobile.config.ts)・[ゲーム本体](../tests/e2e/game-mobile.spec.ts)・[教材](../tests/e2e/question-mobile.spec.ts) | pnpm test:e2e:mobile。ブラウザ再現と実機確認を区別する |
| 開発プレビュー・統合検査 | [リポジトリ運用](../AGENTS.md)・[統合プレビュー](../tasks/integrated-preview-walkthrough.md)・[性能予算](DEVELOPMENT_PERFORMANCE.md) | [正規起動](../scripts/start-integrated-preview.ts)・[配信元確認](../scripts/integrated-preview.ts)・[コマンド定義](../package.json) | 正規は pnpm nrd、4174の /__integrated-preview で root/head を確認。pnpm check:full は統合後に実行 |

### 混同しやすい保存先

- 機能別仕様は [docs/specs](specs/) に集約。作業計画、TODO、検証記録は tasks/ にある。各計画の当時の状態や実装予定を確認し、専用仕様と現行の入口を照合して採用状況を判断する。ルートのシステム設計、実ファイル、各検査への入口を上表に載せる。
- 問題JSONの編集元は content/questions/。content/manifest.json、assets/catalog.json、schemas/ は生成物。生成処理は [package.json](../package.json) の gen:manifest と gen:schemas を参照する。
- ゲストのセーブは端末にある。Googleログインによるアカウント同期は任意で、実際の利用にはAPI・DB・認証設定と検証が必要。プレイヤーのセーブ、制作時の資料バックアップ、Git履歴を区別する。
- 新しい資料を追加・移動したときは該当行を更新する。
