import React, { useState, useMemo, useEffect, useRef } from 'react';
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
  Coffee,
  CalendarDays,
  ArrowRight,
  Phone,
  ShieldCheck,
  Lock,
  Sparkles,
  Moon,
  Trash2,
  Wand2,
  Minus,
  Plus,
} from 'lucide-react';
import { ACCOMMODATIONS, ADDONS, BREAKFAST_PER_GUEST_PER_NIGHT, BASE_PAX_PER_UNIT } from '../lib/catalogs';
import { calculateAddonsBreakdown, serviceFee as calcServiceFee } from '../lib/pricing';

// User-provided team photo for full-bleed background
const BG_PHOTO =
  'https://customer-assets-7cd3h4nn.emergentagent.net/job_tropical-booking-1/artifacts/5wxzro2p_image.webp';

const CustomizedBookingCheckoutPage = () => {
  const [params] = useSearchParams();
  const navigate = useNavigate();

  const initialGuestsParam = parseInt(params.get('guests') || '', 10);
  const initialGuests = Number.isFinite(initialGuestsParam) && initialGuestsParam > 0 ? Math.min(30, initialGuestsParam) : 4;
  const isFamilyFlow = params.get('family') === '1';

  // Auto-pick the smallest accommodation that fits the pax (unless explicitly overridden via ?room=)
  const autoPickRoom = () => {
    if (initialGuests > 10) return 'beachfront'; // >10 → beachfront villa
    if (initialGuests > 4) return 'house';       // 5–10 → house only
    return 'rooms';                              // 1–4 → rooms
  };
  const initialRoom =
    params.get('room') && ACCOMMODATIONS[params.get('room')] ? params.get('room') : autoPickRoom();
  // Breakfast default = class default (rooms/house = ON, beachfront/attic/riverview = OFF).
  // URL param `?breakfast=true|false` can override.
  const bfParam = params.get('breakfast');
  const initialBreakfast =
    bfParam === 'true'  ? true  :
    bfParam === 'false' ? false :
    ACCOMMODATIONS[initialRoom].breakfastIncluded !== false;
  // Comma-separated pre-selected addon keys, e.g. ?addon=karaoke,bonfire
  const initialAddonKeys = (params.get('addon') || '')
    .split(',')
    .map((s) => s.trim())
    .filter((k) => ADDONS.some((a) => a.key === k));
  const initialUnits = Math.max(
    1,
    Math.ceil(initialGuests / ACCOMMODATIONS[initialRoom].capacity)
  );

  const [selectedRoom, setSelectedRoom] = useState(initialRoom);
  const [units, setUnits] = useState(initialUnits);
  const [nights, setNights] = useState(1);
  const [guests, setGuests] = useState(initialGuests);
  const [kids, setKids] = useState(isFamilyFlow ? 1 : 0);
  const [infants, setInfants] = useState(0);
  const [withBreakfast, setWithBreakfast] = useState(initialBreakfast);
  const [selectedAddons, setSelectedAddons] = useState(() => new Set(initialAddonKeys));
  const [contactName, setContactName] = useState('');
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [checkInDate, setCheckInDate] = useState('');
  const [notes, setNotes] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);

  const room = ACCOMMODATIONS[selectedRoom];

  // Guests are capped at 30 total (extra pax charge kicks in above room base capacity).
  const clampedGuests = Math.min(30, Math.max(1, guests));

  const toggleAddon = (key) => {
    setSelectedAddons((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const { subtotal, extraPax, extraPaxCost, breakfastCost, kidsCost, kidsBreakfast, addonsCost, addonsLineItems, serviceFee, total, kiddieSavings } = useMemo(() => {
    const sub = room.ratePerNight * units * nights;

    // Extra pax charge: base included pax = 2 per unit for EVERY class.
    // Beyond that, standards/deluxe/stone-house = ₱800/head/night,
    // attic 1/2 · riverview = ₱500/head/night.
    const baseCap = BASE_PAX_PER_UNIT * units;
    const extra = Math.max(0, clampedGuests - baseCap);
    const extraCost = extra * (room.extraPerHead || 0) * nights;

    // Adult breakfast — follows the class default (rooms/house = ON, beachfront = OFF)
    // unless the user explicitly toggled otherwise.
    const bfAdult = withBreakfast ? BREAKFAST_PER_GUEST_PER_NIGHT * clampedGuests * nights : 0;

    // Kids 10+ · ₱500/head/night with breakfast INCLUDED (always, regardless of adult toggle).
    const KIDS_10_PLUS_RATE = 500;
    const kCost = KIDS_10_PLUS_RATE * kids * nights;
    const kBreakfast = BREAKFAST_PER_GUEST_PER_NIGHT * kids * nights;

    // Infants (≤5 yrs) — FREE. No extra pax, no breakfast, no charge.

    const bf = bfAdult + kBreakfast;

    const items = [];
    let addonsTotal = 0;
    ADDONS.forEach((a) => {
      if (selectedAddons.has(a.key)) {
        // Adults pay full addon rate; kids 10+ pay full rate too; infants excluded.
        const cost = a.perPax ? a.price * (clampedGuests + kids) : a.price;
        items.push({ key: a.key, name: a.name, cost, perPax: a.perPax });
        addonsTotal += cost;
      }
    });

    const fee = Math.round((sub + extraCost + bf + kCost + addonsTotal) * 0.03);
    return {
      subtotal: sub,
      extraPax: extra,
      extraPaxCost: extraCost,
      breakfastCost: bfAdult,
      kidsCost: kCost,
      kidsBreakfast: kBreakfast,
      addonsCost: addonsTotal,
      addonsLineItems: items,
      serviceFee: fee,
      total: sub + extraCost + bf + kCost + addonsTotal + fee,
      kiddieSavings: 0,
    };
  }, [room.ratePerNight, room.extraPerHead, units, nights, withBreakfast, clampedGuests, selectedAddons, kids]);

  const handleCheckout = async (e) => {
    e.preventDefault();
    if (!contactName || !contactEmail || !contactPhone || !checkInDate) {
      toast.error('Please fill in all contact details.');
      return;
    }
    setIsProcessing(true);
    try {
      const API_URL = process.env.REACT_APP_BACKEND_URL;
      const description = `Customized — ${room.name} · ${units} ${room.unitLabel}${units > 1 ? 's' : ''} · ${nights} night${nights > 1 ? 's' : ''} · ${clampedGuests} pax`;
      const { data } = await axios.post(`${API_URL}/api/payments/quote-checkout`, {
        amount: total,
        currency: 'php',
        description,
        customer_email: contactEmail,
        origin_url: window.location.origin,
        metadata: {
          flow: 'customized',
          accommodation: selectedRoom,
          units: String(units),
          nights: String(nights),
          guests: String(clampedGuests),
          kids: String(kids),
          infants: String(infants),
          extra_pax: String(extraPax),
          extra_pax_cost_php: String(extraPaxCost),
          kiddie_savings_php: String(kiddieSavings),
          breakfast: withBreakfast ? '1' : '0',
          family_flow: isFamilyFlow ? '1' : '0',
          contact_name: contactName,
          contact_phone: contactPhone,
          check_in: checkInDate,
          notes: notes || '',
        },
      });
      window.location.href = data.checkout_url;
    } catch (err) {
      setIsProcessing(false);
      toast.error(err?.response?.data?.detail || 'Checkout failed. Please try again.');
    }
  };

  const RoomIcon = room.icon;

  return (
    <div
      className="min-h-screen bg-slate-950 text-white relative"
      data-testid="custom-booking-page"
    >
      {/* Full-page photo background */}
      <img src={BG_PHOTO} alt="" className="fixed inset-0 w-full h-full object-cover -z-10" />
      <div
        className="fixed inset-0 -z-10"
        style={{
          background:
            'linear-gradient(160deg, rgba(2,6,23,0.86) 0%, rgba(10,17,40,0.78) 45%, rgba(15,23,42,0.92) 100%)',
        }}
      />

      <Navigation />

      <section className="pt-28 sm:pt-32 pb-16 sm:pb-24 px-4">
        <div className="max-w-6xl mx-auto">
          {/* Header */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="mb-8 sm:mb-10"
          >
            <p
              className="text-[10px] sm:text-xs uppercase tracking-[0.3em] font-bold text-amber-300 mb-3 flex items-center gap-2"
              data-testid="cb-eyebrow"
            >
              <Wand2 size={12} strokeWidth={3} /> Customized Booking · Accommodation Only
            </p>
            <h1
              className="text-4xl sm:text-5xl lg:text-6xl font-light tracking-tighter leading-[1.05] mb-3"
              data-testid="cb-title"
              style={{ fontFamily: '"Cormorant Garamond", Georgia, serif' }}
            >
              Room-only reservation —{' '}
              <span
                className="italic bg-gradient-to-b from-amber-200 via-amber-400 to-amber-600 bg-clip-text text-transparent"
                style={{ fontFamily: 'Fraunces, Georgia, serif' }}
              >
                without the team-building program.
              </span>
            </h1>
            <p className="text-sm sm:text-base text-white/70 max-w-2xl">
              Pick your accommodation, nights, and breakfast preference. Live expense breakdown
              updates on the right — checkout when you&apos;re ready.
            </p>
          </motion.div>

          <form
            onSubmit={handleCheckout}
            className="grid lg:grid-cols-5 gap-6 lg:gap-8"
            data-testid="cb-form"
          >
            {/* LEFT — Selection */}
            <div className="lg:col-span-3 space-y-5">
              {/* Step 1 — Accommodation */}
              <div className="rounded-3xl bg-white/5 backdrop-blur-xl border border-white/10 p-6 sm:p-7">
                <p className="text-[10px] uppercase tracking-widest font-bold text-amber-300 mb-3">
                  1. Choose your accommodation
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {Object.values(ACCOMMODATIONS).map((opt) => {
                    const Icon = opt.icon;
                    const active = selectedRoom === opt.key;
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => {
                          setSelectedRoom(opt.key);
                          // Auto-flip breakfast default when class changes:
                          // rooms/house = ON (breakfast included), beachfront = OFF (room only).
                          setWithBreakfast(opt.breakfastIncluded !== false);
                          // Guests are only clamped by max 30, not by room capacity
                          // (base included = 2 pax, extra pax billed per head).
                          setGuests((g) => Math.min(Math.max(g, 1), 30));
                        }}
                        className={`text-left p-4 rounded-2xl border transition-all ${
                          active
                            ? 'border-amber-400 bg-amber-500/20 ring-2 ring-amber-400/40'
                            : 'border-white/15 bg-white/5 hover:border-amber-300/50'
                        }`}
                        data-testid={`cb-room-${opt.key}`}
                      >
                        <div className="flex items-center gap-2 mb-2">
                          <Icon
                            size={16}
                            className={active ? 'text-amber-300' : 'text-white/70'}
                          />
                          <span
                            className={`text-[10px] uppercase tracking-widest font-bold ${
                              active ? 'text-amber-300' : 'text-white/60'
                            }`}
                          >
                            Up to {opt.capacity} pax
                          </span>
                        </div>
                        <p className="text-sm font-semibold">{opt.name}</p>
                        <p className="text-xs text-white/70 mt-1">
                          ₱{opt.ratePerNight.toLocaleString()} / night
                        </p>
                        <p className="text-[11px] text-white/50 mt-0.5 leading-snug">{opt.tag}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Step 2 — Units, nights, guests */}
              <div className="rounded-3xl bg-white/5 backdrop-blur-xl border border-white/10 p-6 sm:p-7">
                <p className="text-[10px] uppercase tracking-widest font-bold text-amber-300 mb-4">
                  2. Stay &amp; group details
                </p>

                <div className="grid grid-cols-3 gap-3 mb-5">
                  {/* Units */}
                  <div>
                    <label className="text-[10px] uppercase tracking-widest text-white/60 font-semibold mb-2 block">
                      {room.unitLabel === 'room' ? 'Rooms' : 'Houses'}
                    </label>
                    <div className="flex items-center gap-1 rounded-xl bg-white/5 border border-white/15 p-1">
                      <button
                        type="button"
                        onClick={() => setUnits((u) => Math.max(1, u - 1))}
                        className="w-8 h-8 rounded-lg grid place-items-center text-white/70 hover:bg-white/10 hover:text-white transition-colors"
                        data-testid="cb-units-minus"
                        aria-label="Decrease units"
                      >
                        <Minus size={14} />
                      </button>
                      <span
                        className="flex-1 text-center text-lg font-semibold tabular-nums"
                        data-testid="cb-units"
                      >
                        {units}
                      </span>
                      <button
                        type="button"
                        onClick={() => setUnits((u) => Math.min(10, u + 1))}
                        className="w-8 h-8 rounded-lg grid place-items-center text-white/70 hover:bg-white/10 hover:text-white transition-colors"
                        data-testid="cb-units-plus"
                        aria-label="Increase units"
                      >
                        <Plus size={14} />
                      </button>
                    </div>
                  </div>

                  {/* Nights */}
                  <div>
                    <label className="text-[10px] uppercase tracking-widest text-white/60 font-semibold mb-2 block">
                      Nights
                    </label>
                    <div className="flex items-center gap-1 rounded-xl bg-white/5 border border-white/15 p-1">
                      <button
                        type="button"
                        onClick={() => setNights((n) => Math.max(1, n - 1))}
                        className="w-8 h-8 rounded-lg grid place-items-center text-white/70 hover:bg-white/10 hover:text-white transition-colors"
                        data-testid="cb-nights-minus"
                        aria-label="Decrease nights"
                      >
                        <Minus size={14} />
                      </button>
                      <span
                        className="flex-1 text-center text-lg font-semibold tabular-nums"
                        data-testid="cb-nights"
                      >
                        {nights}
                      </span>
                      <button
                        type="button"
                        onClick={() => setNights((n) => Math.min(14, n + 1))}
                        className="w-8 h-8 rounded-lg grid place-items-center text-white/70 hover:bg-white/10 hover:text-white transition-colors"
                        data-testid="cb-nights-plus"
                        aria-label="Increase nights"
                      >
                        <Plus size={14} />
                      </button>
                    </div>
                  </div>

                  {/* Guests */}
                  <div>
                    <label className="text-[10px] uppercase tracking-widest text-white/60 font-semibold mb-2 block">
                      Adults
                    </label>
                    <div className="flex items-center gap-1 rounded-xl bg-white/5 border border-white/15 p-1">
                      <button
                        type="button"
                        onClick={() => setGuests((g) => Math.max(1, g - 1))}
                        className="w-8 h-8 rounded-lg grid place-items-center text-white/70 hover:bg-white/10 hover:text-white transition-colors"
                        data-testid="cb-guests-minus"
                        aria-label="Decrease guests"
                      >
                        <Minus size={14} />
                      </button>
                      <span
                        className="flex-1 text-center text-lg font-semibold tabular-nums"
                        data-testid="cb-guests"
                      >
                        {clampedGuests}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setGuests((g) => Math.min(30, g + 1))
                        }
                        className="w-8 h-8 rounded-lg grid place-items-center text-white/70 hover:bg-white/10 hover:text-white transition-colors"
                        data-testid="cb-guests-plus"
                        aria-label="Increase guests"
                      >
                        <Plus size={14} />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Kids + Infants steppers (family flow) */}
                <div className="mt-4 grid grid-cols-2 gap-4" data-testid="cb-family-steppers">
                  <div>
                    <label className="text-[10px] uppercase tracking-widest text-white/60 font-semibold mb-2 flex items-center gap-1.5">
                      Kids <span className="normal-case text-amber-300/80 font-normal">10+ yrs · ₱500/head + breakfast</span>
                    </label>
                    <div className="flex items-center gap-1 rounded-xl bg-white/5 border border-white/15 p-1">
                      <button
                        type="button"
                        onClick={() => setKids((k) => Math.max(0, k - 1))}
                        className="w-8 h-8 rounded-lg grid place-items-center text-white/70 hover:bg-white/10 hover:text-white transition-colors"
                        data-testid="cb-kids-minus"
                        aria-label="Decrease kids"
                      >
                        <Minus size={14} />
                      </button>
                      <span className="flex-1 text-center text-lg font-semibold tabular-nums" data-testid="cb-kids">
                        {kids}
                      </span>
                      <button
                        type="button"
                        onClick={() => setKids((k) => Math.min(12, k + 1))}
                        className="w-8 h-8 rounded-lg grid place-items-center text-white/70 hover:bg-white/10 hover:text-white transition-colors"
                        data-testid="cb-kids-plus"
                        aria-label="Increase kids"
                      >
                        <Plus size={14} />
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className="text-[10px] uppercase tracking-widest text-white/60 font-semibold mb-2 flex items-center gap-1.5">
                      Kids <span className="normal-case text-emerald-300/80 font-normal">≤ 5 yrs · FREE (no breakfast)</span>
                    </label>
                    <div className="flex items-center gap-1 rounded-xl bg-white/5 border border-white/15 p-1">
                      <button
                        type="button"
                        onClick={() => setInfants((i) => Math.max(0, i - 1))}
                        className="w-8 h-8 rounded-lg grid place-items-center text-white/70 hover:bg-white/10 hover:text-white transition-colors"
                        data-testid="cb-infants-minus"
                        aria-label="Decrease free kids"
                      >
                        <Minus size={14} />
                      </button>
                      <span className="flex-1 text-center text-lg font-semibold tabular-nums" data-testid="cb-infants">
                        {infants}
                      </span>
                      <button
                        type="button"
                        onClick={() => setInfants((i) => Math.min(6, i + 1))}
                        className="w-8 h-8 rounded-lg grid place-items-center text-white/70 hover:bg-white/10 hover:text-white transition-colors"
                        data-testid="cb-infants-plus"
                        aria-label="Increase free kids"
                      >
                        <Plus size={14} />
                      </button>
                    </div>
                  </div>
                </div>

                <p className="text-[11px] text-white/50 leading-relaxed flex items-start gap-1.5">
                  <RoomIcon size={11} className="text-amber-300 mt-0.5 shrink-0" />
                  <span>
                    Base capacity: <span className="text-amber-300 font-semibold">{BASE_PAX_PER_UNIT * units} guests</span>{' '}
                    ({BASE_PAX_PER_UNIT} pax × {units} {units === 1 ? room.unitLabel : `${room.unitLabel}s`}) · pax up to{' '}
                    <span className="text-amber-300 font-semibold">30 max</span>.
                    Beyond base cap:{' '}
                    <span className="text-amber-300 font-semibold">
                      ₱{room.extraPerHead.toLocaleString()}/head/night
                    </span>
                    {room.extraPerHead === 500 && ' (Attic / Riverview rate — no breakfast)'}
                    {room.extraPerHead === 800 && ' (Standards / Deluxe / Stone House — includes breakfast)'}
                    .
                  </span>
                </p>
              </div>

              {/* Step 3 — Breakfast */}
              <div className="rounded-3xl bg-white/5 backdrop-blur-xl border border-white/10 p-6 sm:p-7">
                <p className="text-[10px] uppercase tracking-widest font-bold text-amber-300 mb-3">
                  3. Breakfast preference
                </p>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setWithBreakfast(true)}
                    className={`p-4 rounded-2xl border text-left transition-all ${
                      withBreakfast
                        ? 'border-amber-400 bg-amber-500/20 ring-2 ring-amber-400/40'
                        : 'border-white/15 bg-white/5 hover:border-amber-300/50'
                    }`}
                    data-testid="cb-breakfast-with"
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <Coffee
                        size={16}
                        className={withBreakfast ? 'text-amber-300' : 'text-white/70'}
                      />
                      <span className="text-sm font-semibold">With Breakfast</span>
                    </div>
                    <p className="text-[11px] text-white/60 leading-snug">
                      +₱{BREAKFAST_PER_GUEST_PER_NIGHT}/guest/night · Filipino breakfast served each
                      morning.
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => setWithBreakfast(false)}
                    className={`p-4 rounded-2xl border text-left transition-all ${
                      !withBreakfast
                        ? 'border-white/40 bg-white/10 ring-2 ring-white/20'
                        : 'border-white/15 bg-white/5 hover:border-amber-300/50'
                    }`}
                    data-testid="cb-breakfast-without"
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <Moon size={16} className="text-white/70" />
                      <span className="text-sm font-semibold">Room Only</span>
                    </div>
                    <p className="text-[11px] text-white/60 leading-snug">
                      No meals included. Ideal for guests planning to dine offsite.
                    </p>
                  </button>
                </div>
              </div>

              {/* Step 4 — After-hours activities & entertainment */}
              <div className="rounded-3xl bg-white/5 backdrop-blur-xl border border-white/10 p-6 sm:p-7">
                <div className="flex items-baseline justify-between mb-3">
                  <p className="text-[10px] uppercase tracking-widest font-bold text-amber-300">
                    4. Activities &amp; entertainment (optional)
                  </p>
                  <p className="text-[10px] uppercase tracking-widest text-white/40">
                    Tap to add
                  </p>
                </div>
                <p className="text-[11px] text-white/60 mb-4 leading-snug">
                  À la carte — mix &amp; match. Prices are per session unless labeled per-guest.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5" data-testid="cb-addons-grid">
                  {ADDONS.map((a) => {
                    const Icon = a.icon;
                    const active = selectedAddons.has(a.key);
                    const lineCost = a.perPax ? a.price * clampedGuests : a.price;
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
                        data-testid={`cb-addon-${a.key}`}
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

                {selectedAddons.size > 0 && (
                  <p className="mt-3 text-[11px] text-amber-300/90 flex items-center gap-1.5">
                    <Sparkles size={11} />
                    {selectedAddons.size} activit{selectedAddons.size > 1 ? 'ies' : 'y'} selected —
                    added to your expense total on the right.
                  </p>
                )}
              </div>

              {/* Step 5 — Contact + date */}
              <div className="rounded-3xl bg-white/5 backdrop-blur-xl border border-white/10 p-6 sm:p-7">
                <p className="text-[10px] uppercase tracking-widest font-bold text-amber-300 mb-3">
                  5. Contact &amp; check-in
                </p>
                <div className="grid sm:grid-cols-2 gap-3">
                  <label className="text-sm">
                    <span className="text-xs text-white/70 mb-1 block">Full name</span>
                    <input
                      type="text"
                      value={contactName}
                      onChange={(e) => setContactName(e.target.value)}
                      required
                      className="w-full bg-white/5 border border-white/15 rounded-xl px-4 py-3 text-white focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-400/20"
                      data-testid="cb-name"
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
                      data-testid="cb-date"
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
                      data-testid="cb-email"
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
                      data-testid="cb-phone"
                    />
                  </label>
                  <label className="text-sm sm:col-span-2">
                    <span className="text-xs text-white/70 mb-1 block">Special requests (optional)</span>
                    <textarea
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      rows={3}
                      placeholder="Anniversary setup, dietary restrictions, early check-in, etc."
                      className="w-full bg-white/5 border border-white/15 rounded-xl px-4 py-3 text-white focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-400/20 resize-none"
                      data-testid="cb-notes"
                    />
                  </label>
                </div>
              </div>
            </div>

            {/* RIGHT — Expense summary + Checkout */}
            <div className="lg:col-span-2">
              <div
                className="lg:sticky lg:top-24 rounded-3xl bg-gradient-to-br from-white/10 to-white/5 backdrop-blur-xl border border-white/15 p-6 sm:p-7 shadow-2xl"
                data-testid="cb-summary"
              >
                <p className="text-[10px] uppercase tracking-[0.3em] font-bold text-amber-300 mb-4">
                  Expense Summary
                </p>

                <div className="pb-4 border-b border-white/10 mb-4">
                  <p className="text-xs text-white/60 mb-1">Accommodation</p>
                  <p
                    className="text-lg font-semibold"
                    data-testid="cb-summary-room"
                    style={{ fontFamily: '"Cormorant Garamond", Georgia, serif' }}
                  >
                    {room.name}
                  </p>
                  <p className="text-xs text-amber-300 mt-0.5">
                    {units} {units === 1 ? room.unitLabel : `${room.unitLabel}s`} · {nights}{' '}
                    {nights === 1 ? 'night' : 'nights'} · {clampedGuests} adults
                    {kids > 0 && ` · ${kids} kids`}
                    {infants > 0 && ` · ${infants} infants`}
                  </p>
                </div>

                <div className="space-y-3 text-sm mb-4">
                  <div className="flex justify-between">
                    <span className="text-white/70">
                      {room.name} × {units} × {nights}n
                    </span>
                    <span className="font-semibold" data-testid="cb-line-subtotal">
                      ₱{subtotal.toLocaleString()}
                    </span>
                  </div>
                  <div className="text-[11px] text-white/50 -mt-2">
                    ₱{room.ratePerNight.toLocaleString()}/night × {units} × {nights}
                  </div>

                  {extraPax > 0 && (
                    <div data-testid="cb-line-extra-pax">
                      <div className="flex justify-between">
                        <span className="text-white/70">
                          Extra pax × {extraPax} × {nights}n
                        </span>
                        <span className="font-semibold">₱{extraPaxCost.toLocaleString()}</span>
                      </div>
                      <div className="text-[11px] text-white/50 -mt-1">
                        ₱{room.extraPerHead.toLocaleString()}/head/night · beyond base cap of{' '}
                        {BASE_PAX_PER_UNIT * units}
                        {room.extraPerHead === 500 && ' · Attic/Riverview rate'}
                      </div>
                    </div>
                  )}

                  {withBreakfast && (
                    <div className="flex justify-between" data-testid="cb-line-breakfast">
                      <span className="text-white/70">
                        Breakfast × {clampedGuests} × {nights}n
                      </span>
                      <span className="font-semibold">₱{breakfastCost.toLocaleString()}</span>
                    </div>
                  )}

                  {kids > 0 && (
                    <>
                      <div className="flex justify-between" data-testid="cb-line-kids-charge">
                        <span className="text-white/70">
                          Kids 10+ × {kids} × {nights}n <span className="text-white/40">(₱500/head)</span>
                        </span>
                        <span className="font-semibold">₱{kidsCost.toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between" data-testid="cb-line-kids-breakfast">
                        <span className="text-white/70">
                          Kids breakfast × {kids} × {nights}n <span className="text-white/40">(included)</span>
                        </span>
                        <span className="font-semibold">₱{kidsBreakfast.toLocaleString()}</span>
                      </div>
                    </>
                  )}

                  {(kids > 0 || infants > 0) && (
                    <div className="pt-2 border-t border-white/10 space-y-1.5" data-testid="cb-kiddie-lines">
                      {kids > 0 && (
                        <div className="flex justify-between text-[12px]">
                          <span className="text-amber-300/90">Kids 10+ · {kids}</span>
                          <span className="text-amber-300 font-semibold">₱500 + breakfast</span>
                        </div>
                      )}
                      {infants > 0 && (
                        <div className="flex justify-between text-[12px]">
                          <span className="text-emerald-300/90">Kids ≤5 · {infants}</span>
                          <span className="text-emerald-300 font-semibold">FREE (no breakfast)</span>
                        </div>
                      )}
                    </div>
                  )}

                  {addonsLineItems.length > 0 && (
                    <div className="pt-2 border-t border-white/10 space-y-2" data-testid="cb-line-addons">
                      <p className="text-[10px] uppercase tracking-widest font-bold text-amber-300">
                        Activities
                      </p>
                      {addonsLineItems.map((it) => (
                        <div key={it.key} className="flex justify-between">
                          <span className="text-white/70">
                            {it.name}
                            {it.perPax && <span className="text-white/40"> × {clampedGuests}</span>}
                          </span>
                          <span className="font-semibold">₱{it.cost.toLocaleString()}</span>
                        </div>
                      ))}
                      <div className="flex justify-between text-[11px] text-amber-300/90 pt-1">
                        <span>Activities subtotal</span>
                        <span className="font-bold">₱{addonsCost.toLocaleString()}</span>
                      </div>
                    </div>
                  )}

                  <div className="flex justify-between">
                    <span className="text-white/70">Service fee (3%)</span>
                    <span className="font-semibold">₱{serviceFee.toLocaleString()}</span>
                  </div>
                </div>

                <div className="pt-4 border-t border-white/10 mb-5">
                  <div className="flex items-baseline justify-between">
                    <span className="text-xs text-white/60 uppercase tracking-widest font-bold">
                      Total
                    </span>
                    <span
                      className="text-3xl sm:text-4xl font-light bg-gradient-to-b from-amber-200 via-amber-400 to-amber-600 bg-clip-text text-transparent"
                      data-testid="cb-total"
                      style={{ fontFamily: '"Cormorant Garamond", Georgia, serif' }}
                    >
                      ₱{total.toLocaleString()}
                    </span>
                  </div>
                  <p className="text-[10px] text-white/50 mt-1">
                    Estimated · Final quote confirmed by coordinator.
                  </p>
                </div>

                {/* Processing lead-time notice */}
                <div className="mb-3 rounded-lg border border-amber-300/30 bg-amber-300/10 px-3 py-2.5 text-[11px] leading-relaxed text-amber-100" data-testid="cb-lead-time-notice">
                  <span className="font-bold uppercase tracking-widest text-amber-300">Please note:</span> Our Reservation Specialist will contact you upon receipt of your quotation request to check room availability and assist you with your reservation.
                </div>

                {/* Terms & Conditions acceptance (required) */}
                <div className="mb-3 rounded-xl border border-amber-300/30 bg-white/5 px-3 py-3" data-testid="cb-terms-wrap">
                  <label className="flex items-start gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={agreedToTerms}
                      onChange={(e) => setAgreedToTerms(e.target.checked)}
                      className="mt-0.5 w-4 h-4 rounded border-white/40 bg-white/10 text-amber-500 focus:ring-amber-400 accent-amber-500 cursor-pointer"
                      data-testid="cb-terms-checkbox"
                      required
                    />
                    <span className="text-[11px] leading-relaxed text-white/80">
                      I have read and accept the{' '}
                      <Link
                        to="/terms"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-semibold text-amber-300 underline underline-offset-2 hover:text-amber-200"
                        data-testid="cb-terms-link"
                      >
                        Terms &amp; Conditions
                      </Link>
                      {' '}(pet fee, cooking rules, pool attire, cancellation/rebooking policy).{' '}
                      <span className="text-white/50">Required to proceed.</span>
                    </span>
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={isProcessing || !agreedToTerms}
                  className="w-full inline-flex items-center justify-center gap-2 px-6 py-4 rounded-full bg-gradient-to-b from-amber-400 via-amber-500 to-amber-600 text-white font-bold tracking-widest text-base shadow-[0_18px_45px_-8px_rgba(217,119,6,0.7)] hover:from-amber-300 hover:to-amber-500 transition-all disabled:opacity-70 disabled:cursor-not-allowed"
                  data-testid="cb-checkout"
                  style={{ fontFamily: '"Cormorant Garamond", Georgia, serif' }}
                >
                  {isProcessing ? (
                    <>
                      <Sparkles size={16} className="animate-spin" /> Processing…
                    </>
                  ) : (
                    <>
                      <Lock size={16} /> RESERVE NOW <ArrowRight size={16} />
                    </>
                  )}
                </button>

                <div className="mt-4 flex items-center gap-2 text-[11px] text-white/60 justify-center">
                  <ShieldCheck size={12} className="text-amber-300" />
                  <span>Reservation Specialist will contact you to confirm availability</span>
                </div>

                <div className="mt-5 pt-5 border-t border-white/10 text-[11px] text-white/60">
                  <p className="mb-1 font-semibold text-white/80">Inclusions:</p>
                  <ul className="space-y-1">
                    {room.inclusions.map((line, i) => (
                      <li key={i} className="flex items-start gap-1.5">
                        <Check
                          size={11}
                          strokeWidth={3}
                          className="text-amber-300 flex-shrink-0 mt-0.5"
                        />
                        <span>{line}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-4 pt-4 border-t border-white/10 flex items-center justify-between text-[11px] text-white/60">
                  <span className="flex items-center gap-1">
                    <Users size={11} /> {clampedGuests}/30 pax · base cap {BASE_PAX_PER_UNIT * units}
                  </span>
                  <span className="flex items-center gap-1">
                    <Moon size={11} className="text-amber-300" /> Overnight
                  </span>
                </div>

                <Link
                  to="/"
                  className="mt-4 w-full inline-flex items-center justify-center gap-1.5 text-xs text-white/60 hover:text-white transition-colors"
                  data-testid="cb-cancel"
                >
                  <Trash2 size={12} /> Cancel &amp; return to landing
                </Link>
              </div>
            </div>
          </form>
        </div>
      </section>

      {/* ================= END-OF-PAGE · 30% DOWNPAYMENT & BANK DEPOSIT ================= */}
      <section
        className="relative py-16 sm:py-24 px-4 sm:px-8 border-t border-white/10 bg-slate-950/60 backdrop-blur"
        data-testid="cb-downpayment-section"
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
          <DownpaymentNotice total={total} tone="dark" testIdPrefix="cb-downpayment" />
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default CustomizedBookingCheckoutPage;
