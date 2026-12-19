import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api, { errorMessage } from '../services/api';

export const DEFAULT_VAT_RATE = 13;
export const formatCurrency = (value) => `Rs ${Number(value || 0).toLocaleString('en-NP', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
export const currency = formatCurrency;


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

const Ctx = createContext(null);
export const usePos = () => useContext(Ctx);

export function PosProvider({ children }) {
  const [tables, setTables] = useState([]);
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
      setTables(data.tables.map(normalizeApiTable));
      return true;
    } catch (err) {
      setTablesError(errorMessage(err));
      return false;
    } finally {
      setTablesLoading(false);
    }
  }, []);

  useEffect(() => {
    const syncTables = () => loadTables();
    window.addEventListener('pos:refresh', syncTables);
    return () => window.removeEventListener('pos:refresh', syncTables);
  }, [loadTables]);
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 15000);
    return () => clearInterval(t);
  }, []);

  const actions = {
    loadTables,
    getTableById: async (id) => {
      const { data } = await api.get(`/tables/${id}`);
      if (!data.success || !data.table) {
        throw new Error(data.message || 'Table details were not returned.');
      }
      return normalizeApiTable(data.table);
    },
    setTableStatus: async (id, status) => {
      const { data } = await api.patch(`/tables/${id}/status`, {
        status: tableToApiStatus[status],
      });
      if (!data.success || !data.table) {
        throw new Error(data.message || 'Table status update failed.');
      }
      const updatedTable = normalizeApiTable(data.table);
      setTables((current) => current.map((table) => (table.id === id ? updatedTable : table)));
      return updatedTable;
    },
    addTable: async (details) => {
      const { data } = await api.post('/tables', toApiTable(details));
      if (!data.success || !data.table) {
        throw new Error(data.message || 'Table creation failed.');
      }
      const addedTable = normalizeApiTable(data.table);
      setTables((current) => [...current, addedTable]);
      return addedTable;
    },
    updateTable: async (id, details) => {
      const { data } = await api.put(`/tables/${id}`, toApiTable(details));
      if (!data.success || !data.table) {
        throw new Error(data.message || 'Table update failed.');
      }
      const updatedTable = normalizeApiTable(data.table);
      setTables((current) => current.map((table) => (table.id === id ? updatedTable : table)));
      return updatedTable;
    },
    deleteTable: async (id) => {
      const { data } = await api.delete(`/tables/${id}`);
      if (!data.success) {
        throw new Error(data.message || 'Table deletion failed.');
      }
      setTables((current) => current.filter((table) => table.id !== id));
      return true;
    },
  };
  return <Ctx.Provider value={{ tables, now, tablesLoading, tablesError, ...actions }}>{children}</Ctx.Provider>;
}
