import { useState } from 'react';
import { Coffee, LockKeyhole, UserRound } from 'lucide-react';

const roles = [
  { value: 'owner', label: 'Owner (Admin)', description: 'Full access to the restaurant workspace.' },
  { value: 'manager', label: 'Manager (Sub Admin)', description: 'Access is limited to permissions granted by the Owner.' },
  { value: 'cashier', label: 'Cashier', description: 'Creates bills and handles payments.' },
  { value: 'waiter', label: 'Waiter', description: 'Takes guest orders and sends them to the kitchen.' },
  { value: 'kitchen', label: 'Kitchen', description: 'Views incoming orders that need to be prepared.' },
];

const Register = ({ onLoginClick }) => {
  const [feedback, setFeedback] = useState(null);
  const [selectedRole, setSelectedRole] = useState('');

  const handleSubmit = (event) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);

    if (formData.get('password') !== formData.get('confirmPassword')) {
      setFeedback({ type: 'error', text: 'Passwords do not match. Please check both fields.' });
      return;
    }

    const roleLabel = roles.find((role) => role.value === formData.get('role'))?.label;
    setFeedback({
      type: 'success',
      text: `${roleLabel} registration details are ready for review. This demo does not create an account; an Owner must approve access.`,
    });
  };

  const inputClassName = 'register-field-control';

  return (
    <section className="min-h-screen bg-stone-100 px-4 pb-14 pt-24 sm:px-6 sm:pt-28">
      <div className="mx-auto grid max-w-6xl overflow-hidden rounded-3xl bg-white shadow-xl shadow-stone-900/10 md:grid-cols-[0.8fr_1.2fr]">
        <aside className="relative overflow-hidden bg-[#17110d] px-6 py-8 text-white sm:px-9 sm:py-10 md:px-10 md:py-12">
          <div className="absolute -right-20 -top-20 h-56 w-56 rounded-full bg-orange-600/20 blur-3xl" />
          <div className="relative">
            <div className="mb-8 flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-600 shadow-lg shadow-orange-950/30">
              <Coffee size={24} />
            </div>
            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-orange-300">Koppee team</p>
            <h1 className="max-w-sm text-3xl font-semibold leading-tight sm:text-4xl">
              Good people make a great cafe.
            </h1>
            <p className="mt-4 max-w-md text-sm leading-6 text-stone-300">
              Start your staff registration here. Your details will be reviewed by the restaurant
              Owner before account access is approved.
            </p>

            <div className="mt-8 space-y-4 rounded-2xl border border-white/10 bg-white/5 p-5">
              <div className="flex items-start gap-3">
                <UserRound size={18} className="mt-0.5 shrink-0 text-orange-300" />
                <p className="text-sm leading-5 text-stone-200">Use your real name, employee ID, and work contact details.</p>
              </div>
              <div className="flex items-start gap-3">
                <LockKeyhole size={18} className="mt-0.5 shrink-0 text-orange-300" />
                <p className="text-sm leading-5 text-stone-200">Choose a strong password and keep it private.</p>
              </div>
            </div>

            <div className="mt-8 border-t border-white/10 pt-6">
              <h2 className="mb-4 text-xs font-semibold uppercase tracking-[0.16em] text-orange-300">Team access</h2>
              <ul className="space-y-3">
                {roles.map((role) => (
                  <li key={role.value} className="flex items-start justify-between gap-3 text-sm">
                    <span className="font-medium text-white">{role.label}</span>
                    <span className="max-w-[13rem] text-right leading-5 text-stone-400">{role.description}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </aside>

        <section className="px-5 py-8 sm:px-9 sm:py-10 md:px-10 md:py-12">
          <div className="mb-7">
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-orange-700">Staff onboarding</p>
            <h2 className="text-2xl font-semibold text-stone-900 sm:text-3xl">Create your account</h2>
            <p className="mt-2 text-sm leading-6 text-stone-600">Fill in your details to request access to the Koppee staff portal.</p>
          </div>

          {feedback && (
            <div
              role={feedback.type === 'error' ? 'alert' : 'status'}
              className={`mb-5 rounded-xl border px-4 py-3 text-sm leading-6 ${
                feedback.type === 'error'
                  ? 'border-red-200 bg-red-50 text-red-700'
                  : 'border-green-200 bg-green-50 text-green-800'
              }`}
            >
              {feedback.text}
            </div>
          )}

          <form onSubmit={handleSubmit} className="grid gap-x-4 gap-y-4 sm:grid-cols-2">
            <div>
              <label htmlFor="register-name" className="mb-1.5 block text-sm font-medium text-stone-700">Full name</label>
              <input
                id="register-name"
                name="fullName"
                type="text"
                autoComplete="name"
                placeholder="e.g. Aanya Sharma"
                className={inputClassName}
                required
              />
            </div>
            <div>
              <label htmlFor="register-employee-id" className="mb-1.5 block text-sm font-medium text-stone-700">Employee ID</label>
              <input
                id="register-employee-id"
                name="employeeId"
                type="text"
                placeholder="Your staff ID"
                className={inputClassName}
                required
              />
            </div>
            <div>
              <label htmlFor="register-email" className="mb-1.5 block text-sm font-medium text-stone-700">Work email</label>
              <input
                id="register-email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="you@koppee.com"
                className={inputClassName}
                required
              />
            </div>
            <div>
              <label htmlFor="register-phone" className="mb-1.5 block text-sm font-medium text-stone-700">Phone number</label>
              <input
                id="register-phone"
                name="phone"
                type="tel"
                autoComplete="tel"
                placeholder="+91 98765 43210"
                className={inputClassName}
                required
              />
            </div>
            <div>
              <label htmlFor="register-role" className="mb-1.5 block text-sm font-medium text-stone-700">Job role</label>
              <select
                id="register-role"
                name="role"
                className={inputClassName}
                value={selectedRole}
                onChange={(event) => {
                  setSelectedRole(event.target.value);
                  setFeedback(null);
                }}
                required
              >
                <option value="" disabled>Select your role</option>
                {roles.map((role) => (
                  <option key={role.value} value={role.value}>{role.label}</option>
                ))}
              </select>
              {selectedRole && (
                <p className="mt-2 text-xs leading-5 text-stone-500" aria-live="polite">
                  {roles.find((role) => role.value === selectedRole)?.description}
                </p>
              )}
            </div>
            <div>
              <label htmlFor="register-outlet" className="mb-1.5 block text-sm font-medium text-stone-700">Outlet</label>
              <select id="register-outlet" name="outlet" className={inputClassName} defaultValue="" required>
                <option value="" disabled>Select your outlet</option>
                <option>Koppee - New Delhi</option>
              </select>
            </div>
            <div>
              <label htmlFor="register-password" className="mb-1.5 block text-sm font-medium text-stone-700">Password</label>
              <input
                id="register-password"
                name="password"
                type="password"
                autoComplete="new-password"
                placeholder="At least 8 characters"
                minLength={8}
                className={inputClassName}
                required
              />
            </div>
            <div>
              <label htmlFor="register-confirm-password" className="mb-1.5 block text-sm font-medium text-stone-700">Confirm password</label>
              <input
                id="register-confirm-password"
                name="confirmPassword"
                type="password"
                autoComplete="new-password"
                placeholder="Re-enter your password"
                minLength={8}
                className={inputClassName}
                required
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="register-invite" className="mb-1.5 block text-sm font-medium text-stone-700">
                Manager invite code <span className="font-normal text-stone-400">(optional)</span>
              </label>
              <input
                id="register-invite"
                name="inviteCode"
                type="text"
                autoComplete="off"
                placeholder="Add a code from your manager, if you have one"
                className={inputClassName}
              />
            </div>
            <div className="sm:col-span-2">
              <label className="flex items-start gap-3 text-sm leading-5 text-stone-600">
                <input
                  type="checkbox"
                  name="managerApproval"
                  required
                  className="mt-1 h-4 w-4 shrink-0 accent-orange-600"
                />
                <span>I confirm these details are correct and understand that an Owner must approve my staff account.</span>
              </label>
            </div>
            <div className="sm:col-span-2">
              <button
                type="submit"
                className="w-full rounded-xl bg-orange-600 px-5 py-3.5 font-semibold text-white shadow-md shadow-orange-200 transition-colors hover:bg-orange-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-600"
              >
                Submit registration request
              </button>
              <p className="mt-4 text-center text-sm text-stone-600">
                Already on the team?{' '}
                <button type="button" onClick={onLoginClick} className="font-semibold text-orange-700 hover:text-orange-900">
                  Staff login
                </button>
              </p>
            </div>
          </form>

          <p className="mt-5 text-center text-xs leading-5 text-stone-400">
            Demo form only. Account creation and secure approval need a connected backend.
          </p>
        </section>
      </div>
    </section>
  );
};

export default Register;
