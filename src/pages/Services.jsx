import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';

const features = [
  {
    number: '01',
    title: 'Order & KOT management',
    description: 'Capture guest orders and send clear Kitchen Order Tickets to the preparation team.',
  },
  {
    number: '02',
    title: 'Table management',
    description: 'Keep table service organized and make it easier to follow orders by table.',
  },
  {
    number: '03',
    title: 'Inventory & raw material',
    description: 'Keep an eye on ingredients and stock used in day-to-day food service.',
  },
  {
    number: '04',
    title: 'Cloud access',
    description: 'Access your restaurant workspace from connected devices wherever you work.',
  },
  {
    number: '05',
    title: 'Due & credit ledger',
    description: 'Keep due amounts and credit records together instead of scattered notes.',
  },
  {
    number: '06',
    title: 'Expenses & purchases',
    description: 'Record business expenses and purchases to keep operational costs visible.',
  },
  {
    number: '07',
    title: 'Staff management',
    description: 'Organize team accounts around the responsibilities and access they need.',
  },
  {
    number: '08',
    title: 'Advanced reporting',
    description: 'Review business activity and useful summaries to support better decisions.',
  },
];

const roles = [
  { title: 'Owner (Admin)', detail: 'Oversees the complete restaurant workspace.' },
  { title: 'Manager (Sub Admin)', detail: 'Sees only the areas and permissions allowed by the Owner.' },
  { title: 'Cashier', detail: 'Creates bills and handles payment records.' },
  { title: 'Waiter', detail: 'Takes guest orders and routes them to the kitchen.' },
  { title: 'Kitchen', detail: 'Views the order queue and prepares incoming items.' },
];

const businesses = [
  'Restaurant & fine dining',
  'Cafe & coffee shop',
  'Hotel & resort',
  'Bakery & sweet shop',
  'Tea shop & fast food',
];

const workflow = [
  { title: 'Take an order', detail: 'The service team records the guest’s order.' },
  { title: 'Send it to the kitchen', detail: 'KOT details reach the team preparing the food.' },
  { title: 'Bill and record', detail: 'The cashier completes the bill and payment record.' },
  { title: 'Review operations', detail: 'Authorized users review stock, costs, and reports.' },
];

const Services = () => (
  <div className="bg-white">
    <section className="bg-stone-50 px-5 pb-14 pt-28 sm:px-8 sm:pb-16 sm:pt-36">
      <div className="mx-auto max-w-7xl">
        <p className="mb-3 text-sm font-semibold uppercase tracking-[0.2em] text-orange-700">Restaurant & cafe POS</p>
        <h1 className="max-w-4xl text-4xl font-semibold leading-tight text-stone-900 sm:text-5xl">
          The tools to run service, stock, staff, and sales in one place.
        </h1>
        <p className="mt-5 max-w-3xl text-base leading-7 text-stone-600 sm:text-lg">
          From table orders and Kitchen Order Tickets to inventory and reporting, Koppee helps
          connect the everyday work happening across your food business.
        </p>
        <div className="mt-7 flex flex-wrap gap-3">
          <a
            href="mailto:hello@koppee.com?subject=Koppee%20POS%20enquiry"
            className="inline-flex items-center gap-2 rounded-full bg-orange-600 px-6 py-3 font-semibold text-white transition-colors hover:bg-orange-700"
          >
            Talk to our team <ArrowRight size={18} />
          </a>
          <Link
            to="/about"
            className="rounded-full border border-stone-300 px-6 py-3 font-semibold text-stone-800 transition-colors hover:border-orange-400 hover:text-orange-800"
          >
            About Koppee
          </Link>
        </div>
      </div>
    </section>

    <section className="px-5 py-16 sm:px-8 sm:py-20 lg:py-24">
      <div className="mx-auto max-w-7xl">
        <div className="mb-10 max-w-2xl">
          <p className="mb-3 text-sm font-semibold uppercase tracking-[0.2em] text-orange-700">Powerful features</p>
          <h2 className="text-3xl font-semibold text-stone-900 sm:text-4xl">Daily operations, connected</h2>
          <p className="mt-4 leading-7 text-stone-600">
            Replace disconnected slips, ledgers, and hand-offs with one workflow designed for food service.
          </p>
        </div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((feature) => (
            <article key={feature.number} className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm transition-shadow hover:shadow-md">
              <span className="mb-5 inline-flex h-11 w-11 items-center justify-center rounded-full bg-[#17110d] text-sm font-semibold text-orange-300">
                {feature.number}
              </span>
              <h3 className="mb-3 text-lg font-semibold text-stone-900">{feature.title}</h3>
              <p className="text-sm leading-6 text-stone-600">{feature.description}</p>
            </article>
          ))}
        </div>
      </div>
    </section>

    <section className="bg-stone-50 px-5 py-16 sm:px-8 sm:py-20">
      <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:items-start">
        <div>
          <p className="mb-3 text-sm font-semibold uppercase tracking-[0.2em] text-orange-700">A place for every role</p>
          <h2 className="text-3xl font-semibold text-stone-900 sm:text-4xl">The right view for the right person.</h2>
          <p className="mt-4 leading-7 text-stone-600">
            The team uses one system, while access follows each person’s responsibilities. The Owner
            remains in control of which areas a Manager can see.
          </p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {roles.map((role) => (
            <article key={role.title} className="rounded-xl bg-white p-5 ring-1 ring-stone-200">
              <h3 className="font-semibold text-stone-900">{role.title}</h3>
              <p className="mt-2 text-sm leading-6 text-stone-600">{role.detail}</p>
            </article>
          ))}
        </div>
      </div>
    </section>

    <section className="px-5 py-16 sm:px-8 sm:py-20 lg:py-24">
      <div className="mx-auto max-w-7xl">
        <div className="mb-9 max-w-2xl">
          <p className="mb-3 text-sm font-semibold uppercase tracking-[0.2em] text-orange-700">How a service flows</p>
          <h2 className="text-3xl font-semibold text-stone-900 sm:text-4xl">From first order to end-of-day review</h2>
        </div>
        <div className="grid gap-5 md:grid-cols-4">
          {workflow.map((step, index) => (
            <article key={step.title} className="relative rounded-2xl bg-orange-50 p-6">
              <span className="mb-5 inline-flex h-10 w-10 items-center justify-center rounded-full bg-orange-600 font-semibold text-white">
                {index + 1}
              </span>
              <h3 className="mb-2 text-lg font-semibold text-stone-900">{step.title}</h3>
              <p className="text-sm leading-6 text-stone-600">{step.detail}</p>
            </article>
          ))}
        </div>
      </div>
    </section>

    <section className="bg-[#17110d] px-5 py-16 text-white sm:px-8 sm:py-20">
      <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-[1.2fr_0.8fr]">
        <div>
          <p className="mb-3 text-sm font-semibold uppercase tracking-[0.2em] text-orange-300">Made for food businesses</p>
          <h2 className="text-3xl font-semibold sm:text-4xl">A fit for the way food service works.</h2>
          <ul className="mt-7 grid gap-3 sm:grid-cols-2">
            {businesses.map((business) => (
              <li key={business} className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 px-4 py-3">
                <span aria-hidden="true" className="flex h-6 w-6 items-center justify-center rounded-full bg-orange-500 text-sm font-bold text-white">✓</span>
                <span className="text-sm font-medium text-stone-100">{business}</span>
              </li>
            ))}
          </ul>
        </div>
        <aside className="self-center rounded-2xl border border-white/10 bg-white/5 p-6 sm:p-8">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-stone-400">Focused by design</p>
          <h3 className="mt-3 text-xl font-semibold">Built for food service operations</h3>
          <p className="mt-3 leading-7 text-stone-300">
            Koppee POS is designed around menus, tables, kitchen tickets, ingredients, and restaurant
            teams—not general retail checkout.
          </p>
          <p className="mt-4 border-t border-white/10 pt-4 text-sm leading-6 text-stone-400">
            Not intended for retail shops, kirana stores, marts, or wholesale businesses.
          </p>
        </aside>
      </div>
    </section>

    <section className="px-5 py-16 sm:px-8 sm:py-20">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 rounded-3xl bg-orange-50 p-7 sm:p-10 md:flex-row md:items-center md:justify-between">
        <div className="max-w-2xl">
          <p className="mb-3 text-sm font-semibold uppercase tracking-[0.2em] text-orange-700">See what fits your team</p>
          <h2 className="text-3xl font-semibold text-stone-900 sm:text-4xl">Let’s make your next shift feel more connected.</h2>
          <p className="mt-3 leading-7 text-stone-600">Ask us about the restaurant and cafe POS workflow for your business.</p>
        </div>
        <a
          href="mailto:hello@koppee.com?subject=Koppee%20POS%20enquiry"
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-orange-600 px-6 py-3 font-semibold text-white transition-colors hover:bg-orange-700"
        >
          Contact Koppee <ArrowRight size={18} />
        </a>
      </div>
    </section>
  </div>
);

export default Services;
