import { useCallback, useEffect, useState } from 'react';
import { Bell, Menu, Search } from 'lucide-react';
import api from '../../services/api';

const AdminTopbar = ({ title, user, modules, onSelectModule, onToggleSidebar, restaurantName }) => {
  const [showNotifications, setShowNotifications] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [query, setQuery] = useState('');
  const [notifications, setNotifications] = useState([]);
  const loadNotifications = useCallback(async () => {
    const role = String(user?.role || '').toLowerCase();
    const requests = [];
    if (role === 'kitchen') {
      requests.push(api.get('/kitchen-tickets?limit=20').then(({ data }) => (data.tickets || []).map((ticket) => ({
        id: `kot-${ticket._id}`,
        text: `${ticket.status} KOT · ${ticket.orderNumber || 'Order'}${ticket.tableNumber ? ` · Table ${ticket.tableNumber}` : ''}`,
      }))));
    } else {
      requests.push(api.get('/orders?active=true&limit=20').then(({ data }) => (data.orders || []).filter((order) => !['Served', 'Cancelled'].includes(order.status)).map((order) => ({
        id: `order-${order._id}`,
        text: `${order.status} order · ${order.orderNumber}${order.tableNumber ? ` · Table ${order.tableNumber}` : ''}${order.billRequestedAt ? ' · Bill requested' : ''}`,
      }))));
    }
    if (role === 'owner' || (role === 'manager' && user?.modulePermissions?.includes('inventory'))) {
      requests.push(api.get('/inventory/low-stock').then(({ data }) => (data.materials || data.items || []).map((item) => ({
        id: `stock-${item._id}`,
        text: `Low stock · ${item.name}`,
      }))));
    }
    const settled = await Promise.allSettled(requests);
    setNotifications(settled.flatMap((result) => result.status === 'fulfilled' ? result.value : []).slice(0, 20));
  }, [user]);
  useEffect(() => {
    loadNotifications();
    const refresh = () => loadNotifications();
    const timer = window.setInterval(refresh, 30000);
    window.addEventListener('pos:refresh', refresh);
    window.addEventListener('focus', refresh);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('pos:refresh', refresh);
      window.removeEventListener('focus', refresh);
    };
  }, [loadNotifications]);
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
        <p className="hidden truncate text-xs text-stone-500 sm:block">{restaurantName}</p>
      </div>
    </div>

    <div className="flex shrink-0 items-center gap-2 sm:gap-3">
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
            <div className="flex items-center justify-between px-2 pb-2">
              <p className="text-sm font-semibold text-stone-900">Notifications</p>
              <button type="button" onClick={loadNotifications} className="text-xs font-medium text-orange-700">Refresh</button>
            </div>
            <div className="max-h-72 overflow-y-auto">
              {notifications.map((notification) => (
                <p key={notification.id} className="border-t border-stone-100 px-2 py-3 text-xs leading-5 text-stone-600">{notification.text}</p>
              ))}
              {notifications.length === 0 && <p className="border-t border-stone-100 px-2 py-4 text-xs text-stone-500">No new notifications.</p>}
            </div>
          </div>
        )}
      </div>
      <div className="hidden text-right md:block">
        <p className="max-w-32 truncate text-sm font-semibold text-stone-800">{user.name}</p>
        <p className="text-xs capitalize text-stone-500">{user.role}</p>
      </div>
    </div>
  </header>
  );
};

export default AdminTopbar;
