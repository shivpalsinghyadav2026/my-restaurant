import { useState } from 'react';
import { PackageCheck, Pencil, Plus, Trash2 } from 'lucide-react';
import { DemoNotice, FieldError, RequiredMark, SectionHeading, StatusBadge } from '../shared/AdminModulePrimitives';
import { confirmAction } from '../../services/confirmation';

const initialInventory = [
  { id: 1, name: 'Arabica coffee beans', category: 'Beverage', quantity: '2.4 kg', status: 'Low stock' },
  { id: 2, name: 'Whole milk', category: 'Dairy', quantity: '8 L', status: 'Reorder soon' },
  { id: 3, name: 'Pizza flour', category: 'Raw material', quantity: '14 kg', status: 'In stock' },
  { id: 4, name: 'Tomatoes', category: 'Produce', quantity: '5 kg', status: 'In stock' },
];

const emptyItem = { name: '', category: 'Raw material', quantity: '', status: 'In stock' };

const InventoryModule = () => {
  const [inventory, setInventory] = useState(initialInventory);
  const [notice, setNotice] = useState('');
  const [form, setForm] = useState(emptyItem);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState('');
  const restock = (name) => {
    setInventory((current) => current.map((item) => (
      item.name === name ? { ...item, quantity: 'Restocked', status: 'In stock' } : item
    )));
    setNotice('Stock status updated in this demo view only.');
  };
  const save = () => {
    if (!form.name.trim() || !form.quantity.trim() || !form.category || !form.status) {
      setError('Please complete all required fields.');
      return;
    }
    if (editingId !== null) {
      setInventory((current) => current.map((item) => item.id === editingId ? { ...item, ...form } : item));
    } else {
      setInventory((current) => [...current, { id: Date.now(), ...form }]);
    }
    setForm(emptyItem);
    setEditingId(null);
    setShowForm(false);
    setError('');
  };
  const edit = (item) => {
    setEditingId(item.id);
    setForm({ name: item.name, category: item.category, quantity: item.quantity, status: item.status });
    setShowForm(true);
  };
  const remove = async (item) => {
    const confirmed = await confirmAction(`Delete ${item.name}?`, {
      title: 'Delete inventory item?',
      confirmLabel: 'Delete',
    });
    if (confirmed) setInventory((current) => current.filter((entry) => entry.id !== item.id));
  };

  return (
    <section>
      <SectionHeading
        title="Inventory & raw material"
        description="Keep an eye on ingredients and sample reorder levels."
        action={<button type="button" onClick={() => { setEditingId(null); setForm(emptyItem); setShowForm(true); }} className="inline-flex items-center gap-2 rounded-xl bg-orange-600 px-4 py-2.5 text-sm font-semibold text-white"><Plus size={16} /> Add item</button>}
      />
      {notice && <DemoNotice message={notice} />}
      {showForm && (
        <div className="mb-5 grid gap-3 rounded-2xl border border-orange-200 bg-orange-50 p-4 sm:grid-cols-2 lg:grid-cols-5">
          <label className="text-xs font-semibold text-stone-500">Item name<RequiredMark />
            <input required value={form.name} onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))} placeholder="Item name" className="mt-1.5 w-full rounded-xl border border-stone-200 px-3 py-2.5 text-sm" />
          </label>
          <label className="text-xs font-semibold text-stone-500">Category<RequiredMark />
            <select required value={form.category} onChange={(event) => setForm((current) => ({ ...current, category: event.target.value }))} className="mt-1.5 w-full rounded-xl border border-stone-200 px-3 py-2.5 text-sm">
              {['Raw material', 'Beverage', 'Dairy', 'Produce', 'Packaging'].map((category) => <option key={category}>{category}</option>)}
            </select>
          </label>
          <label className="text-xs font-semibold text-stone-500">Quantity<RequiredMark />
            <input required value={form.quantity} onChange={(event) => setForm((current) => ({ ...current, quantity: event.target.value }))} placeholder="Quantity (e.g. 5 kg)" className="mt-1.5 w-full rounded-xl border border-stone-200 px-3 py-2.5 text-sm" />
          </label>
          <label className="text-xs font-semibold text-stone-500">Stock status<RequiredMark />
            <select required value={form.status} onChange={(event) => setForm((current) => ({ ...current, status: event.target.value }))} className="mt-1.5 w-full rounded-xl border border-stone-200 px-3 py-2.5 text-sm">
              {['In stock', 'Low stock', 'Reorder soon'].map((status) => <option key={status}>{status}</option>)}
            </select>
          </label>
          <div className="flex gap-2">
            <button type="button" onClick={save} className="flex-1 rounded-xl bg-[#17110d] px-3 py-2.5 text-sm font-semibold text-white">{editingId !== null ? 'Update' : 'Add'}</button>
            <button type="button" onClick={() => setShowForm(false)} className="rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-sm">Cancel</button>
          </div>
          <div className="sm:col-span-2 lg:col-span-5"><FieldError message={error} /></div>
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {inventory.map((item) => (
          <article key={item.id} className="rounded-2xl border border-stone-200 bg-white p-5">
            <div className="flex items-start justify-between gap-3">
              <span className="rounded-lg bg-orange-50 p-2 text-orange-700"><PackageCheck size={19} /></span>
              <StatusBadge status={item.status} />
            </div>
            <h3 className="mt-4 font-semibold text-stone-900">{item.name}</h3>
            <p className="mt-1 text-xs text-stone-500">{item.category}</p>
            <p className="mt-4 text-2xl font-bold text-stone-900">{item.quantity}</p>
            <div className="mt-4 flex items-center justify-between gap-2">
              {item.status !== 'In stock' ? (
                <button type="button" onClick={() => restock(item.name)} className="text-sm font-semibold text-orange-700 hover:text-orange-900">Mark restocked</button>
              ) : <span />}
              <span className="flex gap-1">
                <button type="button" aria-label={`Edit ${item.name}`} onClick={() => edit(item)} className="rounded-lg border border-stone-200 p-2 text-blue-700"><Pencil size={15} /></button>
                <button type="button" aria-label={`Delete ${item.name}`} onClick={() => remove(item)} className="rounded-lg border border-red-200 p-2 text-red-600"><Trash2 size={15} /></button>
              </span>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
};

export default InventoryModule;
