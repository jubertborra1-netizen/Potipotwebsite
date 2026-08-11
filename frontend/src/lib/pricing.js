// Shared pricing utilities.
// Keep pure functions here — no React hooks — so they can be unit tested.

import { ADDONS, SERVICE_FEE_RATE } from './catalogs';

/**
 * Compute add-on line items and total for the given selected keys and pax.
 * @param {Set<string>|string[]} selectedKeys — keys of activated addons
 * @param {number} pax — guest count used for perPax addons
 * @returns {{items: Array<{key, name, cost, perPax, price}>, total: number}}
 */
export function calculateAddonsBreakdown(selectedKeys, pax) {
  const selected = selectedKeys instanceof Set ? selectedKeys : new Set(selectedKeys || []);
  const p = Math.max(0, Math.floor(Number(pax) || 0));
  const items = [];
  let total = 0;
  ADDONS.forEach((a) => {
    if (!selected.has(a.key)) return;
    const cost = a.perPax ? a.price * p : a.price;
    items.push({ key: a.key, name: a.name, cost, perPax: a.perPax, price: a.price });
    total += cost;
  });
  return { items, total };
}

/** 3% service fee (rounded to nearest peso). */
export function serviceFee(subtotal) {
  return Math.round(Math.max(0, subtotal) * SERVICE_FEE_RATE);
}
