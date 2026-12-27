# フィールド名所アトラスの出典と利用条件

確認日：2026-12-08

## 元画像との照合

47枚のPNGは、NIHON QUEST アート資料室の `field-objects/sprites/` にあるドット絵をゲーム向けにまとめたもの。各アトラスの `landmarks.json` に記載されたフレーム名と座標をもとに、資料室ソースの掲載画像と2,988点すべてを照合した。寸法が違う場合は、配置時の最近傍縮小を適用した。完全に透明な画素のRGBを除き、2,988点すべてで画像が一致した。

ゲームへの取り込み履歴は青森 `766a280d`、岩手 `6438a80d`、宮城 `aa5bcc04`、秋田 `dd344482`、山形・福島 `54d33a02`、全国展開 `73063b29`、佐渡・隠岐の調整 `16f15d07`。現行PNGのSHA-256は[機械台帳](../../assets/rights/tohoku-release-ledger.json)の `field-landmark-atlases` に記録した。

## ゲームへの配信制御（2026-12-27）

47枚のPNGは照合用に保管し、許諾の確認が済むまで公開しない。台帳の `hold` を維持する。ゲームには配置と寸法のJSONだけを渡す。2Dでは名所名・種類・寸法から独自のドット絵を描き、3Dでは既存の模型を使う。名所の座標、当たり判定と説明は共通のまま扱う。

ゲームの素材一覧、静的ファイルのコピー、開発時の配信、ビルド時の画像取り込みから保留PNGを除外する。出力先のPNGは台帳のハッシュと照合し、別名のコピーも検出時にビルドを止める。公開前の確認では、名所の画像だけでなく、場面の移動と「調べる」も確認する。旧版や外部のキャッシュへの対応は、現在の配布物の検査と分けて扱う。

## 利用条件と公開判定

- **アトラスは公開保留**。資料室での掲載、元ドット絵、ゲーム用の加工は確認できた。個々の制作・権利帰属や、ゲーム同梱時の改変、再配布、クレジットの条件をまとめて裏づける許諾記録は確認できなかった。
- **観光サイトのリンクは題材の参照先**。資料室の掲載ページには各素材の参照リンクがある。一部は地域共通のリンクで、個別素材の許諾を示す記録は見当たらなかった。例としてアスパム公式サイトでは、掲載画像などの無断転載・複製を原則制限している。観光写真を別途転用する場合は、対象写真に適用される条件を個別に確認する。[アスパム公式サイトの利用条件](https://www.aomori-kanko.or.jp/aspam/privacy.html)、[Amazing AOMORI サイトポリシー](https://aomori-tourism.com/terms/index.html)
- **現地の建物・像・標章などは題材ごとに確認する**。建築物や屋外美術の利用には日本の著作権法第46条が関係し、例外もある。参照写真やロゴなどの利用条件は個別に確認する。[e-Gov 著作権法](https://laws.e-gov.go.jp/law/345AC0000000048)
- **位置データ**。全国配置では一部の緯度・経度をOpenStreetMapで照合した。そのデータにはODbLと出典表示の条件がある。ここで照合したPNGの出典は資料室のドット絵。[OpenStreetMap 著作権とライセンス](https://www.openstreetmap.org/copyright)

## 県別の照合結果

資料室のローカル制作ソースで掲載画像とリンクを確認した。表の参照リンク数はフレームに対応する掲載カードのリンクを県内で重複除去した数。

| PNG（`assets/field-objects/` 配下） | 一致したフレーム | 掲載ページ | 題材の参照リンク数 |
| --- | ---: | --- | ---: |
| `aichi/landmarks.png` | 70 | [資料室の aichi.html](https://nihon-quest-art-library.imamurakouma623.chatgpt.site/field-objects/aichi.html) | 1 |
| `akita/landmarks.png` | 80 | [資料室の akita.html](https://nihon-quest-art-library.imamurakouma623.chatgpt.site/field-objects/akita.html) | 35 |
| `aomori/landmarks.png` | 60 | [資料室の aomori.html](https://nihon-quest-art-library.imamurakouma623.chatgpt.site/field-objects/aomori.html) | 27 |
| `chiba/landmarks.png` | 60 | [資料室の chiba.html](https://nihon-quest-art-library.imamurakouma623.chatgpt.site/field-objects/chiba.html) | 1 |
| `ehime/landmarks.png` | 60 | [資料室の ehime.html](https://nihon-quest-art-library.imamurakouma623.chatgpt.site/field-objects/ehime.html) | 1 |
| `fukui/landmarks.png` | 60 | [資料室の fukui.html](https://nihon-quest-art-library.imamurakouma623.chatgpt.site/field-objects/fukui.html) | 1 |
| `fukuoka/landmarks.png` | 60 | [資料室の fukuoka.html](https://nihon-quest-art-library.imamurakouma623.chatgpt.site/field-objects/fukuoka.html) | 1 |
| `fukushima/landmarks.png` | 70 | [資料室の fukushima.html](https://nihon-quest-art-library.imamurakouma623.chatgpt.site/field-objects/fukushima.html) | 8 |
| `gifu/landmarks.png` | 60 | [資料室の gifu.html](https://nihon-quest-art-library.imamurakouma623.chatgpt.site/field-objects/gifu.html) | 1 |
| `gunma/landmarks.png` | 60 | [資料室の gunma.html](https://nihon-quest-art-library.imamurakouma623.chatgpt.site/field-objects/gunma.html) | 1 |
| `hiroshima/landmarks.png` | 60 | [資料室の hiroshima.html](https://nihon-quest-art-library.imamurakouma623.chatgpt.site/field-objects/hiroshima.html) | 1 |
| `hokkaido/landmarks.png` | 60 | [資料室の hokkaido.html](https://nihon-quest-art-library.imamurakouma623.chatgpt.site/field-objects/hokkaido.html) | 9 |
| `hyogo/landmarks.png` | 60 | [資料室の hyogo.html](https://nihon-quest-art-library.imamurakouma623.chatgpt.site/field-objects/hyogo.html) | 1 |
| `ibaraki/landmarks.png` | 60 | [資料室の ibaraki.html](https://nihon-quest-art-library.imamurakouma623.chatgpt.site/field-objects/ibaraki.html) | 1 |
| `ishikawa/landmarks.png` | 60 | [資料室の ishikawa.html](https://nihon-quest-art-library.imamurakouma623.chatgpt.site/field-objects/ishikawa.html) | 1 |
| `iwate/landmarks.png` | 60 | [資料室の index.html](https://nihon-quest-art-library.imamurakouma623.chatgpt.site/field-objects/index.html) | 34 |
| `kagawa/landmarks.png` | 60 | [資料室の kagawa.html](https://nihon-quest-art-library.imamurakouma623.chatgpt.site/field-objects/kagawa.html) | 1 |
| `kagoshima/landmarks.png` | 70 | [資料室の kagoshima.html](https://nihon-quest-art-library.imamurakouma623.chatgpt.site/field-objects/kagoshima.html) | 1 |
| `kanagawa/landmarks.png` | 70 | [資料室の kanagawa.html](https://nihon-quest-art-library.imamurakouma623.chatgpt.site/field-objects/kanagawa.html) | 1 |
| `kochi/landmarks.png` | 70 | [資料室の kochi.html](https://nihon-quest-art-library.imamurakouma623.chatgpt.site/field-objects/kochi.html) | 1 |
| `kumamoto/landmarks.png` | 60 | [資料室の kumamoto.html](https://nihon-quest-art-library.imamurakouma623.chatgpt.site/field-objects/kumamoto.html) | 1 |
| `kyoto/landmarks.png` | 60 | [資料室の kyoto.html](https://nihon-quest-art-library.imamurakouma623.chatgpt.site/field-objects/kyoto.html) | 1 |
| `mie/landmarks.png` | 60 | [資料室の mie.html](https://nihon-quest-art-library.imamurakouma623.chatgpt.site/field-objects/mie.html) | 1 |
| `miyagi/landmarks.png` | 60 | [資料室の miyagi.html](https://nihon-quest-art-library.imamurakouma623.chatgpt.site/field-objects/miyagi.html) | 1 |
| `miyazaki/landmarks.png` | 60 | [資料室の miyazaki.html](https://nihon-quest-art-library.imamurakouma623.chatgpt.site/field-objects/miyazaki.html) | 1 |
| `nagano/landmarks.png` | 60 | [資料室の nagano.html](https://nihon-quest-art-library.imamurakouma623.chatgpt.site/field-objects/nagano.html) | 1 |
| `nagasaki/landmarks.png` | 90 | [資料室の nagasaki.html](https://nihon-quest-art-library.imamurakouma623.chatgpt.site/field-objects/nagasaki.html) | 1 |
| `nara/landmarks.png` | 60 | [資料室の nara.html](https://nihon-quest-art-library.imamurakouma623.chatgpt.site/field-objects/nara.html) | 1 |
| `niigata/landmarks.png` | 70 | [資料室の niigata.html](https://nihon-quest-art-library.imamurakouma623.chatgpt.site/field-objects/niigata.html) | 4 |
| `oita/landmarks.png` | 60 | [資料室の oita.html](https://nihon-quest-art-library.imamurakouma623.chatgpt.site/field-objects/oita.html) | 1 |
| `okayama/landmarks.png` | 60 | [資料室の okayama.html](https://nihon-quest-art-library.imamurakouma623.chatgpt.site/field-objects/okayama.html) | 2 |
| `okinawa/landmarks.png` | 102 | [資料室の okinawa.html](https://nihon-quest-art-library.imamurakouma623.chatgpt.site/field-objects/okinawa.html) | 1 |
| `osaka/landmarks.png` | 64 | [資料室の osaka.html](https://nihon-quest-art-library.imamurakouma623.chatgpt.site/field-objects/osaka.html) | 1 |
| `saga/landmarks.png` | 60 | [資料室の saga.html](https://nihon-quest-art-library.imamurakouma623.chatgpt.site/field-objects/saga.html) | 1 |
| `saitama/landmarks.png` | 62 | [資料室の saitama.html](https://nihon-quest-art-library.imamurakouma623.chatgpt.site/field-objects/saitama.html) | 1 |
| `shiga/landmarks.png` | 70 | [資料室の shiga.html](https://nihon-quest-art-library.imamurakouma623.chatgpt.site/field-objects/shiga.html) | 1 |
| `shimane/landmarks.png` | 60 | [資料室の shimane.html](https://nihon-quest-art-library.imamurakouma623.chatgpt.site/field-objects/shimane.html) | 1 |
| `shizuoka/landmarks.png` | 60 | [資料室の shizuoka.html](https://nihon-quest-art-library.imamurakouma623.chatgpt.site/field-objects/shizuoka.html) | 1 |
| `tochigi/landmarks.png` | 60 | [資料室の tochigi.html](https://nihon-quest-art-library.imamurakouma623.chatgpt.site/field-objects/tochigi.html) | 1 |
| `tokushima/landmarks.png` | 60 | [資料室の tokushima.html](https://nihon-quest-art-library.imamurakouma623.chatgpt.site/field-objects/tokushima.html) | 1 |
| `tokyo/landmarks.png` | 60 | [資料室の tokyo.html](https://nihon-quest-art-library.imamurakouma623.chatgpt.site/field-objects/tokyo.html) | 1 |
| `tottori/landmarks.png` | 60 | [資料室の tottori.html](https://nihon-quest-art-library.imamurakouma623.chatgpt.site/field-objects/tottori.html) | 1 |
| `toyama/landmarks.png` | 60 | [資料室の toyama.html](https://nihon-quest-art-library.imamurakouma623.chatgpt.site/field-objects/toyama.html) | 1 |
| `wakayama/landmarks.png` | 60 | [資料室の wakayama.html](https://nihon-quest-art-library.imamurakouma623.chatgpt.site/field-objects/wakayama.html) | 1 |
| `yamagata/landmarks.png` | 60 | [資料室の yamagata.html](https://nihon-quest-art-library.imamurakouma623.chatgpt.site/field-objects/yamagata.html) | 15 |
| `yamaguchi/landmarks.png` | 60 | [資料室の yamaguchi.html](https://nihon-quest-art-library.imamurakouma623.chatgpt.site/field-objects/yamaguchi.html) | 1 |
| `yamanashi/landmarks.png` | 60 | [資料室の yamanashi.html](https://nihon-quest-art-library.imamurakouma623.chatgpt.site/field-objects/yamanashi.html) | 1 |
