import DashboardPage from '../shared/DashboardPage';
import KitchenQueueModule from '../../components/kitchen/KitchenQueueModule';

const KitchenPage = ({ module, user, managerPermissions }) => (
  module === 'kitchen'
    ? <KitchenQueueModule user={user} />
    : <DashboardPage user={user} managerPermissions={managerPermissions} />
);

export default KitchenPage;
