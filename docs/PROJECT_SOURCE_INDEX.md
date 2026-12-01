# NIHON QUEST の資料・データの入口

| 探す内容 | 資料 | 実装と検証 |
| --- | --- | --- |
| 6教科233技の習得・成長とロードマップ | ゲーム内「がくしゅう」の本棚で教科を選ぶ（技・単元の全体図を切り替え、単元から練習へ進める）・[全教科の確認用マップ](../public/learning-atlas/math-atlas.html)・[たしざんぎり体験](../addition-trial.html)・[そろばんはじきの技詳細](../public/learning-atlas/math-atlas.html?subject=sansu&map=skills&skill=sk-math-3-04)から「そろばんはじきをためす」。問題中・戦闘中も元の技詳細に戻れる。 | [国・理・社・生・英の条件](../content/subject-skill-unit-rules.json)・[算数の習得](../content/math-skill-prerequisites.json)・[算数の成長](../content/math-skill-level-units.json)・[全教科の問題照合](../tests/unit/mathRoadmap.test.ts)・[成長の検証](../tests/unit/subjectRoadmap.test.ts)・[技のつながりを決める処理](../scripts/roadmap-atlas-links.ts)。技別MPは [上限データ](../content/skill-mp-limits.json) を参照。教材変更時は `pnpm gen:manifest`、`pnpm gen:roadmap` で両方の地図を再生成する。 |
| 次の目的と方角の案内 | [目的地案内の仕様](specs/quest-direction-guidance.md) | `src/scenes/overworld/questGuidance.ts`、`src/scenes/overworld/questDirection.ts`、`tests/unit/questGuidance.test.ts`、`tests/unit/questDirection.test.ts` |
| 技ごとのMP | [仕様](specs/skill-mp.md) | `content/skill-mp-limits.json`、`src/core/battle/skillMp.ts` |
