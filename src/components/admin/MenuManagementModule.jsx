
import { useEffect, useState } from 'react';
import {
  Pencil,
  Plus,
  Search,
  Trash2,
  Utensils,
  X,
  RefreshCw
} from 'lucide-react';

import { confirmAction } from '../../services/confirmation';
import {
  FieldError,
  RequiredMark,
  SectionHeading
} from '../shared/AdminModulePrimitives';

import { currency } from '../../store/PosStore';

// Backend API
const API_URL = (
  import.meta.env.VITE_API_URL ||
  'https://myrestaurant-backend-wa0i.onrender.com/api'
).replace(/\/$/, '');

const MENU_API = `${API_URL}/menu`;

const emptyItem = {
  name: '',
  cat: '',
  price: ''
};

// Get authentication token
const getToken = () => {
  return localStorage.getItem('koppee-token');
};

// Common API function
const menuRequest = async (url, options = {}) => {
  const token = getToken();

  if (!token) {
    throw new Error('Login session expired. Please log in again.');
  }

  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      ...options.headers
    }
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      data.message || data.error || 'Something went wrong.'
    );
  }

  return data;
};

const MenuManagementModule = () => {
  const [menu, setMenu] = useState([]);

  const [form, setForm] = useState(emptyItem);
  const [editingId, setEditingId] = useState(null);

  const [showForm, setShowForm] = useState(false);
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');

  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  // FETCH MENU ITEMS
  const fetchMenu = async () => {
    try {
      setLoading(true);
      setError('');

      const data = await menuRequest(MENU_API);

      setMenu(data.menus || []);
    } catch (err) {
      setError(err.message || 'Unable to fetch menu items.');
    } finally {
      setLoading(false);
    }
  };

  // Fetch when page opens
  useEffect(() => {
    fetchMenu();
  }, []);

  // Categories
  const categories = [
    ...new Set(
      menu
        .map((item) => item.cat?.trim())
        .filter(Boolean)
    )
  ].sort();

  // Search and category filter
  const filteredItems = menu.filter((item) => {
    const matchesText = `${item.name} ${item.cat || ''}`
      .toLowerCase()
      .includes(query.trim().toLowerCase());

    const matchesCategory =
      categoryFilter === 'All' ||
      (item.cat || '') === categoryFilter;

    return matchesText && matchesCategory;
  });

  // Open add form
  const openNewForm = () => {
    setForm(emptyItem);
    setEditingId(null);
    setError('');
    setShowForm(true);
  };

  // Open edit form
  const editItem = (item) => {
    setForm({
      name: item.name || '',
      cat: item.cat || '',
      price: String(item.price ?? '')
    });

    setEditingId(item._id);
    setError('');
    setShowForm(true);
  };

  // Close form
  const closeForm = () => {
    setForm(emptyItem);
    setEditingId(null);
    setError('');
    setShowForm(false);
  };

  // ADD / UPDATE MENU ITEM
  const saveItem = async () => {
    const name = form.name.trim();
    const cat = form.cat.trim();
    const price = Number(form.price);

    // Name required
    if (!name) {
      setError('Please enter item name.');
      return;
    }

    // Price required
    if (
      form.price === '' ||
      !Number.isFinite(price) ||
      price < 0
    ) {
      setError('Please enter a valid price.');
      return;
    }

    // Duplicate check
    const duplicate = menu.some((item) => (
      item._id !== editingId &&
      item.name?.toLowerCase() === name.toLowerCase()
    ));

    if (duplicate) {
      setError('An item with this name already exists.');
      return;
    }

    const itemData = {
      name,
      cat,
      price
    };

    try {
      setSaving(true);
      setError('');

      if (editingId === null) {
        // POST - ADD MENU
        const data = await menuRequest(MENU_API, {
          method: 'POST',
          body: JSON.stringify(itemData)
        });

        if (data.menu) {
          setMenu((current) => [
            data.menu,
            ...current
          ]);
        }
      } else {
        // PUT - UPDATE MENU
        const data = await menuRequest(
          `${MENU_API}/${editingId}`,
          {
            method: 'PUT',
            body: JSON.stringify(itemData)
          }
        );

        if (data.menu) {
          setMenu((current) =>
            current.map((item) =>
              item._id === editingId
                ? data.menu
                : item
            )
          );
        }
      }

      closeForm();
    } catch (err) {
      setError(err.message || 'Unable to save menu item.');
    } finally {
      setSaving(false);
    }
  };

  // DELETE MENU ITEM
  const removeItem = async (item) => {
    const confirmed = await confirmAction(
      `Delete ${item.name} from the menu?`,
      {
        title: 'Delete menu item?',
        confirmLabel: 'Delete'
      }
    );

    if (!confirmed) return;

    try {
      setDeletingId(item._id);

      await menuRequest(`${MENU_API}/${item._id}`, {
        method: 'DELETE'
      });

      setMenu((current) =>
        current.filter((menuItem) =>
          menuItem._id !== item._id
        )
      );
    } catch (err) {
      alert(err.message || 'Unable to delete menu item.');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <section>
      <SectionHeading
        title="Menu management"
        description="Add, edit, or remove items offered by your restaurant."
        action={
          <button
            type="button"
            onClick={openNewForm}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-orange-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-orange-700"
          >
            <Plus size={16} />
            Add menu item
          </button>
        }
      />

      <p className="mb-4 rounded-xl border border-blue-100 bg-blue-50 px-4 py-3 text-xs leading-5 text-blue-800">
        Menu items are saved directly to your restaurant database.
        Category is optional.
      </p>

      {/* ADD / EDIT FORM */}
      {showForm && (
        <div className="mb-5 rounded-2xl border border-orange-200 bg-orange-50 p-5">
          <div className="flex items-start justify-between gap-3">
            <h3 className="font-semibold text-stone-900">
              {editingId === null
                ? 'Add menu item'
                : 'Edit menu item'}
            </h3>

            <button
              type="button"
              onClick={closeForm}
              aria-label="Close menu item form"
              className="rounded-lg p-1 text-stone-500 hover:bg-white"
            >
              <X size={18} />
            </button>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">

            {/* ITEM NAME */}
            <label className="text-xs font-semibold text-stone-600">
              Item name
              <RequiredMark />

              <input
                autoFocus
                value={form.name}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    name: event.target.value
                  }))
                }
                placeholder="e.g. Paneer Tikka"
                className="mt-1.5 w-full rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-sm font-normal text-stone-800"
              />
            </label>

            {/* CATEGORY OPTIONAL */}
            <label className="text-xs font-semibold text-stone-600">
              Category
              <span className="ml-1 font-normal text-stone-400">
                (Optional)
              </span>

              <input
                list="menu-categories"
                value={form.cat}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    cat: event.target.value
                  }))
                }
                placeholder="e.g. Starters (optional)"
                className="mt-1.5 w-full rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-sm font-normal text-stone-800"
              />

              <datalist id="menu-categories">
                {categories.map((category) => (
                  <option key={category} value={category} />
                ))}
              </datalist>
            </label>

            {/* PRICE */}
            <label className="text-xs font-semibold text-stone-600">
              Price (NPR)
              <RequiredMark />

              <input
                type="number"
                min="0"
                step="0.01"
                value={form.price}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    price: event.target.value
                  }))
                }
                placeholder="0.00"
                className="mt-1.5 w-full rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-sm font-normal text-stone-800"
              />
            </label>

          </div>

          <FieldError message={error} />

          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={saveItem}
              disabled={saving}
              className="rounded-xl bg-[#17110d] px-5 py-2.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving
                ? 'Saving...'
                : editingId === null
                  ? 'Add item'
                  : 'Save changes'}
            </button>

            <button
              type="button"
              onClick={closeForm}
              disabled={saving}
              className="rounded-xl border border-stone-200 bg-white px-5 py-2.5 text-sm font-semibold text-stone-700"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* SEARCH AND FILTER */}
      <div className="mb-5 grid gap-3 sm:grid-cols-[1fr_200px]">
        <label className="relative">
          <Search
            size={17}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400"
          />

          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search menu items or categories..."
            className="w-full rounded-xl border border-stone-200 bg-white py-2.5 pl-10 pr-3 text-sm"
          />
        </label>

        <select
          value={categoryFilter}
          onChange={(event) =>
            setCategoryFilter(event.target.value)
          }
          className="rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-sm"
        >
          <option value="All">All categories</option>

          {categories.map((category) => (
            <option key={category} value={category}>
              {category}
            </option>
          ))}
        </select>
      </div>

      {/* REFRESH BUTTON */}
      <div className="mb-4 flex justify-end">
        <button
          type="button"
          onClick={fetchMenu}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50 disabled:opacity-50"
        >
          <RefreshCw
            size={14}
            className={loading ? 'animate-spin' : ''}
          />
          Refresh
        </button>
      </div>

      {/* LOADING */}
      {loading ? (
        <div className="rounded-2xl border border-stone-200 bg-white p-10 text-center">
          <RefreshCw
            size={25}
            className="mx-auto animate-spin text-orange-600"
          />
          <p className="mt-3 text-sm text-stone-500">
            Loading menu items...
          </p>
        </div>
      ) : error && menu.length === 0 ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center">
          <p className="text-sm text-red-700">{error}</p>

          <button
            type="button"
            onClick={fetchMenu}
            className="mt-3 text-sm font-semibold text-red-700 underline"
          >
            Try again
          </button>
        </div>
      ) : (
        <>
          {/* MENU ITEMS */}
          {filteredItems.length > 0 ? (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {filteredItems.map((item) => (
                <article
                  key={item._id}
                  className="rounded-2xl border border-stone-200 bg-white p-4 sm:p-5"
                >
                  <div className="flex items-start gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-orange-100 text-orange-700">
                      <Utensils size={19} />
                    </span>

                    <div className="min-w-0 flex-1">
                      <h3 className="break-words font-semibold text-stone-900">
                        {item.name}
                      </h3>

                      <p className="mt-1 text-xs text-stone-500">
                        {item.cat || 'Uncategorized'}
                      </p>
                    </div>

                    <p className="shrink-0 font-semibold text-stone-900">
                      {currency(item.price)}
                    </p>
                  </div>

                  <div className="mt-4 flex justify-end gap-2 border-t border-stone-100 pt-3">
                    <button
                      type="button"
                      onClick={() => editItem(item)}
                      aria-label={`Edit ${item.name}`}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 px-3 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50"
                    >
                      <Pencil size={14} />
                      Edit
                    </button>

                    <button
                      type="button"
                      onClick={() => removeItem(item)}
                      disabled={deletingId === item._id}
                      aria-label={`Delete ${item.name}`}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
                    >
                      <Trash2 size={14} />
                      {deletingId === item._id
                        ? 'Deleting...'
                        : 'Delete'}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-8 text-center">
              <Utensils
                size={26}
                className="mx-auto text-stone-400"
              />

              <p className="mt-3 text-sm font-medium text-stone-700">
                {menu.length
                  ? 'No menu items match your search.'
                  : 'Your menu is empty.'}
              </p>

              {!menu.length && (
                <button
                  type="button"
                  onClick={openNewForm}
                  className="mt-3 text-sm font-semibold text-orange-700"
                >
                  Add your first menu item
                </button>
              )}
            </div>
          )}
        </>
      )}
    </section>
  );
};

export default MenuManagementModule;
