import { useEffect, useState } from 'react';
import { Coffee, Loader2, Lock, Phone, X } from 'lucide-react';

const demoAccounts = {
  admin: { id: 'admin', name: 'Koppee Owner', role: 'owner' },
  manager: { id: 'manager', name: 'Demo Manager', role: 'manager' },
  cashier: { id: 'cashier', name: 'Demo Cashier', role: 'cashier' },
  waiter: { id: 'waiter', name: 'Demo Waiter', role: 'waiter' },
  kitchen: { id: 'kitchen', name: 'Demo Kitchen', role: 'kitchen' },
};

const roleLabels = {
  owner: 'Owner (Admin)',
  manager: 'Manager (Sub Admin)',
  cashier: 'Cashier',
  waiter: 'Waiter',
  kitchen: 'Kitchen',
};

const LoginModal = ({ isOpen, onClose, onLogin }) => {
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    if (!isOpen) return undefined;

    const closeOnEscape = (event) => {
      if (event.key === 'Escape' && !loading) onClose();
    };

    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [isOpen, loading, onClose]);

  const handleLogin = (event) => {
    event.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');

    window.setTimeout(() => {
      const account = demoAccounts[phone.trim().toLowerCase()];
      if (account && password === '123') {
        setSuccess(`Opening ${roleLabels[account.role]} workspace...`);
        window.setTimeout(() => onLogin(account), 500);
      } else {
        setError('Those details did not match a demo account. Check the account IDs below.');
      }
      setLoading(false);
    }, 500);
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-stone-950/70 p-4 backdrop-blur-md"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !loading) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="staff-login-title"
        className="relative my-auto w-full max-w-md overflow-hidden rounded-3xl bg-white shadow-2xl shadow-black/30"
      >
        <button
          type="button"
          onClick={onClose}
          disabled={loading}
          aria-label="Close login"
          className="absolute right-4 top-4 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20 disabled:opacity-50"
        >
          <X size={20} />
        </button>

        <div className="bg-[#17110d]/90 px-7 pb-8 pt-9 text-center text-white sm:px-9">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-orange-600 text-white shadow-lg shadow-orange-950/40">
            <Coffee size={30} strokeWidth={1.8} />
          </div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.22em] text-orange-300">Koppee team</p>
          <h2 id="staff-login-title" className="text-3xl font-semibold">Welcome back</h2>
          <p className="mt-2 text-sm leading-5 text-stone-300">
            One staff login for Owner, Manager, Cashier, Waiter, and Kitchen.
          </p>
        </div>

        <div className="p-6 sm:p-8">
          {error && (
            <div role="alert" className="mb-5 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}
          {success && (
            <div role="status" className="mb-5 rounded-xl border border-green-100 bg-green-50 px-4 py-3 text-sm font-medium text-green-700">
              {success}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-5">
            <div>
              <label htmlFor="staff-phone" className="mb-2 block text-sm font-semibold text-stone-700">
                Employee ID or demo role ID
              </label>
              <div className="login-field">
                <Phone size={18} className="login-field-icon" />
                <input
                  id="staff-phone"
                  type="text"
                  autoComplete="username"
                  placeholder="e.g. admin or cashier"
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                  disabled={loading}
                  className="login-field-control"
                  required
                />
              </div>
            </div>

            <div>
              <label htmlFor="staff-password" className="mb-2 block text-sm font-semibold text-stone-700">
                Password
              </label>
              <div className="login-field">
                <Lock size={18} className="login-field-icon" />
                <input
                  id="staff-password"
                  type="password"
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  disabled={loading}
                  className="login-field-control"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || success}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-orange-600 py-3.5 font-semibold text-white shadow-lg shadow-orange-200 transition hover:bg-orange-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-600 disabled:cursor-wait disabled:opacity-70"
            >
              {loading ? <><Loader2 size={19} className="animate-spin" /> Checking details...</> : 'Sign in'}
            </button>
          </form>

          <div className="mt-6 rounded-xl bg-stone-50 px-4 py-3">
            <p className="text-center text-xs font-semibold text-stone-600">Demo access · password: 123</p>
            <p className="mt-2 text-center text-xs leading-5 text-stone-500">
              Owner: admin · Manager: manager · Cashier: cashier · Waiter: waiter · Kitchen: kitchen
            </p>
          </div>
          
        </div>
      </section>
    </div>
  );
};

export default LoginModal;
