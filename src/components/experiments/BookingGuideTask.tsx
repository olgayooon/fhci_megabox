"use client";

import { useMemo, useRef, useState } from "react";

import PhoneFrame from "@/components/phone/PhoneFrame";
import BlockedPopup from "@/components/experiments/BlockedPopup";
import TaskPromptButton from "@/components/experiments/TaskPromptButton";
import BookingGuideSheet from "@/components/phone/BookingGuideSheet";
import PersonSelectSheet from "@/components/phone/PersonSelectSheet";
import SeatSelectScreen, { type Counts } from "@/components/screens/SeatSelectScreen";
import MovieSelectScreen, { type Theater } from "@/components/screens/MovieSelectScreen";
import { logEvent, type ExperimentContext } from "@/lib/experimentLog";
import { ANSWER_ROUND_INDEX, bookedSeatsFor, isWithinCenter, roundsFor, type Dataset } from "@/lib/experiment2Data";
import { viewportTag } from "@/lib/sessionAssignment";

type Variant = "A" | "B";
type Step = "intro" | "list" | "people" | "seats" | "done";
type GuideStage = "entry" | "exit" | null;

const THEATER_LABEL = "광명AK플라자 컴포트 6관(Laser)";
// "회차마다 빈 좌석이 다르다"는 사실과, 어느 좌석이 비어 있는지는 각
// 회차의 좌석 배치도를 직접 열어봐야 알 수 있다는 과제 메커니즘을 명확히
// 설명한다 — 이전 문구("스크린 앞쪽 가운데 구역이 비어 있는 회차")는 그
// 구역이 화면에 별도로 표시되지 않아 참가자가 이해하기 어려웠다. 좌표를
// 직접 적어(B~D행, 7~13번) 모호함을 없앴다.
const TASK_PROMPT = (
  <>
    <strong>12/16(수) 광명AK플라자</strong>에서 어벤져스: 둠스데이를 보려고 합니다.
    <br />
    <br />
    회차마다 빈 좌석이 다릅니다. 회차를 하나씩 열어 좌석 배치도를 확인하면서,{" "}
    <strong className="text-[#6519dc]">스크린과 가장 가까운 B~D행, 7~13번 좌석 구역</strong>에 나란히 빈 두 자리가 있는 회차를
    찾아주세요.
    <br />
    <br />그 두 자리(<strong>2명</strong>)를 선택하고 결제 화면까지 진행하세요.
  </>
);
const WRONG_SEATS_MSG = "선택한 자리가 조건과 맞지 않습니다. 가운데 구역에서 나란히 빈 두 자리를 다시 선택해 주세요.";
const WRONG_ROUND_MSG = "이 회차에는 조건에 맞는 좌석이 없습니다. 다른 회차를 선택해 주세요.";

/**
 * Experiment 2 — 예매안내 순서 개선 (설계서 2장). 회차목록 단계는 메인
 * 플로우의 MovieSelectScreen을, 인원선택/좌석선택 단계는 PersonSelectSheet·
 * SeatSelectScreen을 그대로 재사용한다(헤더, 포스터, 좌석 지오메트리,
 * 출입구 아이콘, 미니맵 등 지금까지의 모든 비주얼 수정이 자동으로 함께
 * 반영됨) — bookedSeatOverride로 이 실험이 요구하는 "가운데 구역이 비어
 * 있는 회차"만 정확히 재현한다. 두 variant 모두 예매안내 바텀시트를
 * 좌석선택 화면 위에 띄운다(실제 앱처럼): A는 좌석판이 뜨는 즉시(진입), B는
 * 결제하기 성공 직후(이탈) — 그 등장 시점 하나만 다르다.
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
    const rightRound = roundIndex === ANSWER_ROUND_INDEX;
    const correct = rightRound && seatIds.length === 2 && seatIds.every(isWithinCenter);
    logEvent(ctx, "pay_attempt", elapsed(), { round: roundIndex, seats: seatIds, correct });
    if (!correct) {
      logEvent(ctx, "wrong_submit", elapsed(), { round: roundIndex, seats: seatIds });
      if (rightRound) {
        // 회차는 맞게 골랐지만 좌석이 조건에 안 맞는 경우 — 처음(회차목록)으로
        // 돌아가지 않고 같은 좌석선택 화면에서 다시 고르게 둔다.
        window.alert(WRONG_SEATS_MSG);
        return;
      }
      window.alert(WRONG_ROUND_MSG);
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

  // step === "intro" | "list" — 둘 다 같은 MovieSelectScreen 위에서,
  // intro일 때만 반투명 오버레이로 과제 안내 다이얼로그를 띄운다(실험 1·3과
  // 동일한 패턴) — 이전에는 intro가 빈 백지 화면이라 "과제 미리보기"가
  // 메인 플로우와 전혀 다르게 보였다.
  return (
    <PhoneFrame
      overlay={
        step === "intro" ? (
          <div className="relative flex h-full items-center justify-center">
            <div className="fixed inset-0 mx-auto w-full max-w-[390px] bg-black/60" />
            <div className="relative mx-[28px] w-[334px] rounded-[20px] bg-white px-[24px] py-[28px] text-center">
              <p className="text-[16.039px] font-bold text-[#111]">과제 안내</p>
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
        theatersOverride={theaterOverride}
        variant="B"
        onSelectShowtime={(_theater, _auditorium, slot) => {
          if (step !== "list") return;
          const i = rounds.findIndex((r) => r.time === slot.time);
          if (i >= 0) openShowtime(i);
        }}
        onClose={() => blockedClick("close")}
        closeButton={<TaskPromptButton prompt={TASK_PROMPT} variant="headerInline" />}
      />
    </PhoneFrame>
  );
}
