import { useEffect, useRef } from 'preact/hooks';
import { t } from '../i18n';
import { displayText } from '../ruby';

export function DexRegionPicker({
  groups,
  value,
  onSelect,
}: {
  groups: [string, string][];
  value: string;
  onSelect: (value: string) => void;
}) {
  const details = useRef<HTMLDetailsElement>(null);
  const summary = useRef<HTMLElement>(null);
  const all = t('field.dexAllRegions');
  const selected = groups.find(([id]) => id === value)?.[1] ?? all;

  useEffect(() => {
    const dismiss = (event: PointerEvent) => {
      const picker = details.current;
      if (picker?.open && event.target instanceof Node && !picker.contains(event.target)) {
        picker.open = false;
      }
    };
    document.addEventListener('pointerdown', dismiss);
    return () => document.removeEventListener('pointerdown', dismiss);
  }, []);

  function close() {
    if (details.current) details.current.open = false;
    summary.current?.focus();
  }

  return (
    <details
      class="nq-dex-region"
      ref={details}
      onBlurCapture={(event) => {
        const picker = event.currentTarget;
        if (event.relatedTarget instanceof Node && !picker.contains(event.relatedTarget)) picker.open = false;
      }}
      onKeyDown={(event) => {
        if (event.key !== 'Escape' || !event.currentTarget.open) return;
        event.stopPropagation();
        close();
      }}
    >
      <summary ref={summary} aria-label={`${displayText(t('field.dexRegions'))} · ${displayText(selected)}`}>
        {displayText(selected)}
      </summary>
      <div class="nq-dex-region-options" role="group" aria-label={displayText(t('field.dexRegions'))}>
        {([['', all], ...groups] as [string, string][]).map(([id, label]) => (
          <button
            key={id}
            type="button"
            aria-pressed={id === value}
            // WebKit otherwise blurs the summary to the dialog and hides the option before click.
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => {
              close();
              onSelect(id);
            }}
          >
            {displayText(label)}
          </button>
        ))}
      </div>
    </details>
  );
}
