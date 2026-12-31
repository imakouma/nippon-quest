interface CityResident {
  name: string;
  role: 'board' | 'talk';
  at: [number, number];
  persistState?: boolean;
}

/** 掲示板係と散歩する住人。店員は建物の玄関を生成するときに配置する。 */
export function cityResidents(
  npcs: readonly { id: string; role: string }[],
  sendai: boolean,
  boardY: number,
): CityResident[] {
  const residents: CityResident[] = [
    { name: npcs.find((npc) => npc.role === 'board')?.id ?? 'npc_board', role: 'board', at: [31, boardY] },
  ];
  const talk = npcs.filter((npc) => npc.role === 'talk');
  // 仙台の見聞帳の案内役は南東。既存の会話・おみやげの保存キーを引き継ぐ。
  const names = sendai ? [talk[0]?.id, 'npc_talk_2', 'npc_talk_3', talk[1]?.id] : talk.map((npc) => npc.id);
  const positions: [number, number][] = [
    [23, 16], [29, 16], [14, sendai ? 29 : 31], sendai ? [42, 35] : [38, 37],
  ];
  for (const [i, at] of positions.entries())
    residents.push({ name: names[i] ?? `npc_talk_${i + 1}`, role: 'talk', at, persistState: !sendai });
  return residents;
}
