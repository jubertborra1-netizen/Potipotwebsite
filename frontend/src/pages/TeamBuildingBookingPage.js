import React, { useState, useMemo } from 'react';
import axios from 'axios';
import { useSearchParams, Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import Navigation from '../components/Navigation';
import Footer from '../components/Footer';
import DownpaymentNotice from '../components/DownpaymentNotice';
import { toast } from 'sonner';
import {
  Users,
  Check,
  Beef,
  Flame,
  Sparkles,
  CalendarDays,
  ArrowRight,
  Phone,
  ShieldCheck,
  Lock,
  Trash2,
  ChevronDown,
  Plus,
} from 'lucide-react';
import { ADDONS, PACKAGES, MIN_TB_PAX as MIN_PAX, BEEF_SEAFOOD_UPGRADE } from '../lib/catalogs';
import { calculateAddonsBreakdown, serviceFee as calcServiceFee } from '../lib/pricing';
import { FULL_BOARD_MENU, SERVING_RULES } from '../lib/fullBoardMenu';

const TEAM_PHOTOS = [
  'https://customer-assets-7cd3h4nn.emergentagent.net/job_tropical-booking-1/artifacts/5wxzro2p_image.webp',
  'https://customer-assets-7cd3h4nn.emergentagent.net/job_tropical-booking-1/artifacts/5sitmoe0_image.webp',
  'https://customer-assets-7cd3h4nn.emergentagent.net/job_tropical-booking-1/artifacts/llxacq6b_image.png',
];

const TeamBuildingBookingPage = ({ embedded = false }) => {
  const [params] = useSearchParams();
  const navigate = useNavigate();

  const initialPkg = params.get('pkg') && PACKAGES[params.get('pkg')] ? params.get('pkg') : 'overnight';
  const initialPaxParam = parseInt(params.get('pax') || '', 10);
  const initialPax = Number.isFinite(initialPaxParam) && initialPaxParam > 0 ? Math.min(300, Math.max(MIN_PAX, initialPaxParam)) : 30;
  const initialDayType = params.get('dayType') === 'weekday' ? 'weekday' : 'weekend';
  const initialAddonKeys = (params.get('addon') || '')
    .split(',')
    .map((s) => s.trim())
    .filter((k) => ADDONS.some((a) => a.key === k));

  const [selectedPkg, setSelectedPkg] = useState(initialPkg);
  const [dayType, setDayType] = useState(initialDayType);
  const [pax, setPax] = useState(initialPax);
  const [addBeefSeafood, setAddBeefSeafood] = useState(false);
  const [beefSeafoodPick, setBeefSeafoodPick] = useState('');
  const [includeHermana, setIncludeHermana] = useState(false);
  const [includePotipotBoat, setIncludePotipotBoat] = useState(false);
  const [selectedAddons, setSelectedAddons] = useState(() => new Set(initialAddonKeys));
  const [menuPicks, setMenuPicks] = useState({
    lunch:  { vegetables: '', pork: '', chickenFish: '', dessert: '' },
    dinner: { vegetables: '', pork: '', chickenFish: '', dessert: '' },
  });
  const [contactName, setContactName] = useState('');
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [checkInDate, setCheckInDate] = useState('');
  const [checkOutDate, setCheckOutDate] = useState('');
  const [showAdditional, setShowAdditional] = useState(false);
  const [additionalNotes, setAdditionalNotes] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);

  const pkg = PACKAGES[selectedPkg];
  const isFlat = !!pkg.flat;
  const effectiveDayType = isFlat ? 'weekend' : dayType;
  const perHead = pkg[effectiveDayType];

  // Meal counts per package — dictates the "2. Menu" subtitle & breakfast tile.
  const MEAL_COUNTS = {
    overnight: { breakfast: 1, lunch: 1, dinner: 1, snacks: 0 },
    '3d2n':    { breakfast: 2, lunch: 2, dinner: 2, snacks: 0 },
    daytour:   { breakfast: 0, lunch: 1, dinner: 0, snacks: 2 },
  };
  const mealCounts = MEAL_COUNTS[selectedPkg] || MEAL_COUNTS.overnight;

  const toggleAddon = (key) => {
    setSelectedAddons((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  // Island Tours — two fixed offerings
  // Hermana Menor Island: ₱750/head, min 6 pax, inclusive of entrance fee & boat ride
  // Potipot Island Boating: ₱900 flat per 7-person boat ride
  const HERMANA_PER_HEAD = 750;
  const HERMANA_MIN_PAX = 6;
  const POTIPOT_BOAT_PRICE = 900;
  const POTIPOT_BOAT_CAPACITY = 7;

  const { subtotal, upgradeCost, addonsCost, addonsLineItems, hermanaCost, hermanaEligible, potipotBoats, potipotBoatCost, islandTourCost, serviceFee, total, safePax } = useMemo(() => {
    const p = Number.isFinite(pax) && pax > 0 ? Math.floor(pax) : 0;
    const sub = p * perHead;
    const up = addBeefSeafood ? p * BEEF_SEAFOOD_UPGRADE : 0;

    const items = [];
    let addonsTotal = 0;
    ADDONS.forEach((a) => {
      if (selectedAddons.has(a.key)) {
        const cost = a.perPax ? a.price * p : a.price;
        items.push({ key: a.key, name: a.name, cost, perPax: a.perPax, price: a.price });
        addonsTotal += cost;
      }
    });

    // Island tour costs
    const hermanaOk = includeHermana && p >= HERMANA_MIN_PAX;
    const hCost = hermanaOk ? p * HERMANA_PER_HEAD : 0;
    const boats = includePotipotBoat && p > 0 ? Math.ceil(p / POTIPOT_BOAT_CAPACITY) : 0;
    const bCost = boats * POTIPOT_BOAT_PRICE;
    const itCost = hCost + bCost;

    const fee = Math.round((sub + up + addonsTotal + itCost) * 0.03);
    return {
      subtotal: sub,
      upgradeCost: up,
      addonsCost: addonsTotal,
      addonsLineItems: items,
      hermanaCost: hCost,
      hermanaEligible: hermanaOk,
      potipotBoats: boats,
      potipotBoatCost: bCost,
      islandTourCost: itCost,
      serviceFee: fee,
      total: sub + up + addonsTotal + itCost + fee,
      safePax: p,
    };
  }, [pax, perHead, addBeefSeafood, selectedAddons, includeHermana, includePotipotBoat]);

  const handleCheckout = async (e) => {
    e.preventDefault();
    if (safePax < MIN_PAX) {
      toast.error(`Minimum ${MIN_PAX} pax required.`);
      return;
    }
    if (!contactName || !contactEmail || !contactPhone || !checkInDate) {
      toast.error('Please fill in all contact details.');
      return;
    }
    setIsProcessing(true);
    try {
      const API_URL = process.env.REACT_APP_BACKEND_URL;
      const description = `Team Building — ${PACKAGES[selectedPkg].name} · ${safePax} pax · ${dayType}`;
      const { data } = await axios.post(`${API_URL}/api/payments/quote-checkout`, {
        amount: total,
        currency: 'php',
        description,
        customer_email: contactEmail,
        origin_url: window.location.origin,
        metadata: {
          flow: 'team-building',
          package: selectedPkg,
          pax: String(safePax),
          day_type: dayType,
          contact_name: contactName,
          contact_phone: contactPhone,
          check_in: checkInDate,
          check_out: checkOutDate,
          island_tour_cost_php: String(islandTourCost),
          hermana_menor: includeHermana ? '1' : '0',
          hermana_menor_pax: hermanaEligible ? String(safePax) : '0',
          hermana_menor_cost_php: String(hermanaCost),
          potipot_boat: includePotipotBoat ? '1' : '0',
          potipot_boats: String(potipotBoats),
          potipot_boat_cost_php: String(potipotBoatCost),
          menu_pick_lunch_vegetables: menuPicks.lunch.vegetables,
          menu_pick_lunch_pork: menuPicks.lunch.pork,
          menu_pick_lunch_chicken_fish: menuPicks.lunch.chickenFish,
          menu_pick_lunch_dessert: menuPicks.lunch.dessert,
          menu_pick_dinner_vegetables: menuPicks.dinner.vegetables,
          menu_pick_dinner_pork: menuPicks.dinner.pork,
          menu_pick_dinner_chicken_fish: menuPicks.dinner.chickenFish,
          menu_pick_dinner_dessert: menuPicks.dinner.dessert,
          menu_pick_beef_seafood: beefSeafoodPick || null,
          additional_notes: additionalNotes.trim(),
        },
      });
      window.location.href = data.checkout_url;
    } catch (err) {
      setIsProcessing(false);
      toast.error(err?.response?.data?.detail || 'Checkout failed. Please try again.');
    }
  };

  return (
    <div
      id="team-building"
      className={
        embedded
          ? 'relative overflow-hidden bg-slate-950 text-white'
          : 'min-h-screen bg-slate-950 text-white relative'
      }
      data-testid="tb-booking-page"
    >
      {/* Full-page photo background for translucent flow */}
      <img
        src={TEAM_PHOTOS[0]}
        alt=""
        className={
          embedded
            ? 'absolute inset-0 w-full h-full object-cover -z-10 opacity-40'
            : 'fixed inset-0 w-full h-full object-cover -z-10'
        }
      />
      <div
        className={embedded ? 'absolute inset-0 -z-10' : 'fixed inset-0 -z-10'}
        style={{
          background:
            'linear-gradient(160deg, rgba(2,6,23,0.85) 0%, rgba(30,58,138,0.75) 45%, rgba(15,23,42,0.9) 100%)',
        }}
      />

      {!embedded && <Navigation />}

      <section className={embedded ? 'py-16 sm:py-24 px-4' : 'pt-28 sm:pt-32 pb-16 sm:pb-24 px-4'}>
        <div className="max-w-6xl mx-auto">
          <form
            onSubmit={handleCheckout}
            className="space-y-6"
            data-testid="tb-form"
          >
            {/* Form content — single column, no sticky summary */}
            <div className="space-y-5">
              {/* 1. Contacts & Check-in (with pax) */}
              <div className="rounded-3xl bg-white/5 backdrop-blur-xl border border-white/10 p-6 sm:p-7">
                <p className="text-[10px] uppercase tracking-widest font-bold text-amber-300 mb-4">
                  1. Contacts &amp; Check-in
                </p>
                <div className="grid sm:grid-cols-2 gap-3 mb-5">
                  <label className="text-sm">
                    <span className="text-xs text-white/70 mb-1 block">Full name</span>
                    <input
                      type="text"
                      value={contactName}
                      onChange={(e) => setContactName(e.target.value)}
                      required
                      className="w-full bg-white/5 border border-white/15 rounded-xl px-4 py-3 text-white focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-400/20"
                      data-testid="tb-name"
                    />
                  </label>
                  <label className="text-sm">
                    <span className="text-xs text-white/70 mb-1 block flex items-center gap-1">
                      <CalendarDays size={12} /> Check-in date
                    </span>
                    <input
                      type="date"
                      value={checkInDate}
                      onChange={(e) => setCheckInDate(e.target.value)}
                      required
                      className="w-full bg-white/5 border border-white/15 rounded-xl px-4 py-3 text-white focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-400/20"
                      data-testid="tb-date"
                    />
                  </label>
                  <label className="text-sm">
                    <span className="text-xs text-white/70 mb-1 block flex items-center gap-1">
                      <CalendarDays size={12} /> Check-out date
                    </span>
                    <input
                      type="date"
                      value={checkOutDate}
                      min={checkInDate || undefined}
                      onChange={(e) => setCheckOutDate(e.target.value)}
                      required
                      className="w-full bg-white/5 border border-white/15 rounded-xl px-4 py-3 text-white focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-400/20"
                      data-testid="tb-checkout-date"
                    />
                  </label>
                  <label className="text-sm">
                    <span className="text-xs text-white/70 mb-1 block">Email</span>
                    <input
                      type="email"
                      value={contactEmail}
                      onChange={(e) => setContactEmail(e.target.value)}
                      required
                      className="w-full bg-white/5 border border-white/15 rounded-xl px-4 py-3 text-white focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-400/20"
                      data-testid="tb-email"
                    />
                  </label>
                  <label className="text-sm">
                    <span className="text-xs text-white/70 mb-1 block flex items-center gap-1">
                      <Phone size={12} /> Mobile
                    </span>
                    <input
                      type="tel"
                      value={contactPhone}
                      onChange={(e) => setContactPhone(e.target.value)}
                      required
                      placeholder="0977 306 1095"
                      className="w-full bg-white/5 border border-white/15 rounded-xl px-4 py-3 text-white focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-400/20"
                      data-testid="tb-phone"
                    />
                  </label>
                </div>

                {/* Sub-category: how many pax */}
                <div className="pt-5 border-t border-white/10">
                  <p className="text-[10px] uppercase tracking-widest font-bold text-amber-300/80 mb-2 flex items-center gap-1">
                    <Users size={12} /> How many pax (min {MIN_PAX})
                  </p>
                  {!isFlat && (
                    <div className="mb-3 grid grid-cols-2 gap-2">
                      {['weekend', 'weekday'].map((dt) => (
                        <button
                          key={dt}
                          type="button"
                          onClick={() => setDayType(dt)}
                          className={`py-2 rounded-xl border text-xs font-semibold capitalize transition-all ${
                            dayType === dt
                              ? 'border-amber-400 bg-amber-500/20 text-amber-300'
                              : 'border-white/15 bg-white/5 text-white/70 hover:border-amber-300/50'
                          }`}
                          data-testid={`tb-day-${dt}`}
                        >
                          {dt === 'weekend' ? `Weekend · ₱${pkg.weekend.toLocaleString()}/head` : `Weekday · ₱${pkg.weekday.toLocaleString()}/head`}
                        </button>
                      ))}
                    </div>
                  )}
                  <input
                    type="number"
                    min={MIN_PAX}
                    max={300}
                    value={pax}
                    onChange={(e) => {
                      const v = parseInt(e.target.value, 10);
                      setPax(Number.isNaN(v) ? 0 : Math.min(300, Math.max(0, v)));
                    }}
                    className="w-full bg-white/5 border border-white/15 rounded-xl px-4 py-3 text-2xl font-semibold text-white focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-400/20"
                    data-testid="tb-pax"
                  />
                  <input
                    type="range"
                    min={MIN_PAX}
                    max={200}
                    step={1}
                    value={pax}
                    onChange={(e) => setPax(parseInt(e.target.value, 10))}
                    className="w-full accent-amber-500 mt-3"
                    data-testid="tb-pax-slider"
                  />
                </div>
              </div>

              {/* 2. Menu */}
              <div className="rounded-3xl bg-white/5 backdrop-blur-xl border border-white/10 p-6 sm:p-7" data-testid="tb-menu-section">
                <p className="text-[10px] uppercase tracking-widest font-bold text-amber-300 mb-3">
                  2. Menu
                </p>
                <p className="text-[11px] text-white/60 mb-5 leading-snug" data-testid="tb-menu-intro">
                  Full Board Meals — <span className="font-semibold text-white/90">{pkg.name}</span>{' '}
                  includes{' '}
                  <span className="font-semibold text-amber-300 whitespace-nowrap">
                    {mealCounts.breakfast > 0 && `${mealCounts.breakfast} breakfast${mealCounts.breakfast > 1 ? 's' : ''} (no choice · c/o Potipot)`}
                    {mealCounts.breakfast > 0 && (mealCounts.lunch > 0 || mealCounts.dinner > 0) && ', '}
                    {mealCounts.lunch > 0 && `${mealCounts.lunch} lunch${mealCounts.lunch > 1 ? 'es' : ''}`}
                    {mealCounts.lunch > 0 && mealCounts.dinner > 0 && ' + '}
                    {mealCounts.dinner > 0 && `${mealCounts.dinner} dinner${mealCounts.dinner > 1 ? 's' : ''}`}
                    {mealCounts.snacks > 0 && ` + ${mealCounts.snacks} snacks`}
                  </span>, served with cold water &amp; juice. Pick one item per category for lunch
                  and one for dinner — the same picks apply to every meal of that type.
                </p>

                {/* Breakfast tile */}
                <div className="mb-5 rounded-2xl bg-white/5 border border-white/10 p-4" data-testid="tb-menu-breakfast">
                  <div className="flex items-baseline justify-between mb-1">
                    <p className="text-[10px] uppercase tracking-widest font-bold text-amber-300/90">
                      Breakfast {mealCounts.breakfast > 1 && `× ${mealCounts.breakfast}`}
                    </p>
                    {mealCounts.breakfast === 0 && (
                      <span className="text-[10px] uppercase tracking-widest text-white/40 font-bold">Not included</span>
                    )}
                  </div>
                  <p className="text-sm font-semibold text-white">c/o Potipot</p>
                  <p className="text-[11px] text-white/60 mt-1 leading-snug">
                    {mealCounts.breakfast > 0
                      ? `${FULL_BOARD_MENU.breakfast.note} No choice — chef sets the daily rotation.`
                      : 'Day tour packages do not include breakfast.'}
                  </p>
                </div>

                {/* Lunch & Dinner grids — clickable picks (one per category, per meal) */}
                {[
                  { meal: 'lunch',  label: 'Lunch',  count: mealCounts.lunch },
                  { meal: 'dinner', label: 'Dinner', count: mealCounts.dinner },
                ].filter((m) => m.count > 0).map((m) => (
                  <div key={m.meal} className="mb-5" data-testid={`tb-menu-${m.meal}-block`}>
                    <div className="flex items-baseline justify-between mb-2 px-1">
                      <p className="text-[10px] uppercase tracking-[0.28em] font-bold text-amber-300/90">
                        {m.label} {m.count > 1 && `× ${m.count}`}
                      </p>
                      <span className="text-[10px] text-white/50">Pick one per category</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3" data-testid={`tb-menu-${m.meal}-grid`}>
                      {['vegetables', 'pork', 'chickenFish', 'dessert'].map((k) => {
                        const cat = FULL_BOARD_MENU[k];
                        const picked = menuPicks[m.meal][k];
                        return (
                          <div
                            key={k}
                            className={`rounded-2xl border p-4 transition-all ${
                              picked
                                ? 'border-amber-400/60 bg-amber-500/10'
                                : 'border-white/10 bg-white/5'
                            }`}
                            data-testid={`tb-menu-${m.meal}-cat-${k}`}
                          >
                            <div className="flex items-baseline justify-between mb-2">
                              <p className="text-sm font-semibold text-white">{cat.title}</p>
                              <span className="text-[10px] uppercase tracking-widest text-amber-300/80 font-bold">
                                {picked ? 'Picked' : cat.kicker}
                              </span>
                            </div>
                            <div className="flex flex-wrap gap-1.5" data-testid={`tb-menu-${m.meal}-picks-${k}`}>
                              {cat.items.map((it) => {
                                const active = picked === it;
                                return (
                                  <button
                                    key={it}
                                    type="button"
                                    onClick={() =>
                                      setMenuPicks((prev) => ({
                                        ...prev,
                                        [m.meal]: {
                                          ...prev[m.meal],
                                          [k]: active ? '' : it,
                                        },
                                      }))
                                    }
                                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] leading-none transition-all ${
                                      active
                                        ? 'bg-amber-400 border-amber-400 text-slate-900 font-semibold'
                                        : 'bg-white/5 border-white/15 text-white/80 hover:border-amber-300/60 hover:text-white'
                                    }`}
                                    data-testid={`tb-menu-${m.meal}-pick-${k}-${it.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}`}
                                    aria-pressed={active}
                                  >
                                    {active && <Check size={10} strokeWidth={3} />}
                                    <span>{it}</span>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}

                {/* Serving arrangement rules */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-5" data-testid="tb-menu-serving">
                  {SERVING_RULES.map((r) => (
                    <div key={r.threshold} className="rounded-2xl border border-white/10 bg-white/5 p-4">
                      <p className="text-[10px] uppercase tracking-widest font-bold text-amber-300/80 mb-1">
                        Serving · {r.threshold}
                      </p>
                      <p className="text-[12px] text-white/80 leading-snug">{r.style}</p>
                    </div>
                  ))}
                </div>

                {/* Beef / Seafood upgrade — toggle + dish picker */}
                <div
                  className={`rounded-2xl border transition-all ${
                    addBeefSeafood
                      ? 'border-amber-400 bg-amber-500/15'
                      : 'border-white/15 bg-white/5 hover:border-amber-300/50'
                  }`}
                  data-testid="tb-addon-beef"
                >
                  <label className="flex items-center justify-between gap-4 p-4 cursor-pointer">
                    <div className="flex items-center gap-3">
                      <Beef size={20} className="text-amber-300" />
                      <div>
                        <p className="font-semibold text-sm">Upgrade to Beef or Seafood</p>
                        <p className="text-xs text-white/70">Optional · pick 1 premium main from the list</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-bold whitespace-nowrap">+₱{BEEF_SEAFOOD_UPGRADE}/head</span>
                      <input
                        type="checkbox"
                        checked={addBeefSeafood}
                        onChange={(e) => {
                          setAddBeefSeafood(e.target.checked);
                          if (!e.target.checked) setBeefSeafoodPick('');
                        }}
                        className="w-5 h-5 accent-amber-500"
                        data-testid="tb-addon-beef-toggle"
                      />
                    </div>
                  </label>
                  {addBeefSeafood && (
                    <div className="px-4 pb-4" data-testid="tb-addon-beef-picker">
                      <div className="flex items-baseline justify-between mb-2 px-1">
                        <p className="text-[10px] uppercase tracking-[0.28em] font-bold text-amber-300/90">
                          {FULL_BOARD_MENU.beefSeafood.title}
                        </p>
                        <span className="text-[10px] uppercase tracking-widest text-amber-300/80 font-bold">
                          {beefSeafoodPick ? 'Picked' : FULL_BOARD_MENU.beefSeafood.kicker}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {FULL_BOARD_MENU.beefSeafood.items.map((it) => {
                          const active = beefSeafoodPick === it;
                          return (
                            <button
                              key={it}
                              type="button"
                              onClick={() => setBeefSeafoodPick(active ? '' : it)}
                              className={`px-3 py-1.5 rounded-full text-[11px] font-medium border transition-all ${
                                active
                                  ? 'bg-amber-400 border-amber-400 text-slate-900'
                                  : 'bg-white/5 border-white/15 text-white/80 hover:border-amber-300/60 hover:text-amber-200'
                              }`}
                              data-testid={`tb-beef-pick-${it.toLowerCase().replace(/\s+/g, '-')}`}
                            >
                              {it}
                            </button>
                          );
                        })}
                      </div>
                      {!beefSeafoodPick && (
                        <p className="text-[10px] text-amber-300/70 mt-2">
                          Tap a dish to lock it in — required when the upgrade is enabled.
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* 3. Operations */}
              <div className="rounded-3xl bg-white/5 backdrop-blur-xl border border-white/10 p-6 sm:p-7">
                <p className="text-[10px] uppercase tracking-widest font-bold text-amber-300 mb-3">
                  3. Operations
                </p>
                <p className="text-[11px] text-white/50 mb-4 leading-snug">
                  After-hours entertainment &amp; à la carte activities. Tap to add.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5" data-testid="tb-addons-grid">
                  {ADDONS.map((a) => {
                    const Icon = a.icon;
                    const active = selectedAddons.has(a.key);
                    const lineCost = a.perPax ? a.price * safePax : a.price;
                    return (
                      <button
                        key={a.key}
                        type="button"
                        onClick={() => toggleAddon(a.key)}
                        className={`text-left p-3.5 rounded-2xl border transition-all ${
                          active
                            ? 'border-amber-400 bg-amber-500/15 ring-1 ring-amber-400/40'
                            : 'border-white/15 bg-white/5 hover:border-amber-300/50'
                        }`}
                        data-testid={`tb-addon-${a.key}`}
                        aria-pressed={active}
                      >
                        <div className="flex items-start justify-between gap-2 mb-1.5">
                          <div className="flex items-center gap-2">
                            <Icon
                              size={16}
                              className={active ? 'text-amber-300' : 'text-white/70'}
                            />
                            <span className="text-sm font-semibold text-white leading-none">
                              {a.name}
                            </span>
                          </div>
                          <span
                            className={`w-4 h-4 rounded border shrink-0 grid place-items-center transition-colors ${
                              active
                                ? 'bg-amber-500 border-amber-500'
                                : 'border-white/30'
                            }`}
                            aria-hidden="true"
                          >
                            {active && <Check size={10} strokeWidth={4} className="text-white" />}
                          </span>
                        </div>
                        <div className="flex items-baseline gap-1.5 mb-1">
                          <span
                            className={`text-base font-bold ${
                              active ? 'text-amber-300' : 'text-white'
                            }`}
                          >
                            ₱{a.price.toLocaleString()}
                          </span>
                          <span className="text-[10px] text-white/50">{a.unit}</span>
                          {a.perPax && (
                            <span className="ml-auto text-[10px] text-amber-300/80 font-semibold">
                              = ₱{lineCost.toLocaleString()}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-white/60 leading-snug">{a.note}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 4. Island Tours Add-ons */}
              <div className="rounded-3xl bg-white/5 backdrop-blur-xl border border-white/10 p-6 sm:p-7" data-testid="tb-island-tours-section">
                <p className="text-[10px] uppercase tracking-widest font-bold text-amber-300 mb-3">
                  4. Island Tours Add-ons
                </p>
                <p className="text-[11px] text-white/60 mb-4 leading-snug">
                  Optional day-trips. Rates are inclusive of boat &amp; entrance where noted.
                </p>

                <div className="space-y-3">
                  {/* Hermana Menor Island */}
                  <label
                    className={`flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 p-4 rounded-2xl border cursor-pointer transition-all ${
                      includeHermana
                        ? 'border-amber-400 bg-amber-500/20'
                        : 'border-white/15 bg-white/5 hover:border-amber-300/50'
                    }`}
                    data-testid="tb-tour-hermana"
                  >
                    <div className="flex items-start gap-3">
                      <Sparkles size={20} className="text-amber-300 mt-0.5 shrink-0" />
                      <div>
                        <p className="font-semibold text-sm">Hermana Menor Island</p>
                        <p className="text-xs text-white/70 mt-0.5 leading-snug">
                          30-min boat ride from the resort ·{' '}
                          <span className="font-semibold text-amber-300">
                            ₱{HERMANA_PER_HEAD.toLocaleString()} / head
                          </span>{' '}
                          (min {HERMANA_MIN_PAX} pax). Inclusive of entrance fee &amp; boat ride.
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 self-end sm:self-auto">
                      <span
                        className="text-sm font-bold text-amber-300 tabular-nums"
                        data-testid="tb-hermana-cost"
                      >
                        {hermanaCost > 0 ? `₱${hermanaCost.toLocaleString()}` : '—'}
                      </span>
                      <input
                        type="checkbox"
                        checked={includeHermana}
                        onChange={(e) => setIncludeHermana(e.target.checked)}
                        className="w-5 h-5 accent-amber-500"
                      />
                    </div>
                  </label>
                  {includeHermana && safePax < HERMANA_MIN_PAX && (
                    <p className="text-[11px] text-rose-300/90 flex items-center gap-1.5 pl-1">
                      <Sparkles size={11} /> Requires min {HERMANA_MIN_PAX} pax — currently {safePax}.
                    </p>
                  )}
                  {hermanaEligible && (
                    <p className="text-[11px] text-amber-300/90 flex items-center gap-1.5 pl-1" data-testid="tb-hermana-breakdown">
                      <Sparkles size={11} /> {safePax} pax × ₱{HERMANA_PER_HEAD.toLocaleString()} = ₱{hermanaCost.toLocaleString()}
                    </p>
                  )}

                  {/* Potipot Island Boating Tour */}
                  <label
                    className={`flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 p-4 rounded-2xl border cursor-pointer transition-all ${
                      includePotipotBoat
                        ? 'border-amber-400 bg-amber-500/20'
                        : 'border-white/15 bg-white/5 hover:border-amber-300/50'
                    }`}
                    data-testid="tb-tour-potipot"
                  >
                    <div className="flex items-start gap-3">
                      <Sparkles size={20} className="text-amber-300 mt-0.5 shrink-0" />
                      <div>
                        <p className="font-semibold text-sm">Potipot Island Boating Tour</p>
                        <p className="text-xs text-white/70 mt-0.5 leading-snug">
                          <span className="font-semibold text-amber-300">
                            ₱{POTIPOT_BOAT_PRICE.toLocaleString()} per {POTIPOT_BOAT_CAPACITY}-person boat
                          </span>{' '}
                          · swimming nearby and snorkeling are possible.
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 self-end sm:self-auto">
                      <span
                        className="text-sm font-bold text-amber-300 tabular-nums"
                        data-testid="tb-potipot-boat-cost"
                      >
                        {potipotBoatCost > 0 ? `₱${potipotBoatCost.toLocaleString()}` : '—'}
                      </span>
                      <input
                        type="checkbox"
                        checked={includePotipotBoat}
                        onChange={(e) => setIncludePotipotBoat(e.target.checked)}
                        className="w-5 h-5 accent-amber-500"
                      />
                    </div>
                  </label>
                  {includePotipotBoat && potipotBoats > 0 && (
                    <p className="text-[11px] text-amber-300/90 flex items-center gap-1.5 pl-1" data-testid="tb-potipot-breakdown">
                      <Sparkles size={11} /> {potipotBoats} boat{potipotBoats > 1 ? 's' : ''} × ₱{POTIPOT_BOAT_PRICE.toLocaleString()} = ₱{potipotBoatCost.toLocaleString()} ({safePax} pax ÷ {POTIPOT_BOAT_CAPACITY} per boat, rounded up)
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Bottom bar — Itemized breakdown + Total + Checkout */}
            <div
              className="rounded-3xl bg-gradient-to-br from-white/10 to-white/5 backdrop-blur-xl border border-white/15 p-6 sm:p-7 shadow-2xl"
              data-testid="tb-summary"
            >
              {/* Itemized breakdown */}
              <div className="mb-5" data-testid="tb-breakdown">
                <p className="text-[10px] uppercase tracking-[0.3em] font-bold text-amber-300/90 mb-3">
                  Your breakdown
                </p>
                <ul className="space-y-2 text-sm">
                  <li className="flex items-baseline justify-between gap-3" data-testid="tb-line-package">
                    <span className="text-white/80 leading-snug">
                      {pkg.name} · {safePax} pax × ₱{perHead.toLocaleString()}
                      {!isFlat && <span className="text-white/50"> · {effectiveDayType}</span>}
                    </span>
                    <span className="font-stat text-white tabular-nums shrink-0">
                      ₱{subtotal.toLocaleString()}
                    </span>
                  </li>
                  {/* Chosen menu breakdown — shown when guest has picked lunch/dinner items */}
                  {(() => {
                    const catLabels = { vegetables: 'Vegetables', pork: 'Pork', chickenFish: 'Chicken / Fish', dessert: 'Dessert' };
                    const meals = [
                      { key: 'lunch',  label: 'Lunch',  count: mealCounts.lunch },
                      { key: 'dinner', label: 'Dinner', count: mealCounts.dinner },
                    ].filter((m) => m.count > 0);
                    const anyPick = meals.some((m) => Object.values(menuPicks[m.key] || {}).some(Boolean));
                    if (!anyPick) return null;
                    return (
                      <li className="pl-3 -mt-1" data-testid="tb-line-menu-picks">
                        <div className="rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 space-y-1.5">
                          <p className="text-[10px] uppercase tracking-[0.25em] font-semibold text-amber-300/80">
                            Chosen menu
                          </p>
                          {meals.map((m) => {
                            const picks = menuPicks[m.key] || {};
                            const chosen = Object.entries(picks).filter(([, v]) => v);
                            if (chosen.length === 0) return null;
                            return (
                              <div key={m.key} className="text-[11px] leading-relaxed" data-testid={`tb-line-menu-${m.key}`}>
                                <span className="text-white/60 font-semibold">{m.label}{m.count > 1 ? ` × ${m.count}` : ''}:</span>{' '}
                                <span className="text-white/80">
                                  {chosen.map(([k, v]) => `${catLabels[k] || k} — ${v}`).join(' · ')}
                                </span>
                              </div>
                            );
                          })}
                          {mealCounts.breakfast > 0 && (
                            <div className="text-[11px] leading-relaxed text-white/50" data-testid="tb-line-menu-breakfast">
                              <span className="font-semibold">Breakfast{mealCounts.breakfast > 1 ? ` × ${mealCounts.breakfast}` : ''}:</span>{' '}
                              Chef&apos;s daily rotation (c/o Potipot)
                            </div>
                          )}
                        </div>
                      </li>
                    );
                  })()}
                  {upgradeCost > 0 && (
                    <li className="flex items-baseline justify-between gap-3" data-testid="tb-line-beef">
                      <span className="text-white/80 leading-snug">
                        Beef or Seafood upgrade · {safePax} × ₱{BEEF_SEAFOOD_UPGRADE.toLocaleString()}
                        {beefSeafoodPick && <span className="block text-[10px] text-amber-300/80 mt-0.5">Choice: {beefSeafoodPick}</span>}
                      </span>
                      <span className="font-stat text-white tabular-nums shrink-0">
                        ₱{upgradeCost.toLocaleString()}
                      </span>
                    </li>
                  )}
                  {addonsLineItems.map((it) => (
                    <li key={it.key} className="flex items-baseline justify-between gap-3" data-testid={`tb-line-addon-${it.key}`}>
                      <span className="text-white/80 leading-snug">
                        {it.name}
                        {it.perPax && <span className="text-white/50"> · {safePax} × ₱{it.price.toLocaleString()}</span>}
                      </span>
                      <span className="font-stat text-white tabular-nums shrink-0">
                        ₱{it.cost.toLocaleString()}
                      </span>
                    </li>
                  ))}
                  {hermanaCost > 0 && (
                    <li className="flex items-baseline justify-between gap-3" data-testid="tb-line-hermana">
                      <span className="text-white/80 leading-snug">
                        Hermana Menor Island · {safePax} × ₱{HERMANA_PER_HEAD.toLocaleString()}
                      </span>
                      <span className="font-stat text-white tabular-nums shrink-0">
                        ₱{hermanaCost.toLocaleString()}
                      </span>
                    </li>
                  )}
                  {potipotBoatCost > 0 && (
                    <li className="flex items-baseline justify-between gap-3" data-testid="tb-line-potipot-boat">
                      <span className="text-white/80 leading-snug">
                        Potipot Island Boat Tour · {potipotBoats} × ₱{POTIPOT_BOAT_PRICE.toLocaleString()}
                      </span>
                      <span className="font-stat text-white tabular-nums shrink-0">
                        ₱{potipotBoatCost.toLocaleString()}
                      </span>
                    </li>
                  )}
                </ul>
              </div>

              <div className="flex items-center justify-between pb-4 mb-4 border-b border-white/10">
                <div>
                  <p className="text-[10px] uppercase tracking-[0.3em] font-bold text-amber-300 mb-1">
                    Total
                  </p>
                  <p className="text-[11px] text-white/50">
                    {pkg.name} · {isFlat ? 'Flat rate' : effectiveDayType} · {safePax} pax
                  </p>
                </div>
                <span
                  className="font-stat text-4xl sm:text-5xl tabular-nums text-amber-300"
                  data-testid="tb-line-total"
                >
                  ₱{total.toLocaleString()}
                </span>
              </div>

              {/* Additional notes — collapsible clickable panel */}
              <div className="mb-4" data-testid="tb-additional-wrap">
                <button
                  type="button"
                  onClick={() => setShowAdditional((v) => !v)}
                  className={`w-full flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left transition-all ${
                    showAdditional
                      ? 'border-amber-400/60 bg-amber-500/10'
                      : 'border-white/15 bg-white/5 hover:border-amber-300/50'
                  }`}
                  aria-expanded={showAdditional}
                  aria-controls="tb-additional-panel"
                  data-testid="tb-additional-toggle"
                >
                  <span className="flex items-center gap-2">
                    <Plus
                      size={14}
                      className={`text-amber-300 transition-transform ${showAdditional ? 'rotate-45' : ''}`}
                    />
                    <span className="text-[11px] uppercase tracking-[0.25em] font-bold text-amber-300">
                      Additional
                    </span>
                    <span className="text-[11px] text-white/60 hidden sm:inline">
                      · special requests, dietary notes, celebration details
                    </span>
                    {additionalNotes.trim() && (
                      <span className="ml-1 inline-flex items-center gap-1 rounded-full bg-amber-400/20 border border-amber-400/40 px-2 py-0.5 text-[10px] font-semibold text-amber-200">
                        <Check size={9} strokeWidth={3} /> Added
                      </span>
                    )}
                  </span>
                  <ChevronDown
                    size={14}
                    className={`text-white/60 transition-transform ${showAdditional ? 'rotate-180' : ''}`}
                  />
                </button>
                {showAdditional && (
                  <div
                    id="tb-additional-panel"
                    className="mt-2 rounded-xl border border-white/10 bg-white/5 p-3"
                    data-testid="tb-additional-panel"
                  >
                    <textarea
                      value={additionalNotes}
                      onChange={(e) => setAdditionalNotes(e.target.value.slice(0, 500))}
                      rows={4}
                      placeholder="e.g. Birthday setup for 30 pax, 2 guests with peanut allergy, arrival ETA 4pm, need extra parking for 3 vans…"
                      className="w-full bg-white/5 border border-white/15 rounded-lg px-3 py-2.5 text-sm text-white placeholder-white/40 focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-400/20 resize-y"
                      data-testid="tb-additional-notes"
                    />
                    <div className="mt-1.5 flex items-center justify-between text-[10px] text-white/50">
                      <span>Included with your booking summary emailed to the coordinator.</span>
                      <span className="tabular-nums">{additionalNotes.length}/500</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Terms & Conditions acceptance (required) */}
              <div className="mb-4 rounded-xl border border-amber-300/30 bg-white/5 px-3 py-3" data-testid="tb-terms-wrap">
                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={agreedToTerms}
                    onChange={(e) => setAgreedToTerms(e.target.checked)}
                    className="mt-0.5 w-4 h-4 rounded border-white/40 bg-white/10 text-amber-500 focus:ring-amber-400 accent-amber-500 cursor-pointer"
                    data-testid="tb-terms-checkbox"
                    required
                  />
                  <span className="text-[11px] leading-relaxed text-white/80">
                    I have read and accept the{' '}
                    <Link
                      to="/terms"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-semibold text-amber-300 underline underline-offset-2 hover:text-amber-200"
                      data-testid="tb-terms-link"
                    >
                      Terms &amp; Conditions
                    </Link>
                    {' '}(pet fee, cooking rules, pool attire, cancellation/rebooking policy).{' '}
                    <span className="text-white/50">Required to proceed.</span>
                  </span>
                </label>
              </div>

              {/* Checkout button */}
              <button
                type="submit"
                disabled={isProcessing || !agreedToTerms}
                className="w-full inline-flex items-center justify-center gap-2 px-6 py-4 rounded-full bg-gradient-to-b from-amber-400 via-amber-500 to-amber-600 text-white font-bold tracking-widest text-base shadow-[0_18px_45px_-8px_rgba(217,119,6,0.7)] hover:from-amber-300 hover:to-amber-500 transition-all disabled:opacity-70 disabled:cursor-not-allowed"
                data-testid="tb-checkout"
                style={{ fontFamily: '"Playfair Display", Georgia, serif' }}
              >
                {isProcessing ? (
                  <>
                    <Sparkles size={16} className="animate-spin" /> Processing…
                  </>
                ) : (
                  <>
                    <Lock size={16} /> CHECK OUT NOW <ArrowRight size={16} />
                  </>
                )}
              </button>

              <div className="mt-4 flex items-center gap-2 text-[11px] text-white/60 justify-center">
                <ShieldCheck size={12} className="text-amber-300" />
                <span>Reservation Specialist will contact you to confirm availability</span>
              </div>

              <Link
                to="/"
                className="mt-4 w-full inline-flex items-center justify-center gap-1.5 text-xs text-white/60 hover:text-white transition-colors"
                data-testid="tb-cancel"
              >
                <Trash2 size={12} /> Cancel &amp; return to landing
              </Link>
            </div>
          </form>
        </div>
      </section>

      {/* ================= END-OF-PAGE · 30% DOWNPAYMENT & BANK DEPOSIT ================= */}
      {!embedded && (
        <section
          className="relative py-16 sm:py-24 px-4 sm:px-8 border-t border-white/10 bg-slate-950/60 backdrop-blur"
          data-testid="tb-downpayment-section"
        >
          <div className="max-w-3xl mx-auto">
            <div className="text-center mb-8">
              <p className="text-[10px] uppercase tracking-[0.3em] font-bold text-amber-300 mb-3">
                Before you go
              </p>
              <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-light tracking-tight text-white leading-tight">
                Reservations &amp; <em className="italic font-fraunces text-amber-300">bank deposit</em>
              </h2>
              <p className="mt-4 text-sm text-white/70 max-w-xl mx-auto">
                For bookings &amp; reservations, or if you wish to discuss your vacation in detail, use the details below.
              </p>
            </div>
            <DownpaymentNotice total={total} tone="dark" testIdPrefix="tb-downpayment" />
          </div>
        </section>
      )}

      {!embedded && <Footer />}
    </div>
  );
};

export default TeamBuildingBookingPage;
