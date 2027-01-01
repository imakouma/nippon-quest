import type { MenuHomeKey } from '../shared/menuModel';

type MenuIconName =
  | MenuHomeKey
  | 'save'
  | 'parent'
  | 'controls'
  | 'sound'
  | 'menu'
  | 'barber'
  | 'talk'
  | 'star'
  | 'chest'
  | 'coin'
  | 'map'
  | 'warp'
  | 'chevron';

const paths: Record<MenuIconName, string> = {
  roadmap: 'M12 6C9 4 6 4 2 5v14c4-1 7-1 10 1 3-2 6-2 10-1V5c-4-1-7-1-10 1v14M16 5v7l2-1.5 2 1.5V5',
  menu: 'M3 6h18M3 12h18M3 18h18',
  talk: 'M9 18H6a4 4 0 0 1-4-4V8a4 4 0 0 1 4-4h12a4 4 0 0 1 4 4v6a4 4 0 0 1-4 4h-4l-5 4zM8 11h.1M12 11h.1M16 11h.1',
  star: 'm12 2 3 6.4 7 .9-5.1 4.9 1.3 7L12 18l-6.2 3.2 1.3-7L2 9.3l7-.9z',
  coin: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM12 6l4.5 6-4.5 6-4.5-6z',
  chest: 'M2 11V9a4 4 0 0 1 4-4h12a4 4 0 0 1 4 4v10H2zM2 11h8m4 0h8M6 6v13m12-13v13M10 10h4v4h-4z',
  barber: 'M9 6a3 3 0 1 1-6 0 3 3 0 1 1 6 0Zm0 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0ZM8 8l13 12M8 16 21 4',
  map: 'M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15m6-12v15',
  warp: 'M3 10 21 3l-7 18-3-8zM11 13 21 3',
  chevron: 'm9 5 7 7-7 7',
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
