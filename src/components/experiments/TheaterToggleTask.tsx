"use client";

import { useRef, useState } from "react";

import PhoneFrame from "@/components/phone/PhoneFrame";
import BlockedPopup from "@/components/experiments/BlockedPopup";
import TaskPromptButton, { TASK_PROMPT_SUBTITLE } from "@/components/experiments/TaskPromptButton";
import MovieSelectScreen, { type Theater, type Auditorium, type Showtime } from "@/components/screens/MovieSelectScreen";
import { logEvent, type ExperimentContext } from "@/lib/experimentLog";
import { isEvening, type Dataset } from "@/lib/experiment1Data";
import { viewportTag } from "@/lib/sessionAssignment";

type Variant = "A" | "B";

// 화면에는 메인 플로우와 같은 실제 좌석판 기준 숫자(소형관 210석·대형관
// 342석)가 뜬다(scaleSeatCounts, 기본값 true) — 설계서 1.4의 원본 수치(171
// 등 기준 "10석 이상")를 그대로 쓰면 화면 숫자와 기준이 어긋나므로, 그
// 숫자 체계에 맞춰 기준을 다시 잡았다: 두 세트 모두 12/16에는 해당하는
// 회차가 없고(최대 17석), 12/17에는 정확히 한 회차만 25석을 넘는다
// (세트 X: 안양일번가 19:40, 39석 / 세트 Y: 시흥배곧 20:30, 39석) — 설계서가
// 의도한 "유일한 정답" 조건을 그대로 유지한다.
const ANSWER_THRESHOLD = 25;

const TASK_PROMPT = (
  <>
    어벤져스: 둠스데이를 <strong>12/16(수) 혹은 12/17(목) 저녁(17~22시)</strong>에 보려고 합니다.
    <br />
    <br />
    선호 극장 5곳 중 <strong className="text-[#6519dc]">잔여 좌석이 {ANSWER_THRESHOLD}석 이상</strong>인 회차를 찾아 선택하세요.
  </>
);

/**
 * Experiment 1 — 선호극장 토글 개선 (설계서 1장). 메인 플로우의
 * MovieSelectScreen을 그대로 재사용한다(포스터, 좌석판 등 지금까지의
 * 모든 비주얼 수정이 자동으로 함께 반영됨) — variant prop 하나만 다르게
 * 넘겨서 A(첫 극장만 펼침+토글)/B(5곳 전부 펼침+토글 없음)를 가른다.
 * 과제 안내/타이머/정답 판정/로깅만 이 래퍼가 얇게 얹는다.
 */
export default function TheaterToggleTask({
  variant,
  dataset = "X",
  participantId,
  participantNo,
  group,
  versionOrder,
  onExit,
}: {
  variant: Variant;
  dataset?: Dataset;
  participantId?: string;
  participantNo?: number;
  group?: string;
  versionOrder?: 1 | 2;
  onExit?: () => void;
}) {
  const ctx: ExperimentContext = {
    participantId,
    participantNo,
    group,
    versionOrder,
    experiment: "exp1_toggle",
    version: variant,
    dataset,
    taskId: "T1",
    viewport: viewportTag(),
  };
  const [step, setStep] = useState<"intro" | "active" | "done">("intro");
  const [blocked, setBlocked] = useState(false);

  const taskStartRef = useRef(0);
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

  const blockedClick = (elementId: string) => {
    logEvent(ctx, "blocked_click", step === "active" ? elapsed() : 0, { element_id: elementId });
    setBlocked(true);
  };

  const startTask = () => {
    taskStartRef.current = performance.now();
    setStep("active");
    logEvent(ctx, "task_start", 0);
  };

  const handleDateChange = (date: "16" | "17") => {
    if (step !== "active") return;
    logEvent(ctx, "date_change", elapsed(), { date });
  };

  // 설계서 1.6 "토글 조작 수(toggle_open/toggle_close, A에서만 집계)" —
  // B는 전부 펼쳐져 있어 토글 자체가 없으므로 변형 A에서만 의미가 있다.
  const handleToggleTheater = (theaterName: string, nextExpanded: boolean) => {
    if (step !== "active" || variant !== "A") return;
    logEvent(ctx, nextExpanded ? "toggle_open" : "toggle_close", elapsed(), { theater: theaterName });
  };

  const handleSelectShowtime = (theater: Theater, _auditorium: Auditorium, slot: Showtime, date: "16" | "17") => {
    if (step !== "active") return;
    const correct = date === "17" && !slot.soldout && isEvening(slot.time) && slot.available >= ANSWER_THRESHOLD;
    const result = slot.soldout ? "soldout" : correct ? "correct" : "wrong";
    logEvent(ctx, "showtime_select", elapsed(), { result, theater: theater.name, time: slot.time, date, available: slot.available });
    if (correct) {
      setStep("done");
      return;
    }
    window.alert("조건에 맞지 않는 회차입니다. 다시 선택해 주세요.");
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
              <p className="mt-[14px] text-[13.5px] leading-[21px] text-[#333]">{TASK_PROMPT}</p>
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
      <MovieSelectScreen
        dataset={dataset}
        variant={variant}
        onDateChange={handleDateChange}
        onSelectShowtime={handleSelectShowtime}
        onClose={() => blockedClick("close")}
        closeButton={<TaskPromptButton prompt={TASK_PROMPT} variant="headerInline" onOpen={pauseTimer} onClose={resumeTimer} />}
        onSpecialBlocked={() => blockedClick("special_segment")}
        onToggleTheater={handleToggleTheater}
      />
    </PhoneFrame>
  );
}
