// Меню, макет надписи, форма заявки, закреплённая шапка, нижняя панель телефона.
const $ = <T extends Element>(s: string, r: ParentNode = document) => r.querySelector<T>(s);
const $$ = <T extends Element>(s: string, r: ParentNode = document) => [...r.querySelectorAll<T>(s)];
const TEL = '+7 (911) 576-68-14';

const menu = $<HTMLDialogElement>('[data-menu]');
const burger = $<HTMLButtonElement>('[data-burger]');
if (menu && burger) {
  burger.addEventListener('click', () => { menu.showModal(); burger.setAttribute('aria-expanded', 'true'); document.documentElement.style.overflow = 'hidden'; });
  menu.addEventListener('close', () => { burger.setAttribute('aria-expanded', 'false'); document.documentElement.style.overflow = ''; });
  $$('a, [data-menu-close]', menu).forEach((el) => el.addEventListener('click', () => menu.close()));
}

const form = $<HTMLFormElement>('[data-form]');
const comment = $<HTMLTextAreaElement>('[data-comment]');

// Кнопки «узнать цену» отмечают тему заявки
$$<HTMLElement>('[data-topic]').forEach((a) => a.addEventListener('click', () => {
  if (comment && !comment.value) comment.value = a.dataset.topic!;
}));

if (form) {
  const msg = $<HTMLElement>('[data-form-msg]', form)!;
  const field = (n: string) => form.elements.namedItem(n) as HTMLInputElement;
  const phone = field('phone');
  phone.addEventListener('input', () => {
    let d = phone.value.replace(/\D/g, '');
    if (!d) { phone.value = ''; return; }
    if (d[0] === '8') d = '7' + d.slice(1);
    if (d[0] !== '7') d = '7' + d;
    d = d.slice(0, 11);
    const p = [d.slice(1, 4), d.slice(4, 7), d.slice(7, 9), d.slice(9, 11)];
    phone.value = '+7' + (p[0] ? ` ${p[0]}` : '') + (p[1] ? ` ${p[1]}` : '') + (p[2] ? `-${p[2]}` : '') + (p[3] ? `-${p[3]}` : '');
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const bad: [HTMLInputElement, string][] = [];
    if (!field('name').value.trim()) bad.push([field('name'), 'Напишите имя.']);
    if (phone.value.replace(/\D/g, '').length !== 11) bad.push([phone, 'Проверьте телефон: нужно 10 цифр после +7.']);
    if (!field('agree').checked) bad.push([field('agree'), 'Поставьте галочку согласия.']);
    ['name', 'phone', 'agree'].forEach((n) => field(n).removeAttribute('aria-invalid'));
    msg.classList.toggle('is-err', bad.length > 0);
    if (bad.length) {
      bad.forEach(([el]) => el.setAttribute('aria-invalid', 'true'));
      msg.textContent = bad.map(([, t]) => t).join(' ');
      bad[0][0].focus();
      return;
    }
    // Черновик: данные никуда не уходят. На боевом сайте здесь POST на PHP-обработчик на хостинге в РФ (см. ../../STACK-RU.md).
    msg.innerHTML = `Это черновик сайта, заявка пока никуда не отправляется. Позвоните: <a href="tel:+79115766814">${TEL}</a>, каждый день с 9 до 17.`;
  });
}

// Закреплённая шапка: видна при прокрутке вверх после первого экрана и не над формой
const bar = $('[data-bar]'), hero = $('[data-hero]'), req = $('#request');
if (bar && hero && req) {
  let last = scrollY;
  addEventListener('scroll', () => {
    const y = scrollY;
    if (Math.abs(y - last) < 6) return;
    const on = y < last && y > hero.offsetHeight && req.getBoundingClientRect().top > 160;
    bar.classList.toggle('is-on', on);
    bar.toggleAttribute('inert', !on);
    last = y;
  }, { passive: true });
}

// Нижняя панель на телефоне: после первого экрана и до формы
const dock = $('[data-dock]');
if (dock && hero && req) {
  const seen = new Map<Element, boolean>();
  const io = new IntersectionObserver((es) => {
    es.forEach((x) => seen.set(x.target, x.isIntersecting));
    dock.classList.toggle('is-on', !seen.get(hero) && !seen.get(req));
  });
  io.observe(hero); io.observe(req);
}

// Дымка в первом экране плывёт только пока экран виден
if (hero && 'IntersectionObserver' in window) {
  new IntersectionObserver(([e]) => hero.classList.toggle('is-off', !e.isIntersecting)).observe(hero);
}
