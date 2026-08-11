import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';
import Navigation from '../components/Navigation';
import Footer from '../components/Footer';
import DownpaymentNotice from '../components/DownpaymentNotice';
import { Calendar, Users, Mail, Phone, User, MessageSquare, Tag, Sparkles, Check, AlertTriangle, Coffee, Anchor, BedDouble, Car, Heart, Mic, Flame, HandHeart, Building2, Wine, Music, Disc3 } from 'lucide-react';

// Add-on catalog — matches backend ADD_ON_CATALOG in server.py
// category: 'stay' = stay-related extras (breakfast, transport, etc.)
//           'activity' = optional activities & entertainment (à la carte)
// perNight: price × nights × guests
// perGuest: price × guests (one-time)
// (neither flag) = flat one-time price
const ADD_ONS = [
  // ---- Stay extras ----
  { key: 'breakfast',      category: 'stay', label: 'Daily Breakfast',        description: 'Fresh Filipino breakfast for every guest, every morning of your stay.', price: 350,  perNight: true, icon: Coffee },
  { key: 'island_tour',    category: 'stay', label: 'Potipot Island Boat Tour', description: 'Round-trip boat transfer + environmental fees to Potipot Island.',      price: 1500, perNight: false, icon: Anchor },
  { key: 'extra_bed',      category: 'stay', label: 'Extra Bed',              description: 'Additional bed or mattress for your room.',                                 price: 500,  perNight: false, icon: BedDouble },
  // ---- Activities & entertainment ----
  { key: 'karaoke',        category: 'activity', label: 'Karaoke',            description: 'All-night singing setup for the group.',                                     price: 1500,  perNight: false, icon: Mic },
  { key: 'bonfire',        category: 'activity', label: 'Bonfire',            description: 'Beachside bonfire per session.',                                             price: 1000,  perNight: false, icon: Flame },
  { key: 'massage',        category: 'activity', label: 'Full Body Massage',  description: 'External therapist (not on-site). Priced per head.',                          price: 700,   perGuest: true,  icon: HandHeart, unitLabel: '/ head' },
  { key: 'manicure',       category: 'activity', label: 'Manicure',           description: 'External therapist (not on-site). Per set, per guest.',                       price: 100,   perGuest: true,  icon: Sparkles },
  { key: 'pedicure',       category: 'activity', label: 'Pedicure',           description: 'External therapist (not on-site). Per set, per guest.',                       price: 100,   perGuest: true,  icon: Sparkles },
  { key: 'conference',     category: 'activity', label: 'Conference Room',    description: '8-hour use · complete facilities · free-flow coffee.',                       price: 8000,  perNight: false, icon: Building2 },
  { key: 'mobile_bar',     category: 'activity', label: 'Mobile Bar',         description: 'Unli shots for 4 hours. Priced per guest.',                                  price: 250,   perGuest: true, icon: Wine },
  { key: 'live_band',      category: 'activity', label: 'Live Band',          description: '8:30 PM – 1:00 AM full set.',                                                price: 17500, perNight: false, icon: Music },
  { key: 'dj',             category: 'activity', label: 'DJ',                 description: '2 hours · full lights & sound rig.',                                         price: 12000, perNight: false, icon: Disc3 },
  { key: 'fire_dancing',   category: 'activity', label: 'Fire Dancing',       description: '2 sets · choreographed by pros.',                                            price: 12000, perNight: false, icon: Flame },
];

// Available promo codes - keep in sync with backend
const PROMO_CODES = {
  WELCOME10: {
    label: 'Welcome Discount',
    description: '10% off — first-time booking',
    rate: 0.10,
    eligible: () => true,
  },
  STAY3: {
    label: 'Extended Stay Bonus',
    description: '20% off for stays of 3+ nights',
    rate: 0.20,
    eligible: ({ nights }) => nights >= 3,
  },
  FAMILY15: {
    label: 'Family Package',
    description: '15% off for groups of 4+ guests',
    rate: 0.15,
    eligible: ({ guests }) => guests >= 4,
  },
  EARLY20: {
    label: 'Early Bird Special',
    description: '20% off when you book 3+ days ahead',
    rate: 0.20,
    eligible: ({ daysAhead }) => daysAhead >= 3,
  },
};

const BookingPage = () => {
  const { roomId } = useParams();
  const navigate = useNavigate();
  const [room, setRoom] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [manualCode, setManualCode] = useState('');
  const [selectedCode, setSelectedCode] = useState('');
  const [blockedDates, setBlockedDates] = useState([]);
  const API_URL = process.env.REACT_APP_BACKEND_URL;
  const resolveImg = (src) => (src?.startsWith('http') ? src : `${API_URL}${src}`);

  const [formData, setFormData] = useState({
    check_in: '',
    check_out: '',
    guests: 2,
    guest_name: '',
    guest_email: '',
    guest_phone: '',
    special_requests: '',
    add_ons: [],
  });

  useEffect(() => {
    axios
      .get(`${API_URL}/api/rooms/${roomId}`)
      .then(({ data }) => setRoom(data))
      .catch(() => {
        toast.error('Room not found');
        navigate('/rooms');
      })
      .finally(() => setLoading(false));
    // Fetch already-booked dates so we can warn on conflicts
    axios
      .get(`${API_URL}/api/rooms/${roomId}/availability`)
      .then(({ data }) => setBlockedDates(data.blocked_dates || []))
      .catch(() => setBlockedDates([]));
  }, [roomId, API_URL, navigate]);

  // Check if the currently selected date range overlaps any blocked dates
  const conflictDates = useMemo(() => {
    if (!formData.check_in || !formData.check_out || blockedDates.length === 0) return [];
    const ci = new Date(formData.check_in);
    const co = new Date(formData.check_out);
    const set = new Set(blockedDates);
    const hits = [];
    for (let d = new Date(ci); d < co; d.setDate(d.getDate() + 1)) {
      const s = d.toISOString().split('T')[0];
      if (set.has(s)) hits.push(s);
    }
    return hits;
  }, [formData.check_in, formData.check_out, blockedDates]);

  // Extra-pax rule is always available (independent of dates) so the picker
  // reflects the correct chip + nightly add-on preview from the moment the
  // page loads. Pricing math for nights uses this rule inside the useMemo.
  const extraPaxRule = useMemo(() => {
    if (!room) return null;
    const PREMIUM_TIER = new Set([
      'room_beachfront_attic_suite',
      'room_riverside_attic',
      'room_riverside_suite',
    ]);
    return PREMIUM_TIER.has(room.room_id)
      ? { fee: 500, breakfast: false, label: '+₱500 / extra pax · no breakfast' }
      : { fee: 800, breakfast: true,  label: '+₱800 / extra pax · breakfast included' };
  }, [room]);

  // Whenever the room loads (or changes), auto-seed the guest count to the
  // room's natural base capacity — 2 pax for small/mid rooms, room.capacity
  // for very-large group rooms (≥10 pax like Attic 1, Attic 2 3F, Riverview
  // Villa Suite). Users can still adjust with the +/− stepper.
  useEffect(() => {
    if (!room) return;
    const autoBase = (room.capacity || 2) >= 10 ? room.capacity : 2;
    const baseCap = room.base_pax || autoBase;
    setFormData((prev) => (prev.guests === 2 || prev.guests < baseCap ? { ...prev, guests: baseCap } : prev));
  }, [room?.room_id]);

  const { nights, subtotal, addOnTotal, daysAhead, extraPax, extraPaxCost } = useMemo(() => {
    if (!formData.check_in || !formData.check_out || !room) {
      return { nights: 0, subtotal: 0, addOnTotal: 0, daysAhead: 0, extraPax: 0, extraPaxCost: 0 };
    }
    const checkIn = new Date(formData.check_in);
    const checkOut = new Date(formData.check_out);
    const n = Math.ceil((checkOut - checkIn) / (1000 * 60 * 60 * 24));
    const ahead = Math.ceil((checkIn - new Date()) / (1000 * 60 * 60 * 24));
    const roomSub = n * room.price_per_night;

    // Base occupancy: room.base_pax when explicitly set (e.g. WSH Villa Suite
    // = 7), else room.capacity for very-large group rooms (≥10 pax), else 2.
    const autoBase = (room.capacity || 2) >= 10 ? room.capacity : 2;
    const baseCap = room.base_pax || autoBase;
    const xPax = Math.max(0, (formData.guests || 0) - baseCap);
    const xCost = xPax * (extraPaxRule?.fee || 0) * n;

    // Sum add-ons for the current selection
    const aoTotal = (formData.add_ons || []).reduce((sum, key) => {
      const a = ADD_ONS.find((x) => x.key === key);
      if (!a) return sum;
      if (a.perNight) return sum + a.price * n * formData.guests;
      if (a.perGuest) return sum + a.price * formData.guests;
      return sum + a.price;
    }, 0);
    return {
      nights: n,
      subtotal: roomSub + xCost + aoTotal,
      addOnTotal: aoTotal,
      daysAhead: ahead,
      extraPax: xPax,
      extraPaxCost: xCost,
    };
  }, [formData.check_in, formData.check_out, formData.add_ons, formData.guests, room, extraPaxRule]);

  const context = { nights, guests: formData.guests, daysAhead };
  const eligiblePromos = Object.entries(PROMO_CODES).filter(([_, p]) => p.eligible(context));

  const activePromo = selectedCode && PROMO_CODES[selectedCode] && PROMO_CODES[selectedCode].eligible(context)
    ? PROMO_CODES[selectedCode]
    : null;
  const discount = activePromo ? Math.round(subtotal * activePromo.rate * 100) / 100 : 0;
  const total = Math.max(0, subtotal - discount);

  const applyManualCode = () => {
    const code = manualCode.trim().toUpperCase();
    if (!code) return;
    const promo = PROMO_CODES[code];
    if (!promo) {
      toast.error('Invalid promo code');
      return;
    }
    if (!promo.eligible(context)) {
      toast.error(`Code "${code}" applies but conditions aren't met yet — ${promo.description.toLowerCase()}`);
      return;
    }
    setSelectedCode(code);
    toast.success(`${promo.label} applied — saved ₱${Math.round(subtotal * promo.rate).toLocaleString()}`);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (conflictDates.length > 0) {
      toast.error(`Those dates are already booked (${conflictDates.slice(0, 3).join(', ')}${conflictDates.length > 3 ? '…' : ''}). Please pick a different range.`);
      return;
    }
    setSubmitting(true);
    try {
      const { data: booking } = await axios.post(
        `${API_URL}/api/bookings`,
        { ...formData, room_id: roomId, discount_code: selectedCode },
        { withCredentials: true }
      );
      toast.success('Booking created! Redirecting to payment...');
      const { data: checkout } = await axios.post(`${API_URL}/api/payments/checkout`, {
        booking_id: booking.booking_id,
        origin_url: window.location.origin,
      });
      window.location.href = checkout.checkout_url;
    } catch (error) {
      const detail = error.response?.data?.detail;
      toast.error(typeof detail === 'string' ? detail : 'Booking failed. Please try again.');
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="spinner"></div>
      </div>
    );
  }
  if (!room) return null;

  return (
    <div className="min-h-screen bg-slate-50" data-testid="booking-page">
      <Navigation />

      <div className="pt-24 sm:pt-32 pb-16 sm:pb-24 px-4">
        <div className="max-w-6xl mx-auto">
          <div className="grid lg:grid-cols-2 gap-8 lg:gap-12">
            {/* Booking Form */}
            <div>
              <h1 className="text-3xl sm:text-4xl font-light tracking-tight text-slate-900 mb-2" data-testid="booking-title">
                Complete Your Booking
              </h1>
              <p className="text-sm sm:text-base text-slate-600 mb-6 sm:mb-8">Fill in your details to reserve {room.name}</p>

              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="grid sm:grid-cols-2 gap-6">
                  <div>
                    <label className="form-label">Check-in Date</label>
                    <div className="relative">
                      <Calendar className="absolute left-4 top-1/2 transform -translate-y-1/2 text-slate-400" size={20} />
                      <input type="date" value={formData.check_in}
                        onChange={(e) => setFormData({ ...formData, check_in: e.target.value })}
                        className="form-input pl-12" min={new Date().toISOString().split('T')[0]} required
                        data-testid="booking-checkin-input" />
                    </div>
                  </div>
                  <div>
                    <label className="form-label">Check-out Date</label>
                    <div className="relative">
                      <Calendar className="absolute left-4 top-1/2 transform -translate-y-1/2 text-slate-400" size={20} />
                      <input type="date" value={formData.check_out}
                        onChange={(e) => setFormData({ ...formData, check_out: e.target.value })}
                        className="form-input pl-12"
                        min={formData.check_in || new Date().toISOString().split('T')[0]} required
                        data-testid="booking-checkout-input" />
                    </div>
                  </div>
                </div>

                {/* Availability warning */}
                {conflictDates.length > 0 && (
                  <div className="rounded-xl bg-red-50 border border-red-200 p-4 flex items-start gap-3" data-testid="date-conflict-warning">
                    <AlertTriangle className="text-red-600 flex-shrink-0 mt-0.5" size={18} />
                    <div className="text-sm">
                      <p className="font-medium text-red-800">These dates are already booked</p>
                      <p className="text-red-700 mt-1">
                        {conflictDates.slice(0, 5).join(', ')}
                        {conflictDates.length > 5 && ` and ${conflictDates.length - 5} more`}
                      </p>
                      <p className="text-red-600/80 mt-1 text-xs">Please choose a different date range.</p>
                    </div>
                  </div>
                )}
                {blockedDates.length > 0 && conflictDates.length === 0 && (
                  <p className="text-xs text-slate-500 flex items-center gap-1.5">
                    <span className="inline-block w-2 h-2 rounded-full bg-amber-400" />
                    {blockedDates.length} date{blockedDates.length !== 1 ? 's' : ''} already booked for this room — we&apos;ll flag any overlap.
                  </p>
                )}

                <div data-testid="booking-pax-picker-wrap">
                  {(() => {
                    // baseCap uses room.base_pax when explicitly set (WSH Villa
                    // Suite = 7), else room.capacity for very-large group rooms
                    // (≥10 pax), else 2. maxTotal is capacity (room's physical
                    // ceiling), or capacity + 3 for very-large group rooms.
                    const cap = room.capacity || 2;
                    const isLargeGroup = cap >= 10 && !room.base_pax;
                    const autoBase = isLargeGroup ? cap : 2;
                    const baseCap = room.base_pax || autoBase;
                    // maxTotal: capacity + 3 for auto-large group rooms, else capacity (room's true ceiling).
                    const maxTotal = isLargeGroup ? cap + 3 : cap;
                    const maxExtra = Math.max(0, maxTotal - baseCap);
                    const currentExtra = Math.max(0, Math.min(maxExtra, (formData.guests || baseCap) - baseCap));
                    const setExtra = (n) => setFormData({ ...formData, guests: baseCap + Math.max(0, Math.min(maxExtra, n)) });
                    const totalPax = baseCap + currentExtra;
                    const disabled = false;
                    const rule = extraPaxRule;
                    const nightlyExtra = currentExtra * (rule?.fee || 0);
                    const isPremium = rule && !rule.breakfast;
                    return (
                      <div
                        className={`rounded-2xl border-2 overflow-hidden transition-all shadow-sm ${
                          disabled
                            ? 'border-slate-200 bg-white'
                            : isPremium
                              ? 'border-blue-200 bg-gradient-to-b from-blue-50/70 to-white'
                              : 'border-amber-200 bg-gradient-to-b from-amber-50/60 to-white'
                        }`}
                        data-testid="booking-extra-pax-picker"
                      >
                        {/* Header row: label + rule chip */}
                        <div className="flex items-center justify-between gap-2 px-4 pt-3 pb-2">
                          <div className="flex items-center gap-2">
                            <Users size={16} className="text-slate-600" />
                            <span className="text-sm font-semibold text-slate-800">Guests</span>
                          </div>
                          {!disabled && rule && (
                            <span
                              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-widest ${
                                isPremium
                                  ? 'bg-blue-100 text-blue-800 border border-blue-200'
                                  : 'bg-amber-100 text-amber-800 border border-amber-200'
                              }`}
                            >
                              +₱{rule.fee}/head · {rule.breakfast ? 'w/ breakfast' : 'no breakfast'}
                            </span>
                          )}
                          {disabled && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 text-slate-700 border border-slate-200 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-widest">
                              2 pax only
                            </span>
                          )}
                        </div>

                        {/* Big stepper: LARGE totalPax number with big +/- controls */}
                        <div className="flex items-center justify-between px-4 pt-1 pb-3">
                          <button
                            type="button"
                            onClick={() => setExtra(currentExtra - 1)}
                            disabled={disabled || currentExtra === 0}
                            className={`w-12 h-12 grid place-items-center rounded-full font-bold text-xl transition-all shadow-sm ${
                              disabled || currentExtra === 0
                                ? 'bg-slate-100 text-slate-300 cursor-not-allowed'
                                : 'bg-white border-2 border-slate-300 text-slate-800 hover:border-slate-900 hover:bg-slate-900 hover:text-white active:scale-95'
                            }`}
                            aria-label="Decrease guests"
                            data-testid="booking-extra-pax-minus"
                          >
                            −
                          </button>

                          <div className="flex flex-col items-center leading-none">
                            <span
                              className="font-stat text-4xl sm:text-5xl font-light text-slate-900 tabular-nums"
                              data-testid="booking-total-pax-display"
                            >
                              {totalPax}
                            </span>
                            <span className="mt-1 text-[10px] uppercase tracking-[0.25em] font-bold text-slate-500">
                              {totalPax === 1 ? 'guest' : 'guests'}
                            </span>
                          </div>

                          <button
                            type="button"
                            onClick={() => setExtra(currentExtra + 1)}
                            disabled={disabled || currentExtra >= maxExtra}
                            className={`w-12 h-12 grid place-items-center rounded-full font-bold text-xl transition-all shadow-sm ${
                              disabled || currentExtra >= maxExtra
                                ? 'bg-slate-100 text-slate-300 cursor-not-allowed'
                                : isPremium
                                  ? 'bg-blue-600 border-2 border-blue-600 text-white hover:bg-blue-700 hover:border-blue-700 active:scale-95'
                                  : 'bg-amber-500 border-2 border-amber-500 text-white hover:bg-amber-600 hover:border-amber-600 active:scale-95'
                            }`}
                            aria-label="Add guest"
                            data-testid="booking-extra-pax-plus"
                          >
                            +
                          </button>
                        </div>

                        {/* Breakdown row: 2 base + N extra + fee preview */}
                        <div
                          className={`grid grid-cols-3 divide-x border-t text-center text-[11px] ${
                            disabled ? 'border-slate-200 divide-slate-200 bg-slate-50/50' : 'border-slate-200 divide-slate-200 bg-white/80'
                          }`}
                        >
                          <div className="px-2 py-2.5">
                            <p className="text-[9px] uppercase tracking-[0.2em] font-bold text-slate-400">Base</p>
                            <p className="mt-0.5 text-slate-800 font-semibold tabular-nums" data-testid="booking-base-pax">{baseCap} pax</p>
                          </div>
                          <div className="px-2 py-2.5">
                            <p className="text-[9px] uppercase tracking-[0.2em] font-bold text-slate-400">Extra</p>
                            <div className="mt-0.5 flex items-center justify-center gap-1">
                              <input
                                type="number"
                                min={0}
                                max={maxExtra}
                                step={1}
                                value={currentExtra}
                                onChange={(e) => {
                                  const v = parseInt(e.target.value, 10);
                                  if (Number.isNaN(v)) return;
                                  setExtra(v);
                                }}
                                onFocus={(e) => e.target.select()}
                                disabled={disabled}
                                className="w-8 text-center font-semibold text-slate-900 tabular-nums bg-transparent focus:outline-none focus:ring-2 focus:ring-amber-400 rounded-md disabled:cursor-not-allowed [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                                aria-label="Extra pax count"
                                data-testid="booking-extra-pax-count"
                              />
                              <span className="text-slate-500 text-[10px]">/ {maxExtra}</span>
                            </div>
                          </div>
                          <div className="px-2 py-2.5">
                            <p className="text-[9px] uppercase tracking-[0.2em] font-bold text-slate-400">Add-on</p>
                            <p
                              className={`mt-0.5 font-semibold tabular-nums ${
                                nightlyExtra > 0 ? (isPremium ? 'text-blue-700' : 'text-amber-700') : 'text-slate-400'
                              }`}
                              data-testid="booking-nightly-extra"
                            >
                              {nightlyExtra > 0 ? `+₱${nightlyExtra.toLocaleString()}` : '₱0'}
                              <span className="text-[9px] font-normal text-slate-400"> /night</span>
                            </p>
                          </div>
                        </div>

                        {/* Footer helper text */}
                        <div className="px-4 py-2 text-[11px] text-slate-500 flex items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/50">
                          <span>
                            Range <span className="font-semibold text-slate-700">{baseCap}–{baseCap + maxExtra} pax</span>
                            <span className="text-slate-400"> · extras use rollaway beds</span>
                          </span>
                          <a href="/contact" className="text-blue-600 hover:underline">Need more?</a>
                        </div>
                      </div>
                    );
                  })()}

                  {/* Hidden input for form validation / downstream compatibility */}
                  <input
                    type="hidden"
                    value={formData.guests}
                    required
                    data-testid="booking-guests-input"
                    readOnly
                  />
                </div>

                <div>
                  <label className="form-label">Full Name</label>
                  <div className="relative">
                    <User className="absolute left-4 top-1/2 transform -translate-y-1/2 text-slate-400" size={20} />
                    <input type="text" value={formData.guest_name}
                      onChange={(e) => setFormData({ ...formData, guest_name: e.target.value })}
                      className="form-input pl-12" placeholder="John Doe" required data-testid="booking-name-input" />
                  </div>
                </div>

                <div>
                  <label className="form-label">Email Address</label>
                  <div className="relative">
                    <Mail className="absolute left-4 top-1/2 transform -translate-y-1/2 text-slate-400" size={20} />
                    <input type="email" value={formData.guest_email}
                      onChange={(e) => setFormData({ ...formData, guest_email: e.target.value })}
                      className="form-input pl-12" placeholder="your.email@example.com" required
                      data-testid="booking-email-input" />
                  </div>
                </div>

                <div>
                  <label className="form-label">Phone Number</label>
                  <div className="relative">
                    <Phone className="absolute left-4 top-1/2 transform -translate-y-1/2 text-slate-400" size={20} />
                    <input type="tel" value={formData.guest_phone}
                      onChange={(e) => setFormData({ ...formData, guest_phone: e.target.value })}
                      className="form-input pl-12" placeholder="+63 912 345 6789" required
                      data-testid="booking-phone-input" />
                  </div>
                </div>

                <div>
                  <label className="form-label">Special Requests (Optional)</label>
                  <div className="relative">
                    <MessageSquare className="absolute left-4 top-4 text-slate-400" size={20} />
                    <textarea value={formData.special_requests}
                      onChange={(e) => setFormData({ ...formData, special_requests: e.target.value })}
                      className="form-input pl-12 min-h-[100px]"
                      placeholder="Any special requirements or preferences..."
                      data-testid="booking-requests-input" />
                  </div>
                </div>

                {/* ============ ADD-ONS SECTION ============ */}
                <div className="card p-6" data-testid="addons-section">
                  <div className="flex items-center space-x-2 mb-4">
                    <Sparkles className="text-blue-500" size={20} />
                    <h3 className="text-lg font-medium text-slate-900">Optional Add-ons</h3>
                  </div>
                  <p className="text-sm text-slate-600 mb-6">
                    Enhance your stay with popular extras from the resort.
                  </p>

                  {['stay', 'activity'].map((cat) => {
                    const items = ADD_ONS.filter((a) => a.category === cat);
                    const catLabel = cat === 'stay' ? 'Stay Extras' : 'Activities & Entertainment';
                    const catDesc =
                      cat === 'stay'
                        ? 'Meals, transport, and comfort essentials.'
                        : 'Optional à la carte — mix &amp; match for after-hours fun.';
                    return (
                      <div key={cat} className="mb-6 last:mb-0" data-testid={`addons-cat-${cat}`}>
                        <div className="flex items-baseline justify-between mb-3 pb-2 border-b border-slate-200">
                          <p className="text-[11px] uppercase tracking-widest font-bold text-blue-600">
                            {catLabel}
                          </p>
                          <p className="text-[11px] text-slate-500 hidden sm:block">{catDesc}</p>
                        </div>

                        <div className="grid sm:grid-cols-2 gap-3">
                          {items.map((ao) => {
                            const Icon = ao.icon;
                            const isActive = (formData.add_ons || []).includes(ao.key);
                            let linePrice;
                            let unitLabel;
                            if (ao.perNight) {
                              linePrice =
                                ao.price * Math.max(1, nights) * Math.max(1, formData.guests);
                              unitLabel = ` (₱${ao.price}/guest/night)`;
                            } else if (ao.perGuest) {
                              linePrice = ao.price * Math.max(1, formData.guests);
                              unitLabel = ` (₱${ao.price}/guest)`;
                            } else {
                              linePrice = ao.price;
                              unitLabel = ao.unitLabel ? ` ${ao.unitLabel}` : ' one-time';
                            }
                            const toggle = () => {
                              setFormData((prev) => ({
                                ...prev,
                                add_ons: isActive
                                  ? prev.add_ons.filter((k) => k !== ao.key)
                                  : [...(prev.add_ons || []), ao.key],
                              }));
                            };
                            return (
                              <button
                                key={ao.key}
                                type="button"
                                onClick={toggle}
                                className={`text-left rounded-2xl p-4 border-2 transition-all ${
                                  isActive
                                    ? 'border-blue-500 bg-blue-50 shadow-md'
                                    : 'border-slate-200 hover:border-blue-300 bg-white'
                                }`}
                                data-testid={`addon-${ao.key}`}
                              >
                                <div className="flex items-start gap-3">
                                  <div
                                    className={`w-9 h-9 rounded-lg grid place-items-center flex-shrink-0 ${
                                      isActive
                                        ? 'bg-blue-500 text-white'
                                        : 'bg-slate-100 text-slate-500'
                                    }`}
                                  >
                                    <Icon size={16} />
                                  </div>
                                  <div className="flex-1 min-w-0">
                                    <div className="flex items-start justify-between gap-2">
                                      <p className="font-semibold text-slate-900 text-sm">
                                        {ao.label}
                                      </p>
                                      {isActive && (
                                        <div className="w-5 h-5 rounded-full bg-blue-500 flex items-center justify-center flex-shrink-0">
                                          <Check
                                            className="text-white"
                                            size={12}
                                            strokeWidth={3}
                                          />
                                        </div>
                                      )}
                                    </div>
                                    <p className="text-xs text-slate-600 mt-1">{ao.description}</p>
                                    <p className="text-xs mt-2 font-medium text-blue-600">
                                      +₱{linePrice.toLocaleString()}
                                      <span className="text-slate-500 font-normal">
                                        {unitLabel}
                                      </span>
                                    </p>
                                  </div>
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Terms & Conditions acceptance (required) */}
                <label
                  htmlFor="booking-terms-checkbox"
                  className={`flex items-start gap-3 rounded-lg border px-4 py-3 cursor-pointer transition-all ${
                    agreedToTerms ? 'border-amber-500 bg-amber-50' : 'border-slate-300 bg-white hover:border-amber-400'
                  }`}
                  data-testid="booking-terms-wrap"
                >
                  <input
                    id="booking-terms-checkbox"
                    type="checkbox"
                    checked={agreedToTerms}
                    onChange={(e) => setAgreedToTerms(e.target.checked)}
                    className="w-4 h-4 mt-0.5 accent-amber-600 shrink-0"
                    data-testid="booking-terms-checkbox"
                  />
                  <span className="text-xs sm:text-sm text-slate-800 leading-relaxed">
                    I have read and agree to the{' '}
                    <a
                      href="/terms"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-amber-700 font-semibold underline underline-offset-2 hover:text-amber-800"
                      data-testid="booking-terms-link"
                    >
                      Terms &amp; Conditions
                    </a>
                    {' '}— house rules, cancellation, and rebooking policies.
                  </span>
                </label>

                <button type="submit" disabled={submitting || !total || !agreedToTerms}
                  className="w-full btn-accent py-4 text-lg"
                  data-testid="booking-submit-btn">
                  {submitting ? (
                    <div className="spinner w-6 h-6 border-2 mx-auto"></div>
                  ) : (
                    `Proceed to Payment — ₱${total.toLocaleString()}`
                  )}
                </button>
              </form>
            </div>

            {/* Booking Summary */}
            <div>
              <div className="card p-5 sm:p-8 lg:sticky lg:top-32">
                <h3 className="text-xl sm:text-2xl font-normal mb-4 sm:mb-6" data-testid="booking-summary-title">Booking Summary</h3>

                <div className="mb-6 relative">
                  <img src={resolveImg(room.images[0])} alt={room.name} className="w-full h-48 object-cover rounded-xl" />
                  {room.room_id === 'room_beachfront_attic' && (
                    <>
                      <div className="absolute top-3 left-3 flex items-center gap-1.5 bg-rose-500 text-white px-2.5 py-1 rounded-full text-xs font-bold shadow-lg" data-testid="viral-image-likes">
                        <Heart size={12} fill="currentColor" />
                        <span>349K on TikTok</span>
                      </div>
                      <div className="absolute bottom-3 right-3 bg-black/70 backdrop-blur text-white px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider shadow-lg" data-testid="viral-image-views">
                        3.6M+ Total Likes
                      </div>
                    </>
                  )}
                </div>

                <h4 className="text-xl font-medium mb-4">{room.name}</h4>

                <div className="space-y-3 mb-4 pb-4 border-b border-slate-200">
                  <div className="flex justify-between text-slate-600">
                    <span>Price per night <span className="text-[11px] text-slate-400">(2 pax base)</span></span>
                    <span>₱{room.price_per_night.toLocaleString()}</span>
                  </div>
                  {nights > 0 && (
                    <div className="flex justify-between text-slate-600">
                      <span>Number of nights</span>
                      <span>{nights}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-slate-600">
                    <span>Guests</span>
                    <span>{formData.guests}</span>
                  </div>
                  {extraPax > 0 && extraPaxRule && (
                    <div
                      className={`rounded-lg px-3 py-2 text-[12px] leading-relaxed ${
                        extraPaxRule.breakfast ? 'bg-amber-50 text-amber-800 border border-amber-200' : 'bg-blue-50 text-blue-800 border border-blue-200'
                      }`}
                      data-testid="booking-extra-pax-line"
                    >
                      <div className="flex justify-between font-medium">
                        <span>Extra pax · {extraPax} × ₱{extraPaxRule.fee}/night × {nights}n</span>
                        <span className="tabular-nums">₱{extraPaxCost.toLocaleString()}</span>
                      </div>
                      <p className="mt-0.5 text-[11px] opacity-80">{extraPaxRule.label}</p>
                    </div>
                  )}
                </div>

                {/* Subtotal breakdown */}
                {addOnTotal > 0 && (
                  <div className="flex justify-between text-slate-600 text-sm mb-1" data-testid="booking-addons-line">
                    <span>Add-ons ({(formData.add_ons || []).length})</span>
                    <span>₱{addOnTotal.toLocaleString()}</span>
                  </div>
                )}
                <div className="flex justify-between text-slate-700 mb-2">
                  <span>Subtotal</span>
                  <span data-testid="booking-subtotal">₱{subtotal.toLocaleString()}</span>
                </div>

                {/* Discount */}
                {activePromo && (
                  <div className="flex justify-between text-amber-600 font-medium mb-2" data-testid="booking-discount">
                    <span className="flex items-center space-x-1">
                      <Sparkles size={14} />
                      <span>{activePromo.label} ({selectedCode})</span>
                    </span>
                    <span>−₱{discount.toLocaleString()}</span>
                  </div>
                )}

                <div className="flex justify-between text-xl font-semibold mb-4 pt-3 border-t border-slate-200">
                  <span>Total</span>
                  <span className="text-amber-600" data-testid="booking-total">
                    ₱{total.toLocaleString()}
                  </span>
                </div>

                {activePromo && (
                  <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 mb-4 text-sm text-amber-800">
                    🎉 You&apos;re saving ₱{discount.toLocaleString()} with <strong>{selectedCode}</strong>!
                  </div>
                )}

                <p className="text-sm text-slate-500">
                  Payment will be securely processed through Stripe. You&apos;ll receive a confirmation email after successful payment.
                </p>
              </div>
            </div>
          </div>

          {/* 30% Downpayment + Manual Bank Transfer (China Bank) */}
          <DownpaymentNotice total={total} tone="light" testIdPrefix="booking-downpayment" />
        </div>
      </div>

      <Footer />
    </div>
  );
};

export default BookingPage;
