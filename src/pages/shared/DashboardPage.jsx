import { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, BellRing, CircleDollarSign, ClipboardList, CreditCard, CookingPot, Utensils } from 'lucide-react';
import MetricCard from '../../components/admin/MetricCard';
import api, { errorMessage } from '../../services/api';
import { currency } from '../../store/PosStore';

const DashboardPage = ({ user, managerPermissions }) => {
  const [summary, setSummary] = useState(null);
  const [error, setError] = useState('');
  const loadSummary = useCallback(async () => {
    try {
      const { data } = await api.get('/dashboard/summary');
      setSummary(data.summary);
      setError('');
    } catch (err) { setError(errorMessage(err)); }
  }, []);
  useEffect(() => {
    loadSummary();
    const timer = window.setInterval(() => { if (document.visibilityState === 'visible') loadSummary(); }, 30000);
    window.addEventListener('pos:refresh', loadSummary);
    const onFocus = () => { if (document.visibilityState === 'visible') loadSummary(); };
    document.addEventListener('visibilitychange', onFocus);
    return () => { window.clearInterval(timer); window.removeEventListener('pos:refresh', loadSummary); document.removeEventListener('visibilitychange', onFocus); };
  }, [loadSummary]);
  const owner = user.role === 'owner';
  const mgr = user.role === 'manager';
  const waiter = user.role === 'waiter';
  const kitchen = user.role === 'kitchen';
  const showSales = owner || (mgr && (Array.isArray(managerPermissions) ? managerPermissions.includes('reports') : managerPermissions?.reports)) || user.role === 'cashier';
  const weekly = summary?.weeklySales || [];
  const max = Math.max(1, ...weekly.map((item) => item.sales || 0));
  const metrics = [
    showSales && { label: "Today's sales", value: currency(summary?.todaySales || 0), note: `${summary?.todayBills || 0} bills today`, Icon: CircleDollarSign, tone: 'green' },
    showSales && { label: 'Recorded expenses today', value: currency(summary?.todayExpenses || 0), note: 'Saved expense entries', Icon: CircleDollarSign, tone: 'orange' },
    waiter && { label: 'Orders you served today', value: summary?.waiterServedToday || 0, note: 'Based on your serve status updates', Icon: ClipboardList, tone: 'green' },
    !kitchen && { label: 'Open orders', value: summary?.openOrders || 0, note: `${summary?.lateOrders || 0} running late`, Icon: ClipboardList, tone: 'blue' },
    !kitchen && { label: 'Active tables', value: summary?.activeTables || 0, note: 'Currently occupied', Icon: Utensils, tone: 'orange' },
    { label: 'Kitchen tickets', value: summary?.kitchenActivity || 0, note: 'Pending, preparing or ready', Icon: CookingPot, tone: 'amber' },
    !kitchen && { label: 'Pending bill requests', value: summary?.billRequests || 0, note: 'Waiting for cashier', Icon: BellRing, tone: 'blue' },
    !waiter && !kitchen && { label: 'Pending payments', value: summary?.pendingPayments || 0, note: 'Unpaid or partial', Icon: CreditCard, tone: 'orange' },
  ].filter(Boolean);

  return (
    <div className="space-y-6">
      {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      <div><p className="text-sm text-stone-500">Live restaurant status.</p><h2 className="mt-1 text-xl font-semibold text-stone-900">Welcome, {user.name}</h2>{showSales && <p className="mt-1 text-xs text-stone-500">Sales are order totals and include unpaid or due bills.</p>}</div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{metrics.map((m) => <MetricCard key={m.label} {...m} />)}</div>
      <section className="rounded-2xl border border-stone-200 bg-white p-5">
        <h3 className="mb-3 flex items-center gap-2 font-semibold"><BellRing size={18} /> Notifications</h3>
        {kitchen
          ? (summary?.kitchenActivity || 0) > 0 ? <p className="flex items-center gap-2 text-sm"><AlertTriangle size={14} className="text-amber-600" />{summary.kitchenActivity} kitchen tickets need attention</p> : <p className="text-sm text-stone-500">All clear.</p>
          : (summary?.lateOrders || 0) > 0 ? <p className="flex items-center gap-2 text-sm"><AlertTriangle size={14} className="text-amber-600" />{summary.lateOrders} orders running late</p> : <p className="text-sm text-stone-500">All clear.</p>}
        {summary?.topItem && <p className="mt-3 text-sm text-stone-600">Top selling item: <b>{summary.topItem}</b></p>}
      </section>
      {showSales && <section className="rounded-2xl border border-stone-200 bg-white p-5">
        <h3 className="font-semibold text-stone-900">Weekly sales</h3><p className="mt-1 text-xs text-stone-500">Real sales data</p>
        {weekly.length === 0 ? <p className="py-10 text-center text-sm text-stone-500">No sales in the last 7 days.</p> : <div className="flex h-52 items-end gap-3 border-b border-stone-200 px-2">{weekly.map((item) => <div key={item._id} className="flex h-full flex-1 flex-col items-center justify-end gap-2"><div className="w-full max-w-12 rounded-t-lg bg-orange-500" style={{ height: `${Math.max(4, item.sales / max * 100)}%` }} /><span className="pb-2 text-xs text-stone-500">{item._id}</span></div>)}</div>}
      </section>}
    </div>
  );
};
export default DashboardPage;
