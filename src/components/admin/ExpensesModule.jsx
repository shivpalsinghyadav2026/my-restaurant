import { useCallback, useEffect, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { FieldError, RequiredMark, SectionHeading, SimpleTable, SummaryTile } from '../shared/AdminModulePrimitives';
import { confirmAction } from '../../services/confirmation';
import api, { errorMessage } from '../../services/api';

const emptyExpense = { title: '', type: 'EXPENSE', category: 'Raw material', date: new Date().toISOString().slice(0, 10), amount: '', paymentMode: 'cash', vendor: '', note: '', linkedMaterialId: '', purchaseQuantity: '' };
const categories = ['Rent', 'Salary', 'Electricity', 'Maintenance', 'Raw material', 'Inventory', 'Operations', 'Utilities', 'Other'];

const ExpensesModule = () => {
  const [expenses, setExpenses] = useState([]);
  const [summary, setSummary] = useState(null);
  const [materials, setMaterials] = useState([]);
  const [form, setForm] = useState(emptyExpense);
  const [editingId, setEditingId] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState('');
  const [filter, setFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [total, setTotal] = useState(0);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const [list, totals, inventory] = await Promise.all([
        api.get('/expenses', { params: { category: filter === 'All' ? undefined : filter, search: search || undefined, from: from || undefined, to: to || undefined, page, limit } }),
        api.get('/expenses/summary'),
        api.get('/inventory/materials'),
      ]);
      setExpenses(list.data.expenses || []); setTotal(list.data.total || 0); setSummary(totals.data.summary); setMaterials(inventory.data.materials || []);
    } catch (err) { setError(errorMessage(err)); } finally { setLoading(false); }
  }, [filter, search, from, to, page, limit]);
  useEffect(() => { load(); }, [load]);

  const save = async () => {
    if (!form.title.trim() || !form.category || !form.date || !form.amount) { setError('Please complete all required fields.'); return; }
    setError('');
    try {
      const payload = { ...form, amount: Number(form.amount), purchaseQuantity: Number(form.purchaseQuantity || 0), linkedMaterialId: form.linkedMaterialId || null };
      if (editingId) await api.put(`/expenses/${editingId}`, payload);
      else await api.post('/expenses', payload);
      setNotice(editingId ? 'Expense updated.' : 'Expense added.');
      setShowForm(false); setEditingId(''); setForm(emptyExpense); await load();
    } catch (err) { setError(errorMessage(err)); }
  };
  const edit = (expense) => {
    setEditingId(expense.id); setForm({ ...emptyExpense, title: expense.title, type: expense.type, category: expense.category, date: expense.date?.slice(0,10), amount: expense.amount, paymentMode: expense.paymentMode, vendor: expense.vendor || '', note: expense.note || '' }); setShowForm(true);
  };
  const remove = async (id) => {
    if (!await confirmAction('Delete this expense entry?', { title: 'Delete expense?', confirmLabel: 'Delete' })) return;
    try { await api.delete(`/expenses/${id}`); setNotice('Expense deleted.'); await load(); } catch (err) { setError(errorMessage(err)); }
  };
  const currency = (n) => `NPR ${Number(n || 0).toLocaleString('en-NP')}`;
  const shown = expenses;

  return (
    <section>
      <SectionHeading title="Expenses & purchases" description="Track operating costs and supplier purchases in one view." action={<button type="button" onClick={() => { setEditingId(''); setForm(emptyExpense); setShowForm(true); }} className="inline-flex items-center gap-2 rounded-xl bg-orange-600 px-4 py-2.5 text-sm font-semibold text-white"><Plus size={16} /> Add expense</button>} />
      {notice && <p role="status" className="mb-4 rounded-xl bg-green-50 px-4 py-3 text-sm text-green-700">{notice}</p>}
      {error && <p role="alert" className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      <div className="mb-5 grid gap-4 sm:grid-cols-3">
        <SummaryTile label="Recorded entries" value={currency(summary?.total || 0)} tone="orange" />
        <SummaryTile label="Purchase entries" value={shown.filter((e) => e.type === 'PURCHASE').length} tone="blue" />
        <SummaryTile label="Entries" value={summary?.count || 0} tone="amber" />
      </div>
      {showForm && (
        <div className="mb-5 grid gap-3 rounded-2xl border border-orange-200 bg-orange-50 p-4 sm:grid-cols-2 lg:grid-cols-5">
          <label className="text-xs font-semibold text-stone-500">Description<RequiredMark /><input required value={form.title} onChange={(e) => setForm((c) => ({ ...c, title: e.target.value }))} className="mt-1.5 w-full rounded-xl border border-stone-200 px-3 py-2.5 text-sm" /></label>
          <label className="text-xs font-semibold text-stone-500">Type<select value={form.type} onChange={(e) => setForm((c) => ({ ...c, type: e.target.value }))} className="mt-1.5 w-full rounded-xl border border-stone-200 px-3 py-2.5 text-sm"><option value="EXPENSE">EXPENSE</option><option value="PURCHASE">PURCHASE</option></select></label>
          <label className="text-xs font-semibold text-stone-500">Category<RequiredMark /><select value={form.category} onChange={(e) => setForm((c) => ({ ...c, category: e.target.value }))} className="mt-1.5 w-full rounded-xl border border-stone-200 px-3 py-2.5 text-sm">{categories.map((c) => <option key={c}>{c}</option>)}</select></label>
          <label className="text-xs font-semibold text-stone-500">Date<RequiredMark /><input type="date" required value={form.date} onChange={(e) => setForm((c) => ({ ...c, date: e.target.value }))} className="mt-1.5 w-full rounded-xl border border-stone-200 px-3 py-2.5 text-sm" /></label>
          <label className="text-xs font-semibold text-stone-500">Amount (NPR)<RequiredMark /><input required type="number" min="0.01" value={form.amount} onChange={(e) => setForm((c) => ({ ...c, amount: e.target.value }))} className="mt-1.5 w-full rounded-xl border border-stone-200 px-3 py-2.5 text-sm" /></label>
          <label className="text-xs font-semibold text-stone-500">Payment mode<select value={form.paymentMode} onChange={(e) => setForm((c) => ({ ...c, paymentMode: e.target.value }))} className="mt-1.5 w-full rounded-xl border border-stone-200 px-3 py-2.5 text-sm">{['cash','UPI','card','bank'].map((m) => <option key={m}>{m}</option>)}</select></label>
          <label className="text-xs font-semibold text-stone-500">Vendor<input value={form.vendor} onChange={(e) => setForm((c) => ({ ...c, vendor: e.target.value }))} className="mt-1.5 w-full rounded-xl border border-stone-200 px-3 py-2.5 text-sm" /></label>
          {form.type === 'PURCHASE' && <><label className="text-xs font-semibold text-stone-500">Linked material<select value={form.linkedMaterialId} onChange={(e) => setForm((c) => ({ ...c, linkedMaterialId: e.target.value }))} className="mt-1.5 w-full rounded-xl border border-stone-200 px-3 py-2.5 text-sm"><option value="">None</option>{materials.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</select></label><label className="text-xs font-semibold text-stone-500">Purchase quantity<input type="number" min="0" value={form.purchaseQuantity} onChange={(e) => setForm((c) => ({ ...c, purchaseQuantity: e.target.value }))} className="mt-1.5 w-full rounded-xl border border-stone-200 px-3 py-2.5 text-sm" /></label></>}
          <label className="text-xs font-semibold text-stone-500">Note<input value={form.note} onChange={(e) => setForm((c) => ({ ...c, note: e.target.value }))} className="mt-1.5 w-full rounded-xl border border-stone-200 px-3 py-2.5 text-sm" /></label>
          <div className="flex gap-2"><button type="button" onClick={save} className="flex-1 rounded-xl bg-[#17110d] px-3 py-2.5 text-sm font-semibold text-white">{editingId ? 'Update' : 'Add'}</button><button type="button" onClick={() => setShowForm(false)} className="rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-sm">Cancel</button></div>
          <div className="sm:col-span-2 lg:col-span-5"><FieldError message={error} /></div>
        </div>
      )}
      <div className="mb-3 flex flex-wrap items-center gap-2 text-sm">
        <input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Search expenses" className="rounded-lg border border-stone-200 px-3 py-2" />
        <select aria-label="Filter by category" value={filter} onChange={(e) => { setFilter(e.target.value); setPage(1); }} className="rounded-lg border border-stone-200 bg-white px-3 py-2">{['All', ...categories].map((c) => <option key={c}>{c}</option>)}</select>
        <label className="text-xs text-stone-500">From <input type="date" value={from} onChange={(e) => { setFrom(e.target.value); setPage(1); }} className="ml-1 rounded-lg border px-2 py-2" /></label>
        <label className="text-xs text-stone-500">To <input type="date" value={to} onChange={(e) => { setTo(e.target.value); setPage(1); }} className="ml-1 rounded-lg border px-2 py-2" /></label>
        <select aria-label="Rows per page" value={limit} onChange={(e) => { setLimit(Number(e.target.value)); setPage(1); }} className="rounded-lg border bg-white px-2 py-2">{[20, 50, 100].map((size) => <option key={size} value={size}>{size} per page</option>)}</select>
      </div>
      {loading ? <p role="status" className="p-8 text-center text-sm text-stone-500">Loading expenses...</p> : shown.length === 0 ? <p className="rounded-xl border border-dashed p-8 text-center text-sm text-stone-500">No expenses found.</p> :
        <SimpleTable columns={['Reference', 'Description', 'Category', 'Date', 'Amount', 'Actions']} rows={shown.map((expense) => ({ id: expense.id, cells: [<strong key="id">{expense.id}</strong>, expense.title, expense.category, new Date(expense.date).toLocaleDateString(), <strong key="amount">{currency(expense.amount)}</strong>, <span key="actions" className="flex gap-2"><button type="button" onClick={() => edit(expense)} className="rounded-lg border border-stone-200 p-2 text-blue-700"><Pencil size={15} /></button><button type="button" onClick={() => remove(expense.id)} className="rounded-lg border border-red-200 p-2 text-red-600"><Trash2 size={15} /></button></span>] }))} />
      }
      {total > limit && <div className="mt-3 flex items-center justify-between text-xs"><button type="button" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="rounded-lg border px-3 py-2 disabled:opacity-40">Previous</button><span>Page {page} · {total} entries</span><button type="button" disabled={page * limit >= total} onClick={() => setPage((p) => p + 1)} className="rounded-lg border px-3 py-2 disabled:opacity-40">Next</button></div>}
    </section>
  );
};
export default ExpensesModule;
