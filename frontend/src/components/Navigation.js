import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import Logo from './Logo';
import { Menu, X, User, LogOut, Calendar } from 'lucide-react';

const Navigation = () => {
  const [isOpen, setIsOpen] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <nav className="glass-header fixed top-0 left-0 right-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-20">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2 sm:gap-3 min-w-0" data-testid="nav-logo">
            <Logo />
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg lg:text-xl font-semibold text-slate-800 truncate leading-tight">Potipot Gateway</h1>
              <p className="hidden sm:block text-[10px] sm:text-xs text-slate-500 tracking-wide">RESORT</p>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center space-x-8">
            <Link to="/" className="text-slate-700 hover:text-blue-600 font-medium transition-colors" data-testid="nav-home">
              Home
            </Link>
            <Link to="/rooms" className="text-slate-700 hover:text-blue-600 font-medium transition-colors" data-testid="nav-rooms">
              Rooms
            </Link>
            <Link to="/menu" className="text-slate-700 hover:text-blue-600 font-medium transition-colors" data-testid="nav-menu">
              Menu
            </Link>
            <Link to="/about" className="text-slate-700 hover:text-blue-600 font-medium transition-colors" data-testid="nav-about">
              About
            </Link>
            <Link to="/that-resort-guy" className="text-slate-700 hover:text-blue-600 font-medium transition-colors" data-testid="nav-that-resort-guy">
              That Resort Guy
            </Link>
            <Link to="/contact" className="text-slate-700 hover:text-blue-600 font-medium transition-colors" data-testid="nav-contact">
              Contact
            </Link>

            {user ? (
              <div className="flex items-center space-x-4">
                {user.role === 'admin' && (
                  <Link
                    to="/admin"
                    className="text-slate-700 hover:text-amber-600 font-medium transition-colors"
                    data-testid="nav-admin"
                  >
                    Admin
                  </Link>
                )}
                <Link
                  to="/dashboard"
                  className="flex items-center space-x-2 text-slate-700 hover:text-blue-600 font-medium transition-colors"
                  data-testid="nav-dashboard"
                >
                  <User size={18} />
                  <span>{user.name}</span>
                </Link>
                <button
                  onClick={handleLogout}
                  className="flex items-center space-x-2 text-slate-700 hover:text-red-600 font-medium transition-colors"
                  data-testid="nav-logout"
                >
                  <LogOut size={18} />
                  <span>Logout</span>
                </button>
              </div>
            ) : (
              <div className="flex items-center space-x-4">
                <Link
                  to="/login"
                  className="text-slate-700 hover:text-blue-600 font-medium transition-colors"
                  data-testid="nav-login"
                >
                  Login
                </Link>
                <Link
                  to="/rooms"
                  className="btn-accent flex items-center space-x-2"
                  data-testid="nav-book-now"
                >
                  <Calendar size={18} />
                  <span>Book Now</span>
                </Link>
              </div>
            )}
          </div>

          {/* Mobile Menu Button */}
          <button
            onClick={() => setIsOpen(!isOpen)}
            className="md:hidden p-2 rounded-lg hover:bg-slate-100 transition-colors"
            data-testid="nav-mobile-toggle"
          >
            {isOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      {isOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white/95 backdrop-blur-xl" data-testid="nav-mobile-menu">
          <div className="px-4 py-4 space-y-3">
            <Link
              to="/"
              className="block px-4 py-2 rounded-lg hover:bg-slate-100 font-medium"
              onClick={() => setIsOpen(false)}
              data-testid="nav-mobile-home"
            >
              Home
            </Link>
            <Link
              to="/rooms"
              className="block px-4 py-2 rounded-lg hover:bg-slate-100 font-medium"
              onClick={() => setIsOpen(false)}
              data-testid="nav-mobile-rooms"
            >
              Rooms
            </Link>
            <Link
              to="/about"
              className="block px-4 py-2 rounded-lg hover:bg-slate-100 font-medium"
              onClick={() => setIsOpen(false)}
              data-testid="nav-mobile-about"
            >
              About
            </Link>
            <Link
              to="/that-resort-guy"
              className="block px-4 py-2 rounded-lg hover:bg-slate-100 font-medium"
              onClick={() => setIsOpen(false)}
              data-testid="nav-mobile-that-resort-guy"
            >
              That Resort Guy
            </Link>
            <Link
              to="/contact"
              className="block px-4 py-2 rounded-lg hover:bg-slate-100 font-medium"
              onClick={() => setIsOpen(false)}
              data-testid="nav-mobile-contact"
            >
              Contact
            </Link>

            {user ? (
              <>
                {user.role === 'admin' && (
                  <Link
                    to="/admin"
                    className="block px-4 py-2 rounded-lg hover:bg-amber-50 text-amber-700 font-medium"
                    onClick={() => setIsOpen(false)}
                    data-testid="nav-mobile-admin"
                  >
                    Admin
                  </Link>
                )}
                <Link
                  to="/dashboard"
                  className="block px-4 py-2 rounded-lg hover:bg-slate-100 font-medium"
                  onClick={() => setIsOpen(false)}
                  data-testid="nav-mobile-dashboard"
                >
                  Dashboard
                </Link>
                <button
                  onClick={() => {
                    handleLogout();
                    setIsOpen(false);
                  }}
                  className="w-full text-left px-4 py-2 rounded-lg hover:bg-red-50 text-red-600 font-medium"
                  data-testid="nav-mobile-logout"
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="block px-4 py-2 rounded-lg hover:bg-slate-100 font-medium"
                  onClick={() => setIsOpen(false)}
                  data-testid="nav-mobile-login"
                >
                  Login
                </Link>
                <Link
                  to="/rooms"
                  className="block px-4 py-2 rounded-lg bg-amber-500 text-white font-semibold text-center"
                  onClick={() => setIsOpen(false)}
                  data-testid="nav-mobile-book-now"
                >
                  Book Now
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </nav>
  );
};

export default Navigation;
