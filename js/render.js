const ICONS = {
  edit: 'M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z',
  trash: 'M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6M10 11v6M14 11v6',
  bell: 'M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.94 1.94 0 0 0 3.4 0',
  plus: 'M12 5v14M5 12h14',
};
const EMPTY_ART = `<svg class="art" viewBox="0 0 120 96" aria-hidden="true"><rect x="12" y="20" width="96" height="60" rx="12"/><path d="M12 38h96M28 62h24"/><circle cx="88" cy="62" r="7"/></svg>`;
const SORTS = [
  ['date', 'Next charge'],
  ['price', 'Price'],
  ['name', 'Name'],
];
let sort = 'date';

const icon = (name) => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[name]}"/></svg>`;
const iconButton = (act, id, glyph, label) =>
  `<button class="icon-btn" data-act="${act}" data-id="${id}" aria-label="${label}">${icon(glyph)}</button>`;

function withNext(list) {
  return list.map((s) => {
    const next = nextCharge(s);
    return { ...s, next, days: daysUntil(next) };
  });
}

function renewal({ days }) {
  if (days === 0) return ['Today', 'bad'];
  if (days === 1) return ['Tomorrow', 'bad'];
  return [`In ${plural(days, 'day')}`, ''];
}

function chip(s) {
  const [label, tone] = renewal(s);
  return `<span class="chip ${s.days <= s.remind ? tone || 'warn' : ''}">${label}</span>`;
}

function renderSummary(subs) {
  const monthly = subs.reduce((sum, s) => sum + monthlyCost(s), 0);
  const yearly = subs.reduce((sum, s) => sum + yearlyCost(s), 0);
  const next = [...subs].sort((a, b) => a.next.localeCompare(b.next))[0];
  const segments = [...subs]
    .sort((a, b) => monthlyCost(b) - monthlyCost(a))
    .map((s) => `<i style="flex:${monthlyCost(s)}; --h:${hue(s.name)}" title="${esc(s.name)}"></i>`)
    .join('');
  $('summary').innerHTML = `<div class="totals">
      <div><span>Per month</span><strong>${peso(monthly)}</strong></div>
      <div><span>Per year</span><strong>${peso(yearly)}</strong></div>
      <div><span>Next charge</span><strong class="next">${next ? esc(next.name) : 'None'}</strong><small>${next ? `${fmtDate(next.next)}, ${peso(next.price)}` : 'Nothing scheduled'}</small></div>
    </div>
    <div class="split" aria-hidden="true">${segments}</div>`;
}

function renderReminders(subs) {
  const due = subs.filter((s) => s.days <= s.remind).sort((a, b) => a.days - b.days);
  $('reminders').hidden = !due.length;
  $('reminders').innerHTML = due.length
    ? `<h2>${icon('bell')}Renewing soon</h2><ul>${due.map((s) => `<li><span><b>${esc(s.name)}</b> renews ${renewal(s)[0].toLowerCase()}</span><b>${peso(s.price)}</b></li>`).join('')}</ul>`
    : '';
}

function row(s) {
  const per = s.cycle === 'Yearly' ? 'yr' : 'mo';
  const detail = [s.cycle, s.note].filter(Boolean).map(esc).join(' · ');
  const other = s.cycle === 'Yearly' ? `${peso(monthlyCost(s))} / month` : `${peso(yearlyCost(s))} / year`;
  return `<li class="sub" style="--h:${hue(s.name)}">
    <span class="avatar">${esc(s.name[0].toUpperCase())}</span>
    <div class="name"><b>${esc(s.name)}</b><small>${detail}</small></div>
    <div class="cost"><b>${peso(s.price)}<small>/${per}</small></b><small>${other}</small></div>
    <div class="when"><span>${fmtDate(s.next)}</span>${chip(s)}</div>
    <div class="row-actions">${iconButton('edit', s.id, 'edit', 'Edit')}${iconButton('remove', s.id, 'trash', 'Delete')}</div></li>`;
}

function render() {
  const subs = withNext(db);
  const order = {
    date: (a, b) => a.next.localeCompare(b.next),
    price: (a, b) => monthlyCost(b) - monthlyCost(a),
    name: (a, b) => a.name.localeCompare(b.name),
  }[sort];

  $('summary').hidden = !subs.length;
  $('sorts').hidden = !subs.length;
  $('count').textContent = subs.length ? `${subs.length}` : '';
  $('sorts').innerHTML = SORTS.map(
    ([key, label]) => `<button class="${key === sort ? 'on' : ''}" data-act="sort" data-id="${key}">${label}</button>`,
  ).join('');
  if (subs.length) {
    renderSummary(subs);
    renderReminders(subs);
  } else {
    $('reminders').hidden = true;
  }
  $('list').innerHTML = subs.length
    ? subs.sort(order).map(row).join('')
    : `<li class="empty">${EMPTY_ART}<h2>No subscriptions yet</h2><p>Add the ones you pay for, and see what they cost every month and year.</p>
        <button class="btn primary" data-act="new">${icon('plus')}Add subscription</button></li>`;
}