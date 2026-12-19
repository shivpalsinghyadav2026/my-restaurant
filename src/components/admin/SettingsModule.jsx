import { useState } from 'react';
import { KeyRound, Store, UserRound } from 'lucide-react';
import { SectionHeading } from '../shared/AdminModulePrimitives';
import { formatCurrency } from '../../store/PosStore';

const roleLabels = {
  owner: 'Owner · Admin',
  manager: 'Manager · Sub Admin',
  cashier: 'Cashier',
  waiter: 'Waiter',
  kitchen: 'Kitchen',
};

const SettingsModule = ({ user, restaurantName, restaurantProfile, onChangePassword }) => {
  const [showProfile, setShowProfile] = useState(false);
  const restaurant = restaurantProfile
    || (user?.restaurant && typeof user.restaurant === 'object' ? user.restaurant : {});
  const payments = Array.isArray(restaurant.payments)
    ? restaurant.payments
    : Array.isArray(user?.payments)
      ? user.payments
      : [];
  const latestPayment = payments[0] || {};
  const plan = restaurant.plan ?? user?.plan ?? user?.subscription?.plan;
  const planName = typeof plan === 'object' ? plan?.name || plan?.planName : plan;
  const paymentReceived = restaurant.paymentReceived
    ?? restaurant.paid;
  const paymentStatus = typeof paymentReceived === 'boolean'
    ? paymentReceived ? 'Received' : 'Pending'
    : payments.length ? 'Received' : 'Not available';
  const amountPaid = latestPayment.total
    ?? latestPayment.amount
    ?? user?.amount
    ?? restaurant.amount;
  const formattedAmount = amountPaid === undefined
    ? '—'
    : Number.isFinite(Number(amountPaid))
      ? formatCurrency(amountPaid)
      : String(amountPaid);
  const profileDetails = [
    ['Restaurant name', restaurantName || restaurant.restaurantName || '—'],
    ['Owner name', restaurant.ownerName || user?.name || '—'],
    ['Contact phone', restaurant.phone || user?.phone || user?.username || '—'],
    ['Email', restaurant.email || user?.email || '—'],
    ['City', restaurant.city || '—'],
    ['Plan', planName || '—'],
    ['Payment status', paymentStatus],
    ['Paid via', latestPayment.mode || restaurant.mode || user?.mode || user?.paymentMode || '—'],
    ['Amount paid', formattedAmount],
    ['Payment reference', latestPayment.reference || restaurant.reference || user?.reference || '—'],
    ['Last payment date', latestPayment.createdAt
      ? new Date(latestPayment.createdAt).toLocaleDateString('en-NP')
      : '—'],
    ['Last invoice', latestPayment.invoiceNo || '—'],
    ['Plan expiry', restaurant.expiryDate
      ? new Date(restaurant.expiryDate).toLocaleDateString('en-NP')
      : '—'],
    ['Name', user?.name],
    ['Role', roleLabels[user?.role] || user?.role],
  ].map(([label, value]) => [label, value || '—']);

  return (
    <section>
      <SectionHeading title="Account settings" description="View your account details or update your password." />
      <div className="grid gap-4 md:grid-cols-2">
        <article className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-6">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-orange-100 text-orange-700">
            <UserRound size={21} />
          </span>
          <h3 className="mt-4 font-semibold text-stone-900">View profile</h3>
          <p className="mt-1 text-sm text-stone-500">See the account details available from your login.</p>
          <button
            type="button"
            onClick={() => setShowProfile((open) => !open)}
            aria-expanded={showProfile}
            className="mt-4 rounded-xl border border-stone-200 px-4 py-2.5 text-sm font-semibold text-stone-700 hover:bg-stone-50"
          >
            {showProfile ? 'Hide profile' : 'View profile'}
          </button>
        </article>

        <article className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-6">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-100 text-blue-700">
            <KeyRound size={21} />
          </span>
          <h3 className="mt-4 font-semibold text-stone-900">Change password</h3>
          <p className="mt-1 text-sm text-stone-500">Update the password you use to sign in.</p>
          <button
            type="button"
            onClick={onChangePassword}
            className="mt-4 rounded-xl bg-orange-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-orange-700"
          >
            Change password
          </button>
        </article>
      </div>

      {showProfile && (
        <div className="mt-4 rounded-2xl border border-stone-200 bg-white p-5 sm:p-6">
          <h3 className="flex items-center gap-2 font-semibold text-stone-900">
            <Store size={18} /> Profile details
          </h3>
          <dl className="mt-4 grid gap-4 sm:grid-cols-2">
            {profileDetails.map(([label, value]) => (
              <div key={label} className="min-w-0 rounded-xl bg-stone-50 p-4">
                <dt className="text-xs font-medium text-stone-500">{label}</dt>
                <dd className="mt-1 break-words text-sm font-semibold text-stone-900">{value}</dd>
              </div>
            ))}
          </dl>
          {payments.length > 1 && <p className="mt-4 text-xs text-stone-500">Showing the latest payment from your account history.</p>}
        </div>
      )}
    </section>
  );
};

export default SettingsModule;
