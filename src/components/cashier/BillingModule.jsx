import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CreditCard, Printer, RefreshCw, RotateCcw } from 'lucide-react';
import { RequiredMark, SectionHeading, StatusBadge } from '../shared/AdminModulePrimitives';
import api, { errorMessage } from '../../services/api';
import { confirmAction } from '../../services/confirmation';
import {
  getOrderHistory,
  listOrders,
  listOrderTransactions,
  recordRefund,
} from '../../services/orderApi';

const METHODS = ['Cash', 'UPI', 'Card', 'Other'];
const MONEY = (value) => `NPR ${Number(value || 0).toFixed(2)}`;
const balanceOf = (order) => Math.max(
  0,
  Number(order.grandTotal || 0) - (Number(order.amountPaid || 0) - Number(order.amountRefunded || 0))
);
const refundableOf = (order) => Math.max(
  0,
  Number(order.amountPaid || 0) - Number(order.amountRefunded || 0)
);

const makeIdempotencyKey = (kind) => {
  const identifier = globalThis.crypto?.randomUUID?.()
    || `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  return `${kind}-${identifier}`;
};

const escapeHtml = (value) => String(value ?? '')
  .replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;')
  .replaceAll("'", '&#039;');

const BillingModule = ({ user }) => {
  const [orders, setOrders] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [transactionKind, setTransactionKind] = useState('');
  const [transactionFrom, setTransactionFrom] = useState('');
  const [transactionTo, setTransactionTo] = useState('');
  const [selectedId, setSelectedId] = useState('');
  const [tab, setTab] = useState('payments');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState('Cash');
  const [reference, setReference] = useState('');
  const [refundReason, setRefundReason] = useState('');
  const [history, setHistory] = useState(null);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [restaurantName, setRestaurantName] = useState('');
  const [creditCustomers, setCreditCustomers] = useState([]);
  const [creditCustomerId, setCreditCustomerId] = useState('');
  const [creditSearch, setCreditSearch] = useState('');
  const [newCreditCustomer, setNewCreditCustomer] = useState(false);
  const [creditCustomerForm, setCreditCustomerForm] = useState({ name: '', phone: '' });
  const paymentAttempt = useRef(null);
  const refundAttempt = useRef(null);
  const isOwner = user?.role === 'owner';

  const loadOrders = useCallback(async (requestedPage = 1, silent = false) => {
    if (!silent) setLoading(true);
    setError('');
    try {
      const result = tab === 'history'
        ? await listOrderTransactions({ page: requestedPage, limit, ...(search.trim() ? { search: search.trim() } : {}), ...(transactionKind ? { kind: transactionKind } : {}), ...(transactionFrom ? { from: transactionFrom } : {}), ...(transactionTo ? { to: transactionTo } : {}) })
        : await listOrders({ page: requestedPage, limit, ...(search.trim() ? { search: search.trim() } : {}), ...(tab === 'payments' ? { paymentStatus: 'Unpaid,Partial', active: 'payments' } : {}), ...(tab === 'refunds' ? { paymentStatus: 'Partial,Paid,Refunded' } : {}), ...(tab === 'settled' ? { paymentStatus: 'Paid' } : {}) });
      if (tab === 'history') {
        if (!Array.isArray(result.transactions)) throw new Error('The transactions response did not include a list.');
        setTransactions(result.transactions);
        setOrders([]);
      } else {
        if (!Array.isArray(result.orders)) throw new Error('The orders response did not include an order list.');
        setOrders(result.orders);
        setTransactions([]);
      }
      setPage(result.page || requestedPage);
      setTotal(result.total || 0);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [search, tab, limit, transactionKind, transactionFrom, transactionTo]);

  useEffect(() => { loadOrders(page, true); }, [loadOrders, page]);
  useEffect(() => {
    const timer = window.setInterval(() => { if (document.visibilityState === 'visible') loadOrders(page, true); }, 20000);
    const onRealtimeUpdate = () => loadOrders(page, true);
    window.addEventListener('pos:refresh', onRealtimeUpdate);
    const refreshOnFocus = () => { if (document.visibilityState === 'visible') loadOrders(page, true); };
    document.addEventListener('visibilitychange', refreshOnFocus);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('pos:refresh', onRealtimeUpdate);
      document.removeEventListener('visibilitychange', refreshOnFocus);
    };
  }, [loadOrders, page]);
  useEffect(() => {
    let active = true;
    api.get('/auth/profile')
      .then(({ data }) => {
        if (active) setRestaurantName(data.restaurant?.restaurantName || '');
      })
      .catch(() => {});
    return () => { active = false; };
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      api.get('/ledger/customers', { params: { limit: 100, search: creditSearch.trim() || undefined, status: 'Active' } })
        .then(({ data }) => setCreditCustomers(data.customers || []))
        .catch(() => {});
    }, 180);
    return () => window.clearTimeout(timer);
  }, [creditSearch]);

  const selectedOrder = orders.find((order) => order._id === selectedId) || null;
  const visibleOrders = useMemo(() => orders.filter((order) => {
    const text = `${order.orderNumber} ${order.customerName || ''} ${order.tableNumber || ''}`.toLowerCase();
    const matchesSearch = text.includes(search.trim().toLowerCase());
    if (!matchesSearch) return false;
    if (tab === 'payments') return balanceOf(order) > 0 && order.status !== 'Cancelled';
    if (tab === 'refunds') return isOwner && refundableOf(order) > 0;
    return true;
  }), [orders, search, tab, isOwner]);

  const selectOrder = (order) => {
    setSelectedId(order._id);
    setAmount(String(tab === 'refunds' ? refundableOf(order) : balanceOf(order)));
    setMethod('Cash');
    setReference('');
    setCreditCustomerId('');
    setCreditSearch('');
    setNewCreditCustomer(false);
    setCreditCustomerForm({ name: '', phone: '' });
    setRefundReason('');
    setHistory(null);
    setError('');
    setNotice('');
    paymentAttempt.current = null;
    refundAttempt.current = null;
  };

  const loadHistory = async (order, historyPage = 1) => {
    setHistoryLoading(true);
    setError('');
    try {
      setHistory(await getOrderHistory(order._id, { page: historyPage, limit: 20 }));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setHistoryLoading(false);
    }
  };

  const rememberAttempt = (ref, signature, kind) => {
    if (!ref.current || ref.current.signature !== signature) {
      ref.current = { signature, key: makeIdempotencyKey(kind) };
    }
    return ref.current.key;
  };

  const submitPayment = async (event) => {
    event.preventDefault();
    if (!selectedOrder) return;
    const numericAmount = Number(amount);
    if (!Number.isFinite(numericAmount) || numericAmount < 0 || numericAmount > balanceOf(selectedOrder)) {
      setError(`Enter an amount from zero up to the remaining balance (${MONEY(balanceOf(selectedOrder))}).`);
      return;
    }
    const dueAmount = Math.max(0, balanceOf(selectedOrder) - numericAmount);
    if (dueAmount > 0 && !creditCustomerId && (!creditCustomerForm.name.trim() || !creditCustomerForm.phone.trim())) {
      setError('Remaining due needs a saved customer or a new customer name and mobile number.');
      return;
    }
    const payload = {
      orderId: selectedOrder._id,
      receivedAmount: numericAmount,
      paymentMode: method,
      ...(reference.trim() ? { reference: reference.trim() } : {}),
      ...(creditCustomerId ? { customerId: creditCustomerId } : {}),
      ...(!creditCustomerId && creditCustomerForm.name.trim() ? { customer: creditCustomerForm } : {}),
      ...(isOwner ? { allowOverLimit: true } : {}),
    };
    const signature = JSON.stringify([selectedOrder._id, payload]);
    const idempotencyKey = rememberAttempt(paymentAttempt, signature, 'payment');
    setSubmitting(true);
    setError('');
    setNotice('');
    try {
      const { data: result } = await api.post('/ledger/settle-order', payload, { headers: { 'Idempotency-Key': idempotencyKey } });
      paymentAttempt.current = null;
      setAmount(String(balanceOf(result.order)));
      setReference('');
      setCreditCustomerId('');
      setCreditSearch('');
      setNewCreditCustomer(false);
      setCreditCustomerForm({ name: '', phone: '' });
      setNotice(`Payment recorded: ${MONEY(numericAmount)} received${result.due > 0 ? ` · ${MONEY(result.due)} added to ${result.customer?.name}'s customer ledger` : ''}.`);
      await Promise.all([loadOrders(page), ...(result.customer ? [api.get('/ledger/customers', { params: { limit: 100 } }).then(({ data }) => setCreditCustomers(data.customers || []))] : [])]);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const submitRefund = async (event) => {
    event.preventDefault();
    if (!selectedOrder || !isOwner) return;
    const numericAmount = Number(amount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0 || numericAmount > refundableOf(selectedOrder)) {
      setError(`Enter an amount greater than zero and no more than refundable amount (${MONEY(refundableOf(selectedOrder))}).`);
      return;
    }
    if (!refundReason.trim()) {
      setError('A refund reason is required.');
      return;
    }
    const confirmed = await confirmAction(`Refund ${MONEY(numericAmount)} for ${selectedOrder.orderNumber}?`, {
      title: 'Confirm refund?',
      confirmLabel: 'Record refund',
    });
    if (!confirmed) return;

    const payload = {
      amount: numericAmount,
      method,
      reason: refundReason.trim(),
      ...(reference.trim() ? { reference: reference.trim() } : {}),
    };
    const signature = JSON.stringify([selectedOrder._id, payload]);
    const idempotencyKey = rememberAttempt(refundAttempt, signature, 'refund');
    setSubmitting(true);
    setError('');
    setNotice('');
    try {
      const result = await recordRefund(selectedOrder._id, payload, idempotencyKey);
      refundAttempt.current = null;
      setAmount(String(refundableOf(result.order)));
      setReference('');
      setRefundReason('');
      setNotice(`Refund recorded: ${MONEY(result.transaction.amount)}. ${result.order.paymentStatus} payment status.`);
      await Promise.all([loadOrders(page), loadHistory(selectedOrder)]);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const printReceipt = (order) => {
    const popup = window.open('', '_blank', 'width=420,height=620');
    if (!popup) {
      setError('Allow pop-ups to print the receipt.');
      return;
    }
    const rows = order.items.map((item) => `
      <tr>
        <td>${escapeHtml(item.quantity)} × ${escapeHtml(item.name)}${item.note ? `<small>${escapeHtml(item.note)}</small>` : ''}</td>
        <td>${MONEY(item.lineSubtotal)}</td>
      </tr>
    `).join('');
    const html = `<!doctype html><html><head><meta charset="utf-8"><title>${escapeHtml(order.orderNumber)}</title>
      <style>@page{size:80mm auto;margin:0}body{font:12px monospace;margin:0;color:#111}.receipt{width:80mm;padding:6mm;box-sizing:border-box}.brand{text-align:center;font:bold 18px monospace}.brand-sub{text-align:center;font-size:10px}.receipt-meta{text-align:center}table{width:100%;border-collapse:collapse}td{padding:5px 0;vertical-align:top}td:last-child{text-align:right}small{display:block;color:#666}.rule{border-top:1px dashed #333;margin:9px 0}.total{font-weight:bold;font-size:15px}</style>
        </head><body><main class="receipt"><div class="brand">${escapeHtml(restaurantName || 'Restaurant')}</div><div class="brand-sub">TAX INVOICE / RECEIPT</div><p class="receipt-meta">${escapeHtml(order.orderNumber)} · ${escapeHtml(order.orderType === 'takeaway' ? 'Takeaway' : `Table ${order.tableNumber || ''}`)}<br>${escapeHtml(order.customerName || 'Guest')}${order.customerPhone ? ` · ${escapeHtml(order.customerPhone)}` : ''}<br>${escapeHtml(new Date(order.createdAt).toLocaleString())}</p><div class="rule"></div><table>${rows}</table><div class="rule"></div><table>
      <tr><td>Subtotal</td><td>${MONEY(order.subtotal)}</td></tr>
      <tr><td>Discount</td><td>−${MONEY(order.discountAmount)}</td></tr>
      <tr><td>Tax (${Number(order.taxRate).toFixed(2)}%)</td><td>${MONEY(order.taxAmount)}</td></tr>
      <tr class="total"><td>Total</td><td>${MONEY(order.grandTotal)}</td></tr>
      <tr><td>Paid</td><td>${MONEY(order.amountPaid)}</td></tr>
      <tr><td>Refunded</td><td>${MONEY(order.amountRefunded)}</td></tr>
      <tr><td>${order.creditSaleRecorded ? 'Due in customer ledger' : 'Balance'}</td><td>${MONEY(balanceOf(order))}</td></tr></table></main></body></html>`;
    popup.document.open();
    popup.document.write(html);
    popup.document.close();
    popup.focus();
    popup.print();
  };

  return (
    <section>
      <SectionHeading title="Billing & payments" description="Record backend payments and refunds; totals are never recalculated in the browser." />
      <div className="mb-5 inline-flex rounded-full border border-green-200 bg-green-50 px-3 py-1.5 text-xs font-semibold text-green-800">
        Payments and refunds are recorded against restaurant orders
      </div>
      {notice && <p role="status" className="mb-4 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">{notice}</p>}
      {error && <p role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          {[['payments', 'Collect payment'], ['settled', 'Paid bills'], ...(isOwner ? [['refunds', 'Refunds']] : []), ['history', 'Transactions']].map(([key, label]) => (
            <button key={key} type="button" onClick={() => { setTab(key); setPage(1); setSelectedId(''); setHistory(null); }} className={`rounded-full px-4 py-2 text-xs font-semibold ${tab === key ? 'bg-stone-900 text-white' : 'bg-white text-stone-600'}`}>{label}</button>
          ))}
        </div>
        <button type="button" onClick={() => loadOrders(page)} disabled={loading} className="inline-flex items-center gap-2 rounded-lg border bg-white px-3 py-2 text-xs font-semibold disabled:opacity-50">
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Refresh
        </button>
      </div>

      <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search order number, customer or table" className="mb-4 w-full rounded-xl border bg-white px-4 py-2.5 text-sm" />
      <div className="mb-4 flex flex-wrap gap-2"><select aria-label="Rows per page" value={limit} onChange={(event) => { setLimit(Number(event.target.value)); setPage(1); setSelectedId(''); }} className="rounded-lg border bg-white px-3 py-2 text-xs">{[20, 50, 100].map((size) => <option key={size} value={size}>{size} per page</option>)}</select>{tab === 'history' && <><select aria-label="Transaction type" value={transactionKind} onChange={(event) => { setTransactionKind(event.target.value); setPage(1); }} className="rounded-lg border bg-white px-3 py-2 text-xs"><option value="">All transactions</option><option>Payment</option><option>Refund</option></select><input aria-label="Transactions from" type="date" value={transactionFrom} onChange={(event) => { setTransactionFrom(event.target.value); setPage(1); }} className="rounded-lg border px-3 py-2 text-xs" /><input aria-label="Transactions to" type="date" value={transactionTo} onChange={(event) => { setTransactionTo(event.target.value); setPage(1); }} className="rounded-lg border px-3 py-2 text-xs" /></>}</div>

      {loading ? (
        <p role="status" className="rounded-xl border bg-white p-8 text-center text-sm text-stone-500">Loading orders...</p>
      ) : (
        <div className="grid gap-5 xl:grid-cols-[minmax(18rem,0.8fr)_minmax(0,1.2fr)]">
          <div className="space-y-2">
            {tab === 'history' ? (transactions.length ? transactions.map((transaction) => <article key={transaction._id} className="rounded-xl border bg-white p-4"><div className="flex justify-between gap-3"><b>{transaction.kind} · {transaction.orderId?.orderNumber || 'Order'}</b><b>{MONEY(transaction.amount)}</b></div><p className="mt-1 text-xs text-stone-500">{transaction.method} · {new Date(transaction.createdAt).toLocaleString()}</p>{transaction.reference && <p className="mt-1 text-xs">Ref: {transaction.reference}</p>}{transaction.reason && <p className="mt-1 text-xs text-stone-600">{transaction.reason}</p>}</article>) : <p className="rounded-xl border border-dashed bg-white p-6 text-center text-sm text-stone-500">No transactions found.</p>) : visibleOrders.length === 0 ? (
              <p className="rounded-xl border border-dashed bg-white p-6 text-center text-sm text-stone-500">
                {tab === 'payments' ? 'No orders have an outstanding balance.' : tab === 'refunds' ? 'No refundable payments found.' : tab === 'settled' ? 'No paid bills found.' : 'No transactions found.'}
              </p>
            ) : visibleOrders.map((order) => (
              <button key={order._id} type="button" onClick={() => selectOrder(order)} className={`w-full rounded-xl border bg-white p-4 text-left ${selectedId === order._id ? 'border-orange-500 ring-2 ring-orange-100' : 'border-stone-200'}`}>
                <span className="flex items-start justify-between gap-3">
                  <span>
                    <b className="block text-sm">{order.orderNumber} · {order.orderType === 'takeaway' ? 'Takeaway' : `Table ${order.tableNumber || '—'}`}</b>
                    <span className="mt-1 block text-xs text-stone-500">{order.customerName || 'Guest'} · {new Date(order.createdAt).toLocaleString()}</span>
            {order.billRequestedAt && <span className="mt-1 inline-block rounded bg-amber-50 px-2 py-1 text-[10px] font-semibold text-amber-900">Bill requested</span>}
                    {order.creditSaleRecorded && <span className="mt-1 inline-block rounded bg-blue-50 px-2 py-1 text-[10px] font-semibold text-blue-800">Customer ledger · {order.customerName || 'Customer'}</span>}
                  </span>
                  <StatusBadge status={order.paymentStatus} />
                </span>
                <span className="mt-3 flex justify-between text-xs">
                  <span>Total {MONEY(order.grandTotal)}</span>
                  <b>{tab === 'refunds' ? `Refundable ${MONEY(refundableOf(order))}` : `Balance ${MONEY(balanceOf(order))}`}</b>
                </span>
              </button>
            ))}
            {total > limit && (
              <div className="flex items-center justify-between py-2">
                <button type="button" disabled={page <= 1 || loading} onClick={() => { setLoading(true); setSelectedId(''); setPage((current) => current - 1); }} className="rounded-lg border px-3 py-2 text-xs disabled:opacity-40">Previous</button>
                <span className="text-xs text-stone-500">Page {page} · {total} orders</span>
                <button type="button" disabled={page * limit >= total || loading} onClick={() => { setLoading(true); setSelectedId(''); setPage((current) => current + 1); }} className="rounded-lg border px-3 py-2 text-xs disabled:opacity-40">Next</button>
              </div>
            )}
          </div>

          {selectedOrder ? (
            <div className="rounded-2xl border border-stone-200 bg-white p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="font-semibold">{selectedOrder.orderNumber}</h3>
                  <p className="mt-1 text-xs text-stone-500">{selectedOrder.customerName || 'Guest'} · {selectedOrder.orderType === 'takeaway' ? 'Takeaway' : `Table ${selectedOrder.tableNumber || '—'}`}</p>
                </div>
                <button type="button" onClick={() => printReceipt(selectedOrder)} className="inline-flex items-center gap-1 rounded-lg border px-3 py-2 text-xs font-semibold"><Printer size={14} /> Print</button>
              </div>

              <div className="mt-4 space-y-2 border-y py-4 text-sm">
                {selectedOrder.items.map((item) => (
                  <div key={item._id || item.menuItemId} className="flex justify-between gap-3">
                    <span>{item.quantity} × {item.name}</span>
                    <span>{MONEY(item.lineSubtotal)}</span>
                  </div>
                ))}
              </div>
              <dl className="grid grid-cols-2 gap-2 py-4 text-xs">
                <dt>Subtotal</dt><dd className="text-right">{MONEY(selectedOrder.subtotal)}</dd>
                <dt>Discount</dt><dd className="text-right">−{MONEY(selectedOrder.discountAmount)}</dd>
                <dt>Tax ({Number(selectedOrder.taxRate).toFixed(2)}%)</dt><dd className="text-right">{MONEY(selectedOrder.taxAmount)}</dd>
                <dt className="font-bold">Grand total</dt><dd className="text-right font-bold">{MONEY(selectedOrder.grandTotal)}</dd>
                <dt>Paid</dt><dd className="text-right">{MONEY(selectedOrder.amountPaid)}</dd>
                <dt>Refunded</dt><dd className="text-right">{MONEY(selectedOrder.amountRefunded)}</dd>
                <dt className="font-semibold">Remaining balance</dt><dd className="text-right font-semibold">{MONEY(balanceOf(selectedOrder))}</dd>
                {selectedOrder.creditSaleRecorded && <><dt>Customer ledger due</dt><dd className="text-right">{MONEY(balanceOf(selectedOrder))}</dd></>}
              </dl>

              {tab === 'payments' && balanceOf(selectedOrder) > 0 && selectedOrder.status !== 'Cancelled' && (
                selectedOrder.creditSaleRecorded ? (
                  <p className="mt-4 rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-900">
                    This remaining balance belongs to {selectedOrder.customerName || 'the saved customer'} in the customer ledger. Record later collections from the Ledger module so the bill and customer due stay in sync.
                  </p>
                ) : <form onSubmit={submitPayment} className="space-y-3 border-t pt-4">
                  <h4 className="flex items-center gap-2 text-sm font-semibold"><CreditCard size={16} /> Add payment</h4>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <label className="text-xs font-semibold text-stone-600">Received now (NPR)<RequiredMark />
                      <input type="number" min="0" max={balanceOf(selectedOrder)} step="0.01" required value={amount} onChange={(event) => setAmount(event.target.value)} className="mt-1 block w-full rounded-lg border px-3 py-2.5 text-sm font-normal" />
                    </label>
                    <label className="text-xs font-semibold text-stone-600">Method<RequiredMark />
                      <select value={method} onChange={(event) => setMethod(event.target.value)} className="mt-1 block w-full rounded-lg border bg-white px-3 py-2.5 text-sm font-normal">
                        {METHODS.map((paymentMethod) => <option key={paymentMethod}>{paymentMethod}</option>)}
                      </select>
                    </label>
                  </div>
                  {Math.max(0, balanceOf(selectedOrder) - Number(amount || 0)) > 0 && (
                    <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
                      <p className="text-sm font-semibold text-amber-950">Remaining due: {MONEY(Math.max(0, balanceOf(selectedOrder) - Number(amount || 0)))}</p>
                      <p className="mt-1 text-xs text-amber-900">Choose an existing customer or add them now to record this due in the customer ledger.</p>
                      {!newCreditCustomer ? (
                        <div className="mt-3 grid gap-2 sm:grid-cols-[1fr_auto]">
                          <div>
                            <input aria-label="Search saved credit customers" value={creditSearch} onChange={(event) => setCreditSearch(event.target.value)} placeholder="Find customer by name or phone" className="mb-2 w-full rounded-lg border bg-white px-3 py-2 text-sm" />
                            <select required value={creditCustomerId} onChange={(event) => setCreditCustomerId(event.target.value)} className="w-full rounded-lg border bg-white px-3 py-2.5 text-sm">
                              <option value="">Select customer</option>
                              {creditCustomers.filter((customer) => `${customer.name} ${customer.phone}`.toLowerCase().includes(creditSearch.trim().toLowerCase())).map((customer) => <option key={customer._id} value={customer._id}>{customer.name} · {customer.phone} · Due {MONEY(customer.totalDue)}</option>)}
                            </select>
                          </div>
                          <button type="button" onClick={() => { setNewCreditCustomer(true); setCreditCustomerId(''); }} className="self-end rounded-lg border border-amber-300 bg-white px-3 py-2.5 text-xs font-semibold">+ New customer</button>
                        </div>
                      ) : (
                        <div className="mt-3 grid gap-2 sm:grid-cols-2">
                          <input required value={creditCustomerForm.name} onChange={(event) => setCreditCustomerForm((current) => ({ ...current, name: event.target.value.replace(/[^\p{L}\p{M}\s.'’\-]/gu, '') }))} placeholder="Customer name" className="rounded-lg border bg-white px-3 py-2.5 text-sm" />
                          <input required inputMode="numeric" maxLength={10} value={creditCustomerForm.phone} onChange={(event) => setCreditCustomerForm((current) => ({ ...current, phone: event.target.value.replace(/\D/g, '').slice(0, 10) }))} placeholder="10-digit Nepal mobile" className="rounded-lg border bg-white px-3 py-2.5 text-sm" />
                          <button type="button" onClick={() => { setNewCreditCustomer(false); setCreditCustomerForm({ name: '', phone: '' }); }} className="justify-self-start text-xs font-semibold text-stone-600">Choose a saved customer</button>
                        </div>
                      )}
                    </div>
                  )}
                  <label className="block text-xs font-semibold text-stone-600">Reference (optional)
                    <input maxLength={200} value={reference} onChange={(event) => setReference(event.target.value)} className="mt-1 block w-full rounded-lg border px-3 py-2.5 text-sm font-normal" />
                  </label>
                  <button type="submit" disabled={submitting || selectedOrder.creditSaleRecorded} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-orange-600 px-4 py-3 text-sm font-semibold text-white disabled:opacity-50">
                    {submitting ? <RefreshCw size={15} className="animate-spin" /> : <CreditCard size={15} />}
                    {submitting ? 'Recording...' : 'Record payment'}
                  </button>
                </form>
              )}

              {tab === 'refunds' && isOwner && refundableOf(selectedOrder) > 0 && (
                <form onSubmit={submitRefund} className="space-y-3 border-t pt-4">
                  <h4 className="flex items-center gap-2 text-sm font-semibold"><RotateCcw size={16} /> Record refund</h4>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <label className="text-xs font-semibold text-stone-600">Amount<RequiredMark />
                      <input type="number" min="0.01" max={refundableOf(selectedOrder)} step="0.01" required value={amount} onChange={(event) => setAmount(event.target.value)} className="mt-1 block w-full rounded-lg border px-3 py-2.5 text-sm font-normal" />
                    </label>
                    <label className="text-xs font-semibold text-stone-600">Method<RequiredMark />
                      <select value={method} onChange={(event) => setMethod(event.target.value)} className="mt-1 block w-full rounded-lg border bg-white px-3 py-2.5 text-sm font-normal">
                        {METHODS.map((paymentMethod) => <option key={paymentMethod}>{paymentMethod}</option>)}
                      </select>
                    </label>
                  </div>
                  <label className="block text-xs font-semibold text-stone-600">Reason<RequiredMark />
                    <textarea required maxLength={500} value={refundReason} onChange={(event) => setRefundReason(event.target.value)} className="mt-1 block w-full rounded-lg border px-3 py-2.5 text-sm font-normal" rows={2} />
                  </label>
                  <label className="block text-xs font-semibold text-stone-600">Reference (optional)
                    <input maxLength={200} value={reference} onChange={(event) => setReference(event.target.value)} className="mt-1 block w-full rounded-lg border px-3 py-2.5 text-sm font-normal" />
                  </label>
                  <button type="submit" disabled={submitting} className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700 disabled:opacity-50">
                    {submitting ? <RefreshCw size={15} className="animate-spin" /> : <RotateCcw size={15} />}
                    {submitting ? 'Recording...' : 'Record refund'}
                  </button>
                </form>
              )}

              {(tab === 'history' || history) && (
                <div className="mt-4 border-t pt-4">
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-semibold">Payment/refund history</h4>
                    <button type="button" disabled={historyLoading} onClick={() => loadHistory(selectedOrder)} className="text-xs font-semibold text-orange-700">{historyLoading ? 'Loading...' : 'Load history'}</button>
                  </div>
                  {!history ? (
                    <p className="mt-2 text-xs text-stone-500">Load transaction history for this order.</p>
                  ) : history.transactions?.length ? (
                    <div className="mt-2 space-y-2">
                      {history.transactions.map((transaction) => (
                        <div key={transaction._id} className="rounded-lg bg-stone-50 p-3 text-xs">
                          <div className="flex justify-between gap-2"><b>{transaction.kind} · {transaction.method}</b><b>{MONEY(transaction.amount)}</b></div>
                          <p className="mt-1 text-stone-500">{new Date(transaction.createdAt).toLocaleString()}</p>
                          {transaction.reason && <p className="mt-1 text-stone-600">{transaction.reason}</p>}
                        </div>
                      ))}
                    </div>
                  ) : <p className="mt-2 text-xs text-stone-500">No transactions recorded for this order.</p>}
                  {history && history.total > history.limit && <div className="mt-3 flex items-center justify-between text-xs"><button type="button" disabled={history.page <= 1 || historyLoading} onClick={() => loadHistory(selectedOrder, history.page - 1)} className="rounded-lg border px-3 py-2 disabled:opacity-40">Previous</button><span>Page {history.page} · {history.total} transactions</span><button type="button" disabled={history.page * history.limit >= history.total || historyLoading} onClick={() => loadHistory(selectedOrder, history.page + 1)} className="rounded-lg border px-3 py-2 disabled:opacity-40">Next</button></div>}
                </div>
              )}
            </div>
          ) : (
            <p className="rounded-2xl border border-dashed bg-white p-8 text-center text-sm text-stone-500">Select an order to view its backend totals and payment actions.</p>
          )}
        </div>
      )}
    </section>
  );
};

export default BillingModule;
