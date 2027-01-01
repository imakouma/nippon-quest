import { dungeonFromMap } from '../../shared/walkDungeons';
import { townFromMap } from '../../shared/walkTowns';
import type { AomoriStage } from './aomori3d';

/** Owned by one Overworld. Only a direct door restart can transfer the live 3D stage. */
export class AomoriCrossing {
  private target?: string;
  private stage?: AomoriStage;
  private expiry?: ReturnType<typeof setTimeout>;

  prepare(from: string, to: string) {
    const inside = from.endsWith('-field') ? to : from;
    const outside = inside === to ? from : to;
    const id = townFromMap(inside) ?? dungeonFromMap(inside)?.id;
    this.target = id && outside === id + '-field' ? to : undefined;
  }

  get pending() {
    return !!this.target;
  }

  leave(stage: AomoriStage) {
    if (!this.target || stage.context.isContextLost()) {
      stage.dispose();
      this.target = undefined;
      return;
    }
    this.stage = stage;
    // A cancelled scene load must not strand the detached canvas.
    this.expiry = setTimeout(() => {
      this.stage = undefined;
      this.target = undefined;
      stage.dispose();
    }, 10000);
  }

  take(mapKey: string) {
    clearTimeout(this.expiry);
    const stage = this.stage;
    const target = this.target;
    this.stage = undefined;
    this.target = undefined;
    if (stage && target === mapKey && !stage.context.isContextLost()) return stage;
    stage?.dispose();
    return undefined;
  }
}
