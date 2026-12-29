import { dungeonFromQuery } from '../../src/shared/walkDungeons';
import { townFromQuery } from '../../src/shared/walkTowns';
import * as T from 'three';
import { createRng } from '../../src/core/rng';
import { createHaru } from '../../src/rendering/aomoriAvatar/haru';
import { buildGround } from './land';
import { buildRiver } from './river';
import { buildVegetation, Scenery } from './scenery';
import { buildBuildings } from './buildings';
import { buildLandmarks } from './landmarks';
import { displayText } from '../../src/ui/ruby';
import { mountChests } from './dungeon/treasure';
import { field, start, height, area, regionId } from './field';
import { Orbit, Walk } from './walk';
import { mountFieldUi } from './fieldUi';
import './style.css';
import labels from './content/ja.json';

const canvas = document.querySelector<HTMLCanvasElement>('#field')!;

const walk = new Walk();
const orbit = new Orbit();

const angles = { north: Math.PI, south: 0, west: -Math.PI / 2, east: Math.PI / 2 };

// View-space distances are in tile units, even while the camera turns.
// Reveal just the part of an obstruction that covers Haru. Keep the ground underfoot.
function surfaceDetail(material: T.MeshLambertMaterial, focus: T.Vector3, grain: T.Texture) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.haruView = { value: focus };
    shader.uniforms.grainMap = { value: grain };
    // Project from world space so the grain stays still as the camera rotates,
    // including on the vertical side of the cut banks and instanced roof tiles.
    shader.vertexShader =
      'varying vec2 surfaceUV;\n' +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        `#include <project_vertex>
      vec3 site = (viewMatrix[3].xyz - mvPosition.xyz) * mat3(viewMatrix);
      surfaceUV = site.xz + site.y * vec2(0.49,0.82);`,
      );
    shader.fragmentShader =
      'uniform vec3 haruView; uniform sampler2D grainMap; varying vec2 surfaceUV;\n' +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
        float fleck = texture2D(grainMap, surfaceUV * .37).r - .5;
        float wash = texture2D(grainMap, surfaceUV * .047).r - .5;
        diffuseColor.rgb *= 1. + .25 * fleck + .13 * wash;`,
        )
        .replace(
          '#include <clipping_planes_fragment>',
          `#include <clipping_planes_fragment>
       vec3 delta = -vViewPosition - haruView;
       vec2 tilt = normalize(vec2(17., 18.));
       float front = dot(delta.zy, tilt * vec2(1., -1.));
       if (front > 0.40 && dot(delta.yz, tilt) > -0.72) {
         float radius = length(delta.xy * vec2(1.13, 0.90));
         float grain = fract(dot(floor(gl_FragCoord.xy), vec2(0.75488, 0.56984)));
         if (smoothstep(0.71, 1.13, radius) < grain) discard;
       }`,
        );
  };
}

function play(context: WebGL2RenderingContext) {
  const renderer = new T.WebGLRenderer({ canvas, context, antialias: true, alpha: false });
  renderer.shadowMap.enabled = true;
  // Keep the shadow texels fixed during a step. Follow in whole neighbourhoods.
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene();
  scene.background = new T.Color(0x97d452);
  const camera = new T.PerspectiveCamera(24, 1, 0.1, 85);
  const sky = new T.HemisphereLight(0xfff8ed, 0xc1b093, 1.48);
  const sun = new T.DirectionalLight(0xfff0d5, 2.43);
  const lightOffset = new T.Vector3(-9, 15, 7);
  sun.castShadow = true;
  const shadowSize = matchMedia('(pointer: coarse)').matches ? 1024 : 2048;
  sun.shadow.mapSize.set(shadowSize, shadowSize);
  Object.assign(sun.shadow.camera, { left: -16, right: 16, bottom: -15, top: 15, near: 0.5, far: 50 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias = 0.023;
  sun.shadow.bias = -0.00022;
  scene.add(sun, sun.target, sky);
  const terrainPaint = new T.MeshLambertMaterial();
  const ground = new Scenery();
  const { occupied, bounds } = buildLandmarks(ground);

  const { grass, guide } = buildGround(ground, occupied);
  const buildingBounds = buildBuildings(ground);
  const vegetation = buildVegetation(occupied, [...bounds, ...buildingBounds]);
  const river = buildRiver();
  const haru = createHaru();
  // Only terrain and buildings use the cutaway. Trees stay opaque.
  const landscape = ground.finish(terrainPaint);
  scene.add(grass, guide, river.group, landscape, vegetation, haru.root);
  const focus = new T.Vector3();
  const noise = createRng('aomori:surface');
  const grain = new T.DataTexture(
    Uint8Array.from({ length: 128 * 128 }, () => noise.next() * 256),
    128,
    128,
    T.RedFormat,
  );
  grain.wrapS = grain.wrapT = T.RepeatWrapping;
  grain.magFilter = T.LinearFilter;
  grain.minFilter = T.LinearMipmapLinearFilter;
  grain.generateMipmaps = grain.needsUpdate = true;
  surfaceDetail(grass.material, focus, grain);
  surfaceDetail(terrainPaint, focus, grain);

  const contact = new T.Mesh(
    new T.CircleGeometry(0.36, 28),
    new T.MeshBasicMaterial({ color: 0x3c1709, transparent: true, opacity: 0.22, depthWrite: false }),
  );
  contact.rotation.x = -Math.PI / 2;
  scene.add(contact);
  const boxes = mountChests(
    scene,
    field.treasures,
    () => {
      renderer.shadowMap.needsUpdate = true;
    },
    height,
  );
  const ui = mountFieldUi(canvas, walk, orbit, guide, boxes.setChest);
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    const ratio = w / h;
    const span = T.MathUtils.clamp(17.6 / ratio, 9.4, 12.4);
    // Preserve the original framing at Haru's position while showing the sides
    // of buildings near the edges. The camera still follows the four grid axes.
    camera.aspect = ratio;
    camera.fov = T.MathUtils.radToDeg(2 * Math.atan(span / (2 * Math.hypot(17, 18))));
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(1.5, devicePixelRatio, Math.sqrt(1600000 / (w * h))));
    renderer.setSize(w, h, false);
  }
  resize();
  window.addEventListener('resize', resize);
  let last = performance.now();
  const target = new T.Vector3(start.x, height(start.x, start.z) + 1.15, start.z);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let lastView = '';
  function frame(now: number) {
    if (document.hidden) return;
    const delta = T.MathUtils.clamp(now - last, 0, 64);
    last = now;
    orbit.advance(reduced.matches ? 500 : delta);
    const view = orbit.turning ? 'turning' : String(((orbit.turns % 4) + 4) % 4);
    if (orbit.turning || view !== lastView) {
      canvas.dataset.view = view;
      lastView = view;
    }
    walk.advance(delta, ui.next);
    const { x, y, z } = walk.position();
    const tile = walk.tile.x + ',' + walk.tile.z;
    if (canvas.dataset.playerTile !== tile) {
      canvas.dataset.playerTile = tile;
      ui.update();
    }
    if (Math.abs(x - sun.target.position.x) > 4 || Math.abs(z - sun.target.position.z) > 4) {
      sun.target.position.set(Math.round(x), 0, Math.round(z));
      sun.position.copy(sun.target.position).add(lightOffset);
      renderer.shadowMap.needsUpdate = true;
    }
    haru.root.position.set(x, y, z);
    contact.position.set(x, y + 0.025, z);
    haru.animate(now / 1000, walk.phase, walk.moving, angles[walk.facing]);
    river.animate(now / 1000);

    const follow = reduced.matches ? 1 : 1 - Math.exp(-delta * 0.014);
    target.x += (x - target.x) * follow;
    target.z += (z - target.z) * follow;
    target.y = T.MathUtils.damp(target.y, y + 1.15, 9, delta / 1000);
    camera.position.set(17 * Math.sin(orbit.angle), 18, 17 * Math.cos(orbit.angle)).add(target);
    camera.lookAt(target);
    camera.updateMatrixWorld();
    focus.set(x, y + 0.94, z).applyMatrix4(camera.matrixWorldInverse);
    renderer.render(scene, camera);
  }
  renderer.setAnimationLoop(frame);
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

async function startWalk(gl: WebGL2RenderingContext) {
  const query = new URLSearchParams(location.search);
  const town = townFromQuery(query);
  const dungeon = dungeonFromQuery(query.get('dungeon'));
  if (town) {
    const { playTown } = await import('./interior/town');
    playTown(canvas, gl, town);
  } else if (dungeon) {
    const { playDungeon } = await import('./dungeon/play');
    playDungeon(canvas, gl, dungeon, query.get('spot'));
  } else play(gl);
}

if (context) {
  void startWalk(context).catch((error) => {
    console.error(error);
    showError();
  });
} else showError();
