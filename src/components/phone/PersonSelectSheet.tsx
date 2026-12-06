"use client";

/* eslint-disable @next/next/no-img-element */

import { useState } from "react";

const asset = (name: string) => `/assets/sheet/${name}.svg`;

// 23 columns x 15 rows of the seat minimap, reproduced from Figma's literal
// dot-by-dot layout (node 9:375) as a compact grid instead of ~300 JSX
// elements: '.' = no seat, 'd' = regular seat, 'l' = highlighted seat.
const MINIMAP_COLS = [
  88.64, 97.67, 106.7, 115.73, 124.77, 133.8, 151.86, 160.9, 169.93, 178.96,
  187.99, 197.03, 206.06, 215.09, 224.12, 233.16, 242.19, 260.25, 269.29,
  278.32, 287.35, 296.38, 305.42,
];
const MINIMAP_ROWS = [
  327.95, 336.99, 346.02, 355.05, 364.08, 373.12, 382.15, 391.18, 400.21,
  409.25, 418.28, 427.31, 436.34, 445.38, 454.41,
];
const MINIMAP_GRID = [
  "dddddddddddd..llldd....",
  "ddddddddddddddddddd....",
  "ddddddddddddddddddd....",
  "ddddddddddllddddddd....",
  "ddddddddddddddddddd....",
  "ddddddddddldldddddd....",
  "ddddddddddllllddddd....",
  "ddddddddddllllddddd....",
  "ddddddddddllllllldd....",
  "ddddddddddllllldddd....",
  "dddddddddllddldddddllll",
  "ddddddddddddddddddddddl",
  "ddddddddddldddddddddddl",
  "dddddddddd...dddddddddl",
  "dddddddddd...dddddddddl",
];

const MINIMAP_ORIGIN_X = Math.min(...MINIMAP_COLS);
const MINIMAP_ORIGIN_Y = Math.min(...MINIMAP_ROWS);
const DOT_SIZE = 5.065;
const MINIMAP_WIDTH = Math.max(...MINIMAP_COLS) - MINIMAP_ORIGIN_X + DOT_SIZE;
const MINIMAP_HEIGHT = Math.max(...MINIMAP_ROWS) - MINIMAP_ORIGIN_Y + DOT_SIZE;

function SeatMiniMap() {
  return (
    <div
      className="relative mx-auto"
      style={{ width: MINIMAP_WIDTH, height: MINIMAP_HEIGHT }}
    >
      {MINIMAP_GRID.flatMap((row, r) =>
        row.split("").map((cell, c) => {
          if (cell === ".") return null;
          return (
            <div
              key={`${r}-${c}`}
              className={`absolute size-[5.065px] rounded-[0.633px] ${
                cell === "l" ? "bg-[#d2d2d5]" : "bg-[#2f2f2f]"
              }`}
              style={{
                left: MINIMAP_COLS[c] - MINIMAP_ORIGIN_X,
                top: MINIMAP_ROWS[r] - MINIMAP_ORIGIN_Y,
              }}
            />
          );
        }),
      )}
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
  onClose,
  onConfirm,
}: {
  movieTitle?: string;
  theaterLabel?: string;
  showtimeLabel?: string;
  remainingSeats?: number;
  totalSeats?: number;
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
            <SeatMiniMap />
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

        <div className="shrink-0 border-t-[0.844px] border-solid border-[#f0f0f2] px-[18.15px] pb-[20px] pt-[16px]">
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
