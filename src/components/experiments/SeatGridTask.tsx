"use client";

import { useMemo, useRef, useState } from "react";

import PhoneFrame from "@/components/phone/PhoneFrame";
import BlockedPopup from "@/components/experiments/BlockedPopup";
import TaskPromptButton, { TASK_PROMPT_SUBTITLE } from "@/components/experiments/TaskPromptButton";
import SeatSelectScreen from "@/components/screens/SeatSelectScreen";
import { SMALL_HALL_SEATS, BIG_HALL_SEATS, SMALL_HALL_DISABLED, BIG_HALL_DISABLED } from "@/lib/seatLayout";
import { logEvent, type ExperimentContext } from "@/lib/experimentLog";
import { viewportTag } from "@/lib/sessionAssignment";

type Variant = "A" | "B";
type TaskId = "T1" | "T2";
type Dataset = "X" | "Y";

// Task T1 (design doc 3.2 / the seat-grid AI guide §1): find the one pair
// of adjacent empty seats on the hall's center vertical lines (columns 9
// & 10) — every other seat on those two lines is pre-booked except row F.
// Row M has no column 10 in the real layout (M10–M14 is a structural gap),
// so M9 simply has no partner — it's marked occupied like the rest of the
// line rather than needing special-case handling.
const TASK_T1 = {
  hall: "small" as const,
  people: 2,
  prompt: (
    <>
      가운데 구역의 세로줄 중, <strong className="text-[#6519dc]">유일하게 나란히 비어 있는 두 자리</strong>를 찾아 선택하세요.
    </>
  ),
  occupied: new Set(SMALL_HALL_SEATS.filter((s) => (s.col === 9 || s.col === 10) && s.row !== "F").map((s) => s.id)),
  answer: new Set(["F9", "F10"]),
  redDotSeat: undefined as string | undefined,
};

// Task T2 (design doc 3.2): a red dot is shown on the minimap only, for as
// long as it's visible while scrolling — the seat it marks is the answer.
// 설계서: "A_big와 B_big의 정답 좌석은 다른 위치로 두되, 뷰포트 시작점에서
// 거리와 소속 블록(행/열 밴드)은 비슷하게 맞춘다" — X and Y use mirrored
// columns in the same row band so the two sets are equally hard without
// sharing an answer seat.
const TASK_T2_ANSWER: Record<Dataset, string> = { X: "H15", Y: "H6" };

function taskT2(dataset: Dataset) {
  const answerSeat = TASK_T2_ANSWER[dataset];
  // A modest, deterministic occupancy pattern so the hall doesn't look
  // empty; the answer seat and 장애인석 are always left out of it.
  const occupied = new Set(
    BIG_HALL_SEATS.filter((s) => (s.row.charCodeAt(0) * 7 + s.col) % 5 === 0 && s.id !== answerSeat && !BIG_HALL_DISABLED.has(s.id)).map(
      (s) => s.id,
    ),
  );
  return {
    hall: "big" as const,
    people: 1,
    prompt: (
      <>
        왼쪽 위 전체 뷰에 <strong className="text-[#ff3b30]">빨간색으로 표시된 좌석</strong>을 찾아 선택하세요.
      </>
    ),
    occupied,
    answer: new Set([answerSeat]),
    redDotSeat: answerSeat,
  };
}

type Step = "intro" | "active" | "done";

/**
 * Experiment 3 — 좌석선택 전체 뷰 비교 (설계서 3장 / seat-grid AI guide).
 * 메인 플로우의 SeatSelectScreen을 그대로 재사용한다(실제 좌석 지오메트리,
 * 출입구 아이콘, 미니맵, 인원변경 시트 등 지금까지의 모든 비주얼 수정이
 * 자동으로 함께 반영됨) — zoneGrid prop 하나만 다르게 넘겨서 A(움직이는
 * 보라 뷰포트 박스)/B(고정 4x4 구역 색)를 가른다. Task는 T1(소형관, 성인
 * 2명, 가운데 세로줄에서 유일하게 열린 자리 찾기) 또는 T2(대형관, 성인
 * 1명, 미니맵이 빨갛게 표시하는 좌석 찾기).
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
  const taskConfig = useMemo(() => (task === "T1" ? TASK_T1 : taskT2(dataset)), [task, dataset]);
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
    logEvent(ctx, "submit_wrong", elapsed(), { seats: seatIds });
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
