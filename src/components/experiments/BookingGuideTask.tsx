"use client";

import { useMemo, useRef, useState } from "react";

import PhoneFrame from "@/components/phone/PhoneFrame";
import BlockedPopup from "@/components/experiments/BlockedPopup";
import TaskPromptButton, { TASK_PROMPT_SUBTITLE } from "@/components/experiments/TaskPromptButton";
import BookingGuideSheet from "@/components/phone/BookingGuideSheet";
import PersonSelectSheet from "@/components/phone/PersonSelectSheet";
import SeatSelectScreen, { type Counts } from "@/components/screens/SeatSelectScreen";
import MovieSelectScreen, { type Theater } from "@/components/screens/MovieSelectScreen";
import { logEvent, type ExperimentContext } from "@/lib/experimentLog";
import { ANSWER_ROUND_INDEX, bookedSeatsFor, isWithinTarget, roundsFor, type Dataset } from "@/lib/experiment2Data";
import { viewportTag } from "@/lib/sessionAssignment";

type Variant = "A" | "B";
type Step = "intro" | "list" | "people" | "seats" | "done";
type GuideStage = "entry" | "exit" | null;

const THEATER_LABEL = "광명AK플라자 컴포트 6관(Laser)";
// 목표 좌석의 위치만 알려주고, "인원선택 바텀시트의 좌석 분포(미니맵)를
// 보라"고는 지시하지 않는다 — 이 실험의 A/B 독립변수는 예매안내가 뜨는
// 시점(진입 vs 이탈)이고, 참가자가 미니맵을 보고 판단하는지 아니면 매번
// 좌석선택까지 들어가 확인하는지는 그 자체로 관찰해야 할 자연스러운 행동
// 차이다(showtime_open 횟수·회차별 확인 시간이 측정하는 것). 미니맵을
// 보라고 콕 집으면 그 자연 관찰이 깨진다. 구역은 "스크린 앞쪽 가운데"
// (미니맵에서 눈에 잘 안 띔) 대신 벽쪽 세로 중간(미니맵에서도 바로 보이는
// 위치, F~H행)으로 옮겼다 — 파일럿 피드백: 참가자가 화면 1에서 외운 자리를
// 화면 2에서도 그대로 재사용하지 못하도록, 변형마다 반대쪽 벽을 타깃으로
// 둔다(A=왼쪽 벽, B=오른쪽 벽). src/lib/experiment2Data.ts의 TARGET_COLS 참고.
const WALL_LABEL: Record<Variant, string> = { A: "왼쪽", B: "오른쪽" };

function taskPromptFor(variant: Variant) {
  const wall = WALL_LABEL[variant];
  return (
    <>
      <strong>12/16(수) 광명AK플라자</strong>에서
      <br />
      어벤져스: 둠스데이를
      <br />
      보려고 합니다.
      <br />
      <br />
      회차마다 빈 좌석이 다릅니다.
      <br />
      <strong className="text-[#6519dc]">{wall} 벽에 붙어있는</strong>
      <br />
      <strong className="text-[#6519dc]">세로 중간 좌석</strong>에
      <br />
      나란히 빈 두 자리가 있는 회차를
      <br />
      찾아주세요.
      <br />
      <br />
      그 두 자리(<strong>2명</strong>)를
      <br />
      선택하고 결제 화면까지 진행하세요.
    </>
  );
}
const WRONG_ROUND_MSG = "이 회차에는 조건에 맞는 좌석이 없습니다. 다른 회차를 선택해 주세요.";

/**
 * Experiment 2 — 예매안내 순서 개선 (설계서 2장). 회차목록 단계는 메인
 * 플로우의 MovieSelectScreen을, 인원선택/좌석선택 단계는 PersonSelectSheet·
 * SeatSelectScreen을 그대로 재사용한다(헤더, 포스터, 좌석 지오메트리,
 * 출입구 아이콘, 미니맵 등 지금까지의 모든 비주얼 수정이 자동으로 함께
 * 반영됨) — bookedSeatOverride로 이 실험이 요구하는 "가운데 구역이 비어
 * 있는 회차"만 정확히 재현한다. 두 variant는 예매안내 바텀시트가 뜨는
 * 시점만 다르다: A(진입형)는 회차를 고른 직후, 인원선택 바텀시트가 뜨기도
 * 전에 바로 뜨고, B(이탈형)는 좌석을 고르고 결제하기를 눌러 성공한
 * 직후에 뜬다.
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

  // MovieSelectScreen이 실제 메인 플로우에서 쓰는 형식(Theater[])으로 이
  // 실험의 단일 극장·5회차를 감싼다 — buildTheaters()의 5극장 데이터 대신
  // 이 override가 쓰인다.
  const theaterOverride: Theater[] = useMemo(
    () => [
      {
        name: "광명AK플라자",
        expanded: true,
        auditoriums: [
          {
            name: "컴포트 6관(Laser)",
            format: "2D(자막)",
            showtimes: rounds.map((r) => ({
              time: r.time,
              end: `~${r.endTime}`,
              available: r.remaining,
              total: r.total,
              hall: "small",
              morning: Number(r.time.split(":")[0]) < 12,
              soldout: r.remaining === 0,
            })),
          },
        ],
      },
    ],
    [rounds],
  );

  const [step, setStep] = useState<Step>("intro");
  const [roundIndex, setRoundIndex] = useState<number | null>(null);
  const [counts, setCounts] = useState<Counts>({ adult: 2, teen: 0, senior: 0 });
  const [blocked, setBlocked] = useState(false);
  const [guideStage, setGuideStage] = useState<GuideStage>(null);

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
    if (variant === "A") {
      // A(진입형): 회차를 고르면 인원선택보다 먼저 예매안내가 뜬다.
      logEvent(ctx, "guide_open", elapsed(), { stage: "entry" });
      setGuideStage("entry");
    } else {
      setStep("people");
    }
  };

  // 설계서 2.5 "회차별 확인 시간: 회차 카드 tap부터 시트를 닫는
  // popup_close까지" — 결제까지 이어지지 않고 이 회차를 포기하고 목록으로
  // 돌아갈 때(인원선택 시트를 닫거나 좌석선택에서 뒤로가기)마다 호출해,
  // showtime_open과 짝을 맞춘다.
  const closeShowtime = () => {
    if (roundIndex !== null) logEvent(ctx, "showtime_close", elapsed(), { round: roundIndex });
    setStep("list");
    setRoundIndex(null);
  };

  const enterSeats = (nextCounts: Record<"adult" | "teen" | "senior", number>) => {
    setCounts(nextCounts);
    setStep("seats");
  };

  const closeGuide = () => {
    logEvent(ctx, "guide_close", elapsed(), { stage: guideStage });
    if (guideStage === "exit") {
      logEvent(ctx, "submit_correct", elapsed(), { task_time_ms: elapsed() });
      setGuideStage(null);
      setStep("done");
    } else if (guideStage === "entry") {
      // 예매안내를 확인했으니 이제 인원선택으로 진행한다.
      setGuideStage(null);
      setStep("people");
    } else {
      setGuideStage(null);
    }
  };

  const submitPayment = (seatIds: string[]) => {
    const rightRound = roundIndex === ANSWER_ROUND_INDEX;
    const correct = rightRound && seatIds.length === 2 && seatIds.every((id) => isWithinTarget(id, variant));
    logEvent(ctx, "pay_attempt", elapsed(), { round: roundIndex, seats: seatIds, correct });
    if (!correct) {
      logEvent(ctx, "wrong_submit", elapsed(), { round: roundIndex, seats: seatIds });
      if (rightRound) {
        // 회차는 맞게 골랐지만 좌석이 조건에 안 맞는 경우 — 처음(회차목록)으로
        // 돌아가지 않고 같은 좌석선택 화면에서 다시 고르게 둔다.
        window.alert(`선택한 자리가 조건과 맞지 않습니다. ${WALL_LABEL[variant]} 벽 세로 중간 자리에서 나란히 빈 두 자리를 다시 선택해 주세요.`);
        return;
      }
      window.alert(WRONG_ROUND_MSG);
      closeShowtime();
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
            bookedSeatOverride={bookedSeatsFor(dataset, roundIndex, variant)}
            initialAdult={counts.adult}
            initialTeen={counts.teen}
            initialSenior={counts.senior}
            onBack={closeShowtime}
            onConfirm={(seatIds) => submitPayment(seatIds)}
          />
        </PhoneFrame>
        <TaskPromptButton prompt={taskPromptFor(variant)} onOpen={pauseTimer} onClose={resumeTimer} />
      </>
    );
  }

  // step === "intro" | "list" | "people" — 셋 다 같은 MovieSelectScreen(회차
  // 목록)을 계속 띄워둔 채, 그 위에 다른 오버레이만 바꿔 얹는다 — 메인
  // 플로우(MovieSelectPageClient)가 인원선택 바텀시트를 띄우는 방식과 동일.
  // 전에는 "people" 단계에서 화면 전체를 PersonSelectSheet 하나로
  // 바꿔치기해서 뒤에 아무것도 없이 시트만 떠 있었고, 그래서 시트 위쪽
  // (헤더가 보여야 할 자리)이 텅 비어 깨져 보였다.
  const round = roundIndex !== null ? rounds[roundIndex] : null;
  return (
    <PhoneFrame
      overlay={
        step === "intro" ? (
          <div className="relative flex h-full items-center justify-center">
            <div className="fixed inset-0 mx-auto w-full max-w-[390px] bg-black/60" />
            <div className="relative mx-[28px] w-[334px] rounded-[20px] bg-white px-[24px] py-[28px] text-center">
              <p className="text-[16.039px] font-bold text-[#111]">과제 안내</p>
              <p className="mt-[8px] text-[11px] leading-[16px] text-[#999]">{TASK_PROMPT_SUBTITLE}</p>
              <p className="mt-[14px] text-[13.5px] leading-[21px] text-[#333]">{taskPromptFor(variant)}</p>
              <button
                type="button"
                onClick={startTask}
                className="mt-[22px] flex h-[49px] w-full items-center justify-center rounded-full bg-[#6519dc] text-[16.039px] font-bold text-white"
              >
                시작
              </button>
            </div>
          </div>
        ) : guideStage === "entry" ? (
          // A(진입형): 회차를 고른 직후, 인원선택 바텀시트가 뜨기 전에
          // 예매안내를 먼저 보여준다.
          <BookingGuideSheet theaterName="광명AK플라자" onConfirm={closeGuide} />
        ) : step === "people" && round ? (
          <PersonSelectSheet
            movieTitle="어벤져스: 둠스데이"
            theaterLabel={THEATER_LABEL}
            showtimeLabel={`12/16(수) ${round.time}`}
            remainingSeats={round.remaining}
            totalSeats={round.total}
            hall="small"
            bookedSeatOverride={bookedSeatsFor(dataset, roundIndex as number, variant)}
            onClose={closeShowtime}
            onConfirm={(nextCounts) => enterSeats(nextCounts)}
          />
        ) : blocked ? (
          <BlockedPopup open={blocked} onClose={() => setBlocked(false)} />
        ) : null
      }
    >
      <MovieSelectScreen
        theatersOverride={theaterOverride}
        variant="B"
        onSelectShowtime={(_theater, _auditorium, slot) => {
          if (step !== "list") return;
          const i = rounds.findIndex((r) => r.time === slot.time);
          if (i >= 0) openShowtime(i);
        }}
        onClose={() => blockedClick("close")}
        closeButton={<TaskPromptButton prompt={taskPromptFor(variant)} variant="headerInline" onOpen={pauseTimer} onClose={resumeTimer} />}
        onSpecialBlocked={() => blockedClick("special_segment")}
      />
    </PhoneFrame>
  );
}
