import { makeScene } from "../src/scene.mjs";
import { cars } from "../src/sim.mjs";
import * as T from "three";
import { gunzipSync } from "node:zlib";
import { readFileSync, readdirSync } from "node:fs";
const tex = {};
for (const f of readdirSync("docs/assets"))
  if (f.endsWith(".png")) tex[f.slice(0, -4)] = new T.Texture();
const b = gunzipSync(
  readFileSync(
    process.env.VETTA_MAP === "city" ? "docs/assets/city" : "docs/assets/track"
  )
);
const { scene, camera, animate, setPerformance } = makeScene(
  b.buffer.slice(b.byteOffset, b.byteOffset + b.length),
  tex,
  null
);
for (const lite of [true, false]) {
  setPerformance(lite);
  for (const mode of ["menu", "chase"]) {
    animate(cars, mode, mode === "menu" ? "menu" : "race", 0, 0, 0.016);
    scene.updateMatrixWorld();
    camera.updateMatrixWorld();
    const frustum = new T.Frustum().setFromProjectionMatrix(
      new T.Matrix4().multiplyMatrices(
        camera.projectionMatrix,
        camera.matrixWorldInverse
      )
    );
    let calls = 0,
      tris = 0;
    scene.traverseVisible((m) => {
      if (
        !m.isMesh ||
        !m.layers.test(camera.layers) ||
        (m.frustumCulled && !frustum.intersectsObject(m))
      )
        return;
      calls++;
      tris +=
        ((m.geometry.index?.count || m.geometry.attributes.position.count) /
          3) *
        (m.isInstancedMesh ? m.count : 1);
    });
    if (lite && (calls > 150 || tris > 420000))
      throw Error("Performance budget exceeded");
    console.log({ lite, mode, calls, tris });
  }
}
