import React, { useState, useEffect } from 'react';
import axios from 'axios';
import Navigation from '../components/Navigation';
import Footer from '../components/Footer';
import { Utensils } from 'lucide-react';
import { FULL_BOARD_MENU, SERVING_RULES } from '../lib/fullBoardMenu';

// Static fallback if /api/menu-items is unreachable
const MENU_FALLBACK = {
  restaurant: { label: 'Restaurant', sections: [] },
  meals: { label: 'All Meals', sections: [] },
  bar: { label: 'Bar', sections: [] },
};

const MenuPage = () => {
  const [menuTab, setMenuTab] = useState('restaurant');
  const [menuData, setMenuData] = useState(MENU_FALLBACK);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const API = process.env.REACT_APP_BACKEND_URL;
    if (!API) return undefined;
    axios.get(`${API}/api/menu-items`, { timeout: 8000 })
      .then((res) => {
        if (cancelled) return;
        if (res.data && typeof res.data === 'object' && Object.keys(res.data).length > 0) {
          setMenuData(res.data);
        }
      })
      .catch(() => { /* keep fallback silently */ })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, []);

  const totalItems = Object.values(menuData).reduce(
    (n, tab) => n + (tab.sections || []).reduce((m, s) => m + (s.items?.length || 0), 0),
    0
  );

  return (
    <div className="min-h-screen font-body bg-white" data-testid="menu-page">
      <Navigation />

      {/* ============ HERO ============ */}
      <section className="pt-32 pb-14 sm:pb-20 px-6 sm:px-10 bg-[#faf8f3]" data-testid="menu-hero">
        <div className="max-w-6xl mx-auto">
          <p className="font-body text-[11px] tracking-[0.28em] uppercase font-semibold text-amber-600 mb-4 inline-flex items-center gap-2">
            <Utensils size={12} /> On the Menu
          </p>
          <h1 className="font-display text-4xl sm:text-6xl lg:text-7xl leading-[0.95] tracking-tight font-light text-neutral-900">
            What&apos;s <em className="italic font-fraunces text-amber-600">cooking</em>.
          </h1>
          <p className="mt-6 max-w-2xl font-body text-neutral-600 text-base sm:text-lg leading-relaxed">
            All-day breakfast, Filipino classics, wood-fired pizza, and a full-service bar. Meals
            are billed à la carte separately from your accommodation — order at the resort or
            pre-arrange with the coordinator.
          </p>
          {!loading && (
            <p className="mt-4 font-body text-xs uppercase tracking-widest text-neutral-500" data-testid="menu-item-count">
              {totalItems} items across restaurant · all meals · bar
            </p>
          )}
        </div>
      </section>

      {/* ============ PRINTED RESTAURANT MENU (720p scan) ============ */}
      <section className="py-14 sm:py-20 px-6 sm:px-10 bg-[#faf8f3] border-t border-neutral-100" data-testid="menu-restaurant-print">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-baseline justify-between mb-6 flex-wrap gap-3">
            <div>
              <p className="font-body text-[11px] tracking-[0.28em] uppercase font-semibold text-amber-600 mb-2">
                Restaurant · À la carte
              </p>
              <h2 className="font-display text-3xl sm:text-4xl leading-[1.05] tracking-tight font-light text-neutral-900">
                Savors Restaurant menu.
              </h2>
              <p className="mt-2 text-xs uppercase tracking-widest text-neutral-500 font-semibold">
                Open hours · 7am to 9pm
              </p>
            </div>
            <a
              href={`${(process.env.REACT_APP_BACKEND_URL || '').replace(/\/$/, '')}/api/static/menu/restaurant-menu.jpg`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-amber-700 hover:text-amber-800 transition-colors"
              data-testid="menu-restaurant-open-btn"
            >
              Open full-size
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M7 17L17 7"/><path d="M8 7h9v9"/></svg>
            </a>
          </div>
          <figure className="rounded-2xl overflow-hidden border border-neutral-200 bg-white shadow-sm">
            <img
              src={`${(process.env.REACT_APP_BACKEND_URL || '').replace(/\/$/, '')}/api/static/menu/restaurant-menu.jpg`}
              alt="Savors Restaurant printed menu — All-day breakfast, Pasta, Sandwiches, Appetizer, Noodles and Soup"
              loading="lazy"
              className="w-full h-auto block"
              data-testid="menu-restaurant-img"
            />
          </figure>
          <p className="mt-3 text-[11px] text-neutral-500 text-center">
            Subject to 10% service charge · 15% for room &amp; beach service. Prices in PHP.
          </p>
        </div>
      </section>

      {/* ============ FULL BOARD (GROUP PACKAGE) ============ */}
      <section className="py-14 sm:py-20 px-6 sm:px-10 bg-[#fdfbf7] border-t border-b border-neutral-100" data-testid="menu-full-board">
        <div className="max-w-6xl mx-auto">
          <div className="grid lg:grid-cols-12 gap-10 items-end mb-10">
            <div className="lg:col-span-7">
              <p className="font-body text-[11px] tracking-[0.28em] uppercase font-semibold text-amber-600 mb-3">
                Team Building · Full Board
              </p>
              <h2 className="font-display text-3xl sm:text-5xl leading-[1.02] tracking-tight font-light text-neutral-900">
                Full board meals —{' '}
                <em className="italic font-fraunces text-amber-600">choices for the group</em>.
              </h2>
              <p className="mt-5 max-w-2xl font-body text-neutral-600 leading-relaxed">
                Included with all Overnight and 3D/2N Team Building packages. Home-style Filipino
                meals served with cold water &amp; juice. Choose one from each category before
                arrival.
              </p>
            </div>
            <div className="lg:col-span-5 grid grid-cols-2 gap-4" data-testid="menu-serving-rules">
              {SERVING_RULES.map((r) => (
                <div key={r.threshold} className="rounded-2xl bg-white border border-neutral-200 p-4">
                  <p className="text-[10px] uppercase tracking-widest font-semibold text-neutral-500 mb-1">
                    {r.threshold}
                  </p>
                  <p className="text-sm text-neutral-900 leading-snug">{r.style}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Breakfast + 4 categories */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-8 lg:gap-10" data-testid="menu-full-board-grid">
            <div data-testid="menu-fb-breakfast">
              <p className="text-[10px] uppercase tracking-widest font-semibold text-amber-600 mb-2">
                Breakfast
              </p>
              <h3 className="font-display text-xl font-normal text-neutral-900 mb-3 pb-2 border-b border-neutral-900">
                c/o Potipot
              </h3>
              <p className="font-body text-sm text-neutral-600 leading-snug">
                {FULL_BOARD_MENU.breakfast.note}
              </p>
            </div>
            {['vegetables', 'pork', 'chickenFish', 'dessert'].map((k) => {
              const cat = FULL_BOARD_MENU[k];
              return (
                <div key={k} data-testid={`menu-fb-${k}`}>
                  <p className="text-[10px] uppercase tracking-widest font-semibold text-amber-600 mb-2">
                    {cat.kicker}
                  </p>
                  <h3 className="font-display text-xl font-normal text-neutral-900 mb-3 pb-2 border-b border-neutral-900">
                    {cat.title}
                  </h3>
                  <ul className="space-y-1.5">
                    {cat.items.map((it) => (
                      <li key={it} className="font-body text-sm text-neutral-800 leading-snug">
                        {it}
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>

          <p className="mt-10 font-body text-xs uppercase tracking-widest text-neutral-500">
            Optional upgrade: Beef or Seafood mains rotation · +₱120 per head.
          </p>
        </div>
      </section>

      {/* ============ MENU GRID ============ */}
      <section className="py-14 sm:py-20 px-6 sm:px-10" data-testid="menu-section">
        <div className="max-w-6xl mx-auto">
          {/* Tabs */}
          <div className="mb-10 flex flex-wrap items-center gap-2 border-b border-neutral-200 pb-3" data-testid="menu-tabs">
            {['restaurant', 'meals', 'bar'].filter((k) => menuData[k]).map((key) => {
              const m = menuData[key];
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setMenuTab(key)}
                  className={`inline-flex items-center gap-2 px-6 py-2.5 font-body text-xs tracking-widest uppercase font-semibold border transition-colors ${
                    menuTab === key
                      ? 'bg-neutral-900 border-neutral-900 text-white'
                      : 'bg-transparent border-neutral-300 text-neutral-600 hover:border-neutral-900 hover:text-neutral-900'
                  }`}
                  data-testid={`menu-tab-${key}`}
                >
                  {m.label}
                </button>
              );
            })}
          </div>

          {/* Sections grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-10 gap-y-12" data-testid={`menu-panel-${menuTab}`}>
            {(menuData[menuTab]?.sections || []).map((sec) => (
              <div key={sec.title}>
                <h3 className="font-display text-2xl font-normal text-neutral-900 mb-4 pb-2 border-b border-neutral-900">
                  {sec.title}
                </h3>
                <ul className="space-y-2.5">
                  {sec.items.map((row) => {
                    const name = Array.isArray(row) ? row[0] : row.name;
                    const price = Array.isArray(row) ? row[1] : row.price;
                    return (
                      <li key={name} className="flex items-baseline justify-between gap-3 font-body text-sm">
                        <span className="text-neutral-800 leading-snug">{name}</span>
                        <span className="font-stat text-neutral-900 tabular-nums shrink-0">
                          ₱{Number(price).toLocaleString()}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>

          <p className="mt-14 font-body text-xs uppercase tracking-widest text-neutral-500">
            Prices in Philippine Peso. Subject to change without prior notice.
          </p>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default MenuPage;
