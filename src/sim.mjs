import { L, curvature, at, wrap } from "./track.mjs";
const { sin, cos, abs, atan, atan2, min, max, sqrt, exp, tanh, pow } = Math;
export const clamp = (x, a, b) => min(b, max(a, x)),
  sat = (x) => clamp(x, 0, 1);
export const H = 1 / 120;
export const cars = [];
export let clock = 0;
export function reset() {
  clock = 0;
  for (let i = 0; i < 6; i++)
    cars[i] = {
      id: i,
      s: -50 + i * 8.5,
      d: i % 2 ? -2.55 : 2.55,
      h: 0,
      u: 0,
      v: 0,
      w: 0,
      steer: 0,
      ax: 0,
      ay: 0,
      roll: 0,
      pitch: 0,
      bounce: 0,
      spin: 0,
      rpm: 1100,
      gear: 1,
      shift: 0,
      gas: 0,
      brake: 0,
      slip: 0,
      impact: 0,
      stuck: 0,
      ghost: 0,
      lane: 0,
      pass: 0,
      path: i % 2 ? -2.55 : 2.55,
      lap: 1,
      last: 0,
      best: 0,
      finish: 0,
      times: [0, 0, 0],
    };
}
function recover(c) {
  c.d = clamp(c.d, -4, 4);
  c.h = c.v = c.w = c.steer = c.stuck = 0;
  c.u = 1;
  c.ghost = 2;
  c.gear = 1;
  c.lane = 0;
  c.pass = 0;
}
function drive(c, turn, gas, brake, hand, dt) {
  let p = at(c.s),
    speed = abs(c.u),
    off = sat((abs(c.d) - 7.8) * 1.6),
    kerb = abs(c.d) > 6.96 && abs(c.d) < 8.1 ? 1 : 0;
  let mu = (1.23 + 0.000068 * speed * speed) * (1 - 0.61 * off - 0.09 * kerb);
  let limit = min(0.56, 31 / (speed * speed + 36) + 0.028);
  let target = turn * limit;
  c.steer +=
    (target - c.steer) * (1 - exp(-dt * (abs(target) < abs(c.steer) ? 13 : 8)));
  let ratio = 0;
  if (c.gear == 1) ratio = 348;
  if (c.gear == 2) ratio = 242;
  if (c.gear == 3) ratio = 182;
  if (c.gear == 4) ratio = 147;
  if (c.gear == 5) ratio = 122;
  if (c.gear == 6) ratio = 103;
  c.shift = max(0, c.shift - dt);
  c.gas = gas;
  c.brake = brake;
  let rpm = max(
    1050 + gas * min(3000, 3200 / (1 + speed * 0.22)),
    speed * ratio
  );
  if (c.shift <= 0) {
    if (rpm > 8010 && c.gear < 6) {
      c.gear++;
      c.shift = 0.155;
    } else if (rpm < 4510 && c.gear > 1) {
      c.gear--;
      c.shift = 0.11;
    }
  }
  c.rpm += (min(8330, rpm) * (c.shift > 0.07 ? 0.89 : 1) - c.rpm) * dt * 19;
  let thrust =
    min(8.9, 294 / max(20, speed)) *
    (0.8 + 0.2 * sin(clamp((c.rpm - 2200) / 8000, 0, 1) * 3.14)) *
    (c.shift > 0 ? 0.23 : 1) *
    gas;
  let reverse = c.u < 0.1 && brake > 0 && gas == 0 ? 1 : 0;
  let sign = c.u >= 0 ? 1 : -1;
  let demand =
    thrust - brake * (reverse ? 4.1 : sign * 13.8) - sign * hand * 5.8;
  if (c.u < 0 && gas > 0) demand = gas * 11;
  if (c.u < -10 && reverse) demand = 0;
  let load = clamp(0.485 - (c.ax * 0.119) / 9.81, 0.26, 0.72);
  let maxA = mu * 9.81;
  let lon = clamp(demand, -maxA * 0.97, maxA * 0.97);
  let front = lon < 0 ? load : 0.16;
  let fa = maxA * load,
    ra = maxA * (1 - load);
  let fx = lon * front,
    rx = clamp(lon - fx, -ra * 0.985, ra * 0.985);
  let fg = sqrt(max(0.075 * fa * fa, fa * fa - fx * fx));
  let rg = sqrt(max(0.095 * ra * ra, ra * ra - rx * rx)) * (1 - 0.83 * hand);
  let af = c.steer * sign - atan((c.v + 1.38 * c.w) / max(4, speed)),
    ar = -atan((c.v - 1.3 * c.w) / max(4, speed));
  let fy = fg * tanh(af * 13) * (1 - 0.19 * sat((abs(af) - 0.16) * 3));
  let ry = rg * tanh(ar * 15) * (1 - 0.27 * sat((abs(ar) - 0.16) * 3));
  let drag =
    c.u * speed * 0.00046 +
    c.u * (0.008 + off * 0.186) +
    tanh(c.u) * (0.17 + 0.72 * (1 - gas) + off * 1.15);
  let ax = fx + rx - drag - fy * sin(c.steer) - 9.81 * p.g;
  let ay = fy * cos(c.steer) + ry;
  c.ax += (ax - c.ax) * dt * 9;
  c.ay += (ay - c.ay) * dt * 11;
  c.u += dt * (ax + c.v * c.w);
  c.v += dt * (ay - c.u * c.w);
  let yaw = clamp(
    (c.steer * c.u) / (2.68 + 0.00145 * speed * speed),
    -maxA / max(4, speed),
    maxA / max(4, speed)
  );
  let esc = (1 - hand) * (1 - 0.62 * off);
  c.w +=
    dt *
    ((1.38 * fy - 1.3 * ry) / 1.43 -
      0.42 * c.w +
      esc * (7 * (yaw - c.w) - 9 * ar));
  let slow = sat((6 - speed) / 4);
  c.w += ((c.u * c.steer) / 2.68 - c.w) * slow * dt * 24;
  c.v *= 1 - slow * dt * 19;
  if (gas + brake == 0 && speed < 0.23) c.u = 0;
  let along = (c.u * cos(c.h) - c.v * sin(c.h)) / max(0.56, 1 - c.d * p.k);
  c.h = wrap(c.h + (c.w - p.k * along) * dt);
  c.d += dt * (c.u * sin(c.h) + c.v * cos(c.h));
  c.s += dt * along;
  c.roll += (-c.ay * 0.005 - c.roll) * dt * 7;
  c.pitch += (c.ax * 0.0045 - c.pitch) * dt * 8;
  c.spin += (dt * c.u) / 0.342;
  c.bounce = kerb * 0.019 * sin(c.s * 3.9) + off * 0.026 * sin(c.s * 5);
  c.slip =
    sat((max(abs(af), abs(ar)) - 0.092) * 7 + hand * 0.8 + off * 0.4) *
    sat(speed / 8);
  c.impact = max(0, c.impact - dt * 3);
  c.ghost = max(0, c.ghost - dt);
  if (abs(c.d) > 11.15) {
    let side = c.d > 0 ? 1 : -1;
    let hit = abs(c.u * sin(c.h) + c.v * cos(c.h));
    c.d = side * 11.14;
    c.impact = sat(hit / 9);
    c.u *= 0.91 - 0.53 * abs(sin(c.h));
    c.v = -side * min(3, hit * 0.3);
    c.w *= 0.15;
    c.h = -side * 0.082;
  }
  if (c.s >= L * c.lap && c.finish == 0) {
    let t = clock - c.last;
    c.times[c.lap - 1] = t;
    c.last = clock;
    if (c.best == 0 || t < c.best) c.best = t;
    if (c.lap == 3) c.finish = clock;
    else c.lap++;
  }
}
function pilot(c, dt, level) {
  let pace = (0.84 + 0.016 * ((c.id * 5 + 5) % 6)) * [0.76, 0.9, 1][level],
    speed = max(0, c.u),
    look = clamp(8 + 0.51 * speed, 9, 34);
  let goal = 76 * pace;
  for (let j = 0; j < 32; j++) {
    let dist = j * 7,
      curv = abs(curvature(c.s + dist));
    goal = min(
      goal,
      sqrt(
        (10.35 * pace * pace) / max(0.001, curv) +
          14.4 * max(0, dist - speed * 0.47)
      )
    );
  }
  let line =
    (c.id % 2 ? -1 : 1) * 1.95 +
    clamp(
      58 * curvature(c.s + look) - 48 * curvature(c.s + look + 34),
      -1.1,
      1.1
    );
  let ahead = 44,
    other = 0;
  c.pass = max(0, c.pass - dt);
  for (let i = 0; i < 6; i++) {
    let b = cars[i],
      gap = (wrap(((b.s - c.s) * 6.283185307) / L) * L) / 6.283185307;
    if (i == c.id || b.ghost > 0 || b.finish > 0) continue;
    if (gap > 0 && gap < ahead && abs(c.d - b.d) < 2.65) {
      ahead = gap;
      other = i;
    }
  }
  if (ahead < 27 && c.pass <= 0 && abs(curvature(c.s + 22)) < 0.009) {
    let b = cars[other];
    if (speed > b.u + 0.3 || ahead < 13) {
      c.lane = b.d > 0 ? -2.65 : 2.65;
      c.pass = 3.5;
    }
  }
  if (c.pass > 0) line = c.lane;
  if (c.s < 58) line = c.id % 2 ? -2.45 : 2.45;
  for (let i = 0; i < 6; i++) {
    let b = cars[i],
      gap = (wrap(((b.s - c.s) * 6.283185307) / L) * L) / 6.283185307;
    if (i == c.id || b.ghost > 0 || b.finish > 0) continue;
    let sep = b.d - c.d;
    if (gap > 0 && gap < 26 && abs(sep) < 2.85)
      goal = min(goal, max(0, b.u + (gap - 9) * 0.91));
    if (abs(gap) < 12 && abs(sep) > 1.7 && abs(sep) < 4.1) {
      if (sep > 0) line = min(line, b.d - 3.35);
      else line = max(line, b.d + 3.35);
    }
  }
  line = clamp(line, -4.75, 4.75);
  c.path += clamp(line - c.path, -dt * 3.4, dt * 3.4);
  line = c.path;
  if (abs(c.d) > 6) goal = min(goal, 19);
  let p = at(c.s, c.d),
    q = at(c.s + look, line);
  let angle = wrap(atan2(q.x - p.x, p.z - q.z) - p.a - c.h);
  let turn =
    ((5.36 * sin(angle)) / look +
      0.0016 * speed * speed * curvature(c.s + look * 0.45) -
      0.018 * c.w) /
    min(0.56, 31 / (speed * speed + 36) + 0.028);
  if (speed < 1.3 || abs(c.h) > 1.15) c.stuck += dt;
  else c.stuck = 0;
  if (c.stuck > 2.8 || abs(c.d) > 10.9) recover(c);
  let error = goal - speed;
  drive(
    c,
    clamp(turn, -1, 1),
    sat(error * 0.56) * pace,
    sat(-error * 0.33),
    0,
    dt
  );
  let yaw = clamp(
    (2 * sin(angle) * speed) / look,
    -12 / max(5, speed),
    12 / max(5, speed)
  );
  c.w += (yaw - c.w) * dt * 12;
  c.v *= 1 - dt * 4;
}

// Blend a look-ahead racing line with the driver's input. Always allow braking,
// reversing and the handbrake without intervention.
function assisted(c, turn, gas, brake, hand, dt, level) {
  if (level === 2 || hand || c.u < 0 || Math.abs(c.h) > 1.4)
    return drive(c, turn, gas, brake, hand, dt);
  const easy = level === 0,
    speed = c.u,
    look = clamp(8 + speed * 0.52, 9, 35);
  const p = at(c.s, c.d),
    q = at(c.s + look, clamp(c.d * 0.88, -4, 4));
  const angle = wrap(atan2(q.x - p.x, p.z - q.z) - p.a - c.h);
  const curve = (2 * sin(angle)) / look;
  const limit = min(0.56, 31 / (speed * speed + 36) + 0.028);
  const assist = clamp(
    (curve * 2.68 +
      0.0016 * speed * speed * curvature(c.s + look * 0.45) -
      0.018 * c.w) /
      limit,
    -1,
    1
  );
  let goal = easy ? 58 : 68;
  for (let j = 0; j < 30; j++) {
    const dist = j * 7;
    goal = min(
      goal,
      sqrt(
        (easy ? 7.5 : 9.8) / max(0.001, abs(curvature(c.s + dist))) +
          14 * max(0, dist - speed * 0.5)
      )
    );
  }
  const slow = sat((speed - goal) * 0.38);
  const strength = easy ? 0.96 : 0.54;
  const input = clamp(assist * strength + turn * (easy ? 0.67 : 0.9), -1, 1);
  drive(
    c,
    input,
    gas * (1 - slow),
    max(brake, slow * (easy ? 0.95 : 0.72)),
    hand,
    dt
  );
  const yaw = clamp(
    curve * speed + turn * min(speed * 0.15, 10 / max(5, speed)),
    -12 / max(5, speed),
    12 / max(5, speed)
  );
  c.w += (yaw - c.w) * dt * (easy ? 13 : 6);
  c.v *= 1 - dt * (easy ? 5 : 2);
}
const steeringRates = [5.8, 4.8, 3.8];
export function steerTowards(current, target, dt, level) {
  const delta = dt * (target * current > 0 ? steeringRates[level] : 8.5);
  return current + clamp(target - current, -delta, delta);
}
export function step(
  turn,
  gas,
  brake,
  hand,
  rescue,
  auto,
  dt,
  level = 2,
  guests = new Map()
) {
  clock += dt;
  for (const c of cars) {
    const remote = guests.get(c.id);
    if (!c.finish && ((c.id === 0 && !auto) || remote)) {
      const input = remote || { turn, gas, brake, hand, rescue };
      if (input.rescue) {
        recover(c);
        input.rescue = false;
      }
      const steering = remote
        ? (c.remoteSteer = steerTowards(
            c.remoteSteer ?? 0,
            input.turn,
            dt,
            level
          ))
        : turn;
      assisted(c, steering, input.gas, input.brake, input.hand, dt, level);
    } else pilot(c, dt, level);
  }
  for (let i = 0; i < 6; i++)
    for (let j = i + 1; j < 6; j++) {
      let a = cars[i],
        b = cars[j];
      let dx = b.d - a.d,
        dz = (wrap(((b.s - a.s) * 6.283185307) / L) * L) / 6.283185307;
      if (
        abs(dz) > 4.56 ||
        abs(dx) > 2.02 ||
        a.ghost + b.ghost > 0 ||
        a.finish + b.finish > 0
      )
        continue;
      if (2.02 - abs(dx) < 4.56 - abs(dz)) {
        let side = dx > 0 ? 1 : -1,
          push = (2.025 - abs(dx)) * 0.5 * side;
        a.d -= push;
        b.d += push;
        let hit = max(0, side * (a.v + a.u * sin(a.h) - b.v - b.u * sin(b.h)));
        a.v -= side * hit * 0.56;
        b.v += side * hit * 0.56;
        a.impact = b.impact = sat(hit / 6);
      } else {
        let side = dz > 0 ? 1 : -1,
          push = (4.565 - abs(dz)) * 0.5 * side;
        a.s -= push;
        b.s += push;
        let hit = max(0, side * (a.u - b.u));
        a.u -= side * hit * 0.59;
        b.u += side * hit * 0.59;
        a.impact = b.impact = sat(hit / 7);
      }
    }
}
export function rank(c) {
  let r = 1;
  for (let i = 0; i < 6; i++) {
    let b = cars[i];
    if (
      b.finish > 0
        ? c.finish == 0 || b.finish < c.finish
        : c.finish == 0 && b.s > c.s
    )
      r++;
  }
  return r;
}
export { recover };
reset();
