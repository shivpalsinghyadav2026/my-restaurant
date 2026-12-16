import { useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { FieldError, RequiredMark, SectionHeading, SimpleTable, SummaryTile } from '../shared/AdminModulePrimitives';
import { confirmAction } from '../../services/confirmation';
import { currency } from '../../store/PosStore';

const initialExpenses = [
  { id: 'EXP-511', description: 'Coffee beans purchase', category: 'Raw material', date: 'Today', amount: 4800 },
  { id: 'EXP-510', description: 'Dairy and produce', category: 'Inventory', date: 'Today', amount: 2350 },
  { id: 'EXP-509', description: 'Packaging supplies', category: 'Operations', date: 'Yesterday', amount: 1160 },
  { id: 'EXP-508', description: 'Equipment maintenance', category: 'Maintenance', date: 'Yesterday', amount: 1900 },
];

const emptyExpense = { description: '', category: 'Raw material', date: 'Today', amount: '' };

const ExpensesModule = () => {
  const [expenses, setExpenses] = useState(initialExpenses);
  const [form, setForm] = useState(emptyExpense);
  const [editingId, setEditingId] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState('');

  const [filter, setFilter] = useState('All');
  const shown = expenses.filter((e) => filter === 'All' || e.category === filter);

  const exportCsv = () => {
    const cell = (v) => `"${String(v).replace(/^[=+\-@]/, "'$&").replaceAll('"', '""')}"`;
    const rows = [['Description', 'Category', 'Date', 'Amount'], ...shown.map((e) => [e.description, e.category, e.date, e.amount])];
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([rows.map((r) => r.map(cell).join(',')).join('\n')], { type: 'text/csv' }));
    link.download = 'expenses.csv';
    link.click();
    URL.revokeObjectURL(link.href);
  };

  const save = () => {
    if (!form.description.trim() || !form.category || !form.date.trim() || !form.amount) {
      setError('Please complete all required fields.');
      return;
    }
    if (editingId) {
      setExpenses((current) => current.map((expense) => expense.id === editingId
        ? { ...expense, ...form, amount: Number(form.amount) }
        : expense));
    } else {
      const nextNumber = 512 + expenses.length;
      setExpenses((current) => [{ id: `EXP-${nextNumber}`, ...form, amount: Number(form.amount) }, ...current]);
    }
    setForm(emptyExpense);
    setEditingId('');
    setShowForm(false);
    setError('');
  };

  const edit = (expense) => {
    setEditingId(expense.id);
    setForm({ description: expense.description, category: expense.category, date: expense.date, amount: expense.amount });
    setShowForm(true);
  };

  const remove = async (id) => {
    const confirmed = await confirmAction('Delete this expense entry?', {
      title: 'Delete expense?',
      confirmLabel: 'Delete',
    });
    if (confirmed) setExpenses((current) => current.filter((expense) => expense.id !== id));
  };

  const total = expenses.reduce((sum, expense) => sum + expense.amount, 0);

  return (
    <section>
      <SectionHeading
        title="Expenses & purchases"
        description="Track operating costs and supplier purchases in one view."
        action={
          <button type="button" onClick={() => { setEditingId(''); setForm(emptyExpense); setShowForm(true); }} className="inline-flex items-center gap-2 rounded-xl bg-orange-600 px-4 py-2.5 text-sm font-semibold text-white">
            <Plus size={16} /> Add expense
          </button>
        }
      />
      <div className="mb-5 grid gap-4 sm:grid-cols-3">
        <SummaryTile label="Recorded entries" value={currency(total)} tone="orange" />
        <SummaryTile label="Purchase entries" value={expenses.length} tone="blue" />
        <SummaryTile label="Awaiting review" value="2" tone="amber" />
      </div>
      {showForm && (
        <div className="mb-5 grid gap-3 rounded-2xl border border-orange-200 bg-orange-50 p-4 sm:grid-cols-2 lg:grid-cols-5">
          <label className="text-xs font-semibold text-stone-500">Description<RequiredMark />
            <input required value={form.description} onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))} placeholder="Description" className="mt-1.5 w-full rounded-xl border border-stone-200 px-3 py-2.5 text-sm" />
          </label>
          <label className="text-xs font-semibold text-stone-500">Category<RequiredMark />
            <select required value={form.category} onChange={(event) => setForm((current) => ({ ...current, category: event.target.value }))} className="mt-1.5 w-full rounded-xl border border-stone-200 px-3 py-2.5 text-sm">
              {['Raw material', 'Inventory', 'Operations', 'Maintenance', 'Utilities'].map((category) => <option key={category}>{category}</option>)}
            </select>
          </label>
          <label className="text-xs font-semibold text-stone-500">Date<RequiredMark />
            <input required value={form.date} onChange={(event) => setForm((current) => ({ ...current, date: event.target.value }))} placeholder="Date" className="mt-1.5 w-full rounded-xl border border-stone-200 px-3 py-2.5 text-sm" />
          </label>
          <label className="text-xs font-semibold text-stone-500">Amount (NPR)<RequiredMark />
            <input required type="number" min="1" value={form.amount} onChange={(event) => setForm((current) => ({ ...current, amount: event.target.value }))} placeholder="Amount" className="mt-1.5 w-full rounded-xl border border-stone-200 px-3 py-2.5 text-sm" />
          </label>
          <div className="flex gap-2">
            <button type="button" onClick={save} className="flex-1 rounded-xl bg-[#17110d] px-3 py-2.5 text-sm font-semibold text-white">{editingId ? 'Update' : 'Add'}</button>
            <button type="button" onClick={() => setShowForm(false)} className="rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-sm">Cancel</button>
          </div>
          <div className="sm:col-span-2 lg:col-span-5"><FieldError message={error} /></div>
        </div>
      )}
      <div className="mb-3 flex flex-wrap items-center gap-2 text-sm">
        <select aria-label="Filter by category" value={filter} onChange={(e) => setFilter(e.target.value)} className="rounded-lg border border-stone-200 bg-white px-3 py-2">
          {['All', 'Raw material', 'Inventory', 'Operations', 'Maintenance', 'Utilities'].map((c) => <option key={c}>{c}</option>)}
        </select>
        <button type="button" onClick={exportCsv} className="rounded-lg bg-stone-900 px-4 py-2 font-semibold text-white">Export CSV</button>
        <span className="text-stone-500">Filtered total: {currency(shown.reduce((s, e) => s + e.amount, 0))}</span>
      </div>
      <SimpleTable
        columns={['Reference', 'Description', 'Category', 'Date', 'Amount', 'Actions']}
        rows={shown.map((expense) => ({
          id: expense.id,
          cells: [
            <strong key="id">{expense.id}</strong>,
            expense.description,
            expense.category,
            expense.date,
            <strong key="amount">{currency(expense.amount)}</strong>,
            <span key="actions" className="flex gap-2">
              <button type="button" aria-label={`Edit ${expense.id}`} onClick={() => edit(expense)} className="rounded-lg border border-stone-200 p-2 text-blue-700"><Pencil size={15} /></button>
              <button type="button" aria-label={`Delete ${expense.id}`} onClick={() => remove(expense.id)} className="rounded-lg border border-red-200 p-2 text-red-600"><Trash2 size={15} /></button>
            </span>,
          ],
        }))}
      />
    </section>
  );
};

export default ExpensesModule;
