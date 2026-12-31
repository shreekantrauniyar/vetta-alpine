// Original panoramic circuit badges, rendered once at build time.
export function posters(c) {
  let n = 55;
  const rand = () => (n = Math.imul(n, 16807) >>> 0) / 4294967296;
  const rect = (color, x, y, w, h) => {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  };
  const poly = (color, ...pts) => {
    c.fillStyle = color;
    c.beginPath();
    for (let i = 0; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
    c.closePath();
    c.fill();
  };
  function sky(a, b, d) {
    const g = c.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, a);
    g.addColorStop(0.5, b);
    g.addColorStop(1, d);
    rect(g, 0, 0, 512, 256);
  }
  sky("#367eb1", "#ffdeb0", "#202c4a");
  c.fillStyle = "#fff0c2";
  c.beginPath();
  c.arc(350, 102, 45, 0, 7);
  c.fill();
  for (let i = 0; i < 50; i++)
    rect("#ffecd03b", rand() * 512, rand() * 112, rand() * 142, rand() * 3);
  function mountain(x, y, w, lit, dark) {
    const ridge = [
      x - w,
      y + w * 0.76,
      x - w * 0.6,
      y + w * 0.39,
      x - w * 0.45,
      y + w * 0.34,
      x - w * 0.31,
      y + w * 0.14,
      x - w * 0.24,
      y + w * 0.17,
      x,
      y,
      x + w * 0.25,
      y + w * 0.26,
      x + w * 0.32,
      y + w * 0.22,
      x + w * 0.51,
      y + w * 0.44,
      x + w,
      y + w * 0.67,
    ];
    poly(dark, ...ridge, x + w, 256, x - w, 256);
    poly(
      lit,
      x,
      y,
      x + w * 0.25,
      y + w * 0.26,
      x + w * 0.32,
      y + w * 0.22,
      x + w * 0.51,
      y + w * 0.44,
      x + w,
      y + w * 0.67,
      x + w * 0.3,
      y + w * 0.53,
      x + w * 0.12,
      y + w * 0.34,
      x + w * 0.13,
      y + w * 0.54,
      x - w * 0.06,
      y + w * 0.31
    );
    for (let i = 0; i < ridge.length - 2; i += 2) {
      const a = ridge[i],
        b = ridge[i + 1],
        dx = ridge[i + 2] - a,
        dy = ridge[i + 3] - b;
      for (let j = 0; j < 14; j++) {
        const q = rand(),
          u = a + dx * q,
          v = b + dy * q;
        poly(
          i >= 10 ? "#fff0da" : "#b7ccdc",
          u,
          v,
          u + dx * 0.21,
          v + dy * 0.21,
          u + (i >= 10 ? 1 : -1) * w * rand() * 0.22,
          v + rand() * w * 0.32
        );
      }
    }
  }
  mountain(61, 58, 220, "#d6cbd2", "#607699");
  mountain(441, 44, 193, "#ffd4af", "#485578");
  mountain(211, 19, 235, "#f8b084", "#273d60");
  for (let k = 0; k < 2; k++)
    for (let i = 0; i < 512; i += 2) {
      const y = 142 + 29 * k + 23 * Math.sin(i * 0.009 + k * 3) + rand() * 14;
      const h = 10 + rand() * 36;
      poly(
        k ? "#0a1924" : "#153149",
        i,
        y - h,
        i + 9,
        y + 6,
        i + 4,
        256,
        i - 7,
        256,
        i - 8,
        y + 6
      );
    }
  c.save();
  c.translate(0, 256);
  sky("#191b56", "#ef6891", "#121639");
  for (let i = 0; i < 120; i++)
    rect("#ffefda88", rand() * 512, rand() * 125, 1.5, 1.5);
  for (let layer = 0; layer < 2; layer++) {
    for (let x = -8; x < 512; ) {
      const w = 13 + rand() * 29,
        top = 31 + rand() * 111 + layer * 13;
      const color = layer ? "#101732" : "#453269",
        lights = ["#6ae6ff", "#ff5b93", "#ffcca5"][Math.floor(rand() * 3)];
      rect(color, x, top, w, 193 - top);
      rect(color, x + w * 0.18, top - 7, w * 0.6, 7);
      if (rand() > 0.7) rect(lights, x + w * 0.5, top - 22, 1, 23);
      rect(lights, x, top, w, 1.6);
      for (let u = x + 3; u < x + w - 3; u += 5)
        for (let j = top + 6; j < 185; j += 6)
          if (rand() < 0.45) rect(lights + "b0", u, j, 3, 2);
      if (rand() < 0.35) rect(lights, x + 1, top, 2, 180 - top);
      x += w + rand() * 6;
    }
  }
  for (let x of [150, 350]) {
    for (let i = 0; i < 9; i++)
      for (let side of [-1, 1]) {
        const end = x + side * (12 + 9 * i),
          y = 121 - i * 8;
        poly("#ffc583", x, y, end, 162, end + 1.6, 162, x, y + 2);
      }
    rect("#0e172d", x - 6, 37, 12, 155);
    rect("#62edff", x - 6, 37, 3, 155);
  }
  rect("#08102b", 0, 159, 512, 15);
  rect("#ff9c55", 0, 159, 512, 3);
  rect("#1d2752", 0, 191, 512, 65);
  for (let i = 0; i < 700; i++)
    rect(
      i % 2 ? "#ff678cba" : "#68beff99",
      rand() * 512,
      191 + rand() * 65,
      rand() * 16,
      1
    );
  c.restore();
}
