import { city } from "./track.mjs";
import * as T from "three";
import { Reflector } from "three/addons/objects/Reflector.js";

export function effects() {
  const roads = [],
    projection = { value: new T.Matrix4() },
    reflection = { value: null },
    inverse = new T.Matrix4(),
    size = new T.Vector2();
  let pipeline,
    frame = 0;
  function patch(shader) {
    Object.assign(shader.uniforms, {
      roadProjection: projection,
      roadReflection: reflection,
    });
    const decl = "varying vec3 asphaltPosition;\n";
    shader.vertexShader =
      decl +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nasphaltPosition=position;"
      );
    shader.fragmentShader =
      decl +
      "uniform mat4 roadProjection; uniform sampler2D roadReflection;\n" +
      shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        `
 vec4 projected=roadProjection*vec4(asphaltPosition,1.);
 vec2 coord=projected.xy/max(.001,projected.w);
 float edge=max(abs(coord.x-.5),abs(coord.y-.5));
 float sheen=(1.-smoothstep(.38,.5,edge))*(1.-smoothstep(${
   city ? "25.,78." : "9.,34."
 },distance(cameraPosition,asphaltPosition)));
 vec3 reflected=texture2D(roadReflection,coord+(.12-chips.r)*${
   city ? ".055" : ".008"
 }).rgb;
 outgoingLight=mix(outgoingLight,min(reflected,vec3(2.)),sheen*${
   city ? "clamp(.57-chips.r,.28,.55)" : "clamp(.16-chips.r*.42,.035,.15)"
 });
 #include <opaque_fragment>`
      );
  }
  function render(renderer, scene, camera, track, speed) {
    if (!renderer.extensions.has("EXT_color_buffer_float"))
      return renderer.render(scene, camera);
    pipeline ??= createPipeline();
    const { mirror, draw } = pipeline;
    if (frame++ % 3 === 0) {
      mirror.position.set(track.x, track.y + 0.005, track.z);
      mirror.rotation.set(Math.atan(track.g) - Math.PI / 2, -track.a, 0, "YXZ");
      mirror.updateMatrixWorld();
      camera.updateMatrixWorld();
      const visible = roads.filter((m) => m.visible);
      for (const m of visible) m.visible = false;
      try {
        mirror.onBeforeRender(renderer, scene, camera);
      } finally {
        for (const m of visible) m.visible = true;
      }
      projection.value
        .copy(mirror.material.uniforms.textureMatrix.value)
        .multiply(inverse.copy(mirror.matrixWorld).invert());
      reflection.value = mirror.getRenderTarget().texture;
    }
    draw(renderer, scene, camera, renderer.getDrawingBufferSize(size), speed);
  }
  function release() {
    pipeline?.dispose();
    pipeline = null;
    reflection.value = null;
    frame = 0;
  }
  return { roads, patch, render, release };
}

function createPipeline() {
  const mirror = new Reflector(new T.PlaneGeometry(), {
    textureWidth: 384,
    textureHeight: 216,
    multisample: 0,
  });
  mirror.camera.layers.enable(2);
  const target = (depthBuffer) =>
    new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType, depthBuffer });
  const full = target(true),
    a = target(false),
    b = target(false);
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const uniforms = {
    sourceImage: { value: null },
    glowImage: { value: a.texture },
    deltaUV: { value: new T.Vector2() },
    velocity: { value: 0 },
  };
  const pass = (body, final = false) =>
    new T.ShaderMaterial({
      uniforms,
      depthTest: false,
      depthWrite: false,
      toneMapped: final,
      vertexShader:
        "varying vec2 v; void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}",
      fragmentShader: `varying vec2 v;
 uniform sampler2D sourceImage,glowImage;
 uniform vec2 deltaUV;
 uniform float velocity;
 vec3 sampleAt(vec2 offset){return texture2D(sourceImage,v+offset).rgb;}
 void main(){
 ${body}
 }`,
    });
  const bright = pass(`
 vec2 d=deltaUV;
 vec3 c=.25*(sampleAt(d)+sampleAt(-d)+sampleAt(vec2(d.x,-d.y))+sampleAt(vec2(-d.x,d.y)));
 gl_FragColor=vec4(min(c,vec3(6.))*smoothstep(.95,2.,max(c.r,max(c.g,c.b))),1.);`);
  const blur = pass(`
 vec3 c=.227028*sampleAt(vec2(0.));
 c+=.316216*(sampleAt(deltaUV*1.385)+sampleAt(-deltaUV*1.385));
 c+=.07027*(sampleAt(deltaUV*3.231)+sampleAt(-deltaUV*3.231));
 gl_FragColor=vec4(c,1.);`);
  const finish = pass(
    `
 vec3 c=sampleAt(vec2(0.));
 vec2 r=v-vec2(.5,.54);
 float amount=velocity*smoothstep(.19,.54,length(r*vec2(1.,.48)));
 if(amount>.0001){
 vec2 stepUV=r*amount*.004;
 c=(c+sampleAt(-stepUV)+sampleAt(-2.*stepUV)+sampleAt(-3.*stepUV))*.25;
 }
 c+=texture2D(glowImage,v).rgb*.15;
 c*=mix(vec3(.965,.99,1.035),vec3(1.035,1.01,.975),smoothstep(.08,.85,dot(c,vec3(.2126,.7152,.0722))));
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 `,
    true
  );
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), bright);
  quad.frustumCulled = false;
  function draw(renderer, world, view, { x, y }, speed) {
    const w = Math.ceil(x / 4),
      h = Math.ceil(y / 4);
    full.setSize(x, y);
    a.setSize(w, h);
    b.setSize(w, h);
    renderer.setRenderTarget(full);
    renderer.render(world, view);
    function run(material, src, dst, dx, dy) {
      uniforms.sourceImage.value = src.texture;
      uniforms.deltaUV.value.set(dx, dy);
      material.uniformsNeedUpdate = true;
      quad.material = material;
      renderer.setRenderTarget(dst);
      renderer.render(quad, camera);
    }
    run(bright, full, a, 1 / x, 1 / y);
    run(blur, a, b, 1 / w, 0);
    run(blur, b, a, 0, 1 / h);
    uniforms.velocity.value = T.MathUtils.smoothstep(speed, 22, 63);
    run(finish, full, null, 0, 0);
  }
  function dispose() {
    for (const x of [
      mirror.geometry,
      mirror,
      quad.geometry,
      bright,
      blur,
      finish,
      full,
      a,
      b,
    ])
      x.dispose();
  }
  return { mirror, draw, dispose };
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
