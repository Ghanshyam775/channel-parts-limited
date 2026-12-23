/* Channel Parts Limited. Each block starts only if its markup is on the page. */
(() => {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (n, a, b) => Math.min(b, Math.max(a, n));

  /* Header: clear over the first screen, a floating bar once content moves under it. It takes the tone
     of what lies beneath. On a phone, and where a second bar follows it, it leaves while reading down. */

  const head = $('.site-head');
  const mega = $('#mega');
  const dark = $$('.hero, .parts, .deep, .site-foot');
  const leaves = matchMedia('(max-width: 991.98px)');
  const second = $('.side-nav');
  let lastY = scrollY;
  let queued = false;
  const onScroll = () => {
    queued = false;
    const y = Math.max(0, scrollY);
    const line = head.offsetHeight / 2;
    head.classList.toggle('is-solid', y >= 40);
    head.classList.toggle('on-dark', !head.classList.contains('is-open') && dark.some((el) => {
      if (el.id === 'products' && !root.classList.contains('cine')) return false;
      const r = el.getBoundingClientRect();
      return r.top <= line && r.bottom > line;
    }));
    if (Math.abs(y - lastY) < 6) return;
    const away = y > lastY && y > 160 && (leaves.matches || !!second);
    if (away && head.classList.contains('is-open')) mega.hidePopover();
    head.classList.toggle('is-away', away);
    root.classList.toggle('head-away', away);
    lastY = y;
  };
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(onScroll); } };
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue);
  onScroll();

  // One soft block sits behind the current link and slides to the one being pointed at.
  const nav = $('.site-nav');
  const light = (li) => {
    nav.classList.toggle('is-lit', !!li);
    if (!li) return;
    nav.style.setProperty('--x', `${li.offsetLeft}px`);
    nav.style.setProperty('--w', `${li.offsetWidth}px`);
  };
  const rest = () => light($('[aria-current="page"]', nav)?.parentElement);
  $$('li', nav).forEach((li) => {
    li.addEventListener('pointerenter', () => light(li));
    li.addEventListener('focusin', () => light(li));
  });
  nav.addEventListener('pointerleave', rest);
  nav.addEventListener('focusout', rest);
  addEventListener('resize', rest);

  // A menu link to a place on this same page has to close the menu first.
  const menu = $('#menu');
  if (menu) menu.addEventListener('click', (e) => {
    const a = e.target.closest('a[href]');
    if (a && a.hash && a.pathname === location.pathname) bootstrap.Offcanvas.getOrCreateInstance(menu).hide();
  });

  /* Product menu. The button works for everyone; a mouse may also just rest on the link. */

  const megaBtn = $('.mega-btn');
  if (megaBtn && 'popover' in HTMLElement.prototype) {
    const item = megaBtn.closest('li');
    const links = $$('a', mega);
    const isOpen = () => mega.matches(':popover-open');
    let timer = 0;
    let hovered = 0;
    megaBtn.hidden = false;
    mega.addEventListener('toggle', () => {
      const open = isOpen();
      megaBtn.setAttribute('aria-expanded', open);
      head.classList.toggle('is-open', open);
      if (open) $$('img', mega).forEach((p) => { p.loading = 'eager'; });
      onScroll();
    });
    const later = (fn, ms) => { clearTimeout(timer); timer = setTimeout(fn, ms); };
    const mouse = (fn) => (e) => { if (e.pointerType === 'mouse') fn(); };
    const enter = mouse(() => later(() => { if (!isOpen()) { hovered = performance.now(); mega.showPopover(); } }, 80));
    const leave = mouse(() => later(() => {
      if (isOpen() && !mega.contains(document.activeElement)) mega.hidePopover();
    }, 160));
    [item, mega].forEach((el) => { el.addEventListener('pointerenter', enter); el.addEventListener('pointerleave', leave); });
    // Resting on the link opened it a moment ago: the click that follows must not shut it.
    megaBtn.addEventListener('click', (e) => { if (isOpen() && performance.now() - hovered < 500) e.preventDefault(); });
    links.forEach((a) => a.addEventListener('click', () => mega.hidePopover()));
  }
  rest();
  document.fonts?.ready.then(rest);

  /* Enquiry list, kept in this browser only. */

  const KEY = 'cpl-enquiry';
  const blank = () => ({ items: [], brands: [] });
  const read = () => {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY)) || {};
      const list = (v) => (Array.isArray(v) ? v.filter((s) => typeof s === 'string').slice(0, 60) : []);
      return { items: list(saved.items), brands: list(saved.brands) };
    } catch { return blank(); }
  };
  let picked = read();
  const listeners = [];
  const save = (next) => {
    picked = next;
    try { localStorage.setItem(KEY, JSON.stringify(picked)); } catch { /* storage blocked: keep it for this page */ }
    listeners.forEach((fn) => fn());
  };
  const toggle = (kind, value) => {
    const has = picked[kind].includes(value);
    save({ ...picked, [kind]: has ? picked[kind].filter((v) => v !== value) : [...picked[kind], value] });
  };
  const refresh = () => { picked = read(); listeners.forEach((fn) => fn()); };
  addEventListener('pageshow', (e) => { if (e.persisted) refresh(); });
  addEventListener('storage', (e) => { if (e.key === KEY) refresh(); });

  const adders = $$('[data-add]');
  if (adders.length) {
    adders.forEach((b) => b.addEventListener('click', () => toggle(b.dataset.add, b.dataset.value)));
    listeners.push(() => adders.forEach((b) => b.setAttribute('aria-pressed', picked[b.dataset.add].includes(b.dataset.value))));
  }

  const tray = $('.tray');
  if (tray) {
    const text = $('p', tray);
    const clear = $('.clear', tray);
    let undo = null;
    let timer = 0;
    const show = (up) => { tray.classList.toggle('is-up', up); document.body.classList.toggle('has-tray', up); };
    listeners.push(() => {
      const n = picked.items.length + picked.brands.length;
      if (n) {
        undo = null;
        clearTimeout(timer);
        text.innerHTML = `${n} ${n === 1 ? 'item' : 'items'}<span class="wide-only"> to enquire about</span>`;
        clear.textContent = 'Clear';
      }
      show(Boolean(n || undo));
    });
    clear.addEventListener('click', () => {
      if (undo) { save(undo); return; }
      undo = picked;
      save(blank());
      text.textContent = 'Enquiry list cleared';
      clear.textContent = 'Undo';
      timer = setTimeout(() => { undo = null; show(false); }, 7000);
    });
  }

  const listLink = $('.list-link');
  if (listLink) listeners.push(() => {
    const n = picked.items.length + picked.brands.length;
    listLink.hidden = !n;
    $('b', listLink).textContent = n;
  });
  listeners.forEach((fn) => fn());

  /* Products: the side list follows the section being read. */

  const side = $('.side-nav');
  if (side) {
    const links = new Map($$('a', side).map((a) => [a.hash.slice(1), a]));
    const bar = $('ul', side);
    const spy = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (!e.isIntersecting) return;
      links.forEach((a, id) => { if (id === e.target.id) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
      if (bar.scrollWidth > bar.clientWidth) bar.scrollTo({ left: links.get(e.target.id).offsetLeft - 20, behavior: calm ? 'auto' : 'smooth' });
    }), { rootMargin: '-30% 0px -65%' });
    $$('.cat').forEach((c) => spy.observe(c));
  }

  /* Brands: search and group filter. */

  const finder = $('.finder');
  if (finder) {
    const field = $('input', finder);
    const tabs = $$('.tabs button', finder);
    const rows = $$('.brand-list li');
    const count = $('#brand-count');
    const empty = $('.empty');
    let group = '';
    const filter = () => {
      const q = field.value.trim().toLowerCase();
      let n = 0;
      rows.forEach((r) => {
        const on = (!group || r.dataset.group === group) && r.dataset.name.toLowerCase().includes(q);
        r.hidden = !on;
        n += on;
      });
      count.textContent = n === 1 ? '1 brand shown' : `${n} brands shown`;
      empty.hidden = n > 0;
      if (!n) {
        const name = field.value.trim();
        $('h3', empty).textContent = `“${name}” is not in the example list`;
        $('a', empty).href = `contact.html?brand=${encodeURIComponent(name)}`;
      }
    };
    field.addEventListener('input', filter);
    tabs.forEach((t) => t.addEventListener('click', () => {
      group = t.dataset.group;
      tabs.forEach((o) => o.setAttribute('aria-pressed', o === t));
      filter();
    }));
    filter();
  }

  /* Copy buttons */

  const say = (msg) => { const s = $('#say'); if (s) { s.textContent = ''; requestAnimationFrame(() => { s.textContent = msg; }); } };
  const copy = async (btn, value) => {
    const label = $('.label', btn);
    const before = btn.dataset.label || (btn.dataset.label = label.textContent);
    let ok = true;
    try { await navigator.clipboard.writeText(value); } catch { ok = false; }
    label.textContent = ok ? 'Copied' : 'Copy failed. Select the text instead';
    say(label.textContent);
    clearTimeout(btn.timer);
    btn.timer = setTimeout(() => { label.textContent = before; }, 2400);
  };
  $$('[data-copy]').forEach((b) => b.addEventListener('click', () => copy(b, b.dataset.copy)));

  /* Contact form */

  const form = $('#enquiry');
  if (form) {
    const f = form.elements;
    const fields = $$('.input[data-error]', form);
    const lines = $('#lines');
    const chosen = $('#chosen');
    const segs = $$('.sheet-top .segs i');
    const progress = $('#progress');
    const problem = $('#problem');
    const done = $('.done');
    const send = $('button[type="submit"]', form);
    const parts = () => $$('.line', lines)
      .map((l) => ({ ref: $('[name="part"]', l).value.trim(), qty: $('[name="quantity"]', l).value.trim() }))
      .filter((p) => p.ref || p.qty);
    const cats = () => $$('[name="category"]:checked', form).map((c) => c.value);

    form.noValidate = true;

    // aria-invalid and the error's id follow :user-invalid, so nothing is announced before the field has been used.
    const syncField = (el) => {
      const bad = el.matches(':user-invalid');
      const base = el.dataset.hint || '';
      el.setAttribute('aria-invalid', bad);
      const ids = [base, bad ? el.dataset.error : ''].filter(Boolean).join(' ');
      if (ids) el.setAttribute('aria-describedby', ids); else el.removeAttribute('aria-describedby');
    };

    const update = () => {
      const need = Boolean(cats().length || f.brand.value.trim() || parts().some((p) => p.ref) || f.details.value.trim() || picked.items.length || picked.brands.length);
      f.details.setCustomValidity(need ? '' : 'need');
      const state = [f.name.value.trim(), f.company.value.trim(), f.email.value && f.email.validity.valid, f.country.value.trim(), need].map(Boolean);
      const n = state.filter(Boolean).length;
      segs.forEach((s, i) => s.classList.toggle('is-on', i < n));
      progress.textContent = n === 5 ? 'Ready to send' : `${n} of 5 essentials filled in`;
      fields.forEach(syncField);
    };

    const addLine = (ref = '', qty = '') => {
      const line = lines.lastElementChild.cloneNode(true);
      const id = `p${Date.now()}${lines.children.length}`;
      $$('input', line).forEach((input, i) => {
        input.value = i ? qty : ref;
        input.id = `${id}-${i}`;
        input.parentElement.querySelector('label').htmlFor = input.id;
      });
      lines.append(line);
      return line;
    };
    $('#add-line').addEventListener('click', () => { $('input', addLine()).focus(); update(); });
    lines.addEventListener('click', (e) => {
      const drop = e.target.closest('.drop');
      if (!drop) return;
      const line = drop.closest('.line');
      const near = line.previousElementSibling || line.nextElementSibling;
      line.remove();
      $('input', near).focus();
      update();
    });
    // A column copied from a spreadsheet becomes one line per part.
    lines.addEventListener('paste', (e) => {
      if (e.target.name !== 'part') return;
      const rows = (e.clipboardData.getData('text') || '').split(/\r?\n/).map((r) => r.trim()).filter(Boolean).slice(0, 60);
      if (rows.length < 2) return;
      e.preventDefault();
      const first = e.target.closest('.line');
      rows.forEach((row, i) => {
        const [ref, qty = ''] = row.split(/\t|;|,/).map((s) => s.trim());
        if (i) { addLine(ref, qty); return; }
        $('[name="part"]', first).value = ref;
        $('[name="quantity"]', first).value = qty;
      });
      say(`${rows.length} parts added`);
      update();
    });

    const drawChosen = () => {
      const all = [...picked.items.map((v) => ['items', v]), ...picked.brands.map((v) => ['brands', v])];
      chosen.hidden = !all.length;
      const box = $('.chips', chosen);
      box.replaceChildren(...all.map(([kind, value]) => {
        const b = $('#chip').content.firstElementChild.cloneNode(true);
        $('span', b).textContent = value;
        b.setAttribute('aria-label', `Remove ${value}`);
        b.addEventListener('click', () => {
          toggle(kind, value);
          ($('button', box) || f.name).focus();
        });
        return b;
      }));
      update();
    };
    listeners.push(drawChosen);

    // Links and the short form on the home page arrive as address parameters.
    const q = new URLSearchParams(location.search);
    const from = (k) => (q.get(k) || '').trim().slice(0, 120);
    const line = lines.firstElementChild;
    $('[name="part"]', line).value = from('part');
    $('[name="quantity"]', line).value = from('qty');
    if (from('brand')) f.brand.value = from('brand');
    if (from('market')) f.details.value = `Destination market: ${from('market')}`;
    $$('[name="category"]', form).forEach((c) => { if (q.getAll('category').includes(c.value)) c.checked = true; });

    ['input', 'change', 'focusout'].forEach((type) => form.addEventListener(type, update));
    drawChosen();

    const compose = () => {
      const p = parts();
      const block = [
        ['Name', f.name.value], ['Company', f.company.value], ['Email', f.email.value], ['Telephone', f.phone.value], ['Country', f.country.value],
        ['Product category', cats().join(', ')], ['Products', picked.items.join(', ')],
        ['Brands', [f.brand.value.trim(), ...picked.brands].filter(Boolean).join(', ')],
      ].filter(([, v]) => v.trim()).map(([k, v]) => `${k}: ${v.trim()}`);
      if (p.length) block.push('', 'Parts:', ...p.map((x) => `- ${x.ref || 'Reference to follow'}${x.qty ? `, quantity ${x.qty}` : ''}`));
      if (f.details.value.trim()) block.push('', 'Details:', f.details.value.trim());
      return block.join('\n');
    };

    const finish = (mode, text) => {
      form.hidden = true;
      done.hidden = false;
      $$('[data-mode]', done).forEach((el) => { el.hidden = el.dataset.mode !== mode; });
      $('pre', done).textContent = text;
      const title = $(`h2[data-mode="${mode}"]`, done);
      title.focus();
    };

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      update();
      problem.hidden = true;
      const wrong = fields.filter((el) => !el.validity.valid);
      if (wrong.length) {
        say(wrong.length === 1 ? '1 field needs your attention' : `${wrong.length} fields need your attention`);
        wrong[0].focus();
        return;
      }
      const text = compose();
      const endpoint = form.dataset.endpoint;
      if (!endpoint) {
        const subject = `Parts enquiry from ${f.company.value.trim()}`;
        location.href = `mailto:${form.dataset.mail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
        finish('mail', text);
        return;
      }
      send.disabled = true;
      $('.label', send).textContent = 'Sending enquiry';
      const data = new FormData(form);
      data.set('summary', text);
      try {
        const res = await fetch(endpoint, { method: 'POST', body: data, headers: { Accept: 'application/json' } });
        if (!res.ok) throw new Error(res.status);
        save(blank());
        finish('sent', text);
      } catch {
        problem.hidden = false;
        problem.focus();
      } finally {
        send.disabled = false;
        $('.label', send).textContent = 'Send enquiry';
      }
    });
    $('#copy-text').addEventListener('click', (e) => copy(e.currentTarget, $('pre', done).textContent));
    $('#back').addEventListener('click', () => { done.hidden = true; form.hidden = false; f.name.focus(); });
  }

  /* Phone bar: there between the first screen and the closing one, never over another call to action. */

  const dock = $('.dock');
  if (dock) {
    const busy = new Set();
    const watch = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) busy.add(e.target); else busy.delete(e.target); });
      dock.classList.toggle('is-up', !busy.size);
    });
    $$('main > section:first-child, .cine .parts, .close, .site-foot').forEach((el) => watch.observe(el));
  }
})();
