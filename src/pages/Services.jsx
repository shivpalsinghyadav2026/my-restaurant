import { ArrowRight, ClipboardList, CookingPot, CreditCard, Package, ReceiptText, ShieldCheck, Users, Utensils } from 'lucide-react';
import { Link } from 'react-router-dom';

const panels = [
  { title: 'Owner / Admin', icon: ShieldCheck, intro: 'Full control of the restaurant workspace.', modules: [['Setup & settings', 'Configure restaurant details, taxes and operating settings.'], ['Menu & tables', 'Manage menu items and table setup.'], ['Staff & access', 'Create staff accounts and manage role access.'], ['Operations', 'Manage orders, billing, inventory, ledger, expenses and reports.']] },
  { title: 'Manager (Sub Admin)', icon: Users, intro: 'Works only in the areas the Owner permits.', modules: [['Assigned modules', 'Access depends on the permissions configured by the Owner.'], ['Operations', 'Use enabled areas such as orders, tables, billing, stock, expenses or reports.']] },
  { title: 'Cashier', icon: CreditCard, intro: 'Keeps orders and payments moving at the counter.', modules: [['Orders', 'View and work with restaurant orders.'], ['Billing', 'Prepare bills and record payments, refunds and transaction history.'], ['Ledger', 'Access customer credit and due records.']] },
  { title: 'Waiter', icon: Utensils, intro: 'Coordinates table service and guest orders.', modules: [['Tables', 'View and manage restaurant tables.'], ['Orders', 'Record orders and send them into the kitchen workflow.']] },
  { title: 'Kitchen', icon: CookingPot, intro: 'Works through incoming preparation tickets.', modules: [['Kitchen queue / KOT', 'View and update kitchen order tickets as items are prepared.']] },
];
const sharedModules = [
  [ClipboardList, 'Orders & KOT', 'Record orders and route preparation details to the kitchen.'],
  [CreditCard, 'Billing', 'Prepare bills and keep payment activity organized.'],
  [Utensils, 'Tables', 'Keep dine-in service organized by table.'],
  [Package, 'Inventory', 'Manage raw materials and stock activity.'],
  [ReceiptText, 'Credit ledger', 'Track customer credit and due records.'],
  [ReceiptText, 'Expenses', 'Record and review restaurant expenses.'],
  [ClipboardList, 'Reports', 'Review sales and recorded business activity.'],
  [Users, 'Staff & access', 'Create team accounts and assign role-based access.'],
];

const Services = () => <div className="public-page bg-white">
  <section className="bg-stone-50 px-5 pb-14 pt-28 sm:px-8 sm:pb-16 sm:pt-36"><div className="mx-auto max-w-7xl"><p className="text-sm font-semibold uppercase tracking-[0.2em] text-orange-700">Resto POS features</p><h1 className="mt-4 max-w-4xl text-4xl font-semibold leading-tight text-stone-900 sm:text-5xl">Restaurant operations organized around each role.</h1><p className="mt-5 max-w-3xl text-lg leading-8 text-stone-600">Orders, billing, tables, kitchen workflow and restaurant management tools are available through role-based panels in one site.</p><Link to="/about" className="mt-7 inline-flex items-center gap-2 rounded-full bg-orange-600 px-6 py-3 font-semibold text-white hover:bg-orange-700">How Resto POS works <ArrowRight size={18} /></Link></div></section>
  <section className="px-5 py-16 sm:px-8 sm:py-20"><div className="mx-auto max-w-7xl"><div className="max-w-2xl"><p className="text-sm font-semibold uppercase tracking-[0.2em] text-orange-700">Modules</p><h2 className="mt-3 text-3xl font-semibold text-stone-900 sm:text-4xl">Tools for the daily shift</h2></div><div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{sharedModules.map(([Icon, title, text]) => <article key={title} className="rounded-2xl border border-stone-200 p-6"><Icon className="text-orange-600" size={26} /><h3 className="mt-4 font-semibold text-stone-900">{title}</h3><p className="mt-2 text-sm leading-6 text-stone-600">{text}</p></article>)}</div></div></section>
  <section className="bg-stone-50 px-5 py-16 sm:px-8 sm:py-20"><div className="mx-auto max-w-7xl"><div className="max-w-2xl"><p className="text-sm font-semibold uppercase tracking-[0.2em] text-orange-700">Role panels</p><h2 className="mt-3 text-3xl font-semibold text-stone-900 sm:text-4xl">What each team member can do</h2><p className="mt-4 leading-7 text-stone-600">Available sections depend on the role. The Owner controls Manager permissions.</p></div><div className="mt-8 grid gap-5 lg:grid-cols-2">{panels.map(({ title, icon: Icon, intro, modules }) => <article key={title} className="rounded-2xl bg-white p-6 ring-1 ring-stone-200"><div className="flex items-center gap-3"><span className="rounded-xl bg-orange-100 p-3 text-orange-700"><Icon size={23} /></span><div><h3 className="text-lg font-semibold text-stone-900">{title}</h3><p className="text-sm text-stone-500">{intro}</p></div></div><div className="mt-5 space-y-4 border-t border-stone-100 pt-5">{modules.map(([name, text]) => <div key={name}><h4 className="text-sm font-semibold text-stone-800">{name}</h4><p className="mt-1 text-sm leading-6 text-stone-600">{text}</p></div>)}</div></article>)}</div></div></section>
  <section className="px-5 py-16 sm:px-8 sm:py-20"><div className="mx-auto max-w-7xl rounded-3xl bg-[#17110d] p-7 text-white sm:p-10"><div className="max-w-3xl"><p className="text-sm font-semibold uppercase tracking-[0.2em] text-orange-300">Restaurant setup flow</p><h2 className="mt-3 text-3xl font-semibold sm:text-4xl">The Owner sets up the workspace; the team uses its assigned panel.</h2><p className="mt-4 leading-7 text-stone-300">A restaurant Owner sets up the workspace and gives staff role-based access. The Owner receives login details, configures restaurant operations and creates staff accounts. Team members use their mobile number and generated password to sign in.</p></div></div></section>
</div>;

export default Services;
