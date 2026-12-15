import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { Coffee } from 'lucide-react';
import AdminSidebar from '../../components/admin/AdminSidebar';
import AdminTopbar from '../../components/admin/AdminTopbar';
import ManagerAccessNotice from '../../components/manager/ManagerAccessNotice';
import CashierPage from '../cashier/CashierPage';
import { cashierModuleIds } from '../cashier/moduleIds';
import KitchenPage from '../kitchen/KitchenPage';
import { kitchenModuleIds } from '../kitchen/moduleIds';
import ManagerPage from '../manager/ManagerPage';
import { getManagerModuleIds } from '../manager/moduleIds';
import OwnerPage from './OwnerPage';
import { ownerModuleIds } from './moduleIds';
import { ADMIN_MODULES } from './adminModules';
import WaiterPage from '../waiter/WaiterPage';
import { waiterModuleIds } from '../waiter/moduleIds';

const AdminPanel = ({
  user,
  onLogout,
  managerPermissions,
  onManagerPermissionsChange,
}) => {
  const [activeModule, setActiveModule] = useState('overview');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const rolePages = {
    owner: OwnerPage,
    manager: ManagerPage,
    cashier: CashierPage,
    waiter: WaiterPage,
    kitchen: KitchenPage,
  };

  if (!user) {
    return <Navigate to="/" replace />;
  }

  const allowedModuleIds = {
    owner: ownerModuleIds,
    manager: getManagerModuleIds(managerPermissions),
    cashier: cashierModuleIds,
    waiter: waiterModuleIds,
    kitchen: kitchenModuleIds,
  }[user.role] || ['overview'];
  const visibleModules = ADMIN_MODULES.filter((module) => allowedModuleIds.includes(module.id));
  const currentModule = visibleModules.some((module) => module.id === activeModule)
    ? activeModule
    : 'overview';
  const title = ADMIN_MODULES.find((module) => module.id === currentModule)?.label || 'Overview';
  const WorkspacePage = rolePages[user.role];

  return (
    <div className="min-h-screen bg-stone-100">
      <AdminSidebar
        user={user}
        modules={visibleModules}
        activeModule={currentModule}
        onSelect={setActiveModule}
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
      />
      <div className="min-h-screen lg:ml-72">
        <AdminTopbar
          title={title}
          user={user}
          modules={visibleModules}
          onSelectModule={setActiveModule}
          onToggleSidebar={() => setIsSidebarOpen((open) => !open)}
          onLogout={onLogout}
        />
        <div className="mx-auto max-w-[1600px] px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
          {user.role === 'manager' && <ManagerAccessNotice />}
          {WorkspacePage && (
            <WorkspacePage
              module={currentModule}
              user={user}
              managerPermissions={managerPermissions}
              onManagerPermissionsChange={onManagerPermissionsChange}
            />
          )}
        </div>
        <footer className="px-4 pb-6 text-center text-xs text-stone-400 sm:px-6 lg:px-8">
          <span className="inline-flex items-center gap-1.5"><Coffee size={13} /> Koppee POS demo workspace · Sample data only</span>
        </footer>
      </div>
    </div>
  );
};

export default AdminPanel;
