import { Link } from 'react-router-dom';

const NotFound = () => (
  <section className="flex min-h-[70vh] flex-col items-center justify-center px-5 pt-20 text-center">
    <p className="text-sm font-semibold uppercase tracking-[0.2em] text-orange-600">404</p>
    <h1 className="mt-3 text-4xl font-semibold text-stone-900">Page not found</h1>
    <p className="mt-3 text-stone-600">That page isn’t part of Koppee POS. Return to the product home page.</p>
    <Link to="/" className="mt-7 rounded-full bg-orange-600 px-6 py-3 font-semibold text-white transition-colors hover:bg-orange-700">
      Back to Home
    </Link>
  </section>
);

export default NotFound;
