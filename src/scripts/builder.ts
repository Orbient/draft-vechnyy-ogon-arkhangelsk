// Конструктор: читает выбор из формы и перерисовывает камень, состав работ и подпись. Фото уменьшается и живёт только в браузере.
import { defaults, sceneSvg, photoSvg, textSvg, summary, estimate, type State } from '../lib/monument';

const root = document.querySelector<HTMLElement>('[data-build-root]');
const form = root?.querySelector<HTMLFormElement>('[data-build]');
if (root && form) {
  const base = root.dataset.base || '/';
  const q = <T extends Element>(s: string, r: ParentNode = root) => r.querySelector<T>(s)!;
  const scene = q<SVGGElement>('[data-build-scene]'), photo = q<SVGGElement>('[data-build-photo]'), text = q<SVGGElement>('[data-build-text]');
  const sum = q<HTMLElement>('[data-build-sum]'), svg = q<SVGSVGElement>('.build-svg'), items = q<HTMLUListElement>('[data-build-items]');
  const el = (n: string) => form.elements.namedItem(n) as HTMLInputElement;
  const urls = ['', ''];

  const read = (): State => {
    const r = (n: string) => (form.querySelector<HTMLInputElement>(`input[name="${n}"]:checked`)?.value ?? (defaults as any)[n]);
    const v = (n: string) => el(n).value;
    return {
      kind: r('kind'), shape: r('shape'), stone: r('stone'), height: r('height'), photo: r('photo'), font: r('font'), color: r('color'), symbol: r('symbol'),
      tile: el('tile').checked, bed: el('bed').checked, vase: el('vase').checked, lamp: el('lamp').checked, fence: el('fence').checked, install: el('install').checked,
      fio: v('fio'), from: v('from').trim(), to: v('to').trim(), fio2: v('fio2'), from2: v('from2').trim(), to2: v('to2').trim(), epi: v('epi'),
    };
  };

  const price = (s: State) => {
    items.innerHTML = estimate(s).items.map((n) => `<li><span>${n}</span></li>`).join('');
  };

  const family = (on: boolean) => {
    root.querySelectorAll<HTMLElement>('[data-family]').forEach((x) => { x.hidden = !on; });
    q<HTMLElement>('[data-fio-label]').textContent = on ? 'Первый человек: фамилия, имя, отчество' : 'Фамилия, имя, отчество';
    q<HTMLElement>('[data-upl-label]').textContent = on ? 'Фото первого человека' : 'Загрузить фото';
  };

  const TEXT = new Set(['fio', 'from', 'to', 'fio2', 'from2', 'to2', 'epi', 'font', 'color']);
  const draw = (what: 'all' | 'text' | 'photo' = 'all') => {
    const s = read();
    if (what === 'all') {
      scene.innerHTML = sceneSvg(s, base);
      svg.classList.remove('is-new'); void svg.getBoundingClientRect(); svg.classList.add('is-new');
    }
    if (what !== 'text') photo.innerHTML = photoSvg(s, urls);
    text.innerHTML = textSvg(s);
    sum.textContent = summary(s);
    price(s);
  };

  ['from', 'to', 'from2', 'to2'].forEach((n) => el(n).addEventListener('input', () => { el(n).value = el(n).value.replace(/[^\d.]/g, '').slice(0, 10); }));
  form.addEventListener('input', (e) => {
    const n = (e.target as HTMLInputElement).name;
    if (n === 'kind') family(read().kind === 'family');
    if (n) draw(TEXT.has(n) ? 'text' : 'all');
  });
  form.addEventListener('submit', (e) => e.preventDefault());
  family(read().kind === 'family');

  // Фото: уменьшаем до 480 px, чтобы перерисовка не тормозила; на сервер ничего не уходит
  root.querySelectorAll<HTMLInputElement>('[data-build-file]').forEach((inp) => inp.addEventListener('change', () => {
    const f = inp.files?.[0], i = Number(inp.dataset.buildFile);
    if (!f || !f.type.startsWith('image/')) return;
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, 480 / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
      urls[i] = c.toDataURL('image/jpeg', 0.85);
      URL.revokeObjectURL(img.src);
      if (read().photo === 'none') { (form.querySelector('input[name="photo"][value="bw"]') as HTMLInputElement).checked = true; draw('all'); }
      else draw('photo');
    };
    img.src = URL.createObjectURL(f);
  }));

  // Проект в заявку: темы, текст в комментарий и маленький эскиз рядом
  q<HTMLElement>('[data-build-send]').addEventListener('click', () => {
    const req = document.querySelector<HTMLFormElement>('[data-form]');
    if (!req) return;
    const s = read();
    const who = (fio: string, a: string, b: string) => [fio.trim(), a || b ? `${a}–${b}` : ''].filter(Boolean).join(', ');
    const names = [who(s.fio, s.from, s.to), s.kind === 'family' ? who(s.fio2, s.from2, s.to2) : ''].filter(Boolean);
    const epi = s.epi.trim();
    const lines = [
      `Проект из конструктора: ${summary(s)}`,
      names.length ? `Надпись: ${names.join('; ')}${epi ? `, «${epi}»` : ''}.` : epi ? `Слова на камне: «${epi}».` : '',
      'Посчитайте, пожалуйста, стоимость.',
      urls.some(Boolean) ? 'Фото для портрета пришлю в мессенджер.' : '',
    ].filter(Boolean);
    const c = req.querySelector<HTMLTextAreaElement>('[data-comment]')!;
    c.value = lines.join('\n');
    const pick = (t: string, on: boolean) => { const b = req.querySelector<HTMLInputElement>(`input[name="topic"][value="${t}"]`); if (b) b.checked = on; };
    pick('Памятник', true);
    pick('Ограда', s.fence);
    pick('Благоустройство участка', s.install || s.tile);
    pick('Цветник и плитка', s.tile || s.bed || s.vase);
    const thumb = req.querySelector<HTMLElement>('[data-form-thumb]');
    if (thumb) {
      // Свои id у эскиза, иначе он ссылался бы на живой рисунок и менялся вместе с ним
      const cl = svg.cloneNode(true) as SVGSVGElement;
      cl.removeAttribute('role'); cl.removeAttribute('aria-labelledby'); cl.setAttribute('aria-hidden', 'true'); cl.classList.remove('is-new');
      q<HTMLElement>('[data-thumb-svg]', thumb).innerHTML = cl.outerHTML.replace(/mn-/g, 'mt-');
      q<HTMLElement>('[data-thumb-text]', thumb).textContent = 'Проект из конструктора, расчёт бесплатно';
      thumb.hidden = false;
    }
  });
}
