import { useCallback, useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { SectionHeading, SummaryTile } from '../shared/AdminModulePrimitives';
import api, { errorMessage } from '../../services/api';

const ReportsModule = () => {
  const [range, setRange] = useState('7days');
  const [sales, setSales] = useState(null);
  const [expenses, setExpenses] = useState([]);
  const [profit, setProfit] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const params = range === 'today' ? { range: 'today' } : range === 'month' ? { range: 'month' } : range === 'yesterday' ? { range: 'yesterday' } : {};
      const [salesResult, expenseResult, profitResult] = await Promise.all([
        api.get('/reports/sales', { params }),
        api.get('/reports/expenses', { params }),
        api.get('/reports/profit', { params }),
      ]);
      setSales(salesResult.data.report); setExpenses(expenseResult.data.report || []); setProfit(profitResult.data.report);
    } catch (err) { setError(errorMessage(err)); } finally { setLoading(false); }
  }, [range]);
  useEffect(() => { load(); }, [load]);

  const exportReport = () => {
    const rows = [['Day', 'Sales'], ...(sales?.byDay || []).map((item) => [item._id, item.sales])];
    const url = URL.createObjectURL(new Blob([rows.map((row) => row.join(',')).join('\n')], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a'); link.href = url; link.download = 'koppee-sales.csv'; link.click(); URL.revokeObjectURL(url);
    setNotice('Sales report downloaded as CSV.');
  };
  const values = sales?.byDay || [];
  const max = Math.max(1, ...values.map((item) => item.sales || 0));

  return (
    <section>
      <SectionHeading title="Advanced reporting" description="Restaurant sales and operating summaries." action={<button type="button" onClick={exportReport} className="inline-flex items-center gap-2 rounded-xl border border-stone-200 bg-white px-4 py-2.5 text-sm font-semibold text-stone-700"><Download size={16} /> Export CSV</button>} />
      {notice && <p role="status" className="mb-4 rounded-xl bg-green-50 px-4 py-3 text-sm text-green-700">{notice}</p>}
      {error && <p role="alert" className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      <div className="mb-5 flex gap-2">{[['today','Today'],['yesterday','Yesterday'],['7days','Last 7 days'],['month','This month']].map(([key,label]) => <button key={key} type="button" onClick={() => setRange(key)} className={`rounded-lg border px-3 py-2 text-sm ${range === key ? 'bg-stone-900 text-white' : 'bg-white'}`}>{label}</button>)}</div>
      {loading ? <p role="status" className="p-8 text-center text-sm text-stone-500">Loading reports...</p> : <>
        <div className="grid gap-4 sm:grid-cols-3">
          <SummaryTile label="Gross sales" value={`NPR ${Number(sales?.totals?.sales || 0).toLocaleString('en-NP')}`} tone="green" />
          <SummaryTile label="Orders served" value={sales?.totals?.orderCount || 0} tone="blue" />
          <SummaryTile label="Profit" value={`NPR ${Number(profit?.profit || 0).toLocaleString('en-NP')}`} tone="orange" />
        </div>
        <div className="mt-6 rounded-2xl border border-stone-200 bg-white p-5 sm:p-7">
          <h3 className="font-semibold text-stone-900">Sales</h3>
          <p className="mt-1 text-xs text-stone-500">Real restaurant data</p>
          {values.length === 0 ? <p className="py-10 text-center text-sm text-stone-500">No sales in this period.</p> : <div className="mt-6 flex h-56 items-end gap-3 border-b border-stone-200 px-2">{values.map((item) => <div key={item._id} className="flex h-full flex-1 flex-col items-center justify-end gap-2"><span className="text-[11px] text-stone-500">{item.sales}</span><div className="w-full max-w-12 rounded-t-lg bg-orange-500/90" style={{ height: `${Math.max(4, item.sales / max * 100)}%` }} /><span className="pb-2 text-xs text-stone-500">{item._id}</span></div>)}</div>}
        </div>
        <div className="mt-5 rounded-2xl border bg-white p-5"><h3 className="font-semibold">Expenses by category</h3>{expenses.length ? <div className="mt-3 space-y-2">{expenses.map((item) => <p key={item._id} className="flex justify-between text-sm"><span>{item._id}</span><b>NPR {Number(item.amount).toLocaleString('en-NP')}</b></p>)}</div> : <p className="mt-3 text-sm text-stone-500">No expenses in this period.</p>}</div>
      </>}
    </section>
  );
};
export default ReportsModule;
