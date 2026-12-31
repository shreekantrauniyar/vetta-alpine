import { room, restore, blendRemote } from "./room.mjs";
import { touchPad } from "./input.mjs";
import * as T from "three";
import {
  cars,
  step,
  reset,
  H,
  clock,
  rank,
  clamp,
  steerTowards,
} from "./sim.mjs";
import { city, at, L, wrap, circuitLink, curvature } from "./track.mjs";
import { hud } from "./hud.mjs";
import { unlock, sound } from "./sound.mjs";
import { makeScene, environment } from "./scene.mjs";
async function boot() {
  const asset = window.assets,
    files = (asset ? Object.keys(asset) : window.files).filter((k) =>
      city
        ? ![
            "track",
            "monte.png",
            "fir0.png",
            "fir1.png",
            "fir2.png",
            "grass.png",
          ].includes(k)
        : ![
            "city",
            "beams.png",
            "arcade.png",
            "festoon.png",
            "nova.png",
            "facade.png",
            "bay.png",
          ].includes(k)
    );
  if (city) document.title = "VETTA • Nova Mare GT";
  const status = document.getElementById("status");
  const touch =
    matchMedia("(pointer: coarse)").matches || navigator.maxTouchPoints > 0;
  let lite = touch;
  try {
    lite =
      (localStorage.getItem("vetta-mode") || (touch ? "lite" : "high")) ===
      "lite";
  } catch {}
  let loaded = 0;
  const progress = () =>
    (status.textContent =
      "Loading circuit  " + Math.round((100 * ++loaded) / files.length) + "%");
  const binary = async (key) => {
    if (asset) return Uint8Array.from(atob(asset[key]), (c) => c.charCodeAt(0));
    const r = await fetch("./assets/" + key + "?v=3.2");
    if (!r.ok) throw Error("Missing asset " + key);
    return r.arrayBuffer();
  };
  let tex = {},
    loader = new T.TextureLoader();
  const [hdr, track] = await Promise.all([
    unzip("hdr"),
    unzip(city ? "city" : "track"),
    ...files
      .filter((x) => x.endsWith(".png"))
      .map(async (k) => {
        let map = await loader.loadAsync(
          asset
            ? "data:image/png;base64," + asset[k]
            : "./assets/" + k + "?v=3.2"
        );
        progress();
        map.wrapS = map.wrapT = T.RepeatWrapping;
        map.anisotropy = 16;
        map.colorSpace = T.SRGBColorSpace;
        tex[k.slice(0, -4)] = map;
      }),
  ]);
  async function unzip(key) {
    let data = await binary(key);
    progress();
    return new Response(
      new Blob([data]).stream().pipeThrough(new DecompressionStream("gzip"))
    ).arrayBuffer();
  }
  let env = environment(hdr);
  let { fx, scene, camera, animate, clear, setPerformance } = makeScene(
    track,
    tex,
    env
  );
  window.assets = null;
  let renderer = new T.WebGLRenderer({
    canvas: document.getElementById("road"),
    antialias: !lite,
    powerPreference: "high-performance",
  });
  renderer.shadowMap.enabled = !lite;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.07;
  const canvas = document.getElementById("ui"),
    ctx = canvas.getContext("2d");
  let width,
    height,
    ratio = 1;
  let quality = 1,
    elapsed = 0,
    samples = 0,
    fastWindows = 0;
  function resolution() {
    const maxWidth = lite ? 1280 : 2240;
    const pixelRatio =
      Math.min(
        ratio,
        maxWidth / width,
        Math.sqrt((lite ? 921600 : 2073600) / (width * height))
      ) * quality;
    renderer.setDrawingBufferSize(width, height, pixelRatio);
  }
  function sample(dt) {
    if (dt <= 0 || document.hidden || state !== "race") {
      samples = elapsed = fastWindows = 0;
      return;
    }
    samples++;
    elapsed += dt;
    if (elapsed < 1.25) return;
    const fps = samples / elapsed;
    fastWindows = fps > 56 ? fastWindows + 1 : 0;
    const next = clamp(
      quality + (fps < 50 ? -0.1 : fastWindows >= 4 ? 0.05 : 0),
      lite ? 0.65 : 0.75,
      1
    );
    if (next !== quality) {
      quality = next;
      resolution();
      fastWindows = 0;
    }
    elapsed = samples = 0;
  }
  setPerformance(lite);
  let menuKey;
  function resize() {
    menuKey = null;
    width = innerWidth;
    height = innerHeight;
    ratio = Math.min(window.devicePixelRatio || 1, lite ? 1.25 : 2);
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    resolution();
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  }
  addEventListener("resize", resize);
  resize();
  let state = "menu",
    last = 0,
    carry = 0,
    count = 3,
    view = "chase",
    buttons = [],
    hover = "",
    best = 0,
    muted = false,
    steer = 0,
    old = [],
    rescue = 0;
  const pad = touchPad(act, unlock);
  let keys = new Set(),
    key = (...arr) => arr.some((k) => keys.has(k) || pad.has(k));
  try {
    muted = localStorage.getItem("vetta-muted") === "1";
  } catch {}
  let prior = "race";
  let level = 0,
    remoteClock = 0,
    remoteRows = null,
    blendLeft = 0,
    guestMenu = false;
  const lobby = document.getElementById("lobby");
  function setLevel(i) {
    level = [0, 1, 2].includes(i) ? i : 0;
    best = 0;
    try {
      localStorage.setItem("vetta-level", level);
      best =
        +localStorage.getItem(
          (city ? "vetta-city-best-" : "vetta-best-") + level
        ) || 0;
    } catch {}
  }
  try {
    setLevel(Number(localStorage.getItem("vetta-level")));
  } catch {}
  const net = room({
    level: () => level,
    start: () => {
      unlock();
      act("start");
    },
    quit: () => act("menu"),
    onFrame: (packet, first) => {
      const restart =
        packet.state === "count" &&
        (packet.clock < remoteClock ||
          (state !== "count" && state !== "pause"));
      if (!restore(packet.cars, cars, first || restart ? 1 : 0)) return false;
      if (first || restart) {
        clear();
        guestMenu = false;
      }
      remoteClock = packet.clock;
      count = packet.count;
      remoteRows = packet.cars;
      blendLeft = first || restart ? 0 : 1 / 30;
      state =
        packet.state === "results" && !cars[net.local].finish
          ? "race"
          : packet.state;
      if (cars[net.local].finish) state = "results";
      return true;
    },
  });
  function act(id) {
    if (lobby.open) return;
    if (state === "menu" && ["map", "city", "alpine"].includes(id)) {
      const next = id === "map" ? !city : id === "city";
      if (next === city) return;
      status.textContent = next ? "Loading Nova Mare…" : "Loading Monte Riva…";
      document.getElementById("boot").hidden = false;

      location.assign(circuitLink(location.href, next));
      return;
    }
    if (id === "menu") {
      net.close();
      guestMenu = false;
      remoteRows = null;
      setLevel(level);
    }
    if (net.local && ["start", "resume", "accept", "pause"].includes(id)) {
      if (id === "pause") guestMenu = !guestMenu;
      if (id === "resume" || id === "accept") guestMenu = false;
      return;
    }
    if (state === "menu" && id?.startsWith("level")) {
      setLevel(+id.slice(-1));
      return;
    }
    if (state === "menu" && id === "friends") {
      net.open();
      return;
    }
    if (id == "quality") {
      lite = !lite;
      if (lite) fx.release();
      quality = 1;
      setPerformance(lite);
      renderer.shadowMap.enabled = !lite;
      resize();
      try {
        localStorage.setItem("vetta-mode", lite ? "lite" : "high");
      } catch {}
      return;
    }
    if (id == "mute") {
      muted = !muted;
      try {
        localStorage.setItem("vetta-muted", muted ? "1" : "0");
      } catch {}
      return;
    }
    if (id == "camera") {
      view = view == "hood" ? "chase" : "hood";
      return;
    }
    if (id == "recover") {
      rescue = state == "race" ? 1 : 0;
      return;
    }
    if (id == "pause") {
      if (state == "pause") state = prior;
      else if (["race", "count"].includes(state)) {
        prior = state;
        state = "pause";
        pad.clear();
      } else if (state == "results") act("menu");
      return;
    }
    if (id == "resume") {
      state = prior;
      return;
    }
    if (id == "start" || id == "menu") {
      reset();
      clear();
      carry = 0;
      count = 3;
      steer = 0;
      rescue = 0;
      state = id == "menu" ? "menu" : "count";
      hover = "";
      return;
    }
    if (id == "accept" && ["menu", "pause", "results"].includes(state))
      act(state == "pause" ? "resume" : "start");
  }
  addEventListener("keydown", (e) => {
    if (lobby.open) return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (
      ["Space", "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(
        e.code
      )
    )
      e.preventDefault();
    if (e.repeat) return;
    unlock();
    keys.add(e.code);
    act(
      {
        Enter: "accept",
        Digit1: "level0",
        Digit2: "level1",
        Digit3: "level2",
        KeyF: "friends",
        KeyC: "camera",
        KeyR: "recover",
        KeyP: "pause",
        Escape: "pause",
        KeyT: "map",
        KeyG: "quality",
        KeyM: "mute",
        KeyN: "start",
        KeyQ: "menu",
      }[e.code]
    );
  });
  addEventListener("keyup", (e) => keys.delete(e.code));
  function suspend() {
    keys.clear();
    pad.clear();
    if (!net.local && ["race", "count"].includes(state)) act("pause");
    sound(cars, "pause", true, []);
  }
  addEventListener("blur", suspend);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) suspend();
  });
  addEventListener("resize", () => {
    if (touch && innerHeight > innerWidth) suspend();
  });
  renderer.domElement.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    suspend();
    fail(Error("Graphics context lost"));
  });
  function hit(e) {
    let x = e.clientX * ratio,
      y = e.clientY * ratio;
    return (
      buttons.find(
        (b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h
      )?.id || ""
    );
  }
  canvas.onpointermove = (e) => {
    hover = hit(e);
    canvas.style.cursor = hover ? "pointer" : "default";
  };
  canvas.onpointerdown = (e) => {
    unlock();
    act(hit(e));
  };
  document.getElementById("boot").hidden = true;
  // Returning via browser history can restore the switching overlay.
  addEventListener("pageshow", (event) => {
    if (event.persisted) {
      document.getElementById("boot").hidden = true;
      menuKey = null;
    }
  });
  let lastDraw = -1000,
    previousState = "";
  let nextFrame = 0;
  function frame(ms) {
    // Keep high-refresh screens from drawing redundant frames.
    if (ms + 1 < nextFrame) {
      requestAnimationFrame(frame);
      return;
    }
    nextFrame = (ms - nextFrame > 16 ? ms : nextFrame) + 1000 / 60;
    let t = ms / 1000,
      dt = last ? Math.min(0.1, t - last) : 0;
    last = t;
    sample(dt);
    let gp;
    try {
      gp = Array.from(navigator.getGamepads?.() || []).find(Boolean);
    } catch {}
    let buttonsNow = gp?.buttons || [],
      value = (i) => buttonsNow[i]?.value || 0;
    for (let [j, id] of [
      [0, "accept"],
      [1, "recover"],
      [3, "camera"],
      [9, "pause"],
      [8, "menu"],
      [5, "start"],
    ]) {
      if (value(j) > 0.5 && !old[j]) {
        unlock();
        act(id);
      }
      old[j] = value(j) > 0.5;
    }
    if (!net.local && state == "count") {
      count -= dt;
      if (count <= 0) {
        state = "race";
        carry = -count;
        dt = 0;
      }
    }
    const axis = gp?.axes[0] || 0;
    const turn =
      Math.abs(axis) > 0.105
        ? Math.sign(axis) * Math.pow((Math.abs(axis) - 0.105) / 0.895, 1.38)
        : Number(key("KeyD", "ArrowRight")) - Number(key("KeyA", "ArrowLeft"));
    if (net.local) {
      const ready = state === "race" && !guestMenu && !document.hidden;
      net.tick(
        ms,
        state,
        clock,
        count,
        cars,
        ready
          ? [
              turn,
              Math.max(+key("KeyW", "ArrowUp"), value(7)),
              Math.max(+key("KeyS", "ArrowDown"), value(6)),
              +key("Space") || value(2),
              +rescue,
            ]
          : [0, 0, 0, 0, 0]
      );
      rescue = 0;
      if (remoteRows && blendLeft > 0) {
        blendRemote(remoteRows, cars, Math.min(1, dt / blendLeft));
        blendLeft = Math.max(0, blendLeft - dt);
      }
    } else if (state == "race" || state == "results") {
      count -= dt;
      carry += dt;
      let gas = Math.max(+key("KeyW", "ArrowUp"), value(7)),
        brake = Math.max(+key("KeyS", "ArrowDown"), value(6)),
        hand = +key("Space") || value(2);
      while (carry >= H) {
        steer = steerTowards(steer, turn, H, level);
        step(steer, gas, brake, hand, rescue, false, H, level, net.players);
        rescue = 0;
        carry -= H;
        if (cars[0].finish && state == "race") {
          state = "results";
          if (!net.active && (!best || cars[0].best < best)) {
            best = cars[0].best;
            try {
              localStorage.setItem(
                (city ? "vetta-city-best-" : "vetta-best-") + level,
                String(best)
              );
            } catch {}
          }
        }
      }
    }
    if (!net.local) net.tick(ms, state, clock, count, cars);
    const shown = guestMenu ? "pause" : state;
    let p = cars[net.local],
      dist = cars.map((c) =>
        Math.hypot(
          (wrap(((c.s - p.s) * Math.PI * 2) / L) * L) / (2 * Math.PI),
          p.d - c.d
        )
      );
    sound(cars, shown, muted, dist, net.local);
    // Keep control polling and network updates live even on a static pause screen.
    if (
      state !== previousState ||
      !["menu", "pause", "results"].includes(state) ||
      ms - lastDraw >= (state === "pause" ? 250 : 33)
    ) {
      lastDraw = ms;
      previousState = state;
      animate(
        cars,
        state == "menu" || state == "results" ? "menu" : view,
        state,
        count,
        t,
        state == "pause" ? 0 : dt,
        net.local
      );
      if (lite) renderer.render(scene, camera);
      else
        fx.render(renderer, scene, camera, at(p.s), shown === "race" ? p.u : 0);
    }
    let warn = "";
    if (shown === "race") {
      if (Math.abs(p.h) > 1.54 || p.u < -1) warn = "WRONG WAY";
      else if (Math.abs(p.d) > 7.65) warn = "LOW GRIP";
      else
        for (let j = 0; j < 15; j++) {
          let bend = curvature(p.s + j * 9);
          if (p.u * p.u > 11 / Math.max(0.0005, Math.abs(bend)) + j * 9 * 16) {
            warn = bend > 0 ? "BRAKE    ››" : "‹‹    BRAKE";
            break;
          }
        }
    }
    if (shown !== "menu") for (let c of cars) c.rank = rank(c);
    pad.show(touch && ["count", "race"].includes(shown));
    // The menu overlay is a separate canvas. Only the 3D scene moves at idle.
    const keyForMenu =
      shown === "menu"
        ? [hover, muted, lite, net.difficulty, best, !!gp].join("/")
        : null;
    if (!keyForMenu || keyForMenu !== menuKey)
      buttons = hud(ctx, canvas.width, canvas.height, {
        posters: tex.circuits.image,
        state: shown,
        level: net.difficulty,
        local: net.local,
        roster: net.roster,
        guestMenu,
        car: cars,
        clock: net.local ? remoteClock : clock,
        count,
        muted,
        hover,
        best,
        warning: warn,
        pad: !!gp,
        touch,
        lite,
      });
    menuKey = keyForMenu;
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
function fail(err) {
  console.error(err);
  document.getElementById("boot").hidden = false;
  document.getElementById("status").textContent =
    location.protocol === "file:" && !window.assets && window.files
      ? "Run npm start or open Vetta-GT.html."
      : "Could not load the race. Check WebGL 2 and your connection.";
  document.getElementById("retry").hidden = false;
}
document.getElementById("retry").onclick = () => location.reload();
boot().catch(fail);
