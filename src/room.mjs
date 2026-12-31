// The host owns physics, positions, contacts, timing and difficulty.
// Peers send controls only. No camera, microphone or accounts are used.
const modes = ["Easy", "Medium", "Hard"];
const idle = () => ({
  turn: 0,
  gas: 0,
  brake: 0,
  hand: 0,
  rescue: false,
  seen: 0,
});
export function controls(packet, old, now) {
  if (
    !Array.isArray(packet) ||
    packet.length !== 5 ||
    !packet.every(Number.isFinite)
  )
    return old;
  const [turn, gas, brake, hand, reset] = packet;
  return {
    turn: Math.max(-1, Math.min(1, turn)),
    gas: Math.max(0, Math.min(1, gas)),
    brake: Math.max(0, Math.min(1, brake)),
    hand: Math.max(0, Math.min(1, hand)),
    rescue: old.rescue || reset === 1,
    seen: now,
  };
}
let library;
function load() {
  if (window.Peer) return Promise.resolve();
  if (!library)
    library = new Promise((resolve, reject) => {
      let script = document.createElement("script");
      script.src =
        "https://cdn.jsdelivr.net/npm/peerjs@1.5.5/dist/peerjs.min.js";
      script.onload = () =>
        window.Peer ? resolve() : reject(Error("PeerJS unavailable"));
      script.onerror = () => {
        library = null;
        reject(Error("Connection library unavailable"));
      };
      document.head.append(script);
    });
  return library;
}
const fields =
  "s d h u v w steer roll pitch bounce spin rpm gear gas brake slip impact ghost lap last best finish".split(
    " "
  );
export function pack(cars) {
  return cars.map((c) => [
    ...fields.map((k) => Math.round(c[k] * 10000) / 10000),
    ...c.times,
  ]);
}
export function restore(rows, cars, blend = 1) {
  if (
    !Array.isArray(rows) ||
    rows.length !== 6 ||
    !rows.every(
      (a) =>
        Array.isArray(a) &&
        a.length === fields.length + 3 &&
        a.every((n) => Number.isFinite(n) && Math.abs(n) < 1e7)
    )
  )
    return false;
  rows.forEach((row, i) => {
    const c = cars[i];
    for (let j = 11; j < fields.length; j++) c[fields[j]] = row[j];
    c.times = row.slice(-3);
  });
  blendRemote(rows, cars, blend);
  return true;
}
// Inputs are validated by restore on receipt. Spread the continuous pose over
// one host update interval while timing, laps and finish positions stay authoritative.
export function blendRemote(rows, cars, blend) {
  for (let i = 0; i < 6; i++) {
    const c = cars[i],
      row = rows[i];
    for (let j = 0; j < 11; j++) {
      const k = fields[j],
        target = row[j];
      let delta = target - c[k];
      if (k === "h" && Math.abs(delta) > Math.PI)
        delta = Math.atan2(Math.sin(delta), Math.cos(delta));
      c[k] =
        blend === 1 || Math.abs(delta) >= 8 ? target : c[k] + delta * blend;
    }
  }
}
export function room({ start, quit, level, onFrame }) {
  const el = (id) => document.getElementById(id),
    dialog = el("lobby"),
    message = el("message"),
    invite = el("invite"),
    go = el("go"),
    copy = el("copy");
  const players = new Map(),
    links = new Map();
  let peer,
    channel,
    timer,
    epoch = 0,
    started = false,
    local = 0,
    host = false,
    last = 0,
    roster = [],
    remoteLevel = 0,
    lastSeen = 0,
    first = true;
  let joining;
  const target = location.hash.match(/^#race=([a-zA-Z0-9-]{20,70})$/)?.[1];
  function close() {
    epoch++;
    clearTimeout(timer);
    links.clear();
    peer?.destroy();
    peer = null;
    channel = null;
    players.clear();
    started = host = false;
    local = last = 0;
    first = true;
    roster = [];
    dialog.close();
  }
  function fail(msg) {
    close();
    quit();
    show(msg);
    go.hidden = false;
    go.textContent = "Try again";
    go.onclick = () => open(joining);
  }
  function show(msg) {
    message.textContent = msg;
    go.hidden = invite.hidden = copy.hidden = true;
    if (!dialog.open) dialog.showModal();
  }
  function send(link, data) {
    if (link?.open && link.bufferSize < 10) link.send(data);
  }
  function update() {
    roster = [0, ...links.keys()];
    if (!started) {
      message.textContent =
        modes[level()] +
        "  ·  " +
        roster.length +
        " / 6 drivers  ·  " +
        (links.size ? "Ready to race" : "Waiting for friends…");
      go.hidden = !links.size;
    }
    for (const [id, c] of links) send(c, { id, roster, level: level() });
  }
  function accept(c, token) {
    c.on("error", () => c.close());
    c.on("open", () => {
      if (token !== epoch) return c.close();
      if (started || links.size >= 5) {
        send(c, { busy: true });
        setTimeout(() => c.close(), 500);
        return;
      }
      let id = 1;
      while (links.has(id)) id++;
      links.set(id, c);
      players.set(id, idle());
      update();
      c.on("data", (p) => {
        if (links.get(id) === c)
          players.set(id, controls(p, players.get(id), performance.now()));
      });
      c.on("close", () => {
        if (links.get(id) !== c) return;
        links.delete(id);
        players.delete(id);
        update();
      });
    });
  }
  function receive(p) {
    if (!p || typeof p !== "object") return;
    if (p.busy) return fail("Room full or race already started.");
    if (
      Number.isInteger(p.id) &&
      p.id > 0 &&
      p.id < 6 &&
      Array.isArray(p.roster) &&
      modes[p.level]
    ) {
      clearTimeout(timer);
      local = p.id;
      roster = p.roster;
      remoteLevel = p.level;
      message.textContent =
        modes[p.level] +
        "  ·  Driver " +
        (local + 1) +
        "  ·  " +
        roster.length +
        " / 6 connected. Waiting for the host…";
      return;
    }
    if (
      !local ||
      !["count", "race", "results", "pause"].includes(p.state) ||
      !Number.isFinite(p.clock) ||
      !Number.isFinite(p.count)
    )
      return;
    if (!onFrame(p, first)) return;
    first = false;
    started = true;
    lastSeen = performance.now();
    dialog.close();
  }
  async function open(id) {
    close();
    joining = id;
    host = !id;
    const token = epoch;
    show(host ? "Creating room…" : "Connecting to the host…");
    timer = setTimeout(
      () =>
        fail("Connection timed out. Check the link or try another network."),
      25000
    );
    try {
      await load();
      if (epoch !== token) return;
      const peerID = "vetta-" + crypto.randomUUID();
      peer = new window.Peer(peerID, { secure: true });
      peer.on("error", (err) => {
        if (
          token === epoch &&
          (!started || !host) &&
          !(started && err.type === "network")
        )
          fail(
            "Unable to connect. Check the host and network. (" + err.type + ")"
          );
      });
      peer.on("connection", (c) => {
        if (host && token === epoch) accept(c, token);
        else c.close();
      });
      peer.on("open", () => {
        if (token !== epoch) return;
        if (host) {
          clearTimeout(timer);
          const url = new URL(
            location.protocol === "file:"
              ? "https://shreekantrauniyar.github.io/vetta-alpine/"
              : location.href
          );
          url.hash = "race=" + peerID;
          if (new URLSearchParams(location.search).get("map") === "city")
            url.searchParams.set("map", "city");
          invite.value = url.href;
          invite.hidden = copy.hidden = false;
          copy.textContent = "Copy invite";
          go.textContent = "Start race";
          go.onclick = () => {
            if (!links.size) return;
            started = true;
            dialog.close();
            start();
          };
          update();
        } else {
          channel = peer.connect(id, { serialization: "json", reliable: true });
          channel.on("data", (p) => {
            if (token === epoch) receive(p);
          });
          channel.on("close", () => {
            if (token === epoch) fail("The host closed the room.");
          });
          channel.on("error", () => {
            if (token === epoch) fail("The connection was interrupted.");
          });
        }
      });
    } catch {
      if (token === epoch)
        fail("Multiplayer needs internet access and WebRTC.");
    }
  }
  copy.onclick = async () => {
    invite.select();
    try {
      await navigator.clipboard.writeText(invite.value);
      copy.textContent = "Copied!";
    } catch {
      copy.textContent = "Select and copy";
    }
  };
  el("leave").onclick = () => {
    close();
    quit();
    if (location.hash.startsWith("#race="))
      history.replaceState(null, "", location.pathname + location.search);
  };
  dialog.oncancel = (e) => {
    e.preventDefault();
    el("leave").click();
  };
  if (target) {
    show("A friend invited you to race.");
    go.hidden = false;
    go.textContent = "Join race";
    go.onclick = () => open(target);
  }
  return {
    players,
    open: () => open(),
    close,
    get active() {
      return started;
    },
    get local() {
      return local;
    },
    get roster() {
      return roster;
    },
    get difficulty() {
      return local ? remoteLevel : level();
    },
    tick(now, state, clock, count, cars, input) {
      if (!started) return;
      if (local) {
        if (now - lastSeen > 20000) return fail("Lost the host connection.");
        if (now - last > 30 || input[4]) {
          send(channel, input);
          last = now;
        }
      } else {
        for (const [id, p] of players)
          if (now - p.seen > 500) players.set(id, idle());
        if (now - last < 33) return;
        last = now;
        const frame = { state, clock, count, cars: pack(cars) };
        for (const c of links.values()) send(c, frame);
      }
    },
  };
}
