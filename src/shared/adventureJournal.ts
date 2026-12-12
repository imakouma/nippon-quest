export interface AdventureGoal {
  id: string;
  title: string;
  detail: string;
  at: [number, number] | null;
  kind: 'boss' | 'dungeon' | 'collect' | 'defeat' | 'other';
  completed: boolean;
  regionId?: string;
}
