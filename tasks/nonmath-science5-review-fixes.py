import json,pathlib,re
R=pathlib.Path('/Users/imamurakouma/.codex/worktrees/math-learning-order/education-2d-RPG');f=R/'tasks/nonmath-science5-social-repair-data.json';cs=json.loads(f.read_text())
for suffix in ['89f1d97da5d9','0344a263169b','1fe55c0e8999']:
 c=next(c for c in cs if c['id'].endswith(suffix));p=R/c['file'];a=json.loads(p.read_text());q=next(q for q in a if q['id']==c['id']);d=q['payload']
 if suffix=='89f1d97da5d9':
  d['prompt']='鉄[てつ]を引[ひ]きつけて持[も]ち上[あ]げるクレーンには①がある。②して鉄[てつ]をつけたりはなしたりする。また、③すると、磁石[じしゃく]の力[ちから]が強[つよ]くなる。①から順[じゅん]にえらぼう。'
  for k in ['promptImage','imageAlt']:d.pop(k,None)
  q['explanation']=q['explanation'].replace('このクレーン','鉄を磁力で持ち上げるクレーン')
  c['reason']='電磁石を示さない機械式つかみ爪写真を外し本文で対象クレーンを定義'
 elif suffix=='0344a263169b':
  next(x for x in d['choices'] if x['id']=='c2')['text']='ふりこの長[なが]さ・変[か]わらない・ふりこの長[なが]さ';c['reason']='空欄復元に加え、重さの重複でも真になる誤選択肢を修正'
 else:
  next(x for x in d['choices'] if x['id']=='c2')['text']='速[はや]く・たい積[せき]・ゆるやかで・たい積[せき]';c['reason']='空欄復元に加え、運ぱんの重複でも真になる誤選択肢を修正'
 d['promptSpeech']=re.sub(r'\[[^\]]+\]','',d['prompt']);c['after']=q;p.write_text(json.dumps(a,ensure_ascii=False,indent=2)+'\n')
f.write_text(json.dumps(cs,ensure_ascii=False,indent=2)+'\n')
md=R/'tasks/nonmath-science-social-repair-20261117.md'
s=md.read_text();s+='\n## 独立レビュー追補\n\n- 電磁石クレーン89f1d97da5d9: 機械式つかみ爪写真との不整合を解消。写真を外し、磁力で鉄を持ち上げるクレーンという条件を本文に明示。\n- ふりこ0344a263169b: c2の重さの重複が真になるため、長さに訂正。\n- 川1fe55c0e8999: c2の運ぱんの重複が真になるため、たい積に訂正。\n'
md.write_text(s)
