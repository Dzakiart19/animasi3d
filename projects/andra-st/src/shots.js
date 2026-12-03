import * as THREE from 'three';
import { kf, cam, place, shake, smooth, easeOut, range, V, ikArm } from './anim.js';
import { makeCreatorCharacter, lerpPose } from './human_andra.js';
import {
  box,
  canvasTex,
  makeDeskSetup,
  makeBedroomBackdrop,
  makeChair,
  makeGameScreenTexture,
  makeStreamScreenTexture,
  makeEditorScreenTexture,
  makeGenericPhone,
  makeThumbSleeve,
  makeApKingBox,
  makeToken,
} from './props_andra.js';

export const DURATION = 74.0;

export const HEADLINES = [
  { start: 0.2, end: 8.4, title: 'Berawal dari hobi bermain gim', sub: 'Saat masih SMA, pada masa pandemi' },
  { start: 8.6, end: 18.7, title: 'Awal yang tidak mudah', sub: 'Sekitar 500 subscriber' },
  { start: 18.9, end: 28.9, title: 'Klip gim mulai menarik perhatian', sub: '' },
  { start: 29.1, end: 39.7, title: 'Konsisten membangun komunitas', sub: '' },
  { start: 39.9, end: 45.5, title: 'Sekitar 15,2 juta subscriber pada 2026', sub: 'jumlah dapat berubah' },
  { start: 45.7, end: 64.8, title: '4.397.508 terjual dalam setahun', sub: 'Penjualan produk AP King · Rekor MURI 2026' },
  { start: 65.0, end: 74.0, title: 'Dari hobi, tumbuh jadi karya dan bisnis', sub: '' },
];

export const FADES = [
  [8.25, 8.48, 8.55, 8.8],
  [18.55, 18.78, 18.85, 19.1],
  [28.75, 28.98, 29.05, 29.3],
  [39.55, 39.78, 39.85, 40.1],
  [45.35, 45.58, 45.65, 45.9],
  [64.65, 64.88, 64.95, 65.2],
];

// Exact voiceover-aligned Indonesian captions (matching the uploaded narration)
export const CAPTIONS = [
  [0.1, 'Andra ST, atau Febrian Paundra Alditama', 3.45],
  [3.7, 'memulai perjalanannya dari hobi bermain gim', 6.2],
  [6.7, 'Saat masih SMA, pada masa pandemi,', 9.35],
  [9.55, 'ia mencoba mengunggah konten dan live streaming', 12.5],
  [12.9, 'Awalnya, hasilnya belum besar', 15.7],
  [16.1, 'sekitar 500 subscriber, dan sempat ingin berhenti', 20.4],
  [20.7, 'Namun ia tetap merekam permainan yang disukainya', 23.4],
  [23.5, 'Klip momen lucu dan seru lalu ia edit dan unggah', 26.5],
  [26.8, 'Tak disangka, konten itu menarik perhatian', 29.8],
  [30.0, 'Ia konsisten membuat video dan membangun komunitas', 34.6],
  [34.9, 'Audiensnya tumbuh lewat hiburan dan kolaborasi', 39.5],
  [39.8, 'Pada 2026, kanalnya menampilkan sekitar 15 juta subscriber', 45.25],
  [45.55, 'Andra juga mengembangkan brand sarung jempol AP King', 50.9],
  [51.2, 'Terjual 4.397.508 buah dalam setahun (Rekor MURI 2026)', 64.75],
  [65.1, 'Hobi, konsistensi, dan komunitas tumbuh jadi karya dan bisnis', 73.6],
];

const SIT_POSE = {
  drop: -0.34,
  spine: [0.06, 0, 0],
  chest: [0.05, 0, 0],
  lHip: [-1.42, 0.08, 0.08],
  lKn: [1.45, 0, 0],
  rHip: [-1.42, -0.08, -0.08],
  rKn: [1.45, 0, 0],
};

// Scene 1 (0 - 8.5s): Awal Menyukai Gim (Pandemi, SMA, di rumah)
function shot1({ makeStage }) {
  const scene = makeStage({
    sunDir: [-2.2, 4.8, 3.5],
    sun: 1.9,
    skyPalette: { top: 0x426ea6, mid: 0x89b3e0, horizon: 0xf7dfc2, floorC: 0xd9c2a8 },
  });
  scene.add(makeBedroomBackdrop());

  const desk = makeDeskSetup({ upgraded: false });
  desk.screenMesh.material = new THREE.MeshBasicMaterial({ map: makeGameScreenTexture() });
  scene.add(desk.group);

  const chair = makeChair({ gaming: false });
  chair.position.set(0, 0, 0.56);
  chair.rotation.y = Math.PI;
  scene.add(chair);

  // Facing -Z: left shoulder is -X, right shoulder is +X
  const andra = makeCreatorCharacter({ stage: 'teen', headphones: false });
  andra.root.position.set(0, 0, 0.52);
  andra.root.rotation.y = Math.PI;
  scene.add(andra.root);

  const camera = cam(36);
  return {
    scene,
    camera,
    update(lt) {
      andra.setPose({
        ...SIT_POSE,
        head: [0.05 + Math.sin(lt * 1.4) * 0.03, Math.sin(lt * 0.9) * 0.06, 0],
      });
      andra.setExpr('happy', 0.1 + Math.sin(lt * 3.1) * 0.06);

      const tap = Math.sin(lt * 11) * 0.015;
      ikArm(andra, 'l', V(-0.15, 0.81 + Math.max(0, tap), 0.13), V(-0.38, 0.82, 0.36), V(0, 0, -1));
      ikArm(andra, 'r', V(0.22 + Math.sin(lt * 4) * 0.025, 0.81, 0.14), V(0.4, 0.82, 0.36), V(0, 0, -1));

      const s = shake(lt, 0.45, 1);
      const pos = kf(lt, [
        [0, [1.45, 1.48, 1.92]],
        [4.5, [1.08, 1.38, 1.56]],
        [8.5, [0.76, 1.3, 1.24]],
      ]);
      const look = kf(lt, [
        [0, [0.02, 1.08, 0.08]],
        [8.5, [0.0, 1.1, -0.08]],
      ]);
      place(camera, [pos[0] + s[0], pos[1] + s[1], pos[2] + s[2]], look);
      return { exposure: 1.06 };
    },
  };
}

// Scene 2 (8.5 - 18.8s): Percobaan Pertama (Live streaming, ~500 subscriber, kecewa)
function shot2({ makeStage }) {
  const scene = makeStage({
    sunDir: [2.2, 4.4, 2.8],
    sun: 1.55,
    skyPalette: { top: 0x1e2c4a, mid: 0x38507a, horizon: 0x9aaec9, floorC: 0x6b778d },
  });
  scene.add(makeBedroomBackdrop());

  const desk = makeDeskSetup({ upgraded: false });
  desk.screenMesh.material = new THREE.MeshBasicMaterial({ map: makeStreamScreenTexture('~500 subscriber') });
  scene.add(desk.group);

  const chair = makeChair({ gaming: false });
  chair.position.set(0, 0, 0.56);
  chair.rotation.y = Math.PI;
  scene.add(chair);

  // Facing -Z: left shoulder is -X, right shoulder is +X
  const andra = makeCreatorCharacter({ stage: 'teen', headphones: true });
  andra.root.position.set(0, 0, 0.52);
  andra.root.rotation.y = Math.PI;
  scene.add(andra.root);

  // Generic viewer / "~500 subscriber" card angled toward 3/4 side-front camera
  const badgeTex = canvasTex(360, 140, (ctx, w, h) => {
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 6;
    ctx.strokeRect(4, 4, w - 8, h - 8);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 22px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PENONTON', w / 2, 48);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 34px sans-serif';
    ctx.fillText('~500 subscriber', w / 2, 102);
  }).tex;
  const badge = new THREE.Mesh(
    new THREE.PlaneGeometry(0.41, 0.16),
    new THREE.MeshBasicMaterial({ map: badgeTex })
  );
  badge.position.set(-0.22, 1.38, 0.02);
  badge.rotation.y = 0.78;
  scene.add(badge);

  const camera = cam(35);
  return {
    scene,
    camera,
    update(lt) {
      const slump = smooth(range(lt, 2.6, 5.8));
      const lookMonitor = lerpPose(
        { ...SIT_POSE, spine: [0.04, 0, 0], head: [0.02, 0, 0] },
        { ...SIT_POSE, spine: [0.14, 0, 0], chest: [0.08, 0, 0], head: [0.22, -0.04, 0.03] },
        slump
      );
      andra.setPose(lookMonitor);
      andra.setExpr(slump > 0.35 ? 'sad' : 'neutral', slump > 0.35 ? 0.05 : 0.09);

      if (slump < 0.5) {
        ikArm(andra, 'l', V(-0.14, 0.81, 0.14), V(-0.38, 0.82, 0.36), V(0, 0, -1));
        ikArm(andra, 'r', V(0.22, 0.81, 0.14), V(0.4, 0.82, 0.36), V(0, 0, -1));
      } else {
        ikArm(andra, 'l', V(-0.22, 0.8, 0.18), V(-0.38, 0.82, 0.36), V(0, 0, -1));
        ikArm(andra, 'r', V(0.2, 0.81, 0.24), V(0.42, 0.86, 0.42), V(0, 0, -1));
      }

      badge.position.y = 1.38 + Math.sin(lt * 2.0) * 0.015;
      const s = shake(lt, 0.35, 2);
      const pos = kf(lt, [
        [0, [1.66, 1.44, 0.68]],
        [5.5, [1.54, 1.38, 0.46]],
        [10.3, [1.48, 1.36, 0.38]],
      ]);
      const look = kf(lt, [
        [0, [-0.14, 1.22, 0.14]],
        [10.3, [-0.14, 1.22, 0.12]],
      ]);
      place(camera, [pos[0] + s[0], pos[1] + s[1], pos[2] + s[2]], look);
      return { exposure: 1.04 };
    },
  };
}

// Scene 3 (18.8 - 29.0s): Menemukan Format Konten (klip lucu, edit, grafik naik)
function shot3({ makeStage }) {
  const scene = makeStage({
    sunDir: [-2.4, 5.2, 3.8],
    sun: 2.05,
    skyPalette: { top: 0x255794, mid: 0x629be0, horizon: 0xf7cfa4, floorC: 0xd9c2a8 },
  });
  scene.add(makeBedroomBackdrop());

  const desk = makeDeskSetup({ upgraded: false });
  desk.screenMesh.material = new THREE.MeshBasicMaterial({ map: makeEditorScreenTexture() });
  scene.add(desk.group);

  const chair = makeChair({ gaming: true });
  chair.position.set(0, 0, 0.56);
  chair.rotation.y = Math.PI;
  scene.add(chair);

  // Facing -Z: left shoulder is -X, right shoulder is +X
  const andra = makeCreatorCharacter({ stage: 'creator', headphones: true });
  andra.root.position.set(0, 0, 0.52);
  andra.root.rotation.y = Math.PI;
  scene.add(andra.root);

  // Floating highlight clips + rising 3D bars
  const clips = [];
  const colors = [0x38bdf8, 0xf59e0b, 0x34d399, 0xfb7185];
  for (let i = 0; i < 6; i++) {
    const c = box(0.2, 0.13, 0.014, new THREE.MeshStandardMaterial({
      color: colors[i % colors.length],
      emissive: colors[i % colors.length],
      emissiveIntensity: 0.22,
      roughness: 0.35,
    }));
    scene.add(c);
    clips.push(c);
  }

  const bars = [];
  for (let i = 0; i < 6; i++) {
    const h = 0.12 + i * i * 0.026;
    const b = box(0.08, h, 0.08, new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.25,
      roughness: 0.35,
    }));
    b.position.set(0.45 + i * 0.11, 0.78 + h / 2, -0.05);
    scene.add(b);
    bars.push({ mesh: b, h });
  }

  const camera = cam(36);
  return {
    scene,
    camera,
    update(lt) {
      const joy = Math.sin(lt * 5.2) * 0.04;
      andra.setPose({
        ...SIT_POSE,
        head: [-0.04 + joy, Math.sin(lt * 2.2) * 0.1, 0],
      });
      andra.setExpr('laugh', 0.26 + Math.abs(Math.sin(lt * 4.5)) * 0.22);

      ikArm(andra, 'l', V(-0.15, 0.82, 0.14), V(-0.38, 0.83, 0.36), V(0, 0, -1));
      ikArm(andra, 'r', V(0.24 + Math.sin(lt * 5) * 0.03, 0.82, 0.13), V(0.4, 0.83, 0.36), V(0, 0, -1));

      const launch = smooth(range(lt, 2.8, 9.6));
      clips.forEach((c, i) => {
        const u = Math.max(0, Math.min(1, launch * 1.3 - i * 0.11));
        c.visible = u > 0.02;
        c.position.set(-0.04 + u * (0.48 + i * 0.08), 1.12 + u * (0.36 + (i % 3) * 0.12), -0.15 + u * 0.18);
        c.rotation.set(0.1 * Math.sin(lt * 2 + i), u * 0.8, Math.sin(lt * 3 + i) * 0.12);
        c.scale.setScalar(0.5 + 0.58 * easeOut(u));
      });

      bars.forEach((b, i) => {
        const grow = easeOut(range(lt, 3.6 + i * 0.4, 4.9 + i * 0.4));
        b.mesh.scale.y = Math.max(0.02, grow);
        b.mesh.position.y = 0.78 + (b.h * b.mesh.scale.y) / 2;
      });

      const s = shake(lt, 0.55, 3);
      const pos = kf(lt, [
        [0, [1.05, 1.38, 1.56]],
        [5.0, [0.88, 1.36, 1.82]],
        [10.2, [1.12, 1.42, 1.98]],
      ]);
      place(camera, [pos[0] + s[0], pos[1] + s[1], pos[2] + s[2]], [0.22, 1.16, 0.02]);
      return { exposure: 1.06 };
    },
  };
}

// Scene 4 (29.0 - 39.8s): Konsistensi dan Komunitas (rutin ngonten + kolaborasi kreator)
function shot4({ makeStage }) {
  const scene = makeStage({
    sunDir: [-2.8, 6.0, 4.2],
    sun: 2.1,
    skyPalette: { top: 0x22518a, mid: 0x5d99db, horizon: 0xf6d3ac, floorC: 0xdcc5ac },
  });

  const rug = new THREE.Mesh(
    new THREE.CylinderGeometry(1.75, 1.75, 0.02, 48),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.9 })
  );
  rug.receiveShadow = true;
  scene.add(rug);

  // Facing +Z: left shoulder ('l') is +X (viewer right), right shoulder ('r') is -X (viewer left)
  const andra = makeCreatorCharacter({ stage: 'creator', headphones: true });
  andra.root.position.set(0, 0, 0);
  scene.add(andra.root);

  const buddyL = makeCreatorCharacter({
    stage: 'teen',
    shirtHex: 0x0f766e,
    hairHex: 0x2c1e16,
    headphones: true,
  });
  buddyL.root.position.set(-0.62, 0, -0.22);
  buddyL.root.rotation.y = 0.22;
  scene.add(buddyL.root);

  const buddyR = makeCreatorCharacter({
    stage: 'teen',
    shirtHex: 0xb45309,
    hairHex: 0x18181b,
    headphones: false,
  });
  buddyR.root.position.set(0.62, 0, -0.22);
  buddyR.root.rotation.y = -0.22;
  scene.add(buddyR.root);

  const tokens = [];
  const kinds = ['heart', 'star', 'play', 'heart', 'star', 'play', 'heart', 'star'];
  const cols = [0xf43f5e, 0xf59e0b, 0x3b82f6, 0x10b981];
  for (let i = 0; i < kinds.length; i++) {
    const tMesh = makeToken(kinds[i], cols[i % cols.length]);
    scene.add(tMesh);
    tokens.push({ mesh: tMesh, angle: (i / kinds.length) * Math.PI * 2, yOff: 1.08 + (i % 3) * 0.25 });
  }

  const camera = cam(36);
  return {
    scene,
    camera,
    update(lt) {
      const collab = smooth(range(lt, 4.0, 5.8));
      const bxL = -1.35 + collab * 0.8;
      const bxR = 1.35 - collab * 0.8;
      buddyL.root.position.x = bxL;
      buddyR.root.position.x = bxR;

      const wave = Math.sin(lt * 6.0);
      andra.setPose({
        spine: [0, Math.sin(lt * 1.5) * 0.06, 0],
        head: [-0.04, Math.sin(lt * 2.1) * 0.1, 0],
        lHip: [0, 0, 0.05],
        rHip: [0, 0, -0.05],
      });
      andra.setExpr('happy', 0.22 + Math.abs(wave) * 0.14);
      ikArm(andra, 'l', V(0.34, 1.24 + wave * 0.06, 0.2), V(0.45, 0.96, 0.0), V(0, 0, 1));
      ikArm(andra, 'r', V(-0.34, 1.2 - wave * 0.05, 0.2), V(-0.45, 0.96, 0.0), V(0, 0, 1));

      buddyL.setPose({ head: [0, 0.15, 0], spine: [0, 0.08, 0] });
      buddyL.setExpr('happy', 0.2);
      ikArm(buddyL, 'l', V(bxL + 0.28, 1.24 + wave * 0.05, 0.06), V(bxL + 0.34, 0.96, -0.1), V(0, 0, 1));
      ikArm(buddyL, 'r', V(bxL - 0.24, 0.98, 0.04), V(bxL - 0.3, 0.96, -0.18), V(0, 0, 1));

      buddyR.setPose({ head: [0, -0.15, 0], spine: [0, -0.08, 0] });
      buddyR.setExpr('laugh', 0.26);
      ikArm(buddyR, 'r', V(bxR - 0.28, 1.24 - wave * 0.05, 0.06), V(bxR - 0.34, 0.96, -0.1), V(0, 0, 1));
      ikArm(buddyR, 'l', V(bxR + 0.24, 0.98, 0.04), V(bxR + 0.3, 0.96, -0.18), V(0, 0, 1));

      tokens.forEach((tk, i) => {
        const a = tk.angle + lt * 0.75;
        const rad = 0.85 + collab * 0.2;
        tk.mesh.position.set(Math.cos(a) * rad, tk.yOff + Math.sin(lt * 2.5 + i) * 0.07, Math.sin(a) * rad * 0.55);
        tk.mesh.rotation.y = lt * 1.8 + i;
      });

      const s = shake(lt, 0.45, 4);
      const pos = kf(lt, [
        [0, [0.18, 1.44, 3.25]],
        [5.0, [-0.12, 1.44, 3.65]],
        [10.8, [0.0, 1.46, 3.85]],
      ]);
      place(camera, [pos[0] + s[0], pos[1] + s[1], pos[2] + s[2]], [0, 1.24, -0.05]);
      return { exposure: 1.06 };
    },
  };
}

// Scene 5 (39.8 - 45.6s): Audiens Bertumbuh (Grafik visual + ponsel generik Andra ST ~15,2 jt)
function shot5({ makeStage }) {
  const scene = makeStage({
    sunDir: [-2.4, 6.2, 4.5],
    sun: 2.2,
    skyPalette: { top: 0x1e3a8a, mid: 0x3b82f6, horizon: 0xfde68a, floorC: 0xcbd5e1 },
  });

  const phone = makeGenericPhone();
  phone.scale.setScalar(0.84);
  phone.position.set(0.32, 1.1, 0.14);
  phone.rotation.y = -0.16;
  scene.add(phone);

  // Facing +Z: 'l' is +X (closer to phone), 'r' is -X (outer side)
  const andra = makeCreatorCharacter({ stage: 'creator', headphones: false });
  andra.root.position.set(-0.44, 0, -0.08);
  andra.root.rotation.y = 0.24;
  scene.add(andra.root);

  const bars = [];
  for (let i = 0; i < 8; i++) {
    const h = 0.16 + Math.pow(i / 7, 1.9) * 1.35;
    const mat = new THREE.MeshStandardMaterial({
      color: i >= 6 ? 0xf59e0b : 0x3b82f6,
      emissive: i >= 6 ? 0xd97706 : 0x1d4ed8,
      emissiveIntensity: 0.22,
      roughness: 0.35,
    });
    const m = box(0.11, h, 0.11, mat, [-0.6 + i * 0.17, h / 2, -0.58]);
    scene.add(m);
    bars.push({ mesh: m, h });
  }

  const camera = cam(35);
  return {
    scene,
    camera,
    update(lt) {
      andra.setPose({ head: [-0.04, 0.2, 0], spine: [0, 0.12, 0] });
      andra.setExpr('confident', 0.14);
      ikArm(andra, 'l', V(-0.1, 1.16, 0.16), V(-0.18, 0.96, -0.06), V(0, 0, 1));
      ikArm(andra, 'r', V(-0.7, 0.94, 0.02), V(-0.72, 0.92, -0.16), V(0, 0, 1));

      phone.position.y = 1.1 + Math.sin(lt * 1.8) * 0.02;
      bars.forEach((b, i) => {
        const g = easeOut(range(lt, 0.2 + i * 0.22, 1.3 + i * 0.22));
        b.mesh.scale.y = Math.max(0.02, g);
        b.mesh.position.y = (b.h * b.mesh.scale.y) / 2;
      });

      const s = shake(lt, 0.4, 5);
      const pos = kf(lt, [
        [0, [-0.12, 1.38, 3.25]],
        [5.8, [0.02, 1.32, 2.95]],
      ]);
      place(camera, [pos[0] + s[0], pos[1] + s[1], pos[2] + s[2]], [-0.02, 1.2, -0.02]);
      return { exposure: 1.06 };
    },
  };
}

// Scene 6 (45.6 - 64.9s): Dari Kreator ke Bisnis (Sarung jempol AP King + 4.397.508 terjual + Rekor MURI 2026)
function shot6({ makeStage }) {
  const scene = makeStage({
    sunDir: [-2.8, 6.0, 4.2],
    sun: 2.15,
    skyPalette: { top: 0x1e293b, mid: 0x3b5278, horizon: 0xf6d3a6, floorC: 0xc2b29b },
  });

  const bench = box(1.8, 0.06, 0.9, new THREE.MeshStandardMaterial({ color: 0xb68a5e, roughness: 0.65 }), [0, 0.86, 0.1]);
  scene.add(bench);
  for (const sx of [-0.8, 0.8]) {
    scene.add(box(0.07, 0.86, 0.72, new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 }), [sx, 0.43, 0.1]));
  }

  // Facing +Z: 'l' is +X, 'r' is -X
  const andra = makeCreatorCharacter({ stage: 'founder', headphones: false });
  andra.root.position.set(-0.36, 0, -0.35);
  andra.root.rotation.y = 0.1;
  scene.add(andra.root);

  const cushion = box(0.28, 0.04, 0.22, new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.7 }), [-0.32, 0.91, 0.26]);
  scene.add(cushion);
  const sleeve = makeThumbSleeve(1.25);
  sleeve.position.set(-0.32, 0.94, 0.26);
  sleeve.rotation.z = -0.3;
  scene.add(sleeve);

  const heroBox = makeApKingBox(1.25);
  heroBox.position.set(0.14, 1.08, 0.22);
  scene.add(heroBox);

  const flowBoxes = [];
  for (let i = 0; i < 8; i++) {
    const fb = makeApKingBox(0.72);
    scene.add(fb);
    flowBoxes.push(fb);
  }

  for (let i = 0; i < 3; i++) {
    const ped = new THREE.Mesh(
      new THREE.CylinderGeometry(0.15, 0.17, 0.52 + i * 0.11, 20),
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.6 })
    );
    ped.position.set(0.95 + i * 0.22, (0.52 + i * 0.11) / 2, -0.12 + i * 0.24);
    ped.castShadow = ped.receiveShadow = true;
    scene.add(ped);
  }

  // Compact product milestone stand placed cleanly in right-middle background BELOW #topBox
  const plaqueTex = canvasTex(512, 240, (ctx, w, h) => {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 10;
    ctx.strokeRect(8, 8, w - 16, h - 16);
    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 26px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PENJUALAN PRODUK AP KING', w / 2, 54);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 54px sans-serif';
    ctx.fillText('4.397.508', w / 2, 130);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '600 22px sans-serif';
    ctx.fillText('terjual dalam setahun · Rekor MURI 2026', w / 2, 192);
  }).tex;
  const plaque = new THREE.Mesh(
    new THREE.PlaneGeometry(0.84, 0.4),
    new THREE.MeshBasicMaterial({ map: plaqueTex })
  );
  plaque.position.set(0.36, 1.48, -0.45);
  scene.add(plaque);

  const camera = cam(36);
  return {
    scene,
    camera,
    update(lt) {
      andra.setPose({ head: [0.06, 0.14, 0], spine: [0.04, 0.08, 0] });
      andra.setExpr('confident', 0.14);
      ikArm(andra, 'l', V(-0.08, 1.08, 0.16), V(-0.08, 1.0, -0.12), V(0, 0, 1));
      ikArm(andra, 'r', V(-0.56, 1.02, 0.18), V(-0.62, 1.0, -0.1), V(0, 0, 1));

      heroBox.rotation.y = Math.sin(lt * 0.9) * 0.22;
      sleeve.rotation.y = lt * 0.8;

      const streamOn = smooth(range(lt, 4.0, 6.0));
      flowBoxes.forEach((fb, i) => {
        const u = (lt * 0.35 + i * 0.125) % 1;
        fb.visible = streamOn > 0.05;
        fb.position.set(
          0.18 + u * 1.0,
          1.08 + Math.sin(u * Math.PI) * 0.42,
          0.18 - u * 0.12
        );
        fb.rotation.set(0.15 * Math.sin(lt + i), u * 1.2, 0);
        fb.scale.setScalar(0.72 * streamOn);
      });

      const plaqueAppear = easeOut(range(lt, 5.8, 7.2));
      plaque.scale.setScalar(Math.max(0.01, plaqueAppear));
      plaque.visible = plaqueAppear > 0.02;

      const s = shake(lt, 0.4, 6);
      const pos = kf(lt, [
        [0, [-0.32, 1.42, 2.4]],
        [6.0, [0.02, 1.44, 2.95]],
        [13.0, [0.16, 1.5, 3.2]],
        [19.3, [0.12, 1.48, 3.12]],
      ]);
      const look = kf(lt, [
        [0, [-0.12, 1.12, 0.12]],
        [8.0, [0.04, 1.16, 0.0]],
        [19.3, [0.08, 1.18, -0.02]],
      ]);
      place(camera, [pos[0] + s[0], pos[1] + s[1], pos[2] + s[2]], look);
      return { exposure: 1.06 };
    },
  };
}

// Scene 7 (64.9 - 74.0s): Penutup (Studio 2026, dewasa & optimistis)
function shot7({ makeStage }) {
  const scene = makeStage({
    sunDir: [-2.5, 6.2, 4.5],
    sun: 2.25,
    skyPalette: { top: 0x1e3a8a, mid: 0x4f7cc4, horizon: 0xf9d8a7, floorC: 0xcab69b },
  });

  const desk = makeDeskSetup({ upgraded: true });
  desk.screenMesh.material = new THREE.MeshBasicMaterial({ map: makeEditorScreenTexture() });
  desk.group.position.set(0, 0, -0.55);
  scene.add(desk.group);

  // Facing +Z: 'l' is +X, 'r' is -X
  const andra = makeCreatorCharacter({ stage: 'founder', headphones: false });
  andra.root.position.set(-0.22, 0, 0.35);
  andra.root.rotation.y = 0.15;
  scene.add(andra.root);

  const shelf = box(0.65, 0.82, 0.36, new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 }), [0.76, 0.41, 0.12]);
  scene.add(shelf);
  for (let i = 0; i < 3; i++) {
    const bx = makeApKingBox(0.78);
    bx.position.set(0.58 + i * 0.18, 0.94, 0.12);
    bx.rotation.y = -0.2;
    scene.add(bx);
  }

  const tokens = [];
  const kinds = ['play', 'heart', 'star', 'play', 'heart', 'star'];
  const cols = [0x3b82f6, 0xf43f5e, 0xf59e0b];
  for (let i = 0; i < kinds.length; i++) {
    const tk = makeToken(kinds[i], cols[i % 3]);
    scene.add(tk);
    tokens.push({ mesh: tk, angle: (i / kinds.length) * Math.PI * 2 });
  }

  const camera = cam(35);
  return {
    scene,
    camera,
    update(lt) {
      andra.setPose({
        spine: [0, Math.sin(lt * 0.9) * 0.04, 0],
        head: [-0.04, Math.sin(lt * 1.1) * 0.08, 0],
      });
      andra.setExpr('confident', 0.14);
      // Fixed anatomical sides when facing +Z: 'l' -> +X, 'r' -> -X
      ikArm(andra, 'l', V(0.14, 1.16 + Math.sin(lt * 1.8) * 0.03, 0.44), V(0.16, 0.96, 0.16), V(0, 0, 1));
      ikArm(andra, 'r', V(-0.48, 0.96, 0.38), V(-0.52, 0.94, 0.18), V(0, 0, 1));

      tokens.forEach((tk, i) => {
        const a = tk.angle + lt * 0.55;
        tk.mesh.position.set(-0.08 + Math.cos(a) * 1.05, 1.32 + Math.sin(lt * 2 + i) * 0.09, Math.sin(a) * 0.58);
        tk.mesh.rotation.y = lt * 1.5 + i;
      });

      const s = shake(lt, 0.4, 7);
      const pos = kf(lt, [
        [0, [0.1, 1.44, 2.95]],
        [9.1, [0.2, 1.54, 3.45]],
      ]);
      place(camera, [pos[0] + s[0], pos[1] + s[1], pos[2] + s[2]], [0.12, 1.24, 0.05]);
      return { exposure: 1.06 };
    },
  };
}

export const SHOTS = [
  { start: 0.0, end: 8.5, build: shot1 },
  { start: 8.5, end: 18.8, build: shot2 },
  { start: 18.8, end: 29.0, build: shot3 },
  { start: 29.0, end: 39.8, build: shot4 },
  { start: 39.8, end: 45.6, build: shot5 },
  { start: 45.6, end: 64.9, build: shot6 },
  { start: 64.9, end: 74.0, build: shot7 },
];
