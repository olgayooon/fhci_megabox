/**
 * Experiment 2 (설계서 2.4) 회차/좌석 데이터. 설계서 2.1은 "좌석선택 화면:
 * 실험 3과 공통으로 쓴다"고 명시하므로, 실험 2도 실험 3·메인 플로우와 같은
 * 실제 소형관(src/lib/seatLayout.ts, 참고 레포 추출 데이터, 210석 A~M)을
 * 쓴다 — 171석(9x19) 가상 그리드는 쓰지 않는다. "앞쪽 가운데 구역"은
 * 설계서 2.3의 제안(B~D행, 7~13열)을 그대로, 이 실제 좌석판 위에 적용한다
 * (B~D행은 실제 데이터에서도 1~16열이 통로 없이 이어져 있어 7~13열이
 * 그대로 들어맞는다). 4번째 회차만 그 구역에 나란히 빈 두 자리(C9, C10)가
 * 있고, 나머지 4개 회차는 그 구역이 모두 예약되어 있다. 잔여석 숫자는
 * 설계서의 171석 기준 제안값(세트 X: 116, 98, 42, 64, 7 / 세트 Y: 108, 91,
 * 47, 59, 9)을 같은 점유율로 210석 기준으로 다시 환산한 값이다. 구역 밖
 * 좌석의 예약 여부는 설계서가 정하지 않아, 표의 잔여석 합계를 그대로
 * 맞추는 선에서 임의로(좌석 목록 순서대로) 채웠다 — 실제 메가박스
 * 데이터가 아니라 과제 재현용 근사치.
 */

import { SMALL_HALL_SEATS, SMALL_HALL_DISABLED } from "@/lib/seatLayout";

export type Dataset = "X" | "Y";

export const CENTER_ROWS = ["B", "C", "D"];
export const CENTER_COLS = [7, 8, 9, 10, 11, 12, 13];

export const TOTAL_SEATS = SMALL_HALL_SEATS.length; // 210, 실제 소형관과 공통

function isCenter(row: string, col: number) {
  return CENTER_ROWS.includes(row) && CENTER_COLS.includes(col);
}

const CENTER_SEAT_IDS = SMALL_HALL_SEATS.filter((s) => isCenter(s.row, s.col)).map((s) => s.id);
const OUTSIDE_BOOKABLE_IDS = SMALL_HALL_SEATS.filter((s) => !isCenter(s.row, s.col) && !SMALL_HALL_DISABLED.has(s.id)).map(
  (s) => s.id,
);

// 171석 기준 설계서 제안값을, 같은 점유율로 210석 기준으로 다시 환산한 값
// (예: 116/171 ≈ 142/210).
const REMAINING_X = [142, 120, 52, 79, 9];
const REMAINING_Y = [133, 112, 58, 72, 11];
const TIMES_X = ["09:00", "12:00", "15:00", "18:00", "21:00"];
const TIMES_Y = ["10:00", "13:00", "16:00", "19:00", "22:00"];
export const ANSWER_ROUND_INDEX = 3; // 4번째 회차 (0-indexed)
const ANSWER_SEATS_IN_CENTER = ["C9", "C10"]; // round 4 전용, 나란히 비는 두 자리

export type Round = { index: number; time: string; endTime: string; remaining: number; total: number };

function addHours(time: string, hours: number) {
  const [h, m] = time.split(":").map(Number);
  const total = h * 60 + m + hours * 60 + 10;
  const hh = Math.floor(total / 60) % 24;
  const mm = total % 60;
  return `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
}

export function roundsFor(dataset: Dataset): Round[] {
  const times = dataset === "Y" ? TIMES_Y : TIMES_X;
  const remaining = dataset === "Y" ? REMAINING_Y : REMAINING_X;
  return times.map((time, i) => ({ index: i, time, endTime: addHours(time, 2), remaining: remaining[i], total: TOTAL_SEATS }));
}

/** Booked-seat ids for one round, hitting its `remaining` total exactly. 장애인석(A5/A6)은 항상 예약됨으로 포함한다. */
export function bookedSeatsFor(dataset: Dataset, roundIndex: number): Set<string> {
  const rounds = roundsFor(dataset);
  const round = rounds[roundIndex];
  const isAnswerRound = roundIndex === ANSWER_ROUND_INDEX;

  const centerFree = isAnswerRound ? new Set(ANSWER_SEATS_IN_CENTER) : new Set<string>();
  const booked = new Set<string>(SMALL_HALL_DISABLED);

  CENTER_SEAT_IDS.forEach((id) => {
    if (!centerFree.has(id)) booked.add(id);
  });

  const centerRemaining = centerFree.size;
  const outsideRemainingNeeded = round.remaining - centerRemaining;
  const outsideBookedCount = Math.max(0, OUTSIDE_BOOKABLE_IDS.length - outsideRemainingNeeded);
  for (let i = 0; i < outsideBookedCount; i++) booked.add(OUTSIDE_BOOKABLE_IDS[i]);

  return booked;
}

export function isWithinCenter(seatId: string): boolean {
  const row = seatId.match(/^[A-Z]+/)?.[0] ?? "";
  const col = Number(seatId.slice(row.length));
  return isCenter(row, col);
}
