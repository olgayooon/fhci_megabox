/**
 * 4x4 zone grid for the seat-grid experiment's B variant, ported from
 * https://ndog-bcat.github.io/megabox_a-b/.../zones.js: seats are grouped
 * into ~4x4 "bands" (last band in each axis may be smaller when the seat
 * count doesn't divide evenly), each band gets a hue from its *column*
 * band index, and a checkerboard of (rowBand + colBand) parity switches
 * between a brighter "colored" tone and a duller "quiet" tone — so color
 * encodes left-right position and the light/dark checkerboard (not a pure
 * per-row rule) encodes the rest.
 */

export type ZonePalette = {
  colored: boolean;
  fill: string;
  edge: string;
  seatFill: string;
  miniFill: string;
};

// Same column-color hues as the reference (cycled every 5 column bands).
const HUES = [190, 95, 245, 350, 45];

/** Sizes of each band when splitting `count` items into ~`target`-sized
 * groups, last-band-smaller when it doesn't divide evenly (reference's
 * `partitions`/band math, simplified since our seat grids have no gaps). */
export function bandSizes(count: number, target = 4): number[] {
  const chunks = Math.ceil(count / target);
  const size = Math.floor(count / chunks);
  const extra = count % chunks;
  return Array.from({ length: chunks }, (_, i) => size + (i < extra ? 1 : 0));
}

/** Cumulative start index of each band, e.g. sizes [4,4,3] -> [0,4,8,11]. */
export function bandStarts(sizes: number[]): number[] {
  const starts = [0];
  for (const s of sizes) starts.push(starts[starts.length - 1] + s);
  return starts;
}

export function bandIndexOf(index: number, starts: number[]): number {
  for (let b = 0; b < starts.length - 1; b++) {
    if (index < starts[b + 1]) return b;
  }
  return starts.length - 2;
}

export function zonePalette(rowBand: number, colBand: number): ZonePalette {
  const hue = HUES[colBand % HUES.length];
  const colored = (rowBand + colBand) % 2 === 0;
  return colored
    ? {
        colored,
        fill: `oklch(0.34 0.055 ${hue})`,
        edge: `oklch(0.60 0.065 ${hue} / .9)`,
        seatFill: `oklch(0.43 0.065 ${hue})`,
        miniFill: `oklch(0.76 0.10 ${hue})`,
      }
    : {
        colored,
        fill: `oklch(0.28 0.025 ${hue})`,
        edge: `oklch(0.45 0.03 ${hue} / .5)`,
        seatFill: `oklch(0.30 0.03 ${hue})`,
        miniFill: `oklch(0.72 0.04 ${hue})`,
      };
}
