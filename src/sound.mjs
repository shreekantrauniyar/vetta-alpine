let ctx,
  main,
  channels = [],
  noise = [],
  impact = 0,
  lastGear = 1;
export function unlock() {
  if (ctx) {
    ctx.resume();
    return;
  }
  try {
    ctx = new AudioContext();
    main = ctx.createGain();
    main.gain.value = 0;
    let comp = ctx.createDynamicsCompressor();
    main.connect(comp);
    comp.connect(ctx.destination);
    function gain(dest = main) {
      let g = ctx.createGain();
      g.gain.value = 0;
      g.connect(dest);
      return g;
    }
    for (let i = 0; i < 6; i++) {
      let low = ctx.createBiquadFilter();
      low.type = "lowpass";
      low.Q.value = 1.5;
      let level = gain();
      low.connect(level);
      let osc = (i == 0 ? [0.5, 1, 1.5, 2, 3, 4, 5.99, 8.03] : [1, 2, 4]).map(
        (h, j) => {
          let g = gain(low);
          g.gain.value = [0.36, 0.55, 0.11, 0.41, 0.12, 0.2, 0.088, 0.048][j];
          let o = ctx.createOscillator();
          o.type = j == 1 ? "triangle" : j == 3 ? "sawtooth" : "sine";
          o.connect(g);
          o.start();
          return [o, h];
        }
      );
      channels.push({ osc, low, level });
    }
    let buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate),
      data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    for (let [freq, q] of [
      [380, 0.42],
      [1650, 3.4],
      [95, 0.84],
      [820, 12],
      [160, 0.68],
    ]) {
      let src = ctx.createBufferSource(),
        bp = ctx.createBiquadFilter(),
        vol = gain();
      src.buffer = buf;
      src.loop = true;
      bp.type = "bandpass";
      bp.frequency.value = freq;
      bp.Q.value = q;
      src.connect(bp);
      bp.connect(vol);
      src.start();
      noise.push({ bp, vol });
    }
  } catch {
    ctx = null;
  }
}
export function sound(list, state, mute, dist, local = 0) {
  if (!ctx) return;
  let t = ctx.currentTime,
    p = list[local],
    k = Math.min(1, Math.abs(p.u) / 64);
  function set(param, v, s = 0.045) {
    param.setTargetAtTime(v, t, s);
  }
  set(main.gain, mute || !["race", "count"].includes(state) ? 0 : 0.59);
  channels.forEach(({ osc, low, level }, j) => {
    let idx = j === 0 ? local : j === local ? 0 : j;
    let c = list[idx],
      rpm = c.rpm * (1 + 0.003 * Math.sin(t * 37 + j));
    for (let [o, h] of osc) set(o.frequency, (rpm / 60) * h, 0.023);
    set(low.frequency, 250 + rpm * 0.15 + c.gas * 870);
    set(
      level.gain,
      j
        ? 0.147 / (1 + 0.012 * (dist[idx] ?? 500) ** 2)
        : 0.265 + 0.23 * c.gas - 0.094 * (c.shift > 0)
    );
  });
  if (p.impact > impact + 0.12 || lastGear != p.gear) {
    let g = noise[2].vol.gain;
    g.cancelScheduledValues(t);
    g.setValueAtTime(0.21 + p.impact * 2.2, t);
    g.exponentialRampToValueAtTime(0.0003, t + 0.18);
  }
  impact = p.impact;
  lastGear = p.gear;
  set(noise[0].vol.gain, k * k * 0.38);
  set(noise[1].vol.gain, p.slip * 0.34);
  set(noise[3].vol.gain, p.slip * 0.46);
  set(noise[3].bp.frequency, 873 + Math.sin(t * 51) * 32 + p.slip * 197);
  set(noise[4].vol.gain, k * (Math.abs(p.d) > 7.35 ? 0.74 : 0.122));
}
