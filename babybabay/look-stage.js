(() => {
  const root = document.querySelector('[data-look-stage]');
  if (!root) return;
  const $ = (s, el = root) => el.querySelector(s);
  const $$ = (s, el = root) => [...el.querySelectorAll(s)];
  const stage = $('.bbl-stage'), disc = $('.bbl-disc'), spin = $('.bbl-disc i'), figs = $$('.bbl-fig');
  const panels = $$('.bbl-panel'), receipts = $$('.bbl-rc'), index = $('.bbl-index'), indexBtn = $('.bbl-index-btn');
  const N = figs.length, TAU = Math.PI * 2, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!N) return;
  let W = 0, H = 0, pos = still ? 0 : -1.6, target = 0, open = 0, wantOpen = 0, current = -1, raf = 0, drag = null, moved = false, last = 0;
  const mod = (n) => ((n % N) + N) % N;
  const measure = () => { W = stage.clientWidth; H = stage.clientHeight; wake(); };
  const draw = () => {
    const phone = W < 750, tilt = phone ? 0.22 : 0.24;
    const R = phone ? W * 0.56 : Math.min(W * 0.33, H * 0.64), cy = H * (phone ? 0.55 : 0.69), fh = phone ? Math.min(H * 0.52, W * 1.12) : H * 0.74;
    const D = R * 2.7, e = open;
    disc.style.width = disc.style.height = D + 'px';
    disc.style.setProperty('--d', D + 'px');
    const dx = phone ? 0 : -W * 0.13 * e, dy = phone ? -H * 0.13 * e : 0;
    disc.style.transform = `translate(${W / 2 - D / 2 + dx}px,${cy - D / 2 + dy}px) scaleY(${tilt})`;
    disc.style.opacity = 1 - 0.35 * e;
    spin.style.transform = `rotate(${pos * -360 / N}deg)`;
    figs.forEach((f, i) => {
      let a = (i - pos) * TAU / N;
      const z = Math.cos(a), depth = (z + 1) / 2, front = i === mod(Math.round(pos));
      const h = fh * Number(f.dataset.size) / 100;
      f.style.height = h + 'px';
      const w = f.offsetWidth, grow = front ? 1 + e * (phone ? -0.2 : 0.08) : 1;
      const s = (0.5 + 0.5 * depth) * grow;
      const x = W / 2 + Math.sin(a) * R - w / 2 + dx, y = cy + z * R * tilt - h + dy + (phone && front ? -H * 0.02 * e : 0);
      f.style.transform = `translate(${x}px,${y}px) scale(${s})`;
      f.style.filter = depth > 0.97 ? 'none' : `blur(${((1 - depth) * 6).toFixed(2)}px)`;
      f.style.opacity = front ? 1 : 1 - e;
      f.style.visibility = !front && e > 0.98 ? 'hidden' : 'visible';
      f.style.zIndex = Math.round(depth * 100) + 10;
    });
    const now = mod(Math.round(pos));
    if (now !== current) {
      current = now;
      figs.forEach((f, i) => { f.classList.toggle('is-front', i === now); $('.bbl-hit', f).tabIndex = i === now ? 0 : -1; });
      panels.forEach((p, i) => { p.hidden = i !== now; });
      receipts.forEach((p, i) => { p.hidden = i !== now; });
      $$('[data-name]').forEach((p, i) => { p.hidden = i % N !== now; });
      $$('.bbl-index li button').forEach((b, i) => b.setAttribute('aria-current', i === now));
    }
  };
  const tick = (t) => {
    const dt = Math.min(0.05, (t - last) / 1000); last = t;
    if (still) { pos = target; open = wantOpen; } else {
      if (!drag) pos += (target - pos) * (1 - Math.exp(-6 * dt));
      open += (wantOpen - open) * (1 - Math.exp(-8 * dt));
    }
    const busy = Math.abs(target - pos) > 0.0005 ? true : Math.abs(wantOpen - open) > 0.001;
    if (!busy) { if (!drag) pos = target; open = wantOpen; }
    draw();
    raf = busy ? requestAnimationFrame(tick) : 0;
  };
  const wake = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };
  const go = (n) => { target = n; wake(); };
  const step = (d) => go(Math.round(target) + d);
  const toLook = (i) => { let d = mod(i - Math.round(target)); if (d > N / 2) d -= N; go(Math.round(target) + d); };
  const show = (on) => {
    wantOpen = on ? 1 : 0; root.classList.toggle('is-open', on);
    figs.forEach((f) => $$('.bbl-dot', f).forEach((d) => { d.tabIndex = on ? 0 : -1; }));
    if (on) { target = Math.round(target); menu(false); setTimeout(() => $('.bbl-close').focus({ preventScroll: true }), 60); }
    else $('.bbl-hit', figs[mod(Math.round(target))]).focus({ preventScroll: true });
    wake();
  };
  const menu = (on) => { index.classList.toggle('is-on', on); indexBtn.setAttribute('aria-expanded', on); };

  stage.addEventListener('pointerdown', (ev) => { moved = false; if (wantOpen || ev.button) return; drag = { x: ev.clientX, from: pos, v: 0, px: ev.clientX, id: ev.pointerId }; });
  addEventListener('pointermove', (ev) => {
    if (!drag) return;
    if (ev.pointerId !== drag.id) return;
    const dx = ev.clientX - drag.x;
    if (!moved && Math.abs(dx) < 7) return;
    moved = true; stage.classList.add('is-drag');
    drag.v = ev.clientX - drag.px; drag.px = ev.clientX;
    pos = target = drag.from - dx / (W < 750 ? W * 0.55 : W * 0.24); wake();
  });
  const drop = () => { if (!drag) return; const v = drag.v; drag = null; stage.classList.remove('is-drag'); if (moved) go(Math.round(pos - Math.max(-0.45, Math.min(0.45, v / 25)))); };
  addEventListener('pointerup', drop);
  addEventListener('pointercancel', drop);
  stage.addEventListener('click', (ev) => { if (moved) { ev.preventDefault(); ev.stopPropagation(); moved = false; } }, true);
  let wheel = 0;
  stage.addEventListener('wheel', (ev) => { if (Math.abs(ev.deltaX) <= Math.abs(ev.deltaY)) return; ev.preventDefault(); if (wantOpen) return; const t = Date.now(); if (t - wheel < 420) return; if (Math.abs(ev.deltaX) < 12) return; wheel = t; step(ev.deltaX > 0 ? 1 : -1); }, { passive: false });
  figs.forEach((f, i) => {
    $('.bbl-hit', f).addEventListener('click', () => { if (wantOpen) return; if (i === mod(Math.round(target))) show(true); else toLook(i); });
    $$('.bbl-dot', f).forEach((d) => d.addEventListener('click', () => {
      const row = $(`[data-row="${d.dataset.item}"]`, receipts[i]);
      $$('.bbl-dot', f).forEach((o) => o.setAttribute('aria-pressed', o === d));
      $$('.bbl-row', receipts[i]).forEach((r) => r.classList.toggle('is-hot', r === row));
      receipts[i].scrollTo({ top: row.offsetTop - receipts[i].offsetTop - 12, behavior: still ? 'auto' : 'smooth' });
    }));
  });
  $('[data-prev]').addEventListener('click', () => step(-1));
  $('[data-next]').addEventListener('click', () => step(1));
  $('.bbl-cta').addEventListener('click', () => show(true));
  $('.bbl-close').addEventListener('click', () => show(false));
  indexBtn.addEventListener('click', () => menu(!index.classList.contains('is-on')));
  $('.bbl-index-close').addEventListener('click', () => { menu(false); indexBtn.focus(); });
  $$('.bbl-index li button').forEach((b, i) => b.addEventListener('click', () => { menu(false); toLook(i); }));
  root.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape') { if (wantOpen) show(false); else menu(false); }
    if (wantOpen) return;
    if (ev.key === 'ArrowRight') step(1);
    if (ev.key === 'ArrowLeft') step(-1);
  });
  const money = new Intl.NumberFormat(document.documentElement.lang, { style: 'currency', currency: root.dataset.currency });
  receipts.forEach((rc) => {
    const btn = $('.bbl-add', rc), msg = $('.bbl-msg', rc);
    const chosen = () => $$('.bbl-row', rc).filter((r) => $('[data-keep]', r).checked).map((r) => $('.bbl-sizes input:checked', r)).filter(Boolean);
    const sum = () => {
      const c = chosen();
      $$('.bbl-row', rc).forEach((r) => r.classList.toggle('is-off', !$('[data-keep]', r).checked));
      $('[data-total]', rc).textContent = money.format(c.reduce((n, o) => n + Number(o.dataset.price), 0) / 100);
      btn.disabled = !c.length;
      btn.textContent = c.length === 1 ? 'Add 1 piece to bag' : `Add ${c.length} pieces to bag`;
    };
    rc.addEventListener('change', sum); sum();
    btn.addEventListener('click', async () => {
      btn.disabled = true; msg.textContent = 'Adding to your bag…';
      try {
        const r = await fetch(root.dataset.add + '.js', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ items: chosen().map((o) => ({ id: Number(o.value), quantity: 1 })) }) });
        const j = await r.json();
        if (!r.ok) throw new Error(j.description ? j.description : 'Please try again.');
        msg.textContent = 'Added. Opening your bag…'; location.href = root.dataset.cart;
      } catch (e) { msg.textContent = "That didn't go through. " + e.message; btn.disabled = false; }
    });
  });
  new ResizeObserver(measure).observe(stage);
  figs.forEach((f) => $('img', f).addEventListener('load', wake));
  measure(); root.classList.add('is-ready');
})();
