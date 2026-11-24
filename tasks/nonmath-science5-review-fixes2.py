import json,pathlib
R=pathlib.Path('/Users/imamurakouma/.codex/worktrees/math-learning-order/education-2d-RPG');f=R/'tasks/nonmath-science5-social-repair-data.json';cs=json.loads(f.read_text())
for suffix in ['89f1d97da5d9','c393bfd65a25','d938a737f163']:
 c=next(c for c in cs if c['id'].endswith(suffix));p=R/c['file'];a=json.loads(p.read_text());q=next(q for q in a if q['id']==c['id'])
 if suffix=='89f1d97da5d9':
  for choice in q['payload']['choices']:
   if choice['id'] in ['c2','c4']:choice['text']=choice['text'].replace('磁石[じしゃく]','永久磁石[えいきゅうじしゃく]',1)
 else:q['explanation']=q['explanation'].replace('雨を降らせる雲は２つあり、どちらも「乱」の文字がつく。','雨[あめ]を降[ふ]らせる代表的[だいひょうてき]な雲[くも]に、積乱雲[せきらんうん]と乱層雲[らんそううん]がある。')
 c['after']=q;p.write_text(json.dumps(a,ensure_ascii=False,indent=2)+'\n')
f.write_text(json.dumps(cs,ensure_ascii=False,indent=2)+'\n')
md=R/'tasks/nonmath-science-social-repair-20261117.md';md.write_text(md.read_text()+'\n- クレーンc2/c4の「磁石」を「永久磁石」に限定。電磁石を含む上位概念による複数正答を回避。\n- 雲c393bfd65a25/d938a737f163: 降雨する雲を2種類に限定する説明を「代表的な」に修正。気象庁は層雲の霧雨も示す: https://www.jma-net.go.jp/fukuoka/chosa/kaisetsu.html\n')
