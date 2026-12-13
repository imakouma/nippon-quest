import { t } from '../i18n';
import { displayText } from '../ruby';
import { MenuCategoryIcon } from './MenuCategoryIcon';

export function MenuFooter({ onSave, onSettings }: { onSave(): Promise<void>; onSettings(): void }) {
  return (
    <div class="nq-menu-footer">
      <button type="button" class="nq-opt nq-menu-save" onClick={() => void onSave()}>
        <MenuCategoryIcon name="save" /> {t('menu.save')}
      </button>
      <button
        type="button"
        class="nq-opt nq-menu-settings"
        aria-label={displayText(t('field.settingsMenu'))}
        onClick={onSettings}
      >
        <MenuCategoryIcon name="settings" />
      </button>
    </div>
  );
}
