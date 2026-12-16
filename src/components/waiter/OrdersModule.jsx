import { useState } from 'react';
import { Minus, Plus, Printer, Send } from 'lucide-react';
import { FieldError, RequiredMark, SectionHeading, StatusBadge } from '../shared/AdminModulePrimitives';
import { currency, getTableNumber, usePos } from '../../store/PosStore';
import { confirmAction } from '../../services/confirmation';

const OrdersModule = ({ user }) => {
  const role = user?.role || 'waiter';
  const { menu, tables, orders, outOfStock, placeOrder, updateOrder, setStatus, requestBill, cancelOrder, now } = usePos();
  const [tableId, setTableId] = useState('');
  const [cart, setCart] = useState({});
  const [notes, setNotes] = useState('');
  const [tab, setTab] = useState('Live');
  const [editingId, setEditingId] = useState('');
  const [error, setError] = useState('');
  const cats = [...new Set(menu.map((m) => m.cat))];
  const lines = menu.filter((m) => cart[m.id]).map((m) => ({ name: m.name, price: m.price, qty: cart[m.id], note: notes }));
  const total = lines.reduce((a, l) => a + l.price * l.qty, 0);
  const change = (id, d) => setCart((c) => ({ ...c, [id]: Math.max((c[id] || 0) + d, 0) }));
  const canCancel = role !== 'waiter';
  const canEdit = role === 'owner';

  const send = async () => {
    const selectedTable = tables.find((table) => String(table.id) === tableId);
    if (!selectedTable || !lines.length) {
      setError('Select a table and add at least one item.');
      return;
    }
    const confirmed = await confirmAction(
      `${editingId ? 'Update' : 'Send'} KOT for Table ${getTableNumber(tables, Number(tableId))}?`,
      {
        title: editingId ? 'Update KOT?' : 'Send KOT?',
        confirmLabel: editingId ? 'Update' : 'Send',
      }
    );
    if (confirmed) {
      if (editingId) updateOrder(editingId, lines);
      else placeOrder(selectedTable.id, lines);
      setCart({}); setNotes(''); setEditingId('');
      setError('');
    }
  };
  const edit = (order) => {
    setEditingId(order.id);
    setTableId(String(order.tableId));
    setCart(Object.fromEntries(order.items
      .map((item) => [menu.find((entry) => entry.name === item.name)?.id, item.qty])
      .filter(([id]) => id !== undefined)));
    setNotes(order.items[0]?.note || '');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const printKOT = (order) => {
    const w = window.open('', '_blank', 'width=360,height=520');
    w.document.write(`<pre style="font:14px monospace">KOPPEE KOT\n${order.id} · Table ${order.tableNumber || getTableNumber(tables, order.tableId)}\n${new Date(order.createdAt).toLocaleString()}\n----------------\n${order.items.map((i) => `${i.qty} × ${i.name}`).join('\n')}\n${order.items[0]?.note ? `\nNote: ${order.items[0].note}` : ''}</pre>`);
    w.document.close();
    w.print();
  };
  const shown = orders.filter((o) => (tab === 'Live' ? !['Billed', 'Cancelled'].includes(o.status) : tab === 'Completed' ? o.status === 'Billed' : o.status === 'Cancelled'));

  return (
    <section>
      <SectionHeading title="Orders & KOT" description="Take an order, send the KOT to the kitchen and follow its status." />
      <div className="grid gap-6 xl:grid-cols-2">
        <div className="rounded-2xl border border-stone-200 bg-white p-5">
          <label className="mb-1 block text-xs font-semibold text-stone-500">Table<RequiredMark /></label>
          <select required value={tableId} onChange={(e) => setTableId(e.target.value)} disabled={Boolean(editingId)} className="mb-4 w-full rounded-xl border border-stone-200 px-3 py-2.5 text-sm disabled:bg-stone-100">
            <option value="">Select table</option>
            {tables.map((table) => (
              <option key={table.id} value={table.id}>
                Table {table.tableNumber || getTableNumber(tables, table.id)}
                {table.tableName ? ` · ${table.tableName}` : ''}
                {' · '}{table.status} · {table.seatingCapacity || 4} seats
              </option>
            ))}
          </select>
          {cats.map((c) => (
            <div key={c} className="mb-3">
              <p className="mb-2 text-xs font-semibold uppercase text-stone-500">{c}</p>
              {menu.filter((m) => m.cat === c).map((m) => {
                const out = outOfStock.includes(m.name);
                return (
                  <div key={m.id} className="flex items-center justify-between border-b border-stone-100 py-2 text-sm">
                    <span className={out ? 'text-stone-400 line-through' : ''}>{m.name} · {currency(m.price)}{out && ' (out of stock)'}</span>
                    <span className="flex items-center gap-2">
                      <button type="button" disabled={out} onClick={() => change(m.id, -1)} className="rounded-lg border p-1"><Minus size={14} /></button>
                      <b className="w-5 text-center">{cart[m.id] || 0}</b>
                      <button type="button" disabled={out} onClick={() => change(m.id, 1)} className="rounded-lg border p-1"><Plus size={14} /></button>
                    </span>
                  </div>
                );
              })}
            </div>
          ))}
          <input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Special note (e.g. less spicy)" className="mt-2 w-full rounded-xl border border-stone-200 px-3 py-2.5 text-sm" />
          <FieldError message={error} />
          <button type="button" onClick={send} disabled={!tableId || !lines.length}
            className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-orange-600 px-4 py-3 text-sm font-semibold text-white disabled:opacity-50">
            <Send size={16} /> {editingId ? 'Update KOT' : 'Send KOT'} · {currency(total)}
          </button>
          {editingId && <button type="button" onClick={() => { setEditingId(''); setCart({}); setNotes(''); }} className="mt-2 w-full rounded-xl border border-stone-200 py-2.5 text-sm">Cancel edit</button>}
        </div>

        <div>
          <div className="mb-4 flex gap-2">
            {['Live', 'Completed', 'Cancelled'].map((t) => (
              <button key={t} type="button" onClick={() => setTab(t)} className={`rounded-full px-4 py-1.5 text-xs font-semibold ${tab === t ? 'bg-[#17110d] text-white' : 'bg-white text-stone-600'}`}>{t}</button>
            ))}
          </div>
          <div className="space-y-3">
            {shown.length === 0 && <p className="text-sm text-stone-500">No orders here yet.</p>}
            {shown.map((o) => {
              const mins = Math.floor((now - o.createdAt) / 60000);
              return (
                <article key={o.id} className="rounded-2xl border border-stone-200 bg-white p-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold">{o.id} · Table {o.tableNumber || getTableNumber(tables, o.tableId)}</h3>
                    <StatusBadge status={o.status} />
                  </div>
                  <p className="mt-2 text-sm text-stone-600">{o.items.map((i) => `${i.qty} × ${i.name}`).join(', ')}</p>
                  {o.items[0]?.note && <p className="text-xs text-stone-500">Note: {o.items[0].note}</p>}
                  {['New', 'Preparing'].includes(o.status) && mins >= 10 && <p className="mt-1 text-xs font-semibold text-red-600">Late order · {mins} min</p>}
                  {tab === 'Live' && (
                    <div className="mt-3 flex flex-wrap gap-2 text-xs font-semibold">
                      {tab === 'Live' && <button type="button" onClick={() => printKOT(o)} className="inline-flex items-center gap-1 rounded-lg border px-3 py-1.5"><Printer size={13} /> Print KOT</button>}
                      {canEdit && tab === 'Live' && <button type="button" onClick={() => edit(o)} className="rounded-lg border px-3 py-1.5">Edit KOT</button>}
                      {o.status === 'Ready' && <button type="button" onClick={() => setStatus(o.id, 'Served')} className="rounded-lg border px-3 py-1.5">Mark served</button>}
                      {['Ready', 'Served'].includes(o.status) && !o.billRequested && <button type="button" onClick={() => requestBill(o.id)} className="rounded-lg border px-3 py-1.5">Request bill</button>}
                      {o.billRequested && <span className="rounded-lg bg-blue-50 px-3 py-1.5 text-blue-700">Bill requested</span>}
                      {canCancel && <button type="button" onClick={() => cancelOrder(o.id)} className="rounded-lg border border-red-200 px-3 py-1.5 text-red-600">Cancel</button>}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
export default OrdersModule;
