import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, Outlet, useLocation } from 'react-router-dom';
import { ArrowRight, Check, Clock, House, MapPin } from 'lucide-react';
import { Navbar } from '../../components/Navbar';
import { useAuth } from '../../context/AuthContext';
import baseApi from '../../utils/baseApi';

const features = [
  {
    title: 'For tenants',
    text: 'Find a home and keep everything about your rental together.',
    points: [
      'Browse available homes without an account',
      'Apply online and follow each application',
      'Accept or decline invitations from landlords',
      'Keep track of your monthly rent records',
      'Report maintenance problems and message your landlord',
    ],
  },
  {
    title: 'For landlords',
    text: 'List your property and manage your tenants from one dashboard.',
    points: [
      'List properties with photos, rent and address',
      'Review applications and choose your tenant',
      'Invite a tenant you already know by email',
      'See which rents are paid and which are due',
      'Update maintenance requests and reply to tenants',
    ],
  },
];

const steps = [
  { title: 'Browse or list', text: 'Tenants look through available homes. Landlords add their property with photos and rent.' },
  { title: 'Apply or invite', text: 'Tenants apply for a home they like, or landlords send an invitation by email.' },
  { title: 'Agree on the rental', text: 'The landlord approves the application, or the tenant accepts the invitation.' },
  { title: 'Manage it together', text: 'Rent records and maintenance requests stay in one place for both sides.' },
];

const primaryButton = 'inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg font-semibold bg-indigo-600 text-white hover:bg-indigo-700';
const secondaryButton = 'inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg font-semibold border border-gray-300 bg-white text-gray-800 hover:bg-gray-50';

const Footer = () => {
  const { auth } = useAuth();
  const linkClass = 'text-gray-600 hover:text-indigo-600';

  return (
    <footer className="border-t border-gray-200 bg-white">
      <div className="max-w-6xl mx-auto px-4 md:px-6 py-8 flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div>
          <p className="font-bold text-gray-900">RentLink</p>
          <p className="text-sm text-gray-600">Renting made simpler for tenants and landlords.</p>
        </div>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2 text-sm font-medium">
          <Link to="/properties" className={linkClass}>Browse properties</Link>
          <Link to="/#features" className={linkClass}>Features</Link>
          <Link to="/#how-it-works" className={linkClass}>How it works</Link>
          {auth?.accessToken
            ? <Link to="/dashboard" className={linkClass}>Dashboard</Link>
            : <Link to="/auth" className={linkClass}>Log in</Link>}
        </nav>
      </div>
    </footer>
  );
};

// Navbar and footer around the pages that open without login
export const PublicLayout = () => {
  const { pathname, hash, key } = useLocation();
  const lastPathname = useRef(pathname);

  // Links like /#features scroll smoothly to that section. A different page opens at the top straight away
  useEffect(() => {
    const section = hash && document.getElementById(hash.slice(1));
    const samePage = lastPathname.current === pathname;
    lastPathname.current = pathname;

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const smooth = reduceMotion ? 'instant' : 'smooth';

    if (section) section.scrollIntoView({ behavior: smooth });
    else window.scrollTo({ top: 0, behavior: samePage ? smooth : 'instant' });
  }, [pathname, hash, key]);

  return (
    <div className="min-h-screen flex flex-col bg-white text-gray-900">
      <Navbar />
      <main className="flex-1"><Outlet /></main>
      <Footer />
    </div>
  );
};

// Logged-in users already have this page inside their dashboard
export const GuestOnlyProperties = ({ children }) => {
  const { auth } = useAuth();
  return auth?.accessToken && auth?.user
    ? <Navigate to="/dashboard/properties/explore-properties" replace />
    : children;
};

const LatestProperties = () => {
  const [properties, setProperties] = useState([]);
  const [status, setStatus] = useState('loading'); // loading | ready | error

  useEffect(() => {
    const controller = new AbortController();

    const fetchLatest = async () => {
      try {
        const res = await fetch(`${baseApi}/api/property/?order=desc`, { signal: controller.signal });
        if (!res.ok) throw new Error(`Request failed: ${res.status}`);
        const data = await res.json();
        setProperties(data.filter((prop) => !prop.isRented).slice(0, 3));
        setStatus('ready');
      } catch (err) {
        if (controller.signal.aborted) return;
        console.error('Failed to fetch latest properties:', err);
        setStatus('error');
      }
    };

    fetchLatest();
    return () => controller.abort();
  }, []);

  if (status !== 'loading' && properties.length === 0) {
    return (
      <p className="p-8 rounded-xl border border-gray-200 bg-white text-center text-gray-600">
        {status === 'error'
          ? 'We could not load the listings right now. Please try again in a moment.'
          : 'There are no homes available right now. New listings will appear here.'}
      </p>
    );
  }

  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3" aria-busy={status === 'loading'}>
      {status === 'loading'
        ? [1, 2, 3].map((n) => <div key={n} className="h-80 rounded-xl bg-gray-200 animate-pulse" />)
        : properties.map((prop) => (
          <Link
            key={prop._id}
            to="/properties"
            className="block overflow-hidden rounded-xl border border-gray-200 bg-white transition-shadow hover:shadow-lg"
          >
            {prop.medias?.[0] ? (
              <img src={prop.medias[0]} alt="" loading="lazy" className="w-full h-48 object-cover bg-gray-100" />
            ) : (
              <div className="h-48 flex items-center justify-center bg-gray-100 text-gray-400"><House size={40} /></div>
            )}
            <div className="p-5">
              <p className="text-lg font-bold text-indigo-600">
                ₹{Number(prop.rent).toLocaleString('en-IN')}
                <span className="text-sm font-normal text-gray-600"> / month</span>
              </p>
              <h3 className="mt-1 font-semibold truncate">{prop.title}</h3>
              <p className="mt-1 flex items-center gap-1.5 text-sm text-gray-600">
                <MapPin size={16} className="shrink-0" />
                <span className="truncate">{prop.address}</span>
              </p>
            </div>
          </Link>
        ))}
    </div>
  );
};

export const LandingPage = () => {
  const { auth } = useAuth();
  const account = auth?.accessToken
    ? { to: '/dashboard', label: 'Go to dashboard' }
    : { to: '/auth?mode=register', label: 'Create an account' };

  return (
    <>
      <section className="max-w-6xl mx-auto px-4 md:px-6 py-12 md:py-20 grid gap-10 lg:grid-cols-2 lg:gap-14 items-center">
        <div>
          <h1 className="text-4xl md:text-5xl font-bold leading-tight tracking-tight">
            Find a home to rent, and manage it in one place
          </h1>
          <p className="mt-5 text-lg leading-relaxed text-gray-600">
            RentLink connects tenants and landlords, from the first application to
            monthly rent and repairs. You can look around without an account.
          </p>
          <div className="mt-8 flex flex-col sm:flex-row gap-3">
            <Link to="/properties" className={primaryButton}>
              Browse properties <ArrowRight size={18} />
            </Link>
            <Link to={account.to} className={secondaryButton}>{account.label}</Link>
          </div>
          <p className="mt-6 flex items-start gap-2.5 px-4 py-3 rounded-lg border border-amber-300 bg-amber-50 text-sm font-medium text-amber-900">
            <Clock size={18} className="mt-px shrink-0 text-amber-600" />
            Our server runs on a free service, so the first load can take 1 to 2 minutes.
          </p>
        </div>
        <img
          src="https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=1000&q=80"
          alt="Bright living room in a rental apartment"
          className="w-full h-72 md:h-[440px] object-cover rounded-2xl bg-gray-100"
        />
      </section>

      <section className="bg-gray-50 border-y border-gray-200">
        <div className="max-w-6xl mx-auto px-4 md:px-6 py-14 md:py-20">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-3">
            <h2 className="text-3xl font-bold">Latest properties</h2>
            <Link to="/properties" className="inline-flex items-center gap-1.5 font-semibold text-indigo-600 hover:underline">
              View all properties <ArrowRight size={18} />
            </Link>
          </div>
          <LatestProperties />
        </div>
      </section>

      <section id="features" className="scroll-mt-16 max-w-6xl mx-auto px-4 md:px-6 py-14 md:py-20">
        <h2 className="text-3xl font-bold mb-10">Built for both sides of the rental</h2>
        <div className="grid gap-12 md:grid-cols-2">
          {features.map((group) => (
            <div key={group.title}>
              <h3 className="text-xl font-semibold">{group.title}</h3>
              <p className="mt-2 text-gray-600">{group.text}</p>
              <ul className="mt-5 space-y-3">
                {group.points.map((point) => (
                  <li key={point} className="flex gap-3 text-gray-800">
                    <Check size={20} className="mt-0.5 shrink-0 text-indigo-600" />
                    {point}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section id="how-it-works" className="scroll-mt-16 bg-gray-50 border-y border-gray-200">
        <div className="max-w-6xl mx-auto px-4 md:px-6 py-14 md:py-20">
          <h2 className="text-3xl font-bold mb-10">How it works</h2>
          <ol className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((step, index) => (
              <li key={step.title}>
                <span className="flex items-center justify-center w-10 h-10 rounded-full bg-indigo-600 text-white font-semibold">
                  {index + 1}
                </span>
                <h3 className="mt-4 text-lg font-semibold">{step.title}</h3>
                <p className="mt-2 text-gray-600">{step.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-4 md:px-6 py-14 md:py-20">
        <div className="rounded-2xl p-8 md:p-12 flex flex-col md:flex-row md:items-center justify-between gap-6 text-white bg-gradient-to-br from-[#667eea] to-[#764ba2]">
          <div>
            <h2 className="text-3xl font-bold">Ready to get started?</h2>
            <p className="mt-2 text-lg">Look through the available homes, or list your own property.</p>
          </div>
          <Link
            to={account.to}
            className="shrink-0 inline-flex items-center justify-center px-6 py-3 rounded-lg font-semibold bg-white text-indigo-700 hover:bg-indigo-50"
          >
            {account.label}
          </Link>
        </div>
      </section>
    </>
  );
};
