/**
 * Seat-pairing rules shared by every seat map in this app, ported from
 * https://ndog-bcat.github.io/megabox_a-b/.../interactions.js: clicking a
 * seat auto-selects a neighbor alongside it whenever 2+ seats are still
 * needed, chosen by walking to the free block's left edge and pairing by
 * that block's parity (so pairs land consistently without crossing an
 * aisle or an already-booked/selected seat).
 */

export type PairableSeat = { id: string; row: string; booked: boolean; x: number };

export function freeNeighbor<T extends PairableSeat>(
  seats: T[],
  pitch: number,
  seat: T,
  direction: 1 | -1,
  selectedIds: Set<string>,
): T | undefined {
  return seats.find(
    (n) =>
      n.id !== seat.id &&
      n.row === seat.row &&
      !n.booked &&
      !selectedIds.has(n.id) &&
      Math.abs(n.x - seat.x - direction * pitch) < 1,
  );
}

export function findPartner<T extends PairableSeat>(
  seats: T[],
  pitch: number,
  seat: T,
  selectedIds: Set<string>,
): T | null {
  let left = seat;
  let index = 0;
  let previous = freeNeighbor(seats, pitch, left, -1, selectedIds);
  while (previous) {
    left = previous;
    index++;
    previous = freeNeighbor(seats, pitch, left, -1, selectedIds);
  }
  const direction: 1 | -1 = index % 2 === 0 ? 1 : -1;
  return (
    freeNeighbor(seats, pitch, seat, direction, selectedIds) ??
    freeNeighbor(seats, pitch, seat, direction === 1 ? -1 : 1, selectedIds) ??
    null
  );
}
