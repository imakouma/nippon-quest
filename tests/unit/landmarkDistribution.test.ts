import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { isGameAssetPath } from '../../scripts/game-asset-policy';
import { auditTohokuAssetsRights } from '../../scripts/audit-tohoku-assets-rights';

describe('名所の公開保留', () => {
  it('keeps the 47 source atlases for audit and ships only their layouts', async () => {
    const ledger = JSON.parse(readFileSync('assets/rights/tohoku-release-ledger.json', 'utf8'));
    const atlas = ledger.groups.find((group: { id: string }) => group.id === 'field-landmark-atlases');
    expect(atlas.status).toBe('hold');
    expect(atlas.paths).toHaveLength(47);
    for (const path of atlas.paths) {
      expect(isGameAssetPath(path), path).toBe(false);
      expect(isGameAssetPath(path.replace(/\.png$/, '.json'))).toBe(true);
    }
    const report = await auditTohokuAssetsRights();
    expect(report.holdByGroup[atlas.id]).toBe(0);
    expect(report.hashMismatches).toEqual([]);
  });
});

it('rejects a renamed copy of a held atlas in the final build output', async () => {
  const { mkdtempSync, copyFileSync, rmSync } = await import('node:fs');
  const { tmpdir } = await import('node:os');
  const { join } = await import('node:path');
  const { assertNoHeldLandmarks } = await import('../../scripts/landmark-release-guard');
  const out = mkdtempSync(join(tmpdir(), 'nq-held-'));
  const ledger = JSON.parse(readFileSync('assets/rights/tohoku-release-ledger.json', 'utf8'));
  const atlas = ledger.groups.find((group: { id: string }) => group.id === 'field-landmark-atlases');
  try {
    copyFileSync(atlas.paths[0], join(out, 'renamed-abc.png'));
    expect(() => assertNoHeldLandmarks(out, new Set<string>(Object.values(atlas.sha256)))).toThrow(
      'renamed-abc.png',
    );
  } finally {
    rmSync(out, { recursive: true });
  }
});
