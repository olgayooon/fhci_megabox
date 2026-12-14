/**
 * Participant/group assignment and per-experiment version & dataset
 * ordering, per the design doc's "0.4 세션 구조와 카운터밸런싱":
 * - participant_no/group now come from POST /api/participant (백엔드
 *   연동 계획서.md), which counts the Participants sheet tab's rows to
 *   assign the next number and alternates odd → group 1, even → group 2.
 * - A browser that already has a cached assignment (same tab, refresh)
 *   reuses it instead of asking the server again, so a participant mid-
 *   session doesn't get reassigned.
 * - If the server call fails (network/backend not configured yet), falls
 *   back to the old client-random odd/even draw so a session can still
 *   run standalone.
 * - Each experiment's version order (which of A/B is performed first) is
 *   fixed per group by the doc's table.
 * - Dataset is tied to *attempt order*, not version: whichever version a
 *   participant performs first uses dataset X, the second uses dataset Y.
 */

export type Group = "1" | "2";

const PARTICIPANT_NO_KEY = "megabox_exp_participant_no";
const GROUP_KEY = "megabox_exp_group";
const PROGRESS_KEY = "megabox_exp_progress";

/**
 * 같은 기기/브라우저로 여러 번 테스트할 때, 저장된 참가자 번호가 계속
 * 재사용되는 바람에 Participants 탭에 새 행이 안 생기는 문제를 피하려면
 * 다음 테스트 전에 이걸 호출해 캐시를 지워야 한다(/session?reset=1 로
 * 접속하면 자동으로 호출된다).
 */
export function clearStoredIdentity() {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(PARTICIPANT_NO_KEY);
  window.localStorage.removeItem(GROUP_KEY);
  clearProgress();
}

/**
 * 새로고침하거나 실수로 뒤로가기 했다가 다시 들어오면 세션 전체가 맨 처음
 * (시작 화면)으로 되돌아가던 문제(2026-12-14 피드백)를 고치기 위해 추가.
 * 참가자 번호/그룹과 달리 세션 중 계속 바뀌는 값이라, "지금까지 진행한
 * 지점"을 localStorage에 같이 저장해 뒀다가 페이지가 다시 열릴 때 그
 * 지점부터 이어서 보여준다. 과제 내부의 세부 입력(예: 이미 고른 좌석)까지
 * 복원하진 않으므로, 새로고침하면 "하던 과제"의 과제 안내 화면부터 다시
 * 시작하지만, 그 전에 끝낸 실험·설문은 다시 하지 않아도 된다.
 */
export type SessionProgress = {
  phase: string;
  expIndex: number;
  versionIndex: 0 | 1;
  roundIndex: number;
  device: "iOS" | "Android" | "기타" | "";
};

export function loadProgress(): SessionProgress | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(PROGRESS_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as SessionProgress;
  } catch {
    return null;
  }
}

export function saveProgress(progress: SessionProgress) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
}

export function clearProgress() {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(PROGRESS_KEY);
}

export async function assignParticipant(forceGroup?: Group): Promise<{ participantNo: number; group: Group }> {
  if (typeof window === "undefined") return { participantNo: 1, group: forceGroup ?? "1" };

  const storedGroup = window.localStorage.getItem(GROUP_KEY) as Group | null;
  const storedNo = Number(window.localStorage.getItem(PARTICIPANT_NO_KEY));

  if (storedGroup && storedNo) {
    return { participantNo: storedNo, group: forceGroup ?? storedGroup };
  }

  try {
    const res = await fetch("/api/participant", { method: "POST" });
    if (!res.ok) throw new Error(`status ${res.status}`);
    const data = (await res.json()) as { participantNo: number; group: Group };
    const group: Group = forceGroup ?? data.group;
    window.localStorage.setItem(PARTICIPANT_NO_KEY, String(data.participantNo));
    window.localStorage.setItem(GROUP_KEY, group);
    return { participantNo: data.participantNo, group };
  } catch {
    // Server unreachable (or not configured yet) — fall back to a random
    // odd/even draw so repeat visits in the same browser stay consistent
    // (설계서 0.4's "완료자 기준 수동 배정" is the ?group= override above).
    const participantNo = Math.floor(Math.random() * 1_000_000) + 1;
    const group: Group = forceGroup ?? (participantNo % 2 === 1 ? "1" : "2");
    window.localStorage.setItem(PARTICIPANT_NO_KEY, String(participantNo));
    window.localStorage.setItem(GROUP_KEY, group);
    return { participantNo, group };
  }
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
