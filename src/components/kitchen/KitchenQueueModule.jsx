import { Check, Flame } from 'lucide-react';
import { SectionHeading } from '../shared/AdminModulePrimitives';
import { getTableNumber, usePos } from '../../store/PosStore';

const KitchenQueueModule = ({ user }) => {
  const readOnly = user?.role === 'manager' || user?.role === 'waiter';
  const { menu, tables, orders, now, placeOrder, setStatus, outOfStock, toggleStock } = usePos();
  const cols = ['New', 'Preparing', 'Ready'];
  const color = (o) => {
    const m = (now - o.createdAt) / 60000;
    return o.status === 'Ready' ? 'border-green-300' : m >= 10 ? 'border-red-500 bg-red-50' : m >= 5 ? 'border-amber-400 bg-amber-50' : 'border-stone-200';
  };
  const pending = {};
  orders.filter((o) => ['New', 'Preparing'].includes(o.status)).forEach((o) => o.items.forEach((i) => { pending[i.name] = (pending[i.name] || 0) + i.qty; }));
  const liveIncomingOrder = orders.find((o) => o.status === 'New');
  const demoIncomingOrder = {
    id: 'ORD-DEMO-NEW',
    tableId: 2,
    items: [
      { name: 'Garden pizza', price: 320, qty: 2, note: 'Less spicy' },
      { name: 'Masala chai', price: 40, qty: 2, note: '' },
    ],
    createdAt: now - 2 * 60000,
  };
  const incomingOrder = liveIncomingOrder || demoIncomingOrder;
  const startIncomingOrder = () => {
    if (liveIncomingOrder) {
      setStatus(liveIncomingOrder.id, 'Preparing');
      return;
    }
    placeOrder(demoIncomingOrder.tableId, demoIncomingOrder.items);
  };

  return (
    <section>
      <SectionHeading title="Kitchen queue" description="Pending → Cooking → Ready. Yellow after 5 min, red after 10 min." />
      {incomingOrder && (
        <div className="mb-5 flex flex-col gap-4 rounded-2xl border border-orange-300 bg-gradient-to-r from-orange-50 to-amber-50 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-orange-600 text-white">
              <Flame size={19} />
            </span>
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-orange-700">New order arrived</p>
              <h3 className="mt-1 font-semibold text-stone-900">{incomingOrder.id} · Table {incomingOrder.tableNumber || getTableNumber(tables, incomingOrder.tableId)}</h3>
              <p className="mt-1 text-sm text-stone-600">
                {incomingOrder.items.map((item) => `${item.qty} × ${item.name}`).join(', ')}
              </p>
              <p className="mt-1 text-xs text-stone-500">
                {liveIncomingOrder ? `${Math.floor((now - incomingOrder.createdAt) / 60000)} min ago` : 'Demo order · just arrived'}
              </p>
            </div>
          </div>
          {!readOnly && (
            <button
              type="button"
              onClick={startIncomingOrder}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#17110d] px-4 py-2.5 text-sm font-semibold text-white"
            >
              <Flame size={16} /> Start cooking
            </button>
          )}
        </div>
      )}
      {Object.keys(pending).length > 0 && (
        <div className="mb-5 rounded-2xl border border-stone-200 bg-white p-4 text-sm">
          <b>Item-wise (batch cooking): </b>{Object.entries(pending).map(([n, q]) => `${q} × ${n}`).join(' · ')}
        </div>
      )}
      {incomingOrder && (
        <div className="mb-5 flex flex-col gap-4 rounded-2xl border border-orange-300 bg-gradient-to-r from-orange-50 to-amber-50 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-orange-600 text-white">
              <Flame size={19} />
            </span>
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-orange-700">New order arrived</p>
              <h3 className="mt-1 font-semibold text-stone-900">{incomingOrder.id} · Table {incomingOrder.tableNumber || getTableNumber(tables, incomingOrder.tableId)}</h3>
              <p className="mt-1 text-sm text-stone-600">
                {incomingOrder.items.map((item) => `${item.qty} × ${item.name}`).join(', ')}
              </p>
              <p className="mt-1 text-xs text-stone-500">
                {liveIncomingOrder ? `${Math.floor((now - incomingOrder.createdAt) / 60000)} min ago` : 'Demo order · just arrived'}
              </p>
            </div>
          </div>
          {!readOnly && (
            <button
              type="button"
              onClick={startIncomingOrder}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#17110d] px-4 py-2.5 text-sm font-semibold text-white"
            >
              <Flame size={16} /> Start cooking
            </button>
          )}
        </div>
      )}
      {Object.keys(pending).length > 0 && (
        <div className="mb-5 rounded-2xl border border-stone-200 bg-white p-4 text-sm">
          <b>Item-wise (batch cooking): </b>{Object.entries(pending).map(([n, q]) => `${q} × ${n}`).join(' · ')}
        </div>
      )}

      {incomingOrder && (
        <div className="mb-5 flex flex-col gap-4 rounded-2xl border border-orange-300 bg-gradient-to-r from-orange-50 to-amber-50 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-orange-600 text-white">
              <Flame size={19} />
            </span>
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-orange-700">New order arrived</p>
              <h3 className="mt-1 font-semibold text-stone-900">{incomingOrder.id} · Table {incomingOrder.tableNumber || getTableNumber(tables, incomingOrder.tableId)}</h3>
              <p className="mt-1 text-sm text-stone-600">
                {incomingOrder.items.map((item) => `${item.qty} × ${item.name}`).join(', ')}
              </p>
              <p className="mt-1 text-xs text-stone-500">
                {liveIncomingOrder ? `${Math.floor((now - incomingOrder.createdAt) / 60000)} min ago` : 'Demo order · just arrived'}
              </p>
            </div>
          </div>
          {!readOnly && (
            <button
              type="button"
              onClick={startIncomingOrder}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#17110d] px-4 py-2.5 text-sm font-semibold text-white"
            >
              <Flame size={16} /> Start cooking
            </button>
          )}
        </div>
      )}
      {Object.keys(pending).length > 0 && (
        <div className="mb-5 rounded-2xl border border-stone-200 bg-white p-4 text-sm">
          <b>Item-wise (batch cooking): </b>{Object.entries(pending).map(([n, q]) => `${q} × ${n}`).join(' · ')}
        </div>
      )}
      <div className="grid gap-5 lg:grid-cols-3">
        {cols.map((c) => (
          <div key={c}>
            <h3 className="mb-3 text-sm font-semibold uppercase text-stone-500">{c === 'New' ? 'Pending' : c === 'Preparing' ? 'Cooking' : 'Ready'}</h3>
            <div className="space-y-3">
              {orders.filter((o) => o.status === c).map((o) => (
                <article key={o.id} className={`rounded-2xl border-2 bg-white p-4 ${color(o)}`}>
                  <p className="text-xs font-semibold text-orange-700">{o.id} · {Math.floor((now - o.createdAt) / 60000)} min</p>
                  <h4 className="text-lg font-semibold">Table {o.tableNumber || getTableNumber(tables, o.tableId)}</h4>
                  <ul className="mt-2 text-sm">{o.items.map((i) => <li key={i.name}>{i.qty} × {i.name}</li>)}</ul>
                  {o.items[0]?.note && <p className="mt-1 text-xs text-stone-500">Note: {o.items[0].note}</p>}
                  {!readOnly && c !== 'Ready' && (
                    <button type="button" onClick={() => setStatus(o.id, c === 'New' ? 'Preparing' : 'Ready')}
                      className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#17110d] px-4 py-2.5 text-sm font-semibold text-white">
                      {c === 'New' ? <><Flame size={16} /> Start cooking</> : <><Check size={16} /> Mark ready</>}
                    </button>
                  )}
                </article>
              ))}
            </div>
          </div>
        ))}
      </div>
      
      {!readOnly && (
        <div className="mt-8 rounded-2xl border border-stone-200 bg-white p-5">
          <h3 className="mb-3 font-semibold">Out of stock</h3>
          <div className="flex flex-wrap gap-2">
            {menu.map((m) => (
              <button key={m.id} type="button" onClick={() => toggleStock(m.name)}
                className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${outOfStock.includes(m.name) ? 'border-red-300 bg-red-50 text-red-700' : 'text-stone-600'}`}>
                {m.name}{outOfStock.includes(m.name) && ' · out'}
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  );
};
export default KitchenQueueModule;
