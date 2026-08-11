import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Navigation from '../components/Navigation';
import Footer from '../components/Footer';
import { ArrowRight, Users, Sparkles, ChevronRight, Moon, Sun, Check } from 'lucide-react';
import { ADDONS, PACKAGES as PACKAGES_MAP } from '../lib/catalogs';

// ============ REAL RESORT HERO PHOTOS ============
const HERO_PHOTOS = [
  'https://customer-assets-7cd3h4nn.emergentagent.net/job_tropical-booking-1/artifacts/5wxzro2p_image.webp',
  'https://customer-assets-7cd3h4nn.emergentagent.net/job_tropical-booking-1/artifacts/5sitmoe0_image.webp',
  'https://customer-assets-7cd3h4nn.emergentagent.net/job_tropical-booking-1/artifacts/llxacq6b_image.png',
];

// ============ ACTIVITY CATALOG (derived from shared ADDONS) ============
const formatActivityPrice = (a) => {
  const base = `₱${a.price.toLocaleString()}`;
  return a.perPax ? `${base}/head` : base;
};
const ACTIVITIES = ADDONS.map((a) => ({
  key: a.key,
  Icon: a.icon,
  name: a.name,
  price: formatActivityPrice(a),
  note: a.note,
}));

// ============ TEAM BUILDING PACKAGES (derived from shared PACKAGES) ============
const PACKAGES = Object.values(PACKAGES_MAP);

// ============ REVEAL HOOK ============
const useReveal = () => {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add('is-visible');
            obs.unobserve(e.target);
          }
        });
      },
      { threshold: 0.12 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);
  return ref;
};

const Eyebrow = ({ children, className = '' }) => (
  <p className={`font-body text-[11px] tracking-[0.28em] uppercase font-semibold text-amber-500 ${className}`}>
    {children}
  </p>
);

// ============ MAIN COMPONENT ============
const HomePage = () => {
  const navigate = useNavigate();
  const [heroIdx, setHeroIdx] = useState(0);
  const [paxInput, setPaxInput] = useState(4);

  const heroRef = useReveal();
  const activitiesRef = useReveal();
  const paxRef = useReveal();
  const teamRef = useReveal();

  // Auto-cycle hero photos every 5s
  useEffect(() => {
    const t = setInterval(() => setHeroIdx((i) => (i + 1) % HERO_PHOTOS.length), 5000);
    return () => clearInterval(t);
  }, []);

  const goCustomBooking = (extras = {}) => {
    const params = new URLSearchParams();
    if (extras.guests) params.set('guests', String(extras.guests));
    if (extras.addon) params.set('addon', extras.addon);
    if (extras.family) params.set('family', '1');
    navigate(`/booking/custom${params.toString() ? `?${params.toString()}` : ''}`);
  };

  const goTeamBuilding = (pkgKey) => {
    const params = new URLSearchParams();
    if (pkgKey) params.set('pkg', pkgKey);
    navigate(`/booking/team-building${params.toString() ? `?${params.toString()}` : ''}`);
  };

  return (
    <div className="min-h-screen font-body bg-[#faf8f3]" data-testid="home-page">
      <Navigation />

      {/* ================= LANDING (LIGHT · TEAM BUILDING PACKAGES) ================= */}
      <section
        className="section-light relative bg-[#faf8f3] pt-24 sm:pt-28 pb-16 sm:pb-24"
        data-testid="hero-section"
      >
        <div
          ref={heroRef}
          className="pg-reveal max-w-7xl mx-auto px-4 sm:px-8 lg:px-12"
        >
          {/* Big centered display heading */}
          <div className="text-center mb-6 sm:mb-14 lg:mb-16">
            <h1
              className="font-display text-[28px] sm:text-[80px] lg:text-[120px] leading-[0.9] tracking-[-0.02em] font-normal text-slate-900"
              data-testid="hero-title"
            >
              Team building{' '}
              <em className="italic font-fraunces text-amber-600 font-normal">packages.</em>
            </h1>
            <div className="mt-3 sm:mt-6 flex items-center justify-center gap-2 sm:gap-5 max-w-3xl mx-auto">
              <span className="h-px flex-1 bg-slate-300" aria-hidden="true" />
              <p className="font-body text-[10px] sm:text-base text-slate-700 leading-snug flex-shrink-0">
                Book &amp; pay —{' '}
                <em className="italic text-amber-600 font-fraunces">see the full expense</em>{' '}
                before you check out.
              </p>
              <span className="h-px flex-1 bg-slate-300" aria-hidden="true" />
            </div>
          </div>

          {/* Two large package cards — always 2-col on all breakpoints so mobile matches desktop */}
          <div
            className="grid grid-cols-2 gap-3 sm:gap-7 lg:gap-9"
            data-testid="package-grid"
          >
            {[
              {
                key: 'overnight',
                photo: HERO_PHOTOS[1] || HERO_PHOTOS[0],
                dur: '2D · 1N',
                Icon: Moon,
                title: 'Team Overnight',
                priceWeekend: 2600,
                priceWeekday: 2300,
                panelClass: 'bg-slate-900 text-white',
                panelBorder: 'border-slate-900',
                priceColor: 'text-amber-400',
                dividerClass: 'bg-white/15',
                inclColor: 'text-white/85',
                labelColor: 'text-white/70',
                priceMutedColor: 'text-white/60',
                priceRuleColor: 'bg-white/10',
                checkRing: 'border-amber-400/60',
                checkIcon: 'text-amber-400',
                iconColor: 'text-amber-400',
              },
              {
                key: '3d2n',
                photo: HERO_PHOTOS[2] || HERO_PHOTOS[0],
                dur: '3D · 2N',
                Icon: Sun,
                title: '3D/2N Package',
                priceWeekend: 4200,
                priceWeekday: 3950,
                panelClass: 'bg-[#f8f2e6] text-slate-900',
                panelBorder: 'border-slate-200',
                priceColor: 'text-amber-600',
                dividerClass: 'bg-slate-300',
                inclColor: 'text-slate-700',
                labelColor: 'text-slate-600',
                priceMutedColor: 'text-slate-500',
                priceRuleColor: 'bg-slate-300/60',
                checkRing: 'border-amber-500/70',
                checkIcon: 'text-amber-600',
                iconColor: 'text-amber-600',
              },
            ].map((p) => {
              const { Icon } = p;
              return (
                <article
                  key={p.key}
                  role="button"
                  tabIndex={0}
                  onClick={() => goTeamBuilding(p.key)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      goTeamBuilding(p.key);
                    }
                  }}
                  aria-label={`Get instant quote for ${p.title}`}
                  className={`group flex flex-col overflow-hidden shadow-[0_18px_45px_-20px_rgba(15,23,42,0.35)] hover:shadow-[0_28px_60px_-15px_rgba(15,23,42,0.45)] hover:-translate-y-1 transition-all duration-500 border ${p.panelBorder} cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:ring-offset-2 active:translate-y-0 active:shadow-[0_10px_25px_-15px_rgba(15,23,42,0.4)]`}
                  data-testid={`pkg-card-${p.key}`}
                >
                  {/* Photo top */}
                  <div className="aspect-[4/3] sm:aspect-[16/10] overflow-hidden bg-slate-200 relative">
                    <img
                      src={p.photo}
                      alt={`${p.title} — Potipot Gateway team building`}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-[900ms]"
                      loading="eager"
                    />
                  </div>

                  {/* Info panel */}
                  <div className={`flex-1 ${p.panelClass} p-3.5 sm:p-8 lg:p-10 flex flex-col`}>
                    <div className="flex items-center gap-1.5 sm:gap-2.5 mb-2 sm:mb-3">
                      <Icon size={14} strokeWidth={1.6} className={`${p.iconColor} sm:w-[18px] sm:h-[18px]`} />
                      <span
                        className={`font-body text-[9px] sm:text-xs tracking-[0.24em] sm:tracking-[0.28em] uppercase font-semibold ${p.labelColor}`}
                      >
                        {p.dur}
                      </span>
                    </div>
                    <h3 className="font-display text-lg sm:text-4xl lg:text-5xl font-normal leading-tight">
                      {p.title}
                    </h3>
                    <div className={`my-3 sm:my-6 h-px ${p.dividerClass}`} />

                    <div className="grid grid-cols-1 sm:grid-cols-[auto_1fr] gap-x-8 gap-y-3 sm:gap-y-6 items-start flex-1">
                      <div className="min-w-fit" data-testid={`pkg-price-${p.key}`}>
                        {/* Weekend price (headline) */}
                        <p
                          className={`font-fraunces italic text-3xl sm:text-[60px] lg:text-[72px] leading-none tabular-nums ${p.priceColor}`}
                        >
                          ₱{p.priceWeekend.toLocaleString()}
                        </p>
                        <p className={`mt-0.5 sm:mt-1 font-body text-[9px] sm:text-xs tracking-[0.22em] uppercase font-semibold ${p.labelColor}`}>
                          Weekend · /head
                        </p>

                        {/* Weekday price (secondary) */}
                        <div className={`mt-2 sm:mt-4 h-px w-8 ${p.priceRuleColor}`} aria-hidden="true" />
                        <p className={`mt-2 sm:mt-3 font-fraunces italic text-lg sm:text-3xl leading-none tabular-nums ${p.priceMutedColor}`}>
                          ₱{p.priceWeekday.toLocaleString()}
                        </p>
                        <p className={`mt-0.5 sm:mt-1 font-body text-[9px] sm:text-xs tracking-[0.22em] uppercase font-semibold ${p.labelColor}`}>
                          Weekday · /head
                        </p>
                      </div>
                      <ul
                        className={`space-y-1.5 sm:space-y-3 font-body text-[11px] sm:text-base leading-snug ${p.inclColor}`}
                        data-testid={`pkg-inclusions-${p.key}`}
                      >
                        {[
                          'Room accommodation',
                          'Full-board meals',
                          'Team building activities',
                          'With facilitators',
                          'Use of resort amenities',
                        ].map((line) => (
                          <li key={line} className="flex items-start gap-1.5 sm:gap-3">
                            <span
                              className={`mt-0.5 h-3.5 w-3.5 sm:h-5 sm:w-5 rounded-full border flex items-center justify-center flex-shrink-0 ${p.checkRing}`}
                            >
                              <Check
                                size={8}
                                strokeWidth={2.5}
                                className={`${p.checkIcon} sm:w-3 sm:h-3`}
                              />
                            </span>
                            <span>{line}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        goTeamBuilding(p.key);
                      }}
                      className="mt-4 sm:mt-8 w-full inline-flex items-center justify-center gap-1.5 sm:gap-2 bg-amber-500 hover:bg-amber-400 text-slate-900 font-body font-bold text-[10px] sm:text-sm tracking-[0.18em] sm:tracking-[0.24em] uppercase px-3 sm:px-6 py-2.5 sm:py-4 lg:py-5 transition-colors"
                      data-testid={`pkg-quote-${p.key}`}
                    >
                      Get Instant Quote <ArrowRight size={12} strokeWidth={2.5} className="sm:w-4 sm:h-4" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default HomePage;
