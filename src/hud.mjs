import { lettering } from "./lettering.mjs";
import { city, at, road, L } from "./track.mjs";
import { names, colors } from "./pose.mjs";
const ink = "#0b1016ed",
  white = "#f8f7f2",
  orange = "#ff592c",
  silver = "#c6cdd1",
  fade = "#0b1016bd";
export const time = (t) =>
  Math.floor(t / 60) + ":" + (t % 60).toFixed(3).padStart(6, "0");
export function hud(
  c,
  W,
  H,
  {
    state,
    car: list,
    clock,
    count,
    muted,
    hover,
    best,
    warning = "",
    pad = false,
    touch = false,
    lite = false,
    level = 0,
    local = 0,
    roster = [],
    guestMenu = false,
  }
) {
  let scale = Math.min(W / 1120, H / 660),
    w = W / scale,
    h = H / scale,
    l = 46,
    r = w - 46,
    m = w / 2,
    p = list[local];
  c.setTransform(scale, 0, 0, scale, 0, 0);
  c.clearRect(0, 0, w, h);
  let buttons = [];
  const box = (x, y, a, b, color) => {
    c.fillStyle = color;
    c.fillRect(x, y, a, b);
  };
  function word(
    str,
    x,
    y,
    size = 14,
    color = white,
    align = "left",
    italic = false,
    weight = 700
  ) {
    c.font =
      (italic ? "italic " : "") + weight + " " + size + "px Arial, sans-serif";
    c.textAlign = align;
    c.textBaseline = "middle";
    c.fillStyle = color;
    c.fillText(str, x, y);
  }
  function stripe(x, y, width, height, col) {
    c.save();
    c.translate(x, y);
    c.transform(1, 0, -0.284, 1, 0, 0);
    box(0, 0, width, height, col);
    c.restore();
  }
  function button(id, title, x, y, a, main = false) {
    buttons.push({
      id,
      x: x * scale,
      y: y * scale,
      w: a * scale,
      h: 50 * scale,
    });
    let active = hover == id;
    box(x, y, a, 50, active ? white : main ? orange : ink);
    word(
      title,
      x + 19,
      y + 26,
      16,
      active ? "#11161b" : white,
      "left",
      true,
      900
    );
    word("›", x + a - 25, y + 23, 30, active ? "#11161b" : white, "center");
  }
  function brand(x, y) {
    for (let j = 0; j < 3; j++) stripe(x + 6 + j * 10, y, 7, 17, orange);
    lettering(c, "VETTA", x + 40, y + 1, 15, white, 14);
  }
  function route(x, y, k, dots) {
    x += 13 * k;
    y += 450 * k;
    c.lineJoin = "round";
    c.beginPath();
    for (let j = 0; j < road.length; j += 5) {
      const a = road[j];
      c.lineTo(x + a.x * k, y + a.z * k);
    }
    c.closePath();
    for (let [color, b] of [
      ["#0d1117ab", 7],
      ["#e2e3e4d9", 3.05],
    ]) {
      c.strokeStyle = color;
      c.lineWidth = b;
      c.stroke();
    }
    function dot(a, b, r, col) {
      c.beginPath();
      c.arc(a, b, r, 0, Math.PI * 2);
      c.fillStyle = col;
      c.fill();
      c.lineWidth = 1.5;
      c.strokeStyle = ink;
      c.stroke();
    }
    if (dots)
      for (let i = 5; i >= 0; i--) {
        let a = at(list[i].s);
        dot(
          x + a.x * k,
          y + a.z * k,
          i === local ? 6 : 4.4,
          i === local ? orange : roster.includes(i) ? "#39efff" : white
        );
      }
    else dot(x, y, 5.2, orange);
  }
  if (state == "menu" || state == "pause" || state == "results") {
    let g = c.createLinearGradient(0, 0, w * 0.66, 0);
    g.addColorStop(0, "#070c13fa");
    g.addColorStop(0.42, "#090e15df");
    g.addColorStop(1, "#090f1500");
    box(0, 0, w, h, g);
    g = c.createLinearGradient(0, h - 162, 0, h);
    g.addColorStop(0, "#04080100");
    g.addColorStop(1, "#030610e0");
    box(0, 0, w, h, g);
    l = 65;
    brand(l, 48);
    if (state == "menu") {
      const y = h * 0.5 - 218;
      function caption(text, x, top, size, color, spacing = 1.4) {
        c.save();
        c.font = "bold " + size + "px Arial, sans-serif";
        c.textAlign = "left";
        c.textBaseline = "middle";
        c.fillStyle = color;
        for (const ch of text) {
          c.fillText(ch, x, top);
          x += c.measureText(ch).width + spacing;
        }
        c.restore();
      }
      function plate(id, x, top, width, height, color) {
        buttons.push({
          id,
          x: x * scale,
          y: top * scale,
          w: width * scale,
          h: height * scale,
        });
        c.fillStyle = color;
        c.beginPath();
        c.moveTo(x + 8, top);
        c.lineTo(x + width, top);
        c.lineTo(x + width - 8, top + height);
        c.lineTo(x, top + height);
        c.closePath();
        c.fill();
      }
      caption("GT SERIES", l, y, 12, orange, 2.6);
      stripe(l + 114, y - 6, 2, 12, "#ffffff70");
      plate(
        "map",
        r - 281,
        28,
        281,
        48,
        hover === "map" ? "#cf4325" : "#101927f5"
      );
      caption(
        city ? "01   /   MONTE RIVA" : "02   /   NOVA MARE",
        r - 262,
        52,
        14,
        white,
        1.1
      );
      caption("SWITCH  ›", r - 94, 52, 11, "#ff9466", 0.8);
      caption(city ? "ROUND 02" : "ROUND 01", l + 129, y, 12, silver, 2.1);
      const metallic = c.createLinearGradient(0, y + 25, 0, y + 96);
      metallic.addColorStop(0, "#ffffff");
      metallic.addColorStop(0.58, "#f9fafc");
      metallic.addColorStop(1, "#b7c9d7");
      lettering(c, city ? "NOVA" : "MONTE", l, y + 24, 70, metallic);
      const ember = c.createLinearGradient(0, y + 102, 0, y + 184);
      ember.addColorStop(0, "#ff8141");
      ember.addColorStop(1, "#ff4318");
      lettering(c, city ? "MARE" : "RIVA", l, y + 102, city ? 71 : 82, ember);
      for (let j = 0; j < 3; j++)
        stripe(
          l + 324 + j * 16,
          y + 102,
          10,
          82,
          ["#ff602c", "#ff602c88", "#ff602c40"][j]
        );
      for (let j = 0; j < 3; j++)
        box(l + j * 7, y + 205, 7, 13, ["#30ae76", white, "#ff423d"][j]);
      caption(
        city ? "RAIN  •  NIGHT" : "ITALIAN ALPS",
        l + 31,
        y + 212,
        11,
        white
      );
      caption(
        (L / 1000).toFixed(2) + " KM   /   3 LAPS   /   6 DRIVERS",
        l + 155,
        y + 212,
        11,
        silver,
        0.85
      );
      caption("DIFFICULTY", l, y + 251, 11, silver, 2.1);
      box(l + 108, y + 250, 260, 1, "#ffffff40");
      for (let i = 0; i < 3; i++) {
        const x = l + i * 125,
          top = y + 267,
          id = "level" + i,
          chosen = i === level;
        plate(
          id,
          x,
          top,
          120,
          42,
          chosen ? white : hover === id ? "#435260" : "#16202bf2"
        );
        for (let j = 0; j < 3; j++)
          stripe(
            x + 18 + j * 5,
            top + 26 - 3 * j,
            3,
            7 + j * 3,
            j <= i ? orange : "#73818c80"
          );
        word(
          ["EASY", "MEDIUM", "HARD"][i],
          x + 70,
          top + 22,
          14,
          chosen ? "#0a111a" : white,
          "center",
          true,
          900
        );
      }
      word(
        [
          "Steering and brake assist  •  Slower rivals",
          "Light steering and brake assist",
          "Manual steering and braking  •  Fast rivals",
        ][level],
        l,
        y + 330,
        14,
        silver
      );
      for (const [id, label, x, width] of [
        ["start", "SOLO RACE", l, 170],
        ["friends", "MULTIPLAYER", l + 176, 194],
      ]) {
        const hot = hover === id;
        plate(
          id,
          x,
          y + 353,
          width,
          55,
          hot ? white : id === "start" ? orange : "#1c2936f7"
        );
        c.save();
        c.translate(x + 19, y + 381);
        c.transform(1, 0, -0.14, 1, 0, 0);
        caption(label, 0, 0, 15, hot ? "#0c1823" : white, 0.65);
        c.restore();
        word(
          "›",
          x + width - 25,
          y + 378,
          28,
          hot ? "#0c1823" : white,
          "center"
        );
      }
      if (!touch)
        word(
          pad
            ? "A   Solo race"
            : "T   Track     /    1  2  3    Difficulty      /      Enter    Solo      /      F    Friends",
          l,
          y + 435,
          12,
          silver
        );
      if (best > 0)
        word(
          "PERSONAL BEST    " + time(best),
          r,
          h - 93,
          14,
          white,
          "right",
          true
        );
    } else if (state == "pause") {
      word(
        guestMenu ? "RACE LIVE" : "PAUSED",
        l,
        h * 0.33,
        63,
        white,
        "left",
        true,
        900
      );
      if (local && !guestMenu)
        word("Waiting for host to resume", l, h * 0.33 + 92, 19);
      else button("resume", "RESUME", l, h * 0.33 + 62, 266, true);
      if (!local) button("start", "RESTART RACE", l, h * 0.33 + 126, 266);
      button("menu", "MAIN MENU", l, h * 0.33 + 190, 266);
    } else {
      box(0, 0, w, h, "#03081278");
      word("FINISH", l, 117, 57, white, "left", true, 900);
      word(
        "P" + p.rank + "   /   6",
        l + 260,
        122,
        29,
        orange,
        "left",
        true,
        900
      );
      word("DRIVER", l + 58, 190, 12, silver);
      word("BEST LAP", l + 347, 190, 12, silver, "right");
      word("TOTAL", l + 483, 190, 12, silver, "right");
      for (let b of list) {
        let y = 214 + (b.rank - 1) * 43;
        box(l, y, 505, 40, b.id == local ? orange : ink);
        word(b.rank, l + 17, y + 21, 19, white, "left", true);
        word(
          b.id === local
            ? "YOU"
            : roster.includes(b.id)
            ? b.id
              ? "DRIVER " + (b.id + 1)
              : "HOST"
            : names[b.id],
          l + 58,
          y + 21,
          16
        );
        word(b.best ? time(b.best) : "—", l + 347, y + 21, 16, white, "right");
        word(
          b.finish ? time(b.finish) : "Racing",
          l + 483,
          y + 21,
          16,
          white,
          "right"
        );
      }
      word("YOUR LAPS", l + 580, 193, 13, silver);
      p.times.forEach((t, j) =>
        word(
          "0" + (j + 1) + "     " + time(t),
          l + 580,
          237 + j * 43,
          20,
          p.best == t ? orange : white,
          "left",
          true
        )
      );
      if (local) word("Host controls rematch", l, 530, 16);
      else button("start", "RACE AGAIN", l, 505, 246, true);
      button("menu", "MAIN MENU", l + 259, 505, 246);
    }
    box(l, h - 70, w - l * 2, 1, "#ffffff42");
    word(
      touch
        ? "Steer on the left    /    Brake and accelerate on the right"
        : pad
        ? "RT   Accelerate      LT   Brake / reverse      LS   Steer      X   Handbrake      Y   View      B   Recover      Menu   Pause"
        : "W S   Throttle / brake / reverse     A D   Steer     SPACE   Handbrake     C   Camera     R   Recover     P   Pause",
      l,
      h - 38,
      13,
      silver
    );
    for (const [id, x, label] of [
      [
        "quality",
        r - 164,
        (touch ? "" : "G   ") + (lite ? "PERFORMANCE" : "HIGH DETAIL"),
      ],
      [
        "mute",
        r - 302,
        (touch ? "" : "M   ") + (muted ? "AUDIO OFF" : "AUDIO ON"),
      ],
    ]) {
      buttons.push({
        id,
        x: x * scale,
        y: 34 * scale,
        w: 128 * scale,
        h: 43 * scale,
      });
      box(x, 34, 128, 43, hover === id ? orange : ink);
      word(label, x + 64, 56, 12, white, "center");
    }
    // footer

    return buttons;
  }
  box(l, 38, 182, 55, ink);
  box(l, 38, 4, 55, orange);
  word("POS", l + 18, 56, 11, silver);
  word(p.rank, l + 18, 76, 24, white, "left", true, 900);
  word("/ 6", l + 40, 78, 14, silver);
  box(l + 87, 50, 1, 31, "#ffffff49");
  word("LAP", l + 106, 56, 11, silver);
  word(p.lap, l + 106, 76, 24, white, "left", true, 900);
  word("/ 3", l + 128, 78, 14, silver);
  box(r - 205, 38, 205, 55, ink);
  word("LAP TIME", r - 192, 56, 11, silver);
  word(time(clock - p.last), r - 13, 69, 24, white, "right", true);
  if (p.best) {
    box(r - 205, 95, 205, 29, fade);
    word("BEST", r - 192, 110, 11, silver);
    word(time(p.best), r - 13, 110, 16, white, "right", true);
  }
  word(
    (roster.length ? "ONLINE  /  P" + (local + 1) + "  •  " : "") +
      ["EASY", "MEDIUM", "HARD"][level],
    l + 5,
    112,
    14,
    white
  );
  route(l + 8, h - (touch ? 328 : 190), 0.178, true);
  let y = h - (touch ? 257 : 119);
  box(r - 239, y, 239, 83, ink);
  box(r - 230, y + 22, 51, 51, orange);
  word(
    p.u < -0.3 ? "R" : p.gear,
    r - 204,
    y + 49,
    32,
    white,
    "center",
    true,
    900
  );
  word(
    Math.round(Math.abs(p.u) * 3.6),
    r - 70,
    y + 51,
    50,
    white,
    "right",
    true,
    900
  );
  word("KM/H", r - 16, y + 61, 13, silver, "right");
  for (let j = 0; j < 24; j++)
    stripe(
      r - 228 + j * 9.22,
      y + 7,
      7.1,
      7,
      j * 340 < p.rpm ? (j > 19 ? orange : white) : "#465059"
    );
  if (state == "count" || clock < 0.78) {
    let t = state == "count" ? Math.ceil(count) : "GO";
    box(m - 88, h * 0.225, 176, 96, ink);
    box(m - 88, h * 0.225 + 92, 176, 4, orange);
    word(t, m, h * 0.225 + 49, 62, white, "center", true, 900);
  } else if (warning) {
    box(m - 92, 42, 184, 34, ink);
    word(warning, m, 60, 14, orange, "center", true);
  } else if (p.lap > 1 && clock - p.last < 3.5) {
    box(m - 122, 42, 244, 34, ink);
    word(
      "LAP  " + (p.lap - 1) + "     " + time(p.times[p.lap - 2]),
      m,
      60,
      16,
      white,
      "center",
      true
    );
  }
  return buttons;
}
