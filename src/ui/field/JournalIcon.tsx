import type { AdventureGoal } from '../../shared/adventureJournal';

/** 目標の対象ではなく、行動の種類を示す。 */
export function JournalIcon({ kind }: { kind: AdventureGoal['kind'] }) {
  return (
    <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false">
      {kind === 'boss' || kind === 'defeat' ? (
        <>
          <path
            d="M4 9 3 4l5 2 4-3 4 3 5-2-1 5v8l-3 3H7l-3-3z"
            fill="#e8aa63"
            stroke="#653a2d"
            stroke-width="1.5"
          />
          <path d="M8 12h2v2H8zm6 0h2v2h-2zM9 17h6" fill="#4e2923" stroke="#4e2923" />
        </>
      ) : kind === 'dungeon' ? (
        <>
          <path
            d="M12 2 20 5v6c0 5-3 8-8 11-5-3-8-6-8-11V5z"
            fill="#e9bd59"
            stroke="#653a2d"
            stroke-width="1.5"
          />
          <path d="m12 6 1.4 3.3 3.6.3-2.8 2.3.9 3.5-3.1-1.9-3.1 1.9.9-3.5L7 9.6l3.6-.3z" fill="#fff5c9" />
        </>
      ) : kind === 'collect' ? (
        <>
          <path d="M8 7V5a4 4 0 0 1 8 0v2" fill="none" stroke="#704432" stroke-width="1.7" />
          <path d="M4 7h16l-1 13H5z" fill="#d9b07a" stroke="#704432" stroke-width="1.6" />
          <circle cx="9" cy="14" r="1.5" fill="#b65c43" />
          <circle cx="14" cy="13" r="1.5" fill="#718d57" />
          <circle cx="12" cy="17" r="1.5" fill="#fff0c7" />
        </>
      ) : (
        <>
          <path d="M5 3h11l3 3v15H5z" fill="#fff2ce" stroke="#713b2e" stroke-width="1.5" />
          <path d="M8 8h7M8 11h5M8 14h4" stroke="#aa8b69" stroke-width="1.3" />
          <path d="m11 18 2.5-5 5-5 2 2-5 5z" fill="#e2a53f" stroke="#713b2e" stroke-width="1.2" />
        </>
      )}
    </svg>
  );
}
