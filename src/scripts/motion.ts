// Движение сайта. Всё через matchMedia: при «уменьшить движение» страница статична.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger, SplitText);
(window as any).__motion = true;
const root = document.documentElement;
const q = <T extends HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<T>(s);
const all = <T extends HTMLElement>(s: string) => gsap.utils.toArray<T>(s);
const mm = gsap.matchMedia();
const pic = q<HTMLImageElement>('[data-hero-img] img');
const ready = Promise.race([Promise.all([document.fonts.ready, pic?.decode().catch(() => 0)]), new Promise((r) => setTimeout(r, 1500))]);

// Плавная прокрутка — только мышь и тачпад
mm.add('(prefers-reduced-motion: no-preference) and (pointer: fine)', () => {
  const lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 0.9, anchors: { offset: -70 } });
  lenis.on('scroll', ScrollTrigger.update);
  const tick = (t: number) => lenis.raf(t * 1000);
  gsap.ticker.add(tick);
  gsap.ticker.lagSmoothing(0);
  return () => { gsap.ticker.remove(tick); lenis.destroy(); };
});

// Первый экран: камень проступает из темноты, буквы собираются из разреженного ряда
function hero() {
  const img = q('[data-hero-img]'), title = q('[data-hero-title]');
  if (!img || !title) return;
  gsap.timeline({ defaults: { ease: 'expo.out' } })
    .fromTo(img, { autoAlpha: 0, scale: 1.12 }, { autoAlpha: 1, scale: 1, duration: 2.6, ease: 'power3.out' }, 0)
    .fromTo(title, { autoAlpha: 0, letterSpacing: '0.32em', yPercent: 18, filter: 'blur(14px)' }, { autoAlpha: 1, letterSpacing: '0.055em', yPercent: 0, filter: 'blur(0px)', duration: 2.1, clearProps: 'filter,letterSpacing' }, 0.35)
    .fromTo('[data-top]', { autoAlpha: 0, y: -12 }, { autoAlpha: 1, y: 0, duration: 1 }, 1.1)
    .fromTo('[data-hero-fade]', { autoAlpha: 0, y: 22 }, { autoAlpha: 1, y: 0, duration: 1.2, stagger: 0.12 }, 1.25);
  // Блик ходит по серебру букв
  gsap.fromTo(title, { backgroundPosition: '0% 0%' }, { backgroundPosition: '0% 100%', duration: 6, ease: 'sine.inOut', yoyo: true, repeat: -1, delay: 2.4 });
  gsap.to('[data-hero-img] picture', { yPercent: 9, scale: 1.06, ease: 'none', scrollTrigger: { trigger: '[data-hero]', start: 'top top', end: 'bottom top', scrub: true } });
  gsap.to('.hero-in', { yPercent: -12, autoAlpha: 0.2, ease: 'none', scrollTrigger: { trigger: '[data-hero]', start: 'top top', end: 'bottom top', scrub: true } });
}

function reveals() {
  // Заголовки выходят строками из-под маски
  all('[data-title]').forEach((h) => SplitText.create(h, {
    type: 'lines', mask: 'lines', autoSplit: true,
    onSplit: (s) => gsap.from(s.lines, { yPercent: 115, duration: 1.3, stagger: 0.1, ease: 'expo.out', scrollTrigger: { trigger: h, start: 'top 88%', once: true } }),
  }));
  // Текст и кнопки поднимаются по очереди
  ScrollTrigger.batch('[data-rise]', {
    start: 'top 90%', once: true,
    onEnter: (els) => gsap.from(els, { autoAlpha: 0, y: 26, duration: 1.1, stagger: 0.08, ease: 'power3.out', clearProps: 'all' }),
  });
  // Фото коллажа открываются снизу вверх
  const rev = all('[data-reveal]');
  rev.forEach((el) => { gsap.set(el, { clipPath: 'inset(100% 0% 0% 0%)' }); gsap.set(el.querySelector('img'), { scale: 1.25 }); });
  ScrollTrigger.batch(rev, {
    start: 'top 88%', once: true,
    onEnter: (els) => els.forEach((el, i) => {
      gsap.to(el, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.4, delay: i * 0.14, ease: 'expo.inOut', clearProps: 'clipPath' });
      gsap.to(el.querySelector('img'), { scale: 1, duration: 1.9, delay: i * 0.14 + 0.1, ease: 'expo.out', clearProps: 'transform,scale' });
    }),
  });
}

// Коллаж и мозаика: фото едут с разной скоростью
function depth(wide: boolean) {
  if (wide) [['.c-a', -40], ['.c-b', 50], ['.c-c', 100]].forEach(([s, d]) => gsap.fromTo(s as string, { y: 0 }, { y: -(d as number), ease: 'none', scrollTrigger: { trigger: '.collage', start: 'top bottom', end: 'bottom top', scrub: 0.8 } }));
  const tiles = all('[data-tile]');
  gsap.set(tiles, { autoAlpha: 0, y: 90 });
  ScrollTrigger.batch(tiles, {
    start: 'top 92%', once: true,
    onEnter: (els) => gsap.to(els, { autoAlpha: 1, y: 0, duration: 1.4, stagger: 0.12, ease: 'power4.out', clearProps: 'transform,opacity,visibility' }),
  });
  all('.tile-img picture').forEach((p) => gsap.fromTo(p, { yPercent: -6, scale: 1.12 }, { yPercent: 6, scale: 1.12, ease: 'none', scrollTrigger: { trigger: p.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } }));
}

// Высказывание: половины фразы сходятся к камню
function statement(wide: boolean) {
  const st = q('.statement');
  if (!st) return;
  all('[data-st]').forEach((el) => gsap.fromTo(el, { xPercent: Number(el.dataset.st) * (wide ? 22 : 10), autoAlpha: 0.15 }, { xPercent: 0, autoAlpha: 1, ease: 'none', scrollTrigger: { trigger: st, start: 'top 85%', end: 'center 55%', scrub: 0.8 } }));
  gsap.fromTo('[data-st-img]', { yPercent: 14, scale: 0.92 }, { yPercent: -6, scale: 1, ease: 'none', scrollTrigger: { trigger: st, start: 'top bottom', end: 'bottom top', scrub: 1 } });
}

// Строки цен, отзывов и вопросов: линия прочерчивается, текст поднимается
function rows() {
  ScrollTrigger.batch('[data-row]', {
    start: 'top 92%', once: true,
    onEnter: (els) => gsap.from(els, { autoAlpha: 0, y: 24, duration: 1, stagger: 0.07, ease: 'power3.out', clearProps: 'all' }),
  });
  // Стела в ценах: проступает из темноты, стоит на месте, пока строки едут мимо, и уходит в тень
  const img = q('[data-prices-img]');
  if (img) {
    gsap.timeline({ scrollTrigger: { trigger: '.prices-body', start: 'top 85%', end: 'bottom 30%', scrub: 1.2 } })
      .fromTo(img, { autoAlpha: 0, scale: 0.86, yPercent: 10 }, { autoAlpha: 1, scale: 1, yPercent: 0, ease: 'power2.out', duration: 0.35 })
      .to(img, { scale: 1.04, ease: 'none', duration: 0.45 })
      .to(img, { autoAlpha: 0, scale: 0.96, ease: 'power1.in', duration: 0.2 });
  }
}

function closing() {
  const mark = q('[data-wordmark]');
  if (mark) gsap.fromTo(mark, { autoAlpha: 0, letterSpacing: '0.26em', filter: 'blur(10px)' }, { autoAlpha: 1, letterSpacing: '0.055em', filter: 'blur(0px)', duration: 2, ease: 'expo.out', clearProps: 'filter,letterSpacing', scrollTrigger: { trigger: mark, start: 'top 98%', once: true } });
  const img = q('.req-img picture');
  if (img) gsap.fromTo(img, { scale: 1.15, yPercent: -6 }, { scale: 1, yPercent: 6, ease: 'none', scrollTrigger: { trigger: '.request', start: 'top bottom', end: 'bottom top', scrub: true } });
}

// Мышь: магнитные кнопки
function pointer() {
  const off = new AbortController(), o = { signal: off.signal };
  document.querySelectorAll<HTMLElement>('.btn').forEach((b) => {
    const x = gsap.quickTo(b, 'x', { duration: 0.6, ease: 'power3' }), y = gsap.quickTo(b, 'y', { duration: 0.6, ease: 'power3' });
    b.addEventListener('pointermove', (e) => { const r = b.getBoundingClientRect(); x((e.clientX - r.left - r.width / 2) * 0.12); y((e.clientY - r.top - r.height / 2) * 0.25); }, o);
    b.addEventListener('pointerleave', () => { x(0); y(0); }, o);
  });
  return () => off.abort();
}

mm.add({ ok: '(prefers-reduced-motion: no-preference)', wide: '(min-width: 761px)', fine: '(pointer: fine)' }, (ctx) => {
  const { ok, wide, fine } = ctx.conditions as Record<string, boolean>;
  if (!ok) { root.classList.remove('anim'); return; }
  let dead = false;
  const clean: (void | (() => void))[] = [];
  ready.then(() => {
    if (dead) return;
    ctx.add(() => {
      hero();
      root.classList.remove('anim');
      reveals();
      depth(wide);
      statement(wide);
      rows();
      closing();
      if (fine) clean.push(pointer());
      ScrollTrigger.sort();
      ScrollTrigger.refresh();
    });
  });
  return () => { dead = true; clean.forEach((f) => f?.()); };
});
