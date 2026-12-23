const KEY = 'sub-tracker';
const CYCLES = ['Monthly', 'Yearly'];
const REMINDERS = [
  [1, '1 day before'],
  [3, '3 days before'],
  [7, '7 days before'],
];

const $ = (id) => document.getElementById(id);
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const uid = () => Math.random().toString(36).slice(2, 9);
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const startOfToday = () => new Date(new Date().setHours(0, 0, 0, 0));
const isoDate = (d) => d.toLocaleDateString('en-CA');
const fmtDate = (iso) => new Date(iso + 'T00:00').toLocaleDateString('en', { dateStyle: 'medium' });
const daysUntil = (iso) => Math.round((new Date(iso + 'T00:00') - startOfToday()) / 864e5);

const wholePeso = new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP', maximumFractionDigits: 0 });
const exactPeso = new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' });
const peso = (n) => (Number.isInteger(Math.round(n * 100) / 100) ? wholePeso : exactPeso).format(n);

let db;
try {
  const saved = JSON.parse(localStorage.getItem(KEY));
  db = Array.isArray(saved) ? saved : [];
} catch {
  db = [];
}

const find = (id) => db.find((s) => s.id === id);
const monthlyCost = (s) => (s.cycle === 'Yearly' ? s.price / 12 : s.price);
const yearlyCost = (s) => (s.cycle === 'Yearly' ? s.price : s.price * 12);

function occurrence(s, k) {
  const [y, m, d] = s.date.split('-').map(Number);
  const months = s.cycle === 'Yearly' ? k * 12 : k;
  const lastDay = new Date(y, m - 1 + months + 1, 0).getDate();
  return new Date(y, m - 1 + months, Math.min(d, lastDay));
}

function nextCharge(s) {
  let k = 0;
  while (occurrence(s, k) < startOfToday()) k++;
  return isoDate(occurrence(s, k));
}

const hue = (name) => [...name].reduce((sum, c) => sum + c.charCodeAt(0) * 7, 0) % 360;

function save() {
  localStorage.setItem(KEY, JSON.stringify(db));
  render();
}