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

// 파일럿 피드백(2026-12-13): 황금각으로 열밴드마다 전부 다른 색을 주니
// (큰 상영관은 열밴드가 8개) 색이 너무 많고 번잡해 보였다. 또한 이 B 변형의
// 과제 자체가 "미니맵에 빨간 점으로 표시된 정답 좌석"을 찾는 것이라, 구역
// 색에 빨간 계열이 섞이면 정답 표시와 헷갈린다. 그래서 4가지 색(파랑·노랑·
// 보라·청록, 빨간/주황 계열은 전혀 없음)만 4칸마다 반복해서 쓰도록 되돌렸다
// — 바로 옆 열밴드끼리는 늘 다른 색이 오고, 전체 색 가짓수는 적게 유지된다.
const HUES = [230, 70, 285, 150];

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
  // 체커보드의 "쉬는" 칸(quiet)은 원래 설계대로 같은 구역 색을 옅게 섞어
  // 둔다 — 예매가능 좌석에서 색을 완전히 빼는 건 예매불가(booked) 좌석
  // 쪽 얘기였고, booked 좌석은 SeatButton/SeatMinimap에서 애초에 이
  // zonePalette를 거치지 않고 항상 단색 회색으로만 그려진다.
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
