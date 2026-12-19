import { useCallback, useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { SectionHeading, SummaryTile } from '../shared/AdminModulePrimitives';
import api, { errorMessage } from '../../services/api';
import { formatCurrency } from '../../store/PosStore';

const auditAction = (entry) => {
  const path = String(entry.resource || '').replace(/\/+$/, '');
  const actions = [
    [/\/orders\/settings\/tax$/, 'Changed VAT settings'],
    [/\/orders\/discount-permissions(?:\/:managerId)?$/, 'Changed manager discount access'],
    [/\/orders\/:id\/payments$/, 'Recorded bill payment'],
    [/\/orders\/:id\/refunds$/, 'Recorded bill refund'],
    [/\/orders\/:id\/bill-request$/, 'Requested a bill'],
    [/\/orders\/:id\/status$/, 'Updated order status'],
    [/\/orders\/:id\/items\/:itemId\/status$/, 'Updated order item service'],
    [/\/kots\/:id\/reissue$/, 'Reissued kitchen ticket'],
    [/\/kots\/:id\/status$/, 'Updated kitchen ticket status'],
    [/\/kots\/:id\/items\/:itemId\/status$/, 'Updated kitchen item status'],
    [/\/inventory\/materials(?:\/:id)?$/, entry.method === 'POST' ? 'Added inventory material' : 'Updated inventory material'],
    [/\/inventory\/(?:stock-in|stock-out|adjust|wastage)$/, 'Recorded inventory movement'],
    [/\/expenses(?:\/:id)?$/, entry.method === 'POST' ? 'Added expense' : 'Updated expense'],
    [/\/staff\/:id\/module-permissions$/, 'Changed manager module access'],
    [/\/staff\/attendance$/, 'Marked daily staff attendance'],
    [/\/staff(?:\/|$)/, entry.method === 'POST' ? 'Added staff account' : 'Updated staff account'],
    [/\/ledger\/settle-order$/, 'Settled bill and customer due'],
    [/\/ledger\/customers\/:id\/payment$/, 'Recorded customer due payment'],
    [/\/menu(?:\/|$)/, entry.method === 'POST' ? 'Added menu item' : 'Updated menu item'],
    [/\/tables(?:\/|$)/, entry.method === 'POST' ? 'Added table' : 'Updated table'],
  ];
  const match = actions.find(([pattern]) => pattern.test(path));
  if (match) return match[1];
  const verb = { POST: 'Created', PUT: 'Updated', PATCH: 'Updated', DELETE: 'Removed' }[entry.method] || 'Changed';
  const readable = path.replace(/^\/api\//, '').replace(/\/:\w+/g, '').split('/').filter(Boolean).join(' ');
  return `${verb} ${readable || 'restaurant record'}`;
};

const auditResult = (statusCode) => statusCode === 201 ? 'Created' : statusCode >= 200 && statusCode < 300 ? 'Done' : statusCode ? `Failed (${statusCode})` : 'Saved';

const ReportsModule = () => {
  const [range, setRange] = useState('7days');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [sales, setSales] = useState(null);
  const [expenses, setExpenses] = useState([]);
  const [profit, setProfit] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState('');
  const [auditEntries, setAuditEntries] = useState([]);
  const [auditMeta, setAuditMeta] = useState({ page: 1, limit: 20, total: 0 });
  const [auditFilters, setAuditFilters] = useState({ search: '', role: '', method: '', from: '', to: '' });

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const params = range === 'custom' ? { from: customFrom || undefined, to: customTo || undefined } : range === 'today' ? { range: 'today' } : range === 'month' ? { range: 'month' } : range === 'yesterday' ? { range: 'yesterday' } : {};
      params.page = page;
      params.limit = limit;
      const [salesResult, expenseResult, profitResult] = await Promise.all([
        api.get('/reports/sales', { params }),
        api.get('/reports/expenses', { params }),
        api.get('/reports/profit', { params }),
      ]);
      setSales(salesResult.data.report); setExpenses(expenseResult.data.report || []); setProfit(profitResult.data.report);
    } catch (err) { setError(errorMessage(err)); } finally { setLoading(false); }
  }, [range, customFrom, customTo, page, limit]);
  useEffect(() => {
    load();
    window.addEventListener('pos:refresh', load);
    return () => window.removeEventListener('pos:refresh', load);
  }, [load]);

  const loadAudit = useCallback(async (page = 1) => {
    try {
      const params = { page, limit: auditMeta.limit, ...Object.fromEntries(Object.entries(auditFilters).filter(([, value]) => value)) };
      const { data } = await api.get('/reports/audit-logs', { params });
      setAuditEntries(data.entries || []);
      setAuditMeta({ page: data.page, limit: data.limit, total: data.total });
    } catch (err) { setError(errorMessage(err)); }
  }, [auditFilters, auditMeta.limit]);
  useEffect(() => { loadAudit(1); }, [loadAudit]);
  useEffect(() => {
    const refresh = () => loadAudit(auditMeta.page);
    const visibleRefresh = () => { if (document.visibilityState === 'visible') refresh(); };
    const timer = window.setInterval(visibleRefresh, 30000);
    window.addEventListener('pos:refresh', refresh);
    document.addEventListener('visibilitychange', visibleRefresh);
    return () => { window.clearInterval(timer); window.removeEventListener('pos:refresh', refresh); document.removeEventListener('visibilitychange', visibleRefresh); };
  }, [loadAudit, auditMeta.page]);

  const exportReport = () => {
    const rows = [['Day', 'Sales'], ...(sales?.byDay || []).map((item) => [item._id, item.sales])];
    const url = URL.createObjectURL(new Blob([rows.map((row) => row.join(',')).join('\n')], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a'); link.href = url; link.download = 'resto-pos-sales.csv'; link.click(); URL.revokeObjectURL(url);
    setNotice('Sales report downloaded as CSV.');
  };
  const values = sales?.byDay || [];
  const max = Math.max(1, ...values.map((item) => item.sales || 0));

  return (
    <section>
      <SectionHeading title="Advanced reporting" description="Restaurant sales and operating summaries." action={<button type="button" onClick={exportReport} className="inline-flex items-center gap-2 rounded-xl border border-stone-200 bg-white px-4 py-2.5 text-sm font-semibold text-stone-700"><Download size={16} /> Export CSV</button>} />
      {notice && <p role="status" className="mb-4 rounded-xl bg-green-50 px-4 py-3 text-sm text-green-700">{notice}</p>}
      {error && <p role="alert" className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      <div className="mb-5 flex flex-wrap items-end gap-3 rounded-2xl border border-stone-200 bg-stone-50 p-4">
        <label className="grid gap-1 text-xs font-semibold text-stone-600">Reporting period<select aria-label="Reporting period" value={range} onChange={(event) => { setRange(event.target.value); setPage(1); }} className="min-w-44 rounded-lg border border-stone-200 bg-white px-3 py-2.5 text-sm font-normal text-stone-800"><option value="today">Today</option><option value="yesterday">Yesterday</option><option value="7days">Last 7 days</option><option value="month">This month</option><option value="custom">Custom date range</option></select></label>
        {range === 'custom' && <div className="flex flex-wrap items-end gap-3"><label className="grid gap-1 text-xs font-semibold text-stone-600">From<input type="date" aria-label="Report from date" value={customFrom} max={customTo || undefined} onChange={(event) => { setCustomFrom(event.target.value); setPage(1); }} className="rounded-lg border border-stone-200 bg-white px-3 py-2.5 text-sm font-normal text-stone-800" /></label><label className="grid gap-1 text-xs font-semibold text-stone-600">To<input type="date" aria-label="Report to date" value={customTo} min={customFrom || undefined} onChange={(event) => { setCustomTo(event.target.value); setPage(1); }} className="rounded-lg border border-stone-200 bg-white px-3 py-2.5 text-sm font-normal text-stone-800" /></label></div>}
        <label className="grid gap-1 text-xs font-semibold text-stone-600">Rows per page<select aria-label="Report rows per page" value={limit} onChange={(event) => { setLimit(Number(event.target.value)); setPage(1); }} className="rounded-lg border border-stone-200 bg-white px-3 py-2.5 text-sm font-normal text-stone-800">{[20, 50, 100].map((size) => <option key={size} value={size}>{size} days</option>)}</select></label>
      </div>
      {loading ? <p role="status" className="p-8 text-center text-sm text-stone-500">Loading reports...</p> : <>
        <div className="grid gap-4 sm:grid-cols-3">
          <SummaryTile label="Gross sales" value={formatCurrency(sales?.totals?.sales)} tone="green" />
          <SummaryTile label="Orders served" value={sales?.totals?.orderCount || 0} tone="blue" />
          <SummaryTile label="Estimated result" value={formatCurrency(profit?.profit)} tone="orange" />
          <p className="text-xs text-stone-500 sm:col-span-3">Calculated as order sales less recorded expenses. Unpaid bills are included as sales; inventory usage is not yet costed per menu item.</p>
        </div>
        <div className="mt-6 rounded-2xl border border-stone-200 bg-white p-5 sm:p-7">
          <h3 className="font-semibold text-stone-900">Sales</h3>
          <p className="mt-1 text-xs text-stone-500">Order-based sales totals; unpaid and due bills are included.</p>
          {values.length === 0 ? <p className="py-10 text-center text-sm text-stone-500">No sales in this period.</p> : <div className="mt-6 flex h-56 items-end gap-3 border-b border-stone-200 px-2">{values.map((item) => <div key={item._id} className="flex h-full flex-1 flex-col items-center justify-end gap-2"><span className="text-[11px] text-stone-500">{item.sales}</span><div className="w-full max-w-12 rounded-t-lg bg-orange-500/90" style={{ height: `${Math.max(4, item.sales / max * 100)}%` }} /><span className="pb-2 text-xs text-stone-500">{item._id}</span></div>)}</div>}
          {sales?.totalDays > limit && <div className="mt-3 flex items-center justify-between text-xs"><button type="button" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="rounded border px-3 py-2 disabled:opacity-40">Previous</button><span>Page {page} · {sales.totalDays} days</span><button type="button" disabled={page * limit >= sales.totalDays} onClick={() => setPage((p) => p + 1)} className="rounded border px-3 py-2 disabled:opacity-40">Next</button></div>}
        </div>
        <div className="mt-5 rounded-2xl border bg-white p-5"><h3 className="font-semibold">Expenses by category</h3>{expenses.length ? <div className="mt-3 space-y-2">{expenses.map((item) => <p key={item._id} className="flex justify-between text-sm"><span>{item._id}</span><b>{formatCurrency(item.amount)}</b></p>)}</div> : <p className="mt-3 text-sm text-stone-500">No expenses in this period.</p>}</div>
      </>}
      <details className="mt-5 rounded-2xl border border-stone-200 bg-white p-5">
        <summary className="cursor-pointer font-semibold">Activity history</summary>
        <p className="mt-2 text-xs text-stone-500">A staff member’s successful changes, such as recording a payment or updating a kitchen ticket. Private form contents and passwords are not shown.</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <input value={auditFilters.search} onChange={(event) => setAuditFilters((f) => ({ ...f, search: event.target.value }))} placeholder="Search staff or action" className="rounded-lg border px-3 py-2 text-sm" />
          <select aria-label="Filter activity role" value={auditFilters.role} onChange={(event) => setAuditFilters((f) => ({ ...f, role: event.target.value }))} className="rounded-lg border bg-white px-3 py-2 text-sm"><option value="">All roles</option>{['owner', 'manager', 'waiter', 'cashier', 'kitchen', 'staff'].map((role) => <option key={role}>{role}</option>)}</select>
          <select aria-label="Filter activity action type" value={auditFilters.method} onChange={(event) => setAuditFilters((f) => ({ ...f, method: event.target.value }))} className="rounded-lg border bg-white px-3 py-2 text-sm"><option value="">All change types</option><option value="POST">Created / recorded</option><option value="PUT">Replaced</option><option value="PATCH">Updated</option><option value="DELETE">Removed</option></select>
          <input aria-label="Activity from date" type="date" value={auditFilters.from} onChange={(event) => setAuditFilters((f) => ({ ...f, from: event.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
          <input aria-label="Activity to date" type="date" value={auditFilters.to} onChange={(event) => setAuditFilters((f) => ({ ...f, to: event.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
          <select aria-label="Activity rows per page" value={auditMeta.limit} onChange={(event) => setAuditMeta((m) => ({ ...m, limit: Number(event.target.value), page: 1 }))} className="rounded-lg border bg-white px-3 py-2 text-sm">{[20, 50, 100].map((size) => <option key={size} value={size}>{size} per page</option>)}</select>
        </div>
        <div className="mt-4 overflow-x-auto"><table className="w-full text-left text-sm"><thead className="bg-stone-50 text-xs"><tr>{['When', 'Staff member', 'Role', 'What happened', 'Result'].map((head) => <th key={head} className="px-3 py-2">{head}</th>)}</tr></thead><tbody>{auditEntries.map((entry) => <tr key={entry._id} className="border-t"><td className="whitespace-nowrap px-3 py-2">{new Date(entry.createdAt).toLocaleString()}</td><td className="px-3 py-2">{entry.actorName || 'Staff'}</td><td className="px-3 py-2 capitalize">{entry.actorRole}</td><td className="px-3 py-2">{auditAction(entry)}</td><td className="px-3 py-2"><span className="rounded-full bg-green-50 px-2.5 py-1 text-xs font-semibold text-green-700">{auditResult(entry.statusCode)}</span></td></tr>)}</tbody></table>{!auditEntries.length && <p className="p-5 text-center text-sm text-stone-500">No activity found for these filters.</p>}</div>
        {auditMeta.total > auditMeta.limit && <div className="mt-3 flex items-center justify-between text-xs"><button type="button" disabled={auditMeta.page <= 1} onClick={() => loadAudit(auditMeta.page - 1)} className="rounded-lg border px-3 py-2 disabled:opacity-40">Previous</button><span>Page {auditMeta.page} · {auditMeta.total} events</span><button type="button" disabled={auditMeta.page * auditMeta.limit >= auditMeta.total} onClick={() => loadAudit(auditMeta.page + 1)} className="rounded-lg border px-3 py-2 disabled:opacity-40">Next</button></div>}
      </details>
    </section>
  );
};
export default ReportsModule;
