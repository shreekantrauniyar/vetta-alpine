import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { effects } from "../src/effects.mjs";
test("reflection cadence, release and direct fallback", () => {
  const fx = effects(),
    camera = new T.PerspectiveCamera(),
    scene = new T.Scene(),
    road = new T.Mesh();
  camera.position.y = 2;
  fx.roads.push(road);
  const passes = [];
  let target = null;
  const renderer = {
    extensions: { has: () => true },
    xr: { enabled: false },
    shadowMap: { autoUpdate: true },
    state: { buffers: { depth: { setMask() {} } } },
    getRenderTarget: () => target,
    setRenderTarget: (t) => (target = t),
    getDrawingBufferSize: (v) => v.set(1280, 720),
    render() {
      passes.push([target?.width, road.visible]);
    },
  };
  const draw = () =>
    fx.render(renderer, scene, camera, { x: 0, y: 0, z: 0, g: 0, a: 0 }, 40);
  draw();
  assert.deepEqual(
    passes.map((p) => p[0]),
    [384, 1280, 320, 320, 320, undefined]
  );
  assert.equal(passes[0][1], false);
  assert.equal(road.visible, true);
  draw();
  draw();
  draw();
  assert.equal(passes.length, 22);
  fx.release();
  renderer.extensions.has = () => false;
  draw();
  assert.equal(passes.length, 23);
  assert.equal(target, null);
});
