"use client";

/* eslint-disable @next/next/no-img-element */

import { useState } from "react";

import { bookedSeatIds } from "@/lib/seatOccupancy";
import {
  SMALL_HALL_SEATS, SMALL_HALL_DISABLED, SMALL_HALL_WIDTH, SMALL_HALL_HEIGHT,
  BIG_HALL_SEATS, BIG_HALL_DISABLED, BIG_HALL_WIDTH, BIG_HALL_HEIGHT,
  SEAT_PITCH, type HallSize,
} from "@/lib/seatLayout";

const asset = (name: string) => `/assets/sheet/${name}.svg`;

// Same real hall layouts (src/lib/seatLayout.ts) the actual 좌석선택 screen
// uses, scaled down to fit this bottom sheet's preview card — so this isn't
// a decorative stand-in, it's the same seat chart the booking screen is
// about to show, just shrunk. Picks small (210석) vs big (342석) per the
// showtime actually selected, so an evening slot at one of the big-hall
// theaters previews the right auditorium here too.
const MINIMAP_TARGET_WIDTH = 220;

const HALLS: Record<HallSize, { seats: typeof SMALL_HALL_SEATS; disabled: Set<string>; width: number; height: number }> = {
  small: { seats: SMALL_HALL_SEATS, disabled: SMALL_HALL_DISABLED, width: SMALL_HALL_WIDTH, height: SMALL_HALL_HEIGHT },
  big: { seats: BIG_HALL_SEATS, disabled: BIG_HALL_DISABLED, width: BIG_HALL_WIDTH, height: BIG_HALL_HEIGHT },
};

/**
 * 좌석 분포 미니맵 — 실제 "예매가능/전체" 비율에 맞춰 예약된 자리 수를
 * 계산하고, 실제 상영관 모양(hall에 따라 210석 A~M 또는 342석 A~O) 위에
 * 중앙부터 채워 칠한다. 좌석선택 화면과 동일한 좌석 목록·시드를 쓰므로,
 * 여기서 보이는 분포가 다음 화면의 실제 예매불가 좌석과 정확히 일치한다.
 * 장애인석은 비율과 무관하게 항상 예약됨으로 표시한다.
 */
function SeatMiniMap({
  remainingSeats,
  totalSeats,
  seedKey,
  hall = "small",
  bookedSeatOverride,
}: {
  remainingSeats: number;
  totalSeats: number;
  seedKey: string;
  hall?: HallSize;
  bookedSeatOverride?: Set<string>;
}) {
  const { seats, disabled, width, height } = HALLS[hall];
  const scale = MINIMAP_TARGET_WIDTH / width;
  const minimapWidth = width * scale;
  const minimapHeight = height * scale;
  const dotSize = Math.max(1.5, SEAT_PITCH * scale * 0.62);
  const bookableSeats = seats.filter((s) => !disabled.has(s.id));
  // 이 showtime의 실제 좌석 점유가 정해져 있을 때(bookedSeatOverride, 예:
  // 실험 2의 회차별 고정 배치), 미니맵도 그 값을 그대로 써야 한다 —
  // 그렇지 않으면 미니맵은 여기서만 쓰는 임의의 점유율 추정치를 보여주고,
  // 그 직후 열리는 실제 좌석선택 화면은 다른(override) 좌석이 막혀 있어
  // 서로 어긋나 보인다.
  const bookedSet = bookedSeatOverride ?? bookedSeatIds(bookableSeats, remainingSeats, totalSeats, seedKey);

  return (
    <div className="relative mx-auto" style={{ width: minimapWidth, height: minimapHeight }}>
      {seats.map((seat) => {
        const booked = disabled.has(seat.id) || bookedSet.has(seat.id);
        return (
          <div
            key={seat.id}
            className={`absolute rounded-[0.633px] ${booked ? "bg-[#d2d2d5]" : "bg-[#2f2f2f]"}`}
            style={{ left: seat.x * scale, top: seat.y * scale, width: dotSize, height: dotSize }}
          />
        );
      })}
    </div>
  );
}

type Counter = "adult" | "teen" | "senior";

const STEPPER_ROWS: { key: Counter; label: string }[] = [
  { key: "adult", label: "성인" },
  { key: "teen", label: "청소년" },
  { key: "senior", label: "우대" },
];

function Stepper({
  value,
  onChange,
}: {
  value: number;
  onChange: (next: number) => void;
}) {
  return (
    <div className="flex h-[31.234px] w-[81.883px] items-center justify-between rounded-[5.065px] border-[0.844px] border-solid border-[#cfcfd3] bg-white px-[10px]">
      <button
        type="button"
        aria-label="감소"
        disabled={value <= 0}
        onClick={() => onChange(Math.max(0, value - 1))}
        className="flex size-[16px] items-center justify-center disabled:opacity-30"
      >
        <img alt="" className="block h-[1.27px] w-[11px]" src={asset("dash")} />
      </button>
      <p className="w-[16px] whitespace-nowrap text-center text-[14.351px] text-[#111]">{value}</p>
      <button
        type="button"
        aria-label="증가"
        onClick={() => onChange(value + 1)}
        className="relative flex size-[16px] items-center justify-center"
      >
        <img alt="" className="absolute block h-[1.27px] w-[11px]" src={asset("dash")} />
        <img alt="" className="absolute block h-[11px] w-[1.27px]" src={asset("dash-vert")} />
      </button>
    </div>
  );
}

/**
 * Screen 2-1 / 2-2 — 인원선택 바텀시트 (Figma nodes 9:184 / 9:698).
 * The two Figma variants (초기 = all-zero counts, 성인1 = adult count 1)
 * are really one interactive component, so they're modeled here as a
 * single stepper state rather than two static screens.
 */
export default function PersonSelectSheet({
  movieTitle = "어벤져스: 둠스데이",
  theaterLabel = "수원 컴포트 1관(프리미어시네마EX)",
  showtimeLabel = "12/16(수) 08:30",
  remainingSeats = 261,
  totalSeats = 297,
  hall = "small",
  bookedSeatOverride,
  onClose,
  onConfirm,
}: {
  movieTitle?: string;
  theaterLabel?: string;
  showtimeLabel?: string;
  remainingSeats?: number;
  totalSeats?: number;
  hall?: HallSize;
  bookedSeatOverride?: Set<string>;
  onClose?: () => void;
  onConfirm?: (counts: Record<Counter, number>) => void;
}) {
  const [counts, setCounts] = useState<Record<Counter, number>>({
    adult: 0,
    teen: 0,
    senior: 0,
  });
  const total = counts.adult + counts.teen + counts.senior;
  const canConfirm = total > 0;

  return (
    <div className="fixed inset-0" data-name="Person select sheet">
      <button
        type="button"
        aria-label="닫기"
        className="fixed inset-x-0 bottom-0 top-[102.99px] mx-auto w-full max-w-[390px] bg-black/76"
        onClick={onClose}
        data-node-id="9:367"
        data-name="Dim"
      />
      <div
        className="fixed inset-x-0 bottom-0 top-[188.25px] mx-auto flex w-full max-w-[390px] flex-col rounded-t-[25.325px] bg-white"
        data-node-id="9:368"
        data-name="Bottom Sheet"
      >
        {/* Scrolls internally when the sheet's content is taller than the
            available viewport height, so the CTA below always stays reachable. */}
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          <div className="relative px-[18.15px] pt-[19px]">
            <p className="text-center text-[16.883px] font-bold text-[#111]">{movieTitle}</p>
            <button
              type="button"
              aria-label="닫기"
              onClick={onClose}
              className="absolute right-[18.15px] top-[13px] size-[14.35px]"
            >
              <img alt="" className="absolute inset-0 block size-full" src={asset("close1")} />
              <img alt="" className="absolute inset-0 block size-full" src={asset("close2")} />
            </button>
            <p className="mt-[8px] text-center text-[14.351px] text-[#222]">{theaterLabel}</p>
            <p className="mt-[2px] text-center text-[14.351px] text-[#222]">{showtimeLabel}</p>
          </div>

          <div className="mx-[18.15px] mt-[12px] rounded-[6.753px] border-[0.844px] border-solid border-[#dcdce0] px-[18px] pb-[10px] pt-[14px]">
            <SeatMiniMap
              remainingSeats={remainingSeats}
              totalSeats={totalSeats}
              seedKey={`${theaterLabel}|${showtimeLabel}`}
              hall={hall}
              bookedSeatOverride={bookedSeatOverride}
            />
            <p className="mt-[8px] text-center text-[13.084px] text-[#999]">
              <span className="text-[#111]">{remainingSeats}</span>/{totalSeats}
            </p>
            <div className="mt-[16px] flex items-center justify-center gap-[6px]">
              <span className="flex size-[13.506px] items-center justify-center rounded-[1.688px] bg-[#f2a81d] text-[9.286px] font-bold text-white">
                12
              </span>
              <span className="whitespace-nowrap text-[13.084px] text-[#222]">12세이상관람가</span>
            </div>
            <div className="mt-[10px] text-center text-[10.13px] leading-[13.084px] text-[#8d8d92]">
              <p>12 세 미만의 고객님은(영,유아 포함)</p>
              <p>반드시 성인 보호자의 동반하에 관람이 가능합니다.</p>
              <p>(확인불가 시 입장제한)</p>
              <p>*관람 등급 확인을 위해 신분증(주민등록증, 학생증, 청소년증, 여권 등) 확인을 요청할 수 있습</p>
              <p>니다.</p>
            </div>
          </div>

          <div className="mt-[14px] flex flex-col gap-[14px] px-[18.15px] pb-[16px]">
            {STEPPER_ROWS.map((row) => (
              <div key={row.key} className="flex items-center justify-between">
                <p className="whitespace-nowrap text-[14.351px] text-[#111]">{row.label}</p>
                <Stepper
                  value={counts[row.key]}
                  onChange={(next) => setCounts((c) => ({ ...c, [row.key]: next }))}
                />
              </div>
            ))}
          </div>
        </div>

        <div className="shrink-0 border-t-[0.844px] border-solid border-[#f0f0f2] px-[18.15px] pt-[16px] pb-[calc(20px+var(--safe-b))]">
          <button
            type="button"
            disabled={!canConfirm}
            onClick={() => onConfirm?.(counts)}
            className={`h-[53.6px] w-full rounded-[12.662px] text-[16.039px] font-bold text-white transition-colors ${
              canConfirm ? "bg-[#6519dc]" : "bg-[#cdcdd2]"
            }`}
          >
            동의하고 좌석선택
          </button>
        </div>
      </div>
    </div>
  );
}
