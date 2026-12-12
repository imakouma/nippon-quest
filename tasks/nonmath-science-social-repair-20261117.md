# 理科5年・社会 監査修正（2026-11-24復元）

## 範囲と復元

理科5年の旧10単元209問のpayload・選択肢・解説を再点検。99問を修正。別途、理科3年2問・社会4問の明示指摘を修正し、合計105問。理科6年は別担当が修正中。

ID、unit、grade、type、所属と問題数は維持。全変更前後は `nonmath-science5-social-repair-data.json` に保存。`nonmath-science5-repair-source.py` と `nonmath-science5-repair-followup.py` は作成時の原稿記録（現在の修正済みファイルに再実行しない）。復元の正はbefore/after JSON。

## 修正方針

欠落した問い、空欄文、実験条件、回答する記号と順番を補完。解説中の正答をそのまま問題文に提示しない。既存図と選択肢で決まらない条件は、完結した自作問題として明示。

- 食塩5873cbbd2dfc: 表の20℃17.9g・60℃18.5gに基づく冷却析出0.6gへ改題。ミョウバン7fbcce511f9f:60℃28.7g→20℃5.7g、析出23g。いずれも水50mL、蒸発なしを明記。
- 電流計3問:50mA、500mA、5Aの端子を明記。針と目盛を実画像で検算し20mA・360mA・1.2A。
- 発芽a389a6eed208: 水に沈めたAを問う。画像に温度がないため両方20℃を明記。前案のB誤指定は採用していない。
- アメダスb3d8a89df8aa:回答は略称/量の2項。前案にあった日本語名の要求を削除。
- 子葉76ec94e370e1: A名/Bがなる部分/Bの変化/Aの変化の4項へ整合。
- 河川b4e4015eaf48: 水量を増やした際の侵食/堆積を図だけで断定できず、既存説明も正答と矛盾。下の緩傾斜Cの堆積を問う自作問へ限定。
- 虫眼鏡45d11cceb0fa・生物83348d998a7c:解説と一致するc1/c2へ採点キー訂正。
- 社会94fc1dc9ee91/daceeb96d2df:一般的な知識を問う単一正答に再構成。特定の市の人口推移を推測しない。
- 英国旗04d970fa769f:3つの十字へ訂正。仏国旗の俗説も確実な青白赤の配列へ。
- 選挙17758e7d3e62:国会議員に限定し地方の解職請求と区別。
- 台風75f7c08460c0:10月の雨を過小評価する文を訂正。10月も大雨の可能性がある基本知識へ。

## 図と出典

前回の全画像レビューに加えて、再開後に発芽2図、河川C、溶解度表、電磁石2図、電流計3図を白背景で実画像再確認。元画像を編集せず観察用シートのみ使用。

- 気象庁: https://www.jma.go.jp/jma/kishou/know/typhoon/1-4.html （7〜10月の発生・接近・上陸）
- 英王室: https://www.royal.uk/union-jack?page=1 （3つの十字）
- 仏大統領府: https://www.elysee.fr/la-presidence/le-drapeau-francais （青白赤）
- 神奈川県: https://www.pref.kanagawa.jp/docs/em7/faq/p3401.html （地方の解職請求）
- 文科省観察実験手引き: https://www.mext.go.jp/component/a_menu/education/micro_detail/__icsFiles/afieldfile/2012/01/12/1304649_17_1.pdf （食塩の溶解量は温度でほとんど変化しない）

## 検証

`pnpm exec vitest run tests/unit/nonmathScienceSocialRepair.test.ts`: 8/9成功。残1は理科6年担当の未適用問c8dd7328abb6の欠落を検出しており、担当へ連絡済み。理科5年209問の欠落ガードは通過。105問すべてのanswerが現行choices内に存在し、ID/単元保持をassert。

全体check/build/gitは親担当。独立意味レビューは別担当に依頼済み。

## 段階再校正（親へ適用依頼）

- 社会94fc1dc9ee91・daceeb96d2df: standard→basic。
- 台風75f7c08460c0: applied→standard。
- 河川b4e4015eaf48: applied→standard。
- 食塩5873cbbd2dfc: 表の2数値の比較と差を求めるのでapplied維持。
- その他は復元により元の回答操作を維持し、段階変更なし。

## 全変更ID

- `legacy.rika.g5.sci-5-1.01912a22da6a` — 欠落した問い・条件・回答順を補完
- `legacy.rika.g5.sci-5-1.0813b779a6df` — 欠落した問い・条件・回答順を補完
- `legacy.rika.g5.sci-5-1.27b0e87f79ba` — 欠落した問い・条件・回答順を補完
- `legacy.rika.g5.sci-5-1.604cd3742a5f` — 欠落した問い・条件・回答順を補完
- `legacy.rika.g5.sci-5-1.aaf2066e055b` — 欠落した問い・条件・回答順を補完
- `legacy.rika.g5.sci-5-1.ab0c8b85ca1d` — 欠落した問い・条件・回答順を補完
- `legacy.rika.g5.sci-5-1.b3d8a89df8aa` — 欠落した問い・条件・回答順を補完
- `legacy.rika.g5.sci-5-1.c393bfd65a25` — 欠落した問い・条件・回答順を補完
- `legacy.rika.g5.sci-5-1.d938a737f163` — 欠落した問い・条件・回答順を補完
- `legacy.rika.g5.sci-5-1.e9d5bc436bf5` — 欠落した問い・条件・回答順を補完
- `legacy.rika.g5.sci-5-1.fac318519353` — 欠落した問い・条件・回答順を補完
- `legacy.rika.g5.sci-5-2.03637e42b7a2` — 欠落した問い・条件・回答順を補完
- `legacy.rika.g5.sci-5-2.4d5cd3946b14` — 欠落した問い・条件・回答順を補完
- `legacy.rika.g5.sci-5-2.50f33ad2edf1` — 欠落した問い・条件・回答順を補完
- `legacy.rika.g5.sci-5-2.5df22a155f5a` — 欠落した問い・条件・回答順を補完
- `legacy.rika.g5.sci-5-2.601799657f6f` — 欠落した問い・条件・回答順を補完
- `legacy.rika.g5.sci-5-2.62a0c5b77911` — 欠落した問い・条件・回答順を補完
- `legacy.rika.g5.sci-5-2.76ec94e370e1` — 欠落した問い・条件・回答順を補完
- `legacy.rika.g5.sci-5-2.7ea3ef436840` — 欠落した問い・条件・回答順を補完
- `legacy.rika.g5.sci-5-2.824115120864` — 欠落した問い・条件・回答順を補完
- `legacy.rika.g5.sci-5-2.9bd195644dfc` — 欠落した問い・条件・回答順を補完
- `legacy.rika.g5.sci-5-2.a389a6eed208` — 空気の有無を比較するAの温度条件を本文で明示
- `legacy.rika.g5.sci-5-2.ef307b43abfa` — 欠落した問い・条件・回答順を補完
- `legacy.rika.g5.sci-5-3.0a955695dfb4` — 欠落した問い・条件・回答順を補完
- `legacy.rika.g5.sci-5-3.15dcf6be976e` — 欠落した問い・条件・回答順を補完
- `legacy.rika.g5.sci-5-3.278cd9061163` — 欠落した問い・条件・回答順を補完
- `legacy.rika.g5.sci-5-3.3fffe073a7c5` — 欠落した問い・条件・回答順を補完
- `legacy.rika.g5.sci-5-3.638105087de1` — 欠落した問い・条件・回答順を補完
- `legacy.rika.g5.sci-5-3.84b4bda2632b` — 欠落した問い・条件・回答順を補完
- `legacy.rika.g5.sci-5-3.86d1e3ca4fbe` — 欠落した問い・条件・回答順を補完
- `legacy.rika.g5.sci-5-3.e329c7a35786` — 欠落した問い・条件・回答順を補完
- `legacy.rika.g5.sci-5-4.0d00bc85d843` — 欠落した問い・条件・回答順を補完
- `legacy.rika.g5.sci-5-4.1302d60536c3` — 欠落した問い・条件・回答順を補完
- `legacy.rika.g5.sci-5-4.1a331013566c` — 欠落した問い・条件・回答順を補完
- `legacy.rika.g5.sci-5-4.28ad5b93b243` — 欠落した問い・条件・回答順を補完
- `legacy.rika.g5.sci-5-4.4ac9fffc9271` — 欠落した問い・条件・回答順を補完
- `legacy.rika.g5.sci-5-4.85a602fb600f` — 欠落した問い・条件・回答順を補完
- `legacy.rika.g5.sci-5-4.93345bcb1c56` — 欠落した問い・条件・回答順を補完
- `legacy.rika.g5.sci-5-4.c3620a32debb` — 欠落した問い・条件・回答順を補完
- `legacy.rika.g5.sci-5-5.6a3acd719cff` — 欠落した問い・条件・回答順を補完
- `legacy.rika.g5.sci-5-5.75f7c08460c0` — 10月の台風被害を過小評価する一般化を訂正
- `legacy.rika.g5.sci-5-5.9c44bb5775ee` — 欠落した問い・条件・回答順を補完
- `legacy.rika.g5.sci-5-5.d0075ea7917d` — 欠落した問い・条件・回答順を補完
- `legacy.rika.g5.sci-5-5.f47a32b7fd69` — 欠落した問い・条件・回答順を補完
- `legacy.rika.g5.sci-5-5.f5860a942560` — 欠落した問い・条件・回答順を補完
- `legacy.rika.g5.sci-5-6.05cbe3cc1ec0` — 欠落した問い・条件・回答順を補完
- `legacy.rika.g5.sci-5-6.1fe55c0e8999` — 欠落した問い・条件・回答順を補完
- `legacy.rika.g5.sci-5-6.39ba4ad88b4c` — 欠落した問い・条件・回答順を補完
- `legacy.rika.g5.sci-5-6.45c7a42af58c` — 欠落した問い・条件・回答順を補完
- `legacy.rika.g5.sci-5-6.52d12c0fa1fa` — 欠落した問い・条件・回答順を補完
- `legacy.rika.g5.sci-5-6.5cace333aab5` — 欠落した問い・条件・回答順を補完
- `legacy.rika.g5.sci-5-6.5e28fdc46e15` — 欠落した問い・条件・回答順を補完
- `legacy.rika.g5.sci-5-6.9c69db6009c2` — 欠落した問い・条件・回答順を補完
- `legacy.rika.g5.sci-5-6.b460bf78c352` — 欠落した問い・条件・回答順を補完
- `legacy.rika.g5.sci-5-6.b4e4015eaf48` — 水量増加時の侵食/堆積を断定する不整合を避け、図Cの緩傾斜での堆積に限定
- `legacy.rika.g5.sci-5-6.ba63745c8eea` — 欠落した問い・条件・回答順を補完
- `legacy.rika.g5.sci-5-6.ca10a8a2a18e` — 欠落した問い・条件・回答順を補完
- `legacy.rika.g5.sci-5-6.d596541807fb` — 欠落した問い・条件・回答順を補完
- `legacy.rika.g5.sci-5-6.dbc63b4d19c7` — 欠落した問い・条件・回答順を補完
- `legacy.rika.g5.sci-5-6.dc2e2fe35245` — 欠落した問い・条件・回答順を補完
- `legacy.rika.g5.sci-5-6.ef14fbce6df8` — 欠落した問い・条件・回答順を補完
- `legacy.rika.g5.sci-5-7.82432288a4c7` — 欠落した問い・条件・回答順を補完
- `legacy.rika.g5.sci-5-8.0234406a0eed` — 欠落した問い・条件・回答順を補完
- `legacy.rika.g5.sci-5-8.02d5b4a6af7a` — 欠落した問い・条件・回答順を補完
- `legacy.rika.g5.sci-5-8.0317681a9dff` — 欠落した問い・条件・回答順を補完
- `legacy.rika.g5.sci-5-8.29d79bcf0381` — 欠落した問い・条件・回答順を補完
- `legacy.rika.g5.sci-5-8.3178ed7fced5` — 欠落した問い・条件・回答順を補完
- `legacy.rika.g5.sci-5-8.42e02ef9febf` — 欠落した問い・条件・回答順を補完
- `legacy.rika.g5.sci-5-8.5873cbbd2dfc` — 欠落した問い・条件・回答順を補完
- `legacy.rika.g5.sci-5-8.7fbcce511f9f` — 欠落した問い・条件・回答順を補完
- `legacy.rika.g5.sci-5-8.8e63e1e24190` — 欠落した問い・条件・回答順を補完
- `legacy.rika.g5.sci-5-8.93469736da52` — 欠落した問い・条件・回答順を補完
- `legacy.rika.g5.sci-5-8.95de5998a0e0` — 欠落した問い・条件・回答順を補完
- `legacy.rika.g5.sci-5-8.a8e7017222ae` — 欠落した問い・条件・回答順を補完
- `legacy.rika.g5.sci-5-8.ba5c1094cfcb` — 食塩の溶解度の小さな変化を否定する誤りを訂正
- `legacy.rika.g5.sci-5-8.fd3ed104b261` — 欠落した問い・条件・回答順を補完
- `legacy.rika.g5.sci-5-9.15888e856eff` — 欠落した問い・条件・回答順を補完
- `legacy.rika.g5.sci-5-9.18bffa2e2ccf` — 欠落した問い・条件・回答順を補完
- `legacy.rika.g5.sci-5-9.25b7ff8976c5` — 欠落した問い・条件・回答順を補完
- `legacy.rika.g5.sci-5-9.2fa9f234fb43` — 欠落した問い・条件・回答順を補完
- `legacy.rika.g5.sci-5-9.40a877f8ed70` — 欠落した問い・条件・回答順を補完
- `legacy.rika.g5.sci-5-9.534dd855967a` — 欠落した問い・条件・回答順を補完
- `legacy.rika.g5.sci-5-9.5f4bfd9ed4f5` — 欠落した問い・条件・回答順を補完
- `legacy.rika.g5.sci-5-9.61878f33a9e0` — 欠落した問い・条件・回答順を補完
- `legacy.rika.g5.sci-5-9.64e8a4dfc048` — 欠落した問い・条件・回答順を補完
- `legacy.rika.g5.sci-5-9.7aa8cfda1f63` — 欠落した問い・条件・回答順を補完
- `legacy.rika.g5.sci-5-9.89f1d97da5d9` — 欠落した問い・条件・回答順を補完
- `legacy.rika.g5.sci-5-9.e389972bb978` — 欠落した問い・条件・回答順を補完
- `legacy.rika.g5.sci-5-9.edf0f12cc9a5` — 欠落した問い・条件・回答順を補完
- `legacy.rika.g5.sci-5-10.0344a263169b` — 欠落した問い・条件・回答順を補完
- `legacy.rika.g5.sci-5-10.05e393cd043f` — 欠落した問い・条件・回答順を補完
- `legacy.rika.g5.sci-5-10.066cf2989695` — 欠落した問い・条件・回答順を補完
- `legacy.rika.g5.sci-5-10.0a139ce40959` — 欠落した問い・条件・回答順を補完
- `legacy.rika.g5.sci-5-10.14b2d34aa0f6` — 欠落した問い・条件・回答順を補完
- `legacy.rika.g5.sci-5-10.7f8e668422db` — 欠落した問い・条件・回答順を補完
- `legacy.rika.g5.sci-5-10.84f331c58c6a` — 欠落した問い・条件・回答順を補完
- `legacy.rika.g5.sci-5-10.d44c2a3cd8cc` — 欠落した問い・条件・回答順を補完
- `legacy.rika.g5.sci-5-10.d51c3bb2a5ac` — 欠落した問い・条件・回答順を補完
- `legacy.rika.g5.sci-5-10.d8b8c02a88a1` — 欠落した問い・条件・回答順を補完
- `legacy.rika.g3.cur-1503-01.45d11cceb0fa` — 既存監査の正答・一意性不整合を修正
- `legacy.rika.g3.cur-1503-01.83348d998a7c` — 既存監査の正答・一意性不整合を修正
- `legacy.shakai.g6.soc-6-1.17758e7d3e62` — 既存監査の正答・一意性不整合を修正
- `legacy.shakai.g5.soc-5-1.04d970fa769f` — 既存監査の正答・一意性不整合を修正
- `legacy.shakai.g3.cur-1403-04.daceeb96d2df` — 既存監査の正答・一意性不整合を修正
- `legacy.shakai.g3.cur-1403-01.94fc1dc9ee91` — 既存監査の正答・一意性不整合を修正

## 独立レビュー追補

- 電磁石クレーン89f1d97da5d9: 機械式つかみ爪写真との不整合を解消。写真を外し、磁力で鉄を持ち上げるクレーンという条件を本文に明示。
- ふりこ0344a263169b: c2の重さの重複が真になるため、長さに訂正。
- 川1fe55c0e8999: c2の運ぱんの重複が真になるため、たい積に訂正。

- クレーンc2/c4の「磁石」を「永久磁石」に限定。電磁石を含む上位概念による複数正答を回避。
- 雲c393bfd65a25/d938a737f163: 降雨する雲を2種類に限定する説明を「代表的な」に修正。気象庁は層雲の霧雨も示す: https://www.jma-net.go.jp/fukuoka/chosa/kaisetsu.html

- ふりこ066cf2989695: 元表30g行36.2秒/3回の平均12.0秒は12.1秒の誤り。画像を外し、元表の確定した1往復の測定値（各1.2秒）と長さ25cm・ふれはば30度を本文に示す。結論を問題文へ書かず比較させる。段階standard維持。
- 5年/社会の明示8ケースを絞って実行し8件成功（6年を含む全件ガードは別担当完了待ち）。
