// "How an adjustment works": four states for the drawing, each played as a short, satisfying animation
// when its step is reached. Desktop: the sticky stage's scroll progress picks the step. Phones: each step as it
// scrolls into view. Going back up simply plays the earlier state again.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

export function initHow(mm: gsap.MatchMedia) {
  const stage = document.querySelector<HTMLElement>('[data-how]');
  if (!stage) return;
  const q = (k: string) => stage.querySelector<SVGElement>(`[data-h="${k}"]`)!;
  const svg = stage.querySelector<SVGSVGElement>('[data-how-fig] svg')!;
  const v2 = q('v2'), disc2 = q('disc2'), nerve = q('nerve'), tension = q('tension'), rings = q('rings');
  const handL = q('handL'), handR = q('handR'), scan = q('scan'), wave = q('wave'), bubbles = q('bubbles');
  const glow = q('glow'), tick = q('tick') as unknown as SVGPathElement;
  const steps = Array.from(stage.querySelectorAll<HTMLElement>('[data-step]'));
  const descs = Array.from(stage.querySelectorAll<HTMLElement>('[data-desc]'));
  const nowTitle = stage.querySelector<HTMLElement>('[data-how-now]');
  const dots = Array.from(stage.querySelectorAll<HTMLElement>('.how__dots i'));
  const titles = steps.map((s) => s.querySelector('.how__title')?.textContent ?? '');
  const ringEls = Array.from(rings.querySelectorAll('circle'));
  const pain = getComputedStyle(document.documentElement).getPropertyValue('--pain').trim() || '#c0694f';
  const umber = getComputedStyle(document.documentElement).getPropertyValue('--umber').trim() || '#5e554a';

  gsap.set(v2, { svgOrigin: '200 138' });
  gsap.set(disc2, { svgOrigin: '200 177' });
  gsap.set(tick, { strokeDasharray: 60 });
  let loops: gsap.core.Animation[] = [];
  let current = -1;
  const stopLoops = () => { loops.forEach((l) => l.kill()); loops = []; };

  const pulse = () => {
    ringEls.forEach((c, i) => {
      loops.push(gsap.fromTo(c, { scale: 0.6, opacity: 0.9, transformOrigin: '262px 150px' }, { scale: 2.6, opacity: 0, duration: 1.4, ease: 'power2.out', repeat: -1, delay: i * 0.7 }));
    });
    loops.push(gsap.to(tension, { x: 1.5, duration: 0.08, repeat: -1, yoyo: true, ease: 'none' }));
  };

  const states: Array<(instant?: boolean) => void> = [
    // 1. A joint gets stuck: tilted vertebra, squashed disc, pain rings, tense muscles, irritated nerve.
    (instant) => {
      const d = instant ? 0 : 0.6;
      gsap.to(v2, { rotation: 7, x: 10, duration: d, ease: 'power3.out' });
      gsap.to(disc2, { scaleY: 0.5, duration: d, ease: 'power3.out' });
      gsap.to(tick, { opacity: 0, strokeDashoffset: 60, duration: d * 0.5 });
      gsap.to(nerve, { stroke: pain, opacity: 1, duration: d });
      gsap.to(tension, { opacity: 0.9, duration: d });
      gsap.to(rings, { opacity: 1, duration: d * 0.5 });
      gsap.to([handL, handR], { opacity: 0, duration: d * 0.6 });
      gsap.to(handL, { x: -70, duration: d });
      gsap.to(handR, { x: 70, duration: d });
      gsap.to([scan, bubbles, wave], { opacity: 0, duration: d * 0.4 });
      gsap.to(glow, { opacity: 0, duration: d });
      pulse();
    },
    // 2. He finds it by hand: hands slide in, a gold line scans down the spine and locks on the stuck joint.
    (instant) => {
      const d = instant ? 0 : 0.8;
      gsap.to(v2, { rotation: 7, x: 10, duration: d * 0.5 });
      gsap.to(disc2, { scaleY: 0.5, duration: d * 0.5 });
      gsap.to(tick, { opacity: 0, strokeDashoffset: 60, duration: 0.2 });
      gsap.to(nerve, { stroke: pain, opacity: 1, duration: d * 0.5 });
      gsap.to(tension, { opacity: 0.6, duration: d });
      gsap.to(rings, { opacity: 0.7, duration: d * 0.5 });
      gsap.to([handL, handR], { opacity: 1, x: 0, duration: d, ease: 'expo.out' });
      gsap.to([bubbles, wave, glow], { opacity: 0, duration: 0.3 });
      if (instant) gsap.set(scan, { opacity: 1, y: 118 });
      else gsap.fromTo(scan, { opacity: 1, y: 0 }, { y: 118, duration: 1.1, ease: 'power2.inOut', delay: 0.2 });
      loops.push(gsap.to(scan, { opacity: 0.35, duration: 0.5, repeat: -1, yoyo: true, delay: instant ? 0 : 1.3 }));
      pulse();
    },
    // 3. A quick, gentle push: hands press, the vertebra snaps into line, a gold ripple, the disc springs back.
    (instant) => {
      if (instant) {
        gsap.set(v2, { rotation: 0, x: 0 }); gsap.set(disc2, { scaleY: 1 });
        gsap.set([handL, handR], { opacity: 1, x: 0 }); gsap.set([rings, tension, scan, bubbles, glow, wave], { opacity: 0 });
        gsap.set(nerve, { stroke: umber, opacity: 0.55 });
        return;
      }
      const tl = gsap.timeline();
      tl.to(handL, { opacity: 1, x: 10, duration: 0.18, ease: 'power2.in' }, 0)
        .to(handR, { opacity: 1, x: -10, duration: 0.18, ease: 'power2.in' }, 0)
        .to(v2, { rotation: 0, x: 0, duration: 0.5, ease: 'back.out(3)' }, 0.16)
        .to(disc2, { scaleY: 1, duration: 0.9, ease: 'elastic.out(1, 0.45)' }, 0.2)
        .fromTo(wave, { opacity: 1, scale: 0.4, transformOrigin: '200px 138px' }, { opacity: 0, scale: 3.4, duration: 1, ease: 'power2.out' }, 0.18)
        .fromTo(svg, { x: -4 }, { x: 0, duration: 0.6, ease: 'elastic.out(1, 0.3)' }, 0.18)
        .to([handL], { x: 0, duration: 0.4, ease: 'power2.out' }, 0.4)
        .to([handR], { x: 0, duration: 0.4, ease: 'power2.out' }, 0.4)
        .to([rings, tension, scan], { opacity: 0, duration: 0.3 }, 0.2)
        .to(nerve, { stroke: umber, opacity: 0.55, duration: 0.6 }, 0.3)
        .to([bubbles, glow], { opacity: 0, duration: 0.2 }, 0)
        .to(tick, { opacity: 0, duration: 0.2 }, 0);
    },
    // 4. The pop is only gas: hands leave, bubbles rise and pop, a soft relief glow breathes, a gold tick draws.
    (instant) => {
      const d = instant ? 0 : 0.7;
      gsap.to(v2, { rotation: 0, x: 0, duration: d * 0.5 });
      gsap.to(disc2, { scaleY: 1, duration: d * 0.5 });
      gsap.to([rings, tension, scan, wave], { opacity: 0, duration: 0.3 });
      gsap.to(nerve, { stroke: umber, opacity: 0.55, duration: d });
      gsap.to(handL, { opacity: 0, x: -70, duration: d, ease: 'power2.in' });
      gsap.to(handR, { opacity: 0, x: 70, duration: d, ease: 'power2.in' });
      gsap.to(tick, { opacity: 1, strokeDashoffset: 0, duration: instant ? 0 : 0.7, delay: instant ? 0 : 0.3, ease: 'power2.out' });
      gsap.to(glow, { opacity: 1, duration: d });
      loops.push(gsap.to(glow, { opacity: 0.45, duration: 1.6, repeat: -1, yoyo: true, ease: 'sine.inOut', delay: d }));
      gsap.set(bubbles, { opacity: 1 });
      bubbles.querySelectorAll('circle').forEach((c, i) => {
        loops.push(gsap.fromTo(c, { y: 10, scale: 0.6, opacity: 0, transformOrigin: 'center' },
          { keyframes: [{ y: -14, scale: 1, opacity: 1, duration: 0.7, ease: 'power1.out' }, { y: -34, scale: 1.5, opacity: 0, duration: 0.4, ease: 'power2.in' }],
            repeat: -1, delay: 0.25 * i, repeatDelay: 0.5 }));
      });
    },
  ];

  const go = (i: number, instant = false) => {
    if (i === current) return;
    current = i;
    stopLoops();
    stage.dataset.step = String(i);
    window.dispatchEvent(new CustomEvent('how:step', { detail: { i, instant } }));
    // With the 3D scene showing, the drawing underneath stays still (it is the fallback).
    if (!stage.classList.contains('is-how-3d')) states[i](instant);
    steps.forEach((s, j) => s.classList.toggle('is-active', j === i));
    descs.forEach((s, j) => s.classList.toggle('is-active', j === i));
    dots.forEach((s, j) => s.classList.toggle('is-on', j <= i));
    if (nowTitle && nowTitle.textContent !== titles[i]) {
      gsap.fromTo(nowTitle, { y: 8, opacity: 0 }, { y: 0, opacity: 1, duration: 0.4, ease: 'expo.out' });
      nowTitle.textContent = titles[i];
    }
  };

  go(0, true);

  mm.add('(min-width: 900px)', () => {
    const track = stage.parentElement as HTMLElement;
    const bar = stage.querySelector('[data-how-bar]');
    gsap.set(bar, { scaleX: 0 });
    ScrollTrigger.create({
      trigger: track,
      start: 'top top',
      end: 'bottom bottom',
      onUpdate(self) {
        gsap.set(bar, { scaleX: self.progress });
        go(Math.min(steps.length - 1, Math.floor(self.progress * steps.length * 0.999)));
      },
    });
  });
  mm.add('(max-width: 899px)', () => {
    // The drawing shows the last step whose top has risen past a line just under it. One trigger over the
    // whole list, so a fast fling or a jump still lands on the right step (and the last one stays lit after).
    const list = steps[0].parentElement!;
    const pick = () => {
      const line = window.innerHeight * 0.62;
      let idx = 0;
      steps.forEach((s, i) => { if (s.getBoundingClientRect().top < line) idx = i; });
      go(idx);
    };
    ScrollTrigger.create({ trigger: list, start: 'top 62%', end: 'bottom 62%', onUpdate: pick, onToggle: pick, onRefresh: pick });
  });

  const on3d = () => stopLoops();
  window.addEventListener('how:3d', on3d);
  return () => { stopLoops(); window.removeEventListener('how:3d', on3d); };
}
