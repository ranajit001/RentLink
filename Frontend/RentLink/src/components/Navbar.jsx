import { useState } from 'react';
import { Link } from 'react-router-dom';
import { House, Menu, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

// Pages and sections anyone can open without logging in
const publicLinks = [
  { label: 'Home', to: '/' },
  { label: 'Browse properties', to: '/properties' },
  { label: 'Features', to: '/#features' },
  { label: 'How it works', to: '/#how-it-works' },
];

const loginClass = 'px-4 py-2 rounded-lg text-center font-medium text-gray-700 hover:bg-gray-100';
const mainClass = 'px-4 py-2 rounded-lg text-center font-medium bg-indigo-600 text-white hover:bg-indigo-700';

export const Navbar = () => {
  const { auth } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const closeMenu = () => setIsOpen(false);

  const accountLinks = auth?.accessToken ? (
    <Link to="/dashboard" onClick={closeMenu} className={mainClass}>Dashboard</Link>
  ) : (
    <>
      <Link to="/auth" onClick={closeMenu} className={loginClass}>Log in</Link>
      <Link to="/auth?mode=register" onClick={closeMenu} className={mainClass}>Sign up</Link>
    </>
  );

  return (
    <header className="sticky top-0 z-50 bg-white border-b border-gray-200">
      <div className="max-w-6xl mx-auto px-4 md:px-6 h-16 flex items-center justify-between">
        <Link to="/" onClick={closeMenu} className="flex items-center gap-2 text-xl font-bold text-gray-900">
          <House size={26} className="text-indigo-600" />
          RentLink
        </Link>

        <nav aria-label="Main" className="hidden md:flex items-center gap-7">
          {publicLinks.map((link) => (
            <Link key={link.to} to={link.to} className="font-medium text-gray-600 hover:text-indigo-600">
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="hidden md:flex items-center gap-2">{accountLinks}</div>

        <button
          type="button"
          aria-label={isOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={isOpen}
          onClick={() => setIsOpen(!isOpen)}
          className="md:hidden p-2 -mr-2 text-gray-700 cursor-pointer"
        >
          {isOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {isOpen && (
        <nav aria-label="Mobile" className="md:hidden absolute inset-x-0 top-full flex flex-col gap-1 p-4 bg-white border-b border-gray-200 shadow-lg">
          {publicLinks.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              onClick={closeMenu}
              className="px-3 py-2.5 rounded-lg font-medium text-gray-700 hover:bg-gray-100"
            >
              {link.label}
            </Link>
          ))}
          <div className="grid gap-2 pt-3 mt-2 border-t border-gray-200">{accountLinks}</div>
        </nav>
      )}
    </header>
  );
};
