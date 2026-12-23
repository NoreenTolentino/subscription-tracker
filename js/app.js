const field = (label, input) => `<label>${label}${input}</label>`;
const options = (items, selected) =>
  items
    .map(([value, label]) => `<option value="${value}" ${String(value) === String(selected) ? 'selected' : ''}>${label}</option>`)
    .join('');

function toast(text, undo) {
  $('toast').innerHTML = `${text}${undo ? '<button id="undo" type="button">Undo</button>' : ''}`;
  $('toast').hidden = false;
  if (undo)
    $('undo').onclick = () => {
      undo();
      $('toast').hidden = true;
    };
  clearTimeout(toast.timer);
  toast.timer = setTimeout(
    () => {
      $('toast').hidden = true;
    },
    undo ? 5000 : 2200,
  );
}

function subscriptionForm(id) {
  const s = find(id);
  $('dialog').innerHTML = `<form id="subForm" class="stack"><h2>${s ? 'Edit' : 'Add'} subscription</h2>
    ${field('Name', `<input name="name" value="${esc(s?.name)}" maxlength="40" placeholder="Netflix" required>`)}
    <div class="two">
      ${field('Price (PHP)', `<input name="price" type="number" min="0" step="0.01" value="${s?.price ?? ''}" inputmode="decimal" required>`)}
      ${field(
        'Billed',
        `<select name="cycle">${options(
          CYCLES.map((c) => [c, c]),
          s?.cycle,
        )}</select>`,
      )}
      
    </div>
    ${field('Next billing date', `<input name="date" type="date" value="${s?.date || ''}" required>`)}
    ${field('Remind me', `<select name="remind">${options(REMINDERS, s?.remind ?? 3)}</select>`)}
    ${field('Note (optional)', `<input name="note" value="${esc(s?.note)}" maxlength="60" placeholder="Family plan">`)}
    <div class="actions"><button class="btn primary">Save</button><button type="button" class="btn" data-act="close">Cancel</button></div></form>`;
  $('dialog').showModal();
  $('subForm').onsubmit = (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.target));
    Object.assign(data, { name: data.name.trim(), price: Number(data.price), remind: Number(data.remind) });
    if (!data.name) return toast('Please enter a name');
    if (s) Object.assign(s, data);
    else db.push({ id: uid(), ...data });
    $('dialog').close();
    save();
    toast('Saved');
  };
}

function removeSubscription(id) {
  const backup = JSON.stringify(db);
  db = db.filter((s) => s.id !== id);
  save();
  toast('Subscription deleted', () => {
    db = JSON.parse(backup);
    save();
  });
}

const actions = {
  new: () => subscriptionForm(),
  edit: subscriptionForm,
  remove: removeSubscription,
  close: () => $('dialog').close(),
  sort: (key) => {
    sort = key;
    render();
  },
};

document.addEventListener('click', (e) => {
  const target = e.target.closest('[data-act]');
  if (target) actions[target.dataset.act]?.(target.dataset.id);
});

$('newBtn').onclick = () => subscriptionForm();
render();
