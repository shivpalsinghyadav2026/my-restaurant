import DashboardPage from '../shared/DashboardPage';
import BillingModule from '../../components/cashier/BillingModule';
import KitchenQueueModule from '../../components/kitchen/KitchenQueueModule';
import ExpensesModule from '../../components/admin/ExpensesModule';
import InventoryModule from '../../components/admin/InventoryModule';
import LedgerModule from '../../components/admin/LedgerModule';
import ReportsModule from '../../components/admin/ReportsModule';
import SettingsModule from '../../components/admin/SettingsModule';
import StaffAccessModule from '../../components/admin/StaffAccessModule';
import MenuManagementModule from '../../components/admin/MenuManagementModule';
import OrdersModule from '../../components/waiter/OrdersModule';
import TablesModule from '../../components/waiter/TablesModule';

const modulePages = {
  menu: MenuManagementModule,
  orders: OrdersModule,
  tables: TablesModule,
  billing: BillingModule,
  kitchen: KitchenQueueModule,
  inventory: InventoryModule,
  ledger: LedgerModule,
  expenses: ExpensesModule,
  reports: ReportsModule,
};

const OwnerPage = ({
  module,
  user,
  restaurantName,
  restaurantProfile,
  managerPermissions,
  onManagerPermissionsChange,
  onChangePassword,
}) => {
  if (module === 'overview') return <DashboardPage user={user} managerPermissions={managerPermissions} />;
  if (module === 'staff') {
    return (
      <StaffAccessModule
        isOwner
        managerPermissions={managerPermissions}
        onManagerPermissionsChange={onManagerPermissionsChange}
      />
    );
  }
  if (module === 'settings') {
    return (
      <SettingsModule
        user={user}
        restaurantName={restaurantName}
        restaurantProfile={restaurantProfile}
        onChangePassword={onChangePassword}
      />
    );
  }
  const ModulePage = modulePages[module];
  return ModulePage ? <ModulePage user={user} /> : <DashboardPage user={user} managerPermissions={managerPermissions} />;
};

export default OwnerPage;
