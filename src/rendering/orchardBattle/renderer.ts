import { createAcceleratedContext, isSoftwareRenderer, softwareFrames } from '../acceleratedCanvas';
import type { MotionFrame } from './motion';
import type { Rig } from './geometry';
import { terrainShader } from './terrainShader';
import { projectPoint, viewAxes, type View, type Model, type Vec } from './geometry';

const vertex = `#version 300 es
layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
layout(location=2) in vec3 color;
layout(location=3) in vec4 joints;
layout(location=4) in vec4 weights;
uniform mat4 bones[32];
uniform int skin;
uniform float clock, stance;
uniform int material;
mat2 turn(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
uniform vec3 eye, rightDir, upDir, forwardDir, origin, scale;
uniform vec2 lens, yaw;
uniform bool depthPass;
out vec3 rgb, N, world, lightUV;
out float distanceZ;
void main(){
  mat3 rot=mat3(yaw.x,0.,-yaw.y, 0.,1.,0., yaw.y,0.,yaw.x);
  vec3 p=position, n=normal;
  if(material==6){
    float gust=sin(p.x*1.26+p.z*.57-clock*2.63)+.4*sin(p.z*3.5-clock*4.1);
    // Grass triangles have the tip last. Keep the roots still.
    if(gl_VertexID%3==2 && color.g>color.r) p.x+=.069*gust;
    n=vec3(.04,.96,.17);
  }
  if(skin!=0) {
    mat4 pose=bones[int(joints.x)];
    if(skin==2){
      pose*=weights.x;
      if(weights.y>0.) pose+=bones[int(joints.y)]*weights.y;
      if(weights.z>0.) pose+=bones[int(joints.z)]*weights.z;
      if(weights.w>0.) pose+=bones[int(joints.w)]*weights.w;
    }
    p=(pose*vec4(p,1.)).xyz;
    n=mat3(pose)*n;
  } else if(material==2){
    float part=joints.x;
    // Right sleeve and hand move together around the shoulder when giving a command.
    if(part==9.){
      mat2 signal=turn(-.92*stance);
      p.yz=signal*(p.yz-vec2(1.53,.2))+vec2(1.53,.2);
      n.yz=signal*n.yz;
    }
    if(part==10.){
      mat2 flick=turn(.046*sin(clock*3.3)+.12*stance);
      p.yz=flick*(p.yz-vec2(2.57,.09))+vec2(2.57,.09);
      n.yz=flick*n.yz;
    }
    p.z+=stance*.13*smoothstep(.05,.85,p.y);
  }
  world=origin+rot*(p*scale);
  N=rot*normalize(n/scale);
  rgb=color;
  vec3 d=world-eye;
  distanceZ=dot(d,forwardDir);
  vec3 light=vec3(dot(world,vec3(.8,0.,.6)), dot(world,vec3(.48,.60,-.64)),
                  dot(world,vec3(.36,-.80,-.48))) / vec3(13.,13.,30.);
  lightUV=light*.5+.5;
  gl_Position=depthPass? vec4(light,1.) :
    vec4(dot(d,rightDir)*lens.x,dot(d,upDir)*lens.y,distanceZ*1.00167-.20017,distanceZ);
}`;
const fragment = (software: boolean) => `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2DShadow;
in vec3 rgb, N, world, lightUV;
in float distanceZ;
uniform vec3 eye;
uniform vec2 paw, fruit, companionOwner;
uniform float clock;
uniform int material;
uniform float glint;
uniform sampler2DShadow shadows;
out vec4 outColor;
float hash(vec2 p) {
  vec3 q = fract(p.xyx*vec3(.1031,.1030,.0973));
  q += dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float noise(vec2 p) {
  vec2 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
vec3 turf(vec2 p){
  float patchy=noise(p*.44)*.53+noise(p*1.88)*.27+noise(p*5.3)*.2;
  float grain=noise(p*vec2(19.,32.))-.5;
  float lane=7.8+2.6*sin(p.y*.257)+min(0.,p.y+6.)*.98;
  float path=1.-smoothstep(.72,1.33,abs(p.x-lane)+.41*(patchy-.5)+.31*grain);
  vec3 grass=mix(vec3(.18,.48,.29),vec3(.63,.82,.29),patchy)+.07*grain;
  grass+=vec3(.046,.041,-.008)*sin(p.x*.7+p.y*.49+noise(p*1.2)*1.7);
  vec3 soil=mix(vec3(.66,.44,.24),vec3(1.,.83,.53),patchy)+.074*grain;
  return mix(grass,soil,path);
}
${terrainShader}
vec3 cloudscape(vec3 dir){
  vec2 p=dir.xz/max(dir.y+.075,.01)*1.1;
  p.x+=clock*.007;
  float f=noise(p*.95)*.54+noise(p*2.1)*.25+noise(p*4.1)*.14+noise(p*8.3)*.07;
  vec3 sky=mix(vec3(.85,.95,1.),vec3(.12,.55,.95),smoothstep(-.045,.36,dir.y));
  return mix(sky,vec3(1.,.995,.965),smoothstep(.54,.69,f)*smoothstep(.0,.083,dir.y));
}
float shadow(){
  if(max(abs(lightUV.x-.5),abs(lightUV.y-.5))>.494)return 1.;
  float s=0.;
  for(int i=-1;i<=1;i++) for(int j=-1;j<=1;j++){
    s+=texture(shadows,lightUV+vec3(float(i)*.00087,float(j)*.00087,-.0010));
  }
  return s/9.;
}
void main(){
  if(material==5){outColor=vec4(cloudscape(normalize(world-eye)),1.);return;}
  // Keep the near side of the orchard out of the shot, but retain its cast shadows.
  if(material==0 && dot(world.xz,normalize(eye.xz))>4.82 && length(world.xz)>5.9)discard;
  vec3 n=normalize(N), l=vec3(-.36,.80,.48), v=normalize(eye-world);
  float ndl=dot(n,l);
  float shade=${software ? '1.' : 'material==3||material==4?1.:shadow()'};
  vec3 base=material==1?turf(world.xz):material==7?groundColor(world.xz,rgb):material==8?waterColor(world.xz,rgb):rgb;
  float ambient=.73+.16*n.y;
  float direct=smoothstep(-.18,.95,ndl)*(.30+.70*shade);
  vec3 light=vec3(.91,.955,1.03)*ambient+vec3(.44,.375,.255)*direct;
  float rim=pow(1.-max(0.,dot(n,v)),3.)*max(n.y+.16,0.);
  vec3 col=base*light+vec3(1.,.86,.5)*rim*.24;
  if(material==0 && rgb.g>rgb.r){
    float leaf=noise(world.xz*4.+world.y*1.8);
    col*=.78+.42*leaf;
  }
  if(material==6)col=mix(rgb*vec3(.96,1.014,.96),rgb*vec3(.5,.74,.88),1.-shade);
  if(material==1 || material==7) {
    vec2 p=world.xz;
    float contact=max(exp(-2.*dot(p-paw,p-paw)),exp(-2.3*dot(p-fruit,p-fruit)));
    contact=max(contact,exp(-2.25*dot(p-companionOwner,p-companionOwner)));
    col*=mix(vec3(.54,.68,.87),vec3(.94,.973,.99),shade)*(1.-.52*contact);
  }
  if(material==2){
    // Broad skylight and soft highlights keep the silhouettes of the sculpted locks.
    vec3 skyFill=vec3(.685,.697,.755)+.084*n.y;
    float sun=smoothstep(-.62,1.,ndl)*(.42+.58*shade);
    col=base*(skyFill+sun*vec3(.393,.35,.26))+vec3(1.,.82,.61)*rim*.17;
    col+=vec3(1.,.89,.71)*.098*pow(max(0.,dot(n,normalize(l+v))),29.)*shade;
    col=mix(col,vec3(1.,.92,.69),glint);
  }
  if(material==3){
    // An irregular snow line follows the summit, independent of the mesh grid.
    vec2 folds=world.xz*.83+world.y*vec2(.36,-.09);
    float rock=noise(folds)*.68+noise(folds*3.)*.22+noise(folds*9.)*.10;
    float snow=smoothstep(12.05,12.19,world.y+(rock-.5)*4.2+n.x*1.15);
    vec3 stone=rgb*(.71+.42*max(0.,dot(n,l))+.28*rock);
    col=mix(stone,vec3(.89,.95,1.)*(.91+.2*rock),snow);
    if(rgb.g>rgb.b) col*=.81+.31*noise(3.1*world.xz+world.y)+.18*n.y;
  }
  if(material==2 && rgb.r>.98 && rgb.g>.35 && rgb.b<.19)col+=vec3(.21,.12,.006);
  if(material==4)col=rgb*1.12;
  float mist=1.-exp(-.00062*pow(max(0.,distanceZ-8.),2.));
  outColor=vec4(mix(col,vec3(.76,.917,.995),mist*.77),1.);
}`;

export type Mesh = { vao: WebGLVertexArrayObject; count: number; pose?: Rig['pose']; blended?: boolean };
export interface Object3D {
  mesh: Mesh;
  origin: Vec;
  yaw?: number;
  scale?: Vec;
  material?: number;
  glint?: number;
  stance?: number;
  motion?: MotionFrame;
}
export function renderer(canvas: HTMLCanvasElement) {
  const gl = createAcceleratedContext(canvas, {
    alpha: true,
    antialias: true,
    premultipliedAlpha: false,
  });
  if (!gl) return;
  function shader(type: number, code: string) {
    const s = gl!.createShader(type)!;
    gl!.shaderSource(s, code);
    gl!.compileShader(s);
    if (!gl!.getShaderParameter(s, gl!.COMPILE_STATUS)) throw Error(gl!.getShaderInfoLog(s) ?? 'GLSL');
    return s;
  }
  const vs = shader(gl.VERTEX_SHADER, vertex);
  function program(fs: string) {
    const p = gl!.createProgram()!;
    gl!.attachShader(p, vs);
    gl!.attachShader(p, shader(gl!.FRAGMENT_SHADER, fs));
    gl!.linkProgram(p);
    if (!gl!.getProgramParameter(p, gl!.LINK_STATUS)) throw Error(gl!.getProgramInfoLog(p) ?? 'WebGL');
    const uniforms = new Map<string, WebGLUniformLocation | null>();
    return {
      p,
      loc(name: string) {
        if (!uniforms.has(name)) uniforms.set(name, gl!.getUniformLocation(p, name));
        return uniforms.get(name)!;
      },
    };
  }
  const software = isSoftwareRenderer(gl);
  const main = program(fragment(software));
  const passes = [main];
  const size = 1024;
  const fbo = software ? null : gl.createFramebuffer();
  // Software keeps the contact shading under each actor without a second geometry pass.
  if (fbo) {
    passes.unshift(program('#version 300 es\nvoid main(){}'));
    const map = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, map);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, size, size);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, map, 0);
    gl.drawBuffers([gl.NONE]);
    gl.readBuffer(gl.NONE);
  }
  gl.enable(gl.DEPTH_TEST);
  function upload(m: Model): Mesh {
    const vao = gl!.createVertexArray()!;
    gl!.bindVertexArray(vao);
    gl!.bindBuffer(gl!.ARRAY_BUFFER, gl!.createBuffer());
    gl!.bufferData(gl!.ARRAY_BUFFER, new Float32Array(m.vertices), gl!.STATIC_DRAW);
    for (let i = 0; i < 3; i++) {
      gl!.vertexAttribPointer(i, 3, gl!.FLOAT, false, 36, 12 * i);
      gl!.enableVertexAttribArray(i);
    }
    if (m.rig) {
      const attribute = (slot: number, data: Uint8Array, width: number, normalized: boolean) => {
        gl!.bindBuffer(gl!.ARRAY_BUFFER, gl!.createBuffer());
        gl!.bufferData(gl!.ARRAY_BUFFER, data, gl!.STATIC_DRAW);
        gl!.vertexAttribPointer(slot, width, gl!.UNSIGNED_BYTE, normalized, 0, 0);
        gl!.enableVertexAttribArray(slot);
      };
      attribute(3, m.rig.joints, m.rig.weights ? 4 : 1, false);
      if (m.rig.weights) attribute(4, m.rig.weights, 4, true);
    } else if (m.parts.length) {
      const ids = new Uint8Array(m.vertices.length / 9);
      m.parts.forEach(({ start, id }, i) => ids.fill(id, start, m.parts[i + 1]?.start));
      gl!.bindBuffer(gl!.ARRAY_BUFFER, gl!.createBuffer());
      gl!.bufferData(gl!.ARRAY_BUFFER, ids, gl!.STATIC_DRAW);
      gl!.vertexAttribPointer(3, 1, gl!.UNSIGNED_BYTE, false, 1, 0);
      gl!.enableVertexAttribArray(3);
    }
    gl!.bindBuffer(gl!.ELEMENT_ARRAY_BUFFER, gl!.createBuffer());
    gl!.bufferData(gl!.ELEMENT_ARRAY_BUFFER, new Uint32Array(m.indices), gl!.STATIC_DRAW);
    return { vao, count: m.indices.length, pose: m.rig?.pose, blended: !!m.rig?.weights };
  }
  function draw(
    objects: Object3D[],
    view: View,
    paw: Vec,
    fruit: Vec | undefined,
    owner: Vec,
    clock: number,
  ) {
    const { eye, lens } = view;
    const { forward: f, right, up } = viewAxes(view);
    const ratio = canvas.width / canvas.height;
    // Evaluate once so the actor and its shadow use the same joint transforms.
    const poses = objects.map(({ motion, mesh }) => motion && mesh.pose?.(motion));
    for (const pass of passes) {
      const shadow = pass !== main;
      const u = pass.loc;
      gl!.useProgram(pass.p);
      gl!.bindFramebuffer(gl!.FRAMEBUFFER, shadow ? fbo : null);
      gl!.viewport(0, 0, shadow ? size : canvas.width, shadow ? size : canvas.height);
      gl!.clear(gl!.COLOR_BUFFER_BIT | gl!.DEPTH_BUFFER_BIT);
      gl!.uniform1i(u('depthPass'), +shadow);
      gl!.uniform1f(u('clock'), clock);
      if (!shadow) {
        gl!.uniform3fv(u('eye'), eye);
        gl!.uniform3fv(u('forwardDir'), f);
        gl!.uniform3fv(u('rightDir'), right);
        gl!.uniform3fv(u('upDir'), up);
        gl!.uniform2f(u('lens'), lens / ratio, lens);
        gl!.uniform2f(u('paw'), paw[0], paw[2]);
        gl!.uniform2f(u('fruit'), fruit?.[0] ?? 300, fruit?.[2] ?? 300);
        gl!.uniform2f(u('companionOwner'), owner[0], owner[2]);
      }
      for (const [i, item] of objects.entries()) {
        const { mesh, origin, yaw = 0, scale = [1, 1, 1], material = 0, glint = 0 } = item;
        if (shadow && material !== 0 && material !== 2) continue;
        gl!.bindVertexArray(mesh.vao);
        gl!.uniform3fv(u('origin'), origin);
        gl!.uniform3fv(u('scale'), scale);
        gl!.uniform2f(u('yaw'), Math.cos(yaw), Math.sin(yaw));
        gl!.uniform1i(u('material'), material);
        const pose = poses[i];
        gl!.uniform1i(u('skin'), pose ? (mesh.blended ? 2 : 1) : 0);
        if (pose) gl!.uniformMatrix4fv(u('bones[0]'), false, pose);
        gl!.uniform1f(u('glint'), glint);
        gl!.uniform1f(u('stance'), item.stance ?? 0);
        gl!.drawElements(gl!.TRIANGLES, mesh.count, gl!.UNSIGNED_INT, 0);
      }
    }
    // Read the CSS size once, before any projected labels update the DOM.
    const { clientWidth, clientHeight } = canvas;
    return (point: Vec) => {
      const [x, y] = projectPoint(view, point, ratio);
      return [x * clientWidth, y * clientHeight] as const;
    };
  }
  return { upload, draw, ...(software && { software, frames: softwareFrames(gl) }) };
}
