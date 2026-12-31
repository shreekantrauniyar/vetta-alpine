import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { at } from "./track.mjs";
const V = (...a) => new T.Vector3(...a);
const up = V(0, 1, 0);
export function fan(i, far = false) {
  const skin = [0xe9ad83, 0xa76544, 0xf7c6a0, 0x71432e, 0xcb875a][i % 5];
  const hair = [0x221911, 0x693618, 0x191919, 0xbd894a, 0x453023][(i * 3) % 5];
  const shirt = [
    0xc52418, 0x3279bc, 0xffac16, 0x143443, 0xf5eee4, 0x304c34, 0x99234a,
    0xf8441b, 0x162432, 0x127f82, 0x304c82,
  ][i % 11];
  const pants = [0x202835, 0x3e5367, 0x282429, 0x9f9276][i % 4],
    white = 0xf4f0e4;
  const parts = [];
  function add(g, c, p, size, q) {
    g.scale(...size);
    if (q) g.applyQuaternion(q);
    g.translate(...p);
    let a = new Float32Array(g.attributes.position.count * 3),
      color = new T.Color(c);
    for (let j = 0; j < a.length; j += 3) color.toArray(a, j);
    g.setAttribute("color", new T.BufferAttribute(a, 3));
    parts.push(g);
  }
  const oval = (p, size, c) =>
    add(new T.SphereGeometry(1, far ? 5 : 8, far ? 3 : 6), c, p, size);
  const box = (p, size, c) => add(new T.BoxGeometry(), c, p, size);
  function link(a, b, r, c, r2 = r) {
    let v = V(...b).sub(V(...a));
    add(
      new T.CylinderGeometry(r2, r, v.length(), far ? 4 : 7, 1, true),
      c,
      a.map((x, j) => (x + b[j]) / 2),
      [1, 1, 1],
      new T.Quaternion().setFromUnitVectors(up, v.normalize())
    );
  }
  const seated = i % 4 === 0,
    drop = seated ? 0.41 : 0;
  const h = (y) => y - drop;
  for (let d of [-1, 1]) {
    let ankle = [d * 0.145, 0.09, seated ? 0.4 : 0],
      knee = [d * 0.135, 0.48, seated ? 0.41 : 0.054];
    link(ankle, knee, 0.061, pants, 0.088);
    link(knee, [d * 0.092, h(0.91), 0], 0.09, pants, 0.104);
    if (!far)
      box(
        [ankle[0], 0.06, ankle[2] + 0.05],
        [0.132, 0.105, 0.26],
        i % 3 ? white : 0x16181b
      );
  }
  oval([0, h(0.925), 0], [0.21, 0.16, 0.137], pants);
  add(
    new T.CylinderGeometry(1, 0.84, 1, 10),
    shirt,
    [0, h(1.182), 0],
    [0.237, 0.54, 0.147]
  );
  oval([0, h(1.413), 0], [0.243, 0.095, 0.142], shirt);
  link([0, h(1.46), 0], [0, h(1.57), 0], 0.066, skin);
  oval([0, h(1.647), 0.017], [0.11, 0.144, 0.118], skin);
  oval([0, h(1.71), -0.014], [0.118, 0.098, 0.122], hair);
  if (i % 3 === 0) oval([0, h(1.59), -0.091], [0.129, 0.193, 0.071], hair);
  if (i % 3 === 1 || i % 7 === 0) {
    oval([0, h(1.749), 0.007], [0.13, 0.082, 0.14], shirt);
    box([0, h(1.742), 0.128], [0.2, 0.019, 0.153], shirt);
  }
  if (!far) {
    if (i % 2) box([0, h(1.666), 0.126], [0.194, 0.049, 0.025], 0x12191f);
    else
      for (let d of [-1, 1])
        box([d * 0.044, h(1.667), 0.126], [0.019, 0.014, 0.012], hair);
    box([0, h(1.608), 0.133], [0.049, 0.012, 0.009], 0x924633);
    if (i % 3 === 0) box([0, h(1.323), 0.145], [0.343, 0.063, 0.014], white);
    if (i % 3 === 1)
      box([-0.091, h(1.356), 0.14], [0.064, 0.077, 0.015], white);
  }
  const phone = i % 7 === 2;
  for (let d of [-1, 1]) {
    let raised =
      !seated &&
      (i % 6 === 1 || (i % 6 === 3 && d === 1) || (i % 6 === 5 && d === -1));
    let shoulder = [d * 0.19, h(1.4), 0],
      elbow = [d * 0.275, h(1.115), 0.1],
      hand = [d * 0.178, h(0.928), 0.215];
    if (raised) {
      elbow = [d * 0.318, 1.67, 0.087];
      hand = [d * 0.245, 1.967, 0.16];
    }
    if (phone) {
      elbow = [d * 0.24, h(1.255), 0.238];
      hand = [d * 0.082, h(1.565), 0.319];
    }
    if (seated && !phone) hand = [d * 0.129, 0.6, 0.409];
    let cuff = shoulder.map((v, j) => v * 0.36 + elbow[j] * 0.64);
    link(shoulder, cuff, 0.092, shirt, 0.075);
    if (!far) oval(shoulder, [0.089, 0.091, 0.092], shirt);
    link(cuff, elbow, 0.057, skin, 0.048);
    link(elbow, hand, 0.052, skin, 0.035);
    if (!far) oval(hand, [0.045, 0.063, 0.05], skin);
  }
  if (phone) box([0, h(1.58), 0.343], [0.167, 0.081, 0.024], 0x15181c);
  return mergeGeometries(parts);
}
export function stands(scene, atlas) {
  let seed = 9291;
  const rnd = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  let batches = Array.from({ length: 28 }, () => [[], [], []]),
    obj = new T.Object3D();
  for (let j = 0; j < 9; j++)
    for (let row = 0; row < 10; row++)
      for (let seat = 0; seat < 17; seat++) {
        if (rnd() < 0.08) continue;
        let p = at(
          -67 + j * 13.2 + (seat - 8) * 0.682 + (rnd() - 0.5) * 0.061,
          -16.5 - row * 0.858 + rnd() * 0.12
        );
        obj.position.set(p.x, p.y + 1.365 + row * 0.441, p.z);
        obj.rotation.y = Math.PI / 2 - p.a + (rnd() - 0.5) * 1.03;
        let scale = 0.865 + rnd() * 0.16;
        obj.scale.set(scale * (0.93 + rnd() * 0.13), scale, scale);
        obj.updateMatrix();
        batches[Math.floor(rnd() * batches.length)][Math.floor(j / 3)].push(
          obj.matrix.clone()
        );
      }
  const mat = new T.MeshLambertMaterial({
    side: T.DoubleSide,
    vertexColors: true,
  });
  const people = new T.Group();
  scene.add(people);
  people.name = "Grandstand";
  const cards = [[], [], []];
  const cardMaterial = new T.MeshBasicMaterial({
    map: atlas,
    alphaTest: 0.38,
    side: T.DoubleSide,
  });
  batches.forEach((blocks, i) => {
    const near = fan(i),
      far = fan(i, true);
    blocks.forEach((arr, bank) => {
      for (const matrix of arr) {
        const plane = new T.PlaneGeometry(0.96, 2.24).translate(0, 1.05, 0);
        const uv = plane.attributes.uv;
        for (let j = 0; j < 4; j++)
          uv.setXY(
            j,
            (uv.getX(j) + (i % 7)) / 7,
            (uv.getY(j) + 3 - Math.floor(i / 7)) / 4
          );
        const center = new T.Vector3().setFromMatrixPosition(matrix);
        const scale = new T.Vector3().setFromMatrixScale(matrix);
        plane
          .scale(scale.x, scale.y, 1)
          .rotateY(Math.PI * 0.39)
          .translate(center.x, center.y, center.z);
        cards[bank].push(plane);
      }
      if (!arr.length) return;
      let model = new T.InstancedMesh(near, mat, arr.length);
      arr.forEach((m, j) => model.setMatrixAt(j, m));
      // Layer 1 is the main camera's 3D crowd. Layer 2 is the low-res
      // reflection camera's substitute for nearby spectators.
      model.layers.set(1);
      model.receiveShadow = true;
      model.computeBoundingSphere();
      people.add(model);
      model.userData = { near, far, bank };
    });
  });
  const fallback = cards.map((parts) => {
    const m = new T.Mesh(mergeGeometries(parts), cardMaterial);
    m.geometry.computeBoundingSphere();
    scene.add(m);
    return m;
  });
  people.updateDistance = (pos, lite) => {
    for (const m of fallback) {
      const dist = m.geometry.boundingSphere.center.distanceTo(pos);
      m.visible = dist < 290;
      m.layers.set(lite || dist > 75 ? 0 : 2);
    }
    for (let m of people.children) {
      let d = m.boundingSphere.center.distanceTo(pos);
      m.visible =
        !lite && fallback[m.userData.bank].layers.isEnabled(2) && d < 290;
      m.geometry = d < 34 ? m.userData.near : m.userData.far;
    }
  };
  return people;
}
