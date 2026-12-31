/** Canvas の文字にも DOM と同じ書体を使う。 */
export function gameFont(): string {
  return (
    getComputedStyle(document.documentElement).getPropertyValue('--nq-font').trim() || 'system-ui, sans-serif'
  );
}
