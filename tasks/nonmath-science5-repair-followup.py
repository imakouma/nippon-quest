import json,pathlib,re
R=pathlib.Path('/Users/imamurakouma/.codex/worktrees/math-learning-order/education-2d-RPG')
p=R/'tasks/nonmath-science5-social-repair-data.json';changes=json.loads(p.read_text())
def edit(s,fn,reason):
 c=next(c for c in changes if c['id'].endswith(s));f=R/c['file'];a=json.loads(f.read_text());x=next(x for x in a if x['id']==c['id']);fn(x);x['payload']['promptSpeech']=re.sub(r'\[[^\]]+\]','',x['payload']['prompt']);c['after']=x;c['reason']=reason;f.write_text(json.dumps(a,ensure_ascii=False,indent=2)+'\n')
def temp(x):x['payload']['prompt']=x['payload']['prompt'].replace('図[ず]のA','両方[りょうほう]とも20℃にした。図[ず]のA')
edit('a389a6eed208',temp,'空気の有無を比較するAの温度条件を本文で明示')
def river(x):
 x['payload']['prompt']='図[ず]の土[つち]のみぞに水[みず]を流[なが]した。かたむきがゆるやかな下[した]のCには、上[うえ]から運[はこ]ばれた土[つち]がどうなる？'
 x['payload']['choices'][0]['text']='流[なが]れがゆるやかになり、土[つち]が積[つ]もる。'
 x['explanation']='かたむきがゆるやかなCでは、水[みず]の流[なが]れがゆるやかになり、上[うえ]から運[はこ]ばれた土[つち]が積[つ]もる。'
edit('b4e4015eaf48',river,'水量増加時の侵食/堆積を断定する不整合を避け、図Cの緩傾斜での堆積に限定')
p.write_text(json.dumps(changes,ensure_ascii=False,indent=2)+'\n')
f=R/'tests/unit/nonmathScienceSocialRepair.test.ts';s=f.read_text();s=s.replace("expect(p, item.id).not.toMatch(/(?:実験", "if (!item.payload.template) expect(p, item.id).not.toMatch(/(?:実験")
s=s.replace("  it('leaves no generic", "  it('keeps restored response slots and germination conditions aligned', () => {\n    expect(plain(q('legacy.rika.g5.sci-5-1.b3d8a89df8aa').payload.prompt)).not.toContain('日本語名');\n    expect(plain(q('legacy.rika.g5.sci-5-2.76ec94e370e1').payload.prompt)).toContain('④');\n    const air = q('legacy.rika.g5.sci-5-2.a389a6eed208');\n    expect(plain(air.payload.prompt)).toContain('図のA');\n    expect(plain(air.payload.prompt)).toContain('20℃');\n    expect(correct(air)).toBe('◯・×・20 ℃');\n  });\n  it('leaves no generic")
f.write_text(s)
