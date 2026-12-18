import DashboardPage from '../shared/DashboardPage';
import BillingModule from '../../components/cashier/BillingModule';
import OrdersModule from '../../components/waiter/OrdersModule';
import LedgerModule from '../../components/admin/LedgerModule';

const modulePages = {
  orders: OrdersModule,
  billing: BillingModule,
  ledger: LedgerModule,
};

const CashierPage = ({ module, user, managerPermissions }) => {
  if (module === 'overview') return <DashboardPage user={user} managerPermissions={managerPermissions} />;
  const ModulePage = modulePages[module];
  return ModulePage ? <ModulePage user={user} /> : <DashboardPage user={user} managerPermissions={managerPermissions} />;
};

export default CashierPage;
