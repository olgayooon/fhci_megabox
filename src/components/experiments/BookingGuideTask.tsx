"use client";

import { useRef, useState } from "react";

import StatusBar from "@/components/phone/StatusBar";
import PhoneFrame from "@/components/phone/PhoneFrame";
import BlockedPopup from "@/components/experiments/BlockedPopup";
import TaskPromptButton from "@/components/experiments/TaskPromptButton";
import BookingGuideSheet from "@/components/phone/BookingGuideSheet";
import PersonSelectSheet from "@/components/phone/PersonSelectSheet";
import SeatSelectScreen, { type Counts } from "@/components/screens/SeatSelectScreen";
import { logEvent, type ExperimentContext } from "@/lib/experimentLog";
import { ANSWER_ROUND_INDEX, bookedSeatsFor, isWithinCenter, roundsFor, type Dataset } from "@/lib/experiment2Data";
import { viewportTag } from "@/lib/sessionAssignment";

type Variant = "A" | "B";
type Step = "intro" | "list" | "people" | "seats" | "done";
type GuideStage = "entry" | "exit" | null;

const THEATER_LABEL = "광명AK플라자 컴포트 6관(Laser)";
const TASK_PROMPT = (
  <>
    <strong>12/16(수) 광명AK플라자</strong>에서 어벤져스: 둠스데이를 보려고 합니다.
    <br />
    <br />
    좌석 배치도에서 <strong className="text-[#6519dc]">스크린 앞쪽 가운데 구역이 비어 있는 회차</strong>를 찾아, <strong>2명 좌석</strong>을
    선택하고 결제 화면까지 진행하세요.
  </>
);
const WRONG_MSG = "조건에 맞지 않는 회차입니다. 다시 선택해 주세요.";

/**
 * Experiment 2 — 예매안내 순서 개선 (설계서 2장). 인원선택/좌석선택 단계는
 * 메인 플로우의 PersonSelectSheet·SeatSelectScreen을 그대로 재사용한다
 * (실제 좌석 지오메트리, 출입구 아이콘, 미니맵 등 지금까지의 모든 비주얼
 * 수정이 자동으로 함께 반영됨) — bookedSeatOverride로 이 실험이 요구하는
 * "가운데 구역이 비어 있는 회차"만 정확히 재현한다. 두 variant 모두
 * 예매안내 바텀시트를 좌석선택 화면 위에 띄운다(실제 앱처럼): A는 좌석판이
 * 뜨는 즉시(진입), B는 결제하기 성공 직후(이탈) — 그 등장 시점 하나만
 * 다르다.
 */
export default function BookingGuideTask({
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
    experiment: "exp2_booking_guide",
    version: variant,
    dataset,
    taskId: "T1",
    viewport: viewportTag(),
  };
  const rounds = roundsFor(dataset);

  const [step, setStep] = useState<Step>("intro");
  const [roundIndex, setRoundIndex] = useState<number | null>(null);
  const [counts, setCounts] = useState<Counts>({ adult: 2, teen: 0, senior: 0 });
  const [blocked, setBlocked] = useState(false);
  const [guideStage, setGuideStage] = useState<GuideStage>(null);

  const taskStartRef = useRef(0);
  const elapsed = () => Math.round(performance.now() - taskStartRef.current);
  const blockedClick = (elementId: string) => {
    logEvent(ctx, "blocked_click", step === "list" || step === "seats" ? elapsed() : 0, { element_id: elementId });
    setBlocked(true);
  };

  const startTask = () => {
    taskStartRef.current = performance.now();
    setStep("list");
    logEvent(ctx, "task_start", 0);
  };

  const openShowtime = (i: number) => {
    setRoundIndex(i);
    logEvent(ctx, "showtime_open", elapsed(), { round: i });
    setStep("people");
  };

  const enterSeats = (nextCounts: Record<"adult" | "teen" | "senior", number>) => {
    setCounts(nextCounts);
    setStep("seats");
    if (variant === "A") {
      logEvent(ctx, "guide_open", elapsed(), { stage: "entry" });
      setGuideStage("entry");
    }
  };

  const closeGuide = () => {
    logEvent(ctx, "guide_close", elapsed(), { stage: guideStage });
    if (guideStage === "exit") {
      logEvent(ctx, "submit_correct", elapsed(), { task_time_ms: elapsed() });
      setGuideStage(null);
      setStep("done");
    } else {
      setGuideStage(null);
    }
  };

  const submitPayment = (seatIds: string[]) => {
    const correct = roundIndex === ANSWER_ROUND_INDEX && seatIds.length === 2 && seatIds.every(isWithinCenter);
    logEvent(ctx, "pay_attempt", elapsed(), { round: roundIndex, seats: seatIds, correct });
    if (!correct) {
      logEvent(ctx, "wrong_submit", elapsed(), { round: roundIndex, seats: seatIds });
      window.alert(WRONG_MSG);
      setRoundIndex(null);
      setStep("list");
      return;
    }
    if (variant === "A") {
      logEvent(ctx, "submit_correct", elapsed(), { task_time_ms: elapsed() });
      setStep("done");
    } else {
      logEvent(ctx, "guide_open", elapsed(), { stage: "exit" });
      setGuideStage("exit");
    }
  };

  if (step === "intro") {
    return (
      <div className="relative flex h-dvh w-full flex-col items-center justify-center bg-white px-[28px] text-center">
        <p className="text-[16.039px] font-bold text-[#111]">과제 안내</p>
        <p className="mt-[14px] text-left text-[14.351px] leading-[21px] text-[#333]">{TASK_PROMPT}</p>
        <button
          type="button"
          onClick={startTask}
          className="mt-[22px] flex h-[49px] w-[220px] items-center justify-center rounded-full bg-[#6519dc] text-[16.039px] font-bold text-white"
        >
          시작
        </button>
      </div>
    );
  }

  if (step === "done") {
    return (
      <div className="relative flex h-dvh w-full flex-col items-center justify-center bg-white px-[28px] text-center">
        <p className="text-[18px] font-bold text-[#111]">결제 화면에 도착했습니다</p>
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

  if (step === "seats" && roundIndex !== null) {
    const round = rounds[roundIndex];
    return (
      <>
        <PhoneFrame
          overlay={
            guideStage ? (
              <BookingGuideSheet theaterName="광명AK플라자" onConfirm={closeGuide} />
            ) : blocked ? (
              <BlockedPopup open={blocked} onClose={() => setBlocked(false)} />
            ) : null
          }
        >
          <SeatSelectScreen
            theaterLabel={THEATER_LABEL}
            showtimeLabel={`12/16(수) ${round.time}`}
            hall="small"
            remainingSeats={round.remaining}
            totalSeats={round.total}
            bookedSeatOverride={bookedSeatsFor(dataset, roundIndex)}
            initialAdult={counts.adult}
            initialTeen={counts.teen}
            initialSenior={counts.senior}
            onBack={() => {
              setStep("list");
              setRoundIndex(null);
            }}
            onConfirm={(seatIds) => submitPayment(seatIds)}
          />
        </PhoneFrame>
        <TaskPromptButton prompt={TASK_PROMPT} />
      </>
    );
  }

  if (step === "people" && roundIndex !== null) {
    const round = rounds[roundIndex];
    return (
      <>
        <PersonSelectSheet
          movieTitle="어벤져스: 둠스데이"
          theaterLabel={THEATER_LABEL}
          showtimeLabel={`12/16(수) ${round.time}`}
          remainingSeats={round.remaining}
          totalSeats={round.total}
          hall="small"
          onClose={() => {
            setStep("list");
            setRoundIndex(null);
          }}
          onConfirm={(nextCounts) => enterSeats(nextCounts)}
        />
        <TaskPromptButton prompt={TASK_PROMPT} />
      </>
    );
  }

  // step === "list"
  return (
    <div className="relative flex h-dvh w-full flex-col bg-white">
      <div className="relative shrink-0 bg-[#6519dc] px-[18.15px] pb-[14px] pt-[47px]">
        <StatusBar time="11:28" dark />
        <div className="mt-[8px] flex items-center justify-between">
          <span className="whitespace-nowrap border-b-[2px] border-white pb-[2px] text-[15px] font-bold text-white">영화별예매</span>
          <button type="button" onClick={() => blockedClick("close")} aria-label="닫기" className="size-[18px] text-white">
            <svg viewBox="0 0 20 20" fill="none" className="h-full w-full">
              <path d="M4 4 L16 16 M16 4 L4 16" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
          </button>
        </div>
      </div>

      <div className="shrink-0 border-b-[0.844px] border-solid border-[#e6e6e9] px-[18.15px] py-[12px]">
        <p className="whitespace-nowrap text-[15px] font-bold text-[#111]">어벤져스: 둠스데이</p>
        <p className="mt-[4px] whitespace-nowrap text-[12px] text-[#8a8a8f]">광명AK플라자 · 컴포트 6관(Laser)</p>
      </div>

      <div className="flex-1 overflow-y-auto">
        {rounds.map((r) => (
          <button
            key={r.time}
            type="button"
            onClick={() => openShowtime(r.index)}
            className="flex w-full items-center justify-between border-b-[0.844px] border-solid border-[#e6e6e9] px-[18.15px] py-[16px] text-left"
          >
            <div className="flex items-baseline gap-[8px]">
              <span className="whitespace-nowrap text-[16px] font-bold text-[#111]">{r.time}</span>
              <span className="whitespace-nowrap text-[12px] text-[#9a9a9f]">{r.endTime}</span>
            </div>
            <span className="whitespace-nowrap text-[13px] text-[#666]">
              {r.remaining} | {r.total}
            </span>
          </button>
        ))}
      </div>

      <BlockedPopup open={blocked} onClose={() => setBlocked(false)} />
      <TaskPromptButton prompt={TASK_PROMPT} />
    </div>
  );
}
