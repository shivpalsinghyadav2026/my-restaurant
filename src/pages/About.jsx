import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';

const pillars = [
  {
    number: '01',
    title: 'Keep service moving',
    description: 'Bring orders, kitchen tickets, tables, and billing into one clear workflow.',
  },
  {
    number: '02',
    title: 'Know what is happening',
    description: 'Track stock, purchases, expenses, and daily performance without scattered registers.',
  },
  {
    number: '03',
    title: 'Give every role the right view',
    description: 'Owners oversee operations while each team member works from their assigned access.',
  },
];

const shiftSteps = [
  { number: '01', title: 'Take the order', description: 'Wait staff record guest orders and send them to the right table.' },
  { number: '02', title: 'Prepare and serve', description: 'The kitchen sees its KOT queue while the front team follows order progress.' },
  { number: '03', title: 'Bill with confidence', description: 'Cashiers prepare bills and keep payment records organized.' },
  { number: '04', title: 'Review the day', description: 'Owners and approved managers can review reports, stock, and expenses.' },
];

const About = () => (
  <div className="bg-white">
    <section className="bg-stone-50 px-5 pb-16 pt-28 sm:px-8 sm:pb-20 sm:pt-36">
      <div className="mx-auto grid max-w-7xl items-center gap-10 md:grid-cols-2 lg:gap-16">
        <div>
          <p className="mb-3 text-sm font-semibold uppercase tracking-[0.2em] text-orange-700">About Koppee POS</p>
          <h1 className="text-4xl font-semibold leading-tight text-stone-900 sm:text-5xl">
            A smoother shift starts with a clearer system.
          </h1>
          <p className="mt-5 leading-7 text-stone-600">
            Running a food business means keeping many moving parts in sync. Koppee brings point of
            sale, orders, kitchen tickets, tables, inventory, staff access, and reporting together
            in one restaurant-focused workspace.
          </p>
          <p className="mt-4 leading-7 text-stone-600">
            Our aim is simple: help your team spend less time chasing information and more time
            looking after guests.
          </p>
          <Link
            to="/services"
            className="mt-7 inline-flex items-center gap-2 rounded-full bg-orange-600 px-6 py-3 font-semibold text-white transition-colors hover:bg-orange-700"
          >
            Explore the features <ArrowRight size={18} />
          </Link>
        </div>
        <div className="relative">
          <img
            src="https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?w=1200&auto=format&fit=crop"
            alt="Restaurant team using a point-of-sale system"
            className="h-72 w-full rounded-3xl object-cover shadow-xl sm:h-[26rem]"
          />
          <div className="absolute -bottom-5 left-4 rounded-2xl bg-[#17110d] px-5 py-4 text-white shadow-lg sm:left-8">
            <p className="text-lg font-semibold">Restaurant-first tools</p>
            <p className="mt-1 text-sm text-stone-300">Built around the flow of service</p>
          </div>
        </div>
      </div>
    </section>

    <section className="px-5 py-16 sm:px-8 sm:py-20 lg:py-24">
      <div className="mx-auto max-w-7xl">
        <div className="mb-10 max-w-2xl">
          <p className="mb-3 text-sm font-semibold uppercase tracking-[0.2em] text-orange-700">What guides us</p>
          <h2 className="text-3xl font-semibold text-stone-900 sm:text-4xl">One connected view of your business</h2>
          <p className="mt-4 leading-7 text-stone-600">
            From the first order to end-of-day review, the important details stay easier for your
            team to find and act on.
          </p>
        </div>
        <div className="grid gap-5 md:grid-cols-3">
          {pillars.map((pillar) => (
            <article key={pillar.number} className="rounded-2xl bg-stone-50 p-7 ring-1 ring-stone-200">
              <span className="mb-5 inline-flex h-11 w-11 items-center justify-center rounded-full bg-orange-100 font-semibold text-orange-800">
                {pillar.number}
              </span>
              <h3 className="mb-3 text-xl font-semibold text-stone-900">{pillar.title}</h3>
              <p className="leading-7 text-stone-600">{pillar.description}</p>
            </article>
          ))}
        </div>
      </div>
    </section>

    <section className="bg-[#17110d] px-5 py-16 text-white sm:px-8 sm:py-20 lg:py-24">
      <div className="mx-auto max-w-7xl">
        <div className="mb-10 max-w-2xl">
          <p className="mb-3 text-sm font-semibold uppercase tracking-[0.2em] text-orange-300">Made for the whole shift</p>
          <h2 className="text-3xl font-semibold sm:text-4xl">From the guest’s order to the owner’s overview</h2>
        </div>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {shiftSteps.map((step) => (
            <article key={step.number} className="border-t border-white/20 pt-5">
              <span className="text-sm font-semibold text-orange-300">{step.number}</span>
              <h3 className="mt-3 text-lg font-semibold">{step.title}</h3>
              <p className="mt-2 text-sm leading-6 text-stone-300">{step.description}</p>
            </article>
          ))}
        </div>
      </div>
    </section>

    <section className="px-5 py-16 sm:px-8 sm:py-20">
      <div className="mx-auto grid max-w-7xl gap-8 rounded-3xl bg-orange-50 p-7 sm:p-10 md:grid-cols-[1fr_auto] md:items-center">
        <div>
          <p className="mb-3 text-sm font-semibold uppercase tracking-[0.2em] text-orange-700">Food service, all in one place</p>
          <h2 className="text-3xl font-semibold text-stone-900 sm:text-4xl">Designed around real restaurant work.</h2>
          <p className="mt-4 max-w-3xl leading-7 text-stone-600">
            Whether your day is built around table service, quick orders, bakery counters, or a busy
            cafe, the same core goal applies: keep your team, orders, and business information in sync.
          </p>
        </div>
        <Link
          to="/services"
          className="inline-flex items-center justify-center gap-2 rounded-full border border-orange-300 px-6 py-3 font-semibold text-orange-800 transition-colors hover:bg-orange-100"
        >
          See services <ArrowRight size={18} />
        </Link>
      </div>
    </section>
  </div>
);

export default About;
