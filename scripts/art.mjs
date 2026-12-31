import { createCanvas } from "@napi-rs/canvas";
import fs from "node:fs";
export const dir = ".generated/";
fs.mkdirSync(dir, { recursive: true });
let seed = 172;
export const rnd = () =>
  (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
function tex(name, w, h, paint) {
  const cv = createCanvas(w, h),
    c = cv.getContext("2d");
  c.fillStyle = "#fff";
  c.fillRect(0, 0, w, h);
  paint(c, w, h);
  fs.writeFileSync(dir + name + ".png", cv.toBuffer("image/png"));
}
function grain(name, base, fine, coarse) {
  tex(name, 1024, 1024, (c, w, h) => {
    let im = c.createImageData(w, h),
      data = im.data;
    let field = new Float32Array(w * h);
    for (let f of [4, 8, 16, 32, 64, 128, 256, 512]) {
      let a = Array.from({ length: f * f }, () => rnd() - 0.5);
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          let X = (x * f) / w,
            Y = (y * f) / h,
            i = X | 0,
            j = Y | 0,
            u = X - i,
            v = Y - j,
            k = (i + 1) % f,
            l = (j + 1) % f;
          field[y * w + x] +=
            ((a[j * f + i] * (1 - u) + a[j * f + k] * u) * (1 - v) +
              (a[l * f + i] * (1 - u) + a[l * f + k] * u) * v) *
            coarse *
            (f < 32 ? 1 : 0.65);
        }
    }
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        let n = y * w + x,
          b =
            (rnd() - 0.5) * fine + field[n] + (rnd() < 0.06 ? -fine * 0.65 : 0);
        for (let k = 0; k < 3; k++) data[4 * n + k] = base[k] + b;
        data[4 * n + 3] = 255;
      }
    c.putImageData(im, 0, 0);
    if (name == "road") {
      for (let x of [167, 265, 765, 855, 450, 569]) {
        let g = c.createLinearGradient(x - 74, 0, x + 74, 0);
        g.addColorStop(0, "#0000");
        g.addColorStop(0.5, "#08060739");
        g.addColorStop(1, "#0000");
        c.fillStyle = g;
        c.fillRect(x - 74, 0, 148, h);
      }
      for (let i = 0; i < 1050; i++) {
        let x = rnd() * w;
        c.fillStyle = rnd() < 0.5 ? "#ffffff0c" : "#05050012";
        c.fillRect(x, rnd() * h, 1 + rnd() * 2, rnd() * 410);
      }
      for (let i = 0; i < 16; i++) {
        let x = rnd() * w,
          y = rnd() * h;
        c.beginPath();
        c.moveTo(x, y);
        for (let j = 0; j < 16; j++)
          c.lineTo((x += rnd() * 16 - 6), (y += rnd() * 14 - 4));
        c.strokeStyle = "#150e0940";
        c.lineWidth = 0.35 + rnd();
        c.stroke();
      }
      for (let i = 0; i < 22; i++) {
        let x = rnd() * 140 + (i % 2 ? 6 : 870);
        c.strokeStyle = "#0e0b0927";
        c.lineWidth = 2 + rnd() * 5;
        c.beginPath();
        c.moveTo(x, 0);
        c.bezierCurveTo(x - 60, 380, x + 60, 820, x, 1024);
        c.stroke();
      }
    }
  });
}
grain("road", [95, 94, 94], 46, 10);
grain("grass", [107, 110, 64], 65, 23);
grain("stone", [163, 157, 144], 33, 19);
function label(n, t, bg, fg, italic = true) {
  tex(n, 1024, 192, (c, w, h) => {
    c.fillStyle = bg;
    c.fillRect(0, 0, w, h);
    c.fillStyle = fg;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.font = (italic ? "italic " : "") + "900 142px Arial";
    c.fillText(t, w / 2, h * 0.52, w * 0.85);
  });
}
label("vetta", "V E T T A", "#101719", "#fbfafa");
label("monte", "MONTE  RIVA", "#da3922", "#ffffea");
label("speed", "///   V E L O C E", "#f6eddd", "#0b2330");
label("corsa", "C O R S A   /   0 1", "#101719", "#ffcf42");
for (let v of [
  "50",
  "100",
  "150",
  "07",
  "24",
  "18",
  "61",
  "36",
  "95",
  "›",
  "‹",
]) {
  tex(v == "›" ? "right" : v == "‹" ? "left" : "n" + v, 256, 192, (c, w, h) => {
    c.fillStyle = v.length == 1 ? "#17191b" : "#f6f5eb";
    c.fillRect(0, 0, w, h);
    c.fillStyle = v.length == 1 ? "#ffbb2a" : "#161719";
    c.font = v.length == 1 ? "900 315px Arial" : "italic 900 164px Arial";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText(v, 128, 96, 230);
  });
}
tex("wire", 128, 128, (c, w, h) => {
  c.clearRect(0, 0, w, h);
  c.strokeStyle = "#303433";
  c.lineWidth = 4;
  c.beginPath();
  c.moveTo(0, 0);
  c.lineTo(128, 128);
  c.moveTo(0, 128);
  c.lineTo(128, 0);
  c.stroke();
});
tex("shade", 128, 128, (c, w, h) => {
  let g = c.createRadialGradient(64, 64, 14, 64, 64, 64);
  g.addColorStop(0, "#0a0805df");
  g.addColorStop(0.61, "#080705a0");
  g.addColorStop(1, "#10090000");
  c.clearRect(0, 0, w, h);
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
});
for (let n of [0, 1, 2])
  tex("fir" + n, 512, 1024, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    c.lineCap = "round";
    function line(x, y, X, Y, s, col) {
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(X, Y);
      c.strokeStyle = col;
      c.lineWidth = s;
      c.stroke();
    }
    function leaf(v) {
      return "rgb(" + [v * 0.89, v * 1.15, v * 0.736].map((k) => k | 0) + ")";
    }
    line(256, 1024, 256, 161, 14, "#493c32");
    line(256, 330, 256, 15, 4, "#392f22");
    for (let i = 0; i < 175; i++) {
      let y = 870 - i * 4.83,
        s = i % 2 ? 1 : -1,
        l = (17 + Math.pow(y / 916, 0.68) * 222) * (0.24 + rnd() * 0.76),
        rise = l * (rnd() * 0.58 - 0.13),
        b = 29 + rnd() * 43 + (870 - y) * 0.022;
      if (n == 1) l *= 0.79;
      for (let j = 0; j < 32; j++) {
        let t = j / 32,
          x = 256 + s * t * l,
          Y = y + rise * t + Math.sin(Math.PI * t) * l * 0.089;
        line(x, Y, x + (s * l) / 30, Y + rise / 32, 4 - 3 * t, "#352c21");
        for (let k of [-1, 1]) {
          let r = (1 - t * 0.59) * (6 + 31 * rnd()) * (0.43 + y / 989),
            u = x + s * r * (0.5 + rnd()),
            v = Y + r * (k * 0.77 + 0.12 + rnd() * 0.5);
          line(x, Y, u, v, 2, leaf(b * 0.58));
          for (let f = 0; f < 7; f++) {
            let X = x + ((u - x) * f) / 7,
              Y2 = Y + ((v - Y) * f) / 7;
            line(
              X,
              Y2,
              X + s * (1 + rnd() * 10),
              Y2 + (rnd() - 0.58) * 22,
              1 + rnd() * 2.1,
              leaf(b * (0.48 + rnd() * 0.9))
            );
          }
        }
      }
    }
  });
// Preserve the seeded sequence for tire marks.
for (let i = 0; i < 80; i++) rnd();
tex("rubberline", 256, 512, (c, w, h) => {
  c.clearRect(0, 0, w, h);
  for (let j = 0; j < 360; j++) {
    let x = 128 + (rnd() + rnd() + rnd() - 1.5) * 82;
    c.fillStyle = "rgba(12,9,10," + (0.018 + rnd() * 0.08) + ")";
    c.fillRect(x, 0, rnd() * 4 + 1, h);
  }
});
tex("smoke", 128, 128, (c, w, h) => {
  let g = c.createRadialGradient(64, 64, 8, 64, 64, 64);
  g.addColorStop(0, "#fff");
  g.addColorStop(0.6, "#eee8df73");
  g.addColorStop(1, "#fafafa00");
  c.clearRect(0, 0, w, h);
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
});
// Woven composite and perforated radiator screen
tex("weave", 512, 128, (c, w, h) => {
  c.fillStyle = "#737782";
  c.fillRect(0, 0, w, h);
  for (let y = -8; y < h + 8; y += 4)
    for (let x = -8; x < w + 8; x += 4) {
      let vertical = (((x + y) / 4) & 3) < 2;
      c.fillStyle = vertical ? "#e5e7ed" : "#999da4";
      c.fillRect(x, y, vertical ? 3 : 4, vertical ? 4 : 3);
    }
});
tex("grille", 1024, 128, (c, w, h) => {
  c.fillStyle = "#050709";
  c.fillRect(0, 0, w, h);
  c.lineWidth = 1.8;
  c.strokeStyle = "#46494c";
  for (let j = -1; j < 14; j++)
    for (let i = -1; i < 65; i++) {
      c.beginPath();
      for (let n = 0; n <= 6; n++) {
        let a = (Math.PI * n) / 3;
        c.lineTo(
          16 * i + 8 * (j % 2) + 8.4 * Math.sin(a),
          14 * j + 8.4 * Math.cos(a)
        );
      }
      c.stroke();
    }
});
// Keep new textures independent of the Alpine scenery seed.
const alpineSeed = seed;
label("nova", "NOVA   MARE", "#192644", "#5ffff0");
tex("facade", 512, 512, (c) => {
  for (let y = 0; y < 512; y += 32) {
    c.fillStyle = "#1c354d";
    c.fillRect(0, y, 512, 32);
    for (let x = 0; x < 512; x += 32) {
      const glass = c.createLinearGradient(0, y, 0, y + 29);
      const lit = rnd() < 0.125;
      glass.addColorStop(0, lit ? "#ffecd1" : "#a0c7d9");
      glass.addColorStop(1, lit ? "#ff9660" : "#355076");
      c.fillStyle = glass;
      c.fillRect(x + 1, y + 2, 30, 26);
      c.fillStyle = "rgba(17,31,61," + rnd() * 0.58 + ")";
      c.fillRect(x + 1, y + 2, 30, 26);
      c.fillStyle = "#bdced9";
      c.fillRect(x, y + 29, 32, 2);
      if (rnd() < 0.35) c.fillRect(x + 1, y + 2, 30, 4 + rnd() * 9);
    }
  }
});
tex("bay", 512, 512, (c) => {
  c.fillStyle = "#167597";
  c.fillRect(0, 0, 512, 512);
  for (let j = 0; j < 5500; j++) {
    c.fillStyle = rnd() < 0.5 ? "#043d733b" : "#9bfbed59";
    c.fillRect(rnd() * 512, rnd() * 512, 3 + rnd() * 28, 1 + rnd() * 2);
  }
});
seed = alpineSeed;
// One atlas for the shop fronts and hanging signs.
tex("arcade", 1024, 2048, (c) => {
  const names = [
    "MIRAGE",
    "NOVA",
    "RADIO",
    "SAFFRON",
    "ORBIT",
    "LUNA",
    "MARINA",
    "MOTEL",
  ];
  names.forEach((name, i) => {
    c.save();
    c.translate(0, 256 * i);
    const tint = [
      "#ff576a",
      "#65ebff",
      "#ffd890",
      "#ff8942",
      "#ef8cfc",
      "#ffe9ae",
      "#70f7da",
      "#ff567c",
    ][i];
    c.fillStyle = "#100e18";
    c.fillRect(0, 0, 1024, 256);
    c.strokeStyle = tint;
    c.fillStyle = tint;
    c.lineWidth = 4;
    c.shadowColor = tint;
    c.shadowBlur = 16;
    c.strokeRect(10, 10, 492, 236);
    c.textAlign = "center";
    c.font = "bold 98px Arial";
    c.fillText(name, 256, 154, 446);
    c.font = "bold 24px Arial";
    c.fillText("•   N O V A    M A R E   •", 256, 210);
    c.shadowBlur = 0;
    for (let j = 0; j < 8; j++) {
      const x = 514 + j * 64;
      const grad = c.createLinearGradient(0, 12, 0, 246);
      grad.addColorStop(0, "#fff5ce");
      grad.addColorStop(0.45, j % 3 ? "#ce8859" : "#77504b");
      grad.addColorStop(1, "#211427");
      c.fillStyle = grad;
      c.fillRect(x, 10, 59, 230);
      c.fillStyle = "#291d27";
      c.fillRect(x, 64, 59, 7);
      for (let k = 0; k < 6; k++)
        c.fillRect(x + rnd() * 43, 181 - rnd() * 30, 9, 77);
    }
    c.restore();
  });
});
tex("festoon", 128, 128, (c) => {
  c.clearRect(0, 0, 128, 128);
  const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [p, v] of [
    [0, "#ffffea"],
    [0.085, "#fff5d5"],
    [0.14, "#ffbc68aa"],
    [0.35, "#ff953b33"],
    [1, "#ff9b4200"],
  ])
    g.addColorStop(p, v);
  c.fillStyle = g;
  c.fillRect(0, 0, 128, 128);
});
seed = alpineSeed;
