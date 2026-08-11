import React from 'react';
import { Link } from 'react-router-dom';
import Logo from './Logo';
import { Facebook, Instagram, Mail, Phone, MapPin } from 'lucide-react';

const Footer = () => {
  return (
    <footer className="bg-slate-900 text-white py-16" data-testid="footer">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-12">
          {/* About */}
          <div>
            <div className="flex items-center space-x-3 mb-6">
              <Logo size={48} />
              <div>
                <h3 className="text-lg font-semibold">Potipot Gateway</h3>
                <p className="text-xs text-slate-400 tracking-wide">RESORT</p>
              </div>
            </div>
            <p className="text-slate-400 text-sm leading-relaxed">
              Your tropical paradise in Candelaria, Zambales. Experience pristine beaches, comfortable accommodations, and unforgettable island adventures.
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="text-lg font-semibold mb-6">Quick Links</h3>
            <ul className="space-y-3">
              <li>
                <Link to="/" className="text-slate-400 hover:text-white transition-colors" data-testid="footer-home">
                  Home
                </Link>
              </li>
              <li>
                <Link to="/rooms" className="text-slate-400 hover:text-white transition-colors" data-testid="footer-rooms">
                  Rooms & Rates
                </Link>
              </li>
              <li>
                <Link to="/contact" className="text-slate-400 hover:text-white transition-colors" data-testid="footer-contact">
                  Contact Us
                </Link>
              </li>
              <li>
                <Link to="/dashboard" className="text-slate-400 hover:text-white transition-colors" data-testid="footer-bookings">
                  My Bookings
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact Info */}
          <div>
            <h3 className="text-lg font-semibold mb-6">Contact</h3>
            <ul className="space-y-4">
              <li className="flex items-start space-x-3">
                <MapPin size={18} className="text-blue-400 mt-1 flex-shrink-0" />
                <span className="text-slate-400 text-sm">
                  Purok 7, Sinabacan, Candelaria, 2212 Zambales
                </span>
              </li>
              <li className="flex items-center space-x-3">
                <Phone size={18} className="text-blue-400 flex-shrink-0" />
                <a href="tel:+639773061095" className="text-slate-400 hover:text-white transition-colors" data-testid="footer-phone">
                  +63 977 306 1095
                </a>
              </li>
              <li className="flex items-center space-x-3">
                <Mail size={18} className="text-blue-400 flex-shrink-0" />
                <a href="mailto:colemercy23@gmail.com" className="text-slate-400 hover:text-white transition-colors" data-testid="footer-email">
                  colemercy23@gmail.com
                </a>
              </li>
            </ul>
          </div>

          {/* Social & Hours */}
          <div>
            <h3 className="text-lg font-semibold mb-6">Connect With Us</h3>
            <div className="flex space-x-3 mb-6">
              <a
                href="https://www.tiktok.com/@potipotgatewayresort?lang=en"
                target="_blank"
                rel="noopener noreferrer"
                className="w-10 h-10 bg-slate-800 rounded-full flex items-center justify-center hover:bg-white hover:text-slate-900 transition-colors"
                aria-label="TikTok"
                data-testid="footer-tiktok"
              >
                {/* TikTok icon (inline SVG — lucide has none) */}
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5.8 20.1a6.34 6.34 0 0 0 10.86-4.43V8.42a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1.84-.19Z" />
                </svg>
              </a>
              <a
                href="https://www.facebook.com/Potipotgatewayresort"
                target="_blank"
                rel="noopener noreferrer"
                className="w-10 h-10 bg-slate-800 rounded-full flex items-center justify-center hover:bg-blue-600 transition-colors"
                aria-label="Facebook"
                data-testid="footer-facebook"
              >
                <Facebook size={18} />
              </a>
              <a
                href="https://www.instagram.com/potipotgateway/?hl=en"
                target="_blank"
                rel="noopener noreferrer"
                className="w-10 h-10 bg-slate-800 rounded-full flex items-center justify-center hover:bg-pink-600 transition-colors"
                aria-label="Instagram"
                data-testid="footer-instagram"
              >
                <Instagram size={18} />
              </a>
            </div>
            <div className="text-slate-400 text-sm">
              <p className="font-semibold text-white mb-2">Office Hours</p>
              <p>Monday - Sunday</p>
              <p>8:00 AM - 8:00 PM</p>
            </div>
          </div>
        </div>

        <div className="border-t border-slate-800 mt-12 pt-8 text-center text-slate-400 text-sm">
          <p>© {new Date().getFullYear()} Potipot Gateway Resort. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
