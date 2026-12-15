// Material 7 shares the meadow's contact shadows. Material 8 uses the same
// world coordinates as the shore, so ripples keep moving as the camera turns.
export const terrainShader = `
vec3 groundColor(vec2 p,vec3 tint) {
  float flecks=noise(p*vec2(22.,36.))-.5;
  float variation=noise(p*.56)*.48+noise(p*2.34)*.32+noise(p*6.5)*.2-.5;
  return tint*(1.+variation*.42+flecks*.13);
}
vec3 waterColor(vec2 p,vec3 tint) {
  float wave=noise(p*vec2(.87,3.65)+vec2(clock*.18,clock*.52));
  float swell=noise(p*vec2(.32,1.7)+vec2(0.,clock*.28));
  float glimmer=smoothstep(.70,.83,wave*.61+swell*.39);
  float shallows=1.-smoothstep(7.5,18.,-p.y+1.6*wave);
  return mix(tint,mix(tint,vec3(.29,.91,.8),.56),shallows)
    +vec3(.76,.88,.96)*(.65*glimmer+.09*(wave+swell-.9));
}
`;
