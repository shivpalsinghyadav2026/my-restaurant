import { ArrowRight, Check, ClipboardList, CreditCard, Package, Users } from 'lucide-react';
import { Link } from 'react-router-dom';

const highlights = [
  [ClipboardList, 'Orders & KOT'],
  [CreditCard, 'Billing'],
  [Package, 'Inventory'],
  [Users, 'Staff access'],
];

const Hero = ({ onLoginClick }) => (
  <section className="relative overflow-hidden bg-[#17110d] px-5 pb-20 pt-32 text-white sm:px-8 sm:pb-28 sm:pt-40">
    <div className="absolute -right-24 -top-28 h-96 w-96 rounded-full bg-orange-600/20 blur-3xl" />
    <div className="relative mx-auto grid max-w-7xl gap-12 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
      <div>
        <p className="mb-4 text-sm font-semibold uppercase tracking-[0.2em] text-orange-300">Restaurant operations, connected</p>
        <h1 className="max-w-3xl text-4xl font-semibold leading-tight sm:text-5xl lg:text-6xl">A restaurant POS for cafes, dhabas and restaurants.</h1>
        <p className="mt-6 max-w-2xl text-base leading-7 text-stone-300 sm:text-lg">Koppee brings orders, kitchen tickets, tables and billing into one workspace, with separate panels for each team role.</p>
        <div className="mt-8 flex flex-wrap gap-3"><button type="button" onClick={onLoginClick} className="inline-flex items-center gap-2 rounded-full bg-orange-600 px-6 py-3 font-semibold text-white hover:bg-orange-700">Login <ArrowRight size={18} /></button><Link to="/services" className="rounded-full border border-white/30 px-6 py-3 font-semibold hover:border-orange-300">Explore features</Link></div>
        <p className="mt-5 text-sm text-stone-400">Each team member signs in to the panel assigned to their role.</p>
      </div>
      <div className="rounded-3xl border border-white/10 bg-white/5 p-6 sm:p-8"><div className="flex items-center justify-between gap-4"><div><p className="text-sm text-stone-400">Koppee workspace</p><h2 className="mt-1 text-xl font-semibold">A clear view of the shift</h2></div><span className="rounded-full bg-green-400/10 px-3 py-1 text-xs font-semibold text-green-300">Restaurant POS</span></div><div className="mt-6 grid gap-3 sm:grid-cols-2">{highlights.map(([Icon, label]) => <div key={label} className="flex items-center gap-3 rounded-xl bg-black/20 p-4"><span className="rounded-lg bg-orange-500/15 p-2 text-orange-300"><Icon size={19} /></span><span className="font-medium">{label}</span><Check className="ml-auto text-green-300" size={17} /></div>)}</div><p className="mt-5 text-sm leading-6 text-stone-400">Owners configure their restaurant, then staff use the access they are given.</p></div>
    </div>
  </section>
);

export default Hero;
