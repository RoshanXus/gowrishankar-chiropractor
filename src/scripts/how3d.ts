// "How an adjustment works" in 3D: a close-up of three vertebrae, the stuck one in spruce, its discs and a nerve.
// No hands: the joint itself carries the story, built on what makes motion feel satisfying:
//   tension first (an itch that wants resolving), the goal shown before it is reached (a gold ghost of where the
//   joint belongs), anticipation (a short wind-up), a fast snap home, a hit-stop freeze on contact, then release
//   (flash, shockwave, particles, a brief decaying shake), squash and stretch with an elastic settle, follow-through
//   rippling into the neighbours, and relief that visibly travels (a calm wave running down the nerve).
// The four steps: 1 stuck, 2 found (scan ring locks on, ghost and true axis appear), 3 set (the snap), 4 relief
// (gas bubbles rise and pop, a gold tick draws, the discs breathe).
// Built from code, rendered on GSAP's ticker only while on screen, at most 1.5x pixel density.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { gsap } from 'gsap';

const BONE = '#e7d8c3';
const DISC = '#d9c4a6';
const SPRUCE = '#23423b';
const GOLD = '#d9b06a';
const PAIN = '#c0694f';
const PAIN_HOT = '#de7f62';
const CALM_NERVE = '#b8a38b';

export function mountHow(host: HTMLElement, stage: HTMLElement): () => void {
  const mobile = matchMedia('(max-width: 899px)').matches;
  const finePointer = matchMedia('(pointer: fine)').matches;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  // Soft studio reflections (a generated room, no image file) so bone catches light like a real surface.
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();
  scene.environment = envTex;
  scene.environmentIntensity = 0.28;
  scene.add(new THREE.HemisphereLight('#fff6ea', '#b9a385', 1.4));
  const key = new THREE.DirectionalLight('#fff1dc', 2.4);
  key.position.set(-3, 4, 5);
  scene.add(key);
  const rim = new THREE.DirectionalLight('#f3e6d2', 1.3);
  rim.position.set(4, 1, -4);
  scene.add(rim);

  const trash: Array<{ dispose(): void }> = [];
  const keep = <T extends { dispose(): void }>(o: T) => { trash.push(o); return o; };

  const root = new THREE.Group(); // idle sway, the punch and the shake
  const seg = new THREE.Group(); // the spine segment and everything attached to it
  scene.add(root);
  root.add(seg);

  // --- The segment -------------------------------------------------------------------------------
  const W = 1.5, H = 0.52, D = 1.15, GAP = 0.2, STEP = H + GAP;
  const boneMat = keep(new THREE.MeshStandardMaterial({ color: BONE, roughness: 0.62 }));
  const stuckMat = keep(new THREE.MeshStandardMaterial({ color: SPRUCE, roughness: 0.5, emissive: GOLD, emissiveIntensity: 0 }));
  const discMat = keep(new THREE.MeshStandardMaterial({ color: DISC, roughness: 0.9 }));
  const bodyGeo = keep(new RoundedBoxGeometry(W, H, D, 4, 0.17));
  const spGeo = keep(new RoundedBoxGeometry(0.26, 0.3, 0.95, 2, 0.08));
  const trGeo = keep(new RoundedBoxGeometry(0.62, 0.2, 0.24, 2, 0.07));
  const vertebra = (mat: THREE.Material) => {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(bodyGeo, mat));
    const sp = new THREE.Mesh(spGeo, mat);
    sp.position.set(0, -0.08, -D * 0.85);
    sp.rotation.x = 0.4;
    g.add(sp);
    for (const side of [-1, 1]) {
      const tr = new THREE.Mesh(trGeo, mat);
      tr.position.set(side * W * 0.55, 0.02, -D * 0.32);
      tr.rotation.z = side * 0.15;
      g.add(tr);
    }
    return g;
  };
  const v1 = vertebra(boneMat);
  const v2 = vertebra(stuckMat);
  const v3 = vertebra(boneMat);
  v1.position.y = STEP;
  v3.position.y = -STEP;
  const discGeo = keep(new THREE.CylinderGeometry(0.62, 0.62, GAP * 0.8, 40));
  discGeo.scale(1, 1, 0.8);
  const d1 = new THREE.Mesh(discGeo, discMat);
  const d2 = new THREE.Mesh(discGeo, discMat); // the disc under the stuck joint
  d1.position.y = STEP / 2;
  d2.position.y = -STEP / 2;
  seg.add(v1, v2, v3, d1, d2);

  // The ghost: where the joint belongs, in gold. Shown once he has found it, so the eye knows the goal before the snap.
  const ghostMat = keep(new THREE.MeshBasicMaterial({ color: GOLD, transparent: true, opacity: 0, depthWrite: false }));
  const ghostLineMat = keep(new THREE.LineBasicMaterial({ color: GOLD, transparent: true, opacity: 0 }));
  const ghost = new THREE.Group();
  ghost.add(new THREE.Mesh(bodyGeo, ghostMat));
  ghost.add(new THREE.LineSegments(keep(new THREE.EdgesGeometry(bodyGeo, 12)), ghostLineMat));
  ghost.scale.setScalar(1.03);
  seg.add(ghost);

  // The spine's true axis: a dashed gold line down the front of the column; the stuck joint visibly breaks it.
  const axisGeo = keep(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 1.75, 0), new THREE.Vector3(0, -1.75, 0)]));
  const axisMat = keep(new THREE.LineDashedMaterial({ color: GOLD, dashSize: 0.09, gapSize: 0.07, transparent: true, opacity: 0 }));
  const axis = new THREE.Line(axisGeo, axisMat);
  axis.computeLineDistances();
  axis.position.z = D / 2 + 0.05;
  seg.add(axis);

  // The nerve, coloured per vertex so relief can travel down it: calm behind a gold front, angry ahead of it.
  const nerveCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(W * 0.42, -STEP / 2, -D * 0.22),
    new THREE.Vector3(1.25, -0.5, -0.05),
    new THREE.Vector3(1.8, -0.95, 0.22),
    new THREE.Vector3(2.25, -1.4, 0.32),
  ]);
  const NERVE_SEG = 64, NERVE_RAD = 10;
  const nerveGeo = keep(new THREE.TubeGeometry(nerveCurve, NERVE_SEG, 0.045, NERVE_RAD));
  const nerveCol = new Float32Array(nerveGeo.attributes.position.count * 3);
  nerveGeo.setAttribute('color', new THREE.BufferAttribute(nerveCol, 3));
  const nerveMat = keep(new THREE.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, roughness: 0.5 }));
  seg.add(new THREE.Mesh(nerveGeo, nerveMat));
  const nerve = { relief: 0, heat: 1 };
  let nerveDirty = true;
  const cCalm = new THREE.Color(CALM_NERVE), cPain = new THREE.Color(PAIN), cHot = new THREE.Color(PAIN_HOT), cGold = new THREE.Color(GOLD);
  const cTmp = new THREE.Color();
  const paintNerve = () => {
    for (let j = 0; j <= NERVE_SEG; j++) {
      const t = j / NERVE_SEG;
      const ahead = t - nerve.relief; // > 0: not reached yet
      if (ahead > 0) cTmp.copy(cCalm).lerp(cPain, Math.min(1, nerve.heat * 1.2)).lerp(cHot, Math.max(0, nerve.heat - 0.8) * 2);
      else cTmp.copy(cCalm);
      const front = 1 - Math.min(1, Math.abs(ahead) / 0.08); // the gold leading edge of the relief wave
      if (nerve.relief > 0 && nerve.relief < 1 && front > 0) cTmp.lerp(cGold, front * 0.9);
      for (let k = 0; k <= NERVE_RAD; k++) nerveCol.set([cTmp.r, cTmp.g, cTmp.b], (j * (NERVE_RAD + 1) + k) * 3);
    }
    nerveGeo.attributes.color.needsUpdate = true;
    nerveDirty = false;
  };
  const markNerve = () => { nerveDirty = true; };

  // Pain pulses beside the stuck joint (they always face the camera).
  const ringGeo = keep(new THREE.RingGeometry(0.15, 0.19, 48));
  const rings = [0, 1].map(() => {
    const m = new THREE.Mesh(ringGeo, keep(new THREE.MeshBasicMaterial({ color: PAIN, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide })));
    m.position.set(W * 0.72, 0.05, D * 0.3);
    seg.add(m);
    return m;
  });

  // Gold scanning ring (finds the joint) and two gold shockwaves (the moment it sets).
  const goldMat = () => keep(new THREE.MeshBasicMaterial({ color: GOLD, transparent: true, opacity: 0, depthWrite: false }));
  const scan = new THREE.Mesh(keep(new THREE.TorusGeometry(1.2, 0.016, 8, 120)), goldMat());
  scan.rotation.x = Math.PI / 2;
  scan.position.y = 1.6;
  const waveGeo = keep(new THREE.TorusGeometry(0.7, 0.022, 8, 120));
  const waves = [0, 1].map(() => {
    const w = new THREE.Mesh(waveGeo, goldMat());
    w.rotation.x = Math.PI / 2;
    seg.add(w);
    return w;
  });
  seg.add(scan);

  // Particles: a burst of gold motes from the joint on release.
  const dot = document.createElement('canvas');
  dot.width = dot.height = 64;
  const dc = dot.getContext('2d')!;
  const dg = dc.createRadialGradient(32, 32, 0, 32, 32, 32);
  dg.addColorStop(0, 'rgba(255,255,255,1)');
  dg.addColorStop(0.4, 'rgba(255,255,255,0.8)');
  dg.addColorStop(1, 'rgba(255,255,255,0)');
  dc.fillStyle = dg;
  dc.fillRect(0, 0, 64, 64);
  const dotTex = keep(new THREE.CanvasTexture(dot));
  const N = 44;
  const pPos = new Float32Array(N * 3);
  const pVel = new Float32Array(N * 3);
  const pGeo = keep(new THREE.BufferGeometry());
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  const pMat = keep(new THREE.PointsMaterial({ color: '#c99a3e', size: 0.14, map: dotTex, transparent: true, opacity: 0, depthWrite: false }));
  const points = new THREE.Points(pGeo, pMat);
  points.frustumCulled = false;
  seg.add(points);
  let burstAge = -1;
  const BURST_LIFE = 1.0;
  const burst = () => {
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2 + Math.random() * 0.3;
      const r = 0.72 + Math.random() * 0.1;
      pPos.set([Math.cos(a) * r, (Math.random() - 0.5) * 0.25, Math.sin(a) * r * 0.8], i * 3);
      const sp = 1.4 + Math.random() * 1.6;
      pVel.set([Math.cos(a) * sp, 0.4 + Math.random() * 1.1, Math.sin(a) * sp * 0.8], i * 3);
    }
    pGeo.attributes.position.needsUpdate = true;
    burstAge = 0;
    pMat.opacity = 1;
  };
  const stepParticles = (dt: number) => {
    if (burstAge < 0) return;
    burstAge += dt;
    const drag = Math.pow(0.04, dt); // fast out, then hang in the air
    for (let i = 0; i < N; i++) {
      pVel[i * 3] *= drag; pVel[i * 3 + 1] = pVel[i * 3 + 1] * drag - 0.9 * dt; pVel[i * 3 + 2] *= drag;
      pPos[i * 3] += pVel[i * 3] * dt; pPos[i * 3 + 1] += pVel[i * 3 + 1] * dt; pPos[i * 3 + 2] += pVel[i * 3 + 2] * dt;
    }
    pGeo.attributes.position.needsUpdate = true;
    const k = burstAge / BURST_LIFE;
    pMat.opacity = Math.max(0, 1 - k * k);
    pMat.size = 0.14 * (1 - 0.55 * k);
    if (burstAge > BURST_LIFE) { burstAge = -1; pMat.opacity = 0; }
  };

  // Gas bubbles from the joint fluid, each ending in a tiny pop ring.
  const bubbleGeo = keep(new THREE.SphereGeometry(1, 20, 14));
  const BUBBLE_FROM = new THREE.Vector3(W * 0.56, -STEP / 2, D * 0.18);
  const popGeo = keep(new THREE.RingGeometry(0.8, 1, 32));
  const bubbles = [0.075, 0.055, 0.04].map((r) => {
    const m = new THREE.Mesh(bubbleGeo, keep(new THREE.MeshStandardMaterial({ color: '#fbf6ee', roughness: 0.12, transparent: true, opacity: 0, emissive: '#ffffff', emissiveIntensity: 0.15 })));
    m.scale.setScalar(r);
    m.position.copy(BUBBLE_FROM);
    const pop = new THREE.Mesh(popGeo, keep(new THREE.MeshBasicMaterial({ color: '#fbf6ee', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide })));
    seg.add(m, pop);
    return { m, pop, r };
  });

  // A gold tick drawn on the front of the joint once it is set.
  const tickPath = new THREE.CurvePath<THREE.Vector3>();
  const fz = D / 2 + 0.02;
  const tp = [new THREE.Vector3(-0.3, 0.0, fz), new THREE.Vector3(-0.08, -0.18, fz), new THREE.Vector3(0.34, 0.17, fz)];
  tickPath.add(new THREE.LineCurve3(tp[0], tp[1]));
  tickPath.add(new THREE.LineCurve3(tp[1], tp[2]));
  const tickGeo = keep(new THREE.TubeGeometry(tickPath, 48, 0.036, 8));
  const tick = new THREE.Mesh(tickGeo, keep(new THREE.MeshBasicMaterial({ color: GOLD })));
  v2.add(tick);
  const tickCount = tickGeo.index!.count;
  const draw = { p: 0 };
  const setTick = () => tickGeo.setDrawRange(0, Math.floor((draw.p * tickCount) / 6) * 6);
  setTick();

  // A soft relief glow behind the segment.
  const glowCanvas = document.createElement('canvas');
  glowCanvas.width = glowCanvas.height = 128;
  const gc = glowCanvas.getContext('2d')!;
  const grad = gc.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, 'rgba(35,66,59,0.32)');
  grad.addColorStop(1, 'rgba(35,66,59,0)');
  gc.fillStyle = grad;
  gc.fillRect(0, 0, 128, 128);
  const glowTex = keep(new THREE.CanvasTexture(glowCanvas));
  const glowMat = keep(new THREE.SpriteMaterial({ map: glowTex, transparent: true, opacity: 0, depthWrite: false }));
  const glow = new THREE.Sprite(glowMat);
  glow.scale.setScalar(3.4); // fades out well inside the canvas, so no edge shows
  glow.position.set(0, 0, -1.6);
  seg.add(glow);

  // --- The four states ----------------------------------------------------------------------------
  let loops: gsap.core.Animation[] = [];
  let shots: gsap.core.Animation[] = []; // one-off timelines of the current state
  const stopAll = () => { loops.forEach((l) => l.kill()); shots.forEach((l) => l.kill()); loops = []; shots = []; };
  const tw = (t: object, vars: gsap.TweenVars, d: number) => (d ? shots.push(gsap.to(t, { ...vars, duration: d })) : gsap.set(t, vars));
  const shake = { a: 0 };
  const scanMat = scan.material as THREE.MeshBasicMaterial;
  const waveMats = waves.map((w) => w.material as THREE.MeshBasicMaterial);
  const ringMats = rings.map((r) => r.material as THREE.MeshBasicMaterial);
  const bubbleMats = bubbles.map((b) => b.m.material as THREE.MeshStandardMaterial);
  const popMats = bubbles.map((b) => b.pop.material as THREE.MeshBasicMaterial);
  const fade = (mats: Array<{ opacity: number }>, opacity: number, d: number) => mats.forEach((m) => tw(m, { opacity }, d));

  const stuckPose = (d: number) => {
    tw(v2.rotation, { z: 0.14, y: 0.1, ease: 'power3.out' }, d);
    tw(v2.position, { x: 0.14, y: 0, z: -0.09, ease: 'power3.out' }, d);
    tw(d2.scale, { x: 1.12, y: 0.45, z: 1.12, ease: 'power3.out' }, d);
  };
  const setPose = (d: number) => {
    tw(v2.rotation, { z: 0, y: 0 }, d);
    tw(v2.position, { x: 0, y: 0, z: 0 }, d);
    tw(d2.scale, { x: 1, y: 1, z: 1 }, d);
    tw(d1.scale, { y: 1 }, d);
  };
  const angry = (heat: number, d: number) => { tw(nerve, { relief: 0, heat, onUpdate: markNerve, onComplete: markNerve }, d); };
  const calm = (d: number) => { tw(nerve, { relief: 1, heat: 0, onUpdate: markNerve, onComplete: markNerve }, d); };
  const resetFx = (d: number) => {
    fade([ghostMat, ghostLineMat, axisMat, scanMat, ...waveMats, glowMat, ...bubbleMats, ...popMats], 0, d);
    tw(draw, { p: 0, onUpdate: setTick, onComplete: setTick }, d);
    tw(stuckMat, { emissiveIntensity: 0 }, d);
    ghost.scale.setScalar(1.03);
  };
  // Tension: the pain rings pulse, the nerve throbs like a heartbeat, the joint trembles.
  const tension = (strength: number) => {
    rings.forEach((r, i) => {
      loops.push(gsap.timeline({ repeat: -1, delay: i * 0.7 })
        .fromTo(r.scale, { x: 0.6, y: 0.6, z: 0.6 }, { x: 2.6, y: 2.6, z: 2.6, duration: 1.4, ease: 'power2.out' }, 0)
        .fromTo(ringMats[i], { opacity: 0.9 * strength }, { opacity: 0, duration: 1.4, ease: 'power2.out' }, 0));
    });
    loops.push(gsap.timeline({ repeat: -1, repeatDelay: 0.55 })
      .to(nerve, { heat: 1, duration: 0.12, ease: 'power2.out', onUpdate: markNerve })
      .to(nerve, { heat: 0.7 + 0.1 * strength, duration: 0.5, ease: 'power2.in', onUpdate: markNerve }));
    loops.push(gsap.to(v2.position, { y: 0.008 * strength, duration: 0.06, repeat: -1, yoyo: true, ease: 'none' }));
  };

  const states: Array<(instant: boolean) => void> = [
    // 1. A joint gets stuck: out of line, squashed disc, angry nerve, pain.
    (instant) => {
      const d = instant ? 0 : 0.6;
      stuckPose(d);
      angry(0.85, d);
      resetFx(d * 0.5);
      tension(1);
    },
    // 2. He finds it: the ring sweeps down and clamps on; the true axis and the ghost of where it belongs appear;
    //    the joint tugs toward its place (anticipation of the snap to come).
    (instant) => {
      const d = instant ? 0 : 0.6;
      stuckPose(d * 0.5);
      angry(0.8, d * 0.5);
      fade([...waveMats, glowMat, ...bubbleMats, ...popMats], 0, 0.3);
      tw(draw, { p: 0, onUpdate: setTick, onComplete: setTick }, d * 0.3);
      tw(stuckMat, { emissiveIntensity: 0 }, d * 0.3);
      ghost.scale.setScalar(1.03);
      if (instant) {
        scan.position.y = 0; scan.scale.setScalar(1); scanMat.opacity = 0.85;
        ghostMat.opacity = 0.24; ghostLineMat.opacity = 1; axisMat.opacity = 0.7; axis.scale.y = 1;
      } else {
        const tl = gsap.timeline();
        tl.fromTo(scan.position, { y: 1.6 }, { y: 0, duration: 1.0, ease: 'back.out(1.6)' }, 0.1) // overshoots, then locks
          .fromTo(scanMat, { opacity: 0 }, { opacity: 1, duration: 0.25 }, 0.1)
          .fromTo(scan.scale, { x: 1, y: 1, z: 1 }, { x: 0.9, y: 0.9, z: 0.9, duration: 0.14, ease: 'power3.in' }, 1.05) // the clamp
          .to(scan.scale, { x: 1, y: 1, z: 1, duration: 0.5, ease: 'elastic.out(1, 0.4)' }, 1.19)
          .fromTo(axis.scale, { y: 0.001 }, { y: 1, duration: 0.7, ease: 'expo.out' }, 0.4)
          .fromTo(axisMat, { opacity: 0 }, { opacity: 0.7, duration: 0.3 }, 0.4)
          .fromTo(ghostMat, { opacity: 0 }, { opacity: 0.24, duration: 0.6 }, 1.05)
          .fromTo(ghostLineMat, { opacity: 0 }, { opacity: 1, duration: 0.6 }, 1.05);
        shots.push(tl);
      }
      // The ghost breathes; the scan ring holds with a slow pulse; the joint tugs toward home.
      loops.push(gsap.to(ghostMat, { opacity: 0.36, duration: 1.1, repeat: -1, yoyo: true, ease: 'sine.inOut', delay: instant ? 0 : 1.7 }));
      loops.push(gsap.to(scanMat, { opacity: 0.4, duration: 0.6, repeat: -1, yoyo: true, ease: 'sine.inOut', delay: instant ? 0 : 1.6 }));
      loops.push(gsap.to(v2.rotation, { z: 0.115, duration: 0.9, repeat: -1, yoyo: true, ease: 'sine.inOut', delay: instant ? 0 : 1.2 }));
      tension(0.6);
    },
    // 3. The push: wind-up, snap, freeze, release.
    (instant) => {
      if (instant) {
        setPose(0); calm(0);
        resetFx(0);
        v1.position.y = STEP; v3.position.y = -STEP;
        return;
      }
      const HIT = 0.34; // the moment of contact
      const FREEZE = 0.07; // hit-stop
      const GO = HIT + FREEZE; // the release
      const tl = gsap.timeline();
      // Anticipation: it eases further out, the ring tightens.
      tl.to(v2.rotation, { z: 0.2, y: 0.13, duration: 0.24, ease: 'power2.out' }, 0)
        .to(v2.position, { x: 0.2, y: 0, z: -0.12, duration: 0.24, ease: 'power2.out' }, 0)
        .to(d2.scale, { y: 0.4, duration: 0.24, ease: 'power2.out' }, 0)
        .to(scan.scale, { x: 0.82, y: 0.82, z: 0.82, duration: 0.24, ease: 'power2.out' }, 0)
        // The snap: accelerating into place.
        .to(v2.rotation, { z: 0, y: 0, duration: HIT - 0.24, ease: 'power4.in' }, 0.24)
        .to(v2.position, { x: 0, z: 0, duration: HIT - 0.24, ease: 'power4.in' }, 0.24)
        // Contact: the joint flashes gold as it meets its ghost; everything holds still for the hit-stop.
        .set(stuckMat, { emissiveIntensity: 1.1 }, HIT)
        .set(ghostMat, { opacity: 0.55 }, HIT)
        .set(ghostLineMat, { opacity: 1 }, HIT)
        .set(axisMat, { opacity: 1 }, HIT)
        .set(d2.scale, { x: 1.22, y: 0.3, z: 1.22 }, HIT) // squash at the impact
        .set(ringMats, { opacity: 0 }, HIT)
        // Release.
        .call(() => { burst(); }, undefined, GO)
        .to(shake, { a: 0.05, duration: 0.01 }, GO)
        .to(shake, { a: 0, duration: 0.32, ease: 'power2.out' }, GO + 0.01)
        .fromTo(root.scale, { x: 1.04, y: 1.04, z: 1.04 }, { x: 1, y: 1, z: 1, duration: 0.7, ease: 'elastic.out(1, 0.4)' }, GO)
        .to(stuckMat, { emissiveIntensity: 0, duration: 0.7, ease: 'expo.out' }, GO)
        .to(ghost.scale, { x: 1.32, y: 1.32, z: 1.32, duration: 0.55, ease: 'expo.out' }, GO)
        .to([ghostMat, ghostLineMat], { opacity: 0, duration: 0.55, ease: 'power2.out' }, GO)
        .to(axisMat, { opacity: 0, duration: 0.8, ease: 'power2.in' }, GO + 0.2)
        .to(scan.scale, { x: 1.8, y: 1.8, z: 1.8, duration: 0.6, ease: 'expo.out' }, GO)
        .to(scanMat, { opacity: 0, duration: 0.5, ease: 'power2.out' }, GO)
        .fromTo(waves[0].scale, { x: 0.4, y: 0.4, z: 0.4 }, { x: 3.4, y: 3.4, z: 3.4, duration: 0.9, ease: 'expo.out' }, GO)
        .fromTo(waveMats[0], { opacity: 1 }, { opacity: 0, duration: 0.9, ease: 'power2.out' }, GO)
        .fromTo(waves[1].scale, { x: 0.4, y: 0.4, z: 0.4 }, { x: 2.4, y: 2.4, z: 2.4, duration: 0.9, ease: 'expo.out' }, GO + 0.12)
        .fromTo(waveMats[1], { opacity: 0.7 }, { opacity: 0, duration: 0.9, ease: 'power2.out' }, GO + 0.12)
        // Follow-through: a small overshoot past straight, then it settles; the disc stretches and springs back;
        // the neighbours above and below take a little of the energy.
        .fromTo(v2.rotation, { z: -0.04 }, { z: 0, duration: 0.7, ease: 'elastic.out(1, 0.38)' }, GO)
        .to(d2.scale, { x: 0.94, y: 1.2, z: 0.94, duration: 0.1, ease: 'power2.out' }, GO)
        .to(d2.scale, { x: 1, y: 1, z: 1, duration: 0.8, ease: 'elastic.out(1, 0.35)' }, GO + 0.1)
        .fromTo(v1.position, { y: STEP + 0.035 }, { y: STEP, duration: 0.6, ease: 'elastic.out(1, 0.4)' }, GO + 0.04)
        .fromTo(v3.position, { y: -STEP - 0.03 }, { y: -STEP, duration: 0.6, ease: 'elastic.out(1, 0.4)' }, GO + 0.07)
        // Relief travels: a calm wave with a gold front runs down the nerve.
        .to(nerve, { relief: 1, heat: 0.4, duration: 0.95, ease: 'power2.out', onUpdate: markNerve }, GO)
        .to(nerve, { heat: 0, duration: 0.3, onUpdate: markNerve }, GO + 0.95);
      shots.push(tl);
    },
    // 4. The pop is only gas: bubbles rise and pop, a gold tick draws, the discs breathe, a calm glow.
    (instant) => {
      const d = instant ? 0 : 0.6;
      setPose(d * 0.5);
      calm(d);
      fade([scanMat, ...waveMats, ...ringMats, ghostMat, ghostLineMat, axisMat], 0, 0.3);
      tw(stuckMat, { emissiveIntensity: 0 }, 0.3);
      tw(draw, { p: 1, ease: 'power2.inOut', delay: instant ? 0 : 0.25, onUpdate: setTick, onComplete: setTick }, instant ? 0 : 0.55);
      tw(glowMat, { opacity: 1 }, d);
      loops.push(gsap.to(glowMat, { opacity: 0.45, duration: 1.6, repeat: -1, yoyo: true, ease: 'sine.inOut', delay: d }));
      // Healthy discs breathe, slowly and a little out of step.
      loops.push(gsap.to(d1.scale, { y: 1.07, duration: 1.8, repeat: -1, yoyo: true, ease: 'sine.inOut' }));
      loops.push(gsap.to(d2.scale, { y: 1.07, duration: 1.8, repeat: -1, yoyo: true, ease: 'sine.inOut', delay: 0.9 }));
      bubbles.forEach(({ m, pop, r }, i) => {
        const bm = bubbleMats[i], pm = popMats[i];
        const x = BUBBLE_FROM.x + 0.12 + i * 0.08;
        const topY = BUBBLE_FROM.y + 0.85 - i * 0.08;
        loops.push(gsap.timeline({ repeat: -1, delay: 0.3 * i + (instant ? 0 : 0.4), repeatDelay: 0.6 })
          .set(m.position, { x: BUBBLE_FROM.x + i * 0.06, y: BUBBLE_FROM.y, z: BUBBLE_FROM.z })
          .set(m.scale, { x: r * 0.5, y: r * 0.5, z: r * 0.5 })
          .to(bm, { opacity: 0.9, duration: 0.2 }, 0)
          .to(m.position, { x, y: topY, duration: 1.0, ease: 'sine.out' }, 0)
          .to(m.scale, { x: r, y: r * 1.08, z: r, duration: 1.0, ease: 'sine.out' }, 0)
          // The pop: a quick swell, gone, and a little ring.
          .to(m.scale, { x: r * 1.35, y: r * 1.35, z: r * 1.35, duration: 0.07, ease: 'power2.in' }, 1.0)
          .set(bm, { opacity: 0 }, 1.07)
          .set(pop.position, { x, y: topY, z: BUBBLE_FROM.z }, 1.07)
          .fromTo(pop.scale, { x: r * 0.6, y: r * 0.6, z: r * 0.6 }, { x: r * 2.6, y: r * 2.6, z: r * 2.6, duration: 0.35, ease: 'expo.out' }, 1.07)
          .fromTo(pm, { opacity: 0.9 }, { opacity: 0, duration: 0.35, ease: 'power2.out' }, 1.07));
      });
    },
  ];

  let current = -1;
  const set = (i: number, instant = false) => {
    if (i === current || !states[i]) return;
    current = i;
    stopAll();
    burstAge = -1;
    pMat.opacity = 0;
    shake.a = 0;
    root.scale.setScalar(1);
    states[i](instant);
  };
  const onStep = (e: Event) => {
    const { i, instant } = (e as CustomEvent<{ i: number; instant?: boolean }>).detail;
    set(i, !!instant);
  };
  window.addEventListener('how:step', onStep);
  set(Number(stage.dataset.step ?? 0), true);

  // --- Framing, idle sway, pointer parallax -----------------------------------------------------
  const LOOK_Y = mobile ? -0.45 : -0.2; // phones: leave room for the caption under the scene
  const resize = () => {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const dist = Math.max(3.4 / 2 / tan, 4.6 / 2 / (tan * camera.aspect));
    camera.position.set(0, 0.8, dist);
    camera.lookAt(0, LOOK_Y, 0);
    camera.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(resize);
  ro.observe(host);
  resize();

  const BASE_Y = 0.62; // a three-quarter view: the joint's front and side, the nerve leaving toward the viewer
  seg.rotation.set(0.08, BASE_Y, 0);
  const look = { x: 0, y: 0 };
  const lookTo = { x: 0, y: 0 };
  const onMove = (e: PointerEvent) => {
    const r = host.getBoundingClientRect();
    lookTo.x = ((e.clientX - r.left) / r.width - 0.5) * 0.35;
    lookTo.y = ((e.clientY - r.top) / r.height - 0.5) * 0.18;
  };
  const onLeave = () => { lookTo.x = 0; lookTo.y = 0; };
  if (finePointer) {
    host.addEventListener('pointermove', onMove);
    host.addEventListener('pointerleave', onLeave);
  }

  let visible = true;
  const io = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; }, { rootMargin: '80px' });
  io.observe(host);
  let t = 0;
  const frame = (_time: number, dtMs: number) => {
    if (!visible) return;
    const dt = Math.min(dtMs / 1000, 0.05);
    t += dt;
    look.x += (lookTo.x - look.x) * 0.08;
    look.y += (lookTo.y - look.y) * 0.08;
    root.rotation.y = Math.sin(t * 0.45) * 0.14 + look.x;
    root.rotation.x = look.y;
    root.position.set((Math.random() - 0.5) * shake.a, Math.sin(t * 0.9) * 0.03 + (Math.random() - 0.5) * shake.a, 0);
    stepParticles(dt);
    if (nerveDirty) paintNerve();
    rings.forEach((r) => r.lookAt(camera.position));
    bubbles.forEach(({ pop }) => pop.lookAt(camera.position));
    renderer.render(scene, camera);
  };
  gsap.ticker.add(frame);

  const el = renderer.domElement;
  const lost = (e: Event) => { e.preventDefault(); stage.classList.remove('is-how-3d'); };
  el.addEventListener('webglcontextlost', lost);
  requestAnimationFrame(() => stage.classList.add('is-how-3d'));

  return () => {
    gsap.ticker.remove(frame);
    stopAll();
    window.removeEventListener('how:step', onStep);
    host.removeEventListener('pointermove', onMove);
    host.removeEventListener('pointerleave', onLeave);
    io.disconnect();
    ro.disconnect();
    trash.forEach((o) => o.dispose());
    envTex.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    el.remove();
    stage.classList.remove('is-how-3d');
  };
}
