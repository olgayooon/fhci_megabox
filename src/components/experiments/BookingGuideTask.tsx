"use client";

/* eslint-disable @next/next/no-img-element */

import { useRef, useState } from "react";

import StatusBar from "@/components/phone/StatusBar";
import BlockedPopup from "@/components/experiments/BlockedPopup";
import { logEvent, type ExperimentContext } from "@/lib/experimentLog";
import { ANSWER_ROUND_INDEX, bookedSeatsFor, isWithinCenter, roundsFor, type Dataset } from "@/lib/experiment2Data";
import { SMALL_HALL_SEATS, SMALL_HALL_WIDTH, SMALL_HALL_HEIGHT, SEAT_PITCH, SEAT_SIZE } from "@/lib/seatLayout";
import { viewportTag } from "@/lib/sessionAssignment";

type Variant = "A" | "B";
type Step = "intro" | "list" | "people" | "seats" | "done";
type GuideStage = "entry" | "exit" | null;

// 인원선택 시트의 좌석표 미리보기를 이 폭에 맞춰 축소한다 — 실험 3·메인
// 플로우의 미니맵과 같은 방식.
const PEOPLE_PREVIEW_WIDTH = 220;
const PEOPLE_PREVIEW_SCALE = PEOPLE_PREVIEW_WIDTH / SMALL_HALL_WIDTH;
const PEOPLE_PREVIEW_HEIGHT = SMALL_HALL_HEIGHT * PEOPLE_PREVIEW_SCALE;
const PEOPLE_PREVIEW_DOT = Math.max(1.5, SEAT_PITCH * PEOPLE_PREVIEW_SCALE * 0.62);

const TASK_PROMPT =
  "12/16(수) 광명AK플라자에서 어벤져스: 둠스데이를 보려고 합니다. 좌석 배치도에서 스크린 앞쪽 가운데 구역이 비어 있는 회차를 찾아, 2명 좌석을 선택하고 결제 화면까지 진행하세요.";
const WRONG_MSG = "조건에 맞지 않는 회차입니다. 다시 선택해 주세요.";

/**
 * Experiment 2 — 예매안내 순서 개선 (설계서 2장). Both variants show the
 * 예매안내 바텀시트 as an overlay on top of the 좌석선택 screen (matching the
 * real app), not over the showtime list. A opens it the moment the seat map
 * appears, before any seat can be picked; B defers it until after a correct
 * 결제하기 — that timing is the one thing that differs between the two.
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
  const [adultCount, setAdultCount] = useState(0);
  const [selectedSeats, setSelectedSeats] = useState<Set<string>>(new Set());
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

  const resetSelection = () => {
    setAdultCount(0);
    setSelectedSeats(new Set());
  };

  const openShowtime = (i: number) => {
    setRoundIndex(i);
    logEvent(ctx, "showtime_open", elapsed(), { round: i });
    setStep("people");
  };

  const enterSeats = () => {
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

  const toggleSeat = (id: string, booked: boolean) => {
    if (booked) return;
    setSelectedSeats((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else if (next.size < adultCount) {
        next.add(id);
      }
      return next;
    });
  };

  const submitPayment = () => {
    const seats = [...selectedSeats];
    const correct = roundIndex === ANSWER_ROUND_INDEX && seats.length === 2 && seats.every(isWithinCenter);
    logEvent(ctx, "pay_attempt", elapsed(), { round: roundIndex, seats, correct });
    if (!correct) {
      logEvent(ctx, "wrong_submit", elapsed(), { round: roundIndex, seats });
      window.alert(WRONG_MSG);
      setRoundIndex(null);
      resetSelection();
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
        <p className="mt-[14px] text-[14.351px] leading-[20px] text-[#333]">{TASK_PROMPT}</p>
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
    const booked = bookedSeatsFor(dataset, roundIndex);
    const canPay = selectedSeats.size === adultCount && adultCount > 0;
    return (
      <div className="relative flex h-dvh w-full flex-col bg-[#1b1b1b]">
        <div className="relative h-[80px] w-full shrink-0 bg-white">
          <StatusBar time="11:28" />
          <p className="absolute left-1/2 top-[55px] -translate-x-1/2 whitespace-nowrap text-[13px] text-[#111]">
            {rounds[roundIndex].time} 회차 · 좌석선택
          </p>
        </div>
        <div className="shrink-0 bg-[#f3e9ff] px-[16px] py-[8px]">
          <p className="text-[12px] leading-[16px] text-[#4a2a8c]">앞쪽 가운데 구역이 비어 있는지 확인하고 2자리를 선택하세요.</p>
        </div>
        <div className="flex-1 overflow-auto p-[16px]">
          <p className="mb-[8px] text-center text-[11px] text-[#8d8d92]">SCREEN</p>
          <div className="relative mx-auto" style={{ width: SMALL_HALL_WIDTH, height: SMALL_HALL_HEIGHT }}>
            {SMALL_HALL_SEATS.map((seat) => {
              const isBooked = booked.has(seat.id);
              const selected = selectedSeats.has(seat.id);
              const center = isWithinCenter(seat.id);
              return (
                <button
                  key={seat.id}
                  type="button"
                  disabled={isBooked}
                  onClick={() => toggleSeat(seat.id, isBooked)}
                  className={`absolute rounded-[1px] text-[6px] ${
                    isBooked
                      ? "bg-[#3a3a3a]"
                      : selected
                        ? "bg-[#6519dc]"
                        : center
                          ? "bg-[#7a5aa8]"
                          : "bg-[#5c5c5c]"
                  }`}
                  style={{ left: seat.x, top: seat.y, width: SEAT_SIZE, height: SEAT_SIZE }}
                />
              );
            })}
          </div>
        </div>
        <div className="shrink-0 rounded-t-[12px] bg-white px-[18px] pb-[20px] pt-[16px]">
          <p className="text-[13px] text-[#111]">
            {selectedSeats.size}/{adultCount}석 선택됨
          </p>
          <button
            type="button"
            disabled={!canPay}
            onClick={submitPayment}
            className={`mt-[12px] h-[48px] w-full rounded-[10px] text-[15px] font-bold text-white ${canPay ? "bg-[#6519dc]" : "bg-[#cdcdd2]"}`}
          >
            결제하기
          </button>
        </div>
        {guideStage ? (
          <div className="fixed inset-0 z-50 flex items-end justify-center" data-name="예매안내 바텀시트">
            <div className="fixed inset-0 mx-auto w-full max-w-[390px] bg-black/50" />
            <div className="relative mx-auto w-full max-w-[390px] rounded-t-[20px] bg-white px-[20px] pb-[26px] pt-[22px] text-left">
              <p className="text-[16.039px] font-bold text-[#111]">예매안내</p>
              <p className="mt-[10px] text-[14.351px] font-bold text-[#111]">광명AK플라자</p>
              <p className="mt-[8px] text-[13px] leading-[19px] text-[#444]">
                주말 및 공휴일은 주차장이 혼잡할 수 있으니, 가급적 대중교통 이용 부탁드립니다.
              </p>
              <p className="mt-[12px] text-[12.5px] leading-[19px] text-[#666]">
                &lt;메가박스 광명AK플라자 주차안내&gt;
                <br />
                - 건물 내 주차장 이용 가능
                <br />
                - 영화 런닝타임에 관계없이 최대 3시간 무료 주차 가능 (초과시 10분당 500원)
                <br />
                - 주차 미등록으로 인하여 발생한 요금의 경우, 광명AK플라자점에서 보상 불가하니 주차장 이용시 유의하여 주시기 바랍니다.
              </p>
              <button
                type="button"
                onClick={closeGuide}
                className="mt-[20px] flex h-[49px] w-full items-center justify-center rounded-full bg-[#6519dc] text-[16.039px] font-bold text-white"
              >
                확인
              </button>
            </div>
          </div>
        ) : null}
        <BlockedPopup open={blocked} onClose={() => setBlocked(false)} />
      </div>
    );
  }

  if (step === "people" && roundIndex !== null) {
    const round = rounds[roundIndex];
    const booked = bookedSeatsFor(dataset, roundIndex);
    return (
      <div className="fixed inset-0 z-40 flex items-end justify-center" data-name="인원선택 바텀시트">
        <button
          type="button"
          aria-label="닫기"
          className="fixed inset-0 mx-auto w-full max-w-[390px] bg-black/50"
          onClick={() => {
            setStep("list");
            setRoundIndex(null);
            resetSelection();
          }}
        />
        <div className="relative mx-auto w-full max-w-[390px] rounded-t-[20px] bg-white px-[20px] pb-[26px] pt-[20px]">
          <p className="text-center text-[16.039px] font-bold text-[#111]">인원선택</p>
          <p className="mt-[8px] text-center text-[13px] text-[#666]">광명AK플라자 컴포트 6관(Laser) · {round.time}</p>
          <div className="mt-[16px] rounded-[8px] border border-[#e6e6e9] p-[12px]">
            <div className="relative mx-auto" style={{ width: PEOPLE_PREVIEW_WIDTH, height: PEOPLE_PREVIEW_HEIGHT }}>
              {SMALL_HALL_SEATS.map((seat) => {
                const isBooked = booked.has(seat.id);
                const center = isWithinCenter(seat.id);
                return (
                  <div
                    key={seat.id}
                    className={`absolute rounded-[0.5px] ${isBooked ? "bg-[#9a9a9f]" : center ? "bg-[#b89ae0]" : "bg-[#2f2f2f]"}`}
                    style={{
                      left: seat.x * PEOPLE_PREVIEW_SCALE,
                      top: seat.y * PEOPLE_PREVIEW_SCALE,
                      width: PEOPLE_PREVIEW_DOT,
                      height: PEOPLE_PREVIEW_DOT,
                    }}
                  />
                );
              })}
            </div>
            <p className="mt-[8px] text-center text-[12px] text-[#999]">
              잔여 {round.remaining}/{round.total}
            </p>
          </div>
          <div className="mt-[16px] flex items-center justify-between">
            <p className="text-[14.351px] text-[#111]">성인</p>
            <div className="flex h-[31px] w-[82px] items-center justify-between rounded-[5px] border border-[#cfcfd3] px-[10px]">
              <button type="button" disabled={adultCount <= 0} onClick={() => setAdultCount((c) => Math.max(0, c - 1))} className="disabled:opacity-30">
                −
              </button>
              <span className="text-[14.351px]">{adultCount}</span>
              <button type="button" onClick={() => setAdultCount((c) => Math.min(2, c + 1))}>
                +
              </button>
            </div>
          </div>
          <button
            type="button"
            disabled={adultCount !== 2}
            onClick={enterSeats}
            className={`mt-[20px] h-[49px] w-full rounded-full text-[16.039px] font-bold text-white ${
              adultCount === 2 ? "bg-[#6519dc]" : "bg-[#cdcdd2]"
            }`}
          >
            좌석선택
          </button>
        </div>
      </div>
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

      <div className="shrink-0 bg-[#f3e9ff] px-[18.15px] py-[10px]">
        <p className="text-[12.5px] leading-[17px] text-[#4a2a8c]">{TASK_PROMPT}</p>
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
    </div>
  );
}
