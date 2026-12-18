import { useCallback, useEffect, useMemo, useState } from 'react';
import { Clock3, Eye, Plus, Printer, RefreshCw, X } from 'lucide-react';
import { FieldError, RequiredMark, SectionHeading, StatusBadge } from '../shared/AdminModulePrimitives';
import { getTableNumber, usePos } from '../../store/PosStore';
import api, { errorMessage } from '../../services/api';
import { confirmAction } from '../../services/confirmation';
import {
  confirmOrder,
  createOrder,
  getOrderHistory,
  listOrders,
  listKitchenTickets,
  updateOrder,
  updateOrderStatus,
  updateOrderItemStatus,
  requestOrderBill,
  getTaxSettings,
  updateTaxSettings,
} from '../../services/orderApi';

const ORDER_STATUSES = ['Pending', 'Confirmed', 'Preparing', 'Ready', 'Served', 'Completed', 'Cancelled'];
const PAYMENT_STATUSES = ['Unpaid', 'Partial', 'Paid', 'Refunded'];
const MONEY = (value) => `NPR ${Number(value || 0).toFixed(2)}`;
const orderLocation = (order, tables) => (
  order.orderType === 'takeaway'
    ? 'Takeaway'
    : `Table ${order.tableNumber || getTableNumber(tables, order.tableId)}`
);

const OrdersModule = ({ user }) => {
  const { tables, tablesError, loadTables } = usePos();
  const [menu, setMenu] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [menuLoading, setMenuLoading] = useState(true);
  const [actingId, setActingId] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [orderType, setOrderType] = useState('dine-in');
  const [tableId, setTableId] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [cart, setCart] = useState({});
  const [itemNotes, setItemNotes] = useState({});
  const [discountType, setDiscountType] = useState('none');
  const [discountValue, setDiscountValue] = useState('0');
  const [editingOrder, setEditingOrder] = useState(null);
  const [taxRate, setTaxRate] = useState('');
  const [taxSaving, setTaxSaving] = useState(false);
  const [filters, setFilters] = useState({ search: '', status: '', paymentStatus: '', from: '', to: '' });
  const [appliedFilters, setAppliedFilters] = useState({});
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [total, setTotal] = useState(0);
  const [history, setHistory] = useState(null);
  const [historyLoading, setHistoryLoading] = useState(false);
  const owner = user?.role === 'owner';
  const canDiscount = ['owner', 'manager'].includes(user?.role);
  const lines = useMemo(() => menu
    .filter((item) => Number(cart[item._id]) > 0)
    .map((item) => ({
      menuItemId: item._id,
      quantity: Number(cart[item._id]),
      note: itemNotes[item._id] || '',
    })), [menu, cart, itemNotes]);
  const categories = useMemo(() => [...new Set(menu.map((item) => item.cat || 'Uncategorized'))], [menu]);

  const loadOrderPage = useCallback(async (requestedPage = 1, silent = false) => {
    if (!silent) setLoading(true);
    setError('');
    try {
      const hasHistoryFilters = Boolean(appliedFilters.status || appliedFilters.paymentStatus || appliedFilters.from || appliedFilters.to || appliedFilters.search);
      const result = await listOrders({ ...appliedFilters, ...(hasHistoryFilters ? {} : { active: true }), page: requestedPage, limit });
      if (!Array.isArray(result.orders)) throw new Error('The orders response did not include an order list.');
      setOrders(result.orders);
      setTotal(result.total || 0);
      setPage(result.page || requestedPage);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [appliedFilters, limit]);

  useEffect(() => {
    let active = true;
    const loadMenu = async () => {
      try {
        const { data } = await api.get('/menu', { params: { status: 'active' } });
        if (!data.success || !Array.isArray(data.menus)) {
          throw new Error(data.message || 'The menu response was invalid.');
        }
        if (active) setMenu(data.menus.filter((item) => item.status === 'active'));
      } catch (err) {
        if (active) setError(errorMessage(err));
      } finally {
        if (active) setMenuLoading(false);
      }
    };
    loadMenu();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    loadOrderPage(page, true);
  }, [loadOrderPage, page]);

  // Keep waiter status and ready items current across separate POS devices.
  // The API remains authoritative; polling is bounded to this module's page.
  useEffect(() => {
    const timer = window.setInterval(() => { if (document.visibilityState === 'visible') loadOrderPage(page, true); }, 15000);
    const onRealtimeUpdate = () => loadOrderPage(page, true);
    window.addEventListener('pos:refresh', onRealtimeUpdate);
    const refreshOnFocus = () => { if (document.visibilityState === 'visible') loadOrderPage(page, true); };
    document.addEventListener('visibilitychange', refreshOnFocus);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('pos:refresh', onRealtimeUpdate);
      document.removeEventListener('visibilitychange', refreshOnFocus);
    };
  }, [loadOrderPage, page]);

  useEffect(() => {
    if (!owner) return undefined;
    let active = true;
    getTaxSettings()
      .then((result) => { if (active) setTaxRate(String(result.taxRate)); })
      .catch((err) => { if (active) setError(errorMessage(err)); });
    return () => { active = false; };
  }, [owner]);

  const resetForm = () => {
    setOrderType('dine-in');
    setTableId('');
    setCustomerName('');
    setCustomerPhone('');
    setCart({});
    setItemNotes({});
    setDiscountType('none');
    setDiscountValue('0');
    setEditingOrder(null);
  };

  const applyFilters = (event) => {
    event.preventDefault();
    const next = Object.fromEntries(Object.entries(filters).filter(([, value]) => value !== ''));
    setLoading(true);
    setAppliedFilters(next);
    setPage(1);
  };

  const changeQuantity = (id, delta) => {
    setCart((current) => {
      const quantity = Math.max(0, Math.min(1000, Number(current[id] || 0) + delta));
      const next = { ...current };
      if (quantity) next[id] = quantity;
      else delete next[id];
      return next;
    });
  };

  const edit = (order) => {
    setEditingOrder(order);
    setOrderType(order.orderType);
    setTableId(order.tableId ? String(order.tableId) : '');
    setCustomerName(order.customerName || '');
    setCustomerPhone(order.customerPhone || '');
    setCart(Object.fromEntries(order.items.map((item) => [String(item.menuItemId), item.quantity])));
    setItemNotes(Object.fromEntries(order.items.map((item) => [String(item.menuItemId), item.note || ''])));
    setDiscountType(order.discountType || 'none');
    setDiscountValue(String(order.discountValue || 0));
    setError('');
    setNotice('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const submitOrder = async (event) => {
    event.preventDefault();
    setError('');
    setNotice('');
    if (!lines.length) {
      setError('Add at least one active menu item.');
      return;
    }
    if (orderType === 'dine-in' && !tableId) {
      setError('Select a table for a dine-in order.');
      return;
    }
    if (orderType === 'takeaway' && editingOrder?.orderType === 'dine-in') {
      setError('Order type and table cannot be changed after creation.');
      return;
    }
    const discount = {
      type: discountType,
      value: Number(discountValue || 0),
    };
    if (!Number.isFinite(discount.value) || discount.value < 0 || (discount.type === 'percentage' && discount.value > 100)) {
      setError('Enter a valid discount amount or percentage.');
      return;
    }

    const confirmed = await confirmAction(
      `${editingOrder ? 'Save changes to' : 'Create'} ${editingOrder?.orderNumber || 'this order'}?`,
      { title: editingOrder ? 'Update order?' : 'Create order?', confirmLabel: editingOrder ? 'Save changes' : 'Create order' }
    );
    if (!confirmed) return;

    setSaving(true);
    try {
      const common = {
        items: lines,
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
      };
      if (canDiscount) common.discount = discount;

      if (editingOrder) {
        await updateOrder(editingOrder._id, common);
        setNotice(`${editingOrder.orderNumber} updated.`);
      } else {
        const payload = {
          ...common,
          orderType,
          ...(orderType === 'dine-in' ? { tableId } : {}),
        };
        const result = await createOrder(payload);
        setNotice(`${result.order.orderNumber} created. Confirm the order to generate its KOT.`);
      }
      resetForm();
      await Promise.all([loadOrderPage(page), loadTables()]);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const saveTaxRate = async (event) => {
    event.preventDefault();
    const value = Number(taxRate);
    if (!Number.isFinite(value) || value < 0 || value > 100) {
      setError('Tax rate must be between 0 and 100.');
      return;
    }
    setTaxSaving(true);
    setError('');
    try {
      const result = await updateTaxSettings(value);
      setTaxRate(String(result.taxRate));
      setNotice('Restaurant tax setting saved. Existing orders keep their saved tax snapshot.');
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setTaxSaving(false);
    }
  };

  const performAction = async (order, action) => {
    if (action === 'cancel') {
      const confirmed = await confirmAction(`Cancel ${order.orderNumber}?`, {
        title: 'Cancel order?',
        confirmLabel: 'Cancel order',
      });
      if (!confirmed) return;
    }
    setActingId(order._id);
    setError('');
    setNotice('');
    try {
      if (action === 'confirm') {
        await confirmOrder(order._id);
        setNotice(`${order.orderNumber} confirmed and its KOT was generated.`);
      } else if (action === 'bill-request') {
        await requestOrderBill(order._id);
        setNotice(`Bill request sent for ${order.orderNumber}.`);
      } else {
        const payload = action === 'cancel'
          ? { status: 'Cancelled', reason: 'Cancelled from the Orders workspace.' }
          : { status: action };
        await updateOrderStatus(order._id, payload);
        setNotice(`${order.orderNumber} marked ${action.toLowerCase()}.`);
      }
      await Promise.all([loadOrderPage(page), loadTables()]);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setActingId('');
    }
  };

  const openHistory = async (order, historyPage = 1) => {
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

  const printTicket = async (order) => {
    setError('');
    try {
      const result = await listKitchenTickets({ orderId: order._id, limit: 100 });
      const ticket = result.tickets?.[0];
      if (!ticket) throw new Error('No KOT is available for this order yet.');
      const popup = window.open('', '_blank', 'width=380,height=600');
      if (!popup) throw new Error('Allow pop-ups to print the KOT.');
      const content = [
        `KOT ${ticket.ticketNumber}`,
        `${ticket.orderNumber} · ${orderLocation(order, tables)}`,
        new Date(ticket.createdAt).toLocaleString(),
        '------------------------------',
        ...ticket.items.map((item) => `${item.quantity} x ${item.name}${item.note ? ` — ${item.note}` : ''}`),
      ].join('\n');
      popup.document.write(`<pre style="font:14px monospace;white-space:pre-wrap">${content.replaceAll('&', '&amp;').replaceAll('<', '&lt;')}</pre>`);
      popup.document.close();
      popup.print();
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const role = user?.role;
  const canCreate = ['owner', 'manager', 'waiter', 'cashier'].includes(role);
  const canPrintTicket = ['owner', 'manager', 'waiter'].includes(role);
  const filteredOrders = orders;

  return (
    <section>
      <SectionHeading title="Orders & KOT" description="Live restaurant orders. Totals and item prices come from the backend." />
      <div className="mb-5 inline-flex rounded-full border border-green-200 bg-green-50 px-3 py-1.5 text-xs font-semibold text-green-800">
        Live backend data · sample orders in koppee-pos are kept separate
      </div>

      {owner && (
        <form onSubmit={saveTaxRate} className="mb-5 flex flex-wrap items-end gap-3 rounded-2xl border border-stone-200 bg-white p-4">
          <label className="text-xs font-semibold text-stone-600">
            Restaurant tax rate (%)<RequiredMark />
            <input type="number" min="0" max="100" step="0.01" value={taxRate} onChange={(event) => setTaxRate(event.target.value)} className="mt-1 block w-36 rounded-lg border px-3 py-2 text-sm" />
          </label>
          <button type="submit" disabled={taxSaving} className="rounded-lg bg-stone-900 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">
            {taxSaving ? 'Saving...' : 'Save tax'}
          </button>
        </form>
      )}

      {notice && <p role="status" className="mb-4 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">{notice}</p>}
      <FieldError message={error || tablesError} />

      {canCreate && (
        <form onSubmit={submitOrder} className="mb-6 grid gap-6 xl:grid-cols-[minmax(0,1.3fr)_minmax(18rem,0.7fr)]">
          <div className="rounded-2xl border border-stone-200 bg-white p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h3 className="font-semibold text-stone-900">{editingOrder ? `Edit ${editingOrder.orderNumber}` : 'Create order'}</h3>
              <div className="flex rounded-lg border p-1 text-xs">
                {['dine-in', 'takeaway'].map((type) => (
                  <button
                    key={type}
                    type="button"
                    disabled={Boolean(editingOrder)}
                    onClick={() => setOrderType(type)}
                    className={`rounded-md px-3 py-1.5 capitalize ${orderType === type ? 'bg-stone-900 text-white' : 'text-stone-600'} disabled:opacity-60`}
                  >
                    {type}
                  </button>
                ))}
              </div>
            </div>

            {orderType === 'dine-in' && (
              <label className="mb-4 block text-xs font-semibold text-stone-600">
                Table<RequiredMark />
                <select required value={tableId} disabled={Boolean(editingOrder)} onChange={(event) => setTableId(event.target.value)} className="mt-1.5 w-full rounded-xl border bg-white px-3 py-2.5 text-sm font-normal">
                  <option value="">Select a table</option>
                  {tables.map((table) => (
                    <option key={table.id} value={table.id} disabled={table.status === 'cleaning'}>
                      {table.tableNumber}{table.tableName ? ` · ${table.tableName}` : ''} · {table.status}
                    </option>
                  ))}
                </select>
              </label>
            )}

            {menuLoading ? (
              <p role="status" className="py-6 text-sm text-stone-500">Loading active menu...</p>
            ) : menu.length === 0 ? (
              <p className="rounded-xl bg-amber-50 p-4 text-sm text-amber-800">No active menu items are available for this restaurant.</p>
            ) : (
              <div className="max-h-[28rem] space-y-5 overflow-y-auto pr-1">
                {categories.map((category) => (
                  <div key={category}>
                    <h4 className="mb-2 text-xs font-bold uppercase tracking-wide text-stone-500">{category}</h4>
                    <div className="space-y-2">
                      {menu.filter((item) => (item.cat || 'Uncategorized') === category).map((item) => (
                        <div key={item._id} className="rounded-xl border border-stone-100 p-3">
                          <div className="flex items-center justify-between gap-3">
                            <span className="text-sm font-medium">{item.name} · {MONEY(item.price)}</span>
                            <span className="flex items-center gap-2">
                              <button type="button" aria-label={`Decrease ${item.name}`} onClick={() => changeQuantity(item._id, -1)} className="h-8 w-8 rounded-lg border">−</button>
                              <b className="w-5 text-center text-sm">{cart[item._id] || 0}</b>
                              <button type="button" aria-label={`Increase ${item.name}`} onClick={() => changeQuantity(item._id, 1)} className="h-8 w-8 rounded-lg border">+</button>
                            </span>
                          </div>
                          {cart[item._id] > 0 && (
                            <input
                              value={itemNotes[item._id] || ''}
                              maxLength={500}
                              onChange={(event) => setItemNotes((current) => ({ ...current, [item._id]: event.target.value }))}
                              placeholder="Item note (optional)"
                              className="mt-2 w-full rounded-lg border px-3 py-2 text-xs"
                            />
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-stone-200 bg-white p-5">
            <h3 className="mb-4 font-semibold text-stone-900">Order details</h3>
            <div className="space-y-3">
              <label className="block text-xs font-semibold text-stone-600">
                Customer name
                <input maxLength={120} value={customerName} onChange={(event) => setCustomerName(event.target.value)} className="mt-1.5 w-full rounded-lg border px-3 py-2.5 text-sm font-normal" />
              </label>
              <label className="block text-xs font-semibold text-stone-600">
                Customer phone
                <input maxLength={30} value={customerPhone} onChange={(event) => setCustomerPhone(event.target.value)} className="mt-1.5 w-full rounded-lg border px-3 py-2.5 text-sm font-normal" />
              </label>
              {canDiscount && (
                <div className="grid grid-cols-[1fr_1fr] gap-3">
                  <label className="text-xs font-semibold text-stone-600">
                    Discount type
                    <select value={discountType} onChange={(event) => setDiscountType(event.target.value)} className="mt-1.5 w-full rounded-lg border bg-white px-3 py-2.5 text-sm font-normal">
                      <option value="none">No discount</option>
                      <option value="flat">Flat amount</option>
                      <option value="percentage">Percentage</option>
                    </select>
                  </label>
                  <label className="text-xs font-semibold text-stone-600">
                    Discount {discountType === 'percentage' ? '(%)' : '(NPR)'}
                    <input type="number" min="0" max={discountType === 'percentage' ? 100 : undefined} step="0.01" disabled={discountType === 'none'} value={discountValue} onChange={(event) => setDiscountValue(event.target.value)} className="mt-1.5 w-full rounded-lg border px-3 py-2.5 text-sm font-normal disabled:bg-stone-100" />
                  </label>
                  {role === 'manager' && <p className="col-span-2 text-xs text-stone-500">Discounts require the Owner to authorize your account.</p>}
                </div>
              )}
            </div>
            <p className="mt-4 rounded-lg bg-blue-50 px-3 py-2 text-xs leading-5 text-blue-800">
              Final price, tax and total are calculated and returned by the backend after saving.
            </p>
            <FieldError message={error} />
            <div className="mt-4 flex gap-2">
              <button type="submit" disabled={saving || !lines.length || menuLoading} className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-orange-600 px-4 py-3 text-sm font-semibold text-white disabled:opacity-50">
                {saving ? <RefreshCw size={16} className="animate-spin" /> : <Plus size={16} />}
                {saving ? 'Saving...' : editingOrder ? 'Save order' : 'Create pending order'}
              </button>
              {editingOrder && (
                <button type="button" disabled={saving} onClick={resetForm} aria-label="Cancel edit" className="rounded-xl border px-3 text-stone-600"><X size={18} /></button>
              )}
            </div>
          </div>
        </form>
      )}

      <div className="rounded-2xl border border-stone-200 bg-white p-4 sm:p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-semibold text-stone-900">Restaurant orders</h3>
            <p className="mt-1 text-xs text-stone-500">{total} matching order(s)</p>
          </div>
          <button type="button" onClick={() => loadOrderPage(page)} disabled={loading} className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold disabled:opacity-50">
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Refresh
          </button>
          <select aria-label="Orders per page" value={limit} onChange={(event) => { setLimit(Number(event.target.value)); setPage(1); }} className="rounded-lg border bg-white px-3 py-2 text-xs">{[20, 50, 100].map((size) => <option key={size} value={size}>{size} per page</option>)}</select>
        </div>

        <form onSubmit={applyFilters} className="mb-5 grid gap-2 sm:grid-cols-2 lg:grid-cols-6">
          <input value={filters.search} onChange={(event) => setFilters((current) => ({ ...current, search: event.target.value }))} placeholder="Search number, customer, table" className="rounded-lg border px-3 py-2 text-sm lg:col-span-2" />
          <select value={filters.status} onChange={(event) => setFilters((current) => ({ ...current, status: event.target.value }))} className="rounded-lg border bg-white px-3 py-2 text-sm">
            <option value="">All order statuses</option>
            {ORDER_STATUSES.map((status) => <option key={status}>{status}</option>)}
          </select>
          <select value={filters.paymentStatus} onChange={(event) => setFilters((current) => ({ ...current, paymentStatus: event.target.value }))} className="rounded-lg border bg-white px-3 py-2 text-sm">
            <option value="">All payment statuses</option>
            {PAYMENT_STATUSES.map((status) => <option key={status}>{status}</option>)}
          </select>
          <input type="date" aria-label="From date" value={filters.from} onChange={(event) => setFilters((current) => ({ ...current, from: event.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
          <input type="date" aria-label="To date" value={filters.to} onChange={(event) => setFilters((current) => ({ ...current, to: event.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
          <button type="submit" className="rounded-lg bg-stone-900 px-4 py-2 text-sm font-semibold text-white sm:col-span-2 lg:col-span-6">Apply filters</button>
        </form>

        {loading ? (
          <p role="status" className="py-10 text-center text-sm text-stone-500">Loading restaurant orders...</p>
        ) : filteredOrders.length === 0 ? (
          <p className="rounded-xl border border-dashed p-8 text-center text-sm text-stone-500">No backend orders match these filters. Create an order above or clear the filters.</p>
        ) : (
          <div className="space-y-3">
            {filteredOrders.map((order) => {
              const isActing = actingId === order._id;
              const canCancel = ['owner', 'manager'].includes(role)
                || (['waiter', 'cashier'].includes(role) && order.status === 'Pending' && String(order.createdBy) === String(user?.id));
              const canServe = ['owner', 'manager', 'waiter'].includes(role) && order.status === 'Ready';
              const canComplete = ['owner', 'manager', 'cashier'].includes(role) && order.status === 'Served' && order.paymentStatus === 'Paid';
              const remaining = Math.max(0, Number(order.grandTotal) - (Number(order.amountPaid || 0) - Number(order.amountRefunded || 0)));
              return (
                <article key={order._id} className="rounded-xl border border-stone-200 p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h4 className="font-semibold text-stone-900">{order.orderNumber} · {orderLocation(order, tables)}</h4>
                      <p className="mt-1 flex items-center gap-1 text-xs text-stone-500"><Clock3 size={13} /> {new Date(order.createdAt).toLocaleString()}</p>
                      {order.customerName && <p className="mt-1 text-xs text-stone-600">{order.customerName}{order.customerPhone ? ` · ${order.customerPhone}` : ''}</p>}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <StatusBadge status={order.status} />
                      <StatusBadge status={order.paymentStatus} />
                    </div>
                  </div>
                  <div className="mt-3 space-y-1 border-t border-stone-100 pt-3 text-sm">
                    {order.items.map((item) => (
                      <div key={item._id || item.menuItemId} className="flex justify-between gap-3">
                        <span>{item.quantity} × {item.name}<small className="ml-2 rounded bg-stone-100 px-2 py-0.5 text-[10px]">{item.status === 'Pending' && order.status !== 'Pending' ? order.status : (item.status || order.status)}</small>{item.note ? <small className="block text-xs text-stone-500">{item.note}</small> : null}
                          {['waiter', 'owner', 'manager'].includes(role) && item._id && ['Ready', 'Picked Up'].includes(item.status === 'Pending' && order.status !== 'Pending' ? order.status : item.status) && <button type="button" disabled={isActing} onClick={async () => { const effectiveStatus = item.status === 'Pending' && order.status !== 'Pending' ? order.status : item.status; setActingId(order._id); try { await updateOrderItemStatus(order._id, item._id, { status: effectiveStatus === 'Ready' ? 'Picked Up' : 'Served' }); await loadOrderPage(page, true); } catch (err) { setError(errorMessage(err)); } finally { setActingId(''); } }} className="ml-2 rounded border px-2 py-1 text-[10px] font-semibold">{item.status === 'Ready' || (item.status === 'Pending' && order.status === 'Ready') ? 'Pick up' : 'Mark served'}</button>}</span>
                        <span>{MONEY(item.lineSubtotal)}</span>
                      </div>
                    ))}
                  </div>
                  <div className="mt-3 grid gap-x-4 gap-y-1 border-t border-stone-100 pt-3 text-xs sm:grid-cols-2">
                    <span>Subtotal: {MONEY(order.subtotal)}</span>
                    <span>Discount: −{MONEY(order.discountAmount)}</span>
                    <span>Tax ({Number(order.taxRate).toFixed(2)}%): {MONEY(order.taxAmount)}</span>
                    <span className="font-bold text-stone-900">Grand total: {MONEY(order.grandTotal)}</span>
                    <span>Paid: {MONEY(order.amountPaid)}</span>
                    <span>Refunded: {MONEY(order.amountRefunded)}</span>
                    <span className="font-semibold">Balance: {MONEY(remaining)}</span>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2 border-t border-stone-100 pt-3">
                    {order.status === 'Pending' && canCreate && (
                      <>
                        <button type="button" disabled={isActing} onClick={() => performAction(order, 'confirm')} className="rounded-lg bg-orange-600 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50">
                          {isActing ? 'Working...' : 'Confirm & generate KOT'}
                        </button>
                        <button type="button" disabled={isActing} onClick={() => edit(order)} className="rounded-lg border px-3 py-2 text-xs font-semibold">Edit pending order</button>
                      </>
                    )}
                    {canServe && <button type="button" disabled={isActing} onClick={() => performAction(order, 'Served')} className="rounded-lg border px-3 py-2 text-xs font-semibold">Mark served</button>}
                    {['owner', 'manager', 'waiter'].includes(role) && !order.billRequestedAt && ['Unpaid', 'Partial'].includes(order.paymentStatus) && !['Cancelled', 'Completed'].includes(order.status) && <button type="button" disabled={isActing} onClick={() => performAction(order, 'bill-request')} className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900">Request bill</button>}
                    {order.billRequestedAt && <span className="rounded-lg bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900">Bill requested</span>}
                    {canComplete && <button type="button" disabled={isActing} onClick={() => performAction(order, 'Completed')} className="rounded-lg border px-3 py-2 text-xs font-semibold">Complete order</button>}
                    {canCancel && !['Served', 'Completed', 'Cancelled'].includes(order.status) && (
                      <button type="button" disabled={isActing} onClick={() => performAction(order, 'cancel')} className="rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-700">Cancel order</button>
                    )}
                    {canPrintTicket && !['Pending', 'Cancelled'].includes(order.status) && (
                      <button type="button" onClick={() => printTicket(order)} className="inline-flex items-center gap-1 rounded-lg border px-3 py-2 text-xs font-semibold"><Printer size={13} /> Print KOT</button>
                    )}
                    <button type="button" disabled={historyLoading} onClick={() => openHistory(order)} className="inline-flex items-center gap-1 rounded-lg border px-3 py-2 text-xs font-semibold"><Eye size={13} /> History</button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
        {total > limit && (
          <div className="mt-4 flex items-center justify-between">
            <button type="button" disabled={page <= 1 || loading} onClick={() => { setLoading(true); setPage((current) => current - 1); }} className="rounded-lg border px-3 py-2 text-xs disabled:opacity-40">Previous</button>
            <span className="text-xs text-stone-500">Page {page} · {total} orders</span>
            <button type="button" disabled={page * limit >= total || loading} onClick={() => { setLoading(true); setPage((current) => current + 1); }} className="rounded-lg border px-3 py-2 text-xs disabled:opacity-40">Next</button>
          </div>
        )}
      </div>

      {history && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/50 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) setHistory(null); }}>
          <section role="dialog" aria-modal="true" className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold">Order history</h3>
              <button type="button" onClick={() => setHistory(null)} aria-label="Close history"><X size={18} /></button>
            </div>
            <h4 className="mt-4 text-sm font-semibold">Status changes</h4>
            <div className="mt-2 space-y-2">
              {history.statusHistory?.map((entry, index) => (
                <p key={`${entry.at}-${index}`} className="rounded-lg bg-stone-50 p-3 text-xs">
                  {entry.from || 'Created'} → {entry.to} · {new Date(entry.at).toLocaleString()}
                  {entry.note && <span className="block text-stone-500">{entry.note}</span>}
                </p>
              ))}
            </div>
            <h4 className="mt-5 text-sm font-semibold">Payments and refunds</h4>
            <div className="mt-2 space-y-2">
              {history.transactions?.length ? history.transactions.map((transaction) => (
                <p key={transaction._id} className="rounded-lg bg-stone-50 p-3 text-xs">
                  {transaction.kind} · {MONEY(transaction.amount)} · {transaction.method} · {new Date(transaction.createdAt).toLocaleString()}
                  {transaction.reason && <span className="block text-stone-500">{transaction.reason}</span>}
                </p>
              )) : <p className="text-xs text-stone-500">No payment transactions.</p>}
            </div>
            {history.total > history.limit && <div className="mt-3 flex items-center justify-between text-xs"><button type="button" disabled={history.page <= 1 || historyLoading} onClick={() => { const order = orders.find((entry) => entry._id === history.orderId); if (order) openHistory(order, history.page - 1); }} className="rounded-lg border px-3 py-2 disabled:opacity-40">Previous</button><span>Page {history.page} · {history.total} transactions</span><button type="button" disabled={history.page * history.limit >= history.total || historyLoading} onClick={() => { const order = orders.find((entry) => entry._id === history.orderId); if (order) openHistory(order, history.page + 1); }} className="rounded-lg border px-3 py-2 disabled:opacity-40">Next</button></div>}
          </section>
        </div>
      )}
    </section>
  );
};

export default OrdersModule;
