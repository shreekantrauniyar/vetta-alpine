import * as T from "three";

// Submit all distant wheels in one draw. Keep 3D brakes and rims up close.
export function wheelBatch(scene, texture) {
  const geometry = new T.CylinderGeometry(0.341, 0.341, 0.335, 20).rotateZ(
    -Math.PI / 2
  );
  const { normal, uv } = geometry.attributes;
  for (let i = 0; i < uv.count; i++)
    if (Math.abs(normal.getX(i)) < 0.5) uv.setXY(i, 0.02, 0.02);
  const wheels = new T.InstancedMesh(
    geometry,
    new T.MeshLambertMaterial({ map: texture }),
    24
  );
  wheels.name = "Distant wheels";
  wheels.frustumCulled = false;
  wheels.instanceMatrix.setUsage(T.DynamicDrawUsage);
  scene.add(wheels);
  return wheels;
}

// The waterfront circuit is level. Project light onto its asphalt with a
// single shared mesh rather than running twelve lights on every material.
export function streetLights(scene, texture) {
  const pool = new T.InstancedMesh(
    new T.PlaneGeometry(),
    new T.MeshBasicMaterial({
      map: texture,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      fog: false,
    }),
    12
  );
  pool.name = "Road lighting";
  pool.instanceMatrix.setUsage(T.DynamicDrawUsage);
  pool.frustumCulled = false;
  pool.renderOrder = 1;
  scene.add(pool);
  const obj = new T.Object3D();
  const head = new T.Color(0.24, 0.28, 0.32),
    tail = new T.Color();
  function project(x, z, angle, offset, width, length, color) {
    obj.position.set(
      x + Math.sin(angle) * offset,
      0.028,
      z + Math.cos(angle) * offset
    );
    obj.rotation.set(-Math.PI / 2, angle, 0, "YXZ");
    obj.scale.set(width, length, 1);
    obj.updateMatrix();
    pool.setMatrixAt(pool.count, obj.matrix);
    pool.setColorAt(pool.count++, color);
  }
  return {
    begin() {
      pool.count = 0;
    },
    car(body, brake) {
      const [x, , z, angle] = body;
      project(x, z, angle, -11, 9, 18, head);
      const k = 0.08 + Math.min(1, brake * 2) * 0.55;
      project(
        x,
        z,
        angle + Math.PI,
        -4.25,
        5,
        4.5,
        tail.setRGB(k, k * 0.032, k * 0.012)
      );
    },
    finish() {
      pool.instanceMatrix.needsUpdate = true;
      if (pool.instanceColor) pool.instanceColor.needsUpdate = true;
    },
  };
}
