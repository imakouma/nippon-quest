# 北海道・東北の通常ダンジョン（ローカル）

対象は先行する青森・恐山と、北海道、岩手、秋田、宮城、山形、福島の通常ダンジョン。既存の見下ろし視点と四方向のスティック移動、宝箱の開封、視点回転を継承する。セーブと戦闘は本編の処理を維持。裏ステージや他地方、配信環境は変更しない。

1. 各県の `maps/*-dungeon.json` から全マス、障害物、宝箱と報酬、主、出入口を取得。各フィールドに元の帰還位置から再入場できることを検査する。
2. 恐山の立体感と本編のタイル原画を基準に、`scripts/scaffold-maps.ts` の指定どおり有珠山は火口、中尊寺金色堂は金と木、松島は海の洞窟、田沢湖は地底湖、蔵王は氷、鶴ヶ城は城内に描き分ける。歩行可能な床と壁の境界、主と宝箱の視認性を優先する。
3. 散策の地図・屋外の入口・本編に接続する。散策は訪問ごとに初期化。本編の進入条件、開封記録、所持数は元のままとする。
4. 全マスの対照と経路検査、本編の報酬確認、PC・iPhone 13・Pixel 5相当でタップと往復を検証し、ローカル統合後に4174番で確認する。

## 散策版と原図の対応

原図の左上を (0, 0) とし、右へ x、下へ y を数える。地名のリンクは入口、どうのけんの座標は宝箱の隣へ移動する。各ダンジョンでどうのけんは1本、ご当地の品は各箱に2個。秋田の宝箱の左は主がいるため、確認用リンクで主人公を右側に置く。

| 入口                                                                                      | どうのけん                                                                                        | ご当地の品                    | 主       |
| ----------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- | ----------------------------- | -------- |
| [有珠山の火口](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=hokkaido)   | [(26, 9)](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=hokkaido&spot=treasure)  | 夕張メロン (11, 16)・(41, 7)  | (26, 10) |
| [恐山の火口](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=aomori)       | [(34, 20)](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=aomori&spot=treasure)   | りんご (41, 5)・(12, 19)      | (34, 21) |
| [中尊寺金色堂](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=iwate)      | [(11, 19)](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=iwate&spot=treasure)    | わんこそば (30, 5)・(30, 21)  | (11, 20) |
| [松島の海の洞窟](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=miyagi)   | [(17, 5)](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=miyagi&spot=treasure)    | 牛タン (33, 8)・(24, 14)      | (17, 6)  |
| [田沢湖の地底湖](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=akita)    | [(9, 21)](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=akita&spot=treasure)     | きりたんぽ (30, 19)・(25, 12) | (8, 21)  |
| [蔵王の氷の洞窟](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=yamagata) | [(45, 15)](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=yamagata&spot=treasure) | さくらんぼ (17, 6)・(17, 17)  | (43, 13) |
| [鶴ヶ城](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=fukushima)        | [(8, 24)](http://127.0.0.1:4174/experiments/aomori-3d/index.html?dungeon=fukushima&spot=treasure) | もも (8, 6)・(19, 6)          | (8, 25)  |

秋田と山形は、フィールドに戻った位置が入口の斜め前。本編の「フィールドへ戻る」座標を変えず、そのマスから調べて入り直せる。散策版での開封は本編のセーブに書き込まない。

## 再確認

- `pnpm --dir experiments/aomori-3d test` で7道県の全マス・配置・通行を原図に照合。
- `node experiments/aomori-3d/check-northern-dungeons.mjs` で追加6道県をPC、iPhone 13相当のWebKit、Pixel 5相当のChromiumで操作。スマホは縦で開封し、横に回して内容・空箱・視点変更・入退場を確認する。画像は `.cache/northern-dungeons/` に保存する。
- `pnpm test:e2e:mobile aomori-dungeon-3d.spec.ts` で本編の横画面を操作。既存の進行条件を満たしたテスト用セーブで宝箱を開け、手持ちと取得済みの識別子を調べる。実機での検証は別途必要。
