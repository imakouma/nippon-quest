# 全国の通常ダンジョンの3D表示

本編と散策版は各地の `maps/*-dungeon.json` を共用する。対象は北海道から沖縄までの通常ダンジョン47か所。裏ステージ・離島の追加マップ、戦闘条件、セーブ形式、報酬データは変更しない。

## 地形と遊び方

[原図の地形指定](../scripts/scaffold-maps.ts)に合わせて、火口、寺院、城、海食洞、地底湖、氷穴、渓谷、鉱山、鍾乳洞、森を描き分ける。恐山の火口、竜神峡、日原鍾乳洞の見下ろし視点とマス移動を引き継ぎ、宝箱の周りは遮るものを低くする。嵯峨野は節のある竹、屋島は枝の広がる松を目印にした。

本編では従来の進行条件で入場し、宝箱の状態と県主をゲームの進行に合わせて表示する。散策版は地図または入口から入り、スティックで四方向に進める。散策版の「？」は県主の位置の目印で、開封状態はその訪問中だけ保持する。

## 原図との照合

原図の左上は (0, 0)。地名のリンクはローカル散策版の入口、最初の宝箱のリンクはその隣から始まる。ご当地の品は各宝箱に表記の個数が入っている。

| 都道府県 | 入口                                                                                              | 宝箱の前                                                                                                        | ご当地の品と2つの宝箱                    | 県主     |
| -------- | ------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- | ---------------------------------------- | -------- |
| 北海道   | [有珠山の 火口](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=hokkaido)          | [どうのけん×1 (26, 9)](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=hokkaido&spot=treasure)   | 夕張メロン×2 (11, 16)・(41, 7)           | (26, 10) |
| 青森県   | [恐山の 火口](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=aomori)              | [どうのけん×1 (34, 20)](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=aomori&spot=treasure)    | りんご×2 (41, 5)・(12, 19)               | (34, 21) |
| 岩手県   | [中尊寺 金色堂](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=iwate)             | [どうのけん×1 (11, 19)](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=iwate&spot=treasure)     | わんこそば×2 (30, 5)・(30, 21)           | (11, 20) |
| 宮城県   | [松島の 海の 洞窟](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=miyagi)         | [どうのけん×1 (17, 5)](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=miyagi&spot=treasure)     | 牛タン×2 (33, 8)・(24, 14)               | (17, 6)  |
| 秋田県   | [田沢湖の 地底湖](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=akita)           | [どうのけん×1 (9, 21)](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=akita&spot=treasure)      | きりたんぽ×2 (30, 19)・(25, 12)          | (8, 21)  |
| 山形県   | [蔵王の 氷の 洞窟](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=yamagata)       | [どうのけん×1 (45, 15)](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=yamagata&spot=treasure)  | さくらんぼ×2 (17, 6)・(17, 17)           | (43, 13) |
| 福島県   | [鶴ヶ城](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=fukushima)                | [どうのけん×1 (8, 24)](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=fukushima&spot=treasure)  | もも×2 (8, 6)・(19, 6)                   | (8, 25)  |
| 茨城県   | [竜神峡](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=ibaraki)                  | [どうのけん×1 (7, 11)](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=ibaraki&spot=treasure)    | 水戸の 納豆×2 (34, 8)・(18, 15)          | (4, 8)   |
| 栃木県   | [大谷石の 地下採掘場あと](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=tochigi) | [どうのけん×1 (7, 7)](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=tochigi&spot=treasure)     | いちご×2 (31, 23)・(13, 16)              | (6, 7)   |
| 群馬県   | [不二洞](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=gunma)                    | [どうのけん×1 (7, 23)](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=gunma&spot=treasure)      | こんにゃく×2 (7, 5)・(39, 9)             | (9, 22)  |
| 埼玉県   | [橋立鍾乳洞](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=saitama)              | [どうのけん×1 (39, 20)](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=saitama&spot=treasure)   | 草加せんべい×2 (18, 7)・(33, 7)          | (39, 21) |
| 千葉県   | [鋸山の 石切場あと](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=chiba)         | [どうのけん×1 (15, 6)](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=chiba&spot=treasure)      | 野田の しょうゆ×2 (32, 15)・(4, 21)      | (48, 2)  |
| 東京都   | [日原鍾乳洞](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=tokyo)                | [どうのけん×1 (9, 6)](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=tokyo&spot=treasure)       | 練馬だいこん×2 (27, 17)・(14, 18)        | (9, 7)   |
| 神奈川県 | [箱根の 大涌谷](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=kanagawa)          | [どうのけん×1 (13, 7)](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=kanagawa&spot=treasure)   | 三崎の まぐろ×2 (43, 16)・(9, 14)        | (13, 8)  |
| 新潟県   | [清津峡](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=niigata)                  | [どうのけん×1 (43, 7)](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=niigata&spot=treasure)    | 魚沼の お米×2 (11, 4)・(31, 14)          | (43, 8)  |
| 富山県   | [黒部峡谷](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=toyama)                 | [どうのけん×1 (10, 5)](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=toyama&spot=treasure)     | ホタルイカ×2 (27, 8)・(33, 16)           | (10, 6)  |
| 石川県   | [尾小屋鉱山](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=ishikawa)             | [どうのけん×1 (14, 20)](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=ishikawa&spot=treasure)  | 珠洲の 塩×2 (36, 6)・(17, 10)            | (14, 21) |
| 福井県   | [東尋坊](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=fukui)                    | [どうのけん×1 (7, 6)](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=fukui&spot=treasure)       | 越前がに×2 (34, 16)・(19, 16)            | (7, 7)   |
| 山梨県   | [鳴沢氷穴](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=yamanashi)              | [どうのけん×1 (32, 5)](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=yamanashi&spot=treasure)  | ぶどう×2 (41, 21)・(23, 19)              | (30, 3)  |
| 長野県   | [上高地](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=nagano)                   | [どうのけん×1 (44, 19)](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=nagano&spot=treasure)    | 戸隠そば×2 (24, 21)・(37, 7)             | (44, 20) |
| 岐阜県   | [大滝鍾乳洞](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=gifu)                 | [どうのけん×1 (12, 6)](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=gifu&spot=treasure)       | 飛騨牛×2 (11, 22)・(35, 13)              | (12, 7)  |
| 静岡県   | [龍宮窟](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=shizuoka)                 | [どうのけん×1 (5, 10)](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=shizuoka&spot=treasure)   | 静岡の お茶×2 (16, 10)・(37, 21)         | (5, 11)  |
| 愛知県   | [犬山城](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=aichi)                    | [どうのけん×1 (44, 6)](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=aichi&spot=treasure)      | 八丁味噌×2 (9, 7)・(16, 4)               | (44, 7)  |
| 三重県   | [赤目四十八滝](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=mie)                | [どうのけん×1 (37, 14)](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=mie&spot=treasure)       | 伊勢えび×2 (46, 22)・(11, 7)             | (35, 12) |
| 滋賀県   | [河内風穴](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=shiga)                  | [どうのけん×1 (4, 13)](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=shiga&spot=treasure)      | 近江牛×2 (38, 12)・(18, 18)              | (6, 11)  |
| 京都府   | [嵯峨野の 竹林](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=kyoto)             | [どうのけん×1 (44, 8)](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=kyoto&spot=treasure)      | 宇治茶×2 (35, 14)・(12, 6)               | (45, 8)  |
| 大阪府   | [箕面の 滝](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=osaka)                 | [どうのけん×1 (46, 8)](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=osaka&spot=treasure)      | たこ焼き×2 (10, 10)・(20, 11)            | (46, 9)  |
| 兵庫県   | [生野銀山](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=hyogo)                  | [どうのけん×1 (38, 10)](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=hyogo&spot=treasure)     | 明石の たこ×2 (21, 9)・(29, 19)          | (36, 8)  |
| 奈良県   | [面不動鍾乳洞](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=nara)               | [どうのけん×1 (7, 7)](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=nara&spot=treasure)        | 柿の 葉ずし×2 (21, 8)・(37, 22)          | (7, 8)   |
| 和歌山県 | [那智の 滝](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=wakayama)              | [どうのけん×1 (46, 11)](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=wakayama&spot=treasure)  | 有田みかん×2 (18, 18)・(16, 8)           | (46, 7)  |
| 鳥取県   | [浦富海岸の 海食洞](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=tottori)       | [どうのけん×1 (17, 7)](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=tottori&spot=treasure)    | 境港の ベニズワイガニ×2 (26, 19)・(8, 6) | (2, 5)   |
| 島根県   | [石見銀山](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=shimane)                | [どうのけん×1 (43, 8)](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=shimane&spot=treasure)    | 宍道湖の しじみ×2 (39, 21)・(16, 23)     | (43, 9)  |
| 岡山県   | [満奇洞](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=okayama)                  | [どうのけん×1 (44, 9)](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=okayama&spot=treasure)    | 岡山の 白桃×2 (38, 21)・(20, 18)         | (42, 6)  |
| 広島県   | [三段峡](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=hiroshima)                | [どうのけん×1 (8, 6)](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=hiroshima&spot=treasure)   | 広島の かき×2 (32, 23)・(32, 6)          | (6, 5)   |
| 山口県   | [秋芳洞](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=yamaguchi)                | [どうのけん×1 (44, 8)](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=yamaguchi&spot=treasure)  | 下関の ふぐ×2 (19, 24)・(12, 14)         | (44, 9)  |
| 徳島県   | [大歩危峡](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=tokushima)              | [どうのけん×1 (46, 22)](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=tokushima&spot=treasure) | すだち×2 (44, 11)・(21, 11)              | (4, 4)   |
| 香川県   | [屋島](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=kagawa)                     | [どうのけん×1 (20, 7)](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=kagawa&spot=treasure)     | 讃岐うどん×2 (22, 17)・(38, 10)          | (48, 9)  |
| 愛媛県   | [別子銅山](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=ehime)                  | [どうのけん×1 (46, 6)](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=ehime&spot=treasure)      | 愛媛の みかん×2 (21, 14)・(35, 18)       | (44, 4)  |
| 高知県   | [龍河洞](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=kochi)                    | [どうのけん×1 (11, 7)](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=kochi&spot=treasure)      | かつおの たたき×2 (35, 7)・(23, 8)       | (9, 5)   |
| 福岡県   | [千仏鍾乳洞](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=fukuoka)              | [どうのけん×1 (11, 6)](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=fukuoka&spot=treasure)    | 博多ラーメン×2 (27, 23)・(10, 21)        | (13, 4)  |
| 佐賀県   | [七ツ釜](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=saga)                     | [どうのけん×1 (43, 5)](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=saga&spot=treasure)       | 呼子の いか×2 (25, 23)・(19, 6)          | (43, 6)  |
| 長崎県   | [雲仙地獄](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=nagasaki)               | [どうのけん×1 (45, 8)](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=nagasaki&spot=treasure)   | カステラ×2 (34, 15)・(27, 7)             | (43, 6)  |
| 熊本県   | [阿蘇・中岳の 火口](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=kumamoto)      | [どうのけん×1 (7, 19)](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=kumamoto&spot=treasure)   | 熊本の スイカ×2 (9, 9)・(35, 16)         | (7, 20)  |
| 大分県   | [青の 洞門](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=oita)                  | [どうのけん×1 (9, 11)](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=oita&spot=treasure)       | 関あじ・関さば×2 (28, 22)・(5, 20)       | (9, 12)  |
| 宮崎県   | [高千穂峡](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=miyazaki)               | [どうのけん×1 (7, 20)](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=miyazaki&spot=treasure)   | 宮崎の マンゴー×2 (15, 7)・(25, 13)      | (5, 19)  |
| 鹿児島県 | [開聞岳](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=kagoshima)                | [どうのけん×1 (7, 5)](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=kagoshima&spot=treasure)   | かるかん×2 (38, 19)・(20, 24)            | (7, 6)   |
| 沖縄県   | [玉泉洞](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=okinawa)                  | [どうのけん×1 (41, 8)](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=okinawa&spot=treasure)    | ゴーヤー×2 (8, 19)・(26, 5)              | (41, 9)  |

## 再確認

1. `pnpm --dir experiments/aomori-3d test` で、原図47枚と表示対象、壁・通行、出入口、県主、宝箱141個の座標と中身、四方向の到達経路を照合する。
2. `node experiments/aomori-3d/check-northern-dungeons.mjs` で散策版の開封、空箱、視点変更、スティック移動、フィールド往復、地図からの再入場を試す。対象を絞る場合は、散策版URL、保存先、端末（pc・iphone・android・all）、都道府県IDのカンマ区切りを順に指定する。
3. `pnpm test:e2e:mobile aomori-dungeon-3d.spec.ts` で、本編の検証用セーブからご当地の品の数と開封記録を確認する。
