import { EventEmitter } from "node:events";
import assert from "node:assert/strict";
import test from "node:test";
import { room, restore, blendRemote, pack } from "../src/room.mjs";
import { cars, reset } from "../src/sim.mjs";

// Exercise the public room controls over an in-memory ordered data channel.
// No browser or signalling service is involved.
test("city invite, analogue inputs, race, rematch, disconnect and slot reuse", async (t) => {
  const endpoints = new Map();
  class Peer extends EventEmitter {
    constructor(id) {
      super();
      this.id = id;
      this.channels = [];
      endpoints.set(id, this);
      queueMicrotask(() => this.emit("open"));
    }
    connect(id) {
      const host = endpoints.get(id);
      const a = new EventEmitter(),
        b = new EventEmitter();
      for (const [self, other] of [
        [a, b],
        [b, a],
      ]) {
        self.bufferSize = 0;
        self.open = true;
        self.send = (data) => other.emit("data", structuredClone(data));
        self.close = () => {
          if (!self.open) return;
          self.open = other.open = false;
          self.emit("close");
          other.emit("close");
        };
      }
      this.channels.push(a);
      host.channels.push(b);
      host.emit("connection", b);
      queueMicrotask(() => b.emit("open"));
      return a;
    }
    destroy() {
      endpoints.delete(this.id);
      for (const c of this.channels) c.close();
    }
  }
  globalThis.window = { Peer };
  const sessions = [];
  t.after(() => {
    for (const session of sessions) session.net.close();
    for (const key of ["window", "document", "location"])
      delete globalThis[key];
  });
  function client(url) {
    globalThis.location = new URL(url);
    const ui = {};
    globalThis.document = {
      getElementById(id) {
        return (ui[id] ??= {
          open: false,
          showModal() {
            this.open = true;
          },
          close() {
            this.open = false;
          },
        });
      },
    };
    const frames = [];
    const net = room({
      start() {},
      quit() {},
      level: () => 1,
      onFrame(p, first) {
        frames.push([p.state, first]);
        return true;
      },
    });
    const session = { net, ui, frames };
    sessions.push(session);
    return session;
  }
  const flush = () => new Promise((r) => setImmediate(r));
  reset();
  const host = client("https://example.org/vetta/?map=city");
  await host.net.open();
  await flush();
  const invite = host.ui.invite.value;
  assert.match(invite, /\?map=city#race=vetta-/);
  const first = client(invite);
  await first.ui.go.onclick();
  await flush();
  assert.equal(first.net.local, 1);
  first.net.close();
  assert.deepEqual(host.net.roster, [0]);
  const guest = client(invite);
  await guest.ui.go.onclick();
  await flush();
  assert.equal(guest.net.local, 1);
  assert.equal(guest.net.difficulty, 1);
  host.ui.go.onclick();
  let now = performance.now() + 120;
  for (const state of ["count", "race", "pause", "race", "results", "count"]) {
    host.net.tick(now, state, 1, 2, cars);
    now += 40;
  }
  assert.deepEqual(guest.frames, [
    ["count", true],
    ["race", false],
    ["pause", false],
    ["race", false],
    ["results", false],
    ["count", false],
  ]);
  guest.net.tick(now, "race", 0, 0, cars, [-0.36, 0.32, 0.18, 0.5, 0]);
  const input = host.net.players.get(1);
  assert.deepEqual(
    [input.turn, input.gas, input.brake, input.hand],
    [-0.36, 0.32, 0.18, 0.5]
  );
  host.net.tick(now + 600, "race", 2, 1, cars);
  assert.equal(host.net.players.get(1).gas, 0);
  guest.net.close();
  assert.equal(host.net.players.size, 0);
  assert.deepEqual(host.net.roster, [0]);
});
test("camera pose interpolation uses the shortest heading arc and snaps on recovery", () => {
  reset();
  const guest = structuredClone(cars);
  guest[0].h = Math.PI - 0.03;
  cars[0].h = -Math.PI + 0.03;
  cars[0].s += 2;
  cars[0].lap = 2;
  const packet = pack(cars);
  assert.ok(restore(packet, guest, 0));
  assert.equal(guest[0].lap, 2);
  blendRemote(packet, guest, 0.5);
  assert.ok(Math.abs(guest[0].h - Math.PI) < 0.001);
  assert.equal(guest[0].s, cars[0].s - 1);
  blendRemote(packet, guest, 1);
  assert.equal(guest[0].s, cars[0].s);
  cars[0].s += 50;
  restore(pack(cars), guest, 0);
  assert.equal(guest[0].s, cars[0].s);
});
