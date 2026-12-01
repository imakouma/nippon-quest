# 理科6年 条件欠落修正（2026-11-24）

全10単元190問のpayload・選択肢・解説を確認。参照PNG90種を白背景の実画像で確認し、共通SVGは図形・ラベルのソースを照合。ID/単元/出題タイプ/配列順と画像参照を保持。単元3（16問）と10（12問）は条件欠落なし。変更71問。

## 復旧原稿

- `nonmath-science-g6-repair-20261124-draft.json`: 変更IDごとのファイルパス、理由、変更前後の完全な問題JSON。before/afterから復旧可能。
- `nonmath-science-g6-repair-20261124-ids.json`: 変更ID一覧。
- 単元ごとの変更数: {"rika.g6.legacy-sci-6-1": 4, "rika.g6.legacy-sci-6-2": 14, "rika.g6.legacy-sci-6-4": 9, "rika.g6.legacy-sci-6-5": 13, "rika.g6.legacy-sci-6-6": 3, "rika.g6.legacy-sci-6-7": 8, "rika.g6.legacy-sci-6-8": 15, "rika.g6.legacy-sci-6-9": 5}

## 内容判断

欠落空欄は解説に残る対応文と図の記号を照合して本文へ復元。燃焼後の新しいろうそく、唾液の比較条件、葉の有無と蒸散、日光有無の気体変化、食物連鎖の矢印の主語、地層の連続性、てこの力点/作用点の固定条件を明記。てこ2問は10gのおもりだけ使用する条件を追加し、入力欄に位置とgを表示。15g/12g/24gの解があるのに×とされていた矛盾を解消。石灰水の単一観察からCO2増加を断定する説明を修正。動物の呼気にも酸素が残ることと酸素を作ることを区別。火山灰の土の排水性を一律断定しない文に変更。月相は太陽への距離でなく地球からの方向で説明。水溶液の蒸発は気体を固体として回収できないことを誤答選択肢に明示。

## 一次資料

- 国立天文台 https://www.nao.ac.jp/faq/a0201.html （月と太陽の位置関係、新月）
- 気象庁 https://www.jma.go.jp/jma/kishou/know/kazan/kazanyougo/chikei.html （火山活動によるくぼみ/陥没）
- お茶の水女子大学教材DB https://ise-rika.cf.ocha.ac.jp/2320 （唾液でんぷん変化、体温程度で作用）
- 国立環境研究所 https://tenbou.nies.go.jp/science/description/detail.php?id=4 （燃料電池の発電と水素製造を区別）

## 検証

回帰36件を先に追加し、修正前36件すべてREDを確認。修正後に `pnpm exec vitest run tests/unit/nonmathScienceGrade6Repair.test.ts tests/unit/nonmathScienceSocialRepair.test.ts` で45件GREEN（初回）。仕上げ変更後も同コマンドで45件GREEN（15:36）。全体build/git/学習順ファイルの変更なし。実画面4サイズ監査は親担当。問題数190とID/単元/タイプ/順序保持をPython assertで確認。学習順変更提案なし（既存課題の条件復元が主）。

## 修正IDと理由

- `legacy.rika.g6.sci-6-1.c8dd7328abb6`: 欠落していた問い・条件を図と解説に合わせて補完
- `legacy.rika.g6.sci-6-1.e17bbc6674a9`: 欠落していた問い・条件を図と解説に合わせて補完
- `legacy.rika.g6.sci-6-1.e11aec13cb01`: 欠落していた問い・条件を図と解説に合わせて補完
- `legacy.rika.g6.sci-6-1.ff109f778631`: 正答の一意性を確保
- `legacy.rika.g6.sci-6-2.2173698a98f1`: 欠落していた問い・条件を図と解説に合わせて補完
- `legacy.rika.g6.sci-6-2.2876b85e3359`: 解説に残っていた空欄本文を復元（実図と照合）
- `legacy.rika.g6.sci-6-2.5c58c7cd2e5e`: 解説に残っていた空欄本文を復元（実図と照合）
- `legacy.rika.g6.sci-6-2.a44466a59382`: 解説に残っていた空欄本文を復元（実図と照合）
- `legacy.rika.g6.sci-6-2.aa7f3ee64d92`: 欠落していた問い・条件を図と解説に合わせて補完
- `legacy.rika.g6.sci-6-2.b4ec91450cd3`: 欠落していた問い・条件を図と解説に合わせて補完
- `legacy.rika.g6.sci-6-2.b8281e87c6a4`: 解説に残っていた空欄本文を復元（実図と照合）
- `legacy.rika.g6.sci-6-2.d0e4e8377692`: 欠落していた問い・条件を図と解説に合わせて補完
- `legacy.rika.g6.sci-6-2.df1353230088`: 解説に残っていた空欄本文を復元（実図と照合）
- `legacy.rika.g6.sci-6-2.e9aed81fb70c`: 解説に残っていた空欄本文を復元（実図と照合）
- `legacy.rika.g6.sci-6-2.fbdfdcfeb228`: 欠落していた問い・条件を図と解説に合わせて補完
- `legacy.rika.g6.sci-6-2.ffda55796436`: 欠落していた問い・条件を図と解説に合わせて補完
- `legacy.rika.g6.sci-6-4.086af74e9588`: 解説に残っていた空欄本文を復元（実図と照合）
- `legacy.rika.g6.sci-6-4.14d11bba72f4`: 欠落していた問い・条件を図と解説に合わせて補完
- `legacy.rika.g6.sci-6-4.31409ffaea03`: 欠落していた問い・条件を図と解説に合わせて補完
- `legacy.rika.g6.sci-6-4.35b9b82c5e34`: 欠落していた問い・条件を図と解説に合わせて補完
- `legacy.rika.g6.sci-6-4.5354ddf190dc`: 欠落していた問い・条件を図と解説に合わせて補完
- `legacy.rika.g6.sci-6-4.9da3b60d3416`: 欠落していた問い・条件を図と解説に合わせて補完
- `legacy.rika.g6.sci-6-4.bce0a4e99162`: 欠落していた問い・条件を図と解説に合わせて補完
- `legacy.rika.g6.sci-6-4.e377db731da2`: 欠落していた問い・条件を図と解説に合わせて補完
- `legacy.rika.g6.sci-6-4.fbc703b6b9d0`: 欠落していた問い・条件を図と解説に合わせて補完
- `legacy.rika.g6.sci-6-5.05331a4cc637`: 科学的説明・条件の整合を修正
- `legacy.rika.g6.sci-6-5.35761fe4fd2f`: 欠落していた問い・条件を図と解説に合わせて補完
- `legacy.rika.g6.sci-6-5.36715b75511a`: 欠落していた問い・条件を図と解説に合わせて補完
- `legacy.rika.g6.sci-6-5.5194d5099a51`: 欠落していた問い・条件を図と解説に合わせて補完
- `legacy.rika.g6.sci-6-5.7497123839a5`: 解説に残っていた空欄本文を復元（実図と照合）
- `legacy.rika.g6.sci-6-5.a7a375415803`: 欠落していた問い・条件を図と解説に合わせて補完
- `legacy.rika.g6.sci-6-5.a9657386e70c`: 欠落していた問い・条件を図と解説に合わせて補完
- `legacy.rika.g6.sci-6-5.b4b5e6710b3a`: 欠落していた問い・条件を図と解説に合わせて補完
- `legacy.rika.g6.sci-6-5.c85c10364f5a`: 欠落していた問い・条件を図と解説に合わせて補完
- `legacy.rika.g6.sci-6-5.cb597db6c31f`: 解説に残っていた空欄本文を復元（実図と照合）
- `legacy.rika.g6.sci-6-5.cd7415be64e8`: 欠落していた問い・条件を図と解説に合わせて補完
- `legacy.rika.g6.sci-6-5.efb8a53ef841`: 欠落していた問い・条件を図と解説に合わせて補完
- `legacy.rika.g6.sci-6-6.18be942bf0fb`: 解説に残っていた空欄本文を復元（実図と照合）
- `legacy.rika.g6.sci-6-6.96947509b9a3`: 解説に残っていた空欄本文を復元（実図と照合）
- `legacy.rika.g6.sci-6-6.d0359358354a`: 欠落していた問い・条件を図と解説に合わせて補完
- `legacy.rika.g6.sci-6-7.088976700f94`: 科学的説明・条件の整合を修正
- `legacy.rika.g6.sci-6-7.227b01b05bed`: 欠落していた問い・条件を図と解説に合わせて補完
- `legacy.rika.g6.sci-6-7.2b4f695cd2f9`: 欠落していた問い・条件を図と解説に合わせて補完
- `legacy.rika.g6.sci-6-7.5f84e1b5ebb3`: 解説に残っていた空欄本文を復元（実図と照合）
- `legacy.rika.g6.sci-6-7.68877e7d8924`: 解説に残っていた空欄本文を復元（実図と照合）
- `legacy.rika.g6.sci-6-7.a725e31255bb`: 欠落していた問い・条件を図と解説に合わせて補完
- `legacy.rika.g6.sci-6-7.b678ad92b78a`: 欠落していた問い・条件を図と解説に合わせて補完
- `legacy.rika.g6.sci-6-7.c3fe96e4f9c1`: 欠落していた問い・条件を図と解説に合わせて補完
- `legacy.rika.g6.sci-6-8.0500b0b40a90`: 欠落していた問い・条件を図と解説に合わせて補完
- `legacy.rika.g6.sci-6-8.0968c54dbf18`: 欠落していた問い・条件を図と解説に合わせて補完
- `legacy.rika.g6.sci-6-8.17c8f1887fa9`: 解説に残っていた空欄本文を復元（実図と照合）
- `legacy.rika.g6.sci-6-8.1e13766f103a`: 解説に残っていた空欄本文を復元（実図と照合）
- `legacy.rika.g6.sci-6-8.2030558536f0`: 解説に残っていた空欄本文を復元（実図と照合）
- `legacy.rika.g6.sci-6-8.2f6dce5374ea`: 欠落していた問い・条件を図と解説に合わせて補完
- `legacy.rika.g6.sci-6-8.45157ae4cc2a`: 解説に残っていた空欄本文を復元（実図と照合）
- `legacy.rika.g6.sci-6-8.6014e38abc77`: 欠落していた問い・条件を図と解説に合わせて補完
- `legacy.rika.g6.sci-6-8.608f54b9ce06`: 解説に残っていた空欄本文を復元（実図と照合）
- `legacy.rika.g6.sci-6-8.760df5015e63`: 解説に残っていた空欄本文を復元（実図と照合）
- `legacy.rika.g6.sci-6-8.978e2e27fb66`: 欠落していた問い・条件を図と解説に合わせて補完
- `legacy.rika.g6.sci-6-8.cf16345b7238`: 解説に残っていた空欄本文を復元（実図と照合）
- `legacy.rika.g6.sci-6-8.d3947df3e5e0`: 欠落していた問い・条件を図と解説に合わせて補完
- `legacy.rika.g6.sci-6-8.fae23d61eeab`: 解説に残っていた空欄本文を復元（実図と照合）
- `legacy.rika.g6.sci-6-8.ff8e66205d03`: 解説に残っていた空欄本文を復元（実図と照合）
- `legacy.rika.g6.sci-6-9.06c8ba200cc6`: 欠落していた問い・条件を図と解説に合わせて補完
- `legacy.rika.g6.sci-6-9.13344ee34aaa`: 欠落していた問い・条件を図と解説に合わせて補完
- `legacy.rika.g6.sci-6-9.180e0fa0d772`: 欠落していた問い・条件を図と解説に合わせて補完
- `legacy.rika.g6.sci-6-9.aae4275b5ce0`: 解説に残っていた空欄本文を復元（実図と照合）
- `legacy.rika.g6.sci-6-9.bea683dc6143`: 選択肢の一意性・科学的条件/説明を補正
- `legacy.rika.g6.sci-6-5.51eef29164bc`: 選択肢の一意性・科学的条件/説明を補正
- `legacy.rika.g6.sci-6-2.c1817c2353a6`: 選択肢の一意性・科学的条件/説明を補正
- `legacy.rika.g6.sci-6-2.d6842b16bbc9`: 選択肢の一意性・科学的条件/説明を補正
