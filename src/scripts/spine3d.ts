// The spine you can turn. Built from code (no model file): 24 vertebrae on the spine's natural S-curve,
// discs between them, and the sacrum. Drag or swipe sideways to turn it; tapping a condition lights its region.
// Renders on GSAP's ticker (one loop with Lenis), only while on screen, at most 1.5x pixel density.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { gsap } from 'gsap';

type Region = 'neck' | 'upper' | 'thoracic' | 'lower-top' | 'lower' | 'sacral';

const BONE = new THREE.Color('#e7d8c3');
const LIT = new THREE.Color('#23423b');
const LIMIT = THREE.MathUtils.degToRad(75);

export function mountSpine(host: HTMLElement, stage: HTMLElement): () => void {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
  const mobile = matchMedia('(max-width: 899px)').matches;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 100);

  scene.add(new THREE.HemisphereLight('#fff6ea', '#b9a385', 1.7));
  const key = new THREE.DirectionalLight('#fff1dc', 2.4);
  key.position.set(-3, 4, 5);
  scene.add(key);
  const rim = new THREE.DirectionalLight('#f3e6d2', 1.2);
  rim.position.set(4, 1, -4);
  scene.add(rim);

  const spine = new THREE.Group();
  scene.add(spine);

  // Materials: one per region, so lighting a region is a colour tween on a single material.
  const regions: Region[] = ['neck', 'upper', 'thoracic', 'lower-top', 'lower', 'sacral'];
  const mats = new Map<Region, THREE.MeshStandardMaterial>();
  regions.forEach((r) => mats.set(r, new THREE.MeshStandardMaterial({ color: BONE.clone(), roughness: 0.62, metalness: 0 })));
  const discMat = new THREE.MeshStandardMaterial({ color: '#d9c4a6', roughness: 0.9 });
  const geos: THREE.BufferGeometry[] = [];

  // Vertebra sizes follow the still poster (units of 100 poster px).
  type V = { w: number; h: number; region: Region };
  const list: V[] = [];
  for (let i = 0; i < 7; i++) list.push({ w: 0.36 + i * 0.01, h: 0.14, region: 'neck' });
  for (let i = 0; i < 12; i++) list.push({ w: 0.44 + i * 0.02, h: 0.18, region: i < 4 ? 'upper' : 'thoracic' });
  for (let i = 0; i < 5; i++) list.push({ w: 0.7 + i * 0.02, h: 0.26, region: i < 3 ? 'lower-top' : 'lower' });

  const gaps = list.map((v) => (v.region === 'neck' ? 0.05 : v.region === 'lower' || v.region === 'lower-top' ? 0.06 : 0.05));
  const total = list.reduce((s, v, i) => s + v.h + gaps[i], 0) + 0.4;
  const curve = (t: number) => 0.2 * Math.cos(t * Math.PI * 2.9); // neck forward, mid-back back, low back forward

  let y = total / 2;
  list.forEach((v, i) => {
    const t = (total / 2 - y) / total;
    const g = new THREE.Group();
    const depth = v.w * 0.78;
    const body = new RoundedBoxGeometry(v.w, v.h, depth, 3, Math.min(v.h, depth) * 0.32);
    const spinous = new RoundedBoxGeometry(v.h * 0.45, v.h * 0.5, depth * 0.85, 2, v.h * 0.12);
    const trans = new RoundedBoxGeometry(v.w * 0.45, v.h * 0.4, v.h * 0.45, 2, v.h * 0.1);
    geos.push(body, spinous, trans);
    const m = mats.get(v.region)!;
    g.add(new THREE.Mesh(body, m));
    const sp = new THREE.Mesh(spinous, m);
    sp.position.set(0, -v.h * 0.2, -depth * 0.85);
    sp.rotation.x = 0.45;
    g.add(sp);
    for (const side of [-1, 1]) {
      const tr = new THREE.Mesh(trans, m);
      tr.position.set(side * v.w * 0.55, 0, -depth * 0.35);
      tr.rotation.z = side * 0.15;
      g.add(tr);
    }
    y -= v.h / 2;
    g.position.set(0, y, curve(t));
    const slope = (curve(t + 0.01) - curve(t)) / (0.01 * total);
    g.rotation.x = -Math.atan(slope);
    spine.add(g);
    y -= v.h / 2;
    if (i < list.length - 1) {
      const disc = new THREE.CylinderGeometry(v.w * 0.42, v.w * 0.42, gaps[i] * 0.9, 24);
      disc.scale(1, 1, 0.8);
      geos.push(disc);
      const d = new THREE.Mesh(disc, discMat);
      d.position.set(0, y - gaps[i] / 2, curve(t + (v.h + gaps[i]) / total / 2));
      spine.add(d);
    }
    y -= gaps[i];
  });

  // Sacrum: a tapered wedge.
  const sacrumGeo = new THREE.CylinderGeometry(0.4, 0.14, 0.42, 4, 1);
  sacrumGeo.rotateY(Math.PI / 4);
  sacrumGeo.scale(1, 1, 0.55);
  geos.push(sacrumGeo);
  const sacrum = new THREE.Mesh(sacrumGeo, mats.get('sacral')!);
  sacrum.position.set(0, y - 0.18, curve(1) - 0.05);
  sacrum.rotation.x = 0.35;
  spine.add(sacrum);

  // Frame the whole column.
  const box = new THREE.Box3().setFromObject(spine);
  const center = box.getCenter(new THREE.Vector3());
  spine.position.sub(center);
  const height = box.max.y - box.min.y;

  const resize = () => {
    const w = host.clientWidth;
    const h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const fit = (height * 1.12) / 2 / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    camera.position.set(0, 0, fit);
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
    dirty = true;
  };

  // Drag to turn: springy, with soft limits, never spinning by itself.
  let target = THREE.MathUtils.degToRad(mobile ? 35 : 40);
  let angle = target;
  let vel = 0;
  let dragging = false;
  let lastX = 0;
  let startX = 0;
  let startY = 0;
  let decided = false;
  let dirty = true;

  const el = renderer.domElement;
  el.style.touchAction = 'pan-y';
  const down = (e: PointerEvent) => {
    dragging = true;
    decided = e.pointerType === 'mouse';
    lastX = startX = e.clientX;
    startY = e.clientY;
    if (decided) el.setPointerCapture(e.pointerId);
    stage.classList.add('is-turning');
  };
  const move = (e: PointerEvent) => {
    if (!dragging) return;
    if (!decided) {
      const dx = Math.abs(e.clientX - startX);
      const dy = Math.abs(e.clientY - startY);
      if (dx < 6 && dy < 6) return;
      decided = true;
      if (dy > dx) { dragging = false; return; } // vertical: let the page scroll
      el.setPointerCapture(e.pointerId);
    }
    const d = (e.clientX - lastX) * 0.012;
    lastX = e.clientX;
    const over = Math.abs(target) > LIMIT ? 0.35 : 1; // rubber band past the limits
    target += d * over;
    dirty = true;
  };
  const up = () => {
    dragging = false;
    stage.classList.remove('is-turning');
    target = THREE.MathUtils.clamp(target, -LIMIT, LIMIT);
  };
  el.addEventListener('pointerdown', down);
  el.addEventListener('pointermove', move);
  el.addEventListener('pointerup', up);
  el.addEventListener('pointercancel', up);

  // Keyboard: arrow keys turn it when the stage has focus.
  host.tabIndex = 0;
  host.setAttribute('role', 'img');
  host.setAttribute('aria-label', stage.dataset.glLabel ?? '');
  const key2 = (e: KeyboardEvent) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      target = THREE.MathUtils.clamp(target + (e.key === 'ArrowLeft' ? -0.3 : 0.3), -LIMIT, LIMIT);
      dirty = true;
    }
  };
  host.addEventListener('keydown', key2);

  // Light a region when a condition is chosen.
  const light = (region: string) => {
    regions.forEach((r) => {
      const lit = r === region || (region === 'sacral' && r === 'lower');
      const to = lit ? LIT : BONE;
      gsap.to(mats.get(r)!.color, { r: to.r, g: to.g, b: to.b, duration: 0.6, ease: 'expo.out', onUpdate: () => { dirty = true; } });
    });
  };
  const onRegion = (e: Event) => light((e as CustomEvent).detail);
  window.addEventListener('spine:region', onRegion);
  // Light whatever is chosen right now (the visitor may have tapped before the model finished loading).
  light(stage.dataset.region ?? 'lower');

  // Render only while visible and while something is moving.
  let visible = true;
  const io = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; }, { rootMargin: '100px' });
  io.observe(host);
  const ro = new ResizeObserver(resize);
  ro.observe(host);
  resize();

  const tick = (_t: number, dt: number) => {
    if (!visible) return;
    const k = Math.min(dt / 16.67, 3);
    if (!dragging) target = THREE.MathUtils.clamp(target, -LIMIT, LIMIT);
    const force = (target - angle) * 0.12; // spring
    vel = (vel + force * k) * Math.pow(0.72, k); // damping
    angle += vel * k;
    if (Math.abs(vel) > 1e-4 || Math.abs(target - angle) > 1e-4) dirty = true;
    if (!dirty) return;
    spine.rotation.y = angle;
    renderer.render(scene, camera);
    dirty = false;
  };
  gsap.ticker.add(tick);

  const lost = (e: Event) => {
    e.preventDefault();
    stage.classList.remove('is-3d');
  };
  el.addEventListener('webglcontextlost', lost);

  requestAnimationFrame(() => stage.classList.add('is-3d'));

  return () => {
    gsap.ticker.remove(tick);
    window.removeEventListener('spine:region', onRegion);
    host.removeEventListener('keydown', key2);
    io.disconnect();
    ro.disconnect();
    geos.forEach((g) => g.dispose());
    mats.forEach((m) => m.dispose());
    discMat.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    el.remove();
    host.removeAttribute('tabindex');
    stage.classList.remove('is-3d');
  };
}
