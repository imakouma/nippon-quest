import * as T from 'three';

// The same sun azimuth lights the sky and reflects across the rippling water.
const atmosphere = `
  uniform float seconds;
  uniform vec2 resolution;
  // Match the original 960x540 composition at the centre of every viewport.
  vec2 frame() {
    return (gl_FragCoord.xy - .5 * resolution) / (resolution.x * vec2(1., .5625)) + .5;
  }
  float hash(vec2 p) {
    vec3 t = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
    t += dot(t, t.yzx + 33.33);
    return fract((t.x + t.y) * t.z);
  }
  float noise(vec2 p) {
    vec2 i = floor(p), t = fract(p);
    t = t*t*(3.0 - 2.0*t);
    return mix(mix(hash(i), hash(i + vec2(1,0)), t.x),
               mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), t.x), t.y);
  }
  const vec2 sun = vec2(.77, .435);
`;

export function morningSea(scene: T.Scene) {
  const time = { value: 0 };
  const resolution = { value: new T.Vector2(960, 540) };
  const sky = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms: { seconds: time, resolution },
      depthWrite: false,
      vertexShader: `void main() {
        gl_Position = vec4(position.xy, 1., 1.);
      }`,
      fragmentShader:
        atmosphere +
        `
      void main() {
        vec2 v = frame(), p = (v - sun) * vec2(1.778, 1.);
        float d = length(p);
        vec3 tint = mix(vec3(1.,.675,.474),vec3(.769,.385,.55),smoothstep(.39,.61,v.y));
        tint = mix(tint,vec3(.275,.254,.541),smoothstep(.51,.81,v.y));
        tint = mix(tint,vec3(.04,.084,.234),smoothstep(.68,1.04,v.y));
        vec2 clouds = vec2(v.x*6.+seconds*.017,v.y*34.);
        float wisps = noise(clouds) * .64 + noise(clouds*2.5)*.36;
        tint += vec3(.21,.135,.115) * smoothstep(.55,.74,wisps) * (1.-smoothstep(.55,.93,v.y));
        tint += vec3(.54,.39,.2) * exp(-d*5.7);
        tint += vec3(.6,.52,.25) * exp(-abs(d-.058)*39.);
        tint = mix(tint,vec3(1.,.996,.81),1.-smoothstep(.054,.057,d));
        vec2 grid = v*vec2(38.,22.);
        float h = hash(floor(grid));
        float star = (1.-smoothstep(.012,.058,length(fract(grid)-.5))) * step(.84,h);
        tint += star*smoothstep(.64,.91,v.y)*(.64+.31*sin(seconds*1.8+56.*h));
        gl_FragColor = vec4(tint, 1.);
      }`,
    }),
  );
  sky.frustumCulled = false;
  sky.renderOrder = -2;
  const waves = new T.Mesh(
    new T.PlaneGeometry(355, 224),
    new T.ShaderMaterial({
      uniforms: { seconds: time, resolution },
      vertexShader: `varying vec3 world;
      void main() {
        world = (modelMatrix*vec4(position,1.)).xyz;
        gl_Position = projectionMatrix * viewMatrix * vec4(world,1.);
      }`,
      fragmentShader:
        atmosphere +
        `
      varying vec3 world;
      void main() {
        vec2 v = frame();
        vec2 p = world.xz * vec2(.4,1.92);
        float ripples = noise(p + vec2(seconds*.16, seconds*.49));
        float foam = noise(p*1.6 + vec2(-seconds*.2, seconds*.7));
        float depth = smoothstep(.0,.41,v.y);
        vec3 water = mix(vec3(.033,.157,.332),vec3(.349,.375,.612),depth);
        water = mix(water, vec3(.95,.53,.48), smoothstep(.315,.40,v.y));
        water += vec3(.18,.196,.24)*(ripples-.48);
        float band = abs(v.x-sun.x + .015*(foam-.5) + .035*(ripples-.5));
        float gloss = 1.-smoothstep(.0,.088+.13*(1.-depth),band);
        water = mix(water,vec3(1.,.742,.492),gloss*(.28+depth*.46));
        water += smoothstep(.70,.76,foam)*vec3(.33,.26,.21)*(.58+gloss);
        water += vec3(.75,.6,.33)*smoothstep(.71,.84,gloss*.54 + ripples*.65);
        gl_FragColor = vec4(water,1.);
      }`,
    }),
  );
  waves.rotation.x = -Math.PI / 2;
  waves.position.set(0, -5, -95);
  scene.add(sky, waves);
  return {
    time,
    resolution,
    dispose() {
      for (const mesh of [sky, waves]) {
        mesh.material.dispose();
        mesh.geometry.dispose();
      }
    },
  };
}
