# NIHON QUEST の資料・データの入口

作業開始時に、探している情報の行から資料を開く。採否やゲーム内への反映は、台本・計画・実装を照合して判断する。

| 探す内容 | 最初に開く資料 | 確認先 |
| --- | --- | --- |
| ゲーム全体の仕様・技術 | [ゲーム設計](00_GAME_DESIGN.md)・[技術構成](01_ARCHITECTURE.md) | 共有統合ブランチの実装と検査 |
| 世界観・章の流れ | [物語仕様](09_STORY.md)・[東北の場面別台本](10_TOHOKU_SCENARIO.md) | [章別シナリオの目次](README.md)・[イベント台帳](cinematics/EVENT_PRODUCTION_INVENTORY.md) |
| 青森が始まる前の導入 | [V00「日本から知識が消えた日」](cinematics/VIDEO_SCRIPT_00_KNOWLEDGE_LOSS.md) | [台詞原本](cinematics/V00_DIALOGUE_BOARD_REVISION_V1.json)・[絵コンテ](cinematics/V00_STORYBOARD_REVIEW.md)・[仮動画の記録](cinematics/V00_ANIMATIC_REVIEW.md) |
| 青森での目覚め・ミチル | [V01映像台本](cinematics/VIDEO_SCRIPTS_01_OPENING_COMPANIONS.md#v01-風の中の目覚め)・[ミチルの映像設計](cinematics/PROLOGUE_MICHIRU_TREATMENT.md) | ゲームの台詞とイベントは次の行 |
| ゲームで現在再生する物語 | [日本語台詞](../content/i18n/ja.json)・[場面順](../src/scenes/overworld/storyScenes.ts)・[発生条件](../src/scenes/overworld/storyFlow.ts) | [ボス前後の台詞](../src/scenes/overworld/chapterMilestones.ts)・[マップ](../maps/) |
| 新しい青森序盤・御三家・リク | [序盤計画書](../tasks/opening-companion-encounters-plan.md) | [紙芝居](https://nihon-quest-story-guide.imamurakouma623.chatgpt.site/#opening-latest)・[公開版40の本文・台詞・場所の控え](story/PAPER_THEATER_V40.json) |
| 動画・設定画・画像生成の記録 | [映像マスター](cinematics/VIDEO_MASTER_34.md)・[V00の画像参照](cinematics/V00_REFERENCE_PACK.md) | [旧原本台帳](../imports/cinematic-assets-manifest.json)と下記の制作原本 |
| 教材・ゲームデータ | [コンテンツ規格](04_CONTENT_TEMPLATES.md)・[学習エンジン](10_LEARNING_ENGINE.md) | [問題](../content/questions/)・[県データ](../content/prefectures/)・[モンスター](../content/monsters/)・[教育理念](intent/NIHON_QUEST_INTENT.md) |
| 旧ブランチ・未統合資料 | [回収資料の入口](recovered/README.md)・[前回の全体目録](recovered/inventory-20261126/README.md) | 下記の確認結果 |

## Git と制作原本の所在

- 共通作業の基準はローカルの **codex/publish-problem-review-20261116**。作業チャットは専用の worktree へ取り込む。origin（tktm-1018/nihonquest）と imakouma（imakouma/nippon-quest）にはそれぞれ別系統の main がある。共有統合版との関係は git rev-list --left-right --count で確認する。
- docs/cinematics/ には台本・プロンプト・出典・レビューが入る。assets/cinematics/ はGit管理外の制作原本。V00絵コンテの現物は **~/Documents/ChatGPT/education-2d-RPG/assets/cinematics/storyboards/v00-v1/** にあった。専用 worktree で物理ファイルへのリンクが開けない場合は、この元の作業場所と台帳を照合する。
- recovered/ は回収時点の記録。類似名の現行資料と同じ扱いにする前に採用履歴を調べる。/private/tmp の作業コピーやアーカイブは一時保存。

## 資料室のソース

各資料室はゲーム本体とは別の Sites プロジェクト。最新のソースと公開状態は Sites のプロジェクトIDで取得する。

| 資料室 | プロジェクトID | 2026-11-27に確認した最新保存版 |
| --- | --- | --- |
| [ストーリー](https://nihon-quest-story-guide.imamurakouma623.chatgpt.site/) | appgprj_6b07dfabbc3881919dae0ed6ea538619 | 40 / efae757d |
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
