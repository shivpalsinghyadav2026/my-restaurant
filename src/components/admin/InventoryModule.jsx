import { useCallback, useEffect, useMemo, useState } from 'react';
import { PackageCheck, Pencil, Plus, Trash2 } from 'lucide-react';
import { FieldError, RequiredMark, SectionHeading, StatusBadge, SummaryTile } from '../shared/AdminModulePrimitives';
import { confirmAction } from '../../services/confirmation';
import api, { errorMessage } from '../../services/api';
import { formatCurrency as currency } from '../../store/PosStore';

const emptyItem = {
  name: '',
  category: 'Raw material',
  unit: 'kg',
  openingStock: '',
  minStock: '',
  costPerUnit: '',
  supplier: '',
  status: 'Active',
};

const emptyAction = { materialId: '', quantity: '', stockCount: '', unitCost: '', supplier: '', reason: '', note: '' };
const units = ['kg', 'g', 'l', 'ml', 'pcs', 'box', 'packet'];
const categories = ['Raw material', 'Beverage', 'Dairy', 'Produce', 'Packaging'];

const InventoryModule = () => {
  const [materials, setMaterials] = useState([]);
  const [summary, setSummary] = useState(null);
  const [history, setHistory] = useState([]);
  const [historyMeta, setHistoryMeta] = useState({ page: 1, limit: 20, total: 0 });
  const [lowStock, setLowStock] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [form, setForm] = useState(emptyItem);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [action, setAction] = useState('');
  const [actionForm, setActionForm] = useState(emptyAction);
  const [tab, setTab] = useState('materials');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [historyFilters, setHistoryFilters] = useState({ materialId: '', type: '', from: '', to: '' });
  const [historyLimit, setHistoryLimit] = useState(20);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [materialsResult, summaryResult, lowStockResult] = await Promise.all([
        api.get('/inventory/materials', { params: { search: search || undefined, category: category || undefined } }),
        api.get('/inventory/summary'),
        api.get('/inventory/low-stock'),
      ]);
      setMaterials(materialsResult.data.materials || []);
      setSummary(summaryResult.data.summary);
      setLowStock(lowStockResult.data.materials || []);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [search, category]);

  const loadHistory = useCallback(async (page = 1) => {
    try {
      const params = { page, limit: historyLimit, ...Object.fromEntries(Object.entries(historyFilters).filter(([, value]) => value)) };
      const { data } = await api.get('/inventory/history', { params });
      setHistory(data.entries || []);
      setHistoryMeta({ page: data.page, limit: data.limit, total: data.total });
    } catch (err) {
      setError(errorMessage(err));
    }
  }, [historyFilters, historyLimit]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { if (tab === 'history') loadHistory(1); }, [tab, loadHistory]);

  const save = async () => {
    if (!form.name.trim() || !form.category || !form.unit || form.minStock === '' || form.costPerUnit === '') {
      setError('Please complete all required fields.');
      return;
    }
    setError('');
    try {
      if (editingId) {
        await api.put(`/inventory/materials/${editingId}`, {
          name: form.name, category: form.category, unit: form.unit, minStock: Number(form.minStock),
          costPerUnit: Number(form.costPerUnit), supplier: form.supplier, status: form.status,
        });
        setNotice('Material updated.');
      } else {
        await api.post('/inventory/materials', { ...form, openingStock: Number(form.openingStock || 0), minStock: Number(form.minStock), costPerUnit: Number(form.costPerUnit) });
        setNotice('Material added.');
      }
      setShowForm(false);
      setEditingId(null);
      setForm(emptyItem);
      await load();
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const edit = (item) => {
    setEditingId(item.id);
    setForm({
      name: item.name, category: item.category, unit: item.unit, openingStock: '',
      minStock: item.minStock, costPerUnit: item.costPerUnit, supplier: item.supplier || '', status: item.status,
    });
    setShowForm(true);
  };

  const remove = async (item) => {
    const confirmed = await confirmAction(`Delete ${item.name}?`, { title: 'Delete inventory item?', confirmLabel: 'Delete' });
    if (!confirmed) return;
    try {
      await api.delete(`/inventory/materials/${item.id}`);
      setNotice('Material deleted.');
      await load();
    } catch (err) {
      setError(errorMessage(err));
      await load();
    }
  };

  const runAction = async () => {
    if (!actionForm.materialId) {
      setError('Please select a material.');
      return;
    }
    setError('');
    try {
      const endpoints = { 'Stock in': '/inventory/stock-in', 'Stock out': '/inventory/stock-out', Adjust: '/inventory/adjust', Wastage: '/inventory/wastage' };
      const payload = action === 'Adjust'
        ? { materialId: actionForm.materialId, stockCount: Number(actionForm.stockCount), note: actionForm.note }
        : action === 'Stock in'
          ? { materialId: actionForm.materialId, quantity: Number(actionForm.quantity), unitCost: Number(actionForm.unitCost), supplier: actionForm.supplier, note: actionForm.note }
          : { materialId: actionForm.materialId, quantity: Number(actionForm.quantity), reason: actionForm.reason, note: actionForm.note };
      await api.post(endpoints[action], payload);
      setNotice(`${action} saved.`);
      setAction('');
      setActionForm(emptyAction);
      await load();
      if (tab === 'history') await loadHistory(historyMeta.page);
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const statusFor = (item) => item.currentStock <= 0 ? 'Out of stock' : item.currentStock <= item.minStock ? 'Low stock' : 'In stock';
  const stockValue = useMemo(() => summary?.totalStockValue || 0, [summary]);

  return (
    <section>
      <SectionHeading
        title="Inventory & raw material"
        description="Keep an eye on ingredients and reorder levels."
        action={<button type="button" onClick={() => { setEditingId(null); setForm(emptyItem); setShowForm(true); }} className="inline-flex items-center gap-2 rounded-xl bg-orange-600 px-4 py-2.5 text-sm font-semibold text-white"><Plus size={16} /> Add item</button>}
      />
      {notice && <p role="status" className="mb-5 rounded-xl border border-green-100 bg-green-50 px-4 py-3 text-sm text-green-700">{notice}</p>}
      {error && <p role="alert" className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      {summary && (
        <div className="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <SummaryTile label="Total items" value={summary.totalMaterials} tone="blue" />
          <SummaryTile label="Stock value" value={currency(stockValue)} tone="orange" />
          <SummaryTile label="Low stock" value={summary.lowStockCount} tone="amber" />
          <SummaryTile label="Out of stock" value={summary.outOfStockCount} tone="green" />
        </div>
      )}
      {showForm && (
        <div className="mb-5 grid gap-3 rounded-2xl border border-orange-200 bg-orange-50 p-4 sm:grid-cols-2 lg:grid-cols-5">
          <label className="text-xs font-semibold text-stone-500">Item name<RequiredMark /><input required value={form.name} onChange={(e) => setForm((c) => ({ ...c, name: e.target.value }))} className="mt-1.5 w-full rounded-xl border border-stone-200 px-3 py-2.5 text-sm" /></label>
          <label className="text-xs font-semibold text-stone-500">Category<RequiredMark /><select value={form.category} onChange={(e) => setForm((c) => ({ ...c, category: e.target.value }))} className="mt-1.5 w-full rounded-xl border border-stone-200 px-3 py-2.5 text-sm">{categories.map((value) => <option key={value}>{value}</option>)}</select></label>
          <label className="text-xs font-semibold text-stone-500">Unit<RequiredMark /><select value={form.unit} onChange={(e) => setForm((c) => ({ ...c, unit: e.target.value }))} className="mt-1.5 w-full rounded-xl border border-stone-200 px-3 py-2.5 text-sm">{units.map((value) => <option key={value}>{value}</option>)}</select></label>
          <label className="text-xs font-semibold text-stone-500">{editingId ? 'Opening stock (locked)' : 'Opening stock'}<input disabled={Boolean(editingId)} type="number" min="0" value={form.openingStock} onChange={(e) => setForm((c) => ({ ...c, openingStock: e.target.value }))} className="mt-1.5 w-full rounded-xl border border-stone-200 px-3 py-2.5 text-sm disabled:bg-stone-100" /></label>
          <label className="text-xs font-semibold text-stone-500">Minimum stock<RequiredMark /><input required type="number" min="0" value={form.minStock} onChange={(e) => setForm((c) => ({ ...c, minStock: e.target.value }))} className="mt-1.5 w-full rounded-xl border border-stone-200 px-3 py-2.5 text-sm" /></label>
          <label className="text-xs font-semibold text-stone-500">Cost per unit<RequiredMark /><input required type="number" min="0" value={form.costPerUnit} onChange={(e) => setForm((c) => ({ ...c, costPerUnit: e.target.value }))} className="mt-1.5 w-full rounded-xl border border-stone-200 px-3 py-2.5 text-sm" /></label>
          <label className="text-xs font-semibold text-stone-500">Supplier<input value={form.supplier} onChange={(e) => setForm((c) => ({ ...c, supplier: e.target.value }))} className="mt-1.5 w-full rounded-xl border border-stone-200 px-3 py-2.5 text-sm" /></label>
          {editingId && <label className="text-xs font-semibold text-stone-500">Status<select value={form.status} onChange={(e) => setForm((c) => ({ ...c, status: e.target.value }))} className="mt-1.5 w-full rounded-xl border border-stone-200 px-3 py-2.5 text-sm"><option>Active</option><option>Inactive</option></select></label>}
          <div className="flex gap-2"><button type="button" onClick={save} className="flex-1 rounded-xl bg-[#17110d] px-3 py-2.5 text-sm font-semibold text-white">{editingId ? 'Update' : 'Add'}</button><button type="button" onClick={() => setShowForm(false)} className="rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-sm">Cancel</button></div>
          <div className="sm:col-span-2 lg:col-span-5"><FieldError message={error} /></div>
        </div>
      )}
      <div className="mb-4 flex flex-wrap gap-2">
        {['materials', 'history', 'low-stock'].map((value) => <button key={value} type="button" onClick={() => setTab(value)} className={`rounded-full px-4 py-2 text-xs font-semibold ${tab === value ? 'bg-stone-900 text-white' : 'border border-stone-200 bg-white'}`}>{value === 'low-stock' ? 'Low stock' : value[0].toUpperCase() + value.slice(1)}</button>)}
        {['Stock in', 'Stock out', 'Adjust', 'Wastage'].map((value) => <button key={value} type="button" onClick={() => { setAction(value); setActionForm(emptyAction); }} className="rounded-full border border-orange-200 bg-orange-50 px-4 py-2 text-xs font-semibold text-orange-700">{value}</button>)}
      </div>
      {action && (
        <div className="mb-5 grid gap-3 rounded-2xl border border-orange-200 bg-orange-50 p-4 sm:grid-cols-2 lg:grid-cols-5">
          <label className="text-xs font-semibold text-stone-500">Material<select value={actionForm.materialId} onChange={(e) => setActionForm((c) => ({ ...c, materialId: e.target.value }))} className="mt-1.5 w-full rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-sm"><option value="">Select</option>{materials.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
          {action === 'Adjust' ? <label className="text-xs font-semibold text-stone-500">Stock count<input type="number" min="0" value={actionForm.stockCount} onChange={(e) => setActionForm((c) => ({ ...c, stockCount: e.target.value }))} className="mt-1.5 w-full rounded-xl border border-stone-200 px-3 py-2.5 text-sm" /></label> : <label className="text-xs font-semibold text-stone-500">Quantity<input type="number" min="0.01" value={actionForm.quantity} onChange={(e) => setActionForm((c) => ({ ...c, quantity: e.target.value }))} className="mt-1.5 w-full rounded-xl border border-stone-200 px-3 py-2.5 text-sm" /></label>}
          {action === 'Stock in' && <><label className="text-xs font-semibold text-stone-500">Unit cost<input type="number" min="0" value={actionForm.unitCost} onChange={(e) => setActionForm((c) => ({ ...c, unitCost: e.target.value }))} className="mt-1.5 w-full rounded-xl border border-stone-200 px-3 py-2.5 text-sm" /></label><label className="text-xs font-semibold text-stone-500">Supplier<input value={actionForm.supplier} onChange={(e) => setActionForm((c) => ({ ...c, supplier: e.target.value }))} className="mt-1.5 w-full rounded-xl border border-stone-200 px-3 py-2.5 text-sm" /></label></>}
          {(action === 'Stock out' || action === 'Wastage') && <label className="text-xs font-semibold text-stone-500">Reason<input value={actionForm.reason} onChange={(e) => setActionForm((c) => ({ ...c, reason: e.target.value }))} className="mt-1.5 w-full rounded-xl border border-stone-200 px-3 py-2.5 text-sm" /></label>}
          <label className="text-xs font-semibold text-stone-500">Note<input value={actionForm.note} onChange={(e) => setActionForm((c) => ({ ...c, note: e.target.value }))} className="mt-1.5 w-full rounded-xl border border-stone-200 px-3 py-2.5 text-sm" /></label>
          <div className="flex gap-2"><button type="button" onClick={runAction} className="flex-1 rounded-xl bg-[#17110d] px-3 py-2.5 text-sm font-semibold text-white">Save</button><button type="button" onClick={() => setAction('')} className="rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-sm">Cancel</button></div>
        </div>
      )}
      {loading ? <p role="status" className="py-8 text-sm text-stone-500">Loading inventory...</p> : tab === 'materials' ? (
        <>
          <div className="mb-4 grid gap-3 sm:grid-cols-[1fr_180px]"><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search materials..." className="rounded-xl border border-stone-200 px-3 py-2.5 text-sm" /><select value={category} onChange={(e) => setCategory(e.target.value)} className="rounded-xl border border-stone-200 px-3 py-2.5 text-sm"><option value="">All categories</option>{categories.map((value) => <option key={value}>{value}</option>)}</select></div>
          {materials.length === 0 ? <p className="rounded-xl border border-dashed p-8 text-center text-sm text-stone-500">No inventory materials found.</p> : <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{materials.map((item) => (
            <article key={item.id} className="rounded-2xl border border-stone-200 bg-white p-5"><div className="flex items-start justify-between gap-3"><span className="rounded-lg bg-orange-50 p-2 text-orange-700"><PackageCheck size={19} /></span><StatusBadge status={statusFor(item)} /></div><h3 className="mt-4 font-semibold text-stone-900">{item.name}</h3><p className="mt-1 text-xs text-stone-500">{item.category}</p><p className="mt-4 text-2xl font-bold text-stone-900">{item.quantity}</p><div className="mt-4 flex justify-end gap-2"><button type="button" aria-label={`Edit ${item.name}`} onClick={() => edit(item)} className="rounded-lg border border-stone-200 p-2 text-blue-700"><Pencil size={15} /></button><button type="button" aria-label={`Delete ${item.name}`} onClick={() => remove(item)} className="rounded-lg border border-red-200 p-2 text-red-600"><Trash2 size={15} /></button></div></article>
          ))}</div>}
        </>
      ) : tab === 'low-stock' ? (
        lowStock.length ? <div className="grid gap-3 sm:grid-cols-2">{lowStock.map((item) => <div key={item.id} className="rounded-xl border border-amber-200 bg-amber-50 p-4"><p className="font-semibold">{item.name}</p><p className="mt-1 text-sm">{item.quantity} · minimum {item.minStock} {item.unit}</p></div>)}</div> : <p className="rounded-xl border border-dashed p-8 text-center text-sm text-stone-500">No low-stock materials.</p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-stone-200 bg-white">
          <div className="grid gap-2 p-4 sm:grid-cols-5"><select value={historyFilters.materialId} onChange={(e) => setHistoryFilters((c) => ({ ...c, materialId: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm"><option value="">All materials</option>{materials.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select><select value={historyFilters.type} onChange={(e) => setHistoryFilters((c) => ({ ...c, type: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm"><option value="">All types</option>{['IN', 'OUT', 'ADJUST', 'WASTAGE', 'SALE_USAGE'].map((type) => <option key={type}>{type}</option>)}</select><input type="date" value={historyFilters.from} onChange={(e) => setHistoryFilters((c) => ({ ...c, from: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" /><input type="date" value={historyFilters.to} onChange={(e) => setHistoryFilters((c) => ({ ...c, to: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" /><select aria-label="History page size" value={historyLimit} onChange={(e) => setHistoryLimit(Number(e.target.value))} className="rounded-lg border bg-white px-2 py-2 text-sm">{[20, 50, 100].map((size) => <option key={size} value={size}>{size} per page</option>)}</select></div>
          <table className="w-full text-left text-sm"><thead className="bg-stone-50"><tr>{['Date', 'Material', 'Type', 'Quantity', 'Balance', 'Note'].map((h) => <th key={h} className="px-4 py-3">{h}</th>)}</tr></thead><tbody>{history.map((entry) => <tr key={entry._id} className="border-t"><td className="px-4 py-3">{new Date(entry.date).toLocaleString()}</td><td className="px-4 py-3">{entry.materialId?.name || '—'}</td><td className="px-4 py-3">{entry.type}</td><td className="px-4 py-3">{entry.quantity}</td><td className="px-4 py-3">{entry.balanceAfter}</td><td className="px-4 py-3">{entry.note || entry.reason || ''}</td></tr>)}</tbody></table>
          {history.length === 0 && <p className="p-8 text-center text-sm text-stone-500">No stock history found.</p>}
          <div className="flex items-center justify-between p-4 text-xs"><button type="button" disabled={historyMeta.page <= 1} onClick={() => loadHistory(historyMeta.page - 1)} className="rounded-lg border px-3 py-2 disabled:opacity-40">Previous</button><span>{historyMeta.page} / {Math.max(1, Math.ceil(historyMeta.total / historyMeta.limit))}</span><button type="button" disabled={historyMeta.page * historyMeta.limit >= historyMeta.total} onClick={() => loadHistory(historyMeta.page + 1)} className="rounded-lg border px-3 py-2 disabled:opacity-40">Next</button></div>
        </div>
      )}
    </section>
  );
};

export default InventoryModule;
