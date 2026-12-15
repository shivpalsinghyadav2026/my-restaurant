import { MapPin, Phone, Mail } from 'lucide-react';
import { Link } from 'react-router-dom';

const Footer = () => {
  return (
    <footer className="bg-gray-900 text-gray-300 pt-16 pb-8">
      <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 md:grid-cols-4 gap-10">
        
        {/* Brand Info */}
        <div className="col-span-1 md:col-span-1">
          <div className="flex items-center gap-2 mb-4">
            <Link to="/" aria-label="Koppee home" className="bg-orange-600 rounded-full w-8 h-8 flex items-center justify-center text-white font-bold">K</Link>
            <span className="text-xl font-bold tracking-wider text-white">KOPPEE</span>
          </div>
          <p className="text-sm text-gray-400 mb-6">Serving the finest organic coffee since 1950. Made with love, brewed to perfection.</p>
          <div className="flex gap-4">
            {/* Social Icons - Purane icons hata diye hain taaki error na aaye */}
            <a href="#" className="bg-gray-800 p-2 rounded-full hover:bg-orange-600 transition-colors text-white font-bold text-sm">Fb</a>
            <a href="#" className="bg-gray-800 p-2 rounded-full hover:bg-orange-600 transition-colors text-white font-bold text-sm">Ig</a>
            <a href="#" className="bg-gray-800 p-2 rounded-full hover:bg-orange-600 transition-colors text-white font-bold text-sm">Tw</a>
          </div>
        </div>

        {/* Quick Links */}
        <div>
          <h4 className="text-white font-bold mb-6 uppercase tracking-wider text-sm">Quick Links</h4>
          <ul className="space-y-3 text-sm">
            <li><Link to="/" className="hover:text-orange-500 transition-colors">Home</Link></li>
            <li><Link to="/about" className="hover:text-orange-500 transition-colors">About Us</Link></li>
            <li><Link to="/menu" className="hover:text-orange-500 transition-colors">Our Menu</Link></li>
            <li><Link to="/services" className="hover:text-orange-500 transition-colors">Services</Link></li>
          </ul>
        </div>

        {/* Contact Info */}
        <div>
          <h4 className="text-white font-bold mb-6 uppercase tracking-wider text-sm">Contact Us</h4>
          <ul className="space-y-4 text-sm">
            <li className="flex items-start gap-3"><MapPin size={18} className="text-orange-500 mt-1 flex-shrink-0" /> 123 Coffee Street, New Delhi, India</li>
            <li className="flex items-center gap-3"><Phone size={18} className="text-orange-500 flex-shrink-0" /> +91 98765 43210</li>
            <li className="flex items-center gap-3"><Mail size={18} className="text-orange-500 flex-shrink-0" /> hello@koppee.com</li>
          </ul>
        </div>

        {/* Timings */}
        <div>
          <h4 className="text-white font-bold mb-6 uppercase tracking-wider text-sm">Opening Hours</h4>
          <ul className="space-y-3 text-sm">
            <li className="flex justify-between border-b border-gray-800 pb-2"><span>Mon - Fri</span> <span>8:00 AM - 10:00 PM</span></li>
            <li className="flex justify-between border-b border-gray-800 pb-2"><span>Saturday</span> <span>9:00 AM - 11:00 PM</span></li>
            <li className="flex justify-between"><span>Sunday</span> <span>9:00 AM - 08:00 PM</span></li>
          </ul>
        </div>

      </div>
      <div className="max-w-7xl mx-auto px-6 mt-12 pt-8 border-t border-gray-800 text-center text-sm text-gray-500">
        <p>© 2026 Koppee. All rights reserved.</p>
      </div>
    </footer>
  );
};

export default Footer;