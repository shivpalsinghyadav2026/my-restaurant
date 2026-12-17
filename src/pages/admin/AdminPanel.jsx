import { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { Coffee, Eye, EyeOff, KeyRound, X } from 'lucide-react';
import api, { errorMessage } from '../../services/api';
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
import { usePos } from '../../store/PosStore';

const AdminPanel = ({
  user,
  onLogout,
  onUserUpdate,
  managerPermissions,
  onManagerPermissionsChange,
}) => {
  const { loadTables } = usePos();
  const [activeModule, setActiveModule] = useState('overview');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordError, setPasswordError] = useState('');
  const [passwordSuccess, setPasswordSuccess] = useState('');
  const [restaurantProfile, setRestaurantProfile] = useState(null);
  const [profileLoading, setProfileLoading] = useState(true);
  const [profileError, setProfileError] = useState('');
  const [profileRequestKey, setProfileRequestKey] = useState(0);
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [visiblePasswords, setVisiblePasswords] = useState({
    currentPassword: false,
    newPassword: false,
    confirmPassword: false,
  });

  useEffect(() => {
    if (user?.mustChangePassword) {
      setPasswordError('');
      setPasswordSuccess('');
      setPasswordOpen(true);
    }
  }, [user?.id, user?.mustChangePassword]);

  useEffect(() => {
    if (!user?.id) return undefined;

    let active = true;
    const loadProfile = async () => {
      try {
        const { data } = await api.get('/auth/profile');
        if (!data.success || !data.user || !data.restaurant) {
          throw new Error(data.message || 'Restaurant profile is incomplete.');
        }

        if (active) {
          setRestaurantProfile(data.restaurant);
          setProfileError('');
        }
      } catch (err) {
        if (active) setProfileError(errorMessage(err));
      } finally {
        if (active) setProfileLoading(false);
      }
    };

    loadProfile();
    return () => {
      active = false;
    };
  }, [user?.id, profileRequestKey]);
  useEffect(() => {
    if (user?.id && ['owner', 'manager', 'waiter', 'cashier'].includes(user.role)) loadTables();
  }, [user?.id, user?.role, loadTables]);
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

  const effectiveManagerPermissions = user.role === 'manager'
    ? (Array.isArray(user.modulePermissions) ? user.modulePermissions : {})
    : managerPermissions;
  const allowedModuleIds = {
    owner: ownerModuleIds,
    manager: getManagerModuleIds(effectiveManagerPermissions),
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
  const restaurantName = restaurantProfile?.restaurantName
    || user.restaurantName
    || user.restaurant_name
    || user.restaurant?.restaurantName
    || user.restaurant?.restaurant_name
    || user.restaurant?.name
    || (profileLoading ? 'Loading restaurant...' : 'Restaurant name unavailable');

  const retryProfile = () => {
    setRestaurantProfile(null);
    setProfileError('');
    setProfileLoading(true);
    setProfileRequestKey((key) => key + 1);
  };

  const openPasswordModal = () => {
    setPasswordError('');
    setPasswordSuccess('');
    setPasswordOpen(true);
  };

  const changePassword = async (event) => {
    event.preventDefault();
    setPasswordError('');
    setPasswordSuccess('');

    if (
      !passwordForm.currentPassword ||
      !passwordForm.newPassword ||
      !passwordForm.confirmPassword
    ) {
      setPasswordError('Please fill all password fields.');
      return;
    }

    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setPasswordError('New passwords do not match.');
      return;
    }

    if (passwordForm.newPassword.length < 6) {
      setPasswordError('New password must be at least 6 characters.');
      return;
    }

    setPasswordSaving(true);

    try {
      const { data } = await api.post('/auth/change-password', {
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
      });

      if (!data.success) {
        throw new Error(data.message || 'Password change failed');
      }

      onUserUpdate?.(data.user);
      setPasswordSuccess(data.message || 'Password changed successfully');
      setPasswordForm({
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
      });
    } catch (err) {
      setPasswordError(errorMessage(err));
    } finally {
      setPasswordSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-stone-100">
      <AdminSidebar
        user={user}
        restaurantName={restaurantName}
        modules={visibleModules}
        activeModule={currentModule}
        onSelect={setActiveModule}
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        onLogout={onLogout}
      />
      <div className="min-h-screen lg:ml-72">
        <AdminTopbar
          title={title}
          user={user}
          restaurantName={restaurantName}
          modules={visibleModules}
          onSelectModule={setActiveModule}
          onToggleSidebar={() => setIsSidebarOpen((open) => !open)}
        />
        <div className="mx-auto max-w-[1600px] px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
          {profileError && (
            <div role="alert" className="mb-5 flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 sm:flex-row sm:items-center sm:justify-between">
              <span>Could not load restaurant profile: {profileError}</span>
              <button
                type="button"
                onClick={retryProfile}
                className="self-start rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-700 sm:self-auto"
              >
                Retry
              </button>
            </div>
          )}
          {user.role === 'manager' && <ManagerAccessNotice />}
          {WorkspacePage && (
            <WorkspacePage
              module={currentModule}
              user={user}
              restaurantName={restaurantName}
              restaurantProfile={restaurantProfile}
              managerPermissions={managerPermissions}
              onManagerPermissionsChange={onManagerPermissionsChange}
              onChangePassword={openPasswordModal}
            />
          )}
        </div>
        <footer className="px-4 pb-6 text-center text-xs text-stone-400 sm:px-6 lg:px-8">
          <span className="inline-flex items-center gap-1.5"><Coffee size={13} /> Orders, KOT, billing and menu/table data use the backend; other demo modules stay separate</span>
        </footer>
      </div>
      {passwordOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-stone-950/60 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !passwordSaving && !user?.mustChangePassword) {
              setPasswordOpen(false);
            }
          }}
        >
          <form
            onSubmit={changePassword}
            className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-orange-100 text-orange-700">
                  <KeyRound size={22} />
                </span>
                <div>
                  <h2 className="text-xl font-semibold text-stone-900">Change password</h2>
                  <p className="mt-1 text-xs text-stone-500">Update your account password</p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Close"
                disabled={passwordSaving || user?.mustChangePassword}
                onClick={() => setPasswordOpen(false)}
                className="rounded-full p-2 text-stone-500 hover:bg-stone-100"
              >
                <X size={20} />
              </button>
            </div>

            {passwordError && (
              <p role="alert" className="mt-5 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
                {passwordError}
              </p>
            )}
            {passwordSuccess && (
              <p role="status" className="mt-5 rounded-xl bg-green-50 px-4 py-3 text-sm text-green-700">
                {passwordSuccess}
              </p>
            )}

            <div className="mt-5 space-y-4">
              {[
                ['currentPassword', 'Current password'],
                ['newPassword', 'New password'],
                ['confirmPassword', 'Confirm new password'],
              ].map(([key, label]) => (
                <label key={key} className="block text-sm font-semibold text-stone-700">
                  {label}
                  <span className="relative mt-2 block">
                    <input
                      type={visiblePasswords[key] ? 'text' : 'password'}
                      value={passwordForm[key]}
                      autoComplete={key === 'currentPassword' ? 'current-password' : 'new-password'}
                      required
                      onChange={(event) =>
                        setPasswordForm((old) => ({
                          ...old,
                          [key]: event.target.value,
                        }))
                      }
                      className="w-full rounded-xl border border-stone-300 px-4 py-3 pr-12 font-normal outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
                    />
                    <button
                      type="button"
                      aria-label={visiblePasswords[key] ? `Hide ${label}` : `Show ${label}`}
                      onClick={() =>
                        setVisiblePasswords((old) => ({
                          ...old,
                          [key]: !old[key],
                        }))
                      }
                      className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-2 text-stone-500 hover:bg-stone-100"
                    >
                      {visiblePasswords[key] ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </span>
                </label>
              ))}
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                disabled={passwordSaving || user?.mustChangePassword}
                onClick={() => setPasswordOpen(false)}
                className="rounded-xl border border-stone-300 px-5 py-2.5 text-sm font-semibold text-stone-700 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={passwordSaving}
                className="rounded-xl bg-orange-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-orange-700 disabled:opacity-60"
              >
                {passwordSaving ? 'Changing...' : 'Change password'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default AdminPanel;
