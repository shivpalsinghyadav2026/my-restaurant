import { ArrowRight, Coffee, Leaf, MapPin, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import Hero from '../components/Hero';

const favourites = [
  {
    name: 'Garden Pizza',
    detail: 'Crisp base, garden vegetables, and our house-made sauce.',
    price: 'NPR 249',
    image: 'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?w=900&auto=format&fit=crop',
  },
  {
    name: 'Classic Burger',
    detail: 'A juicy, made-to-order classic with all the good stuff.',
    price: 'NPR 179',
    image: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=900&auto=format&fit=crop',
  },
  {
    name: 'House Biryani',
    detail: 'Fragrant spices, slow-cooked rice, and a little extra love.',
    price: 'NPR 229',
    image: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=900&auto=format&fit=crop',
  },
];

const Home = () => (
  <>
    {localStorage.getItem('koppee-banner') && <img src={localStorage.getItem('koppee-banner')} alt="Restaurant offer" className="max-h-96 w-full object-cover pt-20" />}
      <Hero />

    <section className="bg-white px-5 py-16 sm:px-8 sm:py-20 lg:py-24">
      <div className="mx-auto grid max-w-7xl items-center gap-10 md:grid-cols-2 lg:gap-16">
        <div className="relative">
          <img
            src="https://images.unsplash.com/photo-1442512595331-e89e73853f31?w=1200&auto=format&fit=crop"
            alt="Freshly brewed coffee being prepared"
            className="h-72 w-full rounded-3xl object-cover shadow-xl sm:h-96"
          />
          <div className="absolute -bottom-5 right-4 rounded-2xl bg-orange-600 px-5 py-4 text-white shadow-lg sm:right-8">
            <p className="text-2xl font-semibold">Since 1950</p>
            <p className="text-sm text-orange-100">Brewing with heart</p>
          </div>
        </div>
        <div className="pt-4 md:pt-0">
          <p className="mb-3 text-sm font-semibold uppercase tracking-[0.2em] text-orange-600">A little about us</p>
          <h2 className="mb-5 text-3xl font-semibold leading-tight text-stone-900 sm:text-4xl">
            More than coffee. A place to feel at home.
          </h2>
          <p className="mb-4 leading-7 text-stone-600">
            At Koppee, good days begin with good coffee. We bring together carefully chosen beans,
            fresh ingredients, and the kind of warm welcome that makes you want to stay a little longer.
          </p>
          <p className="mb-7 leading-7 text-stone-600">
            Whether you are catching up with friends or taking a quiet moment for yourself, there is
            always a seat and something delicious waiting for you.
          </p>
          <Link
            to="/about"
            className="inline-flex items-center gap-2 font-semibold text-orange-700 transition-colors hover:text-orange-900"
          >
            Discover our story <ArrowRight size={18} />
          </Link>
        </div>
      </div>
    </section>

    <section className="bg-orange-50 px-5 py-12 sm:px-8">
      <div className="mx-auto grid max-w-6xl gap-8 text-center sm:grid-cols-3">
        <div>
          <p className="text-3xl font-semibold text-stone-900">75+</p>
          <p className="mt-1 text-sm text-stone-600">Years of warm welcomes</p>
        </div>
        <div>
          <p className="text-3xl font-semibold text-stone-900">Fresh daily</p>
          <p className="mt-1 text-sm text-stone-600">Ingredients made to order</p>
        </div>
        <div>
          <p className="text-3xl font-semibold text-stone-900">One table</p>
          <p className="mt-1 text-sm text-stone-600">For friends, family, and you</p>
        </div>
      </div>
    </section>

    <section className="bg-stone-50 px-5 py-16 sm:px-8 sm:py-20 lg:py-24">
      <div className="mx-auto max-w-7xl">
        <div className="mb-9 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="mb-3 text-sm font-semibold uppercase tracking-[0.2em] text-orange-600">Guest favourites</p>
            <h2 className="text-3xl font-semibold text-stone-900 sm:text-4xl">A little something delicious</h2>
          </div>
          <Link
            to="/menu"
            className="inline-flex w-fit items-center gap-2 font-semibold text-orange-700 transition-colors hover:text-orange-900"
          >
            See the full menu <ArrowRight size={18} />
          </Link>
        </div>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {favourites.map((item) => (
            <article key={item.name} className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-stone-200">
              <img src={item.image} alt={item.name} className="h-56 w-full object-cover" />
              <div className="p-5">
                <div className="mb-2 flex items-center justify-between gap-3">
                  <h3 className="text-lg font-semibold text-stone-900">{item.name}</h3>
                  <span className="whitespace-nowrap font-semibold text-orange-700">{item.price}</span>
                </div>
                <p className="text-sm leading-6 text-stone-600">{item.detail}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>

    <section className="bg-white px-5 py-16 sm:px-8 sm:py-20">
      <div className="mx-auto max-w-7xl">
        <div className="mx-auto mb-10 max-w-2xl text-center">
          <p className="mb-3 text-sm font-semibold uppercase tracking-[0.2em] text-orange-600">The Koppee difference</p>
          <h2 className="text-3xl font-semibold text-stone-900 sm:text-4xl">Made for your kind of day</h2>
        </div>
        <div className="grid gap-5 md:grid-cols-3">
          <article className="rounded-2xl bg-stone-50 p-7">
            <Coffee className="mb-5 text-orange-600" size={28} />
            <h3 className="mb-2 text-lg font-semibold text-stone-900">Coffee, thoughtfully brewed</h3>
            <p className="leading-7 text-stone-600">A comforting cup, prepared with care from the first pour to the last sip.</p>
          </article>
          <article className="rounded-2xl bg-stone-50 p-7">
            <Leaf className="mb-5 text-orange-600" size={28} />
            <h3 className="mb-2 text-lg font-semibold text-stone-900">Fresh, honest ingredients</h3>
            <p className="leading-7 text-stone-600">Simple ingredients and freshly prepared favourites, every day.</p>
          </article>
          <article className="rounded-2xl bg-stone-50 p-7">
            <Sparkles className="mb-5 text-orange-600" size={28} />
            <h3 className="mb-2 text-lg font-semibold text-stone-900">A welcoming little pause</h3>
            <p className="leading-7 text-stone-600">Come as you are, take your time, and make yourself comfortable.</p>
          </article>
        </div>
      </div>
    </section>

    <section className="bg-[#211711] px-5 py-16 text-white sm:px-8 sm:py-20">
      <div className="mx-auto max-w-4xl text-center">
        <p className="mb-4 text-3xl tracking-[0.15em] text-orange-400" aria-label="5 out of 5 stars">★★★★★</p>
        <blockquote className="text-2xl font-medium leading-relaxed sm:text-3xl">
          “The coffee is lovely, the food is always fresh, and it feels like our little corner of the city.”
        </blockquote>
        <p className="mt-5 text-sm text-stone-300">A note from one of our regulars</p>
      </div>
    </section>

    <section className="bg-orange-50 px-5 py-16 sm:px-8 sm:py-20">
      <div className="mx-auto flex max-w-7xl flex-col gap-8 rounded-3xl bg-white p-7 shadow-sm sm:p-10 md:flex-row md:items-center md:justify-between">
        <div className="max-w-2xl">
          <p className="mb-3 text-sm font-semibold uppercase tracking-[0.2em] text-orange-600">Your table is waiting</p>
          <h2 className="text-3xl font-semibold text-stone-900 sm:text-4xl">Come by for a cup and stay awhile.</h2>
          <p className="mt-4 leading-7 text-stone-600">We are at 123 Coffee Street, New Delhi. Open every day for your favourite coffee and a fresh bite.</p>
          <p className="mt-3 inline-flex items-center gap-2 text-sm text-stone-600">
            <MapPin size={17} className="text-orange-600" /> 123 Coffee Street, New Delhi, India
          </p>
        </div>
        <div className="flex shrink-0 flex-col gap-3 sm:flex-row md:flex-col">
          <Link to="/menu" className="inline-flex items-center justify-center gap-2 rounded-full bg-orange-600 px-6 py-3 font-semibold text-white transition-colors hover:bg-orange-700">
            Explore menu <ArrowRight size={18} />
          </Link>
          <a href="tel:+919876543210" className="rounded-full border border-stone-300 px-6 py-3 text-center font-semibold text-stone-800 transition-colors hover:border-orange-500 hover:text-orange-700">
            Call the cafe
          </a>
        </div>
      </div>
    </section>
  </>
);

export default Home;
