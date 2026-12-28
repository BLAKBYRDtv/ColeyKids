(() => {
  const form = document.querySelector('[data-crate]');
  if (!form) return;
  const $ = (s) => form.querySelector(s);
  const btn = $('button[type=submit]'), msg = $('[data-msg]'), plate = $('[data-plate]'), plateName = $('#bbc-name');
  const money = new Intl.NumberFormat(document.documentElement.lang, { style: 'currency', currency: form.dataset.currency, maximumFractionDigits: 0 });
  const pick = () => ({ sound: $('[name=sound]:checked'), size: $('[name=pieces]:checked') });
  const ready = () => {
    const { sound, size } = pick(), id = sound.dataset['v' + size.value];
    return plate.checked && !plate.dataset.id ? undefined : id;
  };
  const sync = () => {
    const { sound, size } = pick(), id = ready();
    const own = sound.dataset['p' + size.value];
    const cents = Number(own ? own : size.dataset.price) + (plate.checked ? Number(plate.dataset.price) : 0);
    $('[data-title]').textContent = sound.value;
    $('[data-line]').textContent = size.dataset.name + ', ' + size.dataset.n + ' surprise items' + (plate.checked ? ' + nameplate' : '');
    $('.bb-price').textContent = money.format(cents / 100);
    $('[data-plate-name]').hidden = !plate.checked;
    plateName.required = plate.checked;
    btn.disabled = !id;
    btn.textContent = id ? 'Add crate to bag' : 'Crates open at launch';
  };
  form.addEventListener('change', sync);
  sync();
  form.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const { sound, size } = pick(), id = ready();
    if (!id) return;
    btn.disabled = true; msg.textContent = 'Adding your crate…';
    const properties = { Sound: sound.value, 'Kid size': $('#bbc-fit').value };
    const note = $('#bbc-note').value.trim();
    if (note) properties['About them'] = note;
    const items = [{ id: Number(id), quantity: 1, properties }];
    if (plate.checked) items.push({ id: Number(plate.dataset.id), quantity: 1, properties: { Name: plateName.value.trim() } });
    try {
      const r = await fetch(form.dataset.add + '.js', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ items }) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.description ? j.description : 'Please try again.');
      location.href = form.dataset.cart;
    } catch (e) { msg.textContent = "That didn't go through. " + e.message; btn.disabled = false; }
  });
})();
