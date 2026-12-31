import * as T from "three";

// A single draw call for slanted streaks around the moving camera.
export function monsoon(scene) {
  const points = new Float32Array(1800 * 6);
  for (let i = 0; i < points.length; i += 6) {
    const x = Math.random() * 40,
      y = Math.random() * 14,
      z = Math.random() * 40;
    points.set([x, y, z, x, y, z], i);
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.BufferAttribute(points, 3));
  const clock = { value: 0 };
  const rain = new T.LineSegments(
    g,
    new T.ShaderMaterial({
      uniforms: { clock },
      transparent: true,
      depthWrite: false,
      vertexShader: `uniform float clock;
 varying float alpha;
 void main(){
 vec3 span=vec3(40.,14.,40.);
 vec3 p=mod(position+vec3(clock*1.4,-clock*19.,0.)-cameraPosition+span*.5,span)-span*.5;
 float end=mod(float(gl_VertexID),2.);
 alpha=.25* smoothstep(1.,4.,length(p))*(1.-smoothstep(8.,20.,length(p)))*(.3+.7*end);
 p+=end*vec3(.035,-.45,0.);
 gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+p,1.);
 }`,
      fragmentShader: `varying float alpha;
 void main(){gl_FragColor=vec4(.72,.79,.93,alpha);
 #include <colorspace_fragment>
 }`,
    })
  );
  rain.frustumCulled = false;
  scene.add(rain);
  return (t, lite) => {
    clock.value = t;
    g.setDrawRange(0, lite ? 1300 : 3600);
  };
}

// A low-cost lighting layer also works without the planar reflection pass.
export function wetRoad(shader) {
  shader.fragmentShader = shader.fragmentShader.replace(
    "#include <opaque_fragment>",
    `
 vec2 street=vMapUv;
 float grit=texture2D(map,street*vec2(3.,6.)).r-.12;
 float x=street.x+grit*.055;
 float bands=pow(abs(sin(x*43.98)),12.);
 float pool=.5+.5*cos(street.y*7.854+grit*3.);
 vec3 signs=mix(vec3(1.,.18,.085),vec3(.06,.55,.95),smoothstep(-.4,.4,sin(street.y*2.+x*9.)));
 outgoingLight+=vec3(1.,.56,.23)*(.035+.13*bands)*pool
 +signs*pow(abs(2.*x-1.),2.)*(.08+bands*.31)*(.6+.4*sin(street.y*3.));
 #include <opaque_fragment>`
  );
}
