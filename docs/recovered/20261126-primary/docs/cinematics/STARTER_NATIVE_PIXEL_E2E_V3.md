# 御三家ドット v3 修正・公開E2E記録

2026-10-26 / 対象: カグラビ・イズミコ・コダマルの第1〜第3形態、計9枚。

## 原因と修正

大きな生成画像を32pxへ縮小し、その既存色ピクセルを輪郭色へ置き換えていたため、顔のドット配置が不安定で細い尻尾・ヒレが黒く潰れた。

`sites/nihon-quest-art-library/starter-pixel-designs.mjs` の実寸レイヤーへ移行。1文字=1ピクセルで9枚を描き直し、輪郭は透明な隣接マスへ追加。目・瞳・口・尾・葉を明示配置。カグラビの尾も胴から曲線でつながる形へ修正。32×32、NQ-48、12色以内、二値透過を保持。旧v2は保存、配信パスをv3へ更新。

## 自動検査

- `node --test`: 30件成功。
- `node build.mjs`: 成功（545体、ドット545体、設定画545体）。
- `git diff --check`: 成功。
- 1pxの色線が輪郭で消えない回帰検査、9枚それぞれの目・尻尾／葉の指定色の保持検査を追加。

## 実ブラウザE2E

ローカルと公開サイト双方で、PC幅1024px・スマホ幅320pxの全形態切り替えを確認。公開版での結果:

| キャラ | PC 第1/第2/第3 | スマホ 第1/第2/第3 |
| --- | --- | --- |
| イズミコ | PASS / PASS / PASS | PASS / PASS / PASS |
| カグラビ | PASS / PASS / PASS | PASS / PASS / PASS |
| コダマル | PASS / PASS / PASS | PASS / PASS / PASS |

各形態で選択状態、該当キャラのv3画像パス、画像読み込み完了、自然幅32px、表示幅160px、対応する設定画を確認。スマホは対象画像をスクロールで画面内へ出してから確認。画面外画像は遅延読み込みのため、未読込を画像不良と誤判定しないよう、対象画像の読込状態を有限回の画面観察で待って判定した。横はみ出し0、ボタン48px以上、コンソールエラー0。Enter選択も確認。

ローカル回帰: キャラ検索、空検索結果、御三家ナビで3体へ復帰、主要人物4体、県別比較画像の表示を確認。

## 公開情報・証跡

- URL: https://nihon-quest-art-library.imamurakouma623.chatgpt.site/?area=%E5%BE%A1%E4%B8%89%E5%AE%B6&page=1
- Sites source branch: `main`
- Source commit: `f51b9013529489f39affea478f77098610b17533`
- Deployment: `appgdep_6adf2804e20481919de97fcc1d361601` / succeeded
- 公開PC画面: `art-library-native-published-stage-{1,2,3}-v3.png`
- 公開スマホ画面: `art-library-native-published-mobile-v3.png`
- 第1形態の確認画面: `art-library-native-final-v3.png`
- 全9枚一覧: `starter-native-contact-v3.png`（行=火・水・木、列=第1〜第3）

変更範囲は資料室の静止ドット。ゲーム本体、立体設定画、進化条件、身長・体重、セーブ、待機・歩行アニメーションは変更していない。全体の大型ビジュアル更新の保留条件も解除していない。
