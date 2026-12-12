// One motion system for the whole site: Lenis smooth scroll + GSAP (ScrollTrigger, SplitText),
// driven by a single animation loop, plus the linen page curtain on Astro's client router.
import Lenis from 'lenis';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { initConditions } from './conditions';
import { initReels } from './reels';
import { initHow } from './how';
import { stripBase } from '../lib/url';

gsap.registerPlugin(ScrollTrigger, SplitText);
// Phones: the address bar showing and hiding resizes the viewport; don't re-measure every trigger for it (no jumps).
ScrollTrigger.config({ ignoreMobileResize: true });
gsap.defaults({ ease: 'expo.out' });
gsap.ticker.lagSmoothing(0);

const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
const lowEnd = ((navigator as any).deviceMemory ?? 8) <= 2;

let lenis: Lenis | null = null;
let ctx: gsap.Context | null = null;
let firstLoad = true;

const motionOn = () => !reduce.matches && !lowEnd;

function raf(time: number) {
  lenis?.raf(time * 1000);
}

function startLenis() {
  if (!motionOn() || lenis) return;
  // lerp smoothing is frame-rate independent and settles softly; phones keep their native touch scrolling.
  lenis = new Lenis({ autoRaf: false, lerp: 0.09, wheelMultiplier: 1, syncTouch: false });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(raf);
}

function stopLenis() {
  if (!lenis) return;
  gsap.ticker.remove(raf);
  lenis.destroy();
  lenis = null;
}

reduce.addEventListener('change', () => {
  if (reduce.matches) stopLenis();
  else startLenis();
  initPage();
});

function headerOffset() {
  return (document.querySelector('.site-header') as HTMLElement | null)?.offsetHeight ?? 0;
}

// Anchor links glide with Lenis and still land on the right element with focus.
document.addEventListener('click', (e) => {
  const a = (e.target as Element).closest('a[href^="#"]') as HTMLAnchorElement | null;
  if (!a) return;
  const id = a.getAttribute('href')!.slice(1);
  const target = id ? document.getElementById(id) : null;
  if (!target) return;
  e.preventDefault();
  if (lenis) lenis.scrollTo(target, { offset: -headerOffset() });
  else target.scrollIntoView({ behavior: reduce.matches ? 'auto' : 'smooth' });
  history.replaceState(null, '', `#${id}`);
  target.setAttribute('tabindex', '-1');
  target.focus({ preventScroll: true });
});

function reveals() {
  // Headings rise line by line out of a mask, once.
  // Line-by-line heading reveals are the expensive part (text measuring): desktop English only.
  // Phones and Telugu (complex script shaping) get a cheaper whole-heading rise.
  const lineSplit = window.matchMedia('(min-width: 900px)').matches && !document.documentElement.lang.startsWith('te');
  gsap.utils.toArray<HTMLElement>('[data-reveal="lines"]').forEach((el) => {
    if (!lineSplit) {
      gsap.from(el, { y: 28, opacity: 0, duration: 0.9, scrollTrigger: { trigger: el, start: 'top 90%', once: true } });
      return;
    }
    SplitText.create(el, {
      type: 'lines',
      mask: 'lines',
      autoSplit: true,
      onSplit(self) {
        return gsap.from(self.lines, {
          yPercent: 105,
          duration: 0.9,
          stagger: 0.08,
          scrollTrigger: { trigger: el, start: 'top 88%', once: true },
        });
      },
    });
  });

  // Photos unveil from the bottom while settling from 108% to 100%.
  gsap.utils.toArray<HTMLElement>('[data-reveal="photo"]').forEach((el) => {
    const inner = el.firstElementChild;
    const tl = gsap.timeline({ scrollTrigger: { trigger: el, start: 'top 90%', once: true } });
    tl.to(el, { clipPath: 'inset(0% 0 0 0)', duration: 1.1, ease: 'expo.inOut' });
    if (inner) tl.to(inner, { scale: 1, duration: 1.4 }, 0);
  });

  // Small blocks of text fade up together, once.
  gsap.utils.toArray<HTMLElement>('[data-reveal="fade"]').forEach((el) => {
    gsap.from(el.children.length ? el.children : el, {
      y: 24,
      opacity: 0,
      duration: 0.9,
      stagger: 0.06,
      scrollTrigger: { trigger: el, start: 'top 88%', once: true },
    });
  });
}

function hero(mm: gsap.MatchMedia) {
  const h = document.querySelector<HTMLElement>('[data-hero]');
  if (!h) return;
  const lines = h.querySelectorAll<HTMLElement>('.hero__line');
  const figure = h.querySelector<HTMLElement>('[data-hero-photo]');
  const swash = h.querySelector<SVGPathElement>('[data-hero-swash] path');
  const rest = h.querySelectorAll<HTMLElement>('[data-hero-rest]');
  const seen = sessionStorage.getItem('gs-intro');
  sessionStorage.setItem('gs-intro', '1');

  // Intro: the headline rises, she rises into frame in front of it, the gold swash draws itself.
  if (!seen || firstLoad) {
    const tl = gsap.timeline({ delay: 0.05 });
    tl.from(lines, { yPercent: 108, duration: 1.15, stagger: 0.12, ease: 'expo.out' }, 0);
    if (figure) tl.from(figure, { yPercent: 9, opacity: 0, duration: 1.5, ease: 'expo.out' }, 0.1);
    tl.from(rest, { y: 18, opacity: 0, duration: 0.8, stagger: 0.08 }, 0.5);
    if (swash) {
      const len = swash.getTotalLength();
      gsap.set(swash, { strokeDasharray: len, strokeDashoffset: len });
      tl.to(swash, { strokeDashoffset: 0, duration: 1.1, ease: 'power2.inOut' }, 0.7);
    }
  }

  // Hero to next section (desktop): the hero holds still (position: sticky) and recedes, scaling back and fading,
  // while the next section slides up over it like a sheet. Plus a little pointer depth.
  mm.add('(min-width: 900px)', () => {
    const inner = h.querySelector<HTMLElement>('[data-hero-inner]');
    const next = h.nextElementSibling as HTMLElement | null;
    if (inner && next) {
      gsap.timeline({ scrollTrigger: { trigger: next, start: 'top bottom', end: 'top top+=80', scrub: true } })
        .fromTo(inner, { scale: 1, autoAlpha: 1, yPercent: 0 }, { scale: 0.9, autoAlpha: 0, yPercent: -6, ease: 'power1.in', immediateRender: false }, 0)
        .fromTo(figure, { yPercent: 0 }, { yPercent: -10, ease: 'none', immediateRender: false }, 0);
    }
    if (!finePointer.matches || !figure) return;
    const fx = gsap.quickTo(figure, 'x', { duration: 1.2, ease: 'power3.out' });
    const tx = gsap.quickTo(h.querySelector('[data-hero-title]'), 'x', { duration: 1.4, ease: 'power3.out' });
    const move = (e: PointerEvent) => {
      const k = e.clientX / window.innerWidth - 0.5;
      fx(k * -14);
      tx(k * 10);
    };
    h.addEventListener('pointermove', move);
    return () => h.removeEventListener('pointermove', move);
  });
}

function resultsRail(mm: gsap.MatchMedia) {
  const wrap = document.querySelector<HTMLElement>('[data-rail]');
  const track = wrap?.querySelector<HTMLElement>('[data-rail-track]');
  if (!wrap || !track) return;
  const pin = wrap.querySelector<HTMLElement>('[data-rail-pin]');
  mm.add('(min-width: 900px)', () => {
    const distance = () => Math.max(0, track.scrollWidth - track.clientWidth);
    // A tall container gives the sideways scroll its length; the inner block stays put with position: sticky.
    const size = () => { if (pin) pin.style.height = `${window.innerHeight + distance()}px`; };
    size();
    gsap.to(track, {
      x: () => -distance(),
      ease: 'none',
      scrollTrigger: {
        trigger: pin ?? wrap,
        start: 'top top',
        end: 'bottom bottom',
        scrub: 0.5,
        invalidateOnRefresh: true,
        onRefreshInit: size,
      },
    });
    return () => { if (pin) pin.style.height = ''; };
  });
}

// Section to section: the page background eases to each section's colour as it takes over the screen.
const SECTION_COLORS: Record<string, [string, string]> = {
  paper: ['#f7f4ee', '#1f1b16'],
  linen: ['#efe9df', '#1f1b16'],
  sand: ['#e9dfd0', '#1f1b16'],
  mist: ['#dce2d8', '#1f1b16'],
  ink: ['#1f1b16', '#f7f4ee'],
  deep: ['#1c332e', '#f7f4ee'],
};
let currentBg = 'paper';
let washTween: gsap.core.Timeline | null = null;
// The new colour fades in over the old one: an opacity cross-fade (GPU only, no repaint of the page each frame).
// Text colour switches once, at the halfway point; the page colour itself is set when the fade lands.
function setPageColors(name: string, instant = false, dir = 1) {
  const c = SECTION_COLORS[name] ?? SECTION_COLORS.paper;
  const root = document.documentElement;
  const wash = document.querySelector<HTMLElement>('[data-bg-wash]');
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', c[0]);
  if (name === currentBg && !instant) return;
  currentBg = name;
  root.classList.toggle('page-dark', c[1] !== '#1f1b16');
  washTween?.progress(1).kill();
  if (instant || !wash) {
    gsap.set(root, { '--page-bg': c[0], '--page-fg': c[1] });
    return;
  }
  void dir;
  wash.style.background = c[0];
  washTween = gsap.timeline({
    onComplete: () => {
      gsap.set(root, { '--page-bg': c[0] });
      gsap.set(wash, { opacity: 0 });
    },
  })
    .fromTo(wash, { opacity: 0 }, { opacity: 1, duration: 0.6, ease: 'power1.inOut' }, 0)
    .call(() => { gsap.set(root, { '--page-fg': c[1] }); }, undefined, 0.3);
}
function sectionColors() {
  const sections = gsap.utils.toArray<HTMLElement>('main [data-bg]');
  if (!sections.length) return;
  setPageColors(sections[0].dataset.bg!, true);
  sections.forEach((el) => {
    ScrollTrigger.create({
      trigger: el,
      start: 'top 45%',
      end: 'bottom 45%',
      onToggle: (self) => { if (self.isActive) setPageColors(el.dataset.bg!, false, self.direction); },
    });
  });
  // The footer follows the last section's colour back to paper.
  const footer = document.querySelector<HTMLElement>('.site-footer');
  if (footer) ScrollTrigger.create({ trigger: footer, start: 'top 80%', onEnter: () => setPageColors('paper', false, 1), onLeaveBack: () => {
    const last = sections[sections.length - 1];
    setPageColors(last.dataset.bg!, false, -1);
  } });
}

function header() {
  const el = document.querySelector('.site-header');
  if (!el) return;
  ScrollTrigger.create({
    start: 'top -40',
    end: 'max',
    onToggle: (self) => el.classList.toggle('is-scrolled', self.isActive),
  });
  // Phones: the header slides away while reading down and comes back on the first scroll up, so small
  // screens get the room back. It never hides near the top or while the menu is open.
  const root = document.documentElement;
  const phone = window.matchMedia('(max-width: 899px)');
  let last = window.scrollY;
  ScrollTrigger.create({
    start: 0,
    end: 'max',
    onUpdate: (self) => {
      const y = self.scroll();
      const moved = y - last;
      if (Math.abs(moved) < 6) return;
      last = y;
      const menuOpen = !!document.querySelector('[data-menu][open]');
      root.classList.toggle('hdr-hidden', phone.matches && !menuOpen && moved > 0 && y > 240);
    },
  });
}

function magnetic() {
  if (!finePointer.matches) return;
  gsap.utils.toArray<HTMLElement>('[data-magnetic]').forEach((el) => {
    const x = gsap.quickTo(el, 'x', { duration: 0.5, ease: 'power3.out' });
    const y = gsap.quickTo(el, 'y', { duration: 0.5, ease: 'power3.out' });
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      x((e.clientX - (r.left + r.width / 2)) * 0.25);
      y((e.clientY - (r.top + r.height / 2)) * 0.35);
    };
    const leave = () => { x(0); y(0); };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerleave', leave);
    ctx?.add(() => () => {
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerleave', leave);
    });
  });
}

// The phone menu: closes when a link is followed, and holds the page still while open.
function menu(): () => void {
  const el = document.querySelector<HTMLDetailsElement>('[data-menu]');
  if (!el) return () => {};
  const toggle = () => (el.open ? lenis?.stop() : lenis?.start());
  const click = (e: Event) => { if ((e.target as Element).closest('a')) el.open = false; };
  const esc = (e: KeyboardEvent) => { if (e.key === 'Escape' && el.open) { el.open = false; el.querySelector('summary')?.focus(); } };
  el.addEventListener('toggle', toggle);
  el.addEventListener('click', click);
  document.addEventListener('keydown', esc);
  return () => { el.removeEventListener('toggle', toggle); el.removeEventListener('click', click); document.removeEventListener('keydown', esc); el.open = false; };
}

function webglOK() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

// The 3D adjustment scene: same rules as the spine, loaded a little before its section arrives.
function howLoader(): () => void {
  const host = document.querySelector<HTMLElement>('[data-how-gl]');
  const stage = document.querySelector<HTMLElement>('[data-how]');
  if (!host || !stage || !motionOn() || !webglOK()) return () => {};
  let dispose: (() => void) | null = null;
  let cancelled = false;
  const io = new IntersectionObserver(
    async ([entry]) => {
      if (!entry.isIntersecting) return;
      io.disconnect();
      await new Promise<void>((res) => ('requestIdleCallback' in window ? (window as any).requestIdleCallback(() => res(), { timeout: 1200 }) : setTimeout(res, 200)));
      const { mountHow } = await import('./how3d');
      if (cancelled) return;
      dispose = mountHow(host, stage);
      window.dispatchEvent(new Event('how:3d'));
    },
    { rootMargin: '0px 0px 300px 0px' },
  );
  io.observe(host);
  return () => {
    cancelled = true;
    io.disconnect();
    dispose?.();
  };
}

// The 3D spine loads only when its section comes near, and never under reduced motion or on low-end phones.
function spineLoader(): () => void {
  const host = document.querySelector<HTMLElement>('[data-spine-gl]');
  const stage = document.querySelector<HTMLElement>('[data-spine-stage]');
  if (!host || !stage || !motionOn() || !webglOK()) return () => {};
  let dispose: (() => void) | null = null;
  let cancelled = false;
  const io = new IntersectionObserver(
    async ([entry]) => {
      if (!entry.isIntersecting) return;
      io.disconnect();
      await new Promise<void>((res) => ('requestIdleCallback' in window ? (window as any).requestIdleCallback(() => res(), { timeout: 1500 }) : setTimeout(res, 200)));
      const { mountSpine } = await import('./spine3d');
      if (cancelled) return;
      dispose = mountSpine(host, stage);
      const hint = stage.querySelector('[data-spine-hint]');
      if (hint) hint.textContent = stage.dataset.dragText ?? '';
    },
    { threshold: 0.25 },
  );
  io.observe(stage);
  return () => {
    cancelled = true;
    io.disconnect();
    dispose?.();
  };
}

function initPage() {
  ctx?.revert();
  const on = motionOn();
  document.documentElement.classList.toggle('js-motion', on);
  const cleanups: Array<() => void> = [];
  cleanups.push(initConditions());
  cleanups.push(spineLoader());
  cleanups.push(howLoader());
  cleanups.push(initReels(() => lenis?.stop(), () => lenis?.start()));
  cleanups.push(menu());
  cleanups.push(() => document.documentElement.classList.remove('hdr-hidden'));

  ctx = gsap.context(() => {
    header();
    if (!on) {
      document.documentElement.style.removeProperty('--page-bg');
      document.documentElement.style.removeProperty('--page-fg');
      return;
    }
    const mm = gsap.matchMedia();
    hero(mm);
    reveals();
    initHow(mm);
    resultsRail(mm);
    sectionColors();
    return () => mm.revert();
  });
  ctx.add(() => () => cleanups.forEach((c) => c()));
  magnetic();

  document.fonts?.ready.then(() => ScrollTrigger.refresh());
}

// --- Page to page: the linen curtain -------------------------------------------------------
const curtain = () => document.getElementById('curtain');

function curtainTitle(source?: Element, to?: URL) {
  const label = (source as HTMLElement | undefined)?.dataset?.title ?? source?.textContent?.trim();
  if (label && label.length < 48) return label;
  if (to && /^\/(te\/?)?$/.test(stripBase(to.pathname))) return document.getElementById('curtain')?.dataset.home ?? '';
  return document.title.split('|')[0].trim();
}

document.addEventListener('astro:before-preparation', (event: any) => {
  const el = curtain();
  if (!el || !motionOn()) return;
  const load = event.loader;
  const title = el.querySelector('[data-curtain-title]');
  if (title) title.textContent = curtainTitle(event.sourceElement, event.to);
  event.loader = async () => {
    lenis?.stop();
    el.hidden = false;
    await Promise.all([
      gsap.fromTo(el, { yPercent: 100 }, { yPercent: 0, duration: 0.35, ease: 'expo.inOut' }),
      load(),
    ]);
  };
});

document.addEventListener('astro:before-swap', () => {
  ctx?.revert();
  ctx = null;
  ScrollTrigger.getAll().forEach((t) => t.kill());
});

document.addEventListener('astro:after-swap', () => {
  window.scrollTo(0, 0);
  lenis?.scrollTo(0, { immediate: true });
});

document.addEventListener('astro:page-load', () => {
  startLenis();
  lenis?.start();
  initPage();
  const el = curtain();
  if (!firstLoad) {
    const h1 = document.querySelector<HTMLElement>('main h1');
    if (h1) {
      h1.setAttribute('tabindex', '-1');
      h1.focus({ preventScroll: true });
    }
  }
  if (el && !el.hidden) {
    gsap.to(el, {
      yPercent: -100,
      duration: 0.35,
      ease: 'expo.inOut',
      delay: 0.05,
      onComplete: () => {
        el.hidden = true;
        gsap.set(el, { yPercent: 100 });
      },
    });
  }
  firstLoad = false;
});
