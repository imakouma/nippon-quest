import * as T from 'three';
import { field } from './field';

// A four-tile falloff around the actual coastline, including small inlets and islands.
// Each texel measures the distance to the nearest land square, not its centre.
function coastMap({ fieldWidth, fieldHeight, tileAt }: typeof field) {
  const density = Math.min(6, Math.floor(4096 / Math.max(fieldWidth, fieldHeight)));
  const width = fieldWidth * density;
  const depth = fieldHeight * density;
  const distances = new Uint8Array(width * depth).fill(255);
  for (let z = 0; z < fieldHeight; z++) {
    for (let x = 0; x < fieldWidth; x++) {
      if (tileAt(x, z) === 3) continue;
      if (![tileAt(x - 1, z), tileAt(x + 1, z), tileAt(x, z - 1), tileAt(x, z + 1)].includes(3)) continue;
      for (let j = Math.max(0, z - 4) * density; j < Math.min(fieldHeight, z + 5) * density; j++) {
        const dz = Math.max(0, Math.abs((j + 0.5) / density - z - 0.5) - 0.5);
        for (let i = Math.max(0, x - 4) * density; i < Math.min(fieldWidth, x + 5) * density; i++) {
          const dx = Math.max(0, Math.abs((i + 0.5) / density - x - 0.5) - 0.5);
          const index = j * width + i;
          distances[index] = Math.min(
            distances[index]!,
            Math.round((Math.sqrt(dx * dx + dz * dz) * 255) / 4),
          );
        }
      }
    }
  }
  const map = new T.DataTexture(distances, width, depth, T.RedFormat);
  map.minFilter = map.magFilter = T.LinearFilter;
  map.needsUpdate = true;
  return map;
}

export function buildFieldRiver(source = field) {
  return buildRiver(coastMap(source), source.fieldWidth, source.fieldHeight, 0, source.id);
}

export function buildRiver(
  coast = coastMap(field),
  width = field.fieldWidth,
  depth = field.fieldHeight,
  margin = 0,
  regionId = field.id,
) {
  const group = new T.Group();
  const time = { value: 0 };
  const water = new T.MeshLambertMaterial();
  const reef = regionId.startsWith('okinawa') || regionId === 'kagoshima-enclave';
  water.addEventListener('dispose', () => coast.dispose());
  // The waves drift in world space. Only their highlights move, so the map's
  // underwater boundary stays fixed while the camera turns or the player walks.
  water.onBeforeCompile = (shader) => {
    shader.uniforms.tide = time;
    shader.uniforms.reef = { value: reef ? 1 : 0 };
    shader.uniforms.coast = { value: coast };
    shader.uniforms.fieldSize = { value: new T.Vector3(width, depth, margin) };
    shader.vertexShader =
      'varying vec2 sea;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
      sea = (modelMatrix * vec4(position, 1.)).xz + 0.5;`,
      );
    shader.fragmentShader =
      `
      varying vec2 sea;
      uniform float tide;
      uniform float reef;
      uniform sampler2D coast;
      uniform vec3 fieldSize;
    ` +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
      #include <color_fragment>
      vec2 p = sea;
      float d = texture2D(coast, (p + fieldSize.z) / fieldSize.xy).r * 4.;
      float drift = sin(p.x * 3.1 + p.y * 2.8 + tide * 1.4) * 0.059
                  + sin(p.y * 5.9 - p.x * 3.4 - tide) * 0.033;
      float heave = sin(p.x * 1.4 + p.y * 2.3 - tide * 0.62);
      float wave = sin(p.y * 16. + p.x * 0.7 + drift * 9. + heave * 2. - tide * 1.3);
      float swell = sin(p.x * 4. + p.y * 1.6 + tide + 1.6 * sin(p.y * 2.3 - tide * 0.7));
      vec3 shallows = vec3(0.078,0.82,0.64);
      vec3 ocean = mix(vec3(0.018,0.46,0.59), vec3(0.009,0.22,0.43), smoothstep(1.,4.,d+drift+heave*0.23));
      // Clear shallows around the Ryukyu islands. The reef stays fixed below the moving surf.
      float coral = sin(p.x * 1.4 + sin(p.y * 3.)) * cos(p.y * 1.73 + p.x * 0.6);
      float lagoon = reef * smoothstep(0.35,1.,d) * (1. - smoothstep(2.6,4.,d));
      ocean = mix(ocean, vec3(0.006,0.61,0.63), lagoon * (0.70 + 0.24 * coral));
      shallows = mix(shallows,vec3(0.27,0.94,0.82),reef);
      vec3 color = mix(shallows,ocean,smoothstep(0.1,1.6,d+drift));
      color += vec3(0.002,0.013,0.010) * (wave + swell + heave);
      float ripple = 1. - smoothstep(0.012,0.055,abs(d - 0.32 + drift - 0.10 * sin(tide * 2.)));
      float foam = 1. - smoothstep(0.015,0.146, d + drift);
      float shimmer = sin(p.x * 5.6 - p.y * 2.7 + tide * 1.27 + 2. * sin(p.y * 3.86 - tide));
      float glint = smoothstep(2.52,2.92, wave + swell + shimmer);
      diffuseColor.rgb = mix(color, vec3(0.87,1.,0.98), max(glint * 0.85,max(ripple * 0.54, foam)));
    `,
      );
  };
  const surface = new T.Mesh(new T.PlaneGeometry(width + 64, depth + 64), water);
  surface.rotation.x = -Math.PI / 2;
  surface.position.set((width - 1) / 2 - margin, -0.13, (depth - 1) / 2 - margin);
  surface.receiveShadow = true;
  group.add(surface);
  return {
    group,
    animate(seconds: number) {
      time.value = seconds;
    },
  };
}
