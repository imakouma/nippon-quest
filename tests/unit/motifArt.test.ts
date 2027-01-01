import { describe, expect, it } from 'vitest';
import { content } from './helpers';
import { setAssetCatalog } from '../../src/rendering/assetCatalog';
import { MOTIF_SCENES, motifArtUrl, motifScene } from '../../src/rendering/motifArt';

const SPECIALTY = new Set(['food', 'craft']);

describe('名所の絵（えはがき）', () => {
  it('以前のカタログにPNGが残っていても、現在の絵はがきを使う', () => {
    setAssetCatalog({ files: ['motifs/aomori/nebuta.png'] });
    try {
      expect(motifArtUrl('aomori', { id: 'nebuta' })).toMatch(/^data:image\/svg\+xml/);
    } finally {
      setAssetCatalog({});
    }
  });

  it('全場面を自己完結した拡縮可能な絵として描く', () => {
    for (const id of Object.keys(MOTIF_SCENES)) {
      const url = motifArtUrl('test', { id });
      expect(url, id).toMatch(/^data:image\/svg\+xml/);
      const svg = decodeURIComponent(url!);
      expect(svg, id).toContain('viewBox="0 0 128 128"');
      expect(svg, id).not.toMatch(/<image|NaN|undefined|Infinity/);
      expect(svg, id).toContain('<path');
    }
    expect(motifArtUrl('aomori', { id: 'nebuta' })).not.toBe(motifArtUrl('aomori', { id: 'hirosaki-jo' }));
  });

  it('名所（特産品 いがい）は ぜんぶ 場面が きまっていて、その 場面が ある', async () => {
    const c = await content();
    const missing: string[] = [];
    for (const a of c.areas.values())
      for (const m of a.motifs) if (!SPECIALTY.has(m.kind) && !motifScene(m)) missing.push(`${a.id}.${m.id}`);
    expect(missing, missing.join(', ')).toEqual([]);
  });

  it('発見時の全イラストで額縁を描き、参照する色・切り抜き領域を定義する', async () => {
    const c = await content();
    for (const area of c.areas.values()) {
      for (const motif of area.motifs) {
        if (SPECIALTY.has(motif.kind)) continue;
        const svg = decodeURIComponent(motifArtUrl(area.id, motif)!);
        expect(svg, motif.id).toContain('clip-path="url(#crop)"');
        expect(svg, motif.id).toContain('stroke="#ffe7ab"');
        for (const id of new Set(Array.from(svg.matchAll(/url\(#([^)]+)\)/g), (m) => m[1])))
          expect(svg, motif.id).toContain(`id="${id}"`);
      }
    }
  });
});
