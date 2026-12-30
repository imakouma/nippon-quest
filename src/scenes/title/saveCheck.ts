import { shouldResetLocalSaves } from '../../core/localDevelopment';
import {
  initializeSaveAccount,
  removeGuestSlot,
  SLOTS,
  summaries,
  type SlotSummary,
} from '../../core/state/save';

export async function loadTitleSaves(): Promise<SlotSummary[] | null> {
  try {
    const url = new URL(location.href);
    const params = url.searchParams;
    if (shouldResetLocalSaves(url, import.meta.env.DEV)) {
      await Promise.all(SLOTS.map((slot) => removeGuestSlot(slot)));
      params.delete('resetSaves');
      history.replaceState(
        null,
        '',
        `${location.pathname}${params.size ? `?${params}` : ''}${location.hash}`,
      );
    }
    await initializeSaveAccount();
    return await summaries();
  } catch (error) {
    console.error('[title] セーブデータを確認できません', error);
    return null;
  }
}
