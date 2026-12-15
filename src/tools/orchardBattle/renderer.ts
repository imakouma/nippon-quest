import { cross, sub, unit, type Model, type Vec } from './geometry';

const vertex = `#version 300 es
layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
layout(location=2) in vec3 color;
uniform vec3 eye, rightDir, upDir, forwardDir, origin, scale;
uniform vec2 lens, yaw;
uniform bool depthPass;
out vec3 rgb, N, world, lightUV;
out float distanceZ;
void main(){
  mat3 rot=mat3(yaw.x,0.,-yaw.y, 0.,1.,0., yaw.y,0.,yaw.x);
  world=origin+rot*(position*scale);
  N=rot*normalize(normal/scale);
  rgb=color;
  vec3 d=world-eye;
  distanceZ=dot(d,forwardDir);
  vec3 light=vec3(dot(world,vec3(.8,0.,.6)), dot(world,vec3(.48,.60,-.64)),
                  dot(world,vec3(.36,-.80,-.48))) / vec3(13.,13.,30.);
  lightUV=light*.5+.5;
  gl_Position=depthPass? vec4(light,1.) :
    vec4(dot(d,rightDir)*lens.x,dot(d,upDir)*lens.y,distanceZ*1.00167-.20017,distanceZ);
}`;
const fragment = `#version 300 es
precision highp float;
precision highp sampler2DShadow;
in vec3 rgb, N, world, lightUV;
in float distanceZ;
uniform vec3 eye;
uniform vec2 paw, fruit;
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
  float patchy=noise(p*.88)+noise(p*2.4)*.38+noise(p*9.)*.14;
  float dust=noise(p*vec2(38.,46.));
  float edge=length(p*vec2(.215,.243))+patchy*.22+noise(p*4.)*.04;
  float sand=1.-smoothstep(1.07,1.19,edge);
  vec3 grass=mix(vec3(.19,.49,.21),vec3(.59,.76,.24),patchy*.87)+.07*(dust-.5);
  vec3 soil=mix(vec3(.68,.44,.23),vec3(.94,.77,.44),.14+patchy*.52)+.057*(dust-.5);
  return mix(grass,soil,sand);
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
  // Keep the near side of the orchard out of the shot, but retain its cast shadows.
  if(material==0 && dot(world.xz,normalize(eye.xz))>4.82 && length(world.xz)>5.9)discard;
  vec3 n=normalize(N), l=vec3(-.36,.80,.48), v=normalize(eye-world);
  float ndl=dot(n,l);
  float shade=shadow();
  vec3 base=material==1?turf(world.xz):rgb;
  float ambient=.73+.16*n.y;
  float direct=smoothstep(-.18,.95,ndl)*(.30+.70*shade);
  vec3 light=vec3(.91,.955,1.03)*ambient+vec3(.44,.375,.255)*direct;
  float rim=pow(1.-max(0.,dot(n,v)),3.)*max(n.y+.16,0.);
  vec3 col=base*light+vec3(1.,.86,.5)*rim*.24;
  if(material==1) {
    vec2 p=world.xz;
    float contact=max(exp(-2.*dot(p-paw,p-paw)),exp(-2.3*dot(p-fruit,p-fruit)));
    col*=mix(vec3(.72,.79,.89),vec3(1.),shade)*(1.-.53*contact);
  }
  if(material==2){
    col+=.17*pow(max(0.,dot(n,normalize(l+v))),25.)*shade;
    col=mix(col,vec3(1.,.92,.69),glint);
  }
  if(material==3)col=rgb*vec3(.92,.97,1.)*(.95+.12*n.y+.07*n.x);
  if(material==4)col=rgb*1.12;
  float mist=1.-exp(-.00093*pow(max(0.,distanceZ-6.),2.));
  outColor=vec4(mix(col,vec3(.76,.917,.995),mist*.81),1.);
}`;

export type Mesh = { vao: WebGLVertexArrayObject; count: number };
export interface Object3D {
  mesh: Mesh;
  origin: Vec;
  yaw?: number;
  scale?: Vec;
  material?: number;
  glint?: number;
}
export function renderer(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: false });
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
  const main = program(fragment),
    depth = program('#version 300 es\nvoid main(){}');
  const size = 1024;
  const map = gl.createTexture()!;
  gl.bindTexture(gl.TEXTURE_2D, map);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, size, size);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
  const fbo = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, map, 0);
  gl.drawBuffers([gl.NONE]);
  gl.readBuffer(gl.NONE);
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
    gl!.bindBuffer(gl!.ELEMENT_ARRAY_BUFFER, gl!.createBuffer());
    gl!.bufferData(gl!.ELEMENT_ARRAY_BUFFER, new Uint32Array(m.indices), gl!.STATIC_DRAW);
    return { vao, count: m.indices.length };
  }
  function draw(objects: Object3D[], eye: Vec, focus: Vec, lens: number, paw: Vec, fruit: Vec) {
    const f = unit(sub(focus, eye)),
      right = unit(cross(f, [0, 1, 0])),
      up = cross(right, f);
    const ratio = canvas.width / canvas.height;
    for (const pass of [depth, main]) {
      const shadow = pass === depth;
      const u = pass.loc;
      gl!.useProgram(pass.p);
      gl!.bindFramebuffer(gl!.FRAMEBUFFER, shadow ? fbo : null);
      gl!.viewport(0, 0, shadow ? size : canvas.width, shadow ? size : canvas.height);
      gl!.clear(gl!.COLOR_BUFFER_BIT | gl!.DEPTH_BUFFER_BIT);
      gl!.uniform1i(u('depthPass'), +shadow);
      if (!shadow) {
        gl!.uniform3fv(u('eye'), eye);
        gl!.uniform3fv(u('forwardDir'), f);
        gl!.uniform3fv(u('rightDir'), right);
        gl!.uniform3fv(u('upDir'), up);
        gl!.uniform2f(u('lens'), lens / ratio, lens);
        gl!.uniform2f(u('paw'), paw[0], paw[2]);
        gl!.uniform2f(u('fruit'), fruit[0], fruit[2]);
      }
      for (const item of objects) {
        const { mesh, origin, yaw = 0, scale = [1, 1, 1], material = 0, glint = 0 } = item;
        if (shadow && material !== 0 && material !== 2) continue;
        gl!.bindVertexArray(mesh.vao);
        gl!.uniform3fv(u('origin'), origin);
        gl!.uniform3fv(u('scale'), scale);
        gl!.uniform2f(u('yaw'), Math.cos(yaw), Math.sin(yaw));
        gl!.uniform1i(u('material'), material);
        gl!.uniform1f(u('glint'), glint);
        gl!.drawElements(gl!.TRIANGLES, mesh.count, gl!.UNSIGNED_INT, 0);
      }
    }
    return (point: Vec) => {
      const v = sub(point, eye);
      const dot = ([x, y, z]: Vec) => x * v[0] + y * v[1] + z * v[2];
      return [
        (0.5 + (0.5 * lens * dot(right)) / dot(f) / ratio) * canvas.clientWidth,
        (0.5 - (0.5 * lens * dot(up)) / dot(f)) * canvas.clientHeight,
      ] as const;
    };
  }
  return { upload, draw };
}
