import * as T from 'three';
import type { Scenery } from '../scenery';

// Hardware instancing shares the same vertex-colour material as the cliff faces.
function solid(g: T.BufferGeometry) {
  const white = new Float32Array(3 * g.getAttribute('position').count).fill(1);
  g.setAttribute('color', new T.BufferAttribute(white, 3));
  return g;
}

export function cavernProps(rocks: Scenery) {
  const pebble = solid(new T.DodecahedronGeometry(0.5));
  const spike = solid(new T.ConeGeometry(0.5, 1, 6).toNonIndexed());
  spike.computeVertexNormals();
  const shaft = solid(new T.CylinderGeometry(0.5, 0.5, 1, 8).toNonIndexed());
  shaft.computeVertexNormals();
  const block = solid(new T.BoxGeometry());
  const lights = new T.Group();
  const spark = new T.OctahedronGeometry(0.5);
  const gold = new T.MeshLambertMaterial({ color: 0xffdf6a, emissive: 0xff9024, emissiveIntensity: 0.61 });
  const mist = new T.MeshBasicMaterial({ color: 0xabffff });
  const waves = new T.RingGeometry(0.43, 0.48, 20).rotateX(-Math.PI / 2);
  const motion: ((t: number) => void)[] = [];
  const torches: { x: number; z: number }[] = [];
  const bright = (g: T.BufferGeometry, m: T.Material, x: number, y: number, z: number) => {
    const part = new T.Mesh(g, m);
    part.position.set(x, y, z);
    lights.add(part);
    return part;
  };
  function add(gid: number, x: number, z: number) {
    switch (gid) {
      case 54: {
        // The torches are mounted on the south face of a wall, never on the path.
        rocks.put(block, 0x303449, x, 0.49, z + 0.53, 0.19, 0.26, 0.11);
        rocks.put(shaft, 0x9d5c32, x, 0.67, z + 0.61, 0.1, 0.48, 0.1, 0, 0, 0.42);
        rocks.put(shaft, 0xd99c45, x, 0.86, z + 0.69, 0.24, 0.12, 0.24);
        rocks.put(spike, 0xff742e, x, 1.02, z + 0.69, 0.26, 0.33, 0.26);
        const flame = bright(spark, gold, x, 1.05, z + 0.719);
        torches.push({ x, z });
        motion.push((t) => {
          const v = Math.sin(t * 8.6 + x + z);
          flame.scale.set(0.188, 0.37 + 0.062 * v, 0.19);
          flame.rotation.z = 0.18 * v;
        });
        break;
      }
      case 55: {
        // Three violet prisms on the same footprint as the ice crystal tile.
        rocks.put(pebble, 0x58569c, x, 0.08, z, 0.91, 0.3, 0.75);
        for (const side of [-1, 0, 1]) {
          const h = side === 0 ? 0.96 : 0.57 + 0.08 * side;
          const angle = -side * 0.28;
          const px = x + side * 0.265;
          rocks.put(shaft, side === 0 ? 0x8867ec : 0x6976d8, px, 0.12 + h * 0.5, z, 0.243, h, 0.25, angle);
          rocks.put(
            spike,
            0xb6a6ff,
            px - side * 0.01 + Math.sin(-angle) * (0.11 + h * 0.5),
            0.21 + h * 0.97,
            z,
            0.245,
            0.24,
            0.25,
            angle,
          );
        }
        const flash = bright(spark, mist, x, 1.25, z);
        motion.push((t) => flash.scale.setScalar(0.051 + 0.102 * Math.sin(t * 1.85 + x) ** 8));
        break;
      }
      case 56:
      case 268: {
        const spray = gid === 268;
        rocks.put(pebble, spray ? 0x314f6a : 0x707993, x, 0.28, z, 1.04, spray ? 0.64 : 1.02, 0.99, 0.15, x);
        rocks.put(pebble, spray ? 0x559795 : 0x939baf, x - 0.22, 0.165, z + 0.19, 0.52, 0.6, 0.43, 0.42, 0.1);
        rocks.put(pebble, 0x45496a, x + 0.27, 0.12, z + 0.21, 0.38, 0.36, 0.43, 0.15, z);
        if (spray)
          for (let n = 0; n < 5; n++) {
            const drop = bright(spark, mist, x, 0.6, z);
            motion.push((t) => {
              const u = (t * 0.92 + n * 0.2 + 0.17 * x) % 1;
              drop.position.set(
                x + 0.39 * u * Math.sin(n * 2.4),
                0.47 + 2.12 * u * (1 - u),
                z + 0.39 * u * Math.cos(n * 2.4),
              );
              drop.scale.set(0.092, 0.084 + 0.14 * Math.abs(2 * u - 1), 0.095);
            });
          }
        break;
      }
      case 57:
        rocks.put(spike, 0x727b9e, x, 0.69, z, 0.82, 1.44, 0.75);
        rocks.put(spike, 0xb2deeb, x, 1.12, z, 0.369, 0.63, 0.345);
        rocks.put(spike, 0x8ea4bf, x + 0.225, 0.26, z + 0.18, 0.44, 0.62, 0.41, -0.25);
        break;
      case 58: {
        // A blocked pool has a raised rim and concentric blue depths, distinct from wet flags.
        rocks.put(shaft, 0x232947, x, 0.012, z, 1.02, 0.086, 1.02);
        rocks.put(shaft, 0x37b7df, x, 0.046, z, 0.92, 0.038, 0.92);
        rocks.put(shaft, 0x187cc1, x, 0.058, z, 0.76, 0.021, 0.76);
        rocks.put(shaft, 0x26559c, x, 0.061, z, 0.54, 0.023, 0.54);
        const ripple = bright(waves, mist, x, 0.08, z);
        motion.push((t) => ripple.scale.setScalar(0.37 + 0.175 * Math.sin(2.75 * t + x)));
        break;
      }
      case 59: {
        // Stepped pale stone altar with its floating golden offering.
        rocks.put(block, 0x555577, x, 0.086, z, 1, 0.17, 0.88);
        rocks.put(block, 0xaaaec6, x, 0.266, z, 0.824, 0.245, 0.684);
        rocks.put(block, 0xe8b953, x, 0.28, z + 0.337, 0.55, 0.055, 0.039);
        rocks.put(block, 0xe7e9ed, x, 0.444, z, 0.974, 0.141, 0.823);
        rocks.put(shaft, 0x8a5532, x, 0.55, z, 0.56, 0.086, 0.56);
        rocks.put(shaft, 0xffc457, x, 0.604, z, 0.489, 0.072, 0.489);
        const relic = bright(spark, gold, x, 0.96, z);
        relic.scale.set(0.39, 0.513, 0.39);
        motion.push((t) => {
          relic.rotation.y = t * 0.69;
          relic.position.y = 1 + 0.064 * Math.sin(t * 2.6);
        });
        break;
      }
      case 269: {
        // Kelp fronds and a fluted shell.
        rocks.put(pebble, 0x24495e, x, 0.065, z, 0.97, 0.36, 0.91);
        for (const s of [-1, 0, 1]) {
          const u = x - 0.09 + 0.19 * s;
          rocks.put(pebble, 0x16836c, u, 0.36, z - 0.06, 0.205, 0.69, 0.13, -s * 0.34);
          rocks.put(
            pebble,
            0x67c967,
            u + s * 0.115,
            0.63 - 0.15 * Math.abs(s),
            z - 0.05,
            0.179,
            0.573,
            0.142,
            0.24 * s,
          );
        }
        for (let i = -3; i <= 3; i++)
          rocks.put(
            pebble,
            i % 2 ? 0xffcbaf : 0xfff5d7,
            x + 0.18 + 0.05 * i,
            0.22 - 0.006 * i * i,
            z + 0.26,
            0.099,
            0.32,
            0.15,
            -0.27 * i,
            0,
            -0.55,
          );
        break;
      }
    }
  }
  function finish() {
    return {
      lights,
      torches,
      animate(t: number) {
        for (const move of motion) move(t);
      },
    };
  }
  return { pebble, spike, shaft, block, add, finish };
}
