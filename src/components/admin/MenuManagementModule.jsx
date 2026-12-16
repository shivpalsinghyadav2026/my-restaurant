
import { useState } from 'react';
import {
  Pencil,
  Plus,
  Search,
  Trash2,
  Utensils,
  X
} from 'lucide-react';

import { confirmAction } from '../../services/confirmation';
import {
  FieldError,
  RequiredMark,
  SectionHeading
} from '../shared/AdminModulePrimitives';

import { currency, usePos } from '../../store/PosStore';

const emptyItem = {
  name: '',
  cat: '',
  price: ''
};

const MenuManagementModule = () => {
  const {
    menu,
    addMenuItem,
    updateMenuItem,
    deleteMenuItem
  } = usePos();

  const [form, setForm] = useState(emptyItem);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [error, setError] = useState('');

  const categories = [
    ...new Set(
      menu.map((item) => item.cat?.trim()).filter(Boolean)
    )
  ].sort();

  const filteredItems = menu.filter((item) => {
    const matchesText = `${item.name} ${item.cat || ''}`
      .toLowerCase()
      .includes(query.trim().toLowerCase());

    const matchesCategory =
      categoryFilter === 'All' ||
      (item.cat || '') === categoryFilter;

    return matchesText && matchesCategory;
  });

  const openNewForm = () => {
    setForm(emptyItem);
    setEditingId(null);
    setError('');
    setShowForm(true);
  };

  const editItem = (item) => {
    setForm({
      name: item.name || '',
      cat: item.cat || '',
      price: String(item.price ?? '')
    });

    setEditingId(item.id);
    setError('');
    setShowForm(true);
  };

  const closeForm = () => {
    setForm(emptyItem);
    setEditingId(null);
    setError('');
    setShowForm(false);
  };

  const saveItem = () => {
    const name = form.name.trim();
    const cat = form.cat.trim();
    const price = Number(form.price);

    // Item name is mandatory
    if (!name) {
      setError('Please enter item name.');
      return;
    }

    // Price is mandatory
    if (
      form.price === '' ||
      !Number.isFinite(price) ||
      price < 0
    ) {
      setError('Please enter a valid price.');
      return;
    }

    // Category is optional
    const duplicate = menu.some((item) => (
      item.id !== editingId &&
      item.name?.toLowerCase() === name.toLowerCase()
    ));

    if (duplicate) {
      setError('An item with this name already exists.');
      return;
    }

    const item = {
      name,
      cat,
      price
    };

    if (editingId === null) {
      addMenuItem(item);
    } else {
      updateMenuItem(editingId, item);
    }

    closeForm();
  };

  const removeItem = async (item) => {
    const confirmed = await confirmAction(
      `Delete ${item.name} from the menu?`,
      {
        title: 'Delete menu item?',
        confirmLabel: 'Delete'
      }
    );

    if (confirmed) {
      deleteMenuItem(item.id);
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
        Add menu items directly. Category is optional, so you can
        add an item with or without a category.
      </p>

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
              className="rounded-xl bg-[#17110d] px-5 py-2.5 text-sm font-semibold text-white"
            >
              {editingId === null
                ? 'Add item'
                : 'Save changes'}
            </button>

            <button
              type="button"
              onClick={closeForm}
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

      {/* MENU ITEMS */}
      {filteredItems.length > 0 ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filteredItems.map((item) => (
            <article
              key={item.id}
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
                  aria-label={`Delete ${item.name}`}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50"
                >
                  <Trash2 size={14} />
                  Delete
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
    </section>
  );
};

export default MenuManagementModule;
