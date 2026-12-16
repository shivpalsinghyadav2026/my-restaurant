import { createContext, useContext, useEffect, useMemo, useState } from 'react';

export const GST = 0.05;
export const currency = (n) => `NPR ${Math.round(n).toLocaleString('en-NP')}`;

export const MENU = [
  { id: 1, name: 'Masala chai', cat: 'Beverages', price: 40 },
  { id: 2, name: 'Cappuccino', cat: 'Beverages', price: 120 },
  { id: 3, name: 'Cold coffee', cat: 'Beverages', price: 140 },
  { id: 4, name: 'Garden pizza', cat: 'Food', price: 320 },
  { id: 5, name: 'Classic burger', cat: 'Food', price: 180 },
  { id: 6, name: 'House biryani', cat: 'Food', price: 280 },
  { id: 7, name: 'Grilled sandwich', cat: 'Snacks', price: 110 },
  { id: 8, name: 'French fries', cat: 'Snacks', price: 90 },
  { id: 9, name: 'Brownie', cat: 'Dessert', price: 130 },
];

const defaultTableNumber = (id) => `T-${String(id).padStart(2, '0')}`;
const normalizeTables = (tables) => (Array.isArray(tables) ? tables : []).map((table, index) => ({
  ...table,
  tableNumber: table.tableNumber || defaultTableNumber(table.id || index + 1),
  tableName: table.tableName || '',
  seatingCapacity: table.seatingCapacity ?? 4,
  location: table.location || 'Indoor',
  tableType: table.tableType || table.type || 'Regular',
}));
export const getTableNumber = (tables, tableId) => (
  tables.find((table) => Number(table.id) === Number(tableId))?.tableNumber
  || defaultTableNumber(tableId)
);

const createDemoState = () => {
  const now = Date.now();
  return {
    menu: MENU,
    tables: Array.from({ length: 12 }, (_, i) => ({
      id: i + 1,
      tableNumber: defaultTableNumber(i + 1),
      tableName: '',
      seatingCapacity: 4,
      location: 'Indoor',
      tableType: 'Regular',
      status: [2, 5, 8].includes(i + 1) ? 'busy' : 'free',
    })),
    orders: [
      {
        id: 'ORD-1001',
        tableId: 2,
        items: [
          { name: 'Garden pizza', price: 320, qty: 2, note: 'Less spicy' },
          { name: 'Masala chai', price: 40, qty: 2, note: '' },
        ],
        status: 'New',
        createdAt: now - 2 * 60000,
        billRequested: false,
      },
      {
        id: 'ORD-1002',
        tableId: 5,
        items: [
          { name: 'House biryani', price: 280, qty: 2, note: 'Extra raita' },
          { name: 'Cold coffee', price: 140, qty: 1, note: '' },
        ],
        status: 'Preparing',
        createdAt: now - 7 * 60000,
        billRequested: false,
      },
      {
        id: 'ORD-1003',
        tableId: 8,
        items: [
          { name: 'Classic burger', price: 180, qty: 1, note: 'No onion' },
          { name: 'French fries', price: 90, qty: 1, note: '' },
        ],
        status: 'Ready',
        createdAt: now - 12 * 60000,
        billRequested: false,
      },
    ],
    bills: [],
    outOfStock: [],
    seq: { order: 1003, bill: 3000 },
  };
};

const Ctx = createContext(null);
export const usePos = () => useContext(Ctx);

export function PosProvider({ children }) {
  const [s, setS] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('koppee-pos'));
      if (saved?.orders?.length) {
        const demo = createDemoState();
        return {
          ...demo,
          ...saved,
          tables: normalizeTables(Array.isArray(saved.tables) ? saved.tables : demo.tables),
          menu: Array.isArray(saved.menu) ? saved.menu : MENU,
        };
      }
      const demo = createDemoState();
      return saved
        ? {
            ...demo,
            tables: normalizeTables(Array.isArray(saved.tables) ? saved.tables : demo.tables),
            bills: saved.bills || [],
            outOfStock: saved.outOfStock || [],
            menu: Array.isArray(saved.menu) ? saved.menu : MENU,
          }
        : demo;
    } catch {
      return createDemoState();
    }
  });
  const [now, setNow] = useState(Date.now());

  useEffect(() => { localStorage.setItem('koppee-pos', JSON.stringify(s)); }, [s]);
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 15000);
    const sync = (e) => { if (e.key === 'koppee-pos' && e.newValue) setS(JSON.parse(e.newValue)); };
    window.addEventListener('storage', sync);
    return () => { clearInterval(t); window.removeEventListener('storage', sync); };
  }, []);

  const setTable = (s2, id, status) => s2.tables.map((t) => (t.id === id ? { ...t, status } : t));

  const actions = {
    placeOrder: (tableId, items) => setS((p) => {
      const id = `ORD-${p.seq.order + 1}`;
      const table = p.tables.find((entry) => entry.id === tableId);
      const order = {
        id,
        tableId,
        tableNumber: table?.tableNumber || defaultTableNumber(tableId),
        tableName: table?.tableName || '',
        items,
        status: 'New',
        createdAt: Date.now(),
        billRequested: false,
      };
      return { ...p, orders: [order, ...p.orders], tables: setTable(p, tableId, 'busy'), seq: { ...p.seq, order: p.seq.order + 1 } };
    }),
    setStatus: (id, status) => setS((p) => ({ ...p, orders: p.orders.map((o) => (o.id === id ? { ...o, status } : o)) })),
    updateOrder: (id, items) => setS((p) => ({ ...p, orders: p.orders.map((o) => (o.id === id ? { ...o, items } : o)) })),
    requestBill: (id) => setS((p) => ({ ...p, orders: p.orders.map((o) => (o.id === id ? { ...o, billRequested: true } : o)) })),
    cancelOrder: (id) => setS((p) => {
      const o = p.orders.find((x) => x.id === id);
      const stillOpen = p.orders.some((x) => x.id !== id && x.tableId === o.tableId && !['Billed', 'Cancelled'].includes(x.status));
      return { ...p, orders: p.orders.map((x) => (x.id === id ? { ...x, status: 'Cancelled' } : x)), tables: stillOpen ? p.tables : setTable(p, o.tableId, 'free') };
    }),
    setTableStatus: (id, status) => setS((p) => ({ ...p, tables: setTable(p, id, status) })),
    addTable: (details) => setS((p) => {
      const id = p.tables.reduce((max, table) => Math.max(max, table.id), 0) + 1;
      return { ...p, tables: [...p.tables, { id, ...details, status: 'free' }] };
    }),
    deleteTable: (id) => setS((p) => ({
      ...p,
      tables: p.tables.filter((table) => table.id !== id || table.status === 'busy'),
    })),
    addMenuItem: (item) => setS((p) => {
      const id = p.menu.reduce((max, entry) => Math.max(max, Number(entry.id) || 0), 0) + 1;
      return { ...p, menu: [...p.menu, { ...item, id }] };
    }),
    updateMenuItem: (id, changes) => setS((p) => {
      const existing = p.menu.find((item) => item.id === id);
      if (!existing) return p;
      return {
        ...p,
        menu: p.menu.map((item) => (item.id === id ? { ...item, ...changes } : item)),
        outOfStock: existing.name === changes.name
          ? p.outOfStock
          : p.outOfStock.map((name) => (name === existing.name ? changes.name : name)),
      };
    }),
    deleteMenuItem: (id) => setS((p) => {
      const deleted = p.menu.find((item) => item.id === id);
      return {
        ...p,
        menu: p.menu.filter((item) => item.id !== id),
        outOfStock: deleted
          ? p.outOfStock.filter((name) => name !== deleted.name)
          : p.outOfStock,
      };
    }),
    toggleStock: (name) => setS((p) => ({ ...p, outOfStock: p.outOfStock.includes(name) ? p.outOfStock.filter((n) => n !== name) : [...p.outOfStock, name] })),
    generateBill: (orderId, { mode, discount = 0, customer = '', dueDate = '' }) => {
      const o = s.orders.find((x) => x.id === orderId);
      if (!o) return null;
      const sub = o.items.reduce((a, i) => a + i.price * i.qty, 0);
      const after = Math.max(sub - discount, 0);
      const total = after + after * GST;
      const bill = {
        id: `BILL-${s.seq.bill + 1}`,
        orderId,
        tableId: o.tableId,
        tableNumber: o.tableNumber || getTableNumber(s.tables, o.tableId),
        tableName: o.tableName || '',
        items: o.items.map((item) => ({ ...item })),
        sub,
        discount,
        tax: after * GST,
        total,
        mode,
        customer,
        dueDate,
        paid: mode !== 'Credit',
        at: Date.now(),
      };
      setS((p) => {
        const currentOrder = p.orders.find((x) => x.id === orderId);
        if (!currentOrder) return p;
        const stillOpen = p.orders.some((x) => x.id !== orderId && x.tableId === currentOrder.tableId && !['Billed', 'Cancelled'].includes(x.status));
        return {
          ...p,
          bills: [bill, ...p.bills],
          orders: p.orders.map((x) => (x.id === orderId ? { ...x, status: 'Billed' } : x)),
          tables: stillOpen ? p.tables : setTable(p, currentOrder.tableId, 'free'),
          seq: { ...p.seq, bill: p.seq.bill + 1 },
        };
      });
      return bill;
    },
    settleCredit: (billId, mode) => setS((p) => ({ ...p, bills: p.bills.map((b) => (b.id === billId ? { ...b, paid: true, settledMode: mode, settledAt: Date.now() } : b)) })),
    refundBill: (billId) => setS((p) => ({ ...p, bills: p.bills.map((b) => (b.id === billId ? { ...b, refunded: true, refundedAt: Date.now() } : b)) })),
  };

  const derived = useMemo(() => {
    const day = new Date(now).toDateString();
    const todayBills = s.bills.filter((b) => new Date(b.at).toDateString() === day);
    const open = s.orders.filter((o) => !['Billed', 'Cancelled'].includes(o.status));
    const late = open.filter((o) => ['New', 'Preparing'].includes(o.status) && now - o.createdAt > 10 * 60000);
    const itemCount = {};
    s.orders.forEach((o) => o.status !== 'Cancelled' && o.items.forEach((i) => { itemCount[i.name] = (itemCount[i.name] || 0) + i.qty; }));
    const topItem = Object.entries(itemCount).sort((a, b) => b[1] - a[1])[0];
    return { todayBills, open, late, topItem, billRequests: open.filter((o) => o.billRequested), credit: s.bills.filter((b) => b.mode === 'Credit' && !b.paid) };
  }, [s, now]);

  return <Ctx.Provider value={{ ...s, now, ...derived, ...actions }}>{children}</Ctx.Provider>;
}
