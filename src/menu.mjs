import { city, L } from "./track.mjs";
import { lettering } from "./lettering.mjs";

export function menu(
  c,
  w,
  h,
  scale,
  {
    box,
    word,
    brand,
    stripe,
    route,
    buttons,
    level,
    hover,
    muted,
    lite,
    touch,
    pad,
    record,
    posters,
  }
) {
  const white = "#fafaf8",
    silver = "#c5d0db",
    orange = "#ff5824",
    ink = "#0b111b",
    l = 54,
    r = w - l,
    width = 398;
  const y = (h - 660) * 0.49 + 97;
  function gradient(x1, y1, x2, y2, ...stops) {
    const g = c.createLinearGradient(x1, y1, x2, y2);
    for (const [t, col] of stops) g.addColorStop(t, col);
    return g;
  }
  function hit(id, x, y, a, b) {
    buttons.push({
      id,
      x: x * scale,
      y: y * scale,
      w: a * scale,
      h: b * scale,
    });
  }
  function panel(x, y, a, b, fill, stroke, slope = 0) {
    c.beginPath();
    c.moveTo(x + slope, y);
    c.lineTo(x + a, y);
    c.lineTo(x + a - slope, y + b);
    c.lineTo(x, y + b);
    c.closePath();
    c.fillStyle = fill;
    c.fill();
    if (stroke) {
      c.strokeStyle = stroke;
      c.lineWidth = 1;
      c.stroke();
    }
  }
  function caption(text, x, y, color = white, size = 12, spacing = 1.8) {
    c.font = "bold " + size + "px Arial, sans-serif";
    c.fillStyle = color;
    c.textAlign = "left";
    c.textBaseline = "middle";
    for (const ch of text) {
      c.fillText(ch, x, y);
      x += c.measureText(ch).width + spacing;
    }
  }
  function icon(x, y, paths, col = white, weight = 2) {
    c.save();
    c.translate(x, y);
    c.strokeStyle = col;
    c.lineWidth = weight;
    c.lineJoin = c.lineCap = "round";
    for (const p of paths) {
      c.beginPath();
      for (let j = 0; j < p.length; j += 2) c.lineTo(p[j], p[j + 1]);
      c.stroke();
    }
    c.restore();
  }
  box(
    0,
    0,
    w,
    h,
    gradient(
      0,
      0,
      Math.max(675, w * 0.57),
      0,
      [0, "#050a11fc"],
      [0.42, "#070e18f2"],
      [0.64, "#08111bbf"],
      [1, "#050a1000"]
    )
  );
  box(0, 0, w, 124, gradient(0, 0, 0, 124, [0, "#030710ce"], [1, "#070a1000"]));
  box(
    0,
    h - 196,
    w,
    196,
    gradient(0, h - 196, 0, h, [0, "#04080e00"], [1, "#03070df5"])
  );
  brand(l, 38);
  box(l + 154, 35, 1, 21, "#ffffff56");
  caption("GT SERIES", l + 173, 46, silver, 11, 2.2);
  for (const [id, x, a, label] of [
    ["mute", r - 323, 145, muted ? "AUDIO OFF" : "AUDIO ON"],
    ["quality", r - 170, 170, lite ? "PERFORMANCE" : "HIGH DETAIL"],
  ]) {
    hit(id, x, 23, a, 46);
    panel(x, 23, a, 46, hover === id ? "#334352" : "#080f1ccc", "#ecf3ff4d", 7);
    if (id === "mute") {
      icon(x + 17, 37, [
        [1, 6, 5, 6, 11, 1, 11, 17, 5, 12, 1, 12, 1, 6],
        ...(muted
          ? [
              [15, 6, 21, 12],
              [21, 6, 15, 12],
            ]
          : [
              [15, 6, 17, 9, 15, 12],
              [19, 3, 22, 9, 19, 15],
            ]),
      ]);
    } else {
      icon(x + 17, 37, [
        [0, 1, 20, 1, 20, 14, 0, 14, 0, 1],
        [10, 14, 10, 18],
        [5, 18, 15, 18],
      ]);
    }
    caption(label, x + 48, 46, white, 12, 1);
  }
  stripe(l + 3, y - 6, 4, 12, orange);
  caption(
    city ? "02   /   NIGHT RAIN" : "01   /   ITALIAN ALPS",
    l + 16,
    y,
    "#e1e7ee",
    12,
    2
  );
  lettering(
    c,
    city ? "NOVA" : "MONTE",
    l,
    y + 19,
    69,
    gradient(0, y + 19, 0, y + 89, [0, white], [0.6, "#f6f8ff"], [1, "#aebdce"])
  );
  lettering(
    c,
    city ? "MARE" : "RIVA",
    l,
    y + 96,
    city ? 76 : 84,
    gradient(0, y + 96, 0, y + 180, [0, "#ff8a47"], [1, "#ff4115"])
  );
  const edge = city ? 349 : 324;
  for (let i = 0; i < 3; i++)
    stripe(
      l + edge + i * 16,
      y + 96,
      10,
      city ? 76 : 84,
      ["#ff6330", "#ff613498", "#ff613443"][i]
    );
  function section(title, top, offset) {
    caption(title, l, top, silver, 12, 2);
    box(l + offset, top, width - offset, 1, "#d5e5ff45");
  }
  section("SELECT MAP", y + 208, 116);
  for (let i = 0; i < 2; i++) {
    const selected = Number(city) === i,
      x = l + i * 205,
      top = y + 224,
      a = 193,
      b = 94,
      id = i ? "city" : "alpine";
    hit(id, x, top, a, b);
    c.save();
    panel(x, top, a, b, ink, null, 10);
    c.clip();
    if (posters) c.drawImage(posters, 0, i * 256, 512, 256, x, top, a, b);
    box(
      x,
      top,
      a,
      b,
      gradient(
        x,
        top,
        x,
        top + b,
        [0, "#0c122011"],
        [0.35, "#09101a1a"],
        [0.7, "#06101bbf"],
        [1, "#020810ff"]
      )
    );
    if (hover === id && !selected) box(x, top, a, b, "#ffffff1c");
    word(
      i ? "NOVA MARE" : "MONTE RIVA",
      x + 16,
      top + 73,
      18,
      white,
      "left",
      true,
      900
    );
    if (selected) {
      box(x + a - 35, top, 35, 25, orange);
      icon(x + a - 27, top + 6, [[0, 6, 5, 11, 15, 1]], white, 2.6);
    } else icon(x + a - 29, top + 67, [[0, 0, 6, 6, 0, 12]]);
    c.restore();
    c.lineWidth = selected ? 3 : 1;
    c.strokeStyle = selected ? orange : hover === id ? white : "#e4eef794";
    c.beginPath();
    c.moveTo(x + 10, top);
    c.lineTo(x + a, top);
    c.lineTo(x + a - 10, top + b);
    c.lineTo(x, top + b);
    c.closePath();
    c.stroke();
  }
  section("DIFFICULTY", y + 344, 114);
  for (let i = 0; i < 3; i++) {
    const x = l + i * 135,
      top = y + 360,
      id = "level" + i,
      selected = i === level;
    hit(id, x, top, 128, 47);
    panel(
      x,
      top,
      128,
      47,
      selected ? white : hover === id ? "#455263" : "#172130ec",
      selected ? null : "#94abc150",
      6
    );
    for (let j = 0; j < 3; j++)
      stripe(
        x + 18 + j * 6,
        top + 26 - j * 4,
        4,
        6 + j * 4,
        j <= i ? orange : "#8190a480"
      );
    word(
      ["EASY", "MEDIUM", "HARD"][i],
      x + 78,
      top + 25,
      15,
      selected ? ink : white,
      "center",
      true,
      900
    );
  }
  word(
    [
      "Steering and brake assist   •   Slower rivals",
      "Light steering and brake assist",
      "Manual steering and braking   •   Fast rivals",
    ][level],
    l + 2,
    y + 428,
    14,
    silver
  );
  for (const [id, x, a, title] of [
    ["start", l, 192, "SOLO RACE"],
    ["friends", l + 199, 199, "MULTIPLAYER"],
  ]) {
    const top = y + 456,
      solo = id === "start";
    hit(id, x, top, a, 63);
    const bg = solo
      ? gradient(x, top, x + a, top + 63, [0, "#ff793c"], [1, "#fa4116"])
      : "#1d2a39f2";
    const fg = hover === id ? ink : white;
    panel(
      x,
      top,
      a,
      63,
      hover === id ? white : bg,
      solo ? "#ff985f" : "#ffffff61",
      10
    );
    word(title, x + 22, top + 33, 17, fg, "left", true, 900);
    icon(
      x + a - 35,
      top + 25,
      [
        [0, 0, 7, 7, 0, 14],
        [7, 0, 14, 7, 7, 14],
      ],
      fg,
      2.3
    );
  }
  // Leave the car unobstructed. The circuit trace is drawn from the driving line.
  const base = h - 54;
  c.save();
  c.shadowColor = "#020614";
  c.shadowBlur = 8;
  route(r - 85, base - 85, 0.119, false);
  caption("CIRCUIT LENGTH", r - 265, base - 63, silver, 10, 1.6);
  word((L / 1000).toFixed(2), r - 265, base - 35, 33, white, "left", true, 900);
  word("KM", r - 182, base - 31, 15, orange, "left", true, 900);
  caption("3 LAPS  /  6 DRIVERS", r - 264, base - 5, white, 11, 1);
  if (record)
    word("BEST LAP   " + record, r, base + 24, 15, white, "right", true);
  c.restore();
  if (!touch)
    word(
      pad
        ? "A   Start race"
        : "T   Map      1  2  3   Difficulty      Enter   Race      F   Friends",
      l + 3,
      y + 542,
      12,
      silver
    );
  return buttons;
}
