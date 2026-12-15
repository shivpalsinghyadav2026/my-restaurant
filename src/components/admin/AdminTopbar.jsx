import { useState } from 'react';
import { Bell, LogOut, Menu, Search } from 'lucide-react';
import { usePos } from '../../store/PosStore';

const AdminTopbar = ({ title, user, modules, onSelectModule, onToggleSidebar, onLogout }) => {
  const [showNotifications, setShowNotifications] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [query, setQuery] = useState('');
  const { late, billRequests, outOfStock } = usePos();
  const notifications = [
    ...late.map((order) => `Kitchen late order: ${order.id} · Table ${order.tableId}`),
    ...billRequests.map((order) => `Bill pending: Table ${order.tableId}`),
    ...outOfStock.map((name) => `Low stock / out of stock: ${name}`),
    'Staff attendance alert: 2 staff members absent',
  ];
  const searchResults = modules.filter((module) => module.label.toLowerCase().includes(query.toLowerCase()));

  return (
  <header className="sticky top-0 z-20 flex min-h-16 items-center justify-between gap-4 border-b border-stone-200 bg-white/95 px-4 backdrop-blur sm:px-6 lg:px-8">
    <div className="flex min-w-0 items-center gap-3">
      <button
        type="button"
        onClick={onToggleSidebar}
        aria-label="Open admin navigation"
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-stone-600 hover:bg-stone-100 lg:hidden"
      >
        <Menu size={21} />
      </button>
      <div className="min-w-0">
        <p className="truncate text-lg font-semibold text-stone-900 sm:text-xl">{title}</p>
        <p className="hidden text-xs text-stone-500 sm:block">Koppee Restaurant · New Delhi</p>
      </div>
    </div>

    <div className="flex shrink-0 items-center gap-2 sm:gap-3">
      <div className="hidden items-center gap-2 rounded-full bg-green-50 px-3 py-1.5 text-xs font-medium text-green-700 sm:flex">
        <span className="h-2 w-2 rounded-full bg-green-500" />
        Demo data
      </div>
      <div className="relative hidden sm:block">
        <button
          type="button"
          aria-label="Search admin modules"
          aria-expanded={showSearch}
          onClick={() => setShowSearch((open) => !open)}
          className="flex h-10 w-10 items-center justify-center rounded-xl text-stone-500 hover:bg-stone-100"
        >
          <Search size={18} />
        </button>
        {showSearch && (
          <div className="absolute right-0 top-12 w-72 rounded-2xl border border-stone-200 bg-white p-3 shadow-xl">
            <input
              autoFocus
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search modules..."
              className="w-full rounded-xl border border-stone-200 px-3 py-2.5 text-sm"
            />
            <div className="mt-2 max-h-64 overflow-y-auto">
              {searchResults.map((module) => (
                <button
                  key={module.id}
                  type="button"
                  onClick={() => {
                    onSelectModule(module.id);
                    setShowSearch(false);
                    setQuery('');
                  }}
                  className="w-full rounded-xl px-3 py-2.5 text-left text-sm text-stone-700 hover:bg-orange-50 hover:text-orange-700"
                >
                  {module.label}
                </button>
              ))}
              {searchResults.length === 0 && <p className="px-3 py-4 text-xs text-stone-500">No module found.</p>}
            </div>
          </div>
        )}
      </div>
      <div className="relative hidden sm:block">
        <button
          type="button"
          aria-label="Notifications"
          aria-expanded={showNotifications}
          onClick={() => setShowNotifications((open) => !open)}
          className="relative flex h-10 w-10 items-center justify-center rounded-xl text-stone-500 hover:bg-stone-100"
        >
          <Bell size={18} />
          {notifications.length > 0 && <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-red-500" />}
        </button>
        {showNotifications && (
          <div className="absolute right-0 top-12 w-[min(22rem,calc(100vw-2rem))] rounded-2xl border border-stone-200 bg-white p-3 shadow-xl">
            <p className="px-2 pb-2 text-sm font-semibold text-stone-900">Notifications</p>
            <div className="max-h-72 overflow-y-auto">
              {notifications.map((notification) => (
                <p key={notification} className="border-t border-stone-100 px-2 py-3 text-xs leading-5 text-stone-600">{notification}</p>
              ))}
            </div>
          </div>
        )}
      </div>
      <div className="hidden text-right md:block">
        <p className="max-w-32 truncate text-sm font-semibold text-stone-800">{user.name}</p>
        <p className="text-xs capitalize text-stone-500">{user.role}</p>
      </div>
      <button
        type="button"
        onClick={onLogout}
        aria-label="Sign out"
        className="inline-flex items-center gap-2 rounded-xl border border-stone-200 px-3 py-2 text-sm font-medium text-stone-700 transition-colors hover:border-orange-300 hover:text-orange-700"
      >
        <LogOut size={16} />
        <span className="hidden sm:inline">Sign out</span>
      </button>
    </div>
  </header>
  );
};

export default AdminTopbar;
