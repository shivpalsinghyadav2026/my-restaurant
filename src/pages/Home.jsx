import { ArrowRight, BarChart3, ClipboardList, CreditCard, CookingPot, Package, ShieldCheck, Table2, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import Hero from '../components/Hero';

const roles = [
  [ShieldCheck, 'Owner', 'Set up the restaurant, manage operations, staff and reports.'],
  [Users, 'Manager', 'Work with the sections enabled by the Owner.'],
  [CreditCard, 'Cashier', 'Handle orders, bills and recorded payments.'],
  [Table2, 'Waiter', 'Manage tables and send orders to the kitchen.'],
  [CookingPot, 'Kitchen', 'Follow the preparation queue and update KOT progress.'],
];
const modules = [
  [ClipboardList, 'Orders & KOT'], [CreditCard, 'Billing'], [Table2, 'Tables'], [Package, 'Inventory'],
  [BarChart3, 'Expenses & credit ledger'], [Users, 'Reports & staff access'],
];
const steps = [
  ['Set up your restaurant', 'Configure menu, tables, kitchen and editable VAT settings.'],
  ['Add your staff', 'Create team accounts and give each person the right role access.'],
  ['Start taking orders', 'Coordinate tables, kitchen tickets, bills and daily reporting.'],
];

const Home = ({ onLoginClick }) => <div className="public-page">
  <Hero onLoginClick={onLoginClick}/>
  <section className="border-b border-orange-100 bg-orange-50 px-5 py-5 sm:px-8"><div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-9 gap-y-3 text-center text-sm font-medium text-stone-700 sm:justify-between"><span>For restaurants, cafes and dhabas in Nepal</span><span>Prices in Rs</span><span>13% default VAT, editable per restaurant</span><span>Designed for +977 phone logins</span><span>Runs in a phone, tablet or computer browser</span></div></section>
  <section className="px-5 py-16 sm:px-8 sm:py-20"><div className="mx-auto max-w-7xl"><p className="text-sm font-semibold uppercase tracking-[0.2em] text-orange-700">A smoother daily shift</p><h2 className="mt-3 max-w-2xl text-3xl font-semibold text-stone-900 sm:text-4xl">Set up once. Give every role a clear place to work.</h2><div className="mt-9 grid gap-5 md:grid-cols-3">{steps.map(([title,text],index)=><article key={title} className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-lg"><span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-orange-600 font-semibold text-white">0{index+1}</span><h3 className="mt-5 text-lg font-semibold text-stone-900">{title}</h3><p className="mt-2 text-sm leading-6 text-stone-600">{text}</p></article>)}</div></div></section>
  <section className="bg-stone-50 px-5 py-16 sm:px-8 sm:py-20"><div className="mx-auto max-w-7xl"><p className="text-sm font-semibold uppercase tracking-[0.2em] text-orange-700">Role-based panels</p><h2 className="mt-3 text-3xl font-semibold text-stone-900 sm:text-4xl">One restaurant. Five ways to work.</h2><div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">{roles.map(([Icon,title,text])=><article key={title} className="rounded-2xl bg-white p-5 ring-1 ring-stone-200"><Icon size={24} className="text-orange-600"/><h3 className="mt-4 font-semibold text-stone-900">{title}</h3><p className="mt-2 text-sm leading-6 text-stone-600">{text}</p></article>)}</div></div></section>
  <section className="px-5 py-16 sm:px-8 sm:py-20"><div className="mx-auto max-w-7xl"><div className="flex flex-wrap items-end justify-between gap-5"><div><p className="text-sm font-semibold uppercase tracking-[0.2em] text-orange-700">Connected modules</p><h2 className="mt-3 text-3xl font-semibold text-stone-900 sm:text-4xl">The tools your team needs each day</h2></div><Link to="/services" className="inline-flex items-center gap-2 font-semibold text-orange-700">See all features <ArrowRight size={17}/></Link></div><div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{modules.map(([Icon,title])=><div key={title} className="flex items-center gap-4 rounded-2xl border border-stone-200 p-5 transition hover:border-orange-300 hover:shadow-md"><span className="rounded-xl bg-orange-50 p-3 text-orange-700"><Icon size={22}/></span><h3 className="font-semibold text-stone-900">{title}</h3></div>)}</div></div></section>
  <section className="bg-[#17110d] px-5 py-16 text-white sm:px-8 sm:py-20"><div className="mx-auto grid max-w-7xl gap-10 md:grid-cols-2 md:items-center"><div><p className="text-sm font-semibold uppercase tracking-[0.2em] text-orange-300">Owner benefits</p><h2 className="mt-3 text-3xl font-semibold sm:text-4xl">Stay close to service and operations.</h2></div><ul className="grid gap-3 text-sm leading-6 text-stone-300 sm:grid-cols-2">{['See orders and bills in the same system','Give staff separate role-based access','Keep inventory and expenses organized','Review sales and activity reports'].map((item)=><li key={item} className="rounded-xl border border-white/10 bg-white/5 p-4">{item}</li>)}</ul></div></section>
  <section className="px-5 py-16 sm:px-8 sm:py-20"><div className="mx-auto flex max-w-7xl flex-col gap-5 rounded-3xl bg-orange-50 p-7 sm:p-10 md:flex-row md:items-center md:justify-between"><div><h2 className="text-3xl font-semibold text-stone-900">Ready to manage your restaurant shift?</h2><p className="mt-3 text-stone-600">Sign in to the workspace assigned to your role.</p></div><button type="button" onClick={onLoginClick} className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-orange-600 px-6 py-3 font-semibold text-white hover:bg-orange-700">Login <ArrowRight size={18}/></button></div></section>
</div>;

export default Home;
