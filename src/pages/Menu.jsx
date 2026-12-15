const items = [
  {
    name: 'Grilled Sandwich',
    category: 'Freshly made',
    price: 'Rs. 129',
    image: 'https://images.unsplash.com/photo-1528735602780-2552fd46c7af?w=900&auto=format&fit=crop',
  },
  {
    name: 'Garden Pizza',
    category: 'Oven baked',
    price: 'Rs. 249',
    image: 'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?w=900&auto=format&fit=crop',
  },
  {
    name: 'House Biryani',
    category: 'Guest favourite',
    price: 'Rs. 229',
    image: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=900&auto=format&fit=crop',
  },
  {
    name: 'Classic Burger',
    category: 'Made to order',
    price: 'Rs. 179',
    image: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=900&auto=format&fit=crop',
  },
];

const Menu = () => (
  <section className="min-h-[70vh] bg-stone-50 px-5 pb-20 pt-28 sm:px-8 md:px-12 md:pt-36">
    <div className="mx-auto max-w-7xl">
      <div className="mb-10 text-center">
        <p className="mb-3 text-sm font-semibold uppercase tracking-[0.2em] text-orange-600">Made fresh for you</p>
        <h1 className="text-4xl font-semibold text-stone-900 sm:text-5xl">Our Menu</h1>
        <p className="mx-auto mt-4 max-w-xl text-stone-600">
          Find a new favourite, from satisfying bites to the flavours our guests come back for.
        </p>
      </div>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {items.map((item) => (
          <article key={item.name} className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-stone-200">
            <img src={item.image} alt={item.name} className="h-52 w-full object-cover" />
            <div className="p-5">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-orange-600">{item.category}</p>
              <div className="flex items-start justify-between gap-3">
                <h2 className="font-semibold text-stone-900">{item.name}</h2>
                <span className="whitespace-nowrap font-semibold text-stone-900">{item.price}</span>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  </section>
);

export default Menu;
