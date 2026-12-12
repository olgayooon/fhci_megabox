/**
 * Experiment 2 (설계서 2.4) 회차/좌석 데이터. 설계서 2.1은 "좌석선택 화면:
 * 실험 3과 공통으로 쓴다"고 명시하므로, 실험 2도 실험 3·메인 플로우와 같은
 * 실제 소형관(src/lib/seatLayout.ts, 참고 레포 추출 데이터, 210석 A~M)을
 * 쓴다 — 171석(9x19) 가상 그리드는 쓰지 않는다.
 *
 * 찾아야 할 구역은 설계서 2.3 원안의 "스크린 앞쪽 가운데"가 아니라
 * "오른쪽 벽에 붙어있는 세로 중간쯤 좌석"(F~H행, 15~16열)으로 바꿨다 —
 * 참가자가 인원선택 바텀시트의 좌석 분포 미니맵만 보고도 그 자리가
 * 비어있는지 가늠할 수 있는지(이 실험이 실제로 측정하려는 것)를 테스트
 * 하려면, 좌표가 화면·미니맵 양쪽에서 똑같이 눈에 띄게 설명 가능해야
 * 한다 — 미니맵에서 바로 보이는 "오른쪽 끝, 세로 한가운데"가 "스크린
 * 앞쪽"보다 훨씬 명확하다. F~H행(13개 행 중 정중앙 G행 기준 위아래 한
 * 행씩)은 실제 데이터에서도 1~16열이 통로 없이 이어져 있고, 15~16열은
 * 두 번째 통로(14열 뒤) 다음에 오는 벽쪽 마지막 2열 블록과 정확히
 * 일치한다. 정답 회차 각 세트에서 하나씩만 그 구역에 나란히 빈 두
 * 자리가 있고, 나머지 4개 회차는 그 구역이 모두 예약되어 있다.
 *
 * 파일럿 피드백(2026-12-13): 원래는 두 세트 모두 4번째 회차가 정답이라,
 * 화면 1에서 "네 번째 회차가 정답이었다"를 외우면 화면 2에서도 그대로
 * 맞힐 수 있었다. 그래서 세트별 정답 회차 위치를 다르게 뒀다
 * (ANSWER_ROUND_INDEX_BY_DATASET: X는 4번째, Y는 2번째). 세트 Y의
 * 기존 4번째 회차 잔여석(72석)은 세트 X의 정답 회차 잔여석(79석)과
 * 너무 비슷해 "잔여석이 70~80대인 회차가 정답"이라는 잘못된 지름길
 * 패턴을 만들 수 있어, 50석으로 멀찍이 떨어뜨렸다(더 이상 두 세트
 * 어느 쪽의 정답 회차도 아니므로 평범한 비정답 회차로만 보이면 된다).
 *
 * 잔여석 숫자는 설계서의 171석 기준 제안값(세트 X: 116, 98, 42, 64, 7 /
 * 세트 Y: 108, 91, 47, 59, 9)을 같은 점유율로 210석 기준으로 다시 환산한
 * 값이다(세트 Y의 4번째 값만 위 사유로 추가 조정). 구역 밖 좌석의 예약
 * 여부는 설계서가 정하지 않아, 표의 잔여석 합계를 그대로 맞추는 선에서
 * 임의로(좌석 목록 순서대로) 채웠다 — 실제 메가박스 데이터가 아니라
 * 과제 재현용 근사치.
 */

import { SMALL_HALL_SEATS, SMALL_HALL_DISABLED } from "@/lib/seatLayout";

export type Dataset = "X" | "Y";
export type Variant = "A" | "B";

export const CENTER_ROWS = ["F", "G", "H"];
// 파일럿 피드백: 참가자가 첫 화면에서 외운 자리를 두 번째 화면에서도 그대로
// 재사용하지 못하도록(화면 간 위치 기억 혼입 방지), 변형 A는 왼쪽 벽, 변형
// B는 오른쪽 벽을 타깃 구역으로 둔다 — F~H행은 양쪽 모두 1~16열이 통로 없이
// 이어져 있어 좌우가 구조적으로 대칭이다.
export const TARGET_COLS: Record<Variant, number[]> = { A: [1, 2], B: [15, 16] };
// 타깃 열 바로 옆까지 넓게 강제 예약해서(파일럿 피드백: "정답으로
// 오인될만한 것들 지우고"), 미니맵에서 타깃 구역과 혼동될 만한 다른 빈
// 공간이 벽 쪽에 남지 않게 한다.
const EXCLUSION_COLS: Record<Variant, number[]> = { A: [1, 2, 3, 4], B: [13, 14, 15, 16] };
export const ANSWER_SEATS_BY_VARIANT: Record<Variant, [string, string]> = {
  A: ["G1", "G2"],
  B: ["G15", "G16"],
};

export const TOTAL_SEATS = SMALL_HALL_SEATS.length; // 210, 실제 소형관과 공통

function isInCols(row: string, col: number, cols: number[]) {
  return CENTER_ROWS.includes(row) && cols.includes(col);
}

// 171석 기준 설계서 제안값을, 같은 점유율로 210석 기준으로 다시 환산한 값
// (예: 116/171 ≈ 142/210).
const REMAINING_X = [142, 120, 52, 79, 9];
const REMAINING_Y = [133, 112, 58, 50, 11]; // 4번째 값(옛 72)을 X의 정답 잔여석(79)과 안 헷갈리게 50으로 조정 — 더 이상 정답 회차가 아니므로
const TIMES_X = ["09:00", "12:00", "15:00", "18:00", "21:00"];
const TIMES_Y = ["11:00", "14:00", "17:00", "20:00", "23:00"];
// 세트마다 정답 회차 위치를 다르게 둬서, 화면 1에서 "몇 번째 회차가
// 정답이었다"를 외워도 화면 2에서 그대로 통하지 않게 한다.
export const ANSWER_ROUND_INDEX: Record<Dataset, number> = { X: 3, Y: 1 }; // X: 4번째, Y: 2번째 (0-indexed)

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
export function bookedSeatsFor(dataset: Dataset, roundIndex: number, variant: Variant = "B"): Set<string> {
  const rounds = roundsFor(dataset);
  const round = rounds[roundIndex];
  const isAnswerRound = roundIndex === ANSWER_ROUND_INDEX[dataset];
  const answerSeats = ANSWER_SEATS_BY_VARIANT[variant];

  const exclusionCols = EXCLUSION_COLS[variant];
  const exclusionSeatIds = SMALL_HALL_SEATS.filter((s) => isInCols(s.row, s.col, exclusionCols)).map((s) => s.id);
  const freeInExclusion = isAnswerRound ? new Set(answerSeats) : new Set<string>();

  const outsideBookableIds = SMALL_HALL_SEATS.filter((s) => !exclusionSeatIds.includes(s.id) && !SMALL_HALL_DISABLED.has(s.id)).map(
    (s) => s.id,
  );

  const booked = new Set<string>(SMALL_HALL_DISABLED);
  exclusionSeatIds.forEach((id) => {
    if (!freeInExclusion.has(id)) booked.add(id);
  });

  const exclusionRemaining = freeInExclusion.size;
  const outsideRemainingNeeded = round.remaining - exclusionRemaining;
  const outsideBookedCount = Math.max(0, outsideBookableIds.length - outsideRemainingNeeded);
  for (let i = 0; i < outsideBookedCount; i++) booked.add(outsideBookableIds[i]);

  return booked;
}

export function isWithinTarget(seatId: string, variant: Variant = "B"): boolean {
  const row = seatId.match(/^[A-Z]+/)?.[0] ?? "";
  const col = Number(seatId.slice(row.length));
  return isInCols(row, col, TARGET_COLS[variant]);
}
