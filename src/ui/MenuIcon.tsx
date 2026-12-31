import type { MenuHomeKey } from '../shared/menuModel';

type MenuIconName = MenuHomeKey | 'start' | 'save' | 'parent' | 'controls' | 'sound' | 'menu';

const paths: Record<MenuIconName, string> = {
  start: 'M2 16h20M6 20h12M6 16a6 6 0 0 1 12 0M12 3v3M4 6l2 2m12 0 2-2M2 11l1 .5m18 0 1-.5',
  roadmap: 'M12 6C9 4 6 4 2 5v14c4-1 7-1 10 1 3-2 6-2 10-1V5c-4-1-7-1-10 1v14M16 5v7l2-1.5 2 1.5V5',
  menu: 'M3 6h18M3 12h18M3 18h18',
  mistakes: 'M3 10a9 9 0 1 1 2 8M3 4v6h6M8.5 13l2.5 2.5 5-6',
  monsters: 'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Zm-2 5 6 6M7 10a3 3 0 0 1 3-3',
  party:
    'M9 6V5a3 3 0 0 1 6 0v1M4 12a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM8 21v-7h8v7M10 10h4',
  skills: 'M12 2c1 5-5 7-2 11 3-1 5-3 6-6 3 3 4 6 3 9a7.3 7.3 0 0 1-14-1C4 10 7 5 12 2Z',
  specialties: 'M3 9h18v4H3zM5 13v8h14v-8M12 9v12m0-12c-6 0-8-5-4-6 3-1 4 4 4 6 6 0 8-5 4-6-3-1-4 4-4 6Z',
  bag: 'M4 8h16l1 13H3L4 8ZM9 10V6a3 3 0 1 1 6 0v4',
  equip: 'M12 2 4 5v6c0 4 3 8 8 11 5-3 8-7 8-11V5zM9 12l2 2 4-5',
  save: 'M5 3h11l4 4v14H4V3zM8 3v6h8V3M8 21v-7h8v7',
  parent:
    'M14 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM3 20v-1a6 6 0 0 1 6-5h2a6 6 0 0 1 6 5v1M17 4a4 4 0 0 1 0 7m1 3a6 6 0 0 1 3 5v1',
  controls: 'M8 6h8q4 0 5 6l1 5q0 4-4 1l-3-3H9l-3 3q-4 3-4-1l1-5q1-6 5-6ZM6 11h4M8 9v4m7-1h.1m2-2h.1',
  sound: 'M3 9h4l5-5v16l-5-5H3zM16 9q3 3 0 6m3-9q6 6 0 12',
};

export function MenuIcon({ name, size = 28 }: { name: MenuIconName; size?: number }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.9"
      stroke-linecap="round"
      stroke-linejoin="round"
    >
      <path d={paths[name]} />
    </svg>
  );
}
