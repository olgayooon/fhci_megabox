/**
 * Shared helper for turning a showtime's "예매가능/전체" counts into a
 * concrete booked-seat pattern over a fixed physical seat layout — used by
 * both the 인원선택 바텀시트's seat-distribution minimap and the actual
 * 좌석선택 screen, so the two views agree on roughly how full a showtime
 * is (and, since both pass the same seat list and seed, actually render
 * the exact same booked seats, not just the same ratio). There's no real
 * per-seat booking data (the design doc only gives remaining/total
 * counts), so this fills a *ratio* of the layout's seat cells — ordered
 * so seats closest to the hall's center (the ones that sell first in a
 * real theater) are booked before the edges, with a little seeded noise
 * so the boundary isn't a perfectly smooth ring, plus a small number of
 * swapped-back seats so a few center seats stay open (취소표 등) and a few
 * edge seats sell early rather than every central seat always being
 * taken — picked deterministically from a seed (typically "극장|회차") so
 * the same showtime always renders the same pattern.
 */

export type OccupancySeat = { id: string; x: number; y: number };

function hashString(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0;
  return h;
}

// Deterministic pseudo-random float in [0, 1), seeded from an arbitrary
// string key (not a shuffle — just one value per key).
function seededFloat01(key: string): number {
  return (hashString(key) >>> 0) / 4294967296;
}

// How far (in px) the seed noise can nudge a seat's center-distance rank —
// roughly two seat pitches, enough to blur the booked/open boundary into a
// ragged edge instead of a smooth ring, without overriding the overall
// center-out tendency.
const JITTER_PX = 60;

// Fraction of the booked set that gets swapped back open (and replaced by
// an equal number of further-out seats) so the center isn't a solid block
// — a handful of center 취소표/빈자리 and a handful of early edge sales.
const EXCHANGE_FRACTION = 0.12;
const MIN_EXCHANGES = 2;

/**
 * Returns the subset of `seats` to mark as booked so that the booked
 * fraction matches `(totalSeats - remainingSeats) / totalSeats`, chosen
 * deterministically from `seedKey`, favoring seats near the hall's center
 * but never claiming the entire center block.
 */
export function bookedSeatIds(seats: OccupancySeat[], remainingSeats: number, totalSeats: number, seedKey: string): Set<string> {
  const bookedCount = Math.min(
    seats.length,
    Math.max(0, Math.round(((totalSeats - remainingSeats) / Math.max(1, totalSeats)) * seats.length)),
  );
  if (bookedCount <= 0 || seats.length === 0) return new Set();

  const centerX = seats.reduce((sum, s) => sum + s.x, 0) / seats.length;
  const centerY = seats.reduce((sum, s) => sum + s.y, 0) / seats.length;

  const ranked = seats
    .map((seat) => {
      const dx = seat.x - centerX;
      const dy = seat.y - centerY;
      const distance = Math.sqrt(dx * dx + dy * dy);
      const jitter = (seededFloat01(`${seedKey}|${seat.id}`) - 0.5) * JITTER_PX;
      return { seat, rank: distance + jitter };
    })
    .sort((a, b) => a.rank - b.rank);

  const booked = ranked.slice(0, bookedCount).map(({ seat }) => seat);
  const open = ranked.slice(bookedCount).map(({ seat }) => seat);

  const exchangeCount = open.length === 0 ? 0 : Math.max(MIN_EXCHANGES, Math.round(booked.length * EXCHANGE_FRACTION));
  for (let i = 0; i < exchangeCount && booked.length > 0 && open.length > 0; i++) {
    const bIndex = Math.floor(seededFloat01(`${seedKey}|swap-booked|${i}`) * booked.length);
    const oIndex = Math.floor(seededFloat01(`${seedKey}|swap-open|${i}`) * open.length);
    const freed = booked[bIndex];
    booked[bIndex] = open[oIndex];
    open[oIndex] = freed;
  }

  return new Set(booked.map((seat) => seat.id));
}
