// Eight elevations share one texture. A bay is 64px across and one floor
// is 64px tall. Keep the room lights irregular even across identical floors.
export const GLASS = 0,
  BRICK = 1,
  DECO = 2,
  HOTEL = 3,
  LOFT = 4,
  RESIDENCE = 5,
  BRONZE = 6,
  GALLERY = 7;
export function elevations(c, rnd) {
  const wall = [
    "#354963",
    "#83443a",
    "#d6b895",
    "#a59890",
    "#48545e",
    "#d4c4b1",
    "#664c41",
    "#496669",
  ];
  const warm = ["#fff3ce", "#ffc074", "#ffdb98", "#ffd8c7"];
  const cool = ["#e4ffff", "#aad5f9", "#95b6df", "#c4e2de"];
  const rect = (color, x, y, w, h) => {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  };
  for (let type = 0; type < 8; type++) {
    const curtain = type === GLASS || type === BRONZE;
    const arch = type === BRICK || type === GALLERY;
    for (let floor = 0; floor < 16; floor++) {
      const open = rnd() < 0.28;
      for (let bay = 0; bay < 8; bay++) {
        c.save();
        c.translate(
          (type % 4) * 512 + bay * 64,
          Math.floor(type / 4) * 1024 + floor * 64
        );
        rect(wall[type], 0, 0, 64, 64);
        if (type === BRICK)
          for (let y = 0; y < 64; y += 4) {
            rect("#401f2359", 0, y, 64, 1);
            for (let x = (y % 8) * 2; x < 64; x += 16)
              rect("#37202a69", x, y, 1, 4);
          }
        const pad = [1, 12, 9, 7, 4, 10, 3, 8][type],
          top = [2, 8, 5, 9, 6, 8, 1, 5][type],
          w = 64 - pad * 2,
          h = [55, 45, 51, 44, 49, 48, 60, 51][type];
        const lit = rnd() < (curtain ? (open ? 0.77 : 0.13) : 0.38);
        const palette =
          rnd() < (type === GLASS || type === LOFT ? 0.72 : 0.15) ? cool : warm;
        const gradient = c.createLinearGradient(0, top, 0, top + h);
        gradient.addColorStop(
          0,
          lit ? palette[Math.floor(rnd() * 4)] : "#455674"
        );
        gradient.addColorStop(
          0.6,
          lit ? (palette === cool ? "#7d9ab3" : "#ac6440") : "#182b40"
        );
        gradient.addColorStop(1, lit ? "#463746" : "#101723");
        rect("#101623", pad - 2, top - 2, w + 4, h + 4);
        c.save();
        if (arch) {
          c.beginPath();
          c.moveTo(pad, top + h);
          c.lineTo(pad, top + w * 0.5);
          c.arc(32, top + w * 0.5, w * 0.5, Math.PI, 2 * Math.PI);
          c.lineTo(pad + w, top + h);
          c.closePath();
          c.strokeStyle = "#c09572";
          c.lineWidth = 3;
          c.stroke();
          c.clip();
        }
        rect(gradient, pad, top, w, h);
        if (lit) {
          rect("#fff8dd", pad + 5, top + 4, w - 10, 2);
          for (let k = 0; k < 3; k++)
            rect(
              "#1a192aa1",
              pad + rnd() * (w - 12),
              top + h - 5 - rnd() * 13,
              9,
              20
            );
        }
        if (type === HOTEL || type === RESIDENCE || type === GALLERY) {
          const folds = rnd() * 0.38 * w;
          for (let x = 0; x < folds; x += 3)
            for (const edge of [pad + x, pad + w - 3 - x])
              rect(x % 2 ? "#f6d6a655" : "#341b2a69", edge, top, 3, h);
        } else if (rnd() < 0.5) {
          const blind = rnd() * h * 0.7;
          for (let y = 0; y < blind; y += 3)
            rect("#1520349c", pad, top + y, w, 2);
        }
        c.restore();
        if (!arch) rect("#1b202b", 31, top, 2, h);
        if (type === LOFT || arch) {
          for (let x = pad + w / 4; x < 64 - pad; x += w / 4)
            rect(
              "#182335",
              x,
              top + (arch ? w / 2 : 0),
              1,
              h - (arch ? w / 2 : 0)
            );
          rect("#182335", pad, top + (arch ? w / 2 : 14), w, 2);
          if (type === LOFT) rect("#182335", pad, top + 31, w, 2);
        }
        if (type === DECO || type === BRONZE) {
          rect("#ffcf8c", 0, 0, 2, 64);
          rect("#493338", 3, 0, 3, 64);
        }
        if (type === RESIDENCE || type === HOTEL) {
          rect("#08152385", 0, 43, 64, 18);
          rect("#d6d6c6", 0, 42, 64, 2);
          for (let x = 0; x < 64; x += 8) rect("#263139", x, 44, 1, 17);
        }
        rect("#0e142461", 0, 0, 64, 3);
        rect("#161725", 0, 61, 64, 3);
        if (!curtain) rect("#ead4b6", 0, 59, 64, 2);
        c.restore();
      }
    }
  }
}

// Left half of each row is a sign, right half is the matching shop interior.
export const shops = [
  ["MIRAGE", "C I N E M A", "#ff7354"],
  ["NOVA", "S T U D I O", "#65ebff"],
  ["RADIO", "R E C O R D S", "#ffd890"],
  ["SAFFRON", "B A K E R Y", "#ff9c54"],
  ["ORBIT", "S O U N D", "#ef8cfc"],
  ["LUNA", "C A F É", "#ffe9ae"],
  ["MARINA", "H O T E L", "#70f7da"],
  ["VISTA", "S U I T E S", "#ff79a5"],
  ["CANTO", "T R A T T O R I A", "#ffc298"],
  ["VOLT", "E L E C T R I C", "#76bbff"],
  ["MAREA", "G A L L E R Y", "#fbefd0"],
  ["FIORE", "F L O R I S T", "#99e6aa"],
  ["CORAL", "C L U B", "#fc619e"],
  ["FARO", "L O B B Y", "#e3bb80"],
  ["PIER 8", "M A R K E T", "#67d4ff"],
  ["LUCE", "D E S I G N", "#e8c6a0"],
];
export function shopAtlas(c, rnd) {
  shops.forEach(([name, sub, tint], i) => {
    c.save();
    c.translate(0, i * 128);
    c.fillStyle = ["#221420", "#0b1b2b", "#1b2027", "#31181d"][i % 4];
    c.fillRect(0, 0, 1024, 128);
    c.strokeStyle = tint;
    c.fillStyle = tint;
    c.lineWidth = 2;
    c.shadowColor = tint;
    c.shadowBlur = 8;
    if (i % 4 === 0) c.strokeRect(8, 8, 496, 112);
    if (i % 4 === 2)
      for (let x = 20; x < 500; x += 14) {
        c.fillRect(x, 9, 3, 3);
        c.fillRect(x, 116, 3, 3);
      }
    if (i % 4 === 1) for (const x of [28, 396]) c.fillRect(x, 91, 88, 2);
    c.textAlign = "center";
    c.font = [
      "bold 68px Arial",
      "italic bold 64px Arial",
      "bold 66px Georgia",
      "italic 69px Georgia",
    ][i % 4];
    c.fillText(name, 256, 76, 450);
    c.font = "bold 18px Arial";
    c.fillText(sub, 256, 105);
    c.shadowBlur = 0;
    const panes = 4 + (i % 5);
    for (let j = 0; j < panes; j++) {
      const span = 508 / panes,
        x = 514 + span * j;
      const grad = c.createLinearGradient(0, 7, 0, 123);
      grad.addColorStop(0, i % 3 === 1 ? "#b5e7fb" : "#ffdfac");
      grad.addColorStop(0.48, i % 3 === 1 ? "#597388" : "#ad6745");
      grad.addColorStop(1, "#171727");
      c.fillStyle = grad;
      c.fillRect(x, 6, span - 4, 116);
      c.fillStyle = "#231b28";
      c.fillRect(x, 23, span, 3);
      if (i % 4 === 0 || i % 4 === 2) {
        for (let y = 46; y <= 99; y += 24) {
          c.fillStyle = "#2f2331";
          c.fillRect(x, y, span - 4, 3);
          for (let b = 4; b < span - 10; b += 10) {
            c.fillStyle = rnd() < 0.5 ? "#3b232bc9" : "#fee0aa80";
            c.fillRect(x + b, y, 7, -6 - rnd() * 13);
          }
        }
      } else {
        c.fillRect(x + span / 2, 25, 2, 25);
        c.fillStyle = "#ffedbc";
        c.fillRect(x + span / 2 - 11, 48, 24, 4);
        c.fillStyle = "#171b27";
        c.fillRect(x, 91, span - 4, 6);
        for (let b = 8; b < span - 10; b += 23)
          c.fillRect(x + b, 81 - rnd() * 14, 12, 26);
      }
      c.fillStyle = "#efe0d426";
      c.beginPath();
      c.moveTo(x, 6);
      c.lineTo(x + span - 4, 6);
      c.lineTo(x, 93);
      c.fill();
    }
    c.restore();
  });
}
