import { describe, expect, it } from 'vitest';
import {
  completeMusubiDamaOnboarding,
  guideMusubiDamaPurchase,
  hasPendingMusubiDamaInstructions,
  MUSUBI_DAMA_COMPLETE_COUNTER,
  MUSUBI_DAMA_GUIDE_COUNTER,
  recordMusubiDamaPurchase,
  shouldGuideMusubiDamaPurchase,
} from '../../src/core/progression/musubiDamaOnboarding';
import { createNewGame } from '../../src/core/state/newGame';

const fresh = () => createNewGame({ name: 'テスト', grade: 3 }, 1_000);

describe('むすび玉の購入導入', () => {
  it('未所持のセーブは青森の町で一度だけ案内する', () => {
    const game = fresh();
    expect(shouldGuideMusubiDamaPurchase('aomori-town', game)).toBe(true);
    expect(shouldGuideMusubiDamaPurchase('akita-town', game)).toBe(false);
    const guided = guideMusubiDamaPurchase(game, 2_000);
    expect(guided.progress.counters[MUSUBI_DAMA_GUIDE_COUNTER]).toBe(1);
    expect(guided.updatedAt).toBe(2_000);
    expect(shouldGuideMusubiDamaPurchase('aomori-town', guided)).toBe(false);
  });

  it('購入時にバッグと未読の案内を保存し、読み終えてから完了する', () => {
    const game = fresh();
    game.inventory['common-musubi-dama'] = 1;
    expect(shouldGuideMusubiDamaPurchase('aomori-town', game)).toBe(false);
    const purchased = recordMusubiDamaPurchase(game, 'common-musubi-dama', 2_000);
    const resumed = structuredClone(purchased);
    expect(resumed.party.bagItems).toContain('common-musubi-dama');
    expect(hasPendingMusubiDamaInstructions(resumed)).toBe(true);
    expect(resumed.progress.counters[MUSUBI_DAMA_COMPLETE_COUNTER]).toBeUndefined();
    const complete = completeMusubiDamaOnboarding(resumed, 3_000);
    expect(hasPendingMusubiDamaInstructions(complete)).toBe(false);
    expect(recordMusubiDamaPurchase(complete, 'common-musubi-dama')).toBe(complete);
    expect(complete.progress.counters[MUSUBI_DAMA_COMPLETE_COUNTER]).toBe(1);
    expect(complete.party.bagItems).toContain('common-musubi-dama');
    expect(complete.updatedAt).toBe(3_000);
  });
});
