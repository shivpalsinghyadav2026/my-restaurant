import { AlertTriangle, BellRing, CircleDollarSign, ClipboardList, Receipt, TableProperties } from 'lucide-react';
import MetricCard from '../../components/admin/MetricCard';
import { currency, getTableNumber, usePos } from '../../store/PosStore';

const DashboardPage = ({ user, managerPermissions }) => {
  const { todayBills, open, late, tables, billRequests, topItem, outOfStock } = usePos();
  const owner = user.role === 'owner';
  const mgr = user.role === 'manager';
  const sales = todayBills.reduce((a, b) => a + b.total, 0);
  const busy = tables.filter((t) => t.status === 'busy').length;
  const showSales = owner || (mgr && managerPermissions.reports) || user.role === 'cashier';
  const profit = Math.round(sales * 0.28);
  const weekly = [
    ['Mon', 72], ['Tue', 84], ['Wed', 68], ['Thu', 92], ['Fri', 88], ['Sat', 100], ['Sun', 76],
  ];

  const metrics = [
    showSales && { label: "Today's sales", value: currency(sales), note: `${todayBills.length} bills today`, Icon: CircleDollarSign, tone: 'green' },
    showSales && { label: "Today's profit", value: currency(profit), note: 'Estimated 28% margin', Icon: CircleDollarSign, tone: 'orange' },
    { label: 'Open orders', value: open.length, note: `${late.length} running late`, Icon: ClipboardList, tone: 'blue' },
    { label: 'Tables busy', value: `${busy} / ${tables.length}`, note: 'Live table status', Icon: TableProperties, tone: 'orange' },
    (owner || user.role === 'cashier') && { label: 'Bill requests', value: billRequests.length, note: 'Waiting for cashier', Icon: Receipt, tone: 'amber' },
  ].filter(Boolean);

  const alerts = [
    ...late.map((o) => `Kitchen late order: ${o.id} (Table ${o.tableNumber || getTableNumber(tables, o.tableId)})`),
    ...billRequests.map((o) => `Bill requested: Table ${o.tableNumber || getTableNumber(tables, o.tableId)}`),
    ...outOfStock.map((n) => `Out of stock: ${n}`),
  ];

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm text-stone-500">Live restaurant status.</p>
        <h2 className="mt-1 text-xl font-semibold text-stone-900">Welcome, {user.name}</h2>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{metrics.map((m) => <MetricCard key={m.label} {...m} />)}</div>
      <section className="rounded-2xl border border-stone-200 bg-white p-5">
        <h3 className="mb-3 flex items-center gap-2 font-semibold"><BellRing size={18} /> Notifications</h3>
        {alerts.length === 0 ? <p className="text-sm text-stone-500">All clear.</p> : alerts.map((a) => (
          <p key={a} className="flex items-center gap-2 border-b border-stone-100 py-2 text-sm"><AlertTriangle size={14} className="text-amber-600" />{a}</p>
        ))}
        {owner && topItem && <p className="mt-3 text-sm text-stone-600">Top selling item: <b>{topItem[0]}</b> ({topItem[1]} sold)</p>}
      </section>
      {showSales && (
        <section className="rounded-2xl border border-stone-200 bg-white p-5">
          <div className="mb-5">
            <h3 className="font-semibold text-stone-900">Weekly sales graph</h3>
            <p className="mt-1 text-xs text-stone-500">Illustrative weekly sales trend</p>
          </div>
          <div className="flex h-52 items-end gap-3 border-b border-stone-200 px-2">
            {weekly.map(([day, value]) => (
              <div key={day} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
                <div className="w-full max-w-12 rounded-t-lg bg-orange-500" style={{ height: `${value}%` }} />
                <span className="pb-2 text-xs text-stone-500">{day}</span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
export default DashboardPage;
