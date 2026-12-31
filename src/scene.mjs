import { wheelBatch, streetLights } from "./vehicle-details.mjs";
import { effects, wetRoad } from "./effects.mjs";
import { stands } from "./fans.mjs";
import * as T from "three";
import { RGBELoader } from "three/addons/loaders/RGBELoader.js";
import { colors, pose } from "./pose.mjs";
import { at, city, curvature } from "./track.mjs";
export function environment(hdr) {
  let d = new RGBELoader().parse(hdr);
  let env = new T.DataTexture(d.data, d.width, d.height, T.RGBAFormat, d.type);
  env.colorSpace = T.LinearSRGBColorSpace;
  env.mapping = T.EquirectangularReflectionMapping;
  env.flipY = true;
  env.minFilter = env.magFilter = T.LinearFilter;
  env.needsUpdate = true;
  return env;
}
export function makeScene(bin, tex, env) {
  const fx = effects();
  let scene = new T.Scene(),
    camera = new T.PerspectiveCamera(54, 16 / 9, 0.068, 3200);
  camera.layers.enable(1);
  scene.background = new T.Color(0xaabcca);
  scene.fog = new T.FogExp2(
    city ? 0x432c32 : 0xc8ced0,
    city ? 0.0052 : 0.00061
  );
  scene.environment = env;
  scene.environmentIntensity = city ? 0.19 : 0.68;
  const sky = new T.Mesh(
    new T.SphereGeometry(2450, 48, 26),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      vertexShader:
        "varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}",
      fragmentShader: `varying vec3 v;
 void main(){vec3 d=normalize(v);float y=max(0.,d.y);float sun=max(0.,dot(d,normalize(vec3(.85,.64,.55))));
 vec3 color=mix(${
   city
     ? "vec3(.072,.034,.038),vec3(.002,.003,.012)"
     : "vec3(1.38,1.14,.95),vec3(.064,.235,.53)"
 },smoothstep(.0,.56,y));
 vec2 uv=d.xz/(.10+y)*2.5;
 float haze=sin(uv.x+sin(uv.y))+.55*sin(uv.x*2.4-uv.y*3.1)+.23*sin(uv.x*6.1+uv.y*4.2);
 color=mix(color,vec3(1.,.91,.83),.32*smoothstep(.42,1.6,haze)*smoothstep(.04,.23,y));
 color+=vec3(1.,.73,.46)*(.58*pow(sun,8.)+3.5*pow(sun,104.)+10.*pow(sun,3000.));
 ${
   city
     ? "color=mix(vec3(.064,.029,.038),vec3(.002,.003,.012),smoothstep(0.,.35,y)) + .008*haze;"
     : ""
 }
 gl_FragColor=vec4(color,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,
    })
  );
  scene.add(sky);
  const spectators = stands(scene, tex.stand);
  let lite = false,
    rockBand = 0;
  const swaps = [];
  let sun = new T.DirectionalLight(
    city ? 0xffdfa4 : 0xffd6af,
    city ? 0.94 : 3.16
  );
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.00029;
  sun.shadow.normalBias = 0.026;
  sun.shadow.radius = 2;
  Object.assign(sun.shadow.camera, {
    near: 1,
    far: 207,
    left: -47,
    right: 47,
    top: 47,
    bottom: -47,
  });
  sun.shadow.camera.updateProjectionMatrix();
  scene.add(
    sun,
    sun.target,
    new T.HemisphereLight(0xe0eeff, 0x927961, city ? 0.32 : 0.74)
  );
  const haloMaterial = new T.SpriteMaterial({
    map: tex.smoke,
    color: 0xff2410,
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    opacity: 0.27,
  });
  let lights = [],
    signals = [],
    bodies = [],
    wheels = [],
    shades = [];
  for (let i = 0; i < 6; i++) {
    let g = new T.Group();
    scene.add(g);
    bodies.push(g);
    for (let side of [-1, 1]) {
      let halo = new T.Sprite(haloMaterial.clone());
      halo.position.set(side * 0.644, 0.71, 2.31);
      halo.scale.set(0.98, 0.37, 1);
      g.add(halo);
    }
    wheels.push(
      Array.from({ length: 4 }, () => {
        let a = new T.Group();
        scene.add(a);
        return a;
      })
    );
    let m = new T.Mesh(
      new T.PlaneGeometry(3.42, 6.85),
      new T.MeshBasicMaterial({
        map: tex.shade,
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      })
    );
    scene.add(m);
    shades.push(m);
    lights.push({});
  }
  // Keep one specular brake light on the local car, even after changing seats.
  const glow = new T.PointLight(0xff1507, 0, 2.1);
  scene.add(glow);
  const pools = city ? streetLights(scene, tex.beams) : null;
  let data = new DataView(bin),
    offset = 0;
  while (offset < bin.byteLength) {
    let group = data.getInt32(offset, true),
      name = new TextDecoder()
        .decode(new Uint8Array(bin, offset + 4, 32))
        .split("\0")[0],
      n = data.getInt32(offset + 36, true),
      k = data.getInt32(offset + 40, true);
    offset += 44;
    let v = new Float32Array(bin, offset, n * 9),
      u8 = new Uint8Array(bin, offset, n * 36),
      ca = new Float32Array(n * 3);
    for (let i = 0; i < n; i++)
      for (let j = 0; j < 3; j++)
        ca[3 * i + j] = (u8[i * 36 + 32 + j] / 255) ** 2.2;
    let buffer = new T.InterleavedBuffer(v, 9),
      geo = new T.BufferGeometry();
    for (let [a, size, start] of [
      ["position", 3, 0],
      ["normal", 3, 3],
      ["uv", 2, 6],
    ])
      geo.setAttribute(
        a,
        new T.InterleavedBufferAttribute(buffer, size, start)
      );
    geo.setAttribute("color", new T.BufferAttribute(ca, 3));
    offset += n * 36;
    geo.setIndex(new T.BufferAttribute(new Uint32Array(bin, offset, k), 1));
    offset += k * 4;
    let tree = name.startsWith("fir"),
      cut = tree || name == "wire" || name == "crowd",
      line = name == "rubberline";
    let mat = new T.MeshStandardMaterial({
      vertexColors: true,
      side: T.DoubleSide,
      roughness:
        { glass: 0.107, paint: 0.212, metal: 0.39, carbon: 0.39, road: 0.46 }[
          name
        ] ?? 0.87,
      metalness:
        { glass: 0.5, paint: 0.37, metal: 0.74, carbon: 0.236 }[name] ?? 0,
      map: tex[name == "rock" ? "stone" : name] || null,
      alphaTest: cut ? 0.36 : 0,
      transparent: line,
      depthWrite: !line,
    });
    if (name == "road") {
      mat.bumpMap = tex.road;
      mat.bumpScale = 0.009;
      mat.roughnessMap = tex.road;
      mat.roughness = city ? 0.32 : 0.93;
      mat.onBeforeCompile = (shader) => {
        shader.fragmentShader = shader.fragmentShader.replace(
          "#include <map_fragment>",
          `
 #include <map_fragment>
 vec3 chips=texture2D(map,vMapUv*vec2(6.,9.)).rgb;
 diffuseColor.rgb*=clamp(.68+chips*3.25,.69,1.48);
 `
        );
        fx.patch(shader);
        if (city) wetRoad(shader);
      };
    }
    if (name == "rock") {
      mat.bumpMap = tex.stone;
      mat.bumpScale = 0.24;
      mat.color.setScalar(1.62);
    }
    if (name == "paint")
      mat = new T.MeshPhysicalMaterial({
        vertexColors: true,
        side: T.DoubleSide,
        metalness: 0.47,
        roughness: 0.25,
        clearcoat: 1,
        clearcoatRoughness: 0.075,
      });
    if (name === "arcade")
      mat = new T.MeshBasicMaterial({
        map: tex.arcade,
        color: new T.Color(2.3, 2.3, 2.3),
        side: T.DoubleSide,
      });
    if (name === "festoon")
      mat = new T.MeshBasicMaterial({
        map: tex.festoon,
        transparent: true,
        blending: T.AdditiveBlending,
        depthWrite: false,
        color: new T.Color(5, 4, 3),
        side: T.DoubleSide,
      });
    if (name === "neon") {
      mat = new T.MeshBasicMaterial({
        vertexColors: true,
        color: new T.Color(2, 2, 2),
      });
    }
    if (name === "facade" || name === "bay") {
      mat.roughness = name === "bay" ? 0.22 : 0.37;
      mat.metalness = 0.26;
      mat.emissiveMap = mat.map;
      mat.emissive.setScalar(name === "bay" ? 0.05 : 0.18);
      mat.side = T.FrontSide;
    }
    if (name == "lamp") mat.emissive.set(0xffe7c2).multiplyScalar(1.65);
    if (name == "signal") signals.push(mat);
    if (tree) {
      mat.emissive.set(0x526349);
      mat.emissiveMap = mat.map;
      mat.emissiveIntensity = 0.92;
    }
    for (let i = 0; i < (group ? 6 : 1); i++) {
      let m = mat;
      if (name == "paint") {
        m = mat.clone();
        m.color.set(colors[i]);
      }
      if (name == "tail") {
        m = mat.clone();
        m.emissive.set(0xff0711);
        lights[i].tail = m;
      }
      if (name == "n07") {
        m = mat.clone();
        m.map = tex["n" + ["07", "24", "18", "61", "36", "95"][i]];
      }
      for (let parent of group == 1
        ? [bodies[i]]
        : group == 2
        ? wheels[i]
        : [scene]) {
        let mesh = new T.Mesh(geo, m);
        if (name === "road") fx.roads.push(mesh);
        if (
          !group &&
          (tree ||
            [
              "grass",
              "flat",
              "rock",
              "road",
              "stone",
              "metal",
              "wire",
            ].includes(name))
        ) {
          const fast = new T.MeshLambertMaterial({
            side: T.DoubleSide,
            map: m.map,
            vertexColors: true,
            alphaTest: m.alphaTest,
            color: m.color,
            emissive: m.emissive,
            emissiveMap: m.emissiveMap,
          });
          if (name === "road") {
            fast.color.setScalar(1.2);
            if (city) fast.onBeforeCompile = wetRoad;
          }
          // Reuse the same vertex buffers, sampling every second ridge and third height.
          const original = geo.index;
          let reduced = original;
          if (name === "rock") {
            const idx = [];
            let base = 0;
            const grids =
              rockBand++ === 0
                ? [
                    [768, 25],
                    [1024, 34],
                  ]
                : [[1024, 32]];
            for (const [cols, rows] of grids) {
              for (let x = 0; x < cols; x += 2)
                for (let y = 0; y < rows; y += 3) {
                  let a = base + x * (rows + 1) + y,
                    b = a + Math.min(3, rows - y),
                    stride = 2 * (rows + 1);
                  idx.push(a, b, b + stride, a, b + stride, a + stride);
                }
              base += (cols + 1) * (rows + 1);
            }
            if (base === geo.attributes.position.count)
              reduced = new T.Uint16BufferAttribute(idx, 1);
          }
          swaps.push((on) => {
            mesh.material = on ? fast : m;
            geo.setIndex(on ? reduced : original);
          });
        }
        mesh.castShadow =
          group > 0 ||
          tree ||
          ["metal", "flat", "stone", "glass", "crowd"].includes(name);
        mesh.receiveShadow = !tree && !line;
        parent.add(mesh);
      }
    }
  }
  const simpleWheels = wheelBatch(scene, tex.alloy);
  let staticShadow = false;
  sun.shadow.autoUpdate = false;
  function setPerformance(enabled) {
    lite = enabled;
    for (const swap of swaps) swap(lite);
    glow.visible = !lite;
    staticShadow = false;
    for (const map of Object.values(tex)) {
      map.anisotropy = lite ? 2 : 8;
      map.needsUpdate = true;
    }
  }
  let mark = new T.InstancedMesh(
    new T.PlaneGeometry(0.264, 1),
    new T.MeshBasicMaterial({
      color: 0x121012,
      transparent: true,
      opacity: 0.46,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    }),
    1260
  );
  mark.frustumCulled = false;
  mark.count = 0;
  scene.add(mark);
  let mi = 0,
    obj = new T.Object3D(),
    prev = Array(6).fill(null);
  let smoke = [],
    si = 0;
  for (let j = 0; j < 54; j++) {
    let s = new T.Sprite(
      new T.SpriteMaterial({
        map: tex.smoke,
        opacity: 0,
        depthWrite: false,
        transparent: true,
        color: 0xffffff,
      })
    );
    s.visible = false;
    scene.add(s);
    smoke.push(s);
  }
  let lookAhead = 0;
  function clear() {
    lookAhead = 0;
    staticShadow = false;
    mi = mark.count = 0;
    prev.fill(null);
    for (let s of smoke) s.visible = false;
  }
  function move(o, t) {
    o.position.set(t[0], t[1], t[2]);
    o.rotation.set(t[4], t[3], t[5], "YXZ");
  }
  function animate(cars, mode, state, count, t, dt, local = 0) {
    const player = cars[local];
    // Ease the aim toward the apex without filtering steering or delaying the car.
    if (mode === "chase" && player.u > 0 && Math.abs(player.h) < 0.8) {
      const lead = Math.min(24, player.u * 0.55);
      const aim = T.MathUtils.clamp(
        curvature(player.s + lead) * lead * 2.6,
        -0.92,
        0.92
      );
      lookAhead += (aim - lookAhead) * (1 - Math.exp(-dt * 7.5));
    } else lookAhead = 0;
    const focus = pose(player, mode, Math.sin(t * 0.23) * 0.43, lookAhead);
    const stationary = state === "menu" || state === "pause";
    sun.shadow.needsUpdate = !staticShadow || !stationary;
    staticShadow = stationary;
    simpleWheels.count = 0;
    pools?.begin();
    for (let i = 0; i < 6; i++) {
      let c = cars[i],
        p = i == local ? focus : pose(c),
        b = p.body;
      move(bodies[i], b);
      for (let lamp = 0; lamp < 2; lamp++)
        bodies[i].children[lamp].material.opacity =
          c.brake > 0.08 ? 0.69 : 0.22;
      const distance = Math.hypot(b[0] - focus.pos[0], b[2] - focus.pos[2]);
      // Hysteresis stops the detailed and simplified meshes flickering at the boundary.
      const distant =
        i !== local &&
        distance > (lite ? 10 : 19) + (wheels[i][0].visible ? 1 : -1);
      for (let j = 0; j < 4; j++) {
        const wheel = wheels[i][j];
        wheel.visible = !distant;
        if (distant) {
          move(obj, p.wheels[j]);
          obj.scale.setScalar(1);
          obj.updateMatrix();
          simpleWheels.setMatrixAt(simpleWheels.count++, obj.matrix);
        } else move(wheel, p.wheels[j]);
      }
      const ground = at(c.s);
      if (i === local) {
        glow.position.set(
          b[0] + Math.sin(b[3]) * 2.39,
          b[1] + 0.48,
          b[2] + Math.cos(b[3]) * 2.39
        );
        glow.intensity = c.brake > 0.08 ? 2.1 : 0;
      }
      if (distance < 100) pools?.car(b, c.brake);
      move(shades[i], [
        b[0],
        ground.y + 0.021,
        b[2],
        b[3],
        Math.atan(ground.g) - Math.PI / 2,
        0,
      ]);
      lights[i].tail.emissiveIntensity = c.brake > 0.08 ? 5.4 : 0.93;

      if (state == "race" && c.slip > 0.25 && c.u > 4) {
        if (!prev[i] || Math.abs(c.s - prev[i]) > 0.36) {
          let len = Math.min(2.9, Math.abs(c.s - (prev[i] ?? c.s)) + 0.22);
          for (let j of [1, 3]) {
            let [x, y, z] = p.wheels[j];
            move(obj, [
              x + Math.sin(b[3]) * len * 0.38,
              y - 0.314,
              z + Math.cos(b[3]) * len * 0.38,
              b[3],
              Math.atan(ground.g) - Math.PI / 2,
              0,
            ]);
            obj.scale.set(1, len, 1);
            obj.updateMatrix();
            mark.setMatrixAt(mi++ % 1260, obj.matrix);
            mark.count = Math.min(mi, 1260);
            mark.instanceMatrix.needsUpdate = true;
            if (c.slip > 0.46) {
              let f = smoke[si++ % smoke.length];
              f.position.set(x, y - 0.12, z);
              f.visible = true;
              f.material.opacity = 0.31;
              f.scale.setScalar(0.77);
              f.material.rotation = Math.random() * 6;
            }
          }
          prev[i] = c.s;
        }
      } else prev[i] = null;
    }
    simpleWheels.instanceMatrix.needsUpdate = true;
    pools?.finish();
    for (let f of smoke)
      if (f.visible) {
        f.position.y += dt * 0.75;
        f.scale.addScalar(dt * 1.8);
        f.material.opacity -= dt * 0.41;
        if (f.material.opacity <= 0) f.visible = false;
      }
    for (let m of signals)
      m.emissive
        .set(
          state == "count"
            ? 0xff1406
            : state == "race" && count > -0.8
            ? 0x21ef78
            : 0x170606
        )
        .multiplyScalar(3);
    let p = at(player.s + 22, player.d);
    spectators.updateDistance(obj.position.fromArray(focus.pos), lite);
    sun.target.position.set(p.x, p.y, p.z);
    sun.position.copy(sun.target.position).add(new T.Vector3(85, 64, 55));
    camera.position.fromArray(focus.pos);
    camera.position.y += player.impact * Math.sin(t * 158) * 0.073;
    camera.lookAt(...focus.target);
    if (mode == "hood") camera.rotateZ(player.roll * 0.57);
    camera.fov = focus.fov + Math.max(0, 1.53 - camera.aspect) * 18;
    camera.updateProjectionMatrix();
    sky.position.copy(camera.position);
  }
  return { fx, scene, camera, animate, clear, setPerformance };
}
