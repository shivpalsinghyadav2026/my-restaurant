import { useState } from 'react';
import { Printer } from 'lucide-react';
import { DemoNotice, FieldError, RequiredMark, SectionHeading, SimpleTable, StatusBadge, SummaryTile } from '../shared/AdminModulePrimitives';
import { GST, currency, getTableNumber, usePos } from '../../store/PosStore';
import { confirmAction } from '../../services/confirmation';

const MODES = ['Cash', 'UPI', 'Card', 'Credit'];

const escapeHtml = (value) => String(value ?? '')
  .replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;')
  .replaceAll("'", '&#039;');

const money = (value) => `NPR ${Number(value || 0).toFixed(2)}`;

const getRestaurantSettings = () => {
  try {
    return JSON.parse(localStorage.getItem('koppee-settings')) || {};
  } catch {
    return {};
  }
};

const buildReceiptHtml = (bill) => {
  const settings = getRestaurantSettings();
  const details = settings.details || {};
  const items = bill.items || [];
  const status = bill.refunded ? 'REFUND' : bill.paid ? 'PAID' : 'DUE';
  const itemRows = items.map((item) => `
    <tr>
      <td>${escapeHtml(item.qty)} × ${escapeHtml(item.name)}${item.note ? `<small>${escapeHtml(item.note)}</small>` : ''}</td>
      <td>${money(item.price * item.qty)}</td>
    </tr>
  `).join('');

  return `<!doctype html>
    <html>
      <head>
        <meta charset="utf-8">
        <title>${escapeHtml(bill.id)} - Restaurant Bill</title>
        <style>
          @page { size: 80mm auto; margin: 0; }
          * { box-sizing: border-box; }
          body { margin: 0; background: #fff; color: #111; font-family: "Courier New", monospace; }
          .receipt { width: 80mm; padding: 7mm 5mm; margin: 0 auto; font-size: 12px; line-height: 1.45; }
          .center { text-align: center; }
          .brand { font-size: 22px; font-weight: 700; letter-spacing: 1px; }
          .muted { color: #555; }
          .line { border-top: 1px dashed #333; margin: 9px 0; }
          table { width: 100%; border-collapse: collapse; }
          th { text-align: left; border-bottom: 1px dashed #333; padding-bottom: 5px; }
          th:last-child, td:last-child { text-align: right; }
          td { padding: 5px 0; vertical-align: top; }
          small { display: block; color: #666; font-size: 10px; }
          .totals td { padding: 3px 0; }
          .grand { font-size: 16px; font-weight: 700; border-top: 1px dashed #333; }
          .status { display: inline-block; border: 1px solid #111; padding: 2px 7px; font-weight: 700; }
          .footer { margin-top: 12px; text-align: center; font-size: 10px; }
          @media print { .receipt { width: 80mm; } }
        </style>
      </head>
      <body>
        <div class="receipt">
          <div class="center">
            <div class="brand">${escapeHtml(details.name || 'KOPPEE RESTAURANT')}</div>
            <div>${escapeHtml(details.address || 'New Delhi')}</div>
            <div>${escapeHtml(details.phone || '+91 98765 43210')}</div>
            ${details.gst ? `<div>GST / Tax: ${escapeHtml(details.gst)}%</div>` : ''}
          </div>
          <div class="line"></div>
          <div><b>Bill:</b> ${escapeHtml(bill.id)}</div>
          <div><b>Table:</b> ${escapeHtml(bill.tableNumber || `T-${String(bill.tableId).padStart(2, '0')}`)}</div>
          <div><b>Date:</b> ${escapeHtml(new Date(bill.at).toLocaleString('en-NP'))}</div>
          ${bill.customer ? `<div><b>Customer:</b> ${escapeHtml(bill.customer)}</div>` : ''}
          ${bill.dueDate ? `<div><b>Due date:</b> ${escapeHtml(bill.dueDate)}</div>` : ''}
          <div class="line"></div>
          <table>
            <thead><tr><th>ITEM</th><th>AMOUNT</th></tr></thead>
            <tbody>${itemRows}</tbody>
          </table>
          <div class="line"></div>
          <table class="totals">
            <tr><td>Subtotal</td><td>${money(bill.sub)}</td></tr>
            ${bill.discount ? `<tr><td>Discount</td><td>- ${money(bill.discount)}</td></tr>` : ''}
            <tr><td>GST (5%)</td><td>${money(bill.tax)}</td></tr>
            <tr class="grand"><td>TOTAL</td><td>${money(bill.total)}</td></tr>
          </table>
          <div class="line"></div>
          <div><b>Payment:</b> ${escapeHtml(bill.mode)}</div>
          <div><b>Status:</b> <span class="status">${status}</span></div>
          ${bill.settledMode ? `<div><b>Settled via:</b> ${escapeHtml(bill.settledMode)}</div>` : ''}
          <div class="footer">Thank you! Please visit again.<br>Powered by Koppee POS</div>
        </div>
      </body>
    </html>`;
};

const BillingModule = () => {
  const { open, orders, bills, tables, todayBills, generateBill, refundBill } = usePos();
  const [tab, setTab] = useState('new');
  const [sel, setSel] = useState('');
  const [mode, setMode] = useState('Cash');
  const [discount, setDiscount] = useState(0);
  const [customer, setCustomer] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [query, setQuery] = useState('');
  const [counted, setCounted] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const order = open.find((o) => o.id === sel);
  const sub = order ? order.items.reduce((a, i) => a + i.price * i.qty, 0) : 0;
  const after = Math.max(sub - Number(discount || 0), 0);
  const total = after * (1 + GST);
  const sum = (m) => todayBills.filter((b) => b.mode === m).reduce((a, b) => a + b.total, 0);
  const cash = sum('Cash') + todayBills.filter((b) => b.settledMode === 'Cash').reduce((a, b) => a + b.total, 0);
  const digital = sum('UPI') + sum('Card');
  const due = sum('Credit');

  const submit = () => {
    if (!sel) {
      setError('Please select an order.');
      return;
    }
    if (mode === 'Credit' && (!customer.trim() || !dueDate)) {
      setError('Customer name and due date are required for credit.');
      return;
    }
    const bill = generateBill(sel, { mode, discount: Number(discount || 0), customer, dueDate });
    if (!bill) {
      setError('Bill could not be generated. Please select a valid order.');
      return;
    }
    setError('');
    setNotice(`Bill ${bill.id} generated successfully.`);
    setSel(''); setDiscount(0); setCustomer(''); setDueDate(''); setMode('Cash');
    setTab('today');
    printBill(bill);
  };
  const printBill = (b) => {
    const w = window.open('', '_blank', 'width=420,height=620');
    if (!w) {
      setError('Pop-up blocked. Allow pop-ups and use Reprint.');
      return;
    }
    w.document.open();
    const printableBill = {
      ...b,
      tableNumber: b.tableNumber || getTableNumber(tables, b.tableId),
      items: b.items || orders.find((order) => order.id === b.orderId)?.items || [],
    };
    w.document.write(buildReceiptHtml(printableBill));
    w.document.close();
    w.focus();
    w.print();
  };
  const refund = async (bill) => {
    if (bill.refunded) return;
    const confirmed = await confirmAction(`Refund bill ${bill.id}?`, {
      title: 'Refund bill?',
      confirmLabel: 'Refund',
    });
    if (confirmed) refundBill(bill.id);
  };
  const searched = bills.filter((b) => `${b.id} ${b.tableNumber || getTableNumber(tables, b.tableId)} ${b.customer}`.toLowerCase().includes(query.toLowerCase()));

  return (
    <section>
      <SectionHeading title="Billing & payments" description="Generate bills, take payment, reprint and close the shift." />
      {notice && <DemoNotice message={notice} />}
      <div className="mb-5 flex gap-2">
        {[['new', 'New bill'], ['today', "Today's bills"], ['shift', 'Shift closing']].map(([k, l]) => (
          <button key={k} type="button" onClick={() => setTab(k)} className={`rounded-full px-4 py-1.5 text-xs font-semibold ${tab === k ? 'bg-[#17110d] text-white' : 'bg-white text-stone-600'}`}>{l}</button>
        ))}
      </div>

      {tab === 'new' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-stone-200 bg-white p-5">
            <h3 className="mb-3 font-semibold">Select order</h3>
            {open.length === 0 && <p className="text-sm text-stone-500">No open orders.</p>}
            {open.map((o) => (
              <button key={o.id} type="button" onClick={() => setSel(o.id)} className={`mb-2 flex w-full items-center justify-between rounded-xl border px-4 py-3 text-left text-sm ${sel === o.id ? 'border-orange-500 bg-orange-50' : ''}`}>
                <span>{o.id} · Table {o.tableNumber || getTableNumber(tables, o.tableId)} {o.billRequested && <b className="ml-2 text-blue-700">Bill requested</b>}</span>
                <StatusBadge status={o.status} />
              </button>
            ))}
          </div>
          {order && (
            <div className="rounded-2xl border border-stone-200 bg-white p-5 text-sm">
              {order.items.map((i) => <p key={i.name} className="flex justify-between"><span>{i.qty} × {i.name}</span><span>{currency(i.qty * i.price)}</span></p>)}
              <hr className="my-3" />
              <p className="flex justify-between"><span>Subtotal</span><span>{currency(sub)}</span></p>
              <label className="mt-2 flex items-center justify-between">Discount (NPR)
                <input type="number" min="0" value={discount} onChange={(e) => setDiscount(e.target.value)} className="w-24 rounded-lg border px-2 py-1 text-right" />
              </label>
              <p className="mt-2 flex justify-between"><span>GST 5%</span><span>{currency(after * GST)}</span></p>
              <p className="mt-2 flex justify-between text-lg font-bold"><span>Total</span><span>{currency(total)}</span></p>
              <div className="mt-4 grid grid-cols-4 gap-2">
                {MODES.map((m) => <button key={m} type="button" onClick={() => setMode(m)} className={`rounded-lg border py-2 text-xs font-semibold ${mode === m ? 'border-orange-500 bg-orange-50 text-orange-700' : ''}`}>{m === 'Credit' ? 'Credit (Udhaar)' : m}</button>)}
              </div>
              {mode === 'Credit' && (
                <div className="mt-3 space-y-2">
                  <label className="block text-xs font-semibold text-stone-500">Customer name<RequiredMark />
                    <input required value={customer} onChange={(e) => setCustomer(e.target.value)} placeholder="Customer name" className="mt-1 w-full rounded-lg border px-3 py-2" />
                  </label>
                  <label className="block text-xs font-semibold text-stone-500">Due date<RequiredMark />
                    <input required type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className="mt-1 w-full rounded-lg border px-3 py-2" />
                  </label>
                </div>
              )}
              <FieldError message={error} />
              <button type="button" onClick={submit} className="mt-4 w-full rounded-xl bg-orange-600 py-3 font-semibold text-white">Generate bill & take payment</button>
            </div>
          )}
        </div>
      )}

      {tab === 'today' && (
        <>
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by bill, table or customer" className="mb-4 w-full rounded-xl border border-stone-200 bg-white px-4 py-2.5 text-sm" />
          <SimpleTable columns={['Bill', 'Table', 'Amount', 'Mode', 'Status', 'Actions']}
            rows={searched.map((b) => ({ id: b.id, cells: [<b key="i">{b.id}</b>, `Table ${b.tableNumber || getTableNumber(tables, b.tableId)}`, currency(b.total), b.mode, <StatusBadge key="s" status={b.refunded ? 'Refunded' : b.paid ? 'Paid' : 'Due'} />,
              <span key="actions" className="flex gap-3">
                <button type="button" onClick={() => printBill(b)} className="inline-flex items-center gap-1 text-xs font-semibold text-orange-700"><Printer size={14} /> Reprint</button>
                {b.paid && !b.refunded && <button type="button" onClick={() => refund(b)} className="text-xs font-semibold text-red-600">Refund</button>}
              </span>] }))} />
        </>
      )}

      {tab === 'shift' && (
        <div className="max-w-md space-y-3">
          <SummaryTile label="Cash collected" value={currency(cash)} tone="green" />
          <SummaryTile label="UPI / Card collected" value={currency(digital)} tone="blue" />
          <SummaryTile label="Total due (udhaar)" value={currency(due)} tone="amber" />
          <input type="number" value={counted} onChange={(e) => setCounted(e.target.value)} placeholder="Cash counted in drawer (NPR)" className="w-full rounded-xl border border-stone-200 bg-white px-4 py-2.5 text-sm" />
          {counted !== '' && <p className={`text-sm font-semibold ${Math.round(Number(counted) - cash) === 0 ? 'text-green-700' : 'text-red-600'}`}>Difference: {currency(Number(counted) - cash)} {Math.round(Number(counted) - cash) === 0 ? '(matched)' : '(mismatch)'}</p>}
        </div>
      )}
    </section>
  );
};
export default BillingModule;
