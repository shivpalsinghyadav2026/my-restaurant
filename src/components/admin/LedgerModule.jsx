import { useCallback, useEffect, useState } from 'react';
import { SectionHeading, SimpleTable, StatusBadge, SummaryTile } from '../shared/AdminModulePrimitives';
import api, { errorMessage } from '../../services/api';

const emptyCustomer = { name: '', phone: '', address: '', creditLimit: '' };
const currency = (n) => `NPR ${Number(n || 0).toLocaleString('en-NP')}`;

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
  const [details, setDetails] = useState(null);

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const [customersResult, summaryResult] = await Promise.all([
        api.get('/ledger/customers', { params: { search: search || undefined, limit: 100 } }),
        api.get('/ledger/summary'),
      ]);
      setCustomers(customersResult.data.customers || []); setSummary(summaryResult.data.summary);
    } catch (err) { setError(errorMessage(err)); } finally { setLoading(false); }
  }, [search]);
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
    try {
      await api.post(`/ledger/customers/${payment.customerId}/payment`, payment);
      setNotice('Payment recorded.'); setPayment({ customerId: '', amount: '', paymentMode: 'cash', note: '' }); await load();
    } catch (err) { setError(errorMessage(err)); }
  };
  const openDetails = async (customer) => {
    try { const { data } = await api.get(`/ledger/customers/${customer._id || customer.id}`); setDetails(data); } catch (err) { setError(errorMessage(err)); }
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
        <input value={customerForm.name} onChange={(e) => setCustomerForm((c) => ({ ...c, name: e.target.value }))} placeholder="Customer name" className="rounded-xl border px-3 py-2.5 text-sm" />
        <input value={customerForm.phone} onChange={(e) => setCustomerForm((c) => ({ ...c, phone: e.target.value }))} placeholder="Phone" className="rounded-xl border px-3 py-2.5 text-sm" />
        <input value={customerForm.address} onChange={(e) => setCustomerForm((c) => ({ ...c, address: e.target.value }))} placeholder="Address" className="rounded-xl border px-3 py-2.5 text-sm" />
        <input type="number" min="0" value={customerForm.creditLimit} onChange={(e) => setCustomerForm((c) => ({ ...c, creditLimit: e.target.value }))} placeholder="Credit limit" className="rounded-xl border px-3 py-2.5 text-sm" />
        <div className="flex gap-2"><button type="button" onClick={createCustomer} className="rounded-xl bg-stone-900 px-4 py-2.5 text-sm font-semibold text-white">Save</button><button type="button" onClick={() => setShowCustomer(false)} className="rounded-xl border bg-white px-4 py-2.5 text-sm">Cancel</button></div>
      </div>}
      <div className="mb-4 grid gap-3 rounded-2xl border p-4 sm:grid-cols-5">
        <select value={payment.customerId} onChange={(e) => setPayment((c) => ({ ...c, customerId: e.target.value }))} className="rounded-xl border px-3 py-2.5 text-sm"><option value="">Select customer</option>{customers.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}</select>
        <input type="number" min="0.01" value={payment.amount} onChange={(e) => setPayment((c) => ({ ...c, amount: e.target.value }))} placeholder="Amount" className="rounded-xl border px-3 py-2.5 text-sm" />
        <select value={payment.paymentMode} onChange={(e) => setPayment((c) => ({ ...c, paymentMode: e.target.value }))} className="rounded-xl border px-3 py-2.5 text-sm">{['cash','UPI','card','bank'].map((m) => <option key={m}>{m}</option>)}</select>
        <input value={payment.note} onChange={(e) => setPayment((c) => ({ ...c, note: e.target.value }))} placeholder="Note" className="rounded-xl border px-3 py-2.5 text-sm" />
        <button type="button" onClick={receivePayment} className="rounded-xl bg-[#17110d] px-4 py-2.5 text-sm font-semibold text-white">Receive payment</button>
      </div>
      <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search customer or phone" className="mb-4 w-full rounded-xl border px-3 py-2.5 text-sm" />
      {loading ? <p role="status" className="p-8 text-center text-sm text-stone-500">Loading ledger...</p> : customers.length === 0 ? <p className="rounded-xl border border-dashed p-8 text-center text-sm text-stone-500">No credit customers found.</p> :
        <SimpleTable columns={['Customer', 'Phone', 'Due', 'Status', 'Action']} rows={customers.map((c) => ({ id: c._id, cells: [<b key="n">{c.name}</b>, c.phone, currency(c.totalDue), <StatusBadge key="s" status={c.totalDue > 0 ? 'Due' : 'Paid'} />, <button key="a" type="button" onClick={() => openDetails(c)} className="text-xs font-semibold text-orange-700">View history</button>] }))} />
      }
      {details && <div className="mt-5 rounded-2xl border bg-white p-5"><h3 className="font-semibold">{details.customer.name} history</h3><div className="mt-3 space-y-2">{details.history.map((entry) => <p key={entry._id} className="border-b py-2 text-sm">{entry.type} · {currency(entry.amount)} · Balance {currency(entry.balanceAfter)} · {new Date(entry.date).toLocaleString()}</p>)}</div><button type="button" onClick={() => setDetails(null)} className="mt-3 rounded-lg border px-3 py-2 text-sm">Close</button></div>}
    </section>
  );
};
export default LedgerModule;
