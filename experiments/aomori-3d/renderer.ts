import { finishBuild } from './finishBuild';
import { sceneDraw } from './sceneDraw';
import { bridgePaths } from './bridgePaths';
import { residentPlacement } from './actorClearance';
import type { DungeonRoute } from '../../src/shared/walkDungeons';
import type { TownId } from '../../src/shared/walkTowns';
import { townRoadMask } from './townRoadMask';
import { prepareNorthernTown } from './northernTown';
import * as T from 'three';
import { createRng } from '../../src/core/rng';
import type { HeroAppearance } from '../../src/rendering/characters';
import { addFieldHero } from './fieldHero';
import { buildGround } from './land';
import { buildFieldRiver } from './river';
import { prepareVegetation, Scenery } from './scenery';
import { buildBuildings } from './buildings';
import { prepareDungeon } from './dungeon/view';
import { populateAppleTown } from './appleTown';
import { prepareTownGround } from './appleTownGround';
import { prepareLandmarks, type buildLandmarks } from './landmarks';

import { mountChests } from './dungeon/treasure';
import { field } from './field';
import type { Orbit } from './walk';

const angles = { north: Math.PI, south: 0, west: -Math.PI / 2, east: Math.PI / 2 };

// View-space distances are in tile units, even while the camera turns.
// Reveal just the part of an obstruction that covers Haru. Keep the ground underfoot.
function surfaceDetail(
  material: T.MeshLambertMaterial,
  focus: T.Vector3,
  grain: T.Texture,
  cutaway = true,
  cavern = false,
  streets?: T.DataTexture,
) {
  if (streets) material.customProgramCacheKey = () => 'town-streets';
  material.onBeforeCompile = (shader) => {
    if (streets) shader.uniforms.streetMask = { value: streets };
    shader.uniforms.cavern = { value: cavern };
    shader.uniforms.cutaway = { value: cutaway };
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
      (streets ? '#define TOWN_STREETS\nuniform sampler2D streetMask;\n' : '') +
      'uniform bool cavern; uniform bool cutaway; uniform vec3 haruView; uniform sampler2D grainMap; varying vec2 surfaceUV;\n' +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
        if(cavern) {
          vec3 v = -vViewPosition - haruView;
          float radius=length(v);
          diffuseColor.rgb *= mix(vec3(1.),vec3(.14,.16,.29),smoothstep(2.5,9.8,radius));
        }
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
       #ifdef TOWN_STREETS
         // Stop the sight line at the far edge of the player's three-lane street.
         // Projecting all the way to a more distant street can cut a shop in half.
         const float farLane = 2.49;
         if (front > -farLane) {
           vec3 ray = vViewPosition * mat3(viewMatrix);
           vec2 footprint = cameraPosition.xz - ray.xz;
           float toGround = (cameraPosition.y - ray.y) / ray.y;
           vec2 feet = cameraPosition.xz + (haruView * mat3(viewMatrix)).xz;
           if (distance(footprint - ray.xz * toGround, feet) < 0.84) discard;
           float depth = dot(vViewPosition.zy, tilt * vec2(1., -1.));
           vec2 street = footprint - ray.xz * min(toGround, (front + farLane) / depth);
           vec2 size = vec2(textureSize(streetMask, 0));
           // A tall roof can project past all three lanes. Hide its far edge as well.
           if (texture2D(streetMask, (street + 0.5) / size).r > 0.5 ||
               texture2D(streetMask, (mix(footprint, street, 0.5) + 0.5) / size).r > 0.5) discard;
         }
       #endif
       if (cutaway && front > 0.40 && dot(delta.yz, tilt) > -0.72) {
         float radius = length(delta.xy * vec2(1.13, 0.90));
         float grain = fract(dot(floor(gl_FragCoord.xy), vec2(0.75488, 0.56984)));
         if (smoothstep(0.71, 1.13, radius) < grain) discard;
       }`,
        );
  };
}

export interface FieldPose {
  x: number;
  y: number;
  z: number;
  facing: keyof typeof angles | number;
  phase: number;
  moving: boolean;
}

export function createFieldRenderer(...args: Parameters<typeof prepareFieldRenderer>) {
  return finishBuild(prepareFieldRenderer(...args));
}

export function* prepareFieldRenderer(
  canvas: HTMLCanvasElement,
  context: WebGL2RenderingContext,
  orbit: Orbit,
  appearance?: HeroAppearance,
  town?: TownId,
  dungeon?: DungeonRoute,
  source = field,
  renderer = new T.WebGLRenderer({ canvas, context, antialias: true, alpha: false }),
) {
  const { start, height } = source;
  let decks: ReturnType<typeof buildLandmarks>['decks'] = [];

  const draw = sceneDraw(renderer, 1600000);
  // Keep the shadow texels fixed during a step. Follow in whole neighbourhoods.
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene();
  scene.background = new T.Color(0x97d452);
  const camera = new T.PerspectiveCamera(24, 1, 0.1, 85);
  const sky = new T.HemisphereLight(0xfff8ed, 0xc1b093, 1.48);
  const sun = new T.DirectionalLight(0xfff0d5, 2.43);
  const lightOffset = new T.Vector3(-9, 15, 7);
  sun.castShadow = renderer.shadowMap.enabled;
  const shadowSize = matchMedia('(pointer: coarse)').matches ? 1024 : 2048;
  sun.shadow.mapSize.set(shadowSize, shadowSize);
  Object.assign(sun.shadow.camera, { left: -16, right: 16, bottom: -15, top: 15, near: 0.5, far: 50 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias = 0.023;
  sun.shadow.bias = -0.00022;
  scene.add(sun, sun.target, sky);
  const terrainPaint = new T.MeshLambertMaterial();
  const ground = new Scenery();
  const bossProps: T.Box3[] = [];
  const bossScenery: T.Object3D[] = [];
  const fixtures = new Scenery();
  const fixturePaint = new T.MeshLambertMaterial();
  const guide = new T.Group();
  guide.visible = false;
  let landmarks: T.Box3[] = [];
  let vegetation: T.Group | undefined;
  let groundMaterial: T.MeshLambertMaterial;
  let updateWater: ((now: number) => void) | undefined;
  const cave = dungeon ? yield* prepareDungeon(scene, refreshShadows, dungeon.id, dungeon.secret) : undefined;
  const townBuildings = town ? new Scenery() : undefined;
  if (cave) {
    bossScenery.push(...scene.children);
    scene.background = new T.Color(0x101020);
    sky.color.set(cave.cool ? 0x94c9ed : 0xd0d5ff);
    sky.groundColor.set(cave.cool ? 0x617dac : 0xa57487);
    sky.intensity = 1.49;
    sun.color.set(cave.cool ? 0xdff6ff : 0xffeadb);
    sun.intensity = 1.84;
    groundMaterial = cave.floor;
  } else if (town) {
    if (town === 'aomori') yield* populateAppleTown(ground, fixtures, ground, [], townBuildings);
    const layout =
      town === 'aomori'
        ? yield* prepareTownGround()
        : yield* prepareNorthernTown(ground, town, fixtures, townBuildings);
    groundMaterial = layout.material;
    scene.add(layout.ground, layout.river.group);
    updateWater = layout.river.animate;
  } else {
    const { occupied, bounds, ends, decks: profiles } = yield* prepareLandmarks(ground, fixtures, source);
    decks = profiles;
    landmarks = bounds;
    const terrain = new Scenery();
    const buildingBounds = buildBuildings(ground, source, bounds, true, bossProps);
    const obstacles = [...bounds, ...buildingBounds];
    // Keep the approaches clear of vegetation without painting extra roads.
    const paths = bridgePaths(source, ends, obstacles);
    for (const line of paths)
      for (const { x, z } of line.slice(1, -1)) occupied.add(z * source.fieldWidth + x);
    const { grass, guide: fieldGuide } = yield* buildGround(terrain, occupied, source);
    vegetation = yield* prepareVegetation(occupied, obstacles, source);
    yield;
    const river = buildFieldRiver(source);
    groundMaterial = grass.material;
    updateWater = (now) => river.animate(now);
    fieldGuide.visible = true;
    guide.add(fieldGuide);
    scene.add(grass, river.group, vegetation, terrain.finish(terrainPaint));
    bossScenery.push(vegetation);
  }
  yield;
  const buildings = ground.finish(terrainPaint),
    details = fixtures.finish(fixturePaint);
  scene.add(guide, buildings, details);
  bossScenery.push(buildings, details);
  // Phaser supplies the rewards and open state, including mainland boxes absent from the walk demo.
  const boxes =
    cave ??
    (!town
      ? mountChests(
          scene,
          source.objects
            .filter((o) => o.type === 'chest' || o.type === 'specialty')
            .map((o) => ({ id: o.name, x: o.x / source.tileSize, z: o.y / source.tileSize })),
          refreshShadows,
          height,
          landmarks,
        )
      : undefined);
  if (boxes) bossProps.push(...boxes.chestBounds);
  yield;
  const hero = addFieldHero(scene, appearance);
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
  surfaceDetail(groundMaterial, focus, grain, !cave, !!cave);
  if (cave) surfaceDetail(cave.stone, focus, grain, false, true);
  const streets = town ? townRoadMask(town) : undefined;
  if (townBuildings) {
    const paint = new T.MeshLambertMaterial();
    surfaceDetail(paint, focus, grain, true, false, streets);
    // Keep houses in the same obstacle group for resident placement.
    buildings.add(townBuildings.finish(paint));
  }
  surfaceDetail(terrainPaint, focus, grain);
  surfaceDetail(fixturePaint, focus, grain, false);

  const contact = new T.Mesh(
    new T.CircleGeometry(0.36, 28),
    new T.MeshBasicMaterial({ color: 0x3c1709, transparent: true, opacity: 0.22, depthWrite: false }),
  );
  contact.rotation.x = -Math.PI / 2;
  scene.add(contact);
  function resize() {
    refreshShadows();
    // A prepared map must not overwrite the visible map before its first frame.
    if ('__nq' in window) {
      if (vegetation) Object.assign(canvas, { landmarkBounds: landmarks, fieldVegetation: vegetation });
      else {
        Reflect.deleteProperty(canvas, 'fieldVegetation');
        Reflect.deleteProperty(canvas, 'landmarkBounds');
      }
    }
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    const ratio = w / h;
    const span = cave
      ? T.MathUtils.clamp(13.1 / ratio, 7.35, 10.5)
      : T.MathUtils.clamp(17.6 / ratio, 9.4, 12.4);
    // Preserve the original framing at Haru's position while showing the sides
    // of buildings near the edges. The camera still follows the four grid axes.
    camera.aspect = ratio;
    camera.fov = T.MathUtils.radToDeg(2 * Math.atan(span / (2 * Math.hypot(17, 18))));
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(1.5, devicePixelRatio, Math.sqrt(draw.maxPixels / (w * h))));
    renderer.setSize(w, h, false);
  }
  let width = 0;
  let viewportHeight = 0;
  let last = performance.now();
  const target = new T.Vector3(start.x, height(start.x, start.z) + 1.15, start.z);
  let snapToPlayer = !!town || !!dungeon || source !== field;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let lastView = '';
  let overhead = 0;
  function frame(now: number, pose: FieldPose, advance?: (delta: number) => FieldPose) {
    if (document.hidden || !canvas.clientWidth || !canvas.clientHeight) return;
    const resized = canvas.clientWidth !== width || canvas.clientHeight !== viewportHeight;
    if (resized) {
      width = canvas.clientWidth;
      viewportHeight = canvas.clientHeight;
      resize();
    }
    const delta = T.MathUtils.clamp(now - last, 0, 64);
    last = now;
    orbit.advance(reduced.matches ? 500 : delta);
    const view = orbit.turning ? 'turning' : String(((orbit.turns % 4) + 4) % 4);
    if (orbit.turning || view !== lastView) {
      canvas.dataset.view = view;
      lastView = view;
    }
    const { x, y: baseY, z, facing, phase, moving } = advance?.(delta) ?? pose;
    let y = baseY;
    for (const {
      site: [cx, cz, vertical],
      heights,
    } of decks) {
      const along = vertical ? z - cz : x - cx,
        across = Math.abs(vertical ? x - cx : z - cz);
      if (Math.abs(along) > 2 || across >= 1) continue;
      const n = (along + 2) * 16,
        i = Math.min(63, Math.floor(n));
      y += T.MathUtils.lerp(heights[i]!, heights[i + 1]!, n - i) * (1 - across);
      break;
    }
    if (snapToPlayer || Math.abs(x - sun.target.position.x) > 4 || Math.abs(z - sun.target.position.z) > 4) {
      sun.target.position.set(Math.round(x), 0, Math.round(z));
      sun.position.copy(sun.target.position).add(lightOffset);
      renderer.shadowMap.needsUpdate = true;
    }
    const haru = hero.current;
    haru.root.position.set(x, y, z);
    contact.position.set(x, y + 0.025, z);
    haru.animate(now / 1000, phase, moving, typeof facing === 'number' ? facing : angles[facing]);
    updateWater?.(now / 1000);
    cave?.animate(reduced.matches ? 0 : now / 1000, orbit.angle, x, z);

    if (boxes) {
      const overlap = boxes.chestOverlap(x, z, orbit.angle);
      overhead =
        snapToPlayer || reduced.matches ? overlap : T.MathUtils.damp(overhead, overlap, 11, delta / 1000);
    }
    if (snapToPlayer) {
      target.set(x, y + 1.15, z);
      snapToPlayer = false;
    }
    const follow = reduced.matches ? 1 : 1 - Math.exp(-delta * 0.014);
    target.x += (x - target.x) * follow;
    target.z += (z - target.z) * follow;
    target.y = T.MathUtils.damp(target.y, y + 1.15, 9, delta / 1000);
    const reach = 17 - 8.6 * overhead;
    const altitude = overhead ? Math.sqrt(17 ** 2 + 18 ** 2 - reach ** 2) : 18;
    camera.position.set(reach * Math.sin(orbit.angle), altitude, reach * Math.cos(orbit.angle)).add(target);
    camera.lookAt(target);
    camera.updateMatrixWorld();
    focus.set(x, y + 0.94, z).applyMatrix4(camera.matrixWorldInverse);
    return draw.render(scene, camera, now, moving || orbit.turning, resized);
  }
  function disposeScene() {
    hero.dispose();
    if (!town && !dungeon) {
      Reflect.deleteProperty(canvas, 'fieldVegetation');
      Reflect.deleteProperty(canvas, 'landmarkBounds');
    }
    scene.traverse((object) => {
      if (object instanceof T.InstancedMesh) object.dispose();
      if (object instanceof T.Mesh) {
        object.geometry.dispose();
        for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
          if ('map' in material && material.map instanceof T.Texture) material.map.dispose();
          material.dispose();
        }
      }
    });
    streets?.dispose();
    grain.dispose();
    sun.shadow.dispose();
    draw.dispose();
  }
  function dispose() {
    disposeScene();
    renderer.dispose();
    renderer.forceContextLoss();
  }
  function refreshShadows() {
    renderer.shadowMap.needsUpdate = true;
  }
  return {
    frame,
    disposeScene,
    refocus() {
      snapToPlayer = true;
      width = 0;
      lastView = '';
    },
    dungeon: cave,
    bossScenery,
    bossProps,
    placeResident: town ? residentPlacement(buildings) : undefined,
    boxes,
    height,
    guide,
    scene,
    dispose,
    refreshShadows,
    setAppearance: hero.setAppearance,
    animate: renderer.setAnimationLoop.bind(renderer),
  };
}
