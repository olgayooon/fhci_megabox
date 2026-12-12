/**
 * Participant/group assignment and per-experiment version & dataset
 * ordering, per the design doc's "0.4 세션 구조와 카운터밸런싱":
 * - participant_no increments per browser (no server counter yet — this is
 *   a client-only stand-in), odd → group 1, even → group 2.
 * - Each experiment's version order (which of A/B is performed first) is
 *   fixed per group by the doc's table.
 * - Dataset is tied to *attempt order*, not version: whichever version a
 *   participant performs first uses dataset X, the second uses dataset Y.
 */

export type Group = "1" | "2";

const PARTICIPANT_NO_KEY = "megabox_exp_participant_no";
const GROUP_KEY = "megabox_exp_group";

export function assignParticipant(forceGroup?: Group): { participantNo: number; group: Group } {
  if (typeof window === "undefined") return { participantNo: 1, group: forceGroup ?? "1" };

  const storedGroup = window.localStorage.getItem(GROUP_KEY) as Group | null;
  const storedNo = Number(window.localStorage.getItem(PARTICIPANT_NO_KEY));

  if (storedGroup && storedNo) {
    return { participantNo: storedNo, group: forceGroup ?? storedGroup };
  }

  // No server counter yet: fall back to a random odd/even draw so repeat
  // visits in the same browser stay consistent (설계서 0.4's "완료자 기준
  // 수동 배정" is the ?group= override below).
  const participantNo = Math.floor(Math.random() * 1_000_000) + 1;
  const group: Group = forceGroup ?? (participantNo % 2 === 1 ? "1" : "2");
  window.localStorage.setItem(PARTICIPANT_NO_KEY, String(participantNo));
  window.localStorage.setItem(GROUP_KEY, group);
  return { participantNo, group };
}

export type ExperimentKey = "exp1" | "exp2" | "exp3" | "exp4";

// 설계서 0.4 "실험별 버전 순서" 표.
const VERSION_ORDER: Record<ExperimentKey, Record<Group, ["A", "B"] | ["B", "A"]>> = {
  exp1: { "1": ["A", "B"], "2": ["B", "A"] },
  exp2: { "1": ["B", "A"], "2": ["A", "B"] },
  exp3: { "1": ["A", "B"], "2": ["B", "A"] },
  exp4: { "1": ["B", "A"], "2": ["A", "B"] },
};

export function versionsFor(experiment: ExperimentKey, group: Group): ["A", "B"] | ["B", "A"] {
  return VERSION_ORDER[experiment][group];
}

// 설계서 0.4: dataset은 버전이 아니라 "수행 순서"에 묶인다 — 1번째 수행은
// 세트 X, 2번째 수행은 세트 Y. 실험 4는 세트가 없음.
export function datasetForAttempt(attempt: 1 | 2): "X" | "Y" {
  return attempt === 1 ? "X" : "Y";
}

export function viewportTag(): string {
  if (typeof window === "undefined") return "";
  return `${window.innerWidth}x${window.innerHeight}`;
}
