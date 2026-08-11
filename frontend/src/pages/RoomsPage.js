import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import axios from 'axios';
import Navigation from '../components/Navigation';
import Footer from '../components/Footer';
import { Users, Wifi, Wind, Tv, Coffee, Waves, ArrowRight, MapPin, Maximize2, ChevronLeft, ChevronRight, X, Star, ZoomIn, Check, PawPrint, ShowerHead, UtensilsCrossed } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../contexts/AuthContext';

// Compact gallery slider used inside each room card
const RoomGallery = ({ images, alt, resolveImg }) => {
  const [idx, setIdx] = useState(0);
  const total = images.length;
  const go = (dir, e) => {
    e.preventDefault();
    e.stopPropagation();
    setIdx((prev) => (prev + dir + total) % total);
  };
  return (
    <div className="relative w-full h-full">
      {images.map((src, i) => (
        <img
          key={src}
          src={resolveImg(src)}
          alt={`${alt} — photo ${i + 1}`}
          loading="lazy"
          className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-500 ${i === idx ? 'opacity-100' : 'opacity-0'}`}
        />
      ))}
      {total > 1 && (
        <>
          <button
            type="button"
            aria-label="Previous photo"
            onClick={(e) => go(-1, e)}
            className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/85 hover:bg-white text-slate-900 grid place-items-center opacity-0 group-hover:opacity-100 transition-opacity shadow-md"
            data-testid={`gallery-prev-${alt}`}
          >
            <ChevronLeft size={16} />
          </button>
          <button
            type="button"
            aria-label="Next photo"
            onClick={(e) => go(1, e)}
            className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/85 hover:bg-white text-slate-900 grid place-items-center opacity-0 group-hover:opacity-100 transition-opacity shadow-md"
            data-testid={`gallery-next-${alt}`}
          >
            <ChevronRight size={16} />
          </button>
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5 z-10">
            {images.map((_, i) => (
              <button
                key={i}
                type="button"
                aria-label={`Go to photo ${i + 1}`}
                onClick={(e) => { e.preventDefault(); e.stopPropagation(); setIdx(i); }}
                className={`h-1.5 rounded-full transition-all ${i === idx ? 'w-6 bg-white' : 'w-1.5 bg-white/60'}`}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
};

const RoomsPage = () => {
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [reviewsMap, setReviewsMap] = useState({});
  const [lightbox, setLightbox] = useState(null); // { images, alt, index }
  const [activeFilter, setActiveFilter] = useState(null); // 'balcony' | 'ocean' | 'river' | null
  const API_URL = process.env.REACT_APP_BACKEND_URL;
  const { user: _user } = useAuth();

  // ---- Scarcity attributes ----
  // "X rooms left" = the total unit quantity per room type.
  const INVENTORY_LEFT = {
    room_loghouse_upper:             1,
    room_loghouse_lower:             1,
    room_japanese_style:             3,
    room_riverside_dkb:              5,
    room_riverside_jpg:              4,
    room_riverside_attic:            1,
    room_beachfront_2nd:             4,
    room_big_house_a_2nd:            1,
    room_beachfront_attic_suite:     1,
  };

  useEffect(() => {
    const fetchRooms = async () => {
      try {
        const [{ data: roomsData }, { data: rev }] = await Promise.all([
          axios.get(`${API_URL}/api/rooms`),
          axios.get(`${API_URL}/api/reviews-summary/all`).catch(() => ({ data: {} })),
        ]);
        setRooms(roomsData);
        setReviewsMap(rev || {});
      } catch (error) {
        console.error('Failed to fetch rooms:', error);
        toast.error('Failed to load rooms');
      } finally {
        setLoading(false);
      }
    };
    fetchRooms();
  }, [API_URL]);

  // Close lightbox on Escape
  useEffect(() => {
    if (!lightbox) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setLightbox(null);
      if (e.key === 'ArrowRight') setLightbox((l) => l ? { ...l, index: (l.index + 1) % l.images.length } : l);
      if (e.key === 'ArrowLeft') setLightbox((l) => l ? { ...l, index: (l.index - 1 + l.images.length) % l.images.length } : l);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightbox]);

  const amenityIcons = {
    'Air Conditioning': <Wind size={14} />,
    'Wi-Fi': <Wifi size={14} />,
    'Cable TV': <Tv size={14} />,
    'Mini Bar': <Coffee size={14} />,
    'Beach Access': <Waves size={14} />,
    'Ocean View': <Waves size={14} />,
    'Sea View': <Waves size={14} />,
    'River View': <Waves size={14} />,
  };

  // Room-id → location badge (matches actual location on the resort grounds)
  const locationBadges = {
    room_loghouse_upper: 'Loghouse · Upper',
    room_loghouse_lower: 'Loghouse · Lower',
    room_japanese_style: 'Beachfront · Japanese',
    room_riverside_dkb: 'Riverside · DKB',
    room_riverside_jpg: 'Riverside · JPG',
    room_riverside_suite: 'Riverview · Suite',
    room_riverside_attic: 'Riverside · Attic 3F',
    room_beachfront_2nd: 'Beachfront · Rooms A2-A5',
    room_big_house_a_2nd: 'Beachfront · Big House A',
    room_wsh_villa_deluxe: 'WSH Villa',
    room_wsh_suite_ground: 'WSH Suite',
    room_wsh_villa_suite: 'Stone House · Villa Suite',
    room_wsh_3: 'Stone House · WSH 3',
    room_wsh_4: 'Stone House · WSH 4',
    room_beachfront_attic_suite: 'Beachfront · Attic 1',
  };

  const bestsellers = new Set(['room_loghouse_upper']);

  // Per-room extra-pax rule (shown on card). Every room's base capacity is 2 pax.
  // Premium tier (Attic 1, Attic 2, Riverside Villa Suite): ₱500/head no breakfast.
  // All others (A rooms, Japanese, Loghouse, JPG, DKB, WSH 3/4, WSH Villa, Big House A):
  //   ₱800/head with breakfast.
  const PREMIUM_TIER = new Set([
    'room_beachfront_attic_suite',   // Attic 1
    'room_riverside_attic',          // Attic 2 3F
    'room_riverside_suite',          // Riverside Villa Suite (riverview)
  ]);
  const getExtraPaxRule = (room_id) => (
    PREMIUM_TIER.has(room_id)
      ? { fee: 500, breakfast: false, label: '+₱500 / extra pax · no breakfast' }
      : { fee: 800, breakfast: true,  label: '+₱800 / extra pax · breakfast included' }
  );

  // Quick-icon amenity row (shown above the card title, matches potipotgateway.com's layout)
  const amenityQuickIcons = (amenities = []) => {
    const has = (kw) => amenities.some((a) => a.toLowerCase().includes(kw));
    const icons = [];
    if (has('pet')) icons.push({ Icon: PawPrint, label: 'Pets allowed' });
    if (has('air')) icons.push({ Icon: Wind, label: 'Air conditioning' });
    if (has('shower') || has('bath')) icons.push({ Icon: ShowerHead, label: 'Hot/Cold shower' });
    if (has('kitchen')) icons.push({ Icon: UtensilsCrossed, label: 'Kitchen' });
    if (has('tv') || has('cable')) icons.push({ Icon: Tv, label: 'Cable TV' });
    if (has('wi-fi') || has('wifi')) icons.push({ Icon: Wifi, label: 'Wi-Fi' });
    return icons.slice(0, 5);
  };

  // Filter rooms by villa category — matches the resort's rate-card sections.
  const filteredRooms = rooms.filter((r) => {
    if (!activeFilter) return true;
    const id = (r.room_id || '').toLowerCase();
    const name = (r.name || '').toLowerCase();
    const hay = `${id} ${name}`;
    if (activeFilter === 'beachfront') return hay.includes('beachfront') || hay.includes('japanese') || hay.includes(' jap');
    if (activeFilter === 'loghouse')   return hay.includes('loghouse');
    if (activeFilter === 'riverside')  return hay.includes('riverside') && !hay.includes('riverview');
    if (activeFilter === 'stonehouse') return hay.includes('wsh') || hay.includes('stone');
    if (activeFilter === 'riverview')  return hay.includes('riverview');
    return true;
  });

  const FILTER_CHIPS = [
    { key: null,          label: 'All rooms' },
    { key: 'beachfront',  label: 'Beach Front Villa' },
    { key: 'loghouse',    label: 'Loghouse Villa' },
    { key: 'riverside',   label: 'Riverside Villa' },
    { key: 'stonehouse',  label: 'Stone House Villa' },
    { key: 'riverview',   label: 'Riverview Villa' },
  ];

  // Resolve image URLs — backend returns paths like "/api/static/rooms/..."
  const resolveImg = (src) => (src?.startsWith('http') ? src : `${API_URL}${src}`);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="spinner"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50" data-testid="rooms-page">
      <Navigation />

      {/* Hero Section */}
      <section className="relative h-[320px] sm:h-[420px] mt-16 sm:mt-20">
        <img
          src="https://customer-assets-7cd3h4nn.emergentagent.net/job_tropical-booking-1/artifacts/3ems77mz_image.webp"
          alt="Potipot Gateway — Loghouse Villa exterior"
          className="w-full h-full object-cover"
          data-testid="rooms-hero-img"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-black/30 to-black/70" />
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="text-center text-white px-4 max-w-3xl">
            <p className="text-[10px] sm:text-[11px] uppercase tracking-[0.3em] sm:tracking-[0.35em] font-semibold text-amber-400 mb-3 sm:mb-5">Accommodations</p>
            <h1 className="text-3xl sm:text-5xl lg:text-6xl font-light tracking-tight leading-[1.1]" data-testid="rooms-title">
              Our Rooms & Villas
            </h1>
            <p className="mt-3 sm:mt-5 text-sm sm:text-base text-white/80 max-w-xl mx-auto leading-relaxed">
              Eight distinct stays — from cozy loghouses to spacious riverside attics.
            </p>
          </div>
        </div>
      </section>

      {/* Rooms Grid */}
      <section className="py-12 sm:py-20 lg:py-24 px-4">
        <div className="max-w-6xl mx-auto">
          {/* ============ BEST PRICE GUARANTEE BANNER ============ */}
          <div
            className="mb-8 rounded-2xl bg-rose-50 border border-rose-100 p-5 sm:p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4"
            data-testid="best-price-banner"
          >
            <div className="flex items-start gap-4 md:gap-6 flex-1">
              <div className="hidden sm:block flex-shrink-0">
                <p className="font-display text-lg leading-tight font-semibold text-rose-700">
                  BOOK<br />AT BEST<br />PRICE!
                </p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-5 flex-1">
                {[
                  'Seaside resort in Zambales',
                  'Ideal for families or corporate retreats',
                  'Just a 2-hour journey from Subic',
                ].map((line) => (
                  <div key={line} className="flex items-start gap-2">
                    <span className="mt-0.5 w-5 h-5 rounded-full bg-rose-500 grid place-items-center text-white flex-shrink-0">
                      <Check size={12} strokeWidth={3} />
                    </span>
                    <span className="text-sm text-slate-700 leading-snug">{line}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="rounded-lg bg-lime-100 border border-lime-300 px-4 py-2.5 flex-shrink-0" data-testid="our-best-price">
              <p className="text-[10px] uppercase tracking-wider font-semibold text-lime-800">Our best price</p>
              <p className="font-display text-xl font-semibold text-lime-900">
                ₱{Math.min(...rooms.map((r) => r.price_per_night)).toLocaleString()}
              </p>
            </div>
          </div>

          {/* ============ FILTER CHIPS ============ */}
          <div className="mb-8 flex flex-wrap gap-2" data-testid="rooms-filter-chips">
            {FILTER_CHIPS.map((chip) => (
              <button
                key={chip.key || 'all'}
                type="button"
                onClick={() => setActiveFilter(chip.key)}
                className={`px-4 py-2 rounded-full text-sm font-medium border transition-colors ${
                  activeFilter === chip.key
                    ? 'bg-slate-900 border-slate-900 text-white'
                    : 'bg-white border-slate-200 text-slate-600 hover:border-slate-400 hover:text-slate-900'
                }`}
                data-testid={`rooms-filter-${chip.key || 'all'}`}
              >
                {chip.label}
              </button>
            ))}
            <span className="ml-auto self-center text-xs text-slate-500 tabular-nums">
              Showing {filteredRooms.length} of {rooms.length} rooms
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8 lg:gap-10">
            {filteredRooms.map((room, index) => {
              const roomsLeft = INVENTORY_LEFT[room.room_id];
              const quickIcons = amenityQuickIcons(room.amenities);
              return (
              <motion.article
                key={room.room_id}
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, delay: index * 0.08 }}
                className="group bg-white rounded-2xl overflow-hidden shadow-sm hover:shadow-xl transition-shadow duration-300 border border-slate-100 flex flex-col"
                data-testid={`room-card-${index}`}
              >
                {/* Image gallery */}
                <div
                  className="relative aspect-[16/10] overflow-hidden bg-slate-100 cursor-zoom-in"
                  onClick={() => setLightbox({ images: room.images.map(resolveImg), alt: room.name, index: 0 })}
                  data-testid={`open-lightbox-${index}`}
                >
                  <RoomGallery
                    images={room.images}
                    alt={room.name}
                    resolveImg={resolveImg}
                  />
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/50 to-transparent" />

                  {/* Top-left: total units + location */}
                  <div className="absolute top-4 left-4 flex flex-col gap-1.5 z-10 items-start">
                    {roomsLeft && (
                      <div
                        className="bg-slate-900/90 backdrop-blur text-white px-2.5 py-1 rounded text-[11px] font-semibold uppercase tracking-wider shadow-lg"
                        data-testid={`room-scarcity-${index}`}
                      >
                        {roomsLeft === 1 ? 'Total of 1 room' : `Total of ${roomsLeft} rooms`}
                      </div>
                    )}
                    <div className="flex items-center gap-1.5 bg-white/95 backdrop-blur px-3 py-1.5 rounded-full text-[11px] font-semibold text-slate-700 uppercase tracking-wider">
                      <MapPin size={12} className="text-amber-500" />
                      {locationBadges[room.room_id] || 'Resort'}
                    </div>
                  </div>

                  <div className="absolute top-4 right-4 flex items-center gap-2 z-10">
                    <div className="bg-white/85 backdrop-blur w-8 h-8 rounded-full grid place-items-center text-slate-700 opacity-0 group-hover:opacity-100 transition-opacity">
                      <ZoomIn size={14} />
                    </div>
                    {bestsellers.has(room.room_id) && (
                      <div className="bg-amber-500 text-white px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider shadow-lg">
                        Bestseller
                      </div>
                    )}
                  </div>

                  {/* Bottom-right: price */}
                  <div className="absolute bottom-4 right-4 flex items-end gap-2 z-10">
                    <div className="bg-amber-500 text-white px-3.5 py-1.5 rounded-full text-sm font-semibold shadow-lg tabular-nums">
                      ₱{room.price_per_night.toLocaleString()}
                      <span className="text-[11px] font-normal opacity-90"> /night</span>
                    </div>
                  </div>
                </div>

                {/* Content */}
                <div className="p-5 sm:p-6 lg:p-7 flex flex-col flex-1">
                  {/* Quick amenity icon row */}
                  {quickIcons.length > 0 && (
                    <div className="flex items-center gap-2 mb-3 text-slate-500" data-testid={`room-quick-icons-${index}`}>
                      {quickIcons.map(({ Icon, label }) => (
                        <span key={label} title={label} className="w-7 h-7 rounded bg-slate-50 grid place-items-center">
                          <Icon size={14} />
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="flex items-start justify-between gap-3 mb-2">
                    <h3 className="text-xl font-medium text-slate-900 leading-snug" data-testid={`room-name-${index}`}>
                      {room.name}
                    </h3>
                    <div className="shrink-0 flex items-center gap-1.5 text-slate-500 text-xs bg-slate-50 px-2.5 py-1 rounded-full">
                      <Users size={13} />
                      <span className="font-medium">{room.capacity}</span>
                    </div>
                  </div>

                  {/* Extra-pax rule badge — base pax varies per room (2 for small/mid, room.capacity for very-large ≥10 pax group rooms) */}
                  {(() => {
                    const rule = getExtraPaxRule(room.room_id);
                    const autoBase = (room.capacity || 2) >= 10 ? room.capacity : 2;
                    const baseCap = room.base_pax || autoBase;
                    return (
                      <div
                        className={`inline-flex items-center gap-1.5 self-start mb-3 rounded-full border px-2.5 py-1 text-[11px] font-medium ${
                          rule.breakfast
                            ? 'border-amber-200 bg-amber-50 text-amber-800'
                            : 'border-blue-200 bg-blue-50 text-blue-800'
                        }`}
                        data-testid={`room-extra-pax-rule-${index}`}
                      >
                        <span className="uppercase tracking-widest text-[9px] font-bold opacity-70">
                          {baseCap} pax base
                        </span>
                        <span className="opacity-40">·</span>
                        <span>{rule.label}</span>
                      </div>
                    );
                  })()}

                  {/* Rating row (shows when reviews exist) */}
                  {reviewsMap[room.room_id] && (
                    <div className="flex items-center gap-1.5 mb-2" data-testid={`room-rating-${index}`}>
                      <div className="flex text-amber-400">
                        {[1,2,3,4,5].map((n) => (
                          <Star
                            key={n}
                            size={13}
                            fill={n <= Math.round(reviewsMap[room.room_id].avg_rating) ? 'currentColor' : 'none'}
                          />
                        ))}
                      </div>
                      <span className="text-xs text-slate-600 font-medium">
                        {reviewsMap[room.room_id].avg_rating}
                      </span>
                      <span className="text-xs text-slate-400">
                        ({reviewsMap[room.room_id].count})
                      </span>
                    </div>
                  )}

                  <p className="text-sm text-slate-600 leading-relaxed mb-3 line-clamp-3">
                    {room.description}
                  </p>

                  {/* Photo disclaimer — same on every room card */}
                  <p className="text-[10px] italic text-slate-400 leading-snug mb-5" data-testid={`room-photo-disclaimer-${index}`}>
                    Disclaimer: Room photos are for reference only. Actual room appearance, layout, furnishings, and décor may vary within the same room type.
                  </p>

                  {/* Amenities - inline chips, compact */}
                  <div className="flex flex-wrap gap-1.5 mb-6">
                    {room.amenities.slice(0, 4).map((amenity, i) => (
                      <span
                        key={i}
                        className="inline-flex items-center gap-1 bg-slate-50 border border-slate-100 px-2.5 py-1 rounded-md text-[11px] text-slate-600"
                      >
                        {amenityIcons[amenity] || <Wifi size={14} />}
                        {amenity}
                      </span>
                    ))}
                    {room.amenities.length > 4 && (
                      <span className="inline-flex items-center px-2.5 py-1 rounded-md text-[11px] text-slate-500 font-medium">
                        +{room.amenities.length - 4} more
                      </span>
                    )}
                  </div>

                  <Link
                    to={`/booking/${room.room_id}`}
                    className="mt-auto inline-flex items-center justify-center gap-2 w-full bg-slate-900 hover:bg-amber-500 text-white py-3 rounded-lg font-medium text-sm transition-colors duration-200"
                    data-testid={`book-room-btn-${index}`}
                  >
                    <span>Reserve Now</span>
                    <ArrowRight size={15} className="transition-transform group-hover:translate-x-0.5" />
                  </Link>
                </div>
              </motion.article>
            );})}
          </div>
        </div>
      </section>

      <Footer />

      {/* Full-screen lightbox */}
      {lightbox && (
        <div
          className="fixed inset-0 z-[100] bg-black/95 flex items-center justify-center p-4"
          onClick={() => setLightbox(null)}
          data-testid="lightbox-overlay"
        >
          <button
            type="button"
            aria-label="Close lightbox"
            onClick={(e) => { e.stopPropagation(); setLightbox(null); }}
            className="absolute top-4 right-4 w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 text-white grid place-items-center backdrop-blur"
            data-testid="lightbox-close"
          >
            <X size={20} />
          </button>

          {lightbox.images.length > 1 && (
            <>
              <button
                type="button"
                aria-label="Previous"
                onClick={(e) => { e.stopPropagation(); setLightbox((l) => ({ ...l, index: (l.index - 1 + l.images.length) % l.images.length })); }}
                className="absolute left-4 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 text-white grid place-items-center backdrop-blur"
                data-testid="lightbox-prev"
              >
                <ChevronLeft size={20} />
              </button>
              <button
                type="button"
                aria-label="Next"
                onClick={(e) => { e.stopPropagation(); setLightbox((l) => ({ ...l, index: (l.index + 1) % l.images.length })); }}
                className="absolute right-4 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 text-white grid place-items-center backdrop-blur"
                data-testid="lightbox-next"
              >
                <ChevronRight size={20} />
              </button>
            </>
          )}

          <img
            src={lightbox.images[lightbox.index]}
            alt={lightbox.alt}
            className="max-w-full max-h-full object-contain shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />

          <div className="absolute bottom-6 left-1/2 -translate-x-1/2 text-white/80 text-sm font-medium">
            {lightbox.alt} · {lightbox.index + 1} / {lightbox.images.length}
          </div>
        </div>
      )}
    </div>
  );
};

export default RoomsPage;
