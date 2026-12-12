"use client";

import { useMemo, useRef, useState } from "react";

import PhoneFrame from "@/components/phone/PhoneFrame";
import BlockedPopup from "@/components/experiments/BlockedPopup";
import TaskPromptButton, { TASK_PROMPT_SUBTITLE } from "@/components/experiments/TaskPromptButton";
import SeatSelectScreen from "@/components/screens/SeatSelectScreen";
import { SMALL_HALL_SEATS, BIG_HALL_SEATS, SMALL_HALL_DISABLED, BIG_HALL_DISABLED, SMALL_HALL_ROWS, BIG_HALL_ROWS } from "@/lib/seatLayout";
import { logEvent, type ExperimentContext } from "@/lib/experimentLog";
import { viewportTag } from "@/lib/sessionAssignment";

type Variant = "A" | "B";
type TaskId = "T1" | "T2";
type Dataset = "X" | "Y";

// 파일럿 피드백: T1도 T2와 같은 "미니맵에만 빨간 표시" 방식으로 통일한다
// (전에는 T1만 "가운데 세로줄에서 유일하게 빈 자리 찾기"로 달랐다).
// 소형관(T1)은 2사분면(좌상단: A~F행, 1~8열)에서, 대형관(T2)은 4사분면
// (우하단: I~O행, 12~23열)에서 각각 정답을 찾는다.
//
// 파일럿 피드백(2026-12-13): 1인 과제는 선택을 시작하기 전부터 "남은 인원
// 1명" 상태라서, 좌석선택 화면의 isBlocked()("짝 잃은 좌석 방지": 혼자
// 앉으면 옆자리가 고립되는 좌석을 미리 막음)가 화면 전체에서 즉시 작동해
// 화면이 지나치게 복잡해 보였다. 그래서 과제 인원을 2명으로 올렸다 — 남은
// 인원이 2명일 때는 이 차단이 걸리지 않고(remaining===1일 때만 동작),
// 정답 좌석을 클릭하면 findPartner()가 바로 옆 좌석을 자동으로 짝지어
// 선택해 주므로(실제 메가박스 앱과 동일한 동작) 참가자는 여전히 빨간
// 점이 찍힌 좌석 하나만 찾아 누르면 된다. 짝 좌석은 실제 좌석 배치와
// occupied 패턴으로 한 번 시뮬레이션해 확정한 값이라 임의로 바꾸지 않는다.
const TASK_T1_ANSWER: Record<Dataset, string> = { X: "C2", Y: "C6" };
const TASK_T1_PARTNER: Record<Dataset, string> = { X: "C3", Y: "C5" };

function taskT1(dataset: Dataset) {
  const answerSeat = TASK_T1_ANSWER[dataset];
  const partnerSeat = TASK_T1_PARTNER[dataset];
  const occupied = new Set(
    SMALL_HALL_SEATS.filter(
      (s) =>
        (s.row.charCodeAt(0) * 7 + s.col) % 5 === 0 &&
        s.id !== answerSeat &&
        s.id !== partnerSeat &&
        !SMALL_HALL_DISABLED.has(s.id),
    ).map((s) => s.id),
  );
  return {
    hall: "small" as const,
    people: 2,
    prompt: (
      <>
        왼쪽 위 전체 뷰에 <strong className="text-[#ff3b30]">빨간색으로 표시된 좌석</strong>을 찾아 선택하세요.
      </>
    ),
    occupied,
    answer: new Set([answerSeat, partnerSeat]),
    redDotSeat: answerSeat,
  };
}

const TASK_T2_ANSWER: Record<Dataset, string> = { X: "K20", Y: "L16" };
const TASK_T2_PARTNER: Record<Dataset, string> = { X: "K19", Y: "L17" };

function taskT2(dataset: Dataset) {
  const answerSeat = TASK_T2_ANSWER[dataset];
  const partnerSeat = TASK_T2_PARTNER[dataset];
  // A modest, deterministic occupancy pattern so the hall doesn't look
  // empty; the answer seat, its auto-paired partner, and 장애인석 are
  // always left out of it.
  const occupied = new Set(
    BIG_HALL_SEATS.filter(
      (s) =>
        (s.row.charCodeAt(0) * 7 + s.col) % 5 === 0 &&
        s.id !== answerSeat &&
        s.id !== partnerSeat &&
        !BIG_HALL_DISABLED.has(s.id),
    ).map((s) => s.id),
  );
  return {
    hall: "big" as const,
    people: 2,
    prompt: (
      <>
        왼쪽 위 전체 뷰에 <strong className="text-[#ff3b30]">빨간색으로 표시된 좌석</strong>을 찾아 선택하세요.
      </>
    ),
    occupied,
    answer: new Set([answerSeat, partnerSeat]),
    redDotSeat: answerSeat,
  };
}

// 설계서 3.4 "정답과의 거리: 오답 좌석과 정답 좌석 사이의 칸 수" — 행은
// ROWS 배열의 인덱스 차, 열은 좌석번호 차를 더한 맨해튼 거리로 센다.
function seatDistance(a: string, b: string, rows: string[]): number {
  const parse = (id: string) => {
    const row = id.match(/^[A-Z]+/)?.[0] ?? "";
    const col = Number(id.slice(row.length));
    return { rowIndex: rows.indexOf(row), col };
  };
  const pa = parse(a);
  const pb = parse(b);
  return Math.abs(pa.rowIndex - pb.rowIndex) + Math.abs(pa.col - pb.col);
}

type Step = "intro" | "active" | "done";

/**
 * Experiment 3 — 좌석선택 전체 뷰 비교 (설계서 3장 / seat-grid AI guide).
 * 메인 플로우의 SeatSelectScreen을 그대로 재사용한다(실제 좌석 지오메트리,
 * 출입구 아이콘, 미니맵, 인원변경 시트 등 지금까지의 모든 비주얼 수정이
 * 자동으로 함께 반영됨) — zoneGrid prop 하나만 다르게 넘겨서 A(움직이는
 * 보라 뷰포트 박스)/B(고정 4x4 구역 색)를 가른다. Task는 T1(소형관, 2사분면
 * 좌상단에서 미니맵이 빨갛게 표시하는 좌석 찾기) 또는 T2(대형관, 4사분면
 * 우하단에서 미니맵이 빨갛게 표시하는 좌석 찾기) — 둘 다 성인 2명(빨간
 * 점이 찍힌 좌석을 누르면 옆 좌석이 자동으로 짝지어 선택된다).
 */
export default function SeatGridTask({
  variant,
  task = "T1",
  dataset = "X",
  participantId,
  participantNo,
  group,
  versionOrder,
  onExit,
}: {
  variant: Variant;
  task?: TaskId;
  dataset?: Dataset;
  participantId?: string;
  participantNo?: number;
  group?: string;
  versionOrder?: 1 | 2;
  onExit?: () => void;
}) {
  const taskConfig = useMemo(() => (task === "T1" ? taskT1(dataset) : taskT2(dataset)), [task, dataset]);
  const bookedSeatOverride = useMemo(
    () => new Set([...taskConfig.occupied, ...(task === "T1" ? SMALL_HALL_DISABLED : BIG_HALL_DISABLED)]),
    [taskConfig, task],
  );

  const ctx: ExperimentContext = useMemo(
    () => ({
      participantId,
      participantNo,
      group,
      versionOrder,
      experiment: "exp3_seat_grid",
      version: variant,
      dataset,
      taskId: task,
      viewport: viewportTag(),
    }),
    [participantId, participantNo, group, versionOrder, variant, dataset, task],
  );

  const [step, setStep] = useState<Step>("intro");
  const [blocked, setBlocked] = useState(false);

  const taskStartRef = useRef(0);
  const firstSeatLoggedRef = useRef(false);
  // 과제 다시보기 팝업을 보는 동안은 시간 측정에서 빼기 위한 누적값.
  const pausedStartRef = useRef<number | null>(null);
  const totalPausedRef = useRef(0);
  const elapsed = () => Math.round(performance.now() - taskStartRef.current - totalPausedRef.current);
  const pauseTimer = () => {
    pausedStartRef.current = performance.now();
  };
  const resumeTimer = () => {
    if (pausedStartRef.current !== null) {
      totalPausedRef.current += performance.now() - pausedStartRef.current;
      pausedStartRef.current = null;
    }
  };

  const startTask = () => {
    taskStartRef.current = performance.now();
    firstSeatLoggedRef.current = false;
    setStep("active");
    logEvent(ctx, "task_start", 0);
  };

  const blockedClick = (elementId: string) => {
    logEvent(ctx, "blocked_click", step === "active" ? elapsed() : 0, { element_id: elementId });
    setBlocked(true);
  };

  const handleSeatToggle = (seatId: string, selected: boolean) => {
    if (!firstSeatLoggedRef.current) {
      firstSeatLoggedRef.current = true;
      logEvent(ctx, "first_seat_tap", elapsed(), { seat: seatId });
    }
    logEvent(ctx, "seat_click", elapsed(), { seat: seatId, action: selected ? "select" : "cancel" });
  };

  const submit = (seatIds: string[]) => {
    const correct = seatIds.length === taskConfig.answer.size && seatIds.every((id) => taskConfig.answer.has(id));
    if (correct) {
      logEvent(ctx, "submit_correct", elapsed(), { task_time_ms: elapsed() });
      setStep("done");
      return;
    }
    const rows = taskConfig.hall === "small" ? SMALL_HALL_ROWS : BIG_HALL_ROWS;
    const answerSeat = task === "T1" ? TASK_T1_ANSWER[dataset] : TASK_T2_ANSWER[dataset];
    const distance = seatIds[0] ? seatDistance(seatIds[0], answerSeat, rows) : null;
    logEvent(ctx, "submit_wrong", elapsed(), { seats: seatIds, distance_from_answer: distance });
    window.alert("좌석이 틀렸습니다. 다시 선택해 주세요.");
  };

  if (step === "done") {
    return (
      <div className="relative flex h-dvh w-full flex-col items-center justify-center bg-white px-[28px] text-center">
        <p className="text-[18px] font-bold text-[#111]">과제가 끝났습니다</p>
        <p className="mt-[10px] text-[13.506px] text-[#666]">완료 시간: {(elapsed() / 1000).toFixed(1)}초</p>
        {onExit ? (
          <button
            type="button"
            onClick={onExit}
            className="mt-[22px] flex h-[49px] w-[200px] items-center justify-center rounded-full bg-[#6519dc] text-[16.039px] font-bold text-white"
          >
            확인
          </button>
        ) : null}
      </div>
    );
  }

  return (
    <PhoneFrame
      overlay={
        step === "intro" ? (
          <div className="relative flex h-full items-center justify-center">
            <div className="fixed inset-0 mx-auto w-full max-w-[390px] bg-black/60" />
            <div className="relative mx-[28px] w-[334px] rounded-[20px] bg-white px-[24px] py-[28px] text-center">
              <p className="text-[16.039px] font-bold text-[#111]">과제 안내</p>
              <p className="mt-[8px] text-[11px] leading-[16px] text-[#999]">{TASK_PROMPT_SUBTITLE}</p>
              <p className="mt-[14px] text-[14.351px] leading-[21px] text-[#333]">{taskConfig.prompt}</p>
              <button
                type="button"
                onClick={startTask}
                className="mt-[22px] flex h-[49px] w-full items-center justify-center rounded-full bg-[#6519dc] text-[16.039px] font-bold text-white"
              >
                시작
              </button>
            </div>
          </div>
        ) : blocked ? (
          <BlockedPopup open={blocked} onClose={() => setBlocked(false)} />
        ) : null
      }
    >
      <SeatSelectScreen
        theaterLabel={task === "T1" ? "광명AK플라자 컴포트 6관(Laser)" : "금정AK플라자 아이맥스(ScreenX)"}
        showtimeLabel={task === "T1" ? "12/16(수) 20:00" : "12/16(수) 19:30"}
        hall={taskConfig.hall}
        bookedSeatOverride={bookedSeatOverride}
        initialAdult={taskConfig.people}
        zoneGrid={variant === "B"}
        redDotSeat={taskConfig.redDotSeat}
        onBack={() => blockedClick("back")}
        onSeatToggle={step === "active" ? handleSeatToggle : undefined}
        onConfirm={(seatIds) => submit(seatIds)}
      />
      {step === "active" ? <TaskPromptButton prompt={taskConfig.prompt} onOpen={pauseTimer} onClose={resumeTimer} /> : null}
    </PhoneFrame>
  );
}
