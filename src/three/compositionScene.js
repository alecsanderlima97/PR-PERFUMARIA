// Cena 3D da seção "A composição": frasco da PR que abre e libera os ingredientes
// conforme a rolagem. Todos os modelos são gerados por código (sem arquivos externos).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const smooth = (v) => { const t = clamp01(v); return t * t * (3 - 2 * t); };
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

// Pseudoaleatório determinístico: a composição fica igual a cada visita.
function random(seed) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

const GOLD = 0xc7a260;

function labelTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#e6c98e';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '500 210px "Cormorant Garamond", Georgia, serif';
  ctx.fillText('PR', 256, 230);
  ctx.font = '600 34px Manrope, Arial, sans-serif';
  ctx.letterSpacing = '14px';
  ctx.fillText('PERFUMARIA', 263, 360);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function citrusTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#f4a640';
  ctx.beginPath(); ctx.arc(128, 128, 128, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fbe7b5';
  ctx.beginPath(); ctx.arc(128, 128, 112, 0, Math.PI * 2); ctx.fill();
  for (let i = 0; i < 10; i += 1) {
    const a0 = (i / 10) * Math.PI * 2 + 0.05;
    const a1 = ((i + 1) / 10) * Math.PI * 2 - 0.05;
    ctx.fillStyle = i % 2 ? '#f7a93b' : '#f39a2a';
    ctx.beginPath();
    ctx.moveTo(128 + Math.cos((a0 + a1) / 2) * 12, 128 + Math.sin((a0 + a1) / 2) * 12);
    ctx.arc(128, 128, 104, a0, a1);
    ctx.closePath();
    ctx.fill();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function starShape(points, outer, inner) {
  const shape = new THREE.Shape();
  for (let i = 0; i <= points * 2; i += 1) {
    const r = i % 2 ? inner : outer;
    const a = (i / (points * 2)) * Math.PI * 2;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) shape.moveTo(x, y); else shape.lineTo(x, y);
  }
  return shape;
}

// Famílias olfativas genéricas da perfumaria, representadas por um ingrediente típico.
function buildFamilies() {
  const citrusTop = new THREE.MeshStandardMaterial({ map: citrusTexture(), roughness: 0.45 });
  const citrusSide = new THREE.MeshStandardMaterial({ color: 0xe98a1f, roughness: 0.5 });
  const citrusGeo = new THREE.CylinderGeometry(0.3, 0.3, 0.07, 32);

  const petalGeo = new THREE.SphereGeometry(0.22, 24, 16);
  petalGeo.scale(1, 0.22, 0.78);
  const petalMat = new THREE.MeshPhysicalMaterial({ color: 0xa82a42, roughness: 0.55, sheen: 1, sheenColor: new THREE.Color(0xff9aa8), sheenRoughness: 0.4 });

  const vanillaGeo = new THREE.CapsuleGeometry(0.04, 0.95, 6, 12);
  const vanillaMat = new THREE.MeshStandardMaterial({ color: 0x2e1a0e, roughness: 0.55 });

  const aniseGeo = new THREE.ExtrudeGeometry(starShape(8, 0.22, 0.09), { depth: 0.05, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.02, bevelSegments: 2 });
  aniseGeo.center();
  const aniseMat = new THREE.MeshStandardMaterial({ color: 0x6a3519, roughness: 0.7 });
  const pepperGeo = new THREE.SphereGeometry(0.065, 16, 12);
  const pepperMat = new THREE.MeshStandardMaterial({ color: 0xc23a5c, roughness: 0.35 });

  const cedarGeo = new RoundedBoxGeometry(0.55, 0.07, 0.16, 2, 0.02);
  const cedarMat = new THREE.MeshStandardMaterial({ color: 0x9c6b3e, roughness: 0.85 });

  const amberGeo = new THREE.IcosahedronGeometry(0.15, 0);
  const amberMat = new THREE.MeshPhysicalMaterial({ color: 0xe8952a, roughness: 0.08, transmission: 0.55, thickness: 0.3, ior: 1.54, emissive: 0x3a1600, emissiveIntensity: 0.4 });

  return [
    { key: 'citricos', parts: [{ geo: citrusGeo, mat: [citrusSide, citrusTop, citrusTop], count: [4, 3] }] },
    { key: 'florais', parts: [{ geo: petalGeo, mat: petalMat, count: [8, 5] }] },
    { key: 'baunilha', parts: [{ geo: vanillaGeo, mat: vanillaMat, count: [4, 3] }] },
    { key: 'especiarias', parts: [{ geo: aniseGeo, mat: aniseMat, count: [3, 2] }, { geo: pepperGeo, mat: pepperMat, count: [6, 4] }] },
    { key: 'amadeirados', parts: [{ geo: cedarGeo, mat: cedarMat, count: [5, 3] }] },
    { key: 'ambar', parts: [{ geo: amberGeo, mat: amberMat, count: [5, 3] }] },
  ];
}

// Centros dos grupos de ingredientes depois da "explosão".
const CLUSTERS = {
  wide: [[-2.5, 0.95, 0.2], [-3.0, -0.3, 0.4], [-2.35, -1.3, 0.1], [2.5, 0.95, 0.2], [3.0, -0.3, 0.4], [2.35, -1.3, 0.1]],
  compact: [[-1.02, 1.15, 0.2], [1.02, 1.15, 0.2], [-1.05, 0.2, 0.3], [1.05, 0.2, 0.3], [-1.02, -0.75, 0.2], [1.02, -0.75, 0.2]],
};

// Posição e escala do frasco antes e depois da abertura.
const POSE = {
  wide: { start: [-1.05, 0.92], end: [-0.45, 0.72], cap: [1.35, 1.55, 0.2, -1.35] },
  compact: { start: [-0.55, 0.8], end: [0.05, 0.5], cap: [0, 2.35, 0, -0.3] },
};

export function createCompositionScene(canvas, { compact = false, reduced = false, labels = [], caption = null, hint = null } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, compact ? 1.5 : 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x030303);
  const pose = compact ? POSE.compact : POSE.wide;

  // Brilho dourado atrás do frasco: dá ao vidro algo para refratar.
  const glowCanvas = document.createElement('canvas');
  glowCanvas.width = 256;
  glowCanvas.height = 256;
  const glowCtx = glowCanvas.getContext('2d');
  const gradient = glowCtx.createRadialGradient(128, 128, 0, 128, 128, 128);
  gradient.addColorStop(0, 'rgba(214, 160, 82, 0.55)');
  gradient.addColorStop(0.45, 'rgba(150, 96, 40, 0.18)');
  gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
  glowCtx.fillStyle = gradient;
  glowCtx.fillRect(0, 0, 256, 256);
  const glowTexture = new THREE.CanvasTexture(glowCanvas);
  glowTexture.colorSpace = THREE.SRGBColorSpace;
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), new THREE.MeshBasicMaterial({ map: glowTexture, transparent: true, depthWrite: false }));
  glow.position.set(0, -0.2, -3);
  scene.add(glow);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTexture;

  const camera = new THREE.PerspectiveCamera(compact ? 50 : 36, 1, 0.1, 50);
  camera.position.set(0, 0.15, 7.2);
  camera.lookAt(0, 0, 0);

  const key = new THREE.DirectionalLight(0xffe2b0, 2.4);
  key.position.set(3, 4, 5);
  const rim = new THREE.DirectionalLight(0xc7a260, 2.2);
  rim.position.set(-4, 2, -3);
  scene.add(key, rim, new THREE.AmbientLight(0xffffff, 0.15));

  // Frasco
  const bottle = new THREE.Group();
  bottle.position.y = pose.start[0];
  bottle.scale.setScalar(pose.start[1]);
  scene.add(bottle);

  const glass = new THREE.Mesh(
    new RoundedBoxGeometry(1.6, 2.1, 0.95, 6, 0.18),
    new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.04, transmission: 1, thickness: 0.7, ior: 1.5, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.3, attenuationColor: new THREE.Color(0xfff3dc), attenuationDistance: 2.5 }),
  );
  bottle.add(glass);

  const liquid = new THREE.Mesh(
    new RoundedBoxGeometry(1.4, 1.4, 0.74, 4, 0.14),
    new THREE.MeshPhysicalMaterial({ color: 0x8f3f0b, roughness: 0.1, clearcoat: 0.8, emissive: 0x5c2400, emissiveIntensity: 0.45, envMapIntensity: 1.1 }),
  );
  bottle.add(liquid);

  const label = new THREE.Mesh(
    new THREE.PlaneGeometry(0.95, 0.95),
    new THREE.MeshBasicMaterial({ map: labelTexture(), transparent: true, depthWrite: false }),
  );
  label.position.set(0, 0.1, 0.481);
  bottle.add(label);

  const goldMat = new THREE.MeshStandardMaterial({ color: GOLD, metalness: 1, roughness: 0.22, envMapIntensity: 1.4 });
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.18, 40), goldMat);
  neck.position.y = 1.13;
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.44, 0.29, 48), goldMat);
  collar.position.y = 1.355;
  bottle.add(neck, collar);

  const cap = new THREE.Group();
  const capBody = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.4, 0.6, 48), goldMat);
  const capTop = new THREE.Mesh(new THREE.SphereGeometry(0.38, 40, 12, 0, Math.PI * 2, 0, Math.PI / 2), goldMat);
  capTop.scale.y = 0.18;
  capTop.position.y = 0.3;
  cap.add(capBody, capTop);
  cap.position.y = 1.8;
  bottle.add(cap);

  // Ingredientes
  const rnd = random(1907);
  const families = buildFamilies();
  const clusterSet = compact ? CLUSTERS.compact : CLUSTERS.wide;
  const jitter = compact ? 0.26 : 0.46;
  const items = [];
  families.forEach((family, fi) => {
    const center = new THREE.Vector3(...clusterSet[fi]);
    family.center = center;
    family.parts.forEach((part) => {
      const count = part.count[compact ? 1 : 0];
      for (let i = 0; i < count; i += 1) {
        const mesh = new THREE.Mesh(part.geo, part.mat);
        const end = center.clone().add(new THREE.Vector3((rnd() - 0.5) * 2 * jitter, (rnd() - 0.5) * 2 * jitter * 0.8, (rnd() - 0.5) * jitter));
        const startLocal = new THREE.Vector3((rnd() - 0.5) * 1.1, -0.85 + rnd() * 0.95, (rnd() - 0.5) * 0.5);
        mesh.visible = false;
        scene.add(mesh);
        items.push({
          mesh,
          startLocal,
          end,
          lift: 0.8 + rnd() * 0.8,
          delay: rnd(),
          phase: rnd() * Math.PI * 2,
          rotStart: new THREE.Euler(rnd() * 6, rnd() * 6, rnd() * 6),
          rotEnd: new THREE.Euler(rnd() * 6, rnd() * 6, rnd() * 6),
          spin: 0.2 + rnd() * 0.5,
        });
      }
    });
  });

  // Névoa dourada
  const mistCount = compact ? 160 : 280;
  const mistPositions = new Float32Array(mistCount * 3);
  const mistData = [];
  for (let i = 0; i < mistCount; i += 1) {
    const theta = rnd() * Math.PI * 2;
    const phi = Math.acos(2 * rnd() - 1);
    const r = 1.2 + rnd() * 2.6;
    mistData.push({
      dir: new THREE.Vector3(Math.sin(phi) * Math.cos(theta) * (compact ? 0.7 : 1.35), Math.abs(Math.cos(phi)) * 0.9 + rnd() * 0.6, Math.sin(phi) * Math.sin(theta) * 0.6).multiplyScalar(r),
      delay: rnd(),
      phase: rnd() * Math.PI * 2,
    });
  }
  const mistGeo = new THREE.BufferGeometry();
  mistGeo.setAttribute('position', new THREE.BufferAttribute(mistPositions, 3));
  const mist = new THREE.Points(mistGeo, new THREE.PointsMaterial({ color: 0xf1cf8a, size: compact ? 0.045 : 0.035, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
  scene.add(mist);

  // Estado
  let target = reduced ? 1 : 0;
  let progress = target;
  let pointerX = 0;
  let pointerY = 0;
  let tiltX = 0;
  let tiltY = 0;
  let running = false;
  let frame = 0;
  let lastTime = performance.now();
  let elapsed = 0;
  let width = 1;
  let height = 1;

  const neckWorld = new THREE.Vector3();
  const startWorld = new THREE.Vector3();
  const control = new THREE.Vector3();
  const projected = new THREE.Vector3();
  const tmp = new THREE.Vector3();

  function resize() {
    width = canvas.clientWidth || 1;
    height = canvas.clientHeight || 1;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  }

  function update(dt) {
    if (!reduced) {
      progress += (target - progress) * Math.min(1, dt * 7);
      tiltX += (pointerX - tiltX) * Math.min(1, dt * 3);
      tiltY += (pointerY - tiltY) * Math.min(1, dt * 3);
    } else {
      progress = 1;
    }
    const p = progress;
    const open = smooth(p / 0.2);
    const burst = clamp01((p - 0.14) / 0.72);
    const idle = reduced ? 0 : elapsed;

    bottle.rotation.y = -0.45 + p * 0.75 + tiltX * 0.25 + (reduced ? 0 : Math.sin(idle * 0.4) * 0.04);
    bottle.rotation.x = tiltY * 0.08;

    const settle = smooth(burst / 0.6);
    bottle.position.y = pose.start[0] + (pose.end[0] - pose.start[0]) * settle;
    bottle.scale.setScalar(pose.start[1] + (pose.end[1] - pose.start[1]) * settle);

    cap.position.set(pose.cap[0] * open, 1.8 + (pose.cap[1] - 1.8) * open, pose.cap[2] * open);
    cap.rotation.z = pose.cap[3] * open;

    const level = 1 - burst * 0.42;
    liquid.scale.y = level;
    liquid.position.y = -0.95 + 0.7 * level;

    bottle.updateMatrixWorld(true);
    neckWorld.set(0, 1.6, 0).applyMatrix4(bottle.matrixWorld);

    for (const item of items) {
      const t = clamp01((burst - item.delay * 0.35) / 0.65);
      if (t <= 0.001) { item.mesh.visible = false; continue; }
      item.mesh.visible = true;
      const k = easeInOut(t);
      startWorld.copy(item.startLocal).applyMatrix4(bottle.matrixWorld);
      control.copy(neckWorld).add(tmp.set(0, item.lift, 0));
      // Curva de Bézier quadrática: de dentro do frasco, pela boca, até o grupo.
      const a = (1 - k) * (1 - k);
      const b = 2 * (1 - k) * k;
      const c = k * k;
      item.mesh.position.set(
        a * startWorld.x + b * control.x + c * item.end.x,
        a * startWorld.y + b * control.y + c * item.end.y,
        a * startWorld.z + b * control.z + c * item.end.z,
      );
      if (!reduced) item.mesh.position.y += Math.sin(idle * 0.9 + item.phase) * 0.06 * k;
      const s = 0.12 + 0.88 * smooth(t / 0.4);
      item.mesh.scale.setScalar(s);
      item.mesh.rotation.set(
        item.rotStart.x + (item.rotEnd.x - item.rotStart.x) * k + idle * item.spin * 0.3 * k,
        item.rotStart.y + (item.rotEnd.y - item.rotStart.y) * k + idle * item.spin * 0.4 * k,
        item.rotStart.z + (item.rotEnd.z - item.rotStart.z) * k,
      );
    }

    for (let i = 0; i < mistCount; i += 1) {
      const d = mistData[i];
      const t = easeInOut(clamp01((burst - d.delay * 0.3) / 0.7));
      mistPositions[i * 3] = neckWorld.x + d.dir.x * t;
      mistPositions[i * 3 + 1] = neckWorld.y + d.dir.y * t - t * t * 0.6 + (reduced ? 0 : Math.sin(idle * 0.7 + d.phase) * 0.05 * t);
      mistPositions[i * 3 + 2] = neckWorld.z + d.dir.z * t;
    }
    mistGeo.attributes.position.needsUpdate = true;
    mist.material.opacity = burst > 0 ? 0.25 + 0.55 * Math.sin(Math.min(1, burst) * Math.PI * 0.5) : 0;

    // Rótulos HTML de cada família, posicionados sobre os grupos.
    const labelAlpha = smooth((burst - 0.62) / 0.3);
    families.forEach((family, fi) => {
      const el = labels[fi];
      if (!el) return;
      projected.copy(family.center).add(tmp.set(0, compact ? -0.36 : -0.56, 0)).project(camera);
      const x = (projected.x * 0.5 + 0.5) * width;
      const y = (-projected.y * 0.5 + 0.5) * height;
      el.style.transform = `translate(-50%, 0) translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
      el.style.opacity = labelAlpha.toFixed(3);
    });
    if (caption) {
      const captionAlpha = smooth((p - 0.86) / 0.1);
      caption.style.opacity = captionAlpha.toFixed(3);
      caption.style.visibility = captionAlpha > 0.02 ? 'visible' : 'hidden';
    }
    if (hint) hint.style.opacity = (1 - open).toFixed(3);
  }

  function render() {
    const now = performance.now();
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    elapsed += dt;
    update(dt);
    renderer.render(scene, camera);
  }

  function loop() {
    render();
    if (running) frame = requestAnimationFrame(loop);
  }

  function onPointer(event) {
    if (event.pointerType === 'touch') return;
    pointerX = (event.clientX / window.innerWidth) * 2 - 1;
    pointerY = (event.clientY / window.innerHeight) * 2 - 1;
  }

  resize();
  if (!reduced) window.addEventListener('pointermove', onPointer, { passive: true });

  return {
    setProgress(value) { target = reduced ? 1 : clamp01(value); },
    resize() { resize(); if (!running) render(); },
    start() {
      if (reduced) { render(); return; }
      if (running) return;
      running = true;
      lastTime = performance.now();
      frame = requestAnimationFrame(loop);
    },
    stop() { running = false; cancelAnimationFrame(frame); },
    renderOnce: render,
    dispose() {
      running = false;
      cancelAnimationFrame(frame);
      window.removeEventListener('pointermove', onPointer);
      scene.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        const mats = Array.isArray(obj.material) ? obj.material : obj.material ? [obj.material] : [];
        mats.forEach((m) => { if (m.map) m.map.dispose(); m.dispose(); });
      });
      envTexture.dispose();
      pmrem.dispose();
      renderer.dispose();
    },
  };
}
