import { createMotion } from './house-motion.mjs';
import * as T from './vendor/three.mjs';

import {
  rise,
  spawn,
  height,
  upstairs,
  move,
  nearby,
  roomAt,
  destinations,
  walls,
  furniture,
  passable,
} from './house.mjs';
export function buildMap(canvas, labels) {
  let renderer;
  try {
    renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: false });
  } catch {
    labels.classList.add('atlas');
    return { focus() {}, draw() {} };
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.65));
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(36, 1, 0.1, 150);
  scene.background = new T.Color(0x193349);
  scene.fog = new T.FogExp2(0x284660, 0.019);
  const sun = new T.DirectionalLight(0xffddbb, 2.15);
  sun.position.set(-16, 18, -8);
  scene.add(sun, new T.HemisphereLight(0xbdeaff, 0x604763, 1.5));
  const box = new T.BoxGeometry(),
    cone = new T.ConeGeometry(1, 1, 7),
    rock = new T.IcosahedronGeometry(1, 0);
  let layer = scene,
    base = 0;
  const batches = new Map(),
    dummy = new T.Object3D();
  let seed = 17;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function part(g, color, x, y, z, w, h, d, ry = 0, rz = 0) {
    // Keep the original colours, but share a draw call across colours on each floor.
    const k = layer.uuid + g.uuid + typeof color;
    if (!batches.has(k)) batches.set(k, { layer, g, unlit: typeof color === 'string', instances: [] });
    dummy.position.set(x, y + base, z);
    dummy.rotation.set(0, ry, rz);
    dummy.scale.set(w, h, d);
    dummy.updateMatrix();
    batches.get(k).instances.push({ matrix: dummy.matrix.clone(), color: new T.Color(color) });
  }
  const cube = (...args) => part(box, ...args);
  const wood = 0x58382c,
    trim = 0x35282a,
    brass = 0xc38847,
    light = '#ffcf82',
    cream = 0xead9b4,
    ink = 0x172033;
  cube(0x253f35, 0, -0.21, 0, 90, 0.3, 90);
  cube(0x525457, 0, -0.055, 9, 19, 0.08, 6);
  for (let i = 0; i < 190; i++) {
    const x = rand() * 42 - 21,
      z = rand() * 42 - 21;
    if (Math.abs(x) < 11 && Math.abs(z) < 14) continue;
    const h = 2 + rand() * 5;
    cube(wood, x, h * 0.22, z, 0.23, h * 0.45, 0.23);
    for (let j = 0; j < 3; j++)
      part(
        cone,
        [0x122728, 0x203d37, 0x365548][j],
        x,
        h * (0.4 + 0.19 * j),
        z,
        h * (0.26 - 0.04 * j),
        h * 0.57,
        h * (0.26 - 0.04 * j),
      );
  }
  for (let i = 0; i < 44; i++) {
    const x = i * 0.48 - 10.3;
    cube(wood, x, 0.59, -12.65, 0.39, 1.3, 0.11);
    if (x < -0.7 || x > 6.5) continue;
    for (let j = 0; j < 3; j++)
      part(cone, rand() > 0.5 ? 0xad8745 : 0x767036, x, 0.7, -11 - j * 0.48, 0.24, 1.5 + rand() * 0.6, 0.25);
  }
  for (let i = 0; i < 7; i++) cube(0x978979, -3, -0.012, -6.4 - i * 0.64, 2, 0.07, 0.58);
  for (const x of [-5.5, 5.5]) {
    cube(x < 0 ? 0x364564 : 0x934839, x, 0.62, 9, 2.1, 0.89, 4.1);
    cube(ink, x, 1.18, 9, 1.86, 0.65, 2.48);
    cube(x < 0 ? 0x364564 : 0x934839, x, 1.53, 9, 1.85, 0.09, 2.19);
    for (const dx of [-0.76, 0.76]) {
      cube(light, x + dx, 0.75, 11.06, 0.44, 0.22, 0.04);
      for (const z of [7.7, 10.3]) part(rock, ink, x + dx, 0.37, z, 0.45, 0.44, 0.46);
    }
  }
  const floors = [new T.Group(), new T.Group()];
  scene.add(...floors);
  function rug(x, z, width, depth, color) {
    cube(color, x, 0.022, z, width, 0.025, depth);
    for (const sign of [-1, 1]) {
      cube(brass, x + sign * (width / 2 - 0.13), 0.04, z, 0.038, 0.012, depth - 0.25);
      cube(brass, x, 0.04, z + sign * (depth / 2 - 0.13), width - 0.25, 0.012, 0.038);
    }
  }
  function bed(x, z, w, d, blanket) {
    cube(wood, x, 0.22, z, w, 0.42, d);
    cube(cream, x, 0.53, z, w, 0.23, d);
    cube(blanket, x, 0.68, z + 0.4, w + 0.04, 0.11, d - 0.76);
    cube(wood, x, 0.6, z - d / 2, 0.98 * w, 1.24, 0.12);
    for (let dx of [-0.23, 0.23]) cube(0xffe9ca, x + dx * w, 0.72, z - d / 2 + 0.41, w * 0.4, 0.15, 0.54);
  }
  function sofa(x, z, w, color) {
    cube(color, x, 0.46, z, w, 0.72, 1.15);
    cube(color, x, 1, z - 0.52, w, 0.63, 0.22);
    for (let i = -1; i <= 1; i++) cube(0xad7454, x + i * w * 0.28, 0.85, z, w * 0.27, 0.11, 0.88);
    for (let dx of [-1, 1]) cube(color, x + dx * (w / 2 - 0.15), 0.81, z, 0.3, 0.41, 1.15);
  }
  function lamp(x, z) {
    cube(trim, x, 0.8, z, 0.07, 1.6, 0.07);
    cube(brass, x, 0.08, z, 0.45, 0.13, 0.45);
    part(new T.CylinderGeometry(0.21, 0.37, 0.48, 10), light, x, 1.65, z, 1, 1, 1);
  }
  for (let level = 0; level < 2; level++) {
    layer = floors[level];
    base = rise * level;
    // A rectangular opening leaves the entire stair flight visible from above.
    for (let j = 0; j < 24; j++) {
      const z = -5.75 + j * 0.5;
      for (const [x, w] of z > -3 && z < 2
        ? [
            [-4.575, 6.85],
            [4.575, 6.85],
          ]
        : [[0, 16]]) {
        cube([0x855237, 0x996443, 0x89583c, 0x956343][j % 4], x, -0.1, z, w, 0.2, 0.487);
        for (let pos = x - w / 2 + (j % 3) * 0.83; pos < x + w / 2; pos += 3.1)
          cube(wood, pos, 0.002, z, 0.016, 0.008, 0.48);
      }
    }
    for (const [x, z, w, d] of walls[level].slice(2)) {
      const h = z === -6 ? 2.65 : z === 6 ? 0.52 : w > d ? 1 : 1.24;
      cube(0x645254, x, h / 2, z, w, h, d);
      cube(wood, x, h + 0.04, z, w + 0.06, 0.09, d + 0.06);
      cube(trim, x, 0.14, z, w + 0.05, 0.26, d + 0.05);
      const length = Math.max(w, d);
      for (let i = 0.2; i < length; i += 0.86) {
        cube(
          wood,
          x + (w > d ? i - length / 2 : 0),
          0.55,
          z + (w > d ? 0 : i - length / 2),
          w > d ? 0.05 : w + 0.04,
          1,
          d > w ? 0.05 : d + 0.04,
        );
      }
    }
    for (const x of [-6, 1.4, 6]) {
      cube(wood, x, 1.63, -5.88, 2, 1.87, 0.08);
      for (const sign of [-1, 1])
        for (const v of [-1, 1]) cube('#6183a1', x + sign * 0.45, 1.62 + v * 0.41, -5.825, 0.84, 0.76, 0.035);
      cube(brass, x, 0.73, -5.74, 2.1, 0.1, 0.32);
    }
    const doors = level
      ? [
          [-3, -2.5],
          [-3, 2.5],
          [3, -2.5],
          [3, 2.5],
        ]
      : [[3, -1.9]];
    for (const [x, z] of doors) {
      for (const sign of [-1, 1]) cube(wood, x, 1.15, z + sign * 0.89, 0.22, 2.3, 0.14);
      cube(wood, x, 2.35, z, 0.2, 0.14, 1.95);
      cube(brass, x, 0.018, z, 0.16, 0.035, 1.74);
    }
    for (const sign of [-1, 1]) {
      const x = sign * 1.15;
      cube(wood, x, 0.45, -0.5, 0.11, 0.9, 5);
      cube(brass, x, 0.94, -0.5, 0.14, 0.08, 5.1);
    }
  }
  layer = floors[0];
  base = 0;
  rug(-5, 0.2, 5, 4.9, 0x823734);
  sofa(-5, 1.6, 3.6, 0x713c2b);
  cube(wood, -5, 0.36, -0.35, 2.2, 0.62, 0.9);
  for (const x of [-5.8, -5.5, -4.7]) cube(x < -5 ? 0xb64537 : cream, x, 0.82, -0.35, 0.14, 0.32, 0.14);
  // Fireplace and the mixing desk against the living room wall.
  cube(0x593934, -7.5, 0.96, 2.7, 0.9, 1.9, 2.1);
  cube(ink, -7.02, 0.6, 2.7, 0.1, 1.02, 1.5);
  for (let i = 0; i < 7; i++)
    part(cone, i % 2 ? light : '#f67b38', -6.94, 0.39, 2.1 + i * 0.2, 0.16, 0.38 + rand() * 0.42, 0.16);
  cube(wood, -6.6, 0.48, -4.7, 2.5, 0.96, 1);
  cube(ink, -6.6, 1, -4.7, 2.3, 0.12, 0.9);
  for (let i = 0; i < 13; i++) {
    cube(brass, -7.6 + i * 0.17, 1.07, -4.7, 0.026, 0.02, 0.62);
    cube(i % 3 ? cream : '#df5543', -7.6 + i * 0.17, 1.1, -4.95 + rand() * 0.5, 0.12, 0.08, 0.13);
  }
  bed(...furniture[0][4], 0x3e6570);
  cube(wood, 7.1, 0.83, -1.4, 1.2, 1.65, 1.9);
  for (const x of [5.4, 7]) {
    cube(ink, x, 0.48, 4.9, 1.4, 0.92, 1.2);
    for (const sign of [-1, 1]) cube(0x9da2a0, x + sign * 0.52, 0.49, 4.9, 0.065, 0.95, 1.23);
    cube(brass, x, 0.51, 5.52, 0.38, 0.13, 0.04);
  }
  cube(wood, 7.3, 0.42, 2, 0.9, 0.84, 1.8);
  lamp(-7, 4.6);
  lamp(6.8, -4.7);
  lamp(4.6, 4.9);
  layer = floors[1];
  base = rise;
  rug(0, -4.52, 5.4, 2.3, 0x813831);
  rug(5.5, -2, 4.1, 4.8, 0x324764);
  bed(...furniture[1][0], 0x495871);
  bed(...furniture[1][1], 0xa56263);
  sofa(5.5, -4.7, 3.5, 0x5a485c);
  cube(wood, 5.5, 0.37, -2.7, 2.3, 0.63, 0.95);
  cube('#8caed3', 5.4, 0.7, -2.7, 0.2, 0.03, 0.37);
  for (const [x, z, w, d] of furniture[1].slice(4)) cube(wood, x, 0.85, z, w, 1.7, d);
  lamp(-7, -4.6);
  lamp(3.7, -4.9);
  lamp(-7, 4.6);
  layer = scene;
  base = 0;
  for (let i = 0; i < 16; i++) {
    const z = 2 - ((i + 0.5) * 5) / 16,
      y = ((i + 1) * rise) / 16;
    cube(wood, 0, y / 2, z, 2.3, y, 5 / 16);
    cube(0xd2985b, 0, y, z + 0.14, 2.24, 0.025, 0.04);
    if (i % 2 === 0) for (let x of [-1.1, 1.1]) cube(brass, x, y + 0.42, z, 0.075, 0.85, 0.075);
  }
  for (const { layer, g, unlit, instances } of batches.values()) {
    const material = unlit ? new T.MeshBasicMaterial() : new T.MeshStandardMaterial({ flatShading: true });
    const mesh = new T.InstancedMesh(g, material, instances.length);
    instances.forEach(({ matrix, color }, i) => {
      mesh.setMatrixAt(i, matrix);
      mesh.setColorAt(i, color);
    });
    layer.add(mesh);
  }
  batches.clear();
  // Locke in his navy jacket. Keep the figure readable behind cutaway walls.
  const shadow = new T.Mesh(
    new T.CylinderGeometry(0.42, 0.42, 0.01, 20),
    new T.MeshBasicMaterial({ color: 0x100d18, transparent: true, opacity: 0.46 }),
  );
  shadow.scale.z = 0.72;
  scene.add(shadow);
  const actor = new T.Group();
  scene.add(actor);
  function body(g, c, x, y, z, w, h, d) {
    const obj = new T.Mesh(g, new T.MeshStandardMaterial({ color: c, flatShading: true, depthTest: false }));
    obj.scale.set(w, h, d);
    obj.position.set(x, y, z);
    obj.renderOrder = 10 + Math.round(y * 20);
    actor.add(obj);
    return obj;
  }
  const legs = [-1, 1].map((sign) => {
    body(box, 0x263756, sign * 0.29, 0.92, 0, 0.15, 0.61, 0.25);
    return body(box, ink, sign * 0.135, 0.34, 0, 0.21, 0.67, 0.28);
  });
  body(box, 0x273960, 0, 0.97, 0, 0.5, 0.72, 0.37);
  body(box, cream, 0, 1.17, 0.19, 0.13, 0.31, 0.03);
  body(rock, 0xe3b28c, 0, 1.53, 0, 0.33, 0.36, 0.32);
  body(rock, 0x321f21, 0, 1.69, -0.06, 0.39, 0.32, 0.37);
  for (const x of [-0.14, 0.14]) body(box, ink, x, 1.56, 0.29, 0.22, 0.09, 0.06).renderOrder = 49;
  const marker = body(cone, '#ffcd82', 0, 2.28, 0, 0.13, 0.27, 0.13);
  marker.rotation.z = Math.PI;
  let floorStatus,
    pos = spawn(),
    walk = true,
    angle = 0,
    pitch = 1.02,
    zoom = 1,
    drag,
    place = null,
    before = true,
    stride = 0;
  let onEntry;
  const motion = createMotion(walkStep, draw);
  function step(dx, dz, distance = 0.21) {
    if (walkStep(dx, dz, distance)) draw();
  }
  function walkStep(dx, dz, distance) {
    if (place !== null) return;
    const x = dx * Math.cos(angle) + dz * Math.sin(angle),
      z = dz * Math.cos(angle) - dx * Math.sin(angle);
    const from = { ...pos };
    move(pos, x * distance, z * distance);
    const moved = Math.hypot(pos.x - from.x, pos.z - from.z);
    if (!moved) return;
    const room = roomAt(pos);
    if (onEntry && room !== roomAt(from)) {
      // A touch press registers its held pointer after this step returns.
      const enter = onEntry;
      queueMicrotask(() => { if (enter === onEntry) enter(room); });
    }
    stride += moved * 5;
    actor.rotation.y = Math.atan2(x, z);
    legs.forEach((leg, i) => (leg.rotation.x = (i ? 1 : -1) * 0.48 * Math.sin(stride)));
    return true;
  }
  function draw() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    const ratio = renderer.getPixelRatio();
    if (canvas.width !== Math.floor(w * ratio) || canvas.height !== Math.floor(h * ratio))
      renderer.setSize(w, h, false);
    const points = destinations(before);
    const [x, z, up] = place ? points[place] || destinations(false)[place] : [pos.x, pos.z, upstairs(pos)];
    const y = place ? (up ? rise : 0) : height(pos);
    floors[1].visible = !!up;
    shadow.visible = actor.visible = !place;
    shadow.position.set(pos.x, y + 0.07, pos.z);
    actor.position.set(pos.x, height(pos), pos.z);
    const close = walk || place;
    const radius = (close ? Math.max(16, 10 / (w / h)) : Math.max(37, 30 / (w / h))) / zoom;
    const cx = close ? x : 0,
      cz = close ? z : 0,
      cy = close ? y + 0.6 : y;
    camera.aspect = w / h;
    camera.far = Math.max(150, radius + 80);
    scene.fog.density = 0.29 / radius;
    camera.updateProjectionMatrix();
    const elevation = close ? pitch : 1.21;
    camera.position.set(
      cx + radius * Math.sin(angle) * Math.cos(elevation),
      cy + radius * Math.sin(elevation),
      cz + radius * Math.cos(angle) * Math.cos(elevation),
    );
    camera.lookAt(cx, cy, cz);
    renderer.render(scene, camera);
    if (place) return;
    const placed = [];
    for (const el of labels.children) {
      const point = points[el.dataset.id];
      const [X, Z, Y] = point;
      const hidden = walk ? !nearby(pos, point) : Boolean(Y) !== up;
      if (el.hidden !== hidden) el.hidden = hidden;
      if (el.hidden) continue;
      const v = new T.Vector3(X, (Y ? rise : 0) + 1.45, Z).project(camera);
      const width = el.offsetWidth,
        height = el.offsetHeight;
      const left = Math.max(width / 2 + 3, Math.min(w - width / 2 - 3, ((v.x + 1) * w) / 2));
      let top = Math.min(walk ? h / 2 - 104 : h - 82, Math.max(82 + height, ((1 - v.y) * h) / 2 - 16));
      for (
        let j = 0;
        j < 15 &&
        placed.some(
          (b) => Math.abs(b.left - left) < (b.width + width) / 2 + 4 && Math.abs(b.top - top) < height + 4,
        );
        j++
      )
        top -= height + 5;
      placed.push({ left, top, width });
      el.style.left = left + 'px';
      el.style.top = top + 'px';
    }
    floorStatus?.(
      y > 0 && y < rise
        ? 'stairLevel'
        : up
          ? 'level2'
          : pos.z < -6
            ? 'yardLevel'
            : pos.z > 6
              ? 'frontLevel'
              : 'level1',
    );
    const floor = up ? '2' : '1';
    if (canvas.dataset.floor !== floor) canvas.dataset.floor = floor;
  }
  canvas.onpointerdown = (e) => {
    drag = [e.clientX, e.clientY, angle, pitch];
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove = (e) => {
    if (!drag || place) return;
    angle = drag[2] - (e.clientX - drag[0]) * 0.006;
    pitch = Math.min(1.38, Math.max(0.78, drag[3] + (e.clientY - drag[1]) * 0.005));
    motion.invalidate();
  };
  canvas.onlostpointercapture = () => (drag = null);
  canvas.onwheel = (e) => {
    zoom = Math.max(0.8, Math.min(1.45, zoom - e.deltaY * 0.001));
    motion.invalidate();
  };
  window.addEventListener('resize', motion.invalidate);
  canvas.addEventListener('webglcontextrestored', draw);
  return {
    focus(id, intro = before, status) {
      floorStatus = status;
      place = id;
      before = intro;
      draw();
    },
    get position() {
      return { ...pos };
    },
    motion,
    reset(saved, enter) {
      onEntry = enter;
      motion.stop();
      pos =
        saved && Number.isFinite(saved.x) && Number.isFinite(saved.z) && passable(saved)
          ? { ...saved }
          : spawn();
      angle = 0;
      walk = true;
      zoom = 1;
    },
    draw,
    step,
    get walking() {
      return walk;
    },
    toggle() {
      walk = !walk;
      zoom = 1;
    },
  };
}
