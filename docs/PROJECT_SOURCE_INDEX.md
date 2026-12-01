# NIHON QUEST の資料・データの入口

作業開始時に、探している情報の行から資料を開く。採否やゲーム内への反映は、台本・計画・実装を照合して判断する。

| 探す内容 | 最初に開く資料 | 確認先 |
| --- | --- | --- |
| ゲーム全体の仕様・技術 | [ゲーム設計](00_GAME_DESIGN.md)・[技術構成](01_ARCHITECTURE.md) | 共有統合ブランチの実装と検査 |
| 世界観・章の流れ | [物語仕様](09_STORY.md)・[東北の場面別台本](10_TOHOKU_SCENARIO.md) | [章別シナリオの目次](README.md)・[イベント台帳](cinematics/EVENT_PRODUCTION_INVENTORY.md) |
| 青森が始まる前の導入 | [V00「日本から知識が消えた日」](cinematics/VIDEO_SCRIPT_00_KNOWLEDGE_LOSS.md) | [台詞原本](cinematics/V00_DIALOGUE_BOARD_REVISION_V1.json)・[絵コンテ](cinematics/V00_STORYBOARD_REVIEW.md)・[仮動画の記録](cinematics/V00_ANIMATIC_REVIEW.md) |
| 青森での目覚め・ミチル | [V01映像台本](cinematics/VIDEO_SCRIPTS_01_OPENING_COMPANIONS.md#v01-風の中の目覚め)・[ミチルの映像設計](cinematics/PROLOGUE_MICHIRU_TREATMENT.md) | ゲームの台詞とイベントは次の行 |
| ゲームで現在再生する物語 | [日本語台詞](../content/i18n/ja.json)・[場面順](../src/scenes/overworld/storyScenes.ts)・[発生条件](../src/scenes/overworld/storyFlow.ts) | [ボス前後の台詞](../src/scenes/overworld/chapterMilestones.ts)・[マップ](../maps/) |
| 青森編・岩手（盛岡と遠野）の紙芝居 | [序盤計画書](../tasks/opening-companion-encounters-plan.md) | [青森の紙芝居](https://nihon-quest-story-guide.imamurakouma623.chatgpt.site/#opening-latest)・[岩手の紙芝居](https://nihon-quest-story-guide.imamurakouma623.chatgpt.site/#iwate-story)・[公開版76の本文・台詞・場所の控え](story/PAPER_THEATER_V76.json) |
| 青森90ページのゲーム実装差分 | [実装差分と着手順](../tasks/aomori-story-implementation-audit.md) | [青森のゲーム内台本](../content/story/aomori-field-story.json)・[青森県のイベント・関所・ぬし](../content/prefectures/aomori.json)・[地域進行のE2E](../tests/e2e/regional-progression.spec.ts) |
| 動画・設定画・画像生成の記録 | [映像マスター](cinematics/VIDEO_MASTER_34.md)・[V00の画像参照](cinematics/V00_REFERENCE_PACK.md) | [旧原本台帳](../imports/cinematic-assets-manifest.json)と下記の制作原本 |
| 教材・ゲームデータ | [コンテンツ規格](04_CONTENT_TEMPLATES.md)・[学習エンジン](10_LEARNING_ENGINE.md) | [問題](../content/questions/)・[県データ](../content/prefectures/)・[モンスター](../content/monsters/)・[教育理念](intent/NIHON_QUEST_INTENT.md) |
| 6教科233技の習得・成長とロードマップ | ゲーム内「がくしゅう」→「技の全体図」・[全教科の確認用マップ](../public/learning-atlas/math-atlas.html)・[たしざんぎり体験](../addition-trial.html)・[そろばんはじきの技詳細](../public/learning-atlas/math-atlas.html?subject=sansu&map=skills&skill=sk-math-3-04)から「そろばんはじきをためす」。問題中・戦闘中も元の技詳細に戻れる。 | [国・理・社・生・英の条件](../content/subject-skill-unit-rules.json)・[算数の習得](../content/math-skill-prerequisites.json)・[算数の成長](../content/math-skill-level-units.json)・[技ごとの最大MP](../content/skill-mp-limits.json)・[全教科の問題照合](../tests/unit/mathRoadmap.test.ts)・[成長の検証](../tests/unit/subjectRoadmap.test.ts)・[技のつながりを決める処理](../scripts/roadmap-atlas-links.ts)。教材変更時は `pnpm gen:manifest`、`pnpm gen:roadmap` で両方の地図を再生成する。 |
| 旧ブランチ・未統合資料 | [回収資料の入口](recovered/README.md)・[前回の全体目録](recovered/inventory-20261126/README.md) | 下記の確認結果 |

## 機能別の調べ方

| 機能 | 仕様・作業の入口 | 編集元と実装 | 検査・見分け方 |
| --- | --- | --- | --- |
| 問題・問題レビュー | [教材の書き方](04_CONTENT_TEMPLATES.md)・[統合レビュー仕様](specs/question-workspace-unification-spec.md)・[国語のレビュー手順](KOKUGO_REVIEW_WORKFLOW.md) | [問題JSON](../content/questions/)・[契約](../src/questions/contracts.ts)・[表示](../src/questions/renderers/)・[レビュー画面](../src/tools/playground.tsx)・[保存](../src/tools/questionSave.ts) | 統合プレビューの /playground.html にある「問題レビュー」。pnpm validate:content。battle-question-audit.html は本番問題枠の監査 |
| カリキュラム・学習記録・ロードマップ | [学習設計](10_LEARNING_ENGINE.md)・[カリキュラム契約](specs/SPEC-curriculum-model.md)・[ロードマップ表示モデル](specs/SPEC-roadmap-view-model.md) | [カリキュラムJSON](../content/curriculum/)・[学習ロジック](../src/core/learning/)・[ロードマップ表示](../src/scenes/overworld/roadmap.ts) | pnpm validate:curriculum-graph、pnpm audit:roadmap-graph --strict |
| 戦闘・技・相性 | [ゲーム設計](00_GAME_DESIGN.md)・[能力値仕様](specs/SPEC-academic-battle-stats.md)・[戦闘演出仕様](specs/battle-presentation-runtime-spec.md) | [技データ](../content/skills.json)・[相性](../content/balance/elements.json)・[戦闘計算](../src/core/battle/)・[画面と演出](../src/scenes/battle/) | pnpm audit:battle-balance、pnpm test:e2e:battle。教科別の技・対応表は content/ の *-skills.json と *-skill-assignments.json |
| 地図・町・進行 | [東北の素材・名所](05_TOHOKU_SEED.md)・[現行設計](00_GAME_DESIGN.md)・[目的の方向表示](specs/quest-direction-guidance.md)・[ぼうけんのてちょう（試作）](specs/adventure-journal.md) | [Tiledマップ](../maps/)・[地理生成元](../scripts/data/geo.ts)・[全国の構造](../content/world/japan.json)・[県の定義](../content/prefectures/)・[移動と解放](../src/core/progression/) | pnpm audit:worldmap、pnpm test:e2e:progression。public/worldmap.json は生成地図 |
| アート・アニメーション・音 | [アート規格](06_ART_BIBLE.md)・[アニメ仕様](specs/SPEC-animation-coverage.md)・[戦闘BGM計画](../tasks/battle-bgm-plan.md) | [配信スプライト](../assets/sprites/)・[音](../assets/audio/)・[描画実装](../src/rendering/)・[映像マスター](cinematics/VIDEO_MASTER_34.md) | pnpm audit:assets、pnpm check:animation-production。Git管理外の制作原本とサイト側の画像は下記参照 |
| セーブ・アカウント | [保存の設計](00_GAME_DESIGN.md)・[クラウド保存仕様](specs/SPEC-account-cloud-save.md)・[運用と実ログイン検証](ACCOUNT_SETUP.md) | [端末保存](../src/core/state/save.ts)・[アカウント同期](../src/core/state/accountSaves.ts)・[API](../server/account-api.ts)・[DB保存](../server/save-repository.ts) | [E2E](../tests/e2e/account-cloud-save.spec.ts)。テスト結果と実環境の設定・疎通は別に確認する |
| スマホ画面の検証 | [スマホ相当の画面検証](MOBILE_TESTING.md) | [端末設定](../tests/e2e/playwright.mobile.config.ts)・[ゲーム本体](../tests/e2e/game-mobile.spec.ts)・[教材](../tests/e2e/question-mobile.spec.ts) | pnpm test:e2e:mobile。ブラウザ再現と実機確認を区別する |
| 開発プレビュー・統合検査 | [リポジトリ運用](../AGENTS.md)・[統合プレビュー](../tasks/integrated-preview-walkthrough.md)・[性能予算](DEVELOPMENT_PERFORMANCE.md) | [正規起動](../scripts/start-integrated-preview.ts)・[配信元確認](../scripts/integrated-preview.ts)・[コマンド定義](../package.json) | 正規は pnpm nrd、4174の /__integrated-preview で root/head を確認。pnpm check:full は統合後に実行 |

### 混同しやすい保存先

- 機能別仕様は [docs/specs](specs/) に集約。作業計画、TODO、検証記録は tasks/ にある。各計画の当時の状態や実装予定を確認し、専用仕様と現行の入口を照合して採用状況を判断する。ルートのシステム設計、実ファイル、各検査への入口を上表に載せる。
- 問題JSONの編集元は content/questions/。content/manifest.json、assets/catalog.json、schemas/ は生成物。生成処理は [package.json](../package.json) の gen:manifest と gen:schemas を参照する。
- ゲストのセーブは端末にある。Googleログインによるアカウント同期は任意で、実際の利用にはAPI・DB・認証設定と検証が必要。プレイヤーのセーブ、制作時の資料バックアップ、Git履歴を区別する。
- 手元で見つからない場合は、[Gitと原本の所在](#git-と制作原本の所在)から対象ブランチやSitesを確認する。新しい資料を追加・移動したときは該当行を更新する。

## Git と制作原本の所在

- 共通作業の基準はローカルの **codex/publish-problem-review-20261116**。作業チャットは専用の worktree へ取り込む。origin（tktm-1018/nihonquest）と imakouma（imakouma/nippon-quest）にはそれぞれ別系統の main がある。共有統合版との関係は git rev-list --left-right --count で確認する。
- docs/cinematics/ には台本・プロンプト・出典・レビューが入る。assets/cinematics/ はGit管理外の制作原本。V00絵コンテの現物は **~/Documents/ChatGPT/education-2d-RPG/assets/cinematics/storyboards/v00-v1/** にあった。専用 worktree で物理ファイルへのリンクが開けない場合は、この元の作業場所と台帳を照合する。
- recovered/ は回収時点の記録。類似名の現行資料と同じ扱いにする前に採用履歴を調べる。/private/tmp の作業コピーやアーカイブは一時保存。

## 資料室のソース

各資料室はゲーム本体とは別の Sites プロジェクト。最新のソースと公開状態は Sites のプロジェクトIDで取得する。

| 資料室 | プロジェクトID | 2026-11-27に確認した最新保存版 |
| --- | --- | --- |
| [ストーリー](https://nihon-quest-story-guide.imamurakouma623.chatgpt.site/) | appgprj_6b07dfabbc3881919dae0ed6ea538619 | 46 / 22482d04 |
| [アート](https://nihon-quest-art-library.imamurakouma623.chatgpt.site/) | appgprj_6ad9e52667948191966446e66e6c55ce | 30 / 0ccaf953 |
| [技](https://nihon-quest-skill-library.imamurakouma623.chatgpt.site/) | appgprj_6b07f2ba47448191895ee27d02113658 | 1 / a56cc5b3 |
| [ポータル](https://nihon-quest-portal.imamurakouma623.chatgpt.site/) | appgprj_6b07e2f5b3408191bf7fc30f8cee0de3 | 5 / 7edfaf76 |

ストーリー資料室では paper-theater.py に紙芝居の本文、opening-update.py に青森ページの設定、dist/paper-theater/ に掲載画像がある。ゲームリポジトリ側のJSONは公開版の読み取り用控え。画像パスとSHA-256は原本照合に使う。編集前には控えのソースコミットと Sites の最新版を照合する。[資料室同期ルール](REFERENCE_ROOM_SYNC.md)

## 2026-11-27 の確認結果

- ローカルの参照520件、重複を除く先端394件を確認。共有統合版 0ff5da94 の祖先219先端。全先端の docs/cinematics、回収資料、主要ストーリー・序盤計画・同期ルールをファイル単位で比較した。基準にないパスは対象範囲で1件、V00やプロローグ等の名前で新規の候補は0件。同じパスに別内容があるものは28件で、採否は資料ごとに確認する。
- 登録 worktree 108件のうち20件が存在し、4件に未コミットの状態があった。変更・未追跡のステータス行は計220件。88件のディレクトリは不在で、そこにしかなかった未コミット作業は確認できない。
- GitHub の origin/main は 5cd17da6、imakouma/main は 9302d579。ローカル統合版との先端比較は、それぞれ左1113／右74、左92／右35コミット。確認したリモートの同名統合ブランチは imakouma の 6bec298b で、ローカル統合版より278コミット前。そのリモートブランチだけでは現行統合版を復元できない。他の参照や保管先への到達性は別途確認が必要。
- V00台本は共有統合版にあった。V00のC06とC07の原画を元の作業場所で確認し、調査した20 worktree でC06の現物が見つかったのは1か所。原本の永続バックアップと、別の端末・サービスでのコピーは未確認。

## バックアップの参照先

- ローカルのバックアップは **~/Documents/ChatGPT/NIHON-QUEST-backup-20261127/**。制作原本1,901件と、紙芝居公開版40の画像・地図22件を収録。manifest.json にサイズと SHA-256 を記録し、全件を原本と照合した。
- 11月26日版の **~/Documents/ChatGPT/NIHON-QUEST-backup-20261126/** には、当時の制作原本、Git bundle、未コミット資料の控えがある。両方とも同じMac上のコピーなので、端末故障や紛失に備えるには別媒体のコピーが必要。
- 統合ブランチのGit履歴を保全する保存先は [非公開GitHubリポジトリ](https://github.com/imakouma/nihon-quest-integration-backup)。Git管理外の制作原本は上記のローカルバックアップを参照する。
