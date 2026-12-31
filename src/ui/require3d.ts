import { isModuleLoadError } from '../shared/moduleLoadError';
import { t } from './i18n';

/** Stop interaction with an invisible world. Retry is explicit so a lost context never reloads a save silently. */
export function show3dError(cause?: unknown): void {
  if (document.getElementById('nq-3d-error')) return;
  const panel = document.createElement('dialog');
  panel.id = 'nq-3d-error';
  panel.className = 'nq-error';
  panel.setAttribute('role', 'alertdialog');
  panel.setAttribute('aria-labelledby', 'nq-3d-message');
  const message = document.createElement('p');
  message.id = 'nq-3d-message';
  message.textContent = t(isModuleLoadError(cause) ? 'ui.loadError' : 'display3d.error');
  const retry = document.createElement('button');
  retry.className = 'nq-error-retry';
  retry.textContent = t('display3d.reload');
  retry.onclick = () => location.reload();
  panel.append(message, retry);
  panel.oncancel = (event) => event.preventDefault();
  document.body.append(panel);
  panel.showModal();
  // Phaser reads keyboard events on window even while a modal dialog has focus.
  for (const event of ['keydown', 'keyup', 'keypress', 'pointerdown', 'pointerup', 'touchstart', 'touchend'])
    panel.addEventListener(event, (input) => input.stopPropagation());
}
