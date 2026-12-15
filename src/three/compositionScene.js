// Cena 3D da seção "A composição": frasco da PR que abre e libera os ingredientes
// conforme a rolagem. Frasco gerado por código; ingredientes são fotos recortadas.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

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

// Estúdio fotográfico para os reflexos: caixa escura com softboxes altos nas laterais
// e um painel no teto. Gera os filetes de luz verticais típicos de foto de perfume.
function studioEnvironment() {
  const env = new THREE.Scene();
  const room = new THREE.Mesh(new THREE.BoxGeometry(20, 20, 20), new THREE.MeshBasicMaterial({ color: 0x0b0806, side: THREE.BackSide }));
  env.add(room);
  const panel = (w, h, color, intensity, x, y, z, ry, rx = 0) => {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(intensity), side: THREE.DoubleSide }));
    mesh.position.set(x, y, z);
    mesh.rotation.set(rx, ry, 0);
    env.add(mesh);
  };
  panel(1.6, 12, 0xffffff, 5, -6, 0, 3, Math.PI / 2.6);
  panel(1.2, 12, 0xffe2b5, 4, 6, 0, 2, -Math.PI / 2.6);
  panel(8, 4, 0xffffff, 2.2, 0, 9, 0, 0, Math.PI / 2);
  panel(3, 10, 0xc7a260, 1.4, 0, 0, -9, 0);
  return env;
}

// Perfil de revolução (LatheGeometry) com chanfros suaves nas bordas.
function lathe(points, segments = 64) {
  return new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), segments);
}

function liquidTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 16;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, '#f2b45a');
  g.addColorStop(0.04, '#d98a2c');
  g.addColorStop(0.5, '#b0601a');
  g.addColorStop(1, '#5e2a08');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 16, 256);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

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

// Famílias olfativas genéricas da perfumaria, cada uma com a foto de um ingrediente típico.
// Fotos geradas por IA e recortadas (origem em MIDIA.md). size = altura em unidades da cena;
// aspect = largura / altura da imagem; count = [desktop, celular].
const FAMILIES = [
  { key: 'citricos', parts: [{ src: 'laranja', aspect: 509 / 512, size: 0.62, count: [3, 2] }] },
  { key: 'florais', parts: [{ src: 'petala-rosa', aspect: 512 / 375, size: 0.42, count: [4, 3] }] },
  { key: 'baunilha', parts: [{ src: 'baunilha', aspect: 512 / 247, size: 0.36, count: [2, 2] }] },
  { key: 'especiarias', parts: [{ src: 'anis', aspect: 512 / 500, size: 0.5, count: [2, 1] }, { src: 'pimenta-rosa', aspect: 512 / 343, size: 0.3, count: [2, 1] }] },
  { key: 'amadeirados', parts: [{ src: 'cedro', aspect: 512 / 342, size: 0.46, count: [2, 2] }] },
  { key: 'ambar', parts: [{ src: 'ambar', aspect: 512 / 358, size: 0.4, count: [3, 2] }] },
];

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
  // Fundo opaco: o vidro só refrata objetos opacos, então o brilho precisa ser sólido.
  glowCtx.fillStyle = '#030303';
  glowCtx.fillRect(0, 0, 256, 256);
  gradient.addColorStop(0, 'rgba(176, 124, 58, 1)');
  gradient.addColorStop(0.3, 'rgba(92, 58, 24, 1)');
  gradient.addColorStop(0.7, 'rgba(20, 12, 6, 1)');
  gradient.addColorStop(1, 'rgba(3, 3, 3, 1)');
  glowCtx.fillStyle = gradient;
  glowCtx.fillRect(0, 0, 256, 256);
  const glowTexture = new THREE.CanvasTexture(glowCanvas);
  glowTexture.colorSpace = THREE.SRGBColorSpace;
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), new THREE.MeshBasicMaterial({ map: glowTexture, toneMapped: false }));
  glow.position.set(0, -0.1, -4);
  scene.add(glow);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTexture = pmrem.fromScene(studioEnvironment(), 0.02).texture;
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
    new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.02, transmission: 1, thickness: 1.4, ior: 1.52, specularIntensity: 1, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 2.2, attenuationColor: new THREE.Color(0xf6ead2), attenuationDistance: 3 }),
  );
  bottle.add(glass);

  const liquid = new THREE.Mesh(
    new RoundedBoxGeometry(1.36, 1.2, 0.68, 4, 0.12),
    new THREE.MeshPhysicalMaterial({ map: liquidTexture(), roughness: 0.15, clearcoat: 1, clearcoatRoughness: 0.1, emissive: 0x6b2c06, emissiveIntensity: 0.35, envMapIntensity: 0.8 }),
  );
  bottle.add(liquid);

  // Tubo do borrifador, do pescoço até o fundo grosso de vidro.
  const tube = new THREE.Mesh(
    new THREE.CylinderGeometry(0.018, 0.018, 1.75, 12),
    new THREE.MeshStandardMaterial({ color: 0xd9d2c4, roughness: 0.35 }),
  );
  tube.position.set(0.02, 0.17, -0.05);
  tube.rotation.z = -0.02;
  bottle.add(tube);

  const label = new THREE.Mesh(
    new THREE.PlaneGeometry(0.95, 0.95),
    new THREE.MeshBasicMaterial({ map: labelTexture(), transparent: true, depthWrite: false }),
  );
  label.position.set(0, 0.1, 0.481);
  bottle.add(label);

  // Metal escovado: anisotropia estica o reflexo na vertical, como alumínio dourado.
  const goldMat = new THREE.MeshPhysicalMaterial({ color: GOLD, metalness: 1, roughness: 0.28, anisotropy: 0.7, anisotropyRotation: Math.PI / 2, envMapIntensity: 1.6 });
  const polishedGold = new THREE.MeshPhysicalMaterial({ color: 0xd9b673, metalness: 1, roughness: 0.12, envMapIntensity: 1.8 });

  // Gargalo com anel e bomba do borrifador.
  const neck = new THREE.Mesh(lathe([[0, 0], [0.24, 0], [0.25, 0.02], [0.25, 0.12], [0.2, 0.14], [0.2, 0.2], [0, 0.2]]), polishedGold);
  neck.position.y = 1.04;
  const collar = new THREE.Mesh(lathe([[0, 0], [0.4, 0], [0.43, 0.025], [0.43, 0.24], [0.41, 0.27], [0.2, 0.27], [0, 0.27]]), goldMat);
  collar.position.y = 1.22;
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.16, 20), polishedGold);
  stem.position.y = 1.57;
  const actuator = new THREE.Mesh(lathe([[0, 0], [0.13, 0], [0.145, 0.02], [0.145, 0.13], [0.12, 0.155], [0, 0.155]], 40), polishedGold);
  actuator.position.y = 1.62;
  bottle.add(neck, collar, stem, actuator);

  // Tampa com chanfros e frisos finos na base.
  const capProfile = [[0, 0], [0.37, 0], [0.4, 0.02], [0.4, 0.05], [0.385, 0.06], [0.4, 0.07], [0.4, 0.62], [0.385, 0.66], [0.34, 0.68], [0, 0.68]];
  const cap = new THREE.Group();
  const capBody = new THREE.Mesh(lathe(capProfile, 72), goldMat);
  capBody.position.y = -0.3;
  cap.add(capBody);
  cap.position.y = 1.8;
  bottle.add(cap);

  // Ingredientes
  const rnd = random(1907);
  const families = FAMILIES.map((f) => ({ ...f }));
  const loader = new THREE.TextureLoader();
  const textures = new Map();
  const loadTexture = (name) => {
    if (!textures.has(name)) {
      const texture = loader.load(`/ingredientes/${name}.webp`, () => { if (!running) render(); });
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = 4;
      textures.set(name, texture);
    }
    return textures.get(name);
  };
  const clusterSet = compact ? CLUSTERS.compact : CLUSTERS.wide;
  const jitter = compact ? 0.24 : 0.4;
  const lift = compact ? 0.14 : 0.1;
  const items = [];
  families.forEach((family, fi) => {
    const center = new THREE.Vector3(...clusterSet[fi]);
    family.center = center;
    family.parts.forEach((part) => {
      const count = part.count[compact ? 1 : 0];
      for (let i = 0; i < count; i += 1) {
        // Sprite: a foto fica sempre de frente para a câmera, como um objeto real flutuando.
        const mesh = new THREE.Sprite(new THREE.SpriteMaterial({ map: loadTexture(part.src), transparent: true, alphaTest: 0.02, toneMapped: false, color: 0xeeeeee }));
        const size = part.size * (0.78 + rnd() * 0.4) * (compact ? 0.72 : 1);
        // Fotos ficam acima do rótulo da família, espalhadas mais na horizontal.
        const end = center.clone().add(new THREE.Vector3((rnd() - 0.5) * 2 * jitter, lift + (rnd() - 0.5) * jitter * (compact ? 0.3 : 0.4), (rnd() - 0.5) * jitter));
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
          rotStart: { z: (rnd() - 0.5) * 8 },
          rotEnd: { z: rnd() - 0.5 },
          spin: (rnd() - 0.5) * 0.5,
          width: size * part.aspect,
          height: size,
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
    liquid.position.y = -0.74 + 0.6 * level;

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
      item.mesh.scale.set(item.width * s, item.height * s, 1);
      // Giro só no plano da foto: sai girando do frasco e desacelera ao pousar.
      item.mesh.material.rotation = item.rotStart.z * (1 - k) + item.rotEnd.z * 0.25 + Math.sin(idle * 0.5 + item.phase) * item.spin * k;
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
      projected.copy(family.center).add(tmp.set(0, compact ? -0.16 : -0.36, 0)).project(camera);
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
