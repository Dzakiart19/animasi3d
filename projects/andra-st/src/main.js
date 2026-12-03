import * as THREE from 'three';
import { SHOTS, CAPTIONS, HEADLINES, DURATION, FADES } from './shots.js';

const W = 720;
const H = 1280;
const qs = new URLSearchParams(location.search);
const RW = Math.max(360, Math.min(720, Number(qs.get('rw')) || W));
const RH = Math.round((RW / W) * H);

const renderer = new THREE.WebGLRenderer({
  antialias: false,
  preserveDrawingBuffer: true,
  powerPreference: 'high-performance',
});
renderer.setPixelRatio(1);
renderer.setSize(RW, RH, false);
renderer.domElement.style.width = `${W}px`;
renderer.domElement.style.height = `${H}px`;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
document.getElementById('stage').prepend(renderer.domElement);

// Warm dynamic cinematic sky
const SKY_FRAG = `
  uniform vec3 top, mid, horizon, floorC;
  varying vec3 vDir;
  void main() {
    vec3 d = normalize(vDir);
    float y = d.y;
    vec3 c = y > 0.0
      ? mix(mix(horizon, mid, smoothstep(0.0, 0.16, y)), top, smoothstep(0.12, 0.8, y))
      : mix(horizon, floorC, smoothstep(0.0, -0.1, y));
    gl_FragColor = vec4(c, 1.0);
    #include <colorspace_fragment>
  }
`;

export function skyMaterial(palette) {
  const p = palette || {
    top: 0x264b82,
    mid: 0x5c8fd1,
    horizon: 0xf4cfb0,
    floorC: 0xd9c3ac,
  };
  return new THREE.ShaderMaterial({
    uniforms: {
      top: { value: new THREE.Color(p.top) },
      mid: { value: new THREE.Color(p.mid) },
      horizon: { value: new THREE.Color(p.horizon) },
      floorC: { value: new THREE.Color(p.floorC) },
    },
    vertexShader: `varying vec3 vDir; void main(){ vDir = (modelMatrix*vec4(position,1.)).xyz - cameraPosition; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); gl_Position.z = gl_Position.w; }`,
    fragmentShader: SKY_FRAG,
    side: THREE.BackSide,
    depthWrite: false,
    toneMapped: false,
  });
}

const pmrem = new THREE.PMREMGenerator(renderer);
const envScene = new THREE.Scene();
{
  const s = new THREE.Mesh(new THREE.SphereGeometry(20, 24, 12), skyMaterial());
  s.material.toneMapped = true;
  envScene.add(s);
  const panel = (w, h, pos, inten) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(inten, inten, inten), side: THREE.DoubleSide })
    );
    m.position.set(...pos);
    m.lookAt(0, 0, 0);
    envScene.add(m);
  };
  panel(8, 4, [-6, 8, 6], 2.6);
  panel(4, 10, [9, 3, -2], 1.3);
}
const envTex = pmrem.fromScene(envScene, 0.03).texture;

export function makeStage({
  shadowSize = 3.2,
  sunDir = [-2.5, 5.5, 4],
  sun = 2.1,
  skyPalette,
} = {}) {
  const scene = new THREE.Scene();
  scene.environment = envTex;
  scene.environmentIntensity = 0.85;

  const sky = new THREE.Mesh(new THREE.SphereGeometry(80, 24, 12), skyMaterial(skyPalette));
  sky.frustumCulled = false;
  sky.renderOrder = -10;
  scene.add(sky);
  scene.userData.sky = sky;

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(60, 60),
    new THREE.ShadowMaterial({ color: 0x1e293b, opacity: 0.28 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  const hemi = new THREE.HemisphereLight(0xffe6cc, 0x64748b, 0.9);
  scene.add(hemi);

  const key = new THREE.DirectionalLight(0xfff1de, sun);
  key.position.set(...sunDir);
  key.castShadow = true;
  key.shadow.mapSize.set(768, 768);
  const c = key.shadow.camera;
  c.left = c.bottom = -shadowSize;
  c.right = c.top = shadowSize;
  c.near = 0.5;
  c.far = 25;
  key.shadow.bias = -0.0005;
  key.shadow.normalBias = 0.02;
  scene.add(key, key.target);

  const rim = new THREE.DirectionalLight(0xbfdbfe, 1.05);
  rim.position.set(4, 3, -5);
  scene.add(rim);

  scene.userData.key = key;
  return scene;
}

const capEl = document.getElementById('cap');
const headlineEl = document.getElementById('headline');
const subnoteEl = document.getElementById('subnote');
const fadeEl = document.getElementById('fade');

const built = new Map();
function getShot(i) {
  if (!built.has(i)) built.set(i, SHOTS[i].build({ makeStage, W, H }));
  return built.get(i);
}

window.DURATION = DURATION;
window.renderAt = (t) => {
  const clampedT = Math.max(0, Math.min(DURATION, Number(t) || 0));
  let idx = SHOTS.findIndex((s) => clampedT >= s.start && clampedT < s.end);
  if (idx < 0) idx = SHOTS.length - 1;
  const def = SHOTS[idx];
  const shot = getShot(idx);
  const lt = clampedT - def.start;
  const r = shot.update(lt, clampedT) || {};
  const cam = shot.camera;
  cam.aspect = W / H;
  cam.updateProjectionMatrix();
  shot.scene.userData.sky.position.copy(cam.position);
  renderer.toneMappingExposure = r.exposure ?? 1.06;
  renderer.render(shot.scene, cam);

  // Voiceover caption overlay
  const c = CAPTIONS.filter((x) => clampedT >= x[0]).pop();
  const capText = c && (c[2] == null || clampedT < c[2]) ? c[1] : '';
  capEl.textContent = capText;
  capEl.style.opacity = capText ? '1' : '0';

  // Scene milestone headline + subnote
  const h = HEADLINES.find((x) => clampedT >= x.start && clampedT < x.end);
  if (h) {
    headlineEl.textContent = h.title;
    headlineEl.style.display = 'inline-block';
    if (h.sub) {
      subnoteEl.textContent = h.sub;
      subnoteEl.style.display = 'inline-block';
    } else {
      subnoteEl.style.display = 'none';
    }
  } else {
    headlineEl.style.display = 'none';
    subnoteEl.style.display = 'none';
  }

  let f = 0;
  for (const [a, b, c2, d] of FADES) {
    if (clampedT >= a && clampedT < d) {
      f = Math.max(f, clampedT < b ? (clampedT - a) / (b - a) : clampedT < c2 ? 1 : (d - clampedT) / (d - c2));
    }
  }
  fadeEl.style.opacity = String(f);
  return idx;
};

window.ready = document.fonts.ready.then(() => true);
if (qs.has('t')) {
  window.ready.then(() => window.renderAt(parseFloat(qs.get('t'))));
}
