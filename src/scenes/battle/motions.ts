import type Phaser from 'phaser';
import type { Element } from '../../core/content/schemas';
import type { SkillKind, SkillLook } from '../../rendering/battle/skillLook';
import { BACKDROP_SCALE as S, ELEMENT_FX } from '../../rendering/battle/pixelArt';
import { playMusubiResult } from './musubiAnimation';

const snap = (v: number): number => Math.round(v / S) * S;
type Actor = Phaser.GameObjects.Image | Phaser.GameObjects.Sprite;
export type SwingKind = 'cross' | 'thrust' | 'spin';

/**
 * 表示は3Dステージが担当する。Phaserでは姿勢とイベントの間隔を維持し、
 * 非表示の画像・図形・パーティクルは作らない。待ちはSceneの一時停止に従う。
 */
export class Motions {
  private turn = 0;

  constructor(private readonly scene: Phaser.Scene) {}

  throwMusubiDama(): Promise<void> {
    return this.wait(650);
  }

  resolveMusubiDama(shakes: number, onWobble: () => void): Promise<void> {
    return playMusubiResult(this.scene, shakes, onWobble);
  }

  swing(kind: SwingKind): Promise<void> {
    const duration = { cross: 2 * 140, thrust: 120 + 140, spin: 6 * 55 + 160 };
    return this.wait(duration[kind]);
  }

  async stageIn(actor: Actor, lite: boolean) {
    const cam = this.scene.cameras.main;
    const depth = actor.depth;
    actor.setDepth(17);
    if (!lite) cam.zoomTo(1.08, 240, 'Quad.easeOut');
    await this.wait(180);
    return {
      dim: () => this.wait(140),
      end: async () => {
        cam.zoomTo(1, 220, 'Quad.easeOut');
        await this.wait(220);
        if (actor.active) actor.setDepth(depth);
      },
    };
  }

  charge(withSubject: boolean): Promise<void> {
    if (withSubject) this.turn++;
    return this.wait(withSubject ? 460 : 300);
  }

  guardRing(): Promise<void> {
    return this.wait(480);
  }

  /** 連続攻撃は最後の一発の到達と余韻まで待つ。 */
  async skill(element: Element, stars: number, tier: number): Promise<void> {
    const count = tier <= 1 ? 2 : tier - 1 + Math.min(3, Math.max(1, stars));
    switch (element) {
      case 'hino':
        return this.wait(380 + (count - 1) * 100);
      case 'mizu':
        return this.wait(420 + (count + 1) * 60 + 380);
      case 'mori':
        return this.wait(620);
      case 'tsuchi':
        for (let i = 0; i < count; i++) {
          await this.wait(i === 0 ? 260 : 120);
          this.scene.cameras.main.shake(120, 0.01);
        }
        await this.wait(300);
        this.scene.cameras.main.shake(260, 0.02);
        return;
      case 'kaze':
        return this.wait(count * 170 + 2 * 160);
      case 'denki':
      case 'hikari':
        await this.wait((count > 2 ? 360 + (count - 3) * 90 : 0) + 220);
        this.scene.cameras.main.flash(120, 255, 243, 163);
        return this.wait(300);
      case 'esper':
      case 'yami':
        return this.wait(380 + count * 60 + 260 + 380);
      case 'none':
        return this.wait(count * 90);
    }
  }

  async motifStrike(tier: number): Promise<void> {
    const count = tier <= 1 ? 2 : tier === 2 ? 4 : 6;
    await this.wait(380 + (count - 1) * 80);
    if (tier <= 1) return;
    const big = tier >= 3;
    await this.wait(220 + (big ? 360 + 200 : 240));
    this.scene.cameras.main.shake(big ? 260 : 140, big ? 0.02 : 0.008);
    await this.wait(220);
  }

  finisher(element: Element, stars: number, tier: number): Promise<void> {
    const tint = ELEMENT_FX[element];
    const cam = this.scene.cameras.main;
    if (tier <= 1) {
      cam.shake(120, 0.005);
      return this.wait(220);
    }
    const st = Math.min(tier === 2 ? 2 : 3, Math.max(1, stars));
    cam.flash(160 + st * 50, (tint >> 16) & 255, (tint >> 8) & 255, tint & 255);
    cam.shake(200 + st * 100, 0.008 + st * 0.005);
    return this.wait(260 + st * 70);
  }

  subjectStream(kind: SkillKind): Promise<void> {
    const duration = { barrier: 980, heal: 910, scan: 1180, weaken: 520, attack: 720 };
    return this.wait(duration[kind]);
  }

  async subjectFinish(look: SkillLook): Promise<void> {
    if (look.kind !== 'attack') return;
    const cam = this.scene.cameras.main;
    switch (look.style) {
      case 'equation': {
        const { equations } = look;
        const chars = equations.length ? [...equations[this.turn % equations.length]!] : [];
        const equals = chars.indexOf('＝');
        for (let i = 0; i < chars.length; i++) {
          const answer = equals >= 0 && i > equals;
          await this.wait(answer ? 140 : 70);
          if (answer) cam.shake(120, 0.01);
        }
        return this.wait(260 + 220);
      }
      case 'write':
        await this.wait(180 + 180);
        cam.shake(140, 0.012);
        return this.wait(420 + 240);
      case 'lab':
        return this.wait((look.extra === 'prism' ? 420 : look.extra === 'ice' ? 260 : 200) + 200 + 260 + 200);
      case 'stamp':
        for (let i = 0; i < 3; i++) {
          await this.wait(110);
          cam.shake(90, 0.01);
        }
        return this.wait(300 + 220);
      case 'nature':
        return this.wait(700);
      case 'speech':
        await this.wait(200);
        cam.shake(120, 0.008);
        return this.wait(420 + 200);
    }
  }

  async dash(sp: Actor, dx: number): Promise<void> {
    const x0 = sp.x;
    await this.tween({ targets: sp, x: x0 + dx, duration: 130, ease: 'Quad.easeIn' });
    await this.tween({ targets: sp, x: x0, duration: 200, ease: 'Quad.easeOut' });
  }

  /** とびあがって ドシン（大きい ボス）。着地で 画面が ゆれる */
  async stomp(sp: Actor, dx: number, baseY: number): Promise<void> {
    const x0 = sp.x;
    await this.tween({ targets: sp, y: baseY - 24 * S, x: x0 + dx / 2, duration: 240, ease: 'Quad.easeOut' });
    await this.tween({ targets: sp, y: baseY, x: x0 + dx, duration: 150, ease: 'Quad.easeIn' });
    this.scene.cameras.main.shake(220, 0.012);
    await this.tween({ targets: sp, x: x0, duration: 260, ease: 'Quad.easeOut' });
  }

  /** x へ 山なりに とぶ（高さ h）。着地は baseY */
  hopTo(sp: Actor, x: number, baseY: number, h: number, ms: number): Promise<void> {
    const x0 = sp.x;
    return this.counter(ms, (t) => {
      sp.x = snap(x0 + (x - x0) * t);
      sp.y = snap(baseY - Math.sin(Math.PI * t) * h);
    }).then(() => {
      sp.x = x;
      sp.y = baseY;
    });
  }

  /** その場で 小さく ジャンプ（必殺技を うつ前の ため） */
  hop(sp: Actor, baseY: number): Promise<void> {
    return this.hopTo(sp, sp.x, baseY, 6 * S, 180);
  }

  private counter(ms: number, onUpdate: (t: number) => void): Promise<void> {
    return new Promise((resolve) =>
      this.scene.tweens.addCounter({
        from: 0,
        to: 1,
        duration: ms,
        onUpdate: (tw) => onUpdate(tw.getValue() ?? 0),
        onComplete: () => resolve(),
      }),
    );
  }

  private tween(cfg: Phaser.Types.Tweens.TweenBuilderConfig): Promise<void> {
    return new Promise((resolve) => this.scene.tweens.add({ ...cfg, onComplete: () => resolve() }));
  }

  private wait(ms: number): Promise<void> {
    return new Promise((resolve) => this.scene.time.delayedCall(ms, () => resolve()));
  }
}
