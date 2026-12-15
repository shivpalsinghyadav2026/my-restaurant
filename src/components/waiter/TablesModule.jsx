import { Plus, Trash2 } from 'lucide-react';
import { SectionHeading, SummaryTile } from '../shared/AdminModulePrimitives';
import { usePos } from '../../store/PosStore';
import { confirmAction } from '../../services/confirmation';

const tone = { free: 'border-green-300 bg-green-50 text-green-800', busy: 'border-red-300 bg-red-50 text-red-800', reserved: 'border-amber-300 bg-amber-50 text-amber-800' };

const TablesModule = ({ user }) => {
  const { tables, open, setTableStatus, addTable, deleteTable } = usePos();
  const count = (st) => tables.filter((t) => t.status === st).length;
  const owner = user?.role === 'owner';
  const remove = async (table) => {
    if (table.status === 'busy') return;
    const confirmed = await confirmAction(`Delete Table ${table.id}?`, {
      title: 'Delete table?',
      confirmLabel: 'Delete',
    });
    if (confirmed) deleteTable(table.id);
  };
  return (
    <section>
      <SectionHeading
        title="Table management"
        description="Free · Busy · Reserved. Tap a free table to reserve it, tap a reserved one to free it."
        action={owner && <button type="button" onClick={addTable} className="inline-flex items-center gap-2 rounded-xl bg-orange-600 px-4 py-2.5 text-sm font-semibold text-white"><Plus size={16} /> Add table</button>}
      />
      <div className="mb-5 grid gap-4 sm:grid-cols-3">
        <SummaryTile label="Free" value={count('free')} tone="green" />
        <SummaryTile label="Busy" value={count('busy')} tone="amber" />
        <SummaryTile label="Reserved" value={count('reserved')} tone="blue" />
      </div>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {tables.map((t) => {
          const orders = open.filter((o) => o.tableId === t.id);
          if (owner) {
            return (
              <article key={t.id} className={`rounded-2xl border-2 p-5 ${tone[t.status]}`}>
                <p className="text-lg font-bold">Table {t.id}</p>
                <label className="mt-3 block text-xs font-semibold uppercase">
                  Status
                  <select value={t.status} onChange={(event) => setTableStatus(t.id, event.target.value)} disabled={t.status === 'busy'} className="mt-1.5 w-full rounded-lg border border-stone-200 bg-white px-2 py-2 text-sm normal-case">
                    <option value="free">Free</option>
                    <option value="reserved">Reserved</option>
                    <option value="busy">Busy</option>
                  </select>
                </label>
                {orders.length > 0 && <p className="mt-2 text-xs">{orders.length} open order(s)</p>}
                <button type="button" onClick={() => remove(t)} disabled={t.status === 'busy'} aria-label={`Delete Table ${t.id}`} className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-red-600 disabled:opacity-40"><Trash2 size={14} /> Delete</button>
              </article>
            );
          }
          return (
            <button key={t.id} type="button" disabled={t.status === 'busy'}
              onClick={() => setTableStatus(t.id, t.status === 'free' ? 'reserved' : 'free')}
              className={`rounded-2xl border-2 p-5 text-left ${tone[t.status]} disabled:cursor-default`}>
              <p className="text-lg font-bold">Table {t.id}</p>
              <p className="mt-1 text-xs font-semibold uppercase">{t.status}</p>
              {orders.length > 0 && <p className="mt-2 text-xs">{orders.length} open order(s)</p>}
            </button>
          );
        })}
      </div>
    </section>
  );
};
export default TablesModule;
