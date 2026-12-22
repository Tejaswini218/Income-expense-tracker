const $ = id => document.getElementById(id);
const KEY = 'passbook';
let items = [], editing = null, canSave = true;
try { items = JSON.parse(localStorage.getItem(KEY)) || []; }
catch { canSave = false; $('status').textContent = 'Saved data could not be read. New entries will not be saved.'; }

const today = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
$('date').value = today;
$('month').value = today.slice(0, 7);
const money = n => n.toLocaleString('en-IN', { style: 'currency', currency: 'INR' });

function save() {
  if (!canSave) return;
  try { localStorage.setItem(KEY, JSON.stringify(items)); }
  catch { $('status').textContent = 'Could not save. Export a CSV to keep your data.'; }
}

function row(text, amount, cls) {
  const li = document.createElement('li');
  const s = document.createElement('span'), b = document.createElement('b');
  s.textContent = text;
  b.textContent = money(amount);
  b.className = cls;
  li.append(s, b);
  return li;
}

function button(label, fn) {
  const b = document.createElement('button');
  b.textContent = label;
  b.onclick = fn;
  return b;
}

function reset() {
  editing = null;
  $('amount').value = $('category').value = $('note').value = '';
  $('save').textContent = 'Add entry';
}

function render() {
  const shown = items.filter(i => i.date.startsWith($('month').value))
    .sort((a, b) => b.date.localeCompare(a.date));
  const totals = { income: 0, expense: 0 }, cats = {};
  $('list').replaceChildren();
  for (const i of shown) {
    totals[i.type] += i.amount;
    if (i.type === 'expense') cats[i.category] = (cats[i.category] || 0) + i.amount;
    const li = row(`${i.date}, ${i.category}${i.note ? ' (' + i.note + ')' : ''}`, i.amount, i.type === 'income' ? 'in' : 'out');
    li.append(
      button('Edit', () => {
        editing = i.id;
        for (const k of ['type', 'amount', 'category', 'date', 'note']) $(k).value = i[k];
        $('save').textContent = 'Save changes';
        $('amount').focus();
      }),
      button('Delete', e => {
        const b = e.target;
        if (b.textContent === 'Delete') { b.textContent = 'Confirm'; return; }
        items = items.filter(x => x.id !== i.id);
        if (editing === i.id) reset();
        save(); render();
      }));
    $('list').append(li);
  }
  if (!shown.length) $('list').textContent = 'No entries this month. Add one above.';
  $('cats').replaceChildren(...Object.entries(cats).sort((a, b) => b[1] - a[1]).map(([c, n]) => row(c, n, 'out')));
  $('income').textContent = money(totals.income);
  $('expense').textContent = money(totals.expense);
  $('balance').textContent = money(totals.income - totals.expense);
}

$('form').onsubmit = e => {
  e.preventDefault();
  const item = { id: editing || Date.now(), type: $('type').value, amount: Number($('amount').value),
    category: $('category').value.trim(), date: $('date').value, note: $('note').value.trim() };
  items = items.filter(x => x.id !== item.id).concat(item);
  $('month').value = item.date.slice(0, 7);
  reset(); save(); render();
};

$('month').onchange = render;

$('export').onclick = () => {
  const q = v => {
    let s = String(v);
    if (/^[=+\-@]/.test(s)) s = "'" + s;
    return `"${s.replace(/"/g, '""')}"`;
  };
  const rows = [['Date', 'Type', 'Category', 'Amount', 'Note'], ...items.map(i => [i.date, i.type, i.category, i.amount, i.note])];
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['\ufeff' + rows.map(r => r.map(q).join(',')).join('\n')], { type: 'text/csv' }));
  a.download = 'passbook.csv';
  a.click();
};
render();
