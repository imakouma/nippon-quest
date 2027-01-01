import * as T from 'three';

export function festivalLanterns() {
  const lamps: T.Group[] = [];
  const root = new T.Group();
  root.name = 'festival-lanterns';
  const wood = new T.MeshLambertMaterial({ color: 0x522925 });
  const brass = new T.MeshLambertMaterial({ color: 0xf6b94b });
  const red = new T.MeshBasicMaterial({ color: 0xff6135 });
  const paper = new T.MeshBasicMaterial({ color: 0xffdf91 });
  const body = new T.SphereGeometry(0.28, 16, 10);
  const rim = new T.CylinderGeometry(0.16, 0.16, 0.085, 12);
  const post = new T.CylinderGeometry(0.045, 0.065, 2.5, 8);
  for (const side of [-1, 1]) {
    const pole = new T.Group();
    pole.position.set(2.75 * side, 0, -0.94);
    root.add(pole);
    pole.add(new T.Mesh(post, wood));
    pole.children[0]!.position.y = 1.22;
    const bar = new T.Mesh(post, wood);
    bar.rotation.z = Math.PI / 2;
    bar.scale.y = 0.32;
    bar.position.set(-0.21 * side, 2.39, 0);
    pole.add(bar);
    const lamp = new T.Group();
    lamp.position.set(-0.45 * side, 1.91, 0);
    pole.add(lamp);
    lamps.push(lamp);
    const shell = new T.Mesh(body, red);
    shell.scale.y = 1.47;
    lamp.add(shell);
    for (const sign of [-1, 1]) {
      const cap = new T.Mesh(rim, wood);
      cap.position.y = sign * 0.377;
      lamp.add(cap);
    }
    for (let i = -2; i <= 2; i++) {
      const band = new T.Mesh(rim, i === 0 ? paper : brass);
      const r = 1.78 * Math.sqrt(1 - (i * 0.31) ** 2);
      band.scale.set(r, i === 0 ? 1.45 : 0.22, r);
      band.position.y = i * 0.125;
      lamp.add(band);
    }
    lamp.add(new T.PointLight(0xff973f, 7, 5.4, 1.7));
  }
  return {
    root,
    animate(seconds: number) {
      lamps.forEach((lamp, i) => {
        lamp.rotation.z = Math.sin(seconds * 1.6 + i) * 0.045;
      });
    },
  };
}
