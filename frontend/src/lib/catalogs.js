// Shared catalogs — single source of truth for all booking flows.
// Add-on keys MUST match server ADD_ON_CATALOG in backend/catalog.py.

import {
  Mic, Flame, HandHeart, Building2, Wine, Music, Disc3, Sparkles,
  Bed, Home, Waves, Moon, Sun, Clock,
} from 'lucide-react';

// ============ ACTIVITY / ADD-ON CATALOG (9 activities) ============
// perPax=true → price × guests; otherwise flat one-time price
export const ADDONS = [
  { key: 'karaoke',      emoji: '🎤', icon: Mic,       name: 'Karaoke',           price: 1500,  unit: 'flat',              note: 'All-night singing setup',              perPax: false },
  { key: 'bonfire',      emoji: '🔥', icon: Flame,     name: 'Bonfire',           price: 1000,  unit: 'per session',       note: 'Beachside bonfire',                    perPax: false },
  { key: 'mobile_bar',   emoji: '🍹', icon: Wine,      name: 'Mobile Bar',        price: 250,   unit: '/ head',            note: 'Unli shots for 4 hours',               perPax: true  },
  { key: 'massage',      emoji: '💆', icon: HandHeart, name: 'Full Body Massage', price: 700,   unit: '/ head',            note: 'External therapist (not on-site) — arranged on request', perPax: true  },
  { key: 'manicure',     emoji: '💅', icon: Sparkles,  name: 'Manicure',          price: 100,   unit: '/ head',            note: 'External therapist (not on-site)',      perPax: true  },
  { key: 'pedicure',     emoji: '💅', icon: Sparkles,  name: 'Pedicure',          price: 100,   unit: '/ head',            note: 'External therapist (not on-site)',      perPax: true  },
  { key: 'live_band',    emoji: '🎸', icon: Music,     name: 'Live Band',         price: 17500, unit: '8:30 PM – 1:00 AM', note: 'Full-set live performance',            perPax: false },
  { key: 'dj',           emoji: '🎧', icon: Disc3,     name: 'DJ',                price: 12000, unit: '/ 2 hrs',           note: 'Full lights & sound rig',              perPax: false },
  { key: 'fire_dancing', emoji: '🕺', icon: Flame,     name: 'Fire Dancing',      price: 12000, unit: '/ 2 sets',          note: 'Choreographed by pros',                perPax: false },
  { key: 'conference',   emoji: '📊', icon: Building2, name: 'Conference Room',   price: 8000,  unit: '/ 8 hrs',           note: 'Free-flow coffee, complete facilities', perPax: false },
];

export const ADDON_KEYS = new Set(ADDONS.map((a) => a.key));

// ============ ACCOMMODATION OPTIONS (Customized checkout) ============
// `capacity` = MIN PAX included in the base ratePerNight.
// `extraPerHead` = per-head-per-night surcharge above `capacity`
//   Rooms & House villas: ₱800/head
//   Beachfront / Attic / Riverview premium class: ₱500/head
export const ACCOMMODATIONS = {
  rooms: {
    key: 'rooms',
    name: 'Standards',
    tag: '2 pax base · +₱800/head extra · breakfast included',
    capacity: 4,
    extraPerHead: 800,
    unitLabel: 'room',
    ratePerNight: 2500,
    breakfastIncluded: true,
    icon: Bed,
    inclusions: [
      'Breakfast included',
      '2 pax base — extra ₱800/head',
      'Air-conditioned room',
      'Private bathroom',
    ],
  },
  house: {
    key: 'house',
    name: 'Deluxe / Stone House',
    tag: '2 pax base · +₱800/head extra · breakfast included',
    capacity: 10,
    extraPerHead: 800,
    unitLabel: 'house',
    ratePerNight: 6500,
    breakfastIncluded: true,
    icon: Home,
    inclusions: [
      'Breakfast included',
      '2 pax base — extra ₱800/head',
      'Private multi-room villa',
      'Living / dining area',
    ],
  },
  beachfront: {
    key: 'beachfront',
    name: 'Attic 1 · Riverview',
    tag: '2 pax base · +₱500/head extra · room only (no breakfast)',
    capacity: 12,
    extraPerHead: 500,
    unitLabel: 'house',
    ratePerNight: 9000,
    breakfastIncluded: false,
    icon: Waves,
    inclusions: [
      'Room only (no breakfast)',
      '2 pax base — extra ₱500/head',
      'Panoramic sea / river view',
      'Premium villa amenities',
    ],
  },
};

// Base pax included in every accommodation's flat nightly rate. Extra pax
// beyond this cap × units × nights are billed at `room.extraPerHead`.
export const BASE_PAX_PER_UNIT = 2;

// ============ TEAM BUILDING PACKAGES ============
export const PACKAGES = {
  overnight: {
    key: 'overnight',
    name: 'Overnight Package',
    dur: '1D · 1N',
    icon: Moon,
    weekend: 2600,
    weekday: 2300,
    inclusions: [
      '3 meals',
      'Room accommodation',
      'Team building activities with a facilitator',
      'Access to resort amenities',
    ],
  },
  '3d2n': {
    key: '3d2n',
    name: '3D / 2N Package',
    dur: '3D · 2N',
    icon: Sun,
    weekend: 4200,
    weekday: 3950,
    inclusions: [
      '6 sets of meals',
      'Two nights room accommodation',
      'Team building activities with a facilitator',
      'Access to resort amenities',
    ],
    featured: true,
  },
  daytour: {
    key: 'daytour',
    name: 'Day Tour Team Building',
    dur: 'Day Tour',
    icon: Clock,
    weekend: 1650,
    weekday: 1650,
    flat: true,
    inclusions: [
      '1 lunch, 2 snacks',
      'Team building activities with a facilitator',
      'Use of trellis or kubo',
      'Access to pool and beach',
    ],
  },
};

// ============ SHARED CONSTANTS ============
export const BREAKFAST_PER_GUEST_PER_NIGHT = 350; // Matches server ADD_ON_CATALOG
export const BEEF_SEAFOOD_UPGRADE = 120; // per head
export const MIN_TB_PAX = 10;
export const SERVICE_FEE_RATE = 0.03; // 3%
