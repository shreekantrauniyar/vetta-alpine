// Original outlined lettering in a 100-unit em. Draw at the HUD's native resolution.
const glyphs = {
  M: [
    112,
    [
      [
        0, 100, 0, 0, 32, 0, 56, 42, 80, 0, 112, 0, 112, 100, 83, 100, 83, 46,
        60, 84, 52, 84, 29, 46, 29, 100,
      ],
    ],
  ],
  O: [
    98,
    [
      [0, 18, 18, 0, 98, 0, 98, 82, 80, 100, 0, 100],
      [30, 30, 35, 25, 68, 25, 68, 70, 63, 75, 30, 75],
    ],
  ],
  N: [
    96,
    [
      [
        0, 100, 0, 0, 29, 0, 67, 51, 67, 0, 96, 0, 96, 100, 68, 100, 29, 49, 29,
        100,
      ],
    ],
  ],
  T: [92, [[0, 0, 92, 0, 92, 25, 61, 25, 61, 100, 31, 100, 31, 25, 0, 25]]],
  E: [
    84,
    [
      [
        0, 0, 84, 0, 84, 24, 29, 24, 29, 39, 77, 39, 77, 60, 29, 60, 29, 76, 84,
        76, 84, 100, 0, 100,
      ],
    ],
  ],
  R: [
    99,
    [
      [
        0, 100, 0, 0, 96, 0, 96, 48, 78, 64, 99, 100, 65, 100, 47, 67, 30, 67,
        30, 100,
      ],
      [30, 24, 67, 24, 67, 39, 62, 44, 30, 44],
    ],
  ],
  I: [31, [[0, 0, 31, 0, 31, 100, 0, 100]]],
  V: [104, [[0, 0, 32, 0, 52, 66, 73, 0, 104, 0, 69, 100, 35, 100]]],
  A: [
    108,
    [
      [0, 100, 36, 0, 73, 0, 108, 100, 76, 100, 71, 84, 36, 84, 31, 100],
      [43, 62, 54, 28, 65, 62],
    ],
  ],
};
export function lettering(ctx, text, x, y, height, fill, spacing = 6) {
  ctx.save();
  const k = height / 100;
  ctx.translate(x + height * 0.2, y);
  ctx.transform(k, 0, -0.2 * k, k, 0, 0);
  ctx.fillStyle = fill;
  for (const letter of text) {
    const [width, contours] = glyphs[letter];
    ctx.beginPath();
    for (const path of contours) {
      ctx.moveTo(path[0], path[1]);
      for (let j = 2; j < path.length; j += 2) ctx.lineTo(path[j], path[j + 1]);
      ctx.closePath();
    }
    ctx.fill("evenodd");
    ctx.translate(width + spacing, 0);
  }
  ctx.restore();
}
