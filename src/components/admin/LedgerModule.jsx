import { useCallback, useEffect, useRef, useState } from 'react';
import { SectionHeading, SimpleTable, StatusBadge, SummaryTile } from '../shared/AdminModulePrimitives';
import api, { errorMessage } from '../../services/api';

const emptyCustomer = { name: '', phone: '', address: '', creditLimit: '' };
const currency = (n) => `NPR ${Number(n || 0).toLocaleString('en-NP')}`;
const paymentKey = () => `ledger-${globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`}`;

const LedgerModule = () => {
  const [customers, setCustomers] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [search, setSearch] = useState('');
  const [showCustomer, setShowCustomer] = useState(false);
  const [customerForm, setCustomerForm] = useState(emptyCustomer);
  const [payment, setPayment] = useState({ customerId: '', amount: '', paymentMode: 'cash', note: '' });
  const [paymentSubmitting, setPaymentSubmitting] = useState(false);
  const paymentAttempt = useRef(null);
  const [details, setDetails] = useState(null);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [total, setTotal] = useState(0);

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const [customersResult, summaryResult] = await Promise.all([
        api.get('/ledger/customers', { params: { search: search || undefined, page, limit } }),
        api.get('/ledger/summary'),
      ]);
      setCustomers(customersResult.data.customers || []); setTotal(customersResult.data.total || 0); setSummary(summaryResult.data.summary);
    } catch (err) { setError(errorMessage(err)); } finally { setLoading(false); }
  }, [search, page, limit]);
  useEffect(() => { load(); }, [load]);

  const createCustomer = async () => {
    if (!customerForm.name.trim() || !customerForm.phone.trim()) { setError('Name and phone are required.'); return; }
    try {
      await api.post('/ledger/customers', { ...customerForm, creditLimit: customerForm.creditLimit === '' ? null : Number(customerForm.creditLimit) });
      setNotice('Credit customer added.'); setShowCustomer(false); setCustomerForm(emptyCustomer); await load();
    } catch (err) { setError(errorMessage(err)); }
  };
  const receivePayment = async () => {
    if (!payment.customerId || !payment.amount) { setError('Select a customer and enter amount.'); return; }
    setPaymentSubmitting(true); setError('');
    try {
      const signature = JSON.stringify(payment);
      if (!paymentAttempt.current || paymentAttempt.current.signature !== signature) paymentAttempt.current = { signature, key: paymentKey() };
      const { data } = await api.post(`/ledger/customers/${payment.customerId}/payment`, payment, { headers: { 'Idempotency-Key': paymentAttempt.current.key } });
      const allocations = data.allocations || [];
      paymentAttempt.current = null;
      setNotice(`Payment recorded${allocations.length ? ` and applied to ${allocations.length} linked bill${allocations.length === 1 ? '' : 's'}` : ''}.`);
      setPayment({ customerId: '', amount: '', paymentMode: 'cash', note: '' });
      if (details?.customer?._id === payment.customerId) await openDetails(details.customer);
      await load();
    } catch (err) { setError(errorMessage(err)); }
    finally { setPaymentSubmitting(false); }
  };
  const openDetails = async (customer, historyPage = 1) => {
    try { const { data } = await api.get(`/ledger/customers/${customer._id || customer.id}`, { params: { page: historyPage, limit: 20 } }); setDetails(data); } catch (err) { setError(errorMessage(err)); }
  };

  return (
    <section>
      <SectionHeading title="Due / credit ledger" description="Customer udhaar khata with settlement record." action={<button type="button" onClick={() => setShowCustomer(true)} className="rounded-xl bg-orange-600 px-4 py-2.5 text-sm font-semibold text-white">Add customer</button>} />
      {notice && <p role="status" className="mb-4 rounded-xl bg-green-50 px-4 py-3 text-sm text-green-700">{notice}</p>}
      {error && <p role="alert" className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      <div className="mb-5 grid gap-4 sm:grid-cols-2">
        <SummaryTile label="Total outstanding" value={currency(summary?.totalDue)} tone="amber" />
        <SummaryTile label="Customers with dues" value={summary?.customersWithDue || 0} tone="blue" />
      </div>
      {showCustomer && <div className="mb-5 grid gap-3 rounded-2xl border border-orange-200 bg-orange-50 p-4 sm:grid-cols-4">
        <input value={customerForm.name} onChange={(e) => setCustomerForm((c) => ({ ...c, name: e.target.value.replace(/[^\p{L}\p{M}\s.'’\-]/gu, '') }))} placeholder="Customer name" className="rounded-xl border px-3 py-2.5 text-sm" />
        <input type="tel" inputMode="numeric" maxLength={10} value={customerForm.phone} onChange={(e) => setCustomerForm((c) => ({ ...c, phone: e.target.value.replace(/\D/g, '').slice(0, 10) }))} placeholder="10-digit Nepal mobile" className="rounded-xl border px-3 py-2.5 text-sm" />
        <input value={customerForm.address} onChange={(e) => setCustomerForm((c) => ({ ...c, address: e.target.value }))} placeholder="Address" className="rounded-xl border px-3 py-2.5 text-sm" />
        <input type="number" min="0" value={customerForm.creditLimit} onChange={(e) => setCustomerForm((c) => ({ ...c, creditLimit: e.target.value }))} placeholder="Credit limit" className="rounded-xl border px-3 py-2.5 text-sm" />
        <div className="flex gap-2"><button type="button" onClick={createCustomer} className="rounded-xl bg-stone-900 px-4 py-2.5 text-sm font-semibold text-white">Save</button><button type="button" onClick={() => setShowCustomer(false)} className="rounded-xl border bg-white px-4 py-2.5 text-sm">Cancel</button></div>
      </div>}
      <div className="mb-4 rounded-2xl border p-4">
        <p className="mb-3 text-xs text-stone-500">Customer payments are applied to their oldest linked bills first. Any unlinked adjustment due is settled after those bills.</p>
        <div className="grid gap-3 sm:grid-cols-5">
        <select value={payment.customerId} onChange={(e) => setPayment((c) => ({ ...c, customerId: e.target.value }))} className="rounded-xl border px-3 py-2.5 text-sm"><option value="">Select customer</option>{customers.filter((c) => c.totalDue > 0).map((c) => <option key={c._id} value={c._id}>{c.name} · {c.phone} · Due {currency(c.totalDue)}</option>)}</select>
        <input type="number" min="0.01" value={payment.amount} onChange={(e) => setPayment((c) => ({ ...c, amount: e.target.value }))} placeholder="Amount" className="rounded-xl border px-3 py-2.5 text-sm" />
        <select value={payment.paymentMode} onChange={(e) => setPayment((c) => ({ ...c, paymentMode: e.target.value }))} className="rounded-xl border px-3 py-2.5 text-sm">{['cash','UPI','card','bank'].map((m) => <option key={m}>{m}</option>)}</select>
        <input value={payment.note} onChange={(e) => setPayment((c) => ({ ...c, note: e.target.value }))} placeholder="Note" className="rounded-xl border px-3 py-2.5 text-sm" />
        <button type="button" disabled={paymentSubmitting} onClick={receivePayment} className="rounded-xl bg-[#17110d] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">{paymentSubmitting ? 'Recording...' : 'Receive payment'}</button>
        </div>
      </div>
      <div className="mb-4 flex gap-2"><input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Search customer or phone" className="w-full rounded-xl border px-3 py-2.5 text-sm" /><select aria-label="Rows per page" value={limit} onChange={(e) => { setLimit(Number(e.target.value)); setPage(1); }} className="rounded-xl border bg-white px-2 text-sm">{[20, 50, 100].map((size) => <option key={size} value={size}>{size}</option>)}</select></div>
      {loading ? <p role="status" className="p-8 text-center text-sm text-stone-500">Loading ledger...</p> : customers.length === 0 ? <p className="rounded-xl border border-dashed p-8 text-center text-sm text-stone-500">No credit customers found.</p> :
        <SimpleTable columns={['Customer', 'Phone', 'Due', 'Status', 'Action']} rows={customers.map((c) => ({ id: c._id, cells: [<b key="n">{c.name}</b>, c.phone, currency(c.totalDue), <StatusBadge key="s" status={c.totalDue > 0 ? 'Due' : 'Paid'} />, <button key="a" type="button" onClick={() => openDetails(c)} className="text-xs font-semibold text-orange-700">View history</button>] }))} />
      }
      {total > limit && <div className="mt-3 flex items-center justify-between text-xs"><button type="button" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="rounded-lg border px-3 py-2 disabled:opacity-40">Previous</button><span>Page {page} · {total} customers</span><button type="button" disabled={page * limit >= total} onClick={() => setPage((p) => p + 1)} className="rounded-lg border px-3 py-2 disabled:opacity-40">Next</button></div>}
      {details && <div className="mt-5 rounded-2xl border bg-white p-5"><h3 className="font-semibold">{details.customer.name} · {details.customer.phone}</h3><p className="mt-1 text-sm text-amber-800">Current outstanding: {currency(details.customer.totalDue)}</p><div className="mt-3 space-y-2">{details.history.map((entry) => <p key={entry._id} className="border-b py-2 text-sm"><b>{entry.type}</b>{entry.orderId?.orderNumber ? ` · Bill ${entry.orderId.orderNumber}` : ''} · {currency(entry.amount)} · Balance {currency(entry.balanceAfter)}{entry.paymentMode ? ` · ${entry.paymentMode}` : ''} · {new Date(entry.date).toLocaleString()}</p>)}</div>{details.total > details.limit && <div className="mt-3 flex justify-between text-xs"><button type="button" disabled={details.page <= 1} onClick={() => openDetails(details.customer, details.page - 1)} className="rounded border px-3 py-2 disabled:opacity-40">Previous</button><span>Page {details.page} · {details.total} entries</span><button type="button" disabled={details.page * details.limit >= details.total} onClick={() => openDetails(details.customer, details.page + 1)} className="rounded border px-3 py-2 disabled:opacity-40">Next</button></div>}<button type="button" onClick={() => setDetails(null)} className="mt-3 rounded-lg border px-3 py-2 text-sm">Close</button></div>}
    </section>
  );
};
export default LedgerModule;
