# ハルの3D装備（2026-12-30）

本編でバッグの装備を着脱すると、現在地を保ったままハルの見た目が変わる。次の戦闘にも同じ姿で登場する。既存の所持品、解放条件、装備の性能、保存形式は変更しない。

## 装備の範囲と造形

[アイテム定義](../content/items/)の部位を基準にする。47都道府県の名産品には[既存の着せ替え絵](../src/rendering/costumes.ts)の配色と模様を使い、専用の着せ替え絵がない青森の6種と共通武器2種にはアイコンと説明から立体の形を補った。

| 部位   | 名産品 | その他 | 表示                                                                                                                          |
| ------ | -----: | -----: | ----------------------------------------------------------------------------------------------------------------------------- |
| あたま |     18 |      2 | [かぶりものと首飾り](../src/rendering/aomoriAvatar/headgear.ts)。帽子の内側に髪を収める。じょうもんのくび飾りは胸元に下げる。 |
| むね   |     17 |      1 | [上着・鎧・着ぐるみ](../src/rendering/aomoriAvatar/chestgear.ts)。袖の色も合わせ、体型別に肩幅と裾を調整する。                |
| こし   |      5 |      1 | [すねあて・ズボン](../src/rendering/aomoriAvatar/limbgear.ts)。左右の脚の動きに合わせる。                                     |
| あし   |      7 |      1 | ブーツは筒と靴を分けて膝と足首に追従させる。                                                                                  |
| ぶき   |      0 |     12 | 従来の3種と[地方のお店の武器9種](../src/rendering/aomoriAvatar/extraWeapons.ts)を右手に持たせる。                             |

[バッグ](../src/core/progression/bag.ts)の `activeEquipment` を表示時に主人公の外見と組み合わせる。[フィールド](../experiments/aomori-3d/fieldHero.ts)と[戦闘](../src/rendering/orchardBattle/customHero.ts)が[同じ3Dモデル](../src/rendering/aomoriAvatar/haru.ts)を使う。通常の冒険では東北クリア前に着用できるのは、れんしゅうのぼうだけ。

## 地方のお店で買える武器

[町の品ぞろえ](../src/core/progression/town.ts)には従来の商品を残し、同じ地方の各県で同じ武器を扱う。価格は各アイテムの定義を参照する。

| 地方       | 武器                                                             | 属性     | 理系攻撃 | 文系攻撃 | 価格 |
| ---------- | ---------------------------------------------------------------- | -------- | -------: | -------: | ---: |
| 北海道     | [こおりのけん](../content/items/common-kori-no-ken.json)         | 水       |       +6 |       +3 |  550 |
| 関東       | [かみなりハンマー](../content/items/common-kaminari-hammer.json) | 電気     |       +7 |       +3 |  620 |
| 北陸       | [ほしのつえ](../content/items/common-hoshi-no-tsue.json)         | 光       |       +3 |       +7 |  620 |
| 甲信越     | [てつのおの](../content/items/common-tetsu-no-ono.json)          | 土       |       +8 |       +2 |  640 |
| 東海       | [かぜのおうぎ](../content/items/common-kaze-no-ogi.json)         | 風       |       +4 |       +6 |  620 |
| 近畿       | [たけやり](../content/items/common-take-yari.json)               | 森       |       +6 |       +5 |  680 |
| 中国       | [みかづきのゆみ](../content/items/common-mikazuki-no-yumi.json)  | 闇       |       +5 |       +6 |  680 |
| 四国       | [さくらのふで](../content/items/common-sakura-no-fude.json)      | エスパー |       +3 |       +8 |  700 |
| 九州・沖縄 | [ほのおのたち](../content/items/common-honoo-no-tachi.json)      | 火       |       +7 |       +4 |  700 |

## 確認方法

1. [ローカルの試着画面](http://127.0.0.1:4174/local-tools/haru/index.html?equipment=1)で5部位を選び、正面、横、後ろ、歩行を見比べる。「なし」で1部位、「もとの すがた」で全部を外す。
2. 「フィールド」「バトル」を開くと、その組み合わせで本編の各画面を確認できる。ローカルの確認用キャラクターに全装備を持たせており、既存スロットに保存しない。
3. フィールドで「メニュー」から「もちもの・へんせい」を開き、装備を取り外してから付け直す。マップや現在地は変わらない。

[単体テスト](../tests/unit/haruEquipment3d.test.ts)は全64種の形状・配色、装備の有効条件、5部位の戦闘モデル、試着URLの範囲を確認する。[画面テスト](../tests/e2e/haru-equipment.spec.ts)はぶどうのかぶりものを使い、フィールドでの着脱と戦闘での表示を画面の色で判定する。PCと、横向きのiPhone 13相当のWebKit・Pixel 5相当のChromiumで確認した。
