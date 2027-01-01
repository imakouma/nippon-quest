interface CityResident {
  name: string;
  role: 'board' | 'talk';
  at: [number, number];
}

/** 掲示板係と散歩する住人。店員は建物の玄関を生成するときに配置する。 */
export function cityResidents(
  npcs: readonly { id: string; role: string }[],
  prefId: string,
  boardY: number,
): CityResident[] {
  const residents: CityResident[] = [
    { name: npcs.find((npc) => npc.role === 'board')?.id ?? 'npc_board', role: 'board', at: [31, boardY] },
  ];
  const talk = npcs.filter((npc) => npc.role === 'talk');
  // 既存の保存キーを保つ。案内役は仙台では南東、他の都市では広場の西側にいる。
  const names = [talk[0]?.id ?? `npc-${prefId}-haru`, 'npc_talk_2', 'npc_talk_3', talk[1]?.id ?? 'npc_talk_4'];
  const positions: [number, number][] = [
    [23, 16],
    [29, 16],
    [14, 29],
    [42, 35],
  ];
  for (const [i, at] of positions.entries()) residents.push({ name: names[i]!, role: 'talk', at });
  return residents;
}
