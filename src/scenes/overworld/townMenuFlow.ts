import { h, render } from 'preact';
import { TownOverlay, type TownOverlayProps } from '../../ui/field/TownOverlay';
import { playSfx } from '../../ui/sfx';

export type TownMenuViewFactory = () => Omit<TownOverlayProps, 'message' | 'focusKey' | 'onAct' | 'onClose'>;
export type TownMenuAction = (key: string) => string | null | Promise<string | null>;

/** 町サービスの表示更新と終了処理。SceneにはDOM描画の詳細を漏らさない。 */
export function presentTownMenu(input: {
  root: HTMLElement;
  makeView: TownMenuViewFactory;
  act: TownMenuAction;
  onClose: () => void;
}): Promise<void> {
  return new Promise((resolve) => {
    let busy = false;
    const draw = (message: string | null, focusKey?: string) =>
      render(
        h(TownOverlay, {
          ...input.makeView(),
          message,
          focusKey,
          onAct: async (key: string) => {
            if (busy) return;
            busy = true;
            try {
              draw(await input.act(key), key);
            } finally {
              busy = false;
            }
          },
          onClose: () => {
            if (busy) return;
            playSfx('back');
            render(null, input.root);
            input.onClose();
            resolve();
          },
        }),
        input.root,
      );
    draw(null);
  });
}
