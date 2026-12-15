import {
  BarChart3,
  BookOpen,
  ChefHat,
  ClipboardList,
  Coffee,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Package,
  Receipt,
  Settings,
  TableProperties,
  Users,
  Wallet,
} from 'lucide-react';

const roleLabels = {
  owner: 'Owner · Admin',
  manager: 'Manager · Sub Admin',
  cashier: 'Cashier',
  waiter: 'Waiter',
  kitchen: 'Kitchen',
};

const icons = {
  overview: LayoutDashboard,
  orders: ClipboardList,
  tables: TableProperties,
  billing: Receipt,
  kitchen: ChefHat,
  inventory: Package,
  ledger: BookOpen,
  expenses: Wallet,
  staff: Users,
  reports: BarChart3,
  settings: Settings,
};

const AdminSidebar = ({
  user,
  modules,
  activeModule,
  onSelect,
  isOpen,
  onClose,
  onChangePassword,
  onLogout,
}) => (
  <>
    {isOpen && (
      <button
        type="button"
        aria-label="Close admin navigation"
        onClick={onClose}
        className="fixed inset-0 z-30 bg-stone-950/60 lg:hidden"
      />
    )}
    <aside
      className={`admin-sidebar fixed inset-y-0 left-0 z-40 flex flex-col bg-[#17110d] text-white shadow-2xl ${
        isOpen ? 'admin-sidebar-open' : ''
      }`}
    >
      <div className="flex items-center gap-3 border-b border-white/10 px-6 py-5">
        <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-orange-600">
          <Coffee size={22} />
        </span>
        <div>
          <p className="font-bold tracking-[0.12em]">KOPPEE</p>
          <p className="text-xs text-stone-400">Restaurant POS</p>
        </div>
      </div>

      <div className="border-b border-white/10 px-6 py-5">
        <p className="truncate font-semibold">{user.name}</p>
        <p className="mt-1 text-xs text-orange-300">{roleLabels[user.role]}</p>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-5" aria-label="Admin sections">
        <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-stone-500">Workspace</p>
        {modules.map((module) => {
          const Icon = icons[module.id];
          const isActive = activeModule === module.id;

          return (
            <button
              key={module.id}
              type="button"
              onClick={() => {
                onSelect(module.id);
                onClose();
              }}
              aria-current={isActive ? 'page' : undefined}
              className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-orange-600 text-white shadow-md shadow-orange-950/30'
                  : 'text-stone-300 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Icon size={18} />
              <span>{module.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="border-t border-white/10 px-3 py-4">
        <button
          type="button"
          onClick={() => {
            onChangePassword();
            onClose();
          }}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-stone-300 hover:bg-white/10 hover:text-white"
        >
          <KeyRound size={18} />
          Change password
        </button>
        <button
          type="button"
          onClick={onLogout}
          className="mt-1 flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-red-300 hover:bg-red-500/10 hover:text-red-200"
        >
          <LogOut size={18} />
          Log out
        </button>
      </div>
    </aside>
  </>
);

export default AdminSidebar;
