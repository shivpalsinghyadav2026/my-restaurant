import DashboardPage from '../shared/DashboardPage';
import BillingModule from '../../components/cashier/BillingModule';

const CashierPage = ({ module, user, managerPermissions }) => (
  module === 'billing'
    ? <BillingModule />
    : <DashboardPage user={user} managerPermissions={managerPermissions} />
);

export default CashierPage;
