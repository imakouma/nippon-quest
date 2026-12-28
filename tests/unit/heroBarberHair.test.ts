import { describe, expect, it } from 'vitest';
import {
  BARBER_HAIR,
  HERO_HAIR,
  HERO_HAIR_STYLES,
  battleFrames,
  heroLook,
  walkFrames,
} from '../../src/rendering/characters';
import { paintBarberHairDetail } from '../../src/rendering/heroBarberHair';
import { BARBER_HAIR_COLORS, HARU_APPEARANCE } from '../../src/shared/haruAppearance';

describe('床屋専用の髪型・髪色', () => {
  it('初期選択の色と順序を保ち、追加色も保存時の番号で表示する', () => {
    expect(HERO_HAIR_STYLES).toBe(4);
    expect(HERO_HAIR).toHaveLength(8);
    expect(BARBER_HAIR).toEqual([...HERO_HAIR, ...BARBER_HAIR_COLORS]);
    BARBER_HAIR.forEach((color, hair) => expect(heroLook({ ...HARU_APPEARANCE, hair }).hair).toBe(color));
  });

  it('どの向き・戦闘ポーズでも追加の4種類と元の髪型を輪郭で区別できる', () => {
    const styles = [0, 4, 5, 6, 7].map((hairStyle) => {
      const look = heroLook({ ...HARU_APPEARANCE, hairStyle });
      return [...walkFrames(look, true), ...battleFrames(look)];
    });
    styles[0]!.forEach((_, i) => {
      const shapes = styles.map((frames) =>
        frames[i]!.flat()
          .map((p) => (p ? '#' : '.'))
          .join(''),
      );
      expect(new Set(shapes).size, `frame ${i}`).toBe(styles.length);
    });
  });

  it('高精細の歩行・戦闘で髪が切れず、顔の中央が隠れない', () => {
    for (let pose = 0; pose < 15; pose++) {
      const shapes = [4, 5, 6, 7].map((style) => {
        const pixels: number[] = [];
        let mirrored = false;
        const ctx: Parameters<typeof paintBarberHairDetail>[0] = {
          fillStyle: '',
          globalCompositeOperation: 'source-over',
          save() {},
          restore() {},
          clearRect() {},
          translate() {},
          scale(x: number) {
            mirrored = x < 0;
          },
          fillRect(left: number, y: number, w: number, h: number) {
            const x = mirrored ? 96 - left - w : left;
            if (x < 0 || x + w > 96 || y < 0 || y + h > 128) throw new Error(`clipped: ${style}/${pose}`);
            if (
              this.globalCompositeOperation === 'source-over' &&
              (pose < 3 || pose === 14) &&
              x >= 39 &&
              x <= 59 &&
              y >= 68 &&
              y <= 79
            )
              throw new Error(`covered eyes: ${style}/${pose}`);
            pixels.push(y * 96 + x);
          },
        };
        paintBarberHairDetail(ctx, style, BARBER_HAIR[8], pose);
        expect(pixels.length).toBeGreaterThan(0);
        return pixels.join(',');
      });
      expect(new Set(shapes).size).toBe(4);
    }
  });
});
