import * as THREE from 'three';
import { materials } from './materials.js';
import { torsoR, TORSO_SX, TORSO_SZ, torsoShell, lerpPose } from './human.js';

export { lerpPose };

function cap(r, len, mat, seg = 20) {
  const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 8, seg), mat);
  m.position.y = -len / 2;
  m.castShadow = m.receiveShadow = true;
  return m;
}

function sph(r, mat, pos = [0, 0, 0], scl = [1, 1, 1], seg = 28) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, seg, Math.round(seg * 0.75)), mat);
  m.position.set(...pos);
  m.scale.set(...scl);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

function shadowAll(o) {
  o.traverse((c) => {
    if (c.isMesh) {
      c.castShadow = true;
      c.receiveShadow = true;
    }
  });
}

function makeSkinMat(hex = 0xd29773) {
  return new THREE.MeshStandardMaterial({
    color: hex,
    roughness: 0.56,
    metalness: 0.02,
  });
}

function buildCreatorHead({ skinHex = 0xd29773, hairHex = 0x1b1918, headphones = false } = {}) {
  const M = materials();
  const skinMat = makeSkinMat(skinHex);
  const hairMat = new THREE.MeshStandardMaterial({ color: hairHex, roughness: 0.82 });
  const head = new THREE.Group();
  const jaw = new THREE.Group();
  jaw.position.set(0, 0.055, 0);
  head.add(jaw);

  // Youthful stylized proportions
  head.add(sph(0.102, skinMat, [0, 0.098, 0], [0.9, 1.08, 1.0], 36));
  head.add(sph(0.082, skinMat, [0, 0.062, 0.022], [1.04, 0.86, 1.0], 32));
  jaw.add(sph(0.048, skinMat, [0, -0.036, 0.056], [0.96, 0.86, 0.84], 24));
  jaw.add(sph(0.068, skinMat, [0, -0.018, 0.018], [1.04, 0.74, 0.98], 24));

  // Nose
  head.add(sph(0.016, skinMat, [0, 0.082, 0.104], [0.85, 1.7, 1.05]));
  head.add(sph(0.017, skinMat, [0, 0.065, 0.109], [1.2, 0.9, 1.05]));

  // Expressive eyes, lids, brows, ears
  const parts = {};
  for (const s of [-1, 1]) {
    head.add(sph(0.0165, M.eyeWhite, [s * 0.035, 0.11, 0.08]));
    head.add(sph(0.0092, M.iris, [s * 0.035, 0.11, 0.0925], [1, 1, 0.5]));
    head.add(sph(0.0046, M.mouth, [s * 0.035, 0.11, 0.0958], [1, 1, 0.4]));
    const lid = new THREE.Mesh(
      new THREE.SphereGeometry(0.0176, 20, 10, 0, Math.PI * 2, 0, 1.25),
      skinMat
    );
    lid.position.set(s * 0.035, 0.11, 0.08);
    lid.rotation.x = 0.28;
    head.add(lid);
    parts['lid' + s] = lid;

    const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.004, 0.032, 4, 8), hairMat);
    brow.scale.z = 0.6;
    brow.rotation.z = Math.PI / 2 + s * 0.08;
    brow.position.set(s * 0.036, 0.135, 0.094);
    head.add(brow);
    parts['brow' + s] = brow;

    head.add(sph(0.023, skinMat, [s * 0.089, 0.098, -0.005], [0.38, 1, 0.7]));
  }

  // Signature swept cartoon hair (kept identical across all scenes)
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.108, 36, 20, 0, Math.PI * 2, 0, 1.55),
    hairMat
  );
  hairCap.scale.set(0.92, 1.08, 1.04);
  hairCap.position.set(0, 0.106, -0.008);
  hairCap.rotation.x = -0.42;
  head.add(hairCap);

  const frontLock1 = sph(0.068, hairMat, [0.015, 0.188, 0.042], [1.15, 0.56, 0.92]);
  frontLock1.rotation.set(0.12, 0, -0.22);
  head.add(frontLock1);
  const frontLock2 = sph(0.052, hairMat, [-0.038, 0.174, 0.048], [0.95, 0.52, 0.85]);
  frontLock2.rotation.set(0.15, 0, 0.25);
  head.add(frontLock2);
  const backHair = sph(0.088, hairMat, [0, 0.09, -0.046], [0.92, 0.95, 0.78]);
  head.add(backHair);
  for (const s of [-1, 1]) {
    head.add(sph(0.02, hairMat, [s * 0.084, 0.118, -0.002], [0.34, 1.25, 0.88]));
  }

  // Optional studio headphones
  if (headphones) {
    const bandMat = new THREE.MeshStandardMaterial({ color: 0x202530, roughness: 0.45, metalness: 0.35 });
    const cupMat = new THREE.MeshStandardMaterial({ color: 0x161922, roughness: 0.5 });
    const ringMat = new THREE.MeshStandardMaterial({ color: 0x3b82f6, emissive: 0x1d4ed8, emissiveIntensity: 0.45, roughness: 0.3 });
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.118, 0.011, 10, 32, Math.PI * 1.05), bandMat);
    band.rotation.y = Math.PI / 2;
    band.rotation.z = -0.06;
    band.position.set(0, 0.122, -0.004);
    head.add(band);
    for (const s of [-1, 1]) {
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.028, 24), cupMat);
      cup.rotation.z = Math.PI / 2;
      cup.position.set(s * 0.106, 0.102, -0.004);
      head.add(cup);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.004, 8, 24), ringMat);
      ring.rotation.y = Math.PI / 2;
      ring.position.set(s * 0.121, 0.102, -0.004);
      head.add(ring);
    }
  }

  // Mouth
  const mouth = sph(0.02, M.mouth, [0, 0.026, 0.097], [1.1, 0.1, 0.45]);
  head.add(mouth);
  const lipU = sph(0.02, M.lip, [0, 0.031, 0.099], [1.1, 0.16, 0.42]);
  head.add(lipU);
  const lipL = sph(0.019, M.lip, [0, 0.019, 0.096], [1.0, 0.2, 0.42]);
  jaw.add(lipL);
  lipL.position.y -= 0.055;
  const teeth = sph(0.015, M.teeth, [0, 0.03, 0.093], [1.15, 0.26, 0.38]);
  head.add(teeth);

  shadowAll(head);

  const setExpr = (mood = 'neutral', open = 0) => {
    const o = Math.max(0, Math.min(1, open));
    jaw.rotation.x = o * 0.32;
    mouth.scale.set(1.05 + (mood === 'happy' || mood === 'laugh' ? 0.25 : 0), 0.12 + o * 0.72, 0.45);
    mouth.position.y = 0.026 - o * 0.008;
    teeth.visible = o > 0.12 || mood === 'happy' || mood === 'laugh';

    if (mood === 'sad') {
      parts['brow-1'].rotation.z = Math.PI / 2 + 0.18;
      parts['brow1'].rotation.z = Math.PI / 2 - 0.18;
      parts['brow-1'].position.y = parts['brow1'].position.y = 0.129;
      parts['lid-1'].rotation.x = parts['lid1'].rotation.x = 0.56;
      lipU.position.y = 0.029;
    } else if (mood === 'happy' || mood === 'laugh' || mood === 'confident') {
      const lift = mood === 'laugh' ? 0.007 : 0.004;
      parts['brow-1'].rotation.z = Math.PI / 2 - 0.12;
      parts['brow1'].rotation.z = Math.PI / 2 + 0.12;
      parts['brow-1'].position.y = parts['brow1'].position.y = 0.136 + lift;
      parts['lid-1'].rotation.x = parts['lid1'].rotation.x = mood === 'laugh' ? 0.44 : 0.26;
      lipU.position.y = 0.033;
    } else {
      parts['brow-1'].rotation.z = Math.PI / 2 - 0.06;
      parts['brow1'].rotation.z = Math.PI / 2 + 0.06;
      parts['brow-1'].position.y = parts['brow1'].position.y = 0.135;
      parts['lid-1'].rotation.x = parts['lid1'].rotation.x = 0.28;
      lipU.position.y = 0.031;
    }
  };

  setExpr('neutral', 0);
  return { head, jaw, skinMat, setExpr };
}

/**
 * Consistent illustrative 3D character for Andra ST across all career stages:
 * stage = 'teen' | 'creator' | 'founder'
 */
export function makeCreatorCharacter({
  stage = 'teen',
  shirtHex,
  pantsHex = 0x222733,
  skinHex = 0xd29773,
  hairHex = 0x1b1918,
  headphones = false,
} = {}) {
  const M = materials();
  const root = new THREE.Group();
  const j = {};

  const topHex =
    shirtHex ??
    (stage === 'teen' ? 0x3b4d6b : stage === 'creator' ? 0x274c63 : 0x1e2533);
  const topMat = new THREE.MeshStandardMaterial({ color: topHex, roughness: 0.85 });
  const trimMat = new THREE.MeshStandardMaterial({
    color: stage === 'founder' ? 0xeab308 : 0xf1f5f9,
    roughness: 0.45,
    metalness: stage === 'founder' ? 0.35 : 0.05,
  });
  const pantsMat = new THREE.MeshStandardMaterial({ color: pantsHex, roughness: 0.88 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.65 });
  const soleMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 });

  // Skeleton matching human.js so ikArm & setPose work directly
  j.pelvis = new THREE.Group();
  j.pelvis.position.y = 0.95;
  root.add(j.pelvis);
  j.spine = new THREE.Group();
  j.spine.position.y = 0.06;
  j.pelvis.add(j.spine);
  j.chest = new THREE.Group();
  j.chest.position.y = 0.26;
  j.spine.add(j.chest);
  j.neck = new THREE.Group();
  j.neck.position.y = 0.28;
  j.chest.add(j.neck);
  j.head = new THREE.Group();
  j.head.position.y = 0.05;
  j.neck.add(j.head);

  const H = buildCreatorHead({ skinHex, hairHex, headphones });
  j.head.add(H.head);

  // Torso jacket/hoodie
  const torso = new THREE.Mesh(torsoShell(-0.16, 0.54, 0.015), topMat);
  j.spine.add(torso);

  // Clean sculpted crewneck / jacket collar around base of neck
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.064, 0.02, 10, 24), trimMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.set(0, 0.28, 0.0);
  j.chest.add(collar);

  // Clean chest crest emblem for founder stage
  if (stage === 'founder') {
    const crest = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.022, 0.012), trimMat);
    crest.position.set(0.085, 0.12, 0.132);
    j.chest.add(crest);
  }

  j.spine.add(sph(0.155, pantsMat, [0, -0.04, 0], [1.14, 0.92, 0.72], 24));
  j.neck.add(cap(0.05, 0.07, H.skinMat));

  // Arms
  for (const s of [1, -1]) {
    const k = s > 0 ? 'l' : 'r';
    const sh = new THREE.Group();
    sh.position.set(s * 0.21, 0.21, 0);
    j.chest.add(sh);
    j[k + 'Sh'] = sh;
    sh.add(sph(0.062, topMat));
    sh.add(cap(0.049, 0.29, topMat));

    const el = new THREE.Group();
    el.position.y = -0.3;
    sh.add(el);
    j[k + 'El'] = el;
    el.add(sph(0.046, topMat));
    el.add(cap(0.043, 0.19, topMat));
    const armSkin = cap(0.038, 0.11, H.skinMat);
    armSkin.position.y = -0.25;
    el.add(armSkin);

    const wr = new THREE.Group();
    wr.position.y = -0.335;
    el.add(wr);
    j[k + 'Wr'] = wr;
    wr.add(sph(0.041, H.skinMat, [0, -0.015, 0], [0.85, 1.15, 0.65]));
  }

  // Legs + Sneakers
  for (const s of [1, -1]) {
    const k = s > 0 ? 'l' : 'r';
    const hip = new THREE.Group();
    hip.position.set(s * 0.095, -0.05, 0);
    j.pelvis.add(hip);
    j[k + 'Hip'] = hip;
    hip.add(cap(0.078, 0.42, pantsMat));

    const kn = new THREE.Group();
    kn.position.y = -0.44;
    hip.add(kn);
    j[k + 'Kn'] = kn;
    kn.add(sph(0.06, pantsMat));
    kn.add(cap(0.058, 0.41, pantsMat));

    const an = new THREE.Group();
    an.position.y = -0.43;
    kn.add(an);
    j[k + 'An'] = an;
    an.add(sph(0.052, shoeMat, [0, -0.01, 0.042], [0.92, 0.72, 1.95]));
    an.add(sph(0.054, soleMat, [0, -0.03, 0.042], [0.95, 0.3, 2.0]));
  }

  shadowAll(root);

  const person = {
    root,
    j,
    setExpr: H.setExpr,
    setMouth: (o) => H.setExpr('neutral', o),
    setPose(p = {}) {
      for (const k of [
        'pelvis',
        'spine',
        'chest',
        'neck',
        'head',
        'lSh',
        'lEl',
        'lWr',
        'rSh',
        'rEl',
        'rWr',
        'lHip',
        'lKn',
        'lAn',
        'rHip',
        'rKn',
        'rAn',
      ]) {
        const v = p[k] || [0, 0, 0];
        j[k].rotation.set(v[0], v[1], v[2], 'YXZ');
      }
      j.pelvis.position.y = 0.95 + (p.drop || 0);
    },
  };
  person.setPose({});
  return person;
}
