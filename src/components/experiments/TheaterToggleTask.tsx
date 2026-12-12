"use client";

/* eslint-disable @next/next/no-img-element */

import { useRef, useState } from "react";

import StatusBar from "@/components/phone/StatusBar";
import BlockedPopup from "@/components/experiments/BlockedPopup";
import { logEvent, type ExperimentContext } from "@/lib/experimentLog";
import { answerFor, isEvening, theatersFor, type Dataset, type Showtime } from "@/lib/experiment1Data";
import { viewportTag } from "@/lib/sessionAssignment";

type Variant = "A" | "B";
type DateKey = "16" | "17";

const TASK_PROMPT =
  "어벤져스: 둠스데이를 12/16(수) 저녁(17~22시)에 보려고 합니다. 선호 극장 5곳 중 잔여 좌석이 10석 이상인 회차를 찾아 선택하세요. 없으면 12/17(목)에서 찾아주세요.";

const DATE_PILLS: { key: string; label: string; enabled: boolean; color?: string }[] = [
  { key: "16", label: "16(수)", enabled: true },
  { key: "17", label: "17(목)", enabled: true },
  { key: "18", label: "18(금)", enabled: false },
  { key: "19", label: "19(토)", enabled: false, color: "#1f6fe5" },
  { key: "20", label: "20(일)", enabled: false, color: "#e5401f" },
];

function ShowtimeCard({ showtime, onSelect }: { showtime: Showtime; onSelect: () => void }) {
  const soldout = showtime.remaining === "soldout";
  return (
    <button
      type="button"
      onClick={onSelect}
      className={`flex h-[58px] w-[84px] shrink-0 flex-col items-center justify-center gap-[2px] rounded-[6px] border-[0.844px] border-solid ${
        soldout ? "border-[#e5e5e8] bg-[#f1f1f4] text-[#9a9a9f]" : "border-[#d3d3d8] bg-white text-[#111]"
      }`}
    >
      <span className="whitespace-nowrap text-[13.5px] font-bold">{showtime.time}</span>
      <span className="whitespace-nowrap text-[11px]">{soldout ? "매진" : `잔여 ${showtime.remaining}석`}</span>
    </button>
  );
}

/**
 * Experiment 1 — 선호극장 토글 개선 (설계서 1장). A keeps today's accordion
 * (첫 극장만 펼침, 날짜 바꾸면 초기화); B always shows all 5 theaters
 * expanded with no arrow — the one element the design doc asks to change.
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
  const theaters = theatersFor(dataset);
  const answer = answerFor(dataset);

  const [step, setStep] = useState<"intro" | "active" | "done">("intro");
  const [date, setDate] = useState<DateKey>("16");
  const [expanded, setExpanded] = useState<boolean[]>([true, false, false, false, false]);
  const [blocked, setBlocked] = useState(false);

  const taskStartRef = useRef(0);
  const listRef = useRef<HTMLDivElement>(null);
  const elapsed = () => Math.round(performance.now() - taskStartRef.current);

  const blockedClick = (elementId: string) => {
    logEvent(ctx, "blocked_click", step === "active" ? elapsed() : 0, { element_id: elementId });
    setBlocked(true);
  };

  const startTask = () => {
    taskStartRef.current = performance.now();
    setStep("active");
    logEvent(ctx, "task_start", 0);
  };

  const changeDate = (next: DateKey) => {
    setDate(next);
    logEvent(ctx, "date_change", elapsed(), { date: next });
    if (variant === "A") setExpanded([true, false, false, false, false]);
    listRef.current?.scrollTo({ top: 0 });
  };

  const toggleTheater = (i: number) => {
    if (variant !== "A") return;
    setExpanded((prev) => {
      const next = [...prev];
      next[i] = !next[i];
      logEvent(ctx, next[i] ? "toggle_open" : "toggle_close", elapsed(), { theater: theaters[i].name });
      return next;
    });
  };

  const selectShowtime = (theaterIndex: number, showtime: Showtime) => {
    const correct = date === "17" && theaterIndex === answer.theaterIndex && showtime.time === answer.time;
    const result = showtime.remaining === "soldout" ? "soldout" : correct ? "correct" : "wrong";
    logEvent(ctx, "showtime_select", elapsed(), {
      result,
      theater: theaters[theaterIndex].name,
      time: showtime.time,
      date,
    });
    if (correct) {
      setStep("done");
      return;
    }
    window.alert("조건에 맞지 않는 회차입니다. 다시 선택해 주세요.");
  };

  const showtimesForDate = (t: (typeof theaters)[number]) => (date === "16" ? t.d16 : t.d17);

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
    <div className="relative flex h-dvh w-full flex-col bg-white" data-name={`Exp1 TheaterToggle ${variant}`}>
      {/* Purple header */}
      <div className="relative shrink-0 bg-[#6519dc] px-[18.15px] pb-[14px] pt-[47px]">
        <StatusBar time="11:28" dark />
        <div className="mt-[8px] flex items-center justify-between">
          <div className="flex gap-[18px]">
            <button type="button" onClick={() => blockedClick("theater_booking_tab")} className="whitespace-nowrap text-[15px] text-white/70">
              극장별예매
            </button>
            <span className="whitespace-nowrap border-b-[2px] border-white pb-[2px] text-[15px] font-bold text-white">영화별예매</span>
          </div>
          <button type="button" onClick={() => blockedClick("close")} aria-label="닫기" className="size-[18px] text-white">
            <svg viewBox="0 0 20 20" fill="none" className="h-full w-full">
              <path d="M4 4 L16 16 M16 4 L4 16" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
          </button>
        </div>
      </div>

      <div className="shrink-0 border-b-[0.844px] border-solid border-[#e6e6e9] px-[18.15px] py-[12px]">
        <div className="flex items-center gap-[8px]">
          <span className="flex size-[16px] items-center justify-center rounded-[2px] bg-[#f2a81d] text-[8px] font-bold text-white">12</span>
          <p className="whitespace-nowrap text-[15px] font-bold text-[#111]">어벤져스: 둠스데이</p>
          <button type="button" onClick={() => blockedClick("all_movies")} className="ml-auto whitespace-nowrap text-[11.818px] text-[#8a8a8f]">
            전체영화
          </button>
        </div>
      </div>

      {step === "active" ? (
        <div className="shrink-0 bg-[#f3e9ff] px-[18.15px] py-[10px]">
          <p className="text-[12.5px] leading-[17px] text-[#4a2a8c]">{TASK_PROMPT}</p>
        </div>
      ) : null}

      <div className="shrink-0 flex gap-[8px] overflow-x-auto px-[18.15px] py-[12px] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {DATE_PILLS.map((d) => {
          const active = d.key === date;
          return (
            <button
              key={d.key}
              type="button"
              onClick={() => (d.enabled ? changeDate(d.key as DateKey) : blockedClick(`date_${d.key}`))}
              className={`flex h-[36px] shrink-0 items-center justify-center rounded-full px-[14px] text-[13.5px] font-medium ${
                active ? "bg-[#6519dc] text-white" : "border border-[#d3d3d8] text-[#666]"
              }`}
              style={!active && d.color ? { color: d.color, borderColor: d.color } : undefined}
            >
              {d.label}
            </button>
          );
        })}
      </div>

      <div className="shrink-0 flex gap-[8px] border-b-[0.844px] border-solid border-[#e6e6e9] px-[18.15px] pb-[10px]">
        <span className="rounded-[5px] bg-[#f1f1f4] px-[12px] py-[6px] text-[13px] font-bold text-[#111]">전체</span>
        <button type="button" onClick={() => blockedClick("special_hall_tab")} className="rounded-[5px] px-[12px] py-[6px] text-[13px] text-[#8a8a8f]">
          특별관
        </button>
      </div>

      <div ref={listRef} className="flex-1 overflow-y-auto">
        {theaters.map((t, i) => {
          const isOpen = variant === "B" ? true : expanded[i];
          return (
            <div key={t.name} className="border-b-[0.844px] border-solid border-[#e6e6e9]">
              <div className="flex items-center gap-[8px] px-[18.15px] py-[14px]">
                <span className="text-[#f2a81d]">★</span>
                <p className="whitespace-nowrap text-[14.5px] font-bold text-[#111]">{t.name}</p>
                {variant === "A" ? (
                  <button type="button" onClick={() => toggleTheater(i)} aria-label="펼치기" className="ml-[2px] text-[#8a8a8f]">
                    {isOpen ? "▲" : "▼"}
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={() => blockedClick("theater_info")}
                  className="ml-auto whitespace-nowrap rounded-[4px] border border-[#d3d3d8] px-[8px] py-[4px] text-[11px] text-[#666]"
                >
                  극장안내
                </button>
              </div>
              {isOpen ? (
                <div className="px-[18.15px] pb-[14px]">
                  <p className="mb-[8px] whitespace-nowrap text-[12px] text-[#8a8a8f]">{t.auditorium} · {t.totalSeats}석</p>
                  <div className="flex gap-[8px] overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                    {showtimesForDate(t).map((s) => (
                      <ShowtimeCard key={s.time} showtime={s} onSelect={() => selectShowtime(i, s)} />
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
          );
        })}
      </div>

      {step === "intro" ? (
        <div className="fixed inset-0 z-40 flex items-center justify-center">
          <div className="fixed inset-0 mx-auto w-full max-w-[390px] bg-black/60" />
          <div className="relative mx-[28px] w-[334px] rounded-[20px] bg-white px-[24px] py-[28px] text-center">
            <p className="text-[16.039px] font-bold text-[#111]">과제 안내</p>
            <p className="mt-[14px] text-[13.5px] leading-[19px] text-[#333]">{TASK_PROMPT}</p>
            <button
              type="button"
              onClick={startTask}
              className="mt-[22px] flex h-[49px] w-full items-center justify-center rounded-full bg-[#6519dc] text-[16.039px] font-bold text-white"
            >
              시작
            </button>
          </div>
        </div>
      ) : null}

      <BlockedPopup open={blocked} onClose={() => setBlocked(false)} />
    </div>
  );
}
