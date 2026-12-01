# 通常国語の内容修復（2026-11-17）

前回監査の6件の内容不整合、香りの修飾先1件、本文が不足する21件、合計28問を修正。担当13ファイルのみで問題ID・単元・学年・回答IDを保持。問題追加削除なし。kokugo-order.jsonは変更不要（問う読解操作の段階を保持）。

本文不足の8単元は全payload・選択肢・解説を再確認した。すでに本文のある補充問題・一般知識問題は維持し、単独で解けない21問に自作文を用意した。「練習用の短文」と表示し、原作品の題名や原文引用を装わず、物語の人名も変更。温暖化→虫増加の未検証の一般化は架空の観察記録に限定した。漢字のふりがなを全修正文字列に付けた。修正28問に既存promptSpeechはなく、表示promptによる読み上げと食い違う別原稿はない。

## 検証

- 先に回帰テストを追加し、修正前26/26件失敗を確認（/private/tmp/nonmath-kokugo-red.log）。
- 修正後26/26件成功（/private/tmp/nonmath-kokugo-green.log）。その後全28問のchoice schema・選択肢重複・Ruby検査を追加し27件を最終実行。
- 俳句の正答と音数、意味条件、敬語と三字熟語の一意性、修飾先の明確化、全補完本文の所在、指示・理由・因果の根拠を検査。
- フル検査・build・git操作・プレビュー起動は担当外として未実施。親が統合描画監査を担当。
- 全変更ID一覧: /private/tmp/nq-repair-kokugo-ids.json。

## 確認した資料

- [文化庁「敬語の指針」](https://www.bunka.go.jp/seisaku/bunkashingikai/kokugo/hokoku/pdf/keigo_tosin.pdf) 第2章第2（尊敬語の形、本文24–25頁）。尊敬の「れる・られる」も認められるため誤答には使わず、「見ます」に替えた。「御覧になる」は「見る」の尊敬語として明記。
- [愛媛県視聴覚福祉センターの点訳資料](https://sityoukaku.pref.ehime.jp/news/wp-content/uploads/2012/12/tenyaku-kakikatakeisiki120701.pdf)に対象句の表記を確認。五七五は「あかとんぼ」5、「つくばにくもも」7、「なかりけり」5を直接数えて検証。
- [さいたま市・りすの家](https://www.city.saitama.lg.jp/004/001/003/001/p000088_d/fil/risunoie.pdf)：冬眠中のシマリスが目覚めて食べることを確認。
- [やまね・いきもの研究所](https://www.yamane-ikimono.org/wp-content/uploads/2023/12/%E3%80%8C%E7%A7%81%E3%81%9F%E3%81%A1%E3%81%AE%E8%87%AA%E7%84%B6%E3%80%8D2023.11.12%E5%8F%B7s%E3%83%BCDWI%E8%A8%98%E4%BA%8B.pdf)：冬眠時の体温・心拍数と絶食を確認。
- [気象庁・はれるんランド](https://www.jma.go.jp/jma/kids/kids/faq/d1_01.html)：都市の地面の被覆と人工排熱によるヒートアイランドの説明を確認。地球温暖化との同一視を除去。
- [奈良県・奈良公園の鹿](https://www.pref.nara.jp/site/park/1003.html)：シカ・ふん虫・土・草の循環を確認。

## 単元名に関する親担当への提案

内容を自作短文へ替えたので、units.jsonの kokugo.g4.legacy-jpn-4-31「物語『りんごどろぼう』」は「物語の場面と気持ち」、kokugo.g4.legacy-jpn-4-32「説明文『アブラコウモリ』」は「説明文の原因と結果」等の一般名にする。その他の対象単元名は一般名。units.jsonは当担当では編集していない。

## 全修正IDと理由

- `legacy.kokugo.g3.jpn-3-11.5b85d888629e` — 誤った五七五の区切りと重複選択肢を修正。 (`content/questions/kokugo/g3/legacy-jpn-3-11/set-001.json`)
- `legacy.kokugo.g3.jpn-3-16.0cc07d0d5f15` — 修飾句の選択条件を作者に限定し一意化。 (`content/questions/kokugo/g3/legacy-jpn-3-16/set-001.json`)
- `legacy.kokugo.g3.jpn-3-21.1f16714e5787` — 慣用句の意味条件を追加。 (`content/questions/kokugo/g3/legacy-jpn-3-21/set-001.json`)
- `legacy.kokugo.g3.jpn-3-21.6fadfdbd1ab8` — 慣用句の意味条件を追加。 (`content/questions/kokugo/g3/legacy-jpn-3-21/set-001.json`)
- `source.kokugo.g6.jpn-6-2.c4d48e6fc1be` — 別の正しい尊敬表現「見られる」を丁寧語に替えて一意化。 (`content/questions/kokugo/g6/legacy-jpn-6-2/set-001.json`)
- `source.kokugo.g6.jpn-6-2.6739f15cc737` — 二つあった三字熟語を一つに。 (`content/questions/kokugo/g6/legacy-jpn-6-2/set-001.json`)
- `legacy.kokugo.g4.jpn-4-25.7b996e125db0` — 読点だけで修飾先が確定するという誤説明を避け、明確な書換えを問う。 (`content/questions/kokugo/g4/legacy-jpn-4-25/set-001.json`)
- `legacy.kokugo.g3.jpn-3-19.2f10f53b2af5` — 欠けていた読解根拠を自作の短文として明示し、問題内で完結。 (`content/questions/kokugo/g3/legacy-jpn-3-19/set-001.json`)
- `legacy.kokugo.g3.jpn-3-19.79f54db33e7d` — 欠けていた読解根拠を自作の短文として明示し、問題内で完結。 (`content/questions/kokugo/g3/legacy-jpn-3-19/set-001.json`)
- `legacy.kokugo.g3.jpn-3-19.848362467da6` — 欠けていた読解根拠を自作の短文として明示し、問題内で完結。 (`content/questions/kokugo/g3/legacy-jpn-3-19/set-001.json`)
- `legacy.kokugo.g3.jpn-3-20.4088987de6cc` — 欠けていた読解根拠を自作の短文として明示し、問題内で完結。 (`content/questions/kokugo/g3/legacy-jpn-3-20/set-001.json`)
- `legacy.kokugo.g3.jpn-3-20.4d362455242a` — 欠けていた読解根拠を自作の短文として明示し、問題内で完結。 (`content/questions/kokugo/g3/legacy-jpn-3-20/set-001.json`)
- `legacy.kokugo.g3.jpn-3-20.b4394c8a3140` — 欠けていた読解根拠を自作の短文として明示し、問題内で完結。 (`content/questions/kokugo/g3/legacy-jpn-3-20/set-001.json`)
- `legacy.kokugo.g3.jpn-3-20.b7adfb821ddb` — 欠けていた読解根拠を自作の短文として明示し、問題内で完結。 (`content/questions/kokugo/g3/legacy-jpn-3-20/set-001.json`)
- `legacy.kokugo.g3.jpn-3-20.c7c16f373027` — 欠けていた読解根拠を自作の短文として明示し、問題内で完結。 (`content/questions/kokugo/g3/legacy-jpn-3-20/set-001.json`)
- `legacy.kokugo.g3.jpn-3-4.1bc2578e027c` — 欠けていた読解根拠を自作の短文として明示し、問題内で完結。 (`content/questions/kokugo/g3/legacy-jpn-3-4/set-001.json`)
- `legacy.kokugo.g3.jpn-3-4.6c6faa38d290` — 欠けていた読解根拠を自作の短文として明示し、問題内で完結。 (`content/questions/kokugo/g3/legacy-jpn-3-4/set-001.json`)
- `legacy.kokugo.g3.jpn-3-4.72fbcbc2c72f` — 欠けていた読解根拠を自作の短文として明示し、問題内で完結。 (`content/questions/kokugo/g3/legacy-jpn-3-4/set-001.json`)
- `legacy.kokugo.g3.jpn-3-4.d2c8f30eef1d` — 欠けていた読解根拠を自作の短文として明示し、問題内で完結。 (`content/questions/kokugo/g3/legacy-jpn-3-4/set-001.json`)
- `legacy.kokugo.g3.jpn-3-7.51a081fff200` — 欠けていた読解根拠を自作の短文として明示し、問題内で完結。 (`content/questions/kokugo/g3/legacy-jpn-3-7/set-001.json`)
- `legacy.kokugo.g3.jpn-3-7.530cc8361ed8` — 欠けていた読解根拠を自作の短文として明示し、問題内で完結。 (`content/questions/kokugo/g3/legacy-jpn-3-7/set-001.json`)
- `legacy.kokugo.g3.jpn-3-7.98feb53edf80` — 欠けていた読解根拠を自作の短文として明示し、問題内で完結。 (`content/questions/kokugo/g3/legacy-jpn-3-7/set-001.json`)
- `legacy.kokugo.g4.jpn-4-31.c4499447c517` — 欠けていた読解根拠を自作の短文として明示し、問題内で完結。 (`content/questions/kokugo/g4/legacy-jpn-4-31/set-001.json`)
- `legacy.kokugo.g4.jpn-4-31.e392172ca672` — 欠けていた読解根拠を自作の短文として明示し、問題内で完結。 (`content/questions/kokugo/g4/legacy-jpn-4-31/set-001.json`)
- `legacy.kokugo.g4.jpn-4-32.6b30823de3da` — 本文補完に加えヒートアイランド＝温暖化の混同を除去。 (`content/questions/kokugo/g4/legacy-jpn-4-32/set-001.json`)
- `legacy.kokugo.g4.jpn-4-32.70d7c5b1832e` — 未検証の一般的な温暖化因果の断定を避け、架空観察記録内の関係読解へ。 (`content/questions/kokugo/g4/legacy-jpn-4-32/set-001.json`)
- `legacy.kokugo.g4.jpn-4-39.6d99d371877a` — 欠けていた読解根拠を自作の短文として明示し、問題内で完結。 (`content/questions/kokugo/g4/legacy-jpn-4-39/set-001.json`)
- `legacy.kokugo.g4.jpn-4-40.8a4784d5eb93` — 欠けていた読解根拠を自作の短文として明示し、問題内で完結。 (`content/questions/kokugo/g4/legacy-jpn-4-40/set-001.json`)

## 独立レビュー後の追加修正

- 香りの修飾問題の説明にあった「一つ目・二つ目」を削除し、選択肢の文そのものを引用。shuffle:trueでも説明が逆転しない。先に回帰を追加して1件失敗・27件成功を確認し、修正後28/28件成功（/private/tmp/nonmath-kokugo-final.log）。
- 単元ラベル2件は親担当がunits.jsonとcurriculum/kokugo-g4-term2.jsonで一般名へ更新済みとの連絡を受けた。
