import { ArrowRight, ClipboardList, CookingPot, CreditCard, Package, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';

const modules = [
  { icon: ClipboardList, title: 'Orders & KOT', text: 'Record orders and keep kitchen tickets moving with the service team.' },
  { icon: CreditCard, title: 'Billing', text: 'Prepare bills and keep payment records together.' },
  { icon: CookingPot, title: 'Tables', text: 'Organize table service and follow orders by table.' },
  { icon: Package, title: 'Stock & operations', text: 'Manage inventory, ledger entries, expenses and reports.' },
];
const roles = [
  ['Owner / Admin', 'Sets up and controls the restaurant workspace.'],
  ['Manager', 'Works with the sections and permissions the Owner allows.'],
  ['Cashier', 'Handles orders, billing and payment records.'],
  ['Waiter', 'Manages tables and guest orders.'],
  ['Kitchen', 'Works through the kitchen queue and KOTs.'],
];
const steps = [
  ['Restaurant created', 'Super Admin creates a restaurant and assigns a plan.'],
  ['Owner sets up', 'The Owner configures menu, tables, taxes, stock and staff.'],
  ['Team gets access', 'The Owner creates staff accounts with mobile login details.'],
  ['Each role works', 'Team members sign in to the panel for their role.'],
];

const Home = ({ onLoginClick }) => (
  <div className="bg-white">
    <section className="bg-[#17110d] px-5 pb-20 pt-32 text-white sm:px-8 sm:pb-28 sm:pt-40">
      <div className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-[1.2fr_0.8fr] lg:items-center">
        <div>
          <p className="mb-4 text-sm font-semibold uppercase tracking-[0.2em] text-orange-300">Koppee Restaurant POS</p>
          <h1 className="max-w-3xl text-4xl font-semibold leading-tight sm:text-5xl lg:text-6xl">Restaurant POS for cafes, dhabas and restaurants.</h1>
          <p className="mt-6 max-w-2xl text-base leading-7 text-stone-300 sm:text-lg">Bring orders, kitchen tickets, tables, billing and day-to-day restaurant operations into one role-based workspace.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <button type="button" onClick={onLoginClick} className="inline-flex items-center gap-2 rounded-full bg-orange-600 px-6 py-3 font-semibold text-white hover:bg-orange-700">Login to your workspace <ArrowRight size={18} /></button>
            <Link to="/services" className="rounded-full border border-white/30 px-6 py-3 font-semibold text-white hover:border-orange-300 hover:text-orange-200">Explore features</Link>
          </div>
          <p className="mt-5 text-sm text-stone-400">Restaurant teams sign in with the account provided by their Owner or Admin.</p>
        </div>
        <div className="rounded-3xl border border-white/10 bg-white/5 p-6 sm:p-8">
          <div className="flex items-center gap-3"><div className="rounded-xl bg-orange-600/20 p-3 text-orange-300"><ShieldCheck size={25} /></div><div><p className="text-sm text-stone-400">One system</p><h2 className="text-xl font-semibold">Five role-based panels</h2></div></div>
          <div className="mt-6 grid gap-3 sm:grid-cols-2">{roles.map(([name, text]) => <div key={name} className="rounded-xl bg-black/20 p-4"><h3 className="font-semibold text-white">{name}</h3><p className="mt-1 text-sm leading-6 text-stone-300">{text}</p></div>)}</div>
        </div>
      </div>
    </section>
    <section className="px-5 py-16 sm:px-8 sm:py-20"><div className="mx-auto max-w-7xl"><p className="text-sm font-semibold uppercase tracking-[0.2em] text-orange-700">Everyday modules</p><h2 className="mt-3 text-3xl font-semibold text-stone-900 sm:text-4xl">The tools your restaurant team uses</h2><div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{modules.map(({ icon: Icon, title, text }) => <article key={title} className="rounded-2xl border border-stone-200 bg-white p-6"><Icon className="mb-5 text-orange-600" size={27} /><h3 className="font-semibold text-stone-900">{title}</h3><p className="mt-2 text-sm leading-6 text-stone-600">{text}</p></article>)}</div><Link to="/services" className="mt-7 inline-flex items-center gap-2 font-semibold text-orange-700">See all features <ArrowRight size={17} /></Link></div></section>
    <section className="bg-stone-50 px-5 py-16 sm:px-8 sm:py-20"><div className="mx-auto max-w-7xl"><p className="text-sm font-semibold uppercase tracking-[0.2em] text-orange-700">How it works</p><h2 className="mt-3 text-3xl font-semibold text-stone-900 sm:text-4xl">From restaurant setup to the daily shift</h2><div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{steps.map(([title, text], i) => <article key={title} className="rounded-2xl bg-white p-6 ring-1 ring-stone-200"><span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-orange-600 font-semibold text-white">0{i + 1}</span><h3 className="mt-5 font-semibold text-stone-900">{title}</h3><p className="mt-2 text-sm leading-6 text-stone-600">{text}</p></article>)}</div></div></section>
    <section className="px-5 py-16 sm:px-8 sm:py-20"><div className="mx-auto flex max-w-7xl flex-col gap-6 rounded-3xl bg-orange-50 p-7 sm:p-10 md:flex-row md:items-center md:justify-between"><div><p className="text-sm font-semibold uppercase tracking-[0.2em] text-orange-700">Get started</p><h2 className="mt-3 text-3xl font-semibold text-stone-900">Sign in and continue your restaurant workflow.</h2><p className="mt-3 max-w-2xl leading-7 text-stone-600">Your workspace opens according to your assigned role. Customer accounts are not part of this system.</p></div><button type="button" onClick={onLoginClick} className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-orange-600 px-6 py-3 font-semibold text-white hover:bg-orange-700">Staff login <ArrowRight size={18} /></button></div></section>
  </div>
);

export default Home;
