
import { useCallback, useEffect, useState } from 'react';
import { Pencil, Plus, Trash2, X } from 'lucide-react';
import {
  SectionHeading,
  SummaryTile,
  FieldError,
  RequiredMark,
} from '../shared/AdminModulePrimitives';
import { usePos } from '../../store/PosStore';
import { confirmAction } from '../../services/confirmation';
import { errorMessage } from '../../services/api';
import { listOrders } from '../../services/orderApi';

const tone = {
  free: 'border-green-300 bg-green-50 text-green-800',
  busy: 'border-red-300 bg-red-50 text-red-800',
  reserved: 'border-amber-300 bg-amber-50 text-amber-800',
  cleaning: 'border-blue-300 bg-blue-50 text-blue-800',
};

const emptyTable = {
  tableNumber: '',
  tableName: '',
  seatingCapacity: '4',
  location: 'Indoor',
  tableType: 'Regular',
};

const normalizeTableNumber = (value) =>
  String(value || '').trim().toUpperCase().replace(/[\s-]/g, '');

const createTableNumber = (tables) => {
  const existing = new Set(
    tables.map((table) => normalizeTableNumber(table.tableNumber))
  );

  let number = 1;
  let candidate = `T-${String(number).padStart(2, '0')}`;

  while (existing.has(normalizeTableNumber(candidate))) {
    number += 1;
    candidate = `T-${String(number).padStart(2, '0')}`;
  }

  return candidate;
};

const TablesModule = ({ user }) => {
  const {
    tables,
    tablesLoading,
    tablesError,
    loadTables,
    getTableById,
    setTableStatus,
    addTable,
    updateTable,
    deleteTable,
  } = usePos();

  const [activeOrders, setActiveOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [ordersError, setOrdersError] = useState('');
  const [ordersNotice, setOrdersNotice] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [form, setForm] = useState(emptyTable);
  const [error, setError] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);

  const count = (status) =>
    tables.filter((table) => table.status === status).length;

  const owner = user?.role === 'owner';
  const canChangeStatus = owner || user?.role === 'waiter' || user?.role === 'manager';

  const loadActiveOrders = useCallback(async (showLoading = false) => {
    if (showLoading) setOrdersLoading(true);

    try {
      const result = await listOrders({ limit: 100 });

      setActiveOrders(
        result.orders.filter(
          (order) => !['Completed', 'Cancelled'].includes(order.status)
        )
      );

      setOrdersError('');
      setOrdersNotice(
        result.total > 100
          ? 'Open-order counts include the latest 100 backend orders only.'
          : ''
      );
    } catch (err) {
      setOrdersError(errorMessage(err));
      setOrdersNotice('');
    } finally {
      setOrdersLoading(false);
    }
  }, []);

  useEffect(() => {
    loadActiveOrders();
  }, [loadActiveOrders]);

  const openAddForm = () => {
    setForm({
      ...emptyTable,
      tableNumber: createTableNumber(tables),
    });

    setError('');
    setEditingId(null);
    setShowAddForm(true);
  };

  const openEditForm = async (table) => {
    setError('');
    setSaving(true);

    try {
      const current = await getTableById(table.id);

      setForm({
        tableNumber: current.tableNumber || '',
        tableName: current.tableName || '',
        seatingCapacity: String(current.seatingCapacity || 4),
        location: current.location || 'Indoor',
        tableType: current.tableType || 'Regular',
      });

      setEditingId(current.id);
      setShowAddForm(true);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const saveTable = async (event) => {
    event.preventDefault();

    const tableNumber = form.tableNumber.trim().toUpperCase();
    const seatingCapacity = Number(form.seatingCapacity);

    if (
      !tableNumber ||
      !Number.isInteger(seatingCapacity) ||
      seatingCapacity < 1
    ) {
      setError('Enter a table number and a valid seating capacity.');
      return;
    }

    if (
      tables.some(
        (table) =>
          table.id !== editingId &&
          normalizeTableNumber(table.tableNumber) ===
            normalizeTableNumber(tableNumber)
      )
    ) {
      setError('That table number already exists.');
      return;
    }

    const details = {
      tableNumber,
      tableName: form.tableName.trim(),
      seatingCapacity,
      location: form.location,
      tableType: form.tableType,
      status:
        editingId === null
          ? 'free'
          : tables.find((table) => table.id === editingId)?.status || 'free',
    };

    setSaving(true);

    try {
      if (editingId === null) {
        await addTable(details);
      } else {
        await updateTable(editingId, details);
      }

      setShowAddForm(false);
      setForm(emptyTable);
      setEditingId(null);
      setError('');
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const remove = async (table) => {
    if (table.status === 'busy') return;

    const confirmed = await confirmAction(
      `Delete ${table.tableNumber}?`,
      {
        title: 'Delete table?',
        confirmLabel: 'Delete',
      }
    );

    if (!confirmed) return;

    setError('');

    try {
      await deleteTable(table.id);
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const changeStatus = async (table, status) => {
    setError('');

    try {
      await setTableStatus(table.id, status);
      await loadTables();
      await loadActiveOrders();
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const closeForm = () => {
    setShowAddForm(false);
    setForm(emptyTable);
    setEditingId(null);
    setError('');
  };

  return (
    <section>
      <SectionHeading
        title="Table management"
        description="Manage table details and track free, busy, and reserved tables."
        action={
          owner && (
            <button
              type="button"
              onClick={openAddForm}
              className="inline-flex items-center gap-2 rounded-xl bg-orange-600 px-4 py-2.5 text-sm font-semibold text-white"
            >
              <Plus size={16} /> Add table
            </button>
          )
        }
      />

      {showAddForm && owner && (
        <form
          onSubmit={saveTable}
          className="mb-5 rounded-2xl border border-orange-200 bg-white p-5 shadow-sm sm:p-6"
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <h3 className="font-semibold text-stone-900">
                {editingId === null
                  ? 'Add restaurant table'
                  : 'Edit restaurant table'}
              </h3>
              <p className="mt-1 text-sm text-stone-500">
                Enter the table details below.
              </p>
            </div>

            <button
              type="button"
              onClick={closeForm}
              aria-label="Close add table form"
              className="rounded-lg p-2 text-stone-500 hover:bg-stone-100"
            >
              <X size={18} />
            </button>
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <label className="text-xs font-semibold text-stone-600">
              Table Number<RequiredMark />
              <input
                autoFocus
                required
                value={form.tableNumber}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    tableNumber: event.target.value,
                  }))
                }
                placeholder="T-01"
                className="mt-1.5 w-full rounded-xl border border-stone-200 px-3 py-2.5 text-sm font-normal text-stone-800"
              />
            </label>

            <label className="text-xs font-semibold text-stone-600">
              Table Name
              <input
                value={form.tableName}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    tableName: event.target.value,
                  }))
                }
                placeholder="Window Side"
                className="mt-1.5 w-full rounded-xl border border-stone-200 px-3 py-2.5 text-sm font-normal text-stone-800"
              />
            </label>

            <label className="text-xs font-semibold text-stone-600">
              Seating Capacity (persons)<RequiredMark />
              <input
                required
                type="number"
                min="1"
                step="1"
                value={form.seatingCapacity}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    seatingCapacity: event.target.value,
                  }))
                }
                className="mt-1.5 w-full rounded-xl border border-stone-200 px-3 py-2.5 text-sm font-normal text-stone-800"
              />
            </label>

            <label className="text-xs font-semibold text-stone-600">
              Table Location
              <select
                value={form.location}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    location: event.target.value,
                  }))
                }
                className="mt-1.5 w-full rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-sm font-normal text-stone-800"
              >
                {['Indoor', 'Outdoor', 'Terrace', 'Patio'].map((location) => (
                  <option key={location} value={location}>
                    {location}
                  </option>
                ))}
              </select>
            </label>

            <label className="text-xs font-semibold text-stone-600">
              Table Type
              <select
                value={form.tableType}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    tableType: event.target.value,
                  }))
                }
                className="mt-1.5 w-full rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-sm font-normal text-stone-800"
              >
                {['Regular', 'VIP', 'Family', 'Couple', 'Bar'].map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <FieldError message={error} />

          <div className="mt-5 flex flex-wrap gap-2">
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-orange-600 px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
            >
              {saving
                ? 'Saving...'
                : editingId === null
                  ? 'Save table'
                  : 'Update table'}
            </button>

            <button
              type="button"
              disabled={saving}
              onClick={closeForm}
              className="rounded-xl border border-stone-200 px-5 py-2.5 text-sm font-semibold text-stone-700"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="mb-5 grid gap-4 sm:grid-cols-3">
        <SummaryTile label="Free" value={count('free')} tone="green" />
        <SummaryTile label="Busy" value={count('busy')} tone="amber" />
        <SummaryTile label="Reserved" value={count('reserved')} tone="blue" />
      </div>

      {error && !showAddForm && (
        <p
          role="alert"
          className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {error}
        </p>
      )}

      {(tablesError || ordersError) && (
        <div
          role="alert"
          className="mb-4 flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 sm:flex-row sm:items-center sm:justify-between"
        >
          <span>
            {tablesError
              ? `Could not load tables: ${tablesError}`
              : ordersError}
          </span>

          <span className="flex gap-2 self-start sm:self-auto">
            {tablesError && (
              <button
                type="button"
                onClick={loadTables}
                className="rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold"
              >
                Retry tables
              </button>
            )}

            <button
              type="button"
              onClick={() => loadActiveOrders(true)}
              className="rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold"
            >
              Refresh orders
            </button>
          </span>
        </div>
      )}

      {ordersNotice && (
        <p className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          {ordersNotice}
        </p>
      )}

      {tablesLoading || ordersLoading ? (
        <p
          role="status"
          className="rounded-xl border border-stone-200 bg-white p-6 text-center text-sm text-stone-500"
        >
          Loading restaurant tables...
        </p>
      ) : (
        !tablesError && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {tables.map((table) => {
              const tableOrders = activeOrders.filter(
                (order) => String(order.tableId) === String(table.id)
              );

              const tableName =
                table.tableNumber || `T-${String(table.id).padStart(2, '0')}`;

              const details = [
                table.tableName,
                `${table.seatingCapacity || 4} persons`,
                table.location || 'Indoor',
                table.tableType || 'Regular',
              ].filter(Boolean);

              if (owner || canChangeStatus) {
                const hasActiveOrder = tableOrders.length > 0;

                return (
                  <article
                    key={table.id}
                    className={`rounded-2xl border-2 p-5 ${tone[table.status]}`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="text-lg font-bold">{tableName}</h3>
                        {table.tableName && (
                          <p className="mt-1 truncate text-sm font-medium">
                            {table.tableName}
                          </p>
                        )}
                      </div>

                      <span className="rounded-full bg-white/70 px-2.5 py-1 text-xs font-semibold capitalize">
                        {table.status}
                      </span>
                    </div>

                    <p className="mt-3 text-xs leading-5">
                      {details.slice(table.tableName ? 1 : 0).join(' · ')}
                    </p>

                    <p className="mt-3 text-xs font-semibold uppercase">Status</p>
                    {canChangeStatus && table.status !== 'busy' ? (
                      <select
                        value={table.status}
                        onChange={(event) => changeStatus(table, event.target.value)}
                        disabled={hasActiveOrder}
                        title={hasActiveOrder ? 'Complete or cancel the active order before changing status.' : 'Change table status'}
                        className="mt-1.5 w-full rounded-lg border border-stone-200 bg-white px-2 py-2 text-sm normal-case disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        <option value="free">Free</option>
                        <option value="reserved">Reserved</option>
                        <option value="cleaning">Cleaning</option>
                      </select>
                    ) : (
                      <p className="mt-1 text-sm font-medium capitalize">{table.status}{table.status === 'busy' ? ' · active order' : ''}</p>
                    )}

                    {hasActiveOrder && (
                      <p className="mt-2 text-xs">
                        {tableOrders.length} open order(s)
                      </p>
                    )}

                    {owner && <div className="mt-3 flex gap-3">
                      <button
                        type="button"
                        onClick={() => openEditForm(table)}
                        disabled={saving}
                        aria-label={`Edit ${tableName}`}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 disabled:opacity-40"
                      >
                        <Pencil size={14} /> Edit
                      </button>

                      <button
                        type="button"
                        onClick={() => remove(table)}
                        disabled={table.status === 'busy'}
                        aria-label={`Delete ${tableName}`}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-red-600 disabled:opacity-40"
                      >
                        <Trash2 size={14} /> Delete
                      </button>
                    </div>}
                  </article>
                );
              }

              return (
                <article
                  key={table.id}
                  className={`rounded-2xl border-2 p-5 text-left ${tone[table.status]}`}
                >
                  <h3 className="text-lg font-bold">{tableName}</h3>
                  {table.tableName && (
                    <p className="mt-1 text-sm font-medium">{table.tableName}</p>
                  )}
                  <p className="mt-2 text-xs leading-5">
                    {details.slice(table.tableName ? 1 : 0).join(' · ')}
                  </p>
                  <p className="mt-2 text-xs font-semibold uppercase">
                    {table.status}
                  </p>
                  {tableOrders.length > 0 && (
                    <p className="mt-2 text-xs">
                      {tableOrders.length} open order(s)
                    </p>
                  )}
                  <p className="mt-2 text-xs text-stone-600">
                    View only · table updates are Owner-only.
                  </p>
                </article>
              );
            })}
          </div>
        )
      )}
    </section>
  );
};

export default TablesModule;
