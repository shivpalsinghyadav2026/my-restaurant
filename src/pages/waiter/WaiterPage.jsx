import DashboardPage from '../shared/DashboardPage';
import OrdersModule from '../../components/waiter/OrdersModule';
import TablesModule from '../../components/waiter/TablesModule';

const modulePages = {
  orders: OrdersModule,
  tables: TablesModule,
};

const WaiterPage = ({ module, user, managerPermissions }) => {
  if (module === 'overview') return <DashboardPage user={user} managerPermissions={managerPermissions} />;
  const ModulePage = modulePages[module];
  return ModulePage ? <ModulePage user={user} /> : <DashboardPage user={user} managerPermissions={managerPermissions} />;
};

export default WaiterPage;
