import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import api, { errorMessage } from '../services/api';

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
const apiToTableStatus = {
  available: 'free',
  occupied: 'busy',
  reserved: 'reserved',
  cleaning: 'cleaning',
  free: 'free',
  busy: 'busy',
};
const tableToApiStatus = {
  free: 'available',
  busy: 'occupied',
  reserved: 'reserved',
  cleaning: 'cleaning',
};
const normalizeTables = (tables) => (Array.isArray(tables) ? tables : []).map((table, index) => ({
  ...table,
  tableNumber: table.tableNumber || defaultTableNumber(table.id || index + 1),
  tableName: table.tableName || '',
  seatingCapacity: table.seatingCapacity ?? 4,
  location: table.location || 'Indoor',
  tableType: table.tableType || table.type || 'Regular',
}));
const normalizeApiTable = (table) => {
  const status = apiToTableStatus[table.status];
  if (!status) throw new Error(`Unsupported table status: ${table.status || 'empty'}`);
  return {
    id: table._id || table.id,
    tableNumber: table.tableNumber,
    tableName: table.tableName || '',
    seatingCapacity: Number(table.capacity ?? table.seatingCapacity ?? 4),
    location: (table.location || 'indoor').replace(/\b\w/g, (letter) => letter.toUpperCase()),
    tableType: (table.type || 'regular').replace(/\b\w/g, (letter) => letter.toUpperCase()),
    status,
  };
};
const toApiTable = (table) => ({
  tableNumber: table.tableNumber,
  tableName: table.tableName,
  capacity: Number(table.seatingCapacity),
  location: table.location.toLowerCase(),
  type: table.tableType.toLowerCase(),
  status: tableToApiStatus[table.status || 'free'],
});
export const getTableNumber = (tables, tableId) => (
  tables.find((table) => String(table.id) === String(tableId))?.tableNumber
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
  const [tablesLoading, setTablesLoading] = useState(true);
  const [tablesError, setTablesError] = useState('');

  const loadTables = useCallback(async () => {
    setTablesLoading(true);
    setTablesError('');

    try {
      const { data } = await api.get('/tables');
      if (!data.success || !Array.isArray(data.tables)) {
        throw new Error(data.message || 'Invalid table list response.');
      }
      setS((current) => ({ ...current, tables: data.tables.map(normalizeApiTable) }));
      return true;
    } catch (err) {
      setTablesError(errorMessage(err));
      return false;
    } finally {
      setTablesLoading(false);
    }
  }, []);

  useEffect(() => { localStorage.setItem('koppee-pos', JSON.stringify(s)); }, [s]);
  useEffect(() => {
    const syncTables = () => loadTables();
    window.addEventListener('pos:refresh', syncTables);
    return () => window.removeEventListener('pos:refresh', syncTables);
  }, [loadTables]);
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 15000);
    const sync = (e) => { if (e.key === 'koppee-pos' && e.newValue) setS(JSON.parse(e.newValue)); };
    window.addEventListener('storage', sync);
    return () => { clearInterval(t); window.removeEventListener('storage', sync); };
  }, []);

  const setTable = (s2, id, status) => s2.tables.map((t) => (t.id === id ? { ...t, status } : t));

  const actions = {
    loadTables,
    getTableById: async (id) => {
      const { data } = await api.get(`/tables/${id}`);
      if (!data.success || !data.table) {
        throw new Error(data.message || 'Table details were not returned.');
      }
      return normalizeApiTable(data.table);
    },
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
    setTableStatus: async (id, status) => {
      const { data } = await api.patch(`/tables/${id}/status`, {
        status: tableToApiStatus[status],
      });
      if (!data.success || !data.table) {
        throw new Error(data.message || 'Table status update failed.');
      }
      const updatedTable = normalizeApiTable(data.table);
      setS((p) => ({ ...p, tables: p.tables.map((table) => (table.id === id ? updatedTable : table)) }));
      return updatedTable;
    },
    addTable: async (details) => {
      const { data } = await api.post('/tables', toApiTable(details));
      if (!data.success || !data.table) {
        throw new Error(data.message || 'Table creation failed.');
      }
      const addedTable = normalizeApiTable(data.table);
      setS((p) => ({ ...p, tables: [...p.tables, addedTable] }));
      return addedTable;
    },
    updateTable: async (id, details) => {
      const { data } = await api.put(`/tables/${id}`, toApiTable(details));
      if (!data.success || !data.table) {
        throw new Error(data.message || 'Table update failed.');
      }
      const updatedTable = normalizeApiTable(data.table);
      setS((p) => ({ ...p, tables: p.tables.map((table) => (table.id === id ? updatedTable : table)) }));
      return updatedTable;
    },
    deleteTable: async (id) => {
      const { data } = await api.delete(`/tables/${id}`);
      if (!data.success) {
        throw new Error(data.message || 'Table deletion failed.');
      }
      setS((p) => ({ ...p, tables: p.tables.filter((table) => table.id !== id) }));
      return true;
    },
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

  return <Ctx.Provider value={{ ...s, now, tablesLoading, tablesError, ...derived, ...actions }}>{children}</Ctx.Provider>;
}
