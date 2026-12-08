// Вечный огонь у подножия стелы: частицы на canvas, тёплое свечение и редкие искры.
// При «уменьшить движение» рисуется один неподвижный кадр.
const cv = document.querySelector<HTMLCanvasElement>('[data-flame]');
const hero = document.querySelector<HTMLElement>('[data-hero]');

if (cv && hero) {
  const ctx = cv.getContext('2d')!;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let W = 0, H = 0, CH = 0, dpr = 1; // H — масштаб огня, CH — высота холста

  // Мягкие круги нужных цветов рисуем один раз и потом только штампуем
  const sprite = (r: number, g: number, b: number) => {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const x = c.getContext('2d')!, gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, `rgba(${r},${g},${b},1)`);
    gr.addColorStop(0.45, `rgba(${r},${g},${b},0.5)`);
    gr.addColorStop(1, `rgba(${r},${g},${b},0)`);
    x.fillStyle = gr;
    x.fillRect(0, 0, 64, 64);
    return c;
  };
  const tones = [sprite(255, 206, 110), sprite(255, 158, 46), sprite(236, 92, 20), sprite(150, 34, 10)];

  type P = { x: number; y: number; vx: number; vy: number; age: number; life: number; r: number; s: number };
  const fire: P[] = [], sparks: P[] = [];
  let t = 0, power = still ? 1 : 0, spawnAcc = 0, sparkAcc = 0;
  const rnd = (a: number, b: number) => a + Math.random() * (b - a);
  const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;

  const size = () => {
    dpr = Math.min(devicePixelRatio || 1, 2);
    W = cv.offsetWidth; CH = cv.offsetHeight; // размер без учёта анимаций масштаба
    H = CH * 1.1;
    cv.width = Math.round(W * dpr); cv.height = Math.round(CH * dpr);
  };

  // Основание огня в долях холста
  const bx = () => W / 2, by = () => CH * 0.68;

  function step(dt: number) {
    t += dt;
    if (!still && t > 0.9) power = Math.min(1, power + dt / 1.6);
    const sway = Math.sin(t * 1.3) * Math.sin(t * 2.9 + 1) * 0.045 * H;
    spawnAcc += dt * 420 * power;
    while (spawnAcc > 1) {
      spawnAcc--;
      const k = (Math.random() * 5 | 0) - 2; // пять языков, средний самый высокий
      fire.push({ x: bx() + k * 0.027 * H + gauss() * 0.032 * H, y: by() + rnd(-0.004, 0.006) * H, vx: 0, vy: -rnd(0.28, 0.46) * H, age: 0, life: rnd(0.4, 0.9) * (1 - Math.abs(k) * 0.16), r: rnd(0.028, 0.044) * H * (0.6 + 0.4 * power), s: k });
    }
    sparkAcc += dt * 1.6 * power;
    while (sparkAcc > 1) {
      sparkAcc--;
      sparks.push({ x: bx() + gauss() * 0.02 * H, y: by() - 0.18 * H, vx: rnd(-0.02, 0.02) * H, vy: -rnd(0.16, 0.3) * H, age: 0, life: rnd(1.6, 2.8), r: rnd(0.7, 1.5), s: Math.random() * 6.28 });
    }
    for (let i = fire.length - 1; i >= 0; i--) {
      const p = fire[i];
      p.age += dt;
      if (p.age > p.life) { fire.splice(i, 1); continue; }
      const up = (by() - p.y) / H;
      p.vy -= 0.6 * H * dt;
      // Тянется к оси и качается тем сильнее, чем выше язык
      const lane = bx() + p.s * 0.018 * H * (1 + 0.8 * Math.sin(t * 4.3 + p.s * 2.4)) + sway * up * 4;
      p.vx += ((lane - p.x) * 2.4 + Math.sin(t * 8.1 + p.s * 1.9 + up * 14) * 0.26 * H) * dt;
      p.vx *= 0.9;
      p.x += p.vx * dt; p.y += p.vy * dt;
    }
    for (let i = sparks.length - 1; i >= 0; i--) {
      const p = sparks[i];
      p.age += dt;
      if (p.age > p.life) { sparks.splice(i, 1); continue; }
      p.vx += Math.sin(t * 2 + p.s) * 0.05 * H * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
    }
  }

  function draw() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, CH);
    if (power <= 0) return;
    const fl = 0.82 + 0.1 * Math.sin(t * 9.3) + 0.08 * Math.sin(t * 23.1 + 2);
    ctx.globalCompositeOperation = 'lighter';
    // Свечение на камне и отблеск на постаменте
    let g = ctx.createRadialGradient(bx(), by() - 0.1 * H, 0, bx(), by() - 0.1 * H, 0.36 * H);
    g.addColorStop(0, `rgba(255,120,36,${0.34 * fl * power})`);
    g.addColorStop(1, 'rgba(255,100,30,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, CH);
    ctx.save();
    ctx.translate(bx(), by());
    ctx.scale(1, 0.22);
    g = ctx.createRadialGradient(0, 0, 0, 0, 0, 0.36 * H);
    g.addColorStop(0, `rgba(255,150,60,${0.5 * fl * power})`);
    g.addColorStop(1, 'rgba(255,120,40,0)');
    ctx.fillStyle = g;
    ctx.fillRect(-0.5 * H, -0.5 * H, H, H);
    ctx.restore();
    // Языки пламени
    for (const p of fire) {
      const a = p.age / p.life;
      const tone = a < 0.16 ? 0 : a < 0.42 ? 1 : a < 0.72 ? 2 : 3;
      const r = p.r * (a < 0.2 ? 0.45 + a * 2.75 : Math.pow((1 - a) / 0.8, 0.8));
      ctx.globalAlpha = Math.min(1, (1 - a) * 0.3 * power);
      ctx.drawImage(tones[tone], p.x - r, p.y - r * 1.8, r * 2, r * 3.6);
    }
    // Искры
    ctx.globalAlpha = 1;
    for (const p of sparks) {
      const a = p.age / p.life;
      ctx.fillStyle = `rgba(255,${190 - a * 90 | 0},${110 - a * 80 | 0},${(1 - a) * (0.6 + 0.4 * Math.sin(t * 13 + p.s)) * power})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, 6.283);
      ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
  }

  size();
  new ResizeObserver(() => { size(); if (still) draw(); }).observe(cv);

  if (still) {
    for (let i = 0; i < 90; i++) step(1 / 60);
    draw();
  } else {
    let on = true, last = performance.now(), raf = 0;
    const loop = (now: number) => {
      step(Math.min(0.05, (now - last) / 1000));
      last = now;
      draw();
      raf = requestAnimationFrame(loop);
    };
    const sync = () => {
      const run = on && document.visibilityState === 'visible';
      if (run && !raf) { last = performance.now(); raf = requestAnimationFrame(loop); }
      if (!run && raf) { cancelAnimationFrame(raf); raf = 0; }
    };
    new IntersectionObserver(([e]) => { on = e.isIntersecting; sync(); }).observe(hero);
    document.addEventListener('visibilitychange', sync);
    sync();
  }
}
