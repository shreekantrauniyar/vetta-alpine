import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync as read } from "node:fs";
import { cars, step, reset, H, rank, clock } from "../src/sim.mjs";
import { at, L, circuitLink } from "../src/track.mjs";
import { touchPad } from "../src/input.mjs";
test("track wraps in either direction", () => {
  for (let s of [-5, 0, 32, L - 2]) {
    let a = at(s),
      b = at(s + L);
    assert.ok(Math.hypot(a.x - b.x, a.z - b.z) < 0.001);
  }
});
test("accelerate, brake, reverse, recover, restart", () => {
  reset();
  const p = cars[0];
  for (let i = 0; i < 170; i++) step(0, 1, 0, 0, false, false, H);
  assert.ok(p.u > 4);
  for (let i = 0; i < 300; i++) step(0, 0, 1, 0, false, false, H);
  assert.ok(p.u < 0);
  p.d = 10;
  step(0, 0, 0, 0, true, false, H);
  assert.ok(Math.abs(p.d) < 5 && p.ghost > 0);
  reset();
  assert.equal(clock, 0);
  assert.equal(rank(cars[0]), 6);
});
test("release contains identical assets online and offline", () => {
  const page = read("release/Vetta-GT.html", "utf8");
  const files = JSON.parse(
    page.split("window.assets=")[1].split("</script>")[0]
  );
  const bundle = read("docs/game.js", "utf8");
  assert.ok(
    bundle.startsWith(
      "window.files=" + JSON.stringify(Object.keys(files)) + ";"
    )
  );
  for (const [name, data] of Object.entries(files))
    assert.ok(
      read("docs/assets/" + name).equals(Buffer.from(data, "base64")),
      name
    );
  assert.ok(read("docs/index.html", "utf8").includes("./game.js"));
});
test("steering and throttle can be held together and released independently", () => {
  const buttons = ["KeyW", "KeyA"].map((key) => ({
    dataset: { key },
    setPointerCapture() {},
    classList: { add() {}, remove() {} },
  }));
  global.document = {
    getElementById: () => ({ querySelectorAll: () => buttons, hidden: false }),
  };
  const pad = touchPad(
    () => {},
    () => {}
  );
  buttons.forEach((b, i) =>
    b.onpointerdown({ preventDefault() {}, pointerId: i })
  );
  assert.ok(pad.has("KeyA") && pad.has("KeyW"));
  buttons[1].onpointercancel({ pointerId: 1 });
  assert.ok(!pad.has("KeyA") && pad.has("KeyW"));
  pad.show(false);
  assert.ok(!pad.has("KeyW"));
  delete global.document;
});

import { controls, pack, restore } from "../src/room.mjs";
test("Easy can follow all three laps under throttle", () => {
  reset();
  let maxOffset = 0;
  for (let i = 0; i < 36000 && !cars[0].finish; i++) {
    step(0, 1, 0, 0, false, false, H, 0);
    maxOffset = Math.max(maxOffset, Math.abs(cars[0].d));
  }
  assert.ok(cars[0].finish > 0 && maxOffset < 7);
});
test("room controls, recovery and client snapshots", () => {
  reset();
  const input = controls([0, 0, 0, 0, 0], {}, 0);
  const peers = new Map([[1, input]]);
  for (let i = 0; i < 100; i++) step(0, 1, 0, 0, false, false, H, 1, peers);
  assert.ok(cars[0].u > 2 && cars[1].u < 0.1);
  peers.set(1, controls([0, 1, 0, 0, 1], input, 100));
  for (let i = 0; i < 100; i++) step(0, 0, 0, 0, false, false, H, 1, peers);
  assert.ok(cars[1].u > 2 && cars[1].ghost > 0);
  const guest = structuredClone(cars);
  guest[1].s = 0;
  assert.ok(restore(pack(cars), guest));
  assert.ok(Math.abs(cars[1].s - guest[1].s) < 0.001);
  assert.equal(controls([1, 0], input, 0), input);
  assert.equal(restore([], guest), false);
});

test("switching circuits clears a previous invite and preserves the Pages path", () => {
  const home = "https://example.org/vetta-alpine/";
  const city = circuitLink(home + "#race=test", true);
  assert.equal(city, home + "?map=city");
  assert.equal(circuitLink(city + "#race=test", false), home);
  assert.equal(
    circuitLink("file:///tmp/Vetta-GT.html", true),
    "file:///tmp/Vetta-GT.html?map=city"
  );
});

import { curvature } from "../src/track.mjs";
import { time } from "../src/hud.mjs";
test("lookahead matches the circuit through turns and across the finish line", () => {
  for (let i = -500; i < 8500; i++)
    assert.equal(curvature(i * 0.937), at(i * 0.937).k);
});
test("lap times round to milliseconds across minute boundaries", () => {
  assert.equal(time(59.9997), "1:00.000");
  assert.equal(time(60.001), "1:00.001");
  assert.equal(time(-0.001), "0:00.000");
});
