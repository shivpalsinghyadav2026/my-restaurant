import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';

const Footer = ({ onLoginClick }) => <footer className="bg-[#17110d] px-5 pb-8 pt-12 text-stone-300 sm:px-8 sm:pt-14">
  <div className="mx-auto grid max-w-7xl gap-10 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr]">
    <div><Link to="/" aria-label="Koppee home" className="inline-flex items-center gap-2 text-white"><span className="flex h-9 w-9 items-center justify-center rounded-full bg-orange-600 font-bold">K</span><span className="text-xl font-bold tracking-wider">KOPPEE</span></Link><p className="mt-4 max-w-md text-sm leading-6 text-stone-400">Restaurant POS software for cafes, dhabas and restaurants. Manage service through role-based panels for your team.</p></div>
    <div><h2 className="text-sm font-bold uppercase tracking-wider text-white">Explore</h2><ul className="mt-4 space-y-3 text-sm"><li><Link className="hover:text-orange-300" to="/">Home</Link></li><li><Link className="hover:text-orange-300" to="/about">About Koppee</Link></li><li><Link className="hover:text-orange-300" to="/services">Features & panels</Link></li></ul></div>
    <div><h2 className="text-sm font-bold uppercase tracking-wider text-white">Workspace</h2><p className="mt-4 text-sm leading-6 text-stone-400">Restaurant teams sign in with credentials provided by their Owner or Admin. Customer login is not provided.</p><button type="button" onClick={onLoginClick} className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-orange-300 hover:text-orange-200">Staff login <ArrowRight size={16} /></button><p className="mt-3 text-xs leading-5 text-stone-500">Plans are assigned in the Super Admin panel. Public plan prices are not listed here.</p></div>
  </div>
  <div className="mx-auto mt-10 max-w-7xl border-t border-white/10 pt-6 text-center text-xs text-stone-500">Koppee POS. Restaurant operations software.</div>
</footer>;

export default Footer;
