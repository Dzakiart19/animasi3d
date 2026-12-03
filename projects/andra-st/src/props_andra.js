import * as THREE from 'three';
import { materials } from './materials.js';

const shadow = (o) => {
  o.traverse((c) => {
    if (c.isMesh) {
      c.castShadow = true;
      c.receiveShadow = true;
    }
  });
  return o;
};

export const box = (w, h, d, mat, p = [0, 0, 0], r = [0, 0, 0]) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(...p);
  m.rotation.set(...r);
  return m;
};

// Canvas-drawn screen texture helper
export function canvasTex(w, h, drawFn) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  drawFn(ctx, w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return { tex, canvas: c, ctx };
}

// Bedroom / Studio Wooden Desk + Chair + Modest PC Setup
export function makeDeskSetup({ upgraded = false } = {}) {
  const M = materials();
  const g = new THREE.Group();
  const deskMat = new THREE.MeshStandardMaterial({
    color: upgraded ? 0x262934 : 0xa5754a,
    roughness: upgraded ? 0.55 : 0.72,
  });
  const legMat = new THREE.MeshStandardMaterial({ color: 0x23262f, roughness: 0.65, metalness: 0.3 });
  const darkPlastic = new THREE.MeshStandardMaterial({ color: 0x16181f, roughness: 0.5 });

  // Tabletop (y = 0.74)
  g.add(box(1.55, 0.05, 0.78, deskMat, [0, 0.74, 0]));
  for (const sx of [-0.7, 0.7]) {
    for (const sz of [-0.32, 0.32]) {
      g.add(box(0.05, 0.72, 0.05, legMat, [sx, 0.36, sz]));
    }
  }

  // Desk mat
  g.add(
    box(
      0.72,
      0.008,
      0.36,
      new THREE.MeshStandardMaterial({ color: upgraded ? 0x1e293b : 0x2f3542, roughness: 0.9 }),
      [0, 0.77, 0.1]
    )
  );

  // Keyboard & Mouse
  g.add(box(0.38, 0.018, 0.14, darkPlastic, [-0.04, 0.78, 0.1]));
  const keyGlow = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.7,
  });
  g.add(box(0.36, 0.006, 0.12, keyGlow, [-0.04, 0.79, 0.1]));
  g.add(box(0.065, 0.022, 0.105, darkPlastic, [0.24, 0.782, 0.12]));

  // Monitor stand + monitor
  g.add(box(0.22, 0.018, 0.16, legMat, [0, 0.774, -0.18]));
  g.add(box(0.05, 0.18, 0.04, legMat, [0, 0.86, -0.21]));

  const scrW = upgraded ? 0.86 : 0.72;
  const scrH = upgraded ? 0.48 : 0.42;
  g.add(box(scrW + 0.03, scrH + 0.03, 0.032, darkPlastic, [0, 1.06, -0.2]));

  // Screen surface (assigned by caller)
  const screenMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(scrW, scrH),
    new THREE.MeshBasicMaterial({ color: 0x1e293b })
  );
  screenMesh.position.set(0, 1.06, -0.183);
  g.add(screenMesh);

  // Simple PC tower on right
  const pcMat = new THREE.MeshStandardMaterial({ color: 0x1b1e28, roughness: 0.55 });
  g.add(box(0.22, 0.44, 0.42, pcMat, [0.58, 0.985, -0.06]));
  const pcStrip = new THREE.MeshStandardMaterial({
    color: upgraded ? 0xf59e0b : 0x3b82f6,
    emissive: upgraded ? 0xd97706 : 0x2563eb,
    emissiveIntensity: 0.85,
  });
  g.add(box(0.012, 0.34, 0.015, pcStrip, [0.475, 0.98, 0.145]));

  // Simple desk microphone
  g.add(box(0.08, 0.012, 0.08, legMat, [-0.36, 0.77, 0.08]));
  g.add(box(0.018, 0.15, 0.018, legMat, [-0.36, 0.84, 0.08]));
  const micHead = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.024, 0.04, 8, 16),
    new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.5, roughness: 0.4 })
  );
  micHead.position.set(-0.36, 0.94, 0.09);
  micHead.rotation.x = 0.25;
  g.add(micHead);

  // Desk lamp
  const lampGroup = new THREE.Group();
  lampGroup.position.set(-0.58, 0.765, -0.18);
  lampGroup.add(new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.02, 20), legMat));
  lampGroup.add(box(0.016, 0.32, 0.016, legMat, [0, 0.16, 0], [0, 0, -0.15]));
  const shade = new THREE.Mesh(
    new THREE.ConeGeometry(0.075, 0.1, 20),
    new THREE.MeshStandardMaterial({ color: upgraded ? 0xf59e0b : 0xe2e8f0, roughness: 0.5 })
  );
  shade.position.set(0.06, 0.31, 0.04);
  shade.rotation.z = -0.5;
  lampGroup.add(shade);
  g.add(lampGroup);

  shadow(g);
  return { group: g, screenMesh };
}

// Simple bedroom backdrop (wall, warm window, simple bed corner, shelf)
export function makeBedroomBackdrop() {
  const g = new THREE.Group();
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xe6dfd5, roughness: 0.95 });
  const floorMat = new THREE.MeshStandardMaterial({ color: 0xc2ab8e, roughness: 0.9 });

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = 0.002;
  floor.receiveShadow = true;
  g.add(floor);

  const backWall = box(7, 4.2, 0.12, wallMat, [0, 2.1, -1.35]);
  g.add(backWall);

  // Window with warm daylight pane
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x7a5c43, roughness: 0.8 });
  const winPane = new THREE.Mesh(
    new THREE.PlaneGeometry(1.15, 1.05),
    new THREE.MeshBasicMaterial({ color: 0xffedd5 })
  );
  winPane.position.set(-1.35, 1.95, -1.28);
  g.add(winPane);
  g.add(box(1.25, 0.06, 0.06, frameMat, [-1.35, 2.48, -1.27]));
  g.add(box(1.25, 0.06, 0.06, frameMat, [-1.35, 1.42, -1.27]));
  g.add(box(0.06, 1.12, 0.06, frameMat, [-1.35, 1.95, -1.27]));

  // Modest wall shelf with a small book stack & plant pot
  g.add(box(0.95, 0.04, 0.22, frameMat, [1.05, 1.85, -1.2]));
  g.add(box(0.14, 0.18, 0.14, new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.7 }), [0.85, 1.96, -1.2]));
  g.add(box(0.12, 0.15, 0.14, new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.7 }), [1.02, 1.945, -1.2]));
  const pot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.07, 0.05, 0.11, 16),
    new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.8 })
  );
  pot.position.set(1.28, 1.925, -1.2);
  g.add(pot);
  const leaves = new THREE.Mesh(
    new THREE.SphereGeometry(0.085, 14, 12),
    new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.8 })
  );
  leaves.position.set(1.28, 2.02, -1.2);
  g.add(leaves);

  shadow(g);
  return g;
}

// Generic stylized gaming chair
export function makeChair({ gaming = false } = {}) {
  const g = new THREE.Group();
  const baseMat = new THREE.MeshStandardMaterial({ color: 0x1e222b, roughness: 0.6 });
  const trimMat = new THREE.MeshStandardMaterial({
    color: gaming ? 0x3b82f6 : 0x475569,
    roughness: 0.7,
  });
  g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.03, 18), baseMat));
  g.add(box(0.06, 0.42, 0.06, baseMat, [0, 0.21, 0]));
  g.add(box(0.46, 0.07, 0.46, trimMat, [0, 0.45, 0]));
  g.add(box(0.44, 0.62, 0.07, trimMat, [0, 0.78, -0.2], [-0.1, 0, 0]));
  return shadow(g);
}

// Generic screen textures (no brand logos or YouTube UI clones!)
export function makeGameScreenTexture() {
  return canvasTex(512, 320, (ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#0f172a');
    grad.addColorStop(1, '#1e3a5f');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Stylized colorful arcade blocks & horizon grid
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.25)';
    ctx.lineWidth = 2;
    for (let y = 180; y < h; y += 24) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
    const colors = ['#38bdf8', '#f59e0b', '#34d399', '#fb7185'];
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = colors[i % colors.length];
      ctx.fillRect(60 + i * 68, 120 + ((i % 2) * 35), 42, 42);
    }
    // Generic REC badge
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(46, 36, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('REC 00:14', 66, 43);
  }).tex;
}

export function makeStreamScreenTexture(subText = '~500 subscriber') {
  return canvasTex(512, 320, (ctx, w, h) => {
    ctx.fillStyle = '#111827';
    ctx.fillRect(0, 0, w, h);

    // Main generic stream viewport
    ctx.fillStyle = '#1f2937';
    ctx.fillRect(20, 20, 310, 220);
    ctx.fillStyle = '#3b82f6';
    ctx.fillRect(36, 36, 90, 26);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText('LIVE STREAM', 46, 54);

    // Generic chat lines (no YouTube logo or UI clone)
    ctx.fillStyle = '#18202c';
    ctx.fillRect(344, 20, 148, 280);
    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText('OBROLAN', 360, 46);
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = i % 2 ? '#334155' : '#263244';
      ctx.fillRect(358, 66 + i * 34, 118, 18);
    }

    // Simple modest subscriber counter bar
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(20, 252, 310, 48);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText(subText, 36, 284);
  }).tex;
}

export function makeEditorScreenTexture() {
  return canvasTex(512, 320, (ctx, w, h) => {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, w, h);
    // Preview window
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(24, 20, 464, 155);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(180, 56, 150, 86);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 28px sans-serif';
    ctx.fillText('CLIP #1', 202, 108);
    // Timeline tracks
    const trackColors = ['#38bdf8', '#f59e0b', '#34d399'];
    for (let r = 0; r < 3; r++) {
      ctx.fillStyle = '#182234';
      ctx.fillRect(24, 192 + r * 36, 464, 26);
      for (let b = 0; b < 5; b++) {
        ctx.fillStyle = trackColors[(r + b) % 3];
        ctx.fillRect(34 + b * 88 + (r * 16), 196 + r * 36, 70, 18);
      }
    }
  }).tex;
}

// Generic 3D Smartphone with "Andra ST" generic profile card (not YouTube UI)
export function makeGenericPhone() {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.35, metalness: 0.65 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.3, metalness: 0.8 });

  g.add(box(0.56, 1.12, 0.042, bodyMat, [0, 0, 0]));
  g.add(box(0.575, 1.135, 0.025, rimMat, [0, 0, -0.002]));

  const tex = canvasTex(512, 1024, (ctx, w, h) => {
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#0f172a');
    bg.addColorStop(1, '#1e293b');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Generic circular stylized creator avatar
    ctx.fillStyle = '#2563eb';
    ctx.beginPath();
    ctx.arc(w / 2, 230, 86, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 58px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('AS', w / 2, 252);

    // Channel Name (generic layout)
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 52px sans-serif';
    ctx.fillText('Andra ST', w / 2, 390);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '500 28px sans-serif';
    ctx.fillText('Kanal Gim & Komunitas', w / 2, 438);

    // Audience Card
    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 4;
    ctx.fillRect(46, 510, w - 92, 250);
    ctx.strokeRect(46, 510, w - 92, 250);

    ctx.fillStyle = '#f59e0b';
    ctx.font = 'bold 54px sans-serif';
    ctx.fillText('~15,2 Juta', w / 2, 608);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '600 30px sans-serif';
    ctx.fillText('Subscriber (2026)', w / 2, 660);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '400 22px sans-serif';
    ctx.fillText('*jumlah perkiraan & dapat berubah', w / 2, 718);
  }).tex;

  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.51, 1.05),
    new THREE.MeshBasicMaterial({ map: tex })
  );
  screen.position.z = 0.023;
  g.add(screen);
  return shadow(g);
}

// Stylized Gaming Thumb Sleeve (Sarung Jempol Gaming)
export function makeThumbSleeve(scale = 1) {
  const g = new THREE.Group();
  const fabricMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.9,
  });
  const cuffMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.6,
  });
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.11, 10, 20), fabricMat);
  body.position.y = 0.07;
  g.add(body);
  const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.032, 20), cuffMat);
  cuff.position.y = 0.015;
  g.add(cuff);
  g.scale.setScalar(scale);
  return shadow(g);
}

// Retail Package Box for "AP King"
export function makeApKingBox(scale = 1) {
  const tex = canvasTex(384, 512, (ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#18181b');
    grad.addColorStop(1, '#27272a');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Gold border trim
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 10;
    ctx.strokeRect(18, 18, w - 36, h - 36);

    // Crown geometric emblem
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.moveTo(122, 160);
    ctx.lineTo(145, 95);
    ctx.lineTo(192, 138);
    ctx.lineTo(239, 95);
    ctx.lineTo(262, 160);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 68px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('AP KING', w / 2, 260);

    ctx.fillStyle = '#fbbf24';
    ctx.font = '600 24px sans-serif';
    ctx.fillText('SARUNG JEMPOL', w / 2, 320);
    ctx.fillText('GAMING', w / 2, 354);
  }).tex;

  const sideMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.5 });
  const frontMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.45 });
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.32, 0.075), [
    sideMat,
    sideMat,
    sideMat,
    sideMat,
    frontMat,
    frontMat,
  ]);
  mesh.scale.setScalar(scale);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

// 3D Heart / Star / Play Community Token
export function makeToken(kind = 'play', colorHex = 0x3b82f6) {
  const mat = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: colorHex,
    emissiveIntensity: 0.25,
    roughness: 0.35,
  });
  let mesh;
  if (kind === 'star') {
    mesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.08, 0), mat);
  } else if (kind === 'heart') {
    mesh = new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 12), mat);
    mesh.scale.set(1.15, 0.95, 0.65);
  } else {
    mesh = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.13, 3), mat);
    mesh.rotation.z = -Math.PI / 2;
  }
  mesh.castShadow = true;
  return mesh;
}
