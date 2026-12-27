import { townFromQuery } from '../../src/shared/walkTowns';
import { displayText } from '../../src/ui/ruby';
import { Orbit, Walk } from './walk';
import { mountFieldUi } from './fieldUi';
import './style.css';
import labels from './content/ja.json';

const canvas = document.querySelector<HTMLCanvasElement>('#field')!;

const walk = new Walk();
const orbit = new Orbit();

import { area, regionId } from './field';
import { createFieldRenderer, type FieldPose } from './renderer';

function play(context: WebGL2RenderingContext) {
  const renderer = createFieldRenderer(canvas, context, orbit);
  const ui = mountFieldUi(canvas, walk, orbit, renderer.guide);
  const pose = (): FieldPose => ({
    ...walk.position(),
    facing: walk.facing,
    phase: walk.phase,
    moving: walk.moving,
  });
  renderer.animate((now) =>
    renderer.frame(now, pose(), (delta) => {
      walk.advance(delta, ui.next);
      const tile = walk.tile.x + ',' + walk.tile.z;
      if (canvas.dataset.playerTile !== tile) {
        canvas.dataset.playerTile = tile;
        ui.update();
      }
      return pose();
    }),
  );
}

document.title = displayText(labels.title.replace('{area}', area.name));
canvas.ariaLabel = document.title;
canvas.dataset.region = regionId;
const context = canvas.getContext('webgl2', { alpha: false, antialias: true });
function showError() {
  const alert = document.querySelector('p')!;
  alert.textContent = labels.noGraphics;
  alert.hidden = false;
}

if (context) {
  try {
    const town = townFromQuery(new URLSearchParams(location.search));
    if (town) {
      void import('./interior/town')
        .then(({ playTown }) => playTown(canvas, context, town))
        .catch((error) => {
          console.error(error);
          showError();
        });
    } else play(context);
  } catch (error) {
    console.error(error);
    showError();
  }
} else showError();
