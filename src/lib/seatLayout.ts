/**
 * Real seat-chart geometry extracted from
 * https://github.com/ndog-bcat/megabox_a-b/tree/main/docs/select_seat —
 * the small hall (210 seats, A~M) and big hall (342 seats, A~O) the
 * reference repo captured from the live Megabox mobile site/app. Used to
 * unify every seat-chart screen in this app (실험 3's SeatGridTask, the
 * main booking flow's SeatSelectScreen, and the 인원선택 바텀시트's
 * distribution preview) onto the same physical layout instead of each
 * inventing its own approximate grid.
 *
 * Row/column lists, pixel pitch (34px) and aisle positions below are read
 * directly off the reference's extracted `index.html` (each seat's
 * `left`/`top`/`rownm`/`seatno`), not guessed.
 */

export type SeatPos = { id: string; row: string; col: number; x: number; y: number; rowBand: number; colBand: number };
// rotateDeg orients a single left-pointing "exit" arrow glyph (the
// reference's own ico-exit-left.png) to read correctly for each side —
// mirrors how the reference itself builds ico-exit-right/-top by CSS
// `transform: rotate(...)` on the same two source images instead of
// drawing four separate icons.
export type DoorMarker = { x: number; y: number; label: string; rotateDeg: number };

// Shared across every screen that can show either hall (main 좌석선택 flow,
// Experiment 3, and the 인원선택 바텀시트's distribution preview) so they
// agree on which auditorium a given showtime actually uses.
export type HallSize = "small" | "big";

const PITCH = 34;
export const SEAT_PITCH = PITCH;
export const SEAT_SIZE = 30;

// The reference always leaves a 2-pitch band (68px) clear on every edge of
// the seat canvas before the first row/column, for the 출입구 (entrance/
// exit) markers it draws there — confirmed by both of its captures
// (small- and big-hall `index.html`), where every seat's real pixel
// position starts at left:68px / top:68px rather than 0. Seats never sit
// flush against the canvas edge.
const MARGIN = PITCH * 2;

function range(from: number, to: number): number[] {
  return Array.from({ length: to - from + 1 }, (_, i) => from + i);
}

// ---- Small hall (210 seats, A~M) ----
export const SMALL_HALL_ROWS = "ABCDEFGHIJKLM".split("");
const SMALL_HALL_COLS: Record<string, number[]> = {
  A: [...range(1, 6), ...range(8, 16)], // A7 is a structural gap in the source data
  B: range(1, 16),
  C: range(1, 16),
  D: range(1, 16),
  E: range(1, 16),
  F: range(1, 16),
  G: range(1, 16),
  H: range(1, 16),
  I: range(1, 16),
  J: range(1, 18),
  K: range(1, 18),
  L: range(1, 18),
  M: [...range(1, 9), ...range(15, 18)], // M10–M14 is a structural gap
};
const SMALL_HALL_AISLES = [4, 14]; // extra pitch-width gap after these column numbers
export const SMALL_HALL_DISABLED = new Set(["A5", "A6"]); // 장애인석

// ---- Big hall (342 seats, A~O) ----
export const BIG_HALL_ROWS = "ABCDEFGHIJKLMNO".split("");
const BIG_HALL_COLS: Record<string, number[]> = Object.fromEntries(
  BIG_HALL_ROWS.map((row) => [
    row,
    row === "O" ? [...range(1, 7), 10, 11, ...range(13, 23)] : range(1, 23), // O lacks 8, 9, 12
  ]),
);
const BIG_HALL_AISLES = [5, 18];
export const BIG_HALL_DISABLED = new Set(["O10", "O11", "O13", "O14"]); // 장애인석

function colX(col: number, aisles: number[]) {
  let x = (col - 1) * PITCH;
  for (const a of aisles) if (col > a) x += PITCH;
  return x;
}

/** Mirrors the reference's `partitions()`: splits sorted pixel values into
 * ~4-wide bands, starting a new block wherever the gap is a real aisle
 * (more than 1.5x the normal pitch) rather than just another seat. */
function pixelPartitions(values: number[], target = 4): number[][] {
  const sorted = [...new Set(values)].sort((a, b) => a - b);
  const steps = sorted.slice(1).map((x, i) => x - sorted[i]).filter((x) => x > 0);
  const pitch = Math.min(...steps);
  const blocks: number[][] = [];
  let block: number[] = [];
  sorted.forEach((x, i) => {
    if (i && x - sorted[i - 1] > pitch * 1.5) {
      blocks.push(block);
      block = [];
    }
    block.push(x);
  });
  if (block.length) blocks.push(block);

  return blocks.flatMap((items) => {
    const count = Math.ceil(items.length / target);
    const size = Math.floor(items.length / count);
    const extra = items.length % count;
    let offset = 0;
    return Array.from({ length: count }, (_, i) => {
      const chunk = items.slice(offset, offset + size + (i < extra ? 1 : 0));
      offset += chunk.length;
      return chunk;
    });
  });
}

function bandLookup(values: number[], target = 4): Map<number, number> {
  const bands = pixelPartitions(values, target);
  const lookup = new Map<number, number>();
  bands.forEach((band, i) => band.forEach((v) => lookup.set(v, i)));
  return lookup;
}

function buildHallSeats(rows: string[], colsByRow: Record<string, number[]>, aisles: number[]): SeatPos[] {
  const rawSeats = rows.flatMap((row, rowIndex) =>
    colsByRow[row].map((col) => ({
      id: `${row}${col}`,
      row,
      col,
      x: colX(col, aisles) + MARGIN,
      y: rowIndex * PITCH + MARGIN,
    })),
  );
  // 파일럿 피드백(2026-12-13): 열(가로) 구역이 기본 target=4로는 3~4칸씩
  // 너무 잘게 쪼개졌다("3열씩 끊어지는 게 너무 적다"). target=5로 올려서
  // 소형관은 4구역(4/5/5/4칸), 대형관은 5구역(5/5/4/4/5칸)으로 더 넓게
  // 묶이게 했다 — 행(세로) 구역은 그대로 둔다.
  const colBandOf = bandLookup(rawSeats.map((s) => s.x), 5);
  const rowBandOf = bandLookup(rawSeats.map((s) => s.y));
  return rawSeats.map((s) => ({ ...s, colBand: colBandOf.get(s.x)!, rowBand: rowBandOf.get(s.y)! }));
}

export const SMALL_HALL_SEATS: SeatPos[] = buildHallSeats(SMALL_HALL_ROWS, SMALL_HALL_COLS, SMALL_HALL_AISLES);
export const BIG_HALL_SEATS: SeatPos[] = buildHallSeats(BIG_HALL_ROWS, BIG_HALL_COLS, BIG_HALL_AISLES);

// Trailing margin mirrors the leading one so doors/exits read as a band on
// every edge, not just top-left (the reference's own trailing margins vary
// seat-by-seat per real room; a symmetric band is the faithful simplification).
export const SMALL_HALL_WIDTH = Math.max(...SMALL_HALL_SEATS.map((s) => s.x)) + SEAT_SIZE + MARGIN;
export const SMALL_HALL_HEIGHT = Math.max(...SMALL_HALL_SEATS.map((s) => s.y)) + SEAT_SIZE + MARGIN;
export const BIG_HALL_WIDTH = Math.max(...BIG_HALL_SEATS.map((s) => s.x)) + SEAT_SIZE + MARGIN;
export const BIG_HALL_HEIGHT = Math.max(...BIG_HALL_SEATS.map((s) => s.y)) + SEAT_SIZE + MARGIN;

// 출입구 (entrance/exit) markers, placed in the margin bands above. Small
// hall only shows a left + screen-side door in the reference capture (no
// right-side exit); big hall shows all three — reproduced here as the
// same split rather than guessing one uniform rule for every hall size.
// Reference's real capture (both halls) puts 좌측/우측 출입구 at top:34px —
// the same top-margin band as 상단측 출입구 (top:34px / 68px), not centered
// down the full canvas height. All three doors cluster near the top edge,
// by the screen, not spread along each side's full length.
export const SMALL_HALL_DOORS: DoorMarker[] = [
  { x: MARGIN / 2, y: MARGIN / 2, label: "좌측 출입구", rotateDeg: 0 },
  { x: SMALL_HALL_WIDTH / 2, y: MARGIN / 2, label: "상단측 출입구", rotateDeg: 90 },
];
export const BIG_HALL_DOORS: DoorMarker[] = [
  { x: MARGIN / 2, y: MARGIN / 2, label: "좌측 출입구", rotateDeg: 0 },
  { x: BIG_HALL_WIDTH - MARGIN / 2, y: MARGIN / 2, label: "우측 출입구", rotateDeg: 180 },
  { x: BIG_HALL_WIDTH / 2, y: MARGIN / 2, label: "상단측 출입구", rotateDeg: 90 },
];
