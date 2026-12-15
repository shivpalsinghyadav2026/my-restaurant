import { useEffect, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Menu as MenuIcon, X } from 'lucide-react';

const links = [
  { to: '/', label: 'Home', end: true },
  { to: '/about', label: 'About' },
  { to: '/menu', label: 'Menu' },
  { to: '/services', label: 'Services' },
];

const Navbar = ({ onLoginClick }) => {
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (!isOpen) return undefined;

    const closeOnEscape = (event) => {
      if (event.key === 'Escape') setIsOpen(false);
    };

    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [isOpen]);

  const linkClassName = ({ isActive }) =>
    `block rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
      isActive ? 'text-orange-400' : 'text-white/85 hover:text-orange-300'
    }`;

  const handleLoginClick = () => {
    setIsOpen(false);
    onLoginClick();
  };

  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-white/10 bg-[#17110d]/90 text-white shadow-lg shadow-black/10 backdrop-blur-lg">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:h-20 sm:px-6 lg:px-8">
        <Link to="/" className="flex shrink-0 items-center gap-2" aria-label="Koppee home">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-lg font-bold text-orange-600">
            K
          </span>
          <span className="text-lg font-bold tracking-wider sm:text-xl">KOPPEE</span>
        </Link>

        <nav className="hidden items-center gap-2 md:flex" aria-label="Main navigation">
          {links.map((link) => (
            <NavLink key={link.to} to={link.to} end={link.end} className={linkClassName}>
              {link.label}
            </NavLink>
          ))}
        </nav>

        <div className="hidden md:block">
          <button
            type="button"
            onClick={onLoginClick}
            className="rounded-full border border-white/30 px-5 py-2 text-sm font-medium transition-colors hover:border-orange-500 hover:bg-orange-600"
          >
            Staff Login
          </button>
        </div>

        <div className="flex items-center gap-2 md:hidden">
          <button
            type="button"
            onClick={handleLoginClick}
            className="rounded-full border border-white/30 px-3 py-2 text-sm font-medium hover:border-orange-400"
          >
            Login
          </button>
          <button
            type="button"
            onClick={() => setIsOpen((open) => !open)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-orange-400"
            aria-label={isOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={isOpen}
            aria-controls="mobile-navigation"
          >
            {isOpen ? <X size={22} /> : <MenuIcon size={22} />}
          </button>
        </div>
      </div>

      <nav
        id="mobile-navigation"
        className={`${isOpen ? 'block' : 'hidden'} absolute inset-x-0 top-full border-t border-white/10 bg-[#17110d]/95 px-4 pb-5 pt-3 shadow-xl backdrop-blur-lg md:hidden`}
        aria-label="Mobile navigation"
      >
        <div className="mx-auto flex max-w-7xl flex-col gap-1">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.end}
              className={linkClassName}
              onClick={() => setIsOpen(false)}
            >
              {link.label}
            </NavLink>
          ))}
          <button
            type="button"
            onClick={handleLoginClick}
            className="mt-2 rounded-lg bg-orange-600 px-4 py-3 text-left text-sm font-semibold text-white transition-colors hover:bg-orange-700"
          >
            Staff Login
          </button>
        </div>
      </nav>
    </header>
  );
};

export default Navbar;
