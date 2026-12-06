"use client";

/* eslint-disable @next/next/no-img-element */

import { useCallback, useEffect, useRef, useState } from "react";

import StatusBar from "@/components/phone/StatusBar";

const asset = (name: string) => `/assets/seat-select/${name}.svg`;

const ROWS = "ABCDEFGHIJKLMNO".split("");
const COLS = 19;
const PITCH = 33.98;
const SEAT_W = 29.545;
const SEAT_H = 29.123;
const PRICE_PER_SEAT = 10000;

// Seat grid reproduced from Figma (node 12:535): one char per column (1-19),
// 'X' = no seat (structural gap), 'o' = already booked, 's'/'b' = the two
// available-seat tones the design alternates for visual texture.
const SEAT_GRID = [
  "sbsbsbbsbssbXXooosb", // A
  "sbsbsbbsbsbsbsbsbsb", // B
  "sbsbsbbsbsbsbsbsbsb", // C
  "sbsbsbbssboobsbbssb", // D
  "sbsbsbbsbsbsbsbbssb", // E
  "sbsbsbbssbobobssssb", // F
  "sbsbsbbssboooobsssb", // G
  "sbsbsbbssboooobsssb", // H
  "sbsbsbbssbooooooosb", // I
  "sbsbsbbssbooooobssb", // J
  "sbsbsbbsboobbobsbsb", // K
  "sbsbsbbsbsbsbsbsbsb", // L
  "sbbsbsbsbsosbsbsbsb", // M
  "sbsbsbsbsbXXXbsbsbs", // N
  "bsbsbsbsbsXXXsbsbsb", // O
];

// x offset of column n (1-indexed), with the two aisles Figma places after
// columns 6 and 17, shifted so column 1 sits at x=0.
function colX(n: number) {
  return (n - 1) * PITCH + (n > 6 ? PITCH : 0) + (n > 17 ? PITCH : 0);
}

const CANVAS_WIDTH = colX(COLS) + SEAT_W;
const CANVAS_HEIGHT = ROWS.length * PITCH + SEAT_H;

// Scale factor for the top-left minimap preview: full seat canvas shrunk to
// a ~100px-wide overview so a viewport rectangle can show which part of the
// (much larger, pannable) seat chart is currently on screen.
const MINIMAP_SCALE = 100 / CANVAS_WIDTH;
const MINIMAP_WIDTH = CANVAS_WIDTH * MINIMAP_SCALE;
const MINIMAP_HEIGHT = CANVAS_HEIGHT * MINIMAP_SCALE;

type Seat = { id: string; row: string; col: number; tone: "s" | "b"; booked: boolean; x: number; y: number };

const SEATS: Seat[] = ROWS.flatMap((row, rowIndex) =>
  Array.from({ length: COLS }, (_, i) => i + 1)
    .map((col) => ({ col, char: SEAT_GRID[rowIndex][col - 1] }))
    .filter(({ char }) => char !== "X")
    .map(({ col, char }) => ({
      id: `${row}${col}`,
      row,
      col,
      tone: (char === "o" ? "s" : char) as "s" | "b",
      booked: char === "o",
      x: colX(col),
      y: rowIndex * PITCH,
    })),
);

function SeatButton({ seat, selected, onToggle }: { seat: Seat; selected: boolean; onToggle: () => void }) {
  const base = seat.booked
    ? "bg-[#302d2d] text-[#5c5c5c] cursor-not-allowed"
    : selected
      ? "bg-[#6519dc] text-white"
      : seat.tone === "s"
        ? "bg-[#a6a6a6] text-white"
        : "border-[1.097px] border-solid border-[#e8e8e8] bg-[#454545] text-white";

  return (
    <button
      type="button"
      disabled={seat.booked}
      onClick={onToggle}
      aria-label={`좌석 ${seat.id}`}
      data-node-id={seat.id}
      className={`absolute flex items-center justify-center rounded-[1.266px] text-[12.662px] ${base}`}
      style={{ left: seat.x, top: seat.y, width: SEAT_W, height: SEAT_H }}
    >
      {seat.booked ? null : seat.id}
    </button>
  );
}

type Viewport = { x: number; y: number; w: number; h: number };

/**
 * Top-left preview inset (per public/assets/screenshot/좌석 선택1-2.PNG):
 * a shrunk-down overview of the whole seat chart with a highlighted
 * rectangle showing which part is currently visible, so panning around the
 * big canvas doesn't lose you.
 */
function SeatMinimap({ viewport }: { viewport: Viewport }) {
  const boxWidth = Math.max(8, viewport.w * MINIMAP_WIDTH);
  const boxHeight = Math.max(8, viewport.h * MINIMAP_HEIGHT);

  return (
    <div
      className="relative overflow-hidden rounded-[3px] bg-black/70"
      style={{ width: MINIMAP_WIDTH, height: MINIMAP_HEIGHT }}
    >
      {SEATS.map((seat) => (
        <div
          key={seat.id}
          className={`absolute rounded-[0.5px] ${seat.booked ? "bg-[#4a4a4a]" : "bg-[#b0b0b0]"}`}
          style={{
            left: seat.x * MINIMAP_SCALE,
            top: seat.y * MINIMAP_SCALE,
            width: Math.max(1, SEAT_W * MINIMAP_SCALE),
            height: Math.max(1, SEAT_H * MINIMAP_SCALE),
          }}
        />
      ))}
      <div
        className="absolute rounded-[1px] border-[1.5px] border-solid border-[#8b5cf6]"
        style={{
          left: viewport.x * (MINIMAP_WIDTH - boxWidth),
          top: viewport.y * (MINIMAP_HEIGHT - boxHeight),
          width: boxWidth,
          height: boxHeight,
        }}
      />
    </div>
  );
}

/**
 * Screen 3 — 좌석선택 (Figma node 12:534), with the selected-seat styling
 * from node 12:1960 modeled as interactive state rather than a separate
 * screen. The ~280 seats (node 12:535 "Seat Map Canvas") are generated from
 * a compact per-row grid string instead of one literal element per seat.
 */
export default function SeatSelectScreen({
  movieTitle = "어벤져스: 둠스데이",
  theaterLabel = "수원 컴포트 1관(프리미어시네마EX)",
  showtimeLabel = "12.16(수) 08:30",
  requiredSeatCount = 1,
  onBack,
  onChangePeople,
  onConfirm,
}: {
  movieTitle?: string;
  theaterLabel?: string;
  showtimeLabel?: string;
  requiredSeatCount?: number;
  onBack?: () => void;
  onChangePeople?: () => void;
  onConfirm?: (seatIds: string[]) => void;
}) {
  const [selected, setSelected] = useState<string[]>([]);
  const canConfirm = selected.length === requiredSeatCount;
  const price = selected.length * PRICE_PER_SEAT;

  const scrollRef = useRef<HTMLDivElement>(null);
  const [viewport, setViewport] = useState<Viewport>({ x: 0, y: 0, w: 1, h: 1 });

  const updateViewport = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const maxScrollLeft = el.scrollWidth - el.clientWidth;
    const maxScrollTop = el.scrollHeight - el.clientHeight;
    setViewport({
      x: maxScrollLeft > 0 ? el.scrollLeft / maxScrollLeft : 0,
      y: maxScrollTop > 0 ? el.scrollTop / maxScrollTop : 0,
      w: el.scrollWidth > 0 ? Math.min(1, el.clientWidth / el.scrollWidth) : 1,
      h: el.scrollHeight > 0 ? Math.min(1, el.clientHeight / el.scrollHeight) : 1,
    });
  }, []);

  useEffect(() => {
    updateViewport();
    window.addEventListener("resize", updateViewport);
    return () => window.removeEventListener("resize", updateViewport);
  }, [updateViewport]);

  const toggleSeat = (id: string) => {
    setSelected((prev) => {
      if (prev.includes(id)) return prev.filter((s) => s !== id);
      if (prev.length >= requiredSeatCount) return [...prev.slice(1), id];
      return [...prev, id];
    });
  };

  return (
    <div className="relative flex h-dvh w-full flex-col bg-[#1b1b1b]" data-node-id="12:534" data-name="Screen 3 - 좌석선택">
      {/* Header */}
      <div className="relative h-[102.987px] w-[390px] shrink-0 bg-white">
        <StatusBar time="11:28" />
        <button type="button" onClick={onBack} aria-label="뒤로가기" className="absolute left-[18.15px] top-[64.58px] h-[20.26px] w-[19.84px]">
          <svg viewBox="0 0 20 20" fill="none" className="h-full w-full">
            <path d="M12.5 3.5 5 10l7.5 6.5" stroke="#111" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <p className="absolute left-1/2 top-[64.71px] -translate-x-1/2 whitespace-nowrap text-[14.351px] text-[#111]">
          {showtimeLabel}
        </p>
      </div>

      {/* Seat map (pans both ways, like a real cinema seat chart) */}
      <div ref={scrollRef} onScroll={updateViewport} className="relative flex-1 overflow-auto">
        <div className="sticky left-[16px] top-[16px] z-20 h-0 w-0 overflow-visible">
          <div className="absolute left-0 top-0">
            <SeatMinimap viewport={viewport} />
          </div>
        </div>
        <div className="relative" style={{ width: CANVAS_WIDTH + 48, height: CANVAS_HEIGHT + 96, padding: "56px 24px 0" }}>
          <img
            alt=""
            className="mx-auto block"
            style={{ width: CANVAS_WIDTH - 10, height: 24 }}
            src={asset("screen-curve")}
          />
          <p className="mt-[8px] text-center text-[26.169px] font-bold tracking-wide text-[#5c5c5c]">SCREEN</p>
          <div className="relative mt-[36px]" style={{ width: CANVAS_WIDTH, height: CANVAS_HEIGHT }}>
            {SEATS.map((seat) => (
              <SeatButton
                key={seat.id}
                seat={seat}
                selected={selected.includes(seat.id)}
                onToggle={() => toggleSeat(seat.id)}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Bottom sheet */}
      <div className="shrink-0 rounded-t-[12px] bg-white px-[18.15px] pb-[20px] pt-[20px]">
        <p className="whitespace-nowrap text-[16.039px] font-bold text-[#111]">{movieTitle}</p>
        <p className="mt-[8px] whitespace-nowrap text-[12.24px] text-[#555]">{theaterLabel}</p>
        <div className="mt-[14px] h-[0.844px] w-full bg-[#e6e6e9]" />
        <div className="mt-[12px] flex items-center justify-between">
          <div className="flex items-center gap-[10px]">
            <p className="whitespace-nowrap text-[14.351px] text-[#111]">
              성인{requiredSeatCount}
            </p>
            <button
              type="button"
              onClick={onChangePeople}
              className="flex h-[29.545px] w-[59.935px] items-center justify-center rounded-[3.377px] border-[0.844px] border-solid border-[#bebec3] bg-white"
            >
              <span className="whitespace-nowrap text-[12.24px] text-[#666]">인원변경</span>
            </button>
          </div>
          <p className="whitespace-nowrap text-[14.351px] font-bold text-[#111]">
            {price.toLocaleString("ko-KR")}원
          </p>
        </div>

        <div className="mt-[14px] flex items-center gap-[8px] rounded-[14.773px] bg-gradient-to-r from-[#eee2fb] to-[#c79bf7] px-[14px] py-[7px]">
          <span className="whitespace-nowrap text-[7.175px] font-bold text-[#e5602b]">청년문화예술패스</span>
          <span className="whitespace-nowrap text-[10.552px] font-medium text-[#4a2a8c]">
            콤보 3천원 할인! 영화 초대권 당첨 기회까지!
          </span>
        </div>

        <button
          type="button"
          disabled={!canConfirm}
          onClick={() => onConfirm?.(selected)}
          className={`mt-[14px] h-[53.6px] w-full rounded-[12.662px] text-[16.039px] font-bold text-white transition-colors ${
            canConfirm ? "bg-[#6519dc]" : "bg-[#cdcdd2]"
          }`}
        >
          결제하기
        </button>
      </div>
    </div>
  );
}
