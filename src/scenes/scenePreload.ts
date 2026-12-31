/**
 * WebKit では modulepreload が失敗した記録がページの再読込をまたぐことがある。
 * 失敗した本編シーンだけを一度取り直す。新ビルドで消えた場合は既存の自動復帰に任せる。
 */
export function watchScenePreload(base: string) {
  const directory = new URL('assets/', new URL(base, location.href));
  const retries = new Map<string, Promise<void>>();
  const onError = (event: Event) => {
    const link = event.target;
    if (!(link instanceof HTMLLinkElement) || link.rel !== 'modulepreload') return;
    const href = link.href;
    if (!href.startsWith(directory.href) || retries.has(href)) return;
    if (!/^(overworld|battle)-[\w-]+\.js$/.test(href.slice(directory.href.length))) return;
    retries.set(
      href,
      fetch(href, { cache: 'reload', mode: 'same-origin', signal: AbortSignal.timeout(3000) })
        .then(async (response) => {
          await response.arrayBuffer();
        })
        .catch(() => undefined),
    );
  };
  window.addEventListener('error', onError, true);
  return () => {
    window.removeEventListener('error', onError, true);
    if (retries.size) return Promise.all(retries.values());
  };
}
