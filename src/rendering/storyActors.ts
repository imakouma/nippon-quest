import * as T from 'three';
import { createTownResident } from '../../experiments/aomori-3d/townResident';
import { createFieldBoss, animateFieldBoss } from './aomoriAvatar/fieldBoss';
import { disposeStoryObjects } from './storyShapes';
import type { StoryShot } from './storyShots';

/** Use the field residents and the actual battle meshes, not a cast baked into a picture. */
export function storyActors(shot: StoryShot) {
  const root = new T.Group();
  const poses: ((seconds: number, reduced: boolean, reading: boolean) => void)[] = [];
  const { hero, guest, resident, partner, recruit, third, id } = shot;
  const shadow = new T.CircleGeometry(1, 24);
  const shade = new T.MeshBasicMaterial({
    color: 0x392530,
    transparent: true,
    opacity: 0.26,
    depthWrite: false,
  });
  function contact(x: number, z: number, r: number) {
    const disk = new T.Mesh(shadow, shade);
    disk.scale.set(r, 0.59 * r, 1);
    disk.rotation.x = -Math.PI / 2;
    disk.position.set(x, 0.058, z);
    root.add(disk);
  }
  function human(role: string, x: number, z: number, h: number) {
    const actor = createTownResident(role);
    actor.animate(0, 0, false);
    const bounds = new T.Box3().setFromObject(actor.root);
    actor.root.scale.multiplyScalar(h / (bounds.max.y - bounds.min.y));
    actor.root.position.set(x, 0.045, z);
    actor.root.rotation.y = x < 0 ? 0.48 : -0.49;
    root.add(actor.root);
    const home = actor.root.rotation.y;
    poses.push((t, reduced, reading) => {
      const speaks = reading && role === 'story-shiori';
      actor.animate(t, 0, false, speaks ? -0.16 : home, reduced, speaks);
    });
  }
  function creature(key: string, x: number, z: number, h: number) {
    const mesh = createFieldBoss(key);
    if (!mesh) throw new Error('Missing story actor: ' + key);
    mesh.geometry.computeBoundingBox();
    const box = mesh.geometry.boundingBox!;
    const size = box.getSize(new T.Vector3());
    const scale = Math.min(h / size.y, (h * 1.3) / size.x, (h * 1.4) / size.z);
    mesh.scale.setScalar(scale);
    mesh.position.set(x, 0.055 - box.min.y * scale, z);
    mesh.rotation.y = x < 0 ? 0.39 : -0.43;
    mesh.name = key;
    root.add(mesh);
    contact(x, z, Math.min(size.x * scale * 0.45, 0.65));
    poses.push((t, reduced) => animateFieldBoss(mesh, t * 1000, 0, undefined, reduced));
  }
  const plaza = id === 23 || id === 5;
  const challenge = [6, 8, 24].includes(id);
  if (hero) contact(-1.23, 0, 0.46);
  if (id === 16) human('story-child', 1.24, 0.01, 1.47);
  if (resident) {
    const x =
      shot.journey?.kind === 'ending'
        ? 2.03
        : !hero && (guest || id === 16)
          ? -1.28
          : plaza
            ? 1.36
            : guest
              ? 1.83
              : 1.27;
    human(
      resident,
      x,
      shot.journey?.kind === 'ending' ? -0.28 : guest || plaza ? -0.69 : 0.03,
      resident === 'story-child' ? 1.42 : hero ? 1.95 : 1.87,
    );
  }
  if (plaza) {
    human(id === 5 ? 'story-shiori' : 'story-kanae', 0.01, -0.65, 1.92);
    if (id === 23) human('story-shiori', -2.22, -0.56, 1.68);
  }
  if (partner) creature(partner, id === 22 ? 1.1 : -0.59, 0.52, id === 22 ? 1.38 : 0.96);
  if (guest)
    creature(
      guest,
      challenge ? 1.11 : plaza ? 0.29 : shot.journey?.kind === 'ending' ? 0.48 : 1.2,
      challenge || plaza ? 0.45 : shot.journey?.kind === 'ending' ? -0.21 : 0.07,
      challenge || plaza ? 1.08 : shot.journey?.kind === 'ending' ? 1.32 : 1.84,
    );
  if (third) creature(third, 1.38, 0.52, 0.94);
  if (recruit) creature(recruit, 0.24, 0.65, 1);
  if (shot.location === 'festival' && id !== 87) {
    const float = createFieldBoss('aomori-nebuta-musha');
    if (float) {
      float.scale.setScalar(1.35);
      float.position.set(-1.28, 0.57, -3.52);
      float.rotation.y = 0.18;
      root.add(float);
    }
  }
  return {
    root,
    animate: (t: number, reduced: boolean, reading = false) =>
      poses.forEach((pose) => pose(t, reduced, reading)),
    dispose: () => disposeStoryObjects(root),
  };
}
