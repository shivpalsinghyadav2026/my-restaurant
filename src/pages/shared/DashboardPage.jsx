import { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, BellRing, CircleDollarSign, ClipboardList, CreditCard, CookingPot, Utensils, X } from 'lucide-react';
import MetricCard from '../../components/admin/MetricCard';
import api, { errorMessage } from '../../services/api';
import { currency } from '../../store/PosStore';

const DashboardPage = ({ user, managerPermissions }) => {
  const [summary, setSummary] = useState(null);
  const [error, setError] = useState('');
  const [subscription, setSubscription] = useState(null);
  const [renewBusy, setRenewBusy] = useState(false);
  const [renewMessage, setRenewMessage] = useState('');
  const [expiryPromptDismissed, setExpiryPromptDismissed] = useState(false);
  const loadSummary = useCallback(async () => {
    try {
      const { data } = await api.get('/dashboard/summary');
      setSummary(data.summary);
      setError('');
    } catch (err) { setError(errorMessage(err)); }
  }, []);
  const loadSubscription = useCallback(async () => {
    if (user.role !== 'owner') return;
    try { const { data } = await api.get('/auth/profile'); setSubscription(data.restaurant); } catch { /* dashboard remains usable if profile is temporarily unavailable */ }
  }, [user.role]);
  const requestRenewal = async () => {
    setRenewBusy(true); setRenewMessage('');
    try { const { data } = await api.post('/restaurants/renewal-request'); setRenewMessage(data.message); await loadSubscription(); }
    catch (err) { setRenewMessage(errorMessage(err)); }
    finally { setRenewBusy(false); }
  };
  useEffect(() => {
    loadSummary();
    loadSubscription();
    const timer = window.setInterval(() => { if (document.visibilityState === 'visible') { loadSummary(); loadSubscription(); } }, 30000);
    window.addEventListener('pos:refresh', loadSummary);
    const onFocus = () => { if (document.visibilityState === 'visible') loadSummary(); };
    document.addEventListener('visibilitychange', onFocus);
    return () => { window.clearInterval(timer); window.removeEventListener('pos:refresh', loadSummary); document.removeEventListener('visibilitychange', onFocus); };
  }, [loadSummary, loadSubscription]);
  const owner = user.role === 'owner';
  const mgr = user.role === 'manager';
  const waiter = user.role === 'waiter';
  const kitchen = user.role === 'kitchen';
  const showSales = owner || (mgr && (Array.isArray(managerPermissions) ? managerPermissions.includes('reports') : managerPermissions?.reports)) || user.role === 'cashier';
  const showExpiryPrompt = owner && subscription && subscription.daysLeft <= 1 && subscription.renewalRequest?.status !== 'Pending' && !expiryPromptDismissed;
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
      {showExpiryPrompt && <div role="presentation" className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/60 p-4 backdrop-blur-sm" onMouseDown={(event) => { if (event.target === event.currentTarget) setExpiryPromptDismissed(true); }}><section role="dialog" aria-modal="true" aria-labelledby="plan-expiry-title" className="relative w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl sm:p-8"><button type="button" aria-label="Close renewal reminder" onClick={() => setExpiryPromptDismissed(true)} className="absolute right-4 top-4 rounded-full p-2 text-stone-500 hover:bg-stone-100"><X size={19} /></button><span className="inline-flex rounded-full bg-orange-100 px-3 py-1 text-xs font-semibold text-orange-800">{subscription.daysLeft === 0 ? 'Plan expired' : 'Expires tomorrow'}</span><h2 id="plan-expiry-title" className="mt-4 text-2xl font-semibold text-stone-900">Renew your Resto POS plan</h2><p className="mt-3 text-sm leading-6 text-stone-600">Your {subscription.plan || 'current'} plan {subscription.daysLeft === 0 ? 'has expired' : 'expires in 1 day'}. Send a request to Resto POS team so they can confirm payment and renew your access.</p>{renewMessage && <p role="status" className="mt-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-900">{renewMessage}</p>}<div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end"><button type="button" onClick={() => setExpiryPromptDismissed(true)} className="rounded-xl border border-stone-200 px-4 py-3 text-sm font-semibold text-stone-700">Remind me later</button><button type="button" disabled={renewBusy} onClick={requestRenewal} className="rounded-xl bg-orange-600 px-4 py-3 text-sm font-semibold text-white hover:bg-orange-700 disabled:opacity-60">{renewBusy ? 'Sending request…' : 'Request renewal'}</button></div></section></div>}
      {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      <div><p className="text-sm text-stone-500">Live restaurant status.</p><h2 className="mt-1 text-xl font-semibold text-stone-900">Welcome, {user.name}</h2>{showSales && <p className="mt-1 text-xs text-stone-500">Sales are order totals and include unpaid or due bills.</p>}</div>
      {owner && subscription?.daysLeft <= 7 && <section className={`rounded-2xl border p-5 ${subscription.daysLeft <= 1 ? 'border-red-300 bg-red-50' : 'border-amber-200 bg-amber-50'}`}><h3 className="font-semibold text-stone-900">{subscription.daysLeft === 0 ? 'Your plan has expired' : `Plan expires in ${subscription.daysLeft} day${subscription.daysLeft === 1 ? '' : 's'}`}</h3><p className="mt-1 text-sm text-stone-600">Current plan: {subscription.plan}. Send a renewal request to Resto POS team to continue your service.</p>{subscription.renewalRequest?.status === 'Pending' ? <p className="mt-3 rounded-xl bg-white/70 px-4 py-3 text-sm font-medium text-amber-900">Renewal request sent. Resto POS team will contact you about payment.</p> : <button type="button" disabled={renewBusy} onClick={requestRenewal} className="mt-4 rounded-xl bg-orange-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60">{renewBusy ? 'Sending request…' : 'Request renewal'}</button>}{renewMessage && <p role="status" className="mt-2 text-sm">{renewMessage}</p>}</section>}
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
