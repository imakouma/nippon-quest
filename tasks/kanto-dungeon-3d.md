# 関東の通常ダンジョン3D（ローカル）

[北海道・東北の散策](northern-dungeon-3d.md)と同じ見下ろし視点で、四方向に1マスずつ歩く。裏ステージは対象外。地形・通路・調べる場所は各県の `maps/*-dungeon.json` を共用し、美術の種類は `scripts/scaffold-maps.ts` の指定に従う。フィールドの通行条件、報酬、戦闘とセーブは本編の仕組みを使う。

## 入口と宝箱

地名のリンクは散策版の入口、どうのけんの座標は宝箱の隣に移動する。原図左上が (0, 0)。各地にどうのけん1本と、ご当地の品2個入りの宝箱が2つある。

| 場所                                                                                                   | 地形と目印         | どうのけん                                                                                       | ご当地の品                       | 主       |
| ------------------------------------------------------------------------------------------------------ | ------------------ | ------------------------------------------------------------------------------------------------ | -------------------------------- | -------- |
| 茨城・[竜神峡](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=ibaraki)                 | 苔むした岩壁と浅瀬 | [(7, 11)](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=ibaraki&spot=treasure)  | 水戸の納豆 (34, 8)・(18, 15)     | (4, 8)   |
| 栃木・[大谷石の地下採掘場あと](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=tochigi) | 大谷石の壁と坑木   | [(7, 7)](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=tochigi&spot=treasure)   | いちご (31, 23)・(13, 16)        | (6, 7)   |
| 群馬・[不二洞](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=gunma)                   | 琥珀色の石灰棚     | [(7, 23)](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=gunma&spot=treasure)    | こんにゃく (7, 5)・(39, 9)       | (9, 22)  |
| 埼玉・[橋立鍾乳洞](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=saitama)             | 翡翠色の石灰華     | [(39, 20)](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=saitama&spot=treasure) | 草加せんべい (18, 7)・(33, 7)    | (39, 21) |
| 千葉・[鋸山の石切場あと](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=chiba)         | 段切りの砂岩と軌道 | [(15, 6)](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=chiba&spot=treasure)    | 野田のしょうゆ (32, 15)・(4, 21) | (48, 2)  |
| 東京・[日原鍾乳洞](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=tokyo)               | 青紫の光と結晶     | [(9, 6)](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=tokyo&spot=treasure)     | 練馬だいこん (27, 17)・(14, 18)  | (9, 7)   |
| 神奈川・[大涌谷](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=kanagawa)              | 硫黄の縁と白い噴気 | [(13, 7)](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=kanagawa&spot=treasure) | 三崎のまぐろ (43, 16)・(9, 14)   | (13, 8)  |

栃木は宝箱の左隣が県主のマスなので、確認用リンクでは右隣に立つ。千葉は県主と宝箱が離れた原図を維持。神奈川の帰還先は入口の斜め前で、そこから再入場できる。地図からも滞在中の都県のダンジョンへ入れる。

散策版では主の位置を「？」で表示し、開封状態はその訪問中だけ保持する。本編では県主の立体モデルと既存の開封記録を使う。

## 確認手順

1. `pnpm --dir experiments/aomori-3d test` で全マスの地形・通行・障害物・出入口と全宝箱の位置、内容、到達経路を原図と照合する。
2. `node experiments/aomori-3d/check-northern-dungeons.mjs http://127.0.0.1:4174/experiments/aomori-3d/index.html .cache/kanto-check all ibaraki,tochigi,gunma,saitama,chiba,tokyo,kanagawa` でPC、iPhone 13相当、Pixel 5相当を操作する。スマホでは縦画面の宝箱、横画面の報酬と空箱、視点回転、スティック移動、フィールド往復、地図からの再訪を確認する。
3. `pnpm test:e2e:mobile aomori-dungeon-3d.spec.ts` で本編の横画面を確認する。進行条件を満たした検証用セーブで開封し、所持数と開封済みの記録を調べる。実機は別途確認が必要。
