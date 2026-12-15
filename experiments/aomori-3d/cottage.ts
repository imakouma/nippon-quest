import * as THREE from 'three';

/** Three roofs and a central doorway, matching the field's 32 px town marker. */
export function createCottage(): THREE.Group {
  const cottage = new THREE.Group();
  const wood = 0x894329;
  const beam = 0x603425;
  const honey = 0xc57b40;
  const plaster = 0xfff0cc;
  const materials = new Map<number, THREE.MeshLambertMaterial>();
  const cube = new THREE.BoxGeometry();
  const sphere = new THREE.SphereGeometry(0.5, 10, 7);
  const rod = new THREE.CylinderGeometry(0.5, 0.5, 1, 12);

  function part(
    geometry: THREE.BufferGeometry,
    color: number,
    x: number,
    y: number,
    z: number,
    width = 1,
    height = 1,
    depth = 1,
  ) {
    let material = materials.get(color);
    if (!material) {
      material = new THREE.MeshLambertMaterial({ color });
      materials.set(color, material);
    }
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.scale.set(width, height, depth);
    mesh.receiveShadow = mesh.castShadow = true;
    cottage.add(mesh);
    return mesh;
  }

  // The lower side houses tuck into the central house, with their own eaves and windows.
  for (const side of [-1, 1]) {
    const x = side * 1.67;
    const eave = side < 0 ? 0x293e6a : 0x90342d;
    const roof = side < 0 ? 0x448ad2 : 0xe24e43;
    part(cube, plaster, x, 0.7, -0.08, 1.58, 1.4, 1.82);
    part(cube, 0xc69d79, x, 0.16, -0.08, 1.62, 0.32, 1.88);
    part(cube, wood, side * 2.41, 0.77, 0.8, 0.12, 1.32, 0.12);
    for (const face of [-1, 1]) {
      part(cube, eave, x, 1.53, face * 0.52 - 0.08, 1.84, 0.16, 1.22).rotation.x = face * 0.49;
      for (let column = -3; column <= 3; column++)
        part(cube, roof, x + column * 0.254, 1.625, face * 0.55 - 0.08, 0.244, 0.12, 1.21).rotation.x =
          face * 0.49;
    }
    part(rod, eave, x, 1.95, -0.08, 0.19, 1.84, 0.19).rotation.z = Math.PI / 2;
    const pane = side * 2.04;
    part(cube, beam, pane, 0.78, 0.85, 0.5, 0.67, 0.09);
    part(cube, 0x7ac8e5, pane, 0.78, 0.91, 0.39, 0.53, 0.05);
    part(cube, wood, pane, 0.78, 0.95, 0.05, 0.55, 0.03);
    part(cube, wood, pane, 0.78, 0.95, 0.45, 0.05, 0.04);
  }
  part(cube, 0x8d7160, 0, 0.12, 0, 3.24, 0.24, 2.25);
  part(cube, plaster, 0, 1, 0, 3.1, 1.65, 2.12);
  part(cube, wood, 0, 0.29, 0, 3.18, 0.17, 2.18);
  part(cube, beam, 0, 1.7, 0, 3.41, 0.19, 2.32);
  const gable = new THREE.Shape();
  gable.moveTo(-1.08, 1.76);
  gable.lineTo(0, 2.63);
  gable.lineTo(1.08, 1.76);
  const attic = new THREE.ExtrudeGeometry(gable, { depth: 3.1, bevelEnabled: false });
  part(attic, plaster, 1.55, 0, 0).rotation.y = -Math.PI / 2;
  for (const side of [-1, 1]) {
    part(cube, wood, side * 1.55, 1.39, 0, 0.13, 2.24, 0.14);
    for (const z of [-1.04, 1.04]) {
      part(cube, wood, side * 1.53, 1, z, 0.16, 1.64, 0.16);
    }
    for (const z of [-0.7, 0.7]) {
      part(cube, honey, side * 1.55, 1, z, 0.07, 1.34, 0.07);
    }
  }

  // The rolled tile edge and the overlap between courses catch light from above.
  const profile = new THREE.Shape();
  profile.moveTo(-0.151, -0.04);
  profile.lineTo(-0.151, 0.01);
  profile.quadraticCurveTo(-0.116, 0.094, -0.066, 0.04);
  profile.quadraticCurveTo(0.01, -0.008, 0.151, 0.032);
  profile.lineTo(0.151, -0.04);
  const tile = new THREE.ExtrudeGeometry(profile, {
    depth: 0.398,
    curveSegments: 3,
    bevelEnabled: false,
  });
  tile.translate(0, 0, -0.199);
  const pitch = Math.atan2(0.92, 1.4);
  const ridge = 2.7;
  const rowDepth = Math.hypot(1.4, 0.92) / 5;
  const colors = [0xcc4831, 0xe8623e, 0xe05432, 0xda4e30, 0xef6844];
  for (const side of [-1, 1]) {
    part(cube, beam, 0, 2.18, side * 0.69, 3.76, 0.16, 1.71).rotation.x = side * pitch;
    for (let row = 0; row < 5; row++) {
      const distance = (row + 0.5) * rowDepth;
      const z = side * distance * Math.cos(pitch);
      const y = ridge + 0.055 - distance * Math.sin(pitch);
      for (let column = 0; column < 12; column++) {
        const color = colors[(row * 3 + column * 2 + Math.floor(column / 3)) % colors.length]!;
        part(tile, color, (column - 5.5) * 0.3, y, z).rotation.x = side * (pitch - 0.12);
      }
    }
    for (const x of [-1.81, 1.81]) {
      part(cube, 0x9e3226, x, 2.27, side * 0.7, 0.13, 0.17, 1.78).rotation.x = side * pitch;
    }
    part(cube, 0xab3926, 0, 1.76, side * 1.395, 3.76, 0.095, 0.095);
    part(rod, 0x222e52, side * 1.84, 2.76, 0, 0.32, 0.12, 0.32).rotation.z = Math.PI / 2;
    part(rod, honey, side * 1.906, 2.76, 0, 0.16, 0.02, 0.16).rotation.z = Math.PI / 2;
  }
  part(rod, 0x26365e, 0, 2.74, 0, 0.26, 3.65, 0.26).rotation.z = Math.PI / 2;

  // Dark timber and a brass handle distinguish the single walkable entrance.
  part(cube, beam, 0, 0.87, 1.115, 0.93, 1.51, 0.12);
  for (let i = -3; i <= 3; i++) {
    part(cube, i % 2 === 0 ? 0x7e4527 : 0x8f512f, i * 0.106, 0.81, 1.18, 0.1, 1.29, 0.05);
  }
  part(cube, wood, 0, 0.38, 1.212, 0.78, 0.09, 0.05);
  part(sphere, 0xffd23f, 0.24, 0.81, 1.23, 0.13, 0.13, 0.1);
  part(cube, 0xd9b58a, 0, 0.093, 1.26, 1.07, 0.186, 0.39);
  for (const side of [-1, 1]) {
    const x = side * 1.01;
    part(cube, 0x273d60, x, 1.01, 1.084, 0.72, 0.72, 0.11);
    part(cube, 0x79c7ed, x, 1.01, 1.146, 0.595, 0.595, 0.035);
    part(cube, honey, x, 1.01, 1.18, 0.052, 0.6, 0.04);
    part(cube, honey, x, 1.01, 1.18, 0.6, 0.052, 0.04);
    part(cube, wood, x, 0.55, 1.205, 0.73, 0.2, 0.31);
    part(cube, honey, x, 0.64, 1.206, 0.79, 0.064, 0.36);
    for (let i = -1; i <= 1; i++) {
      part(sphere, 0x599242, x + i * 0.21, 0.69, 1.24, 0.28, 0.21, 0.27);
      part(sphere, i === 0 ? 0xffbd2a : 0xff6852, x + i * 0.21, 0.755, 1.31, 0.133, 0.128, 0.13);
    }
    const post = side * 1.52;
    part(cube, beam, post, 1.52, 1.255, 0.074, 0.1, 0.41);
    part(sphere, 0xffb438, post, 1.259, 1.41, 0.254, 0.392, 0.254);
    for (const y of [1.08, 1.442]) {
      part(rod, beam, post, y, 1.41, 0.159, 0.068, 0.159);
    }
  }
  return cottage;
}
