"use client";

/* eslint-disable @next/next/no-img-element */

import { useState } from "react";

import StatusBar from "@/components/phone/StatusBar";
import SunBadge from "@/components/phone/SunBadge";

const asset = (name: string) => `/assets/movie-select/${name}.svg`;

export type Showtime = {
  time: string;
  end: string;
  available: number;
  total: number;
  morning?: boolean;
};

export type Auditorium = {
  name: string;
  format: string;
  showtimes: Showtime[];
};

export type Theater = {
  name: string;
  expanded: boolean;
  auditoriums?: Auditorium[];
};

const POSTERS: { label: string; from: string; to: string }[] = [
  { label: "어벤져스", from: "#2c5a38", to: "#0b1a10" },
  { label: "듄", from: "#e0a441", to: "#7a4a14" },
  { label: "뉴른베르크", from: "#3a404c", to: "#14171c" },
  { label: "", from: "#f0b64e", to: "#d8587f" },
  { label: "헥스", from: "#2b3f7c", to: "#8a3f8c" },
  { label: "", from: "#e6daf0", to: "#bda6d8" },
];

const THEATER_PILLS = ["수원", "수원남문", "수원인계", "수원AK플라자"];

const DATES: { day: string; label: string; color: string; selected?: boolean }[] = [
  { day: "12.16", label: "수", color: "text-white", selected: true },
  { day: "17", label: "목", color: "text-[#1a1a1a]" },
  { day: "18", label: "금", color: "text-[#1a1a1a]" },
  { day: "19", label: "토", color: "text-[#37a6f7]" },
  { day: "20", label: "일", color: "text-[#f4524d]" },
];

const THEATERS: Theater[] = [
  {
    name: "수원",
    expanded: true,
    auditoriums: [
      {
        name: "컴포트 1관(프리미어시네마EX)",
        format: "2D(자막)",
        showtimes: [
          { time: "08:30", end: "~11:10", available: 261, total: 297, morning: true },
          { time: "14:30", end: "~17:10", available: 275, total: 297 },
          { time: "17:35", end: "~20:15", available: 251, total: 297 },
          { time: "20:40", end: "~23:20", available: 243, total: 297 },
        ],
      },
      {
        name: "컴포트 4관(리클라이너)",
        format: "2D(자막)",
        showtimes: [
          { time: "10:45", end: "~13:25", available: 66, total: 76, morning: true },
          { time: "13:45", end: "~16:25", available: 76, total: 76 },
          { time: "16:45", end: "~19:25", available: 66, total: 76 },
          { time: "19:40", end: "~22:20", available: 33, total: 76 },
        ],
      },
      {
        name: "컴포트 5관(리클라이너)",
        format: "2D(자막)",
        showtimes: [
          { time: "09:30", end: "~12:10", available: 76, total: 91, morning: true },
          { time: "12:35", end: "~15:15", available: 76, total: 91 },
          { time: "15:40", end: "~18:20", available: 52, total: 91 },
          { time: "18:45", end: "~21:25", available: 59, total: 91 },
          { time: "21:50", end: "~24:30", available: 68, total: 91 },
        ],
      },
    ],
  },
  { name: "수원남문", expanded: false },
  { name: "수원인계", expanded: false },
  { name: "수원AK플라자(수원역)", expanded: false },
];

function PosterChip({ label, from, to, selected }: { label: string; from: string; to: string; selected?: boolean }) {
  return (
    <div
      className="relative h-[84px] w-[59.935px] shrink-0 overflow-hidden rounded-[5.909px]"
      style={{
        backgroundImage: `linear-gradient(to bottom, ${from}, ${to})`,
        boxShadow: selected ? "0 0 0 2.532px #6519dc" : undefined,
      }}
      data-node-id="9:26"
    >
      {label ? (
        <p className="absolute bottom-[1px] left-1/2 -translate-x-1/2 whitespace-nowrap text-center text-[9.286px] font-bold text-white/85">
          {label}
        </p>
      ) : null}
    </div>
  );
}

function TimeSlotCard({ slot, onSelect }: { slot: Showtime; onSelect?: (slot: Showtime) => void }) {
  return (
    <button
      type="button"
      onClick={() => onSelect?.(slot)}
      className="flex h-[71.331px] w-[81.883px] shrink-0 flex-col items-center rounded-[4.221px] border-[0.844px] border-solid border-[#d5d5d8] bg-white pt-[12px]"
      data-name={`Time ${slot.time}`}
    >
      <div className="flex items-center gap-[2px]">
        <p className="whitespace-nowrap text-[16.883px] font-bold text-[#1a1a1a]">{slot.time}</p>
        {slot.morning ? <SunBadge className="mb-[2px]" /> : null}
      </div>
      <p className="mt-[2px] whitespace-nowrap text-[10.13px] text-[#9a9a9a]">{slot.end}</p>
      <div className="mt-auto flex w-full justify-center rounded-b-[3.799px] bg-[#f1f1f4] py-[2px]">
        <p className="whitespace-nowrap text-[12.662px]">
          <span className="text-[#5b1dd1]">{slot.available}</span>
          <span className="text-[#cfcfd4]"> | </span>
          <span className="text-[#8e8e93]">{slot.total}</span>
        </p>
      </div>
    </button>
  );
}

function AuditoriumRow({
  auditorium,
  onSelectShowtime,
}: {
  auditorium: Auditorium;
  onSelectShowtime?: (auditorium: Auditorium, slot: Showtime) => void;
}) {
  return (
    <div className="mt-[20px] px-[18.15px]">
      <div className="flex items-baseline justify-between">
        <p className="whitespace-nowrap text-[12.24px] font-bold text-[#1a1a1a]">{auditorium.name}</p>
        <p className="whitespace-nowrap text-[12.24px] text-[#1a1a1a]">{auditorium.format}</p>
      </div>
      <div className="mt-[8px] flex flex-wrap gap-x-[8.6px] gap-y-[8.87px]">
        {auditorium.showtimes.map((slot) => (
          <TimeSlotCard key={slot.time} slot={slot} onSelect={(s) => onSelectShowtime?.(auditorium, s)} />
        ))}
      </div>
    </div>
  );
}

function TheaterSection({
  theater,
  expanded,
  onToggle,
  onSelectShowtime,
}: {
  theater: Theater;
  expanded: boolean;
  onToggle?: () => void;
  onSelectShowtime?: (theater: Theater, auditorium: Auditorium, slot: Showtime) => void;
}) {
  return (
    <div>
      <div className="flex items-center justify-between px-[18.15px] pt-[19px]">
        <button type="button" onClick={onToggle} className="flex items-center gap-[5.4px]">
          <img alt="" className="block size-[16.883px]" src={asset("star")} />
          <p className="whitespace-nowrap text-[16.883px] font-bold text-[#1a1a1a]">{theater.name}</p>
          <img
            alt=""
            className="block h-[5.06px] w-[10.13px]"
            style={{ transform: expanded ? undefined : "rotate(180deg)" }}
            src={asset("chevron")}
          />
        </button>
        <button
          type="button"
          className="flex h-[29.545px] w-[59.935px] items-center justify-center rounded-[3.377px] border-[0.844px] border-solid border-[#bebec3] bg-white"
        >
          <span className="whitespace-nowrap text-[12.24px] text-[#666]">극장안내</span>
        </button>
      </div>
      {expanded
        ? theater.auditoriums?.map((auditorium) => (
            <AuditoriumRow
              key={auditorium.name}
              auditorium={auditorium}
              onSelectShowtime={(a, s) => onSelectShowtime?.(theater, a, s)}
            />
          ))
        : null}
      <div className="mt-[20px] h-[8.019px] w-full bg-[#f4f4f6]" />
    </div>
  );
}

/**
 * Screen 2 — 영화별 예매 (Figma node 9:2).
 * Repeating list structures (poster strip, theater pills, date cells,
 * showtime grids) are built with flex layouts fed by small data arrays
 * instead of literal absolute positions, while one-off decorative pieces
 * keep the Figma pixel values.
 */
export default function MovieSelectScreen({
  onSelectShowtime,
  onClose,
}: {
  onSelectShowtime?: (theater: Theater, auditorium: Auditorium, slot: Showtime) => void;
  onClose?: () => void;
}) {
  const [expanded, setExpanded] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(THEATERS.map((t) => [t.name, t.expanded])),
  );
  const [segment, setSegment] = useState<"all" | "special">("all");

  return (
    <div className="relative min-h-full w-[390px] bg-white pb-[24px]" data-node-id="9:2" data-name="Screen 2 - 영화별 예매">
      {/* Header */}
      <div className="relative h-[102.987px] w-[390px] bg-[#6519dc]" data-node-id="9:3" data-name="Header">
        <StatusBar time="11:27" dark />
        <p className="absolute left-[18.15px] top-[65.21px] whitespace-nowrap text-[16.039px] font-bold text-[#d6bff6]">
          극장별 예매
        </p>
        <p className="absolute left-[116.49px] top-[65.21px] whitespace-nowrap text-[16.039px] font-bold text-white">
          영화별 예매
        </p>
        <button type="button" onClick={onClose} aria-label="닫기" className="absolute left-[352px] top-[66.7px] size-[16.04px]">
          <img alt="" className="absolute inset-0 block size-full" src={asset("menu1")} />
          <img alt="" className="absolute inset-0 block size-full" src={asset("menu2")} />
        </button>
      </div>

      {/* Selected movie */}
      <div className="flex items-center gap-[10px] px-[18.15px] pt-[14px]">
        <span className="flex h-[14.351px] w-[15.195px] items-center justify-center rounded-[1.688px] bg-[#f2a81d] text-[10.13px] font-bold text-white">
          12
        </span>
        <p className="flex-1 whitespace-nowrap text-[16.883px] font-bold text-[#1a1a1a]">어벤져스: 둠스데이</p>
        <button
          type="button"
          className="flex h-[29.123px] w-[59.935px] items-center justify-center rounded-[3.377px] border-[0.844px] border-solid border-[#bebec3] bg-white"
        >
          <span className="whitespace-nowrap text-[12.24px] text-[#666]">전체영화</span>
        </button>
      </div>

      {/* Poster strip */}
      <div className="mt-[14px] flex gap-[10.13px] overflow-x-auto px-[18.15px] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {POSTERS.map((poster, i) => (
          <PosterChip key={i} {...poster} selected={i === 0} />
        ))}
      </div>

      {/* Theater pills */}
      <div className="mt-[16px] flex items-center justify-between px-[18.15px]">
        <div className="flex gap-[6.33px] overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {THEATER_PILLS.map((pill) => (
            <span
              key={pill}
              className="flex h-[29.545px] shrink-0 items-center justify-center whitespace-nowrap rounded-[14.773px] bg-[#6519dc] px-[14px] text-[13.506px] font-medium text-white"
            >
              {pill}
            </span>
          ))}
        </div>
        <button
          type="button"
          className="ml-[8px] flex h-[29.545px] w-[59.935px] shrink-0 items-center justify-center rounded-[3.377px] border-[0.844px] border-solid border-[#bebec3] bg-white"
        >
          <span className="whitespace-nowrap text-[12.24px] text-[#666]">극장변경</span>
        </button>
      </div>

      {/* Date selector */}
      <div className="mt-[16px] flex px-[18.15px]">
        {DATES.map((d) => (
          <div
            key={d.day}
            className={`flex h-[55.714px] w-[52px] flex-col items-center justify-center rounded-[6.753px] ${
              d.selected ? "bg-[#6519dc]" : ""
            }`}
          >
            <p className={`whitespace-nowrap text-[16.039px] font-bold ${d.selected ? "text-white" : d.color}`}>
              {d.day}
            </p>
            <p className={`mt-[2px] whitespace-nowrap text-[10.974px] ${d.selected ? "text-white" : d.color}`}>
              {d.label}
            </p>
          </div>
        ))}
      </div>

      <div className="mt-[16px] h-[8.019px] w-full bg-[#f4f4f6]" />

      {/* Segmented control */}
      <div className="relative mx-[18.15px] mt-[20px] flex h-[31.656px] w-[103.831px] rounded-[5.065px] bg-[#efeff2] p-[1.7px]">
        <button
          type="button"
          onClick={() => setSegment("all")}
          className={`flex flex-1 items-center justify-center rounded-[4.221px] ${
            segment === "all" ? "bg-white shadow-[0px_1px_4px_0px_rgba(0,0,0,0.14)]" : ""
          }`}
        >
          <span className={`whitespace-nowrap text-[12.662px] ${segment === "all" ? "font-medium text-[#1a1a1a]" : "text-[#8a8a8a]"}`}>
            전체
          </span>
        </button>
        <button
          type="button"
          onClick={() => setSegment("special")}
          className={`flex flex-1 items-center justify-center rounded-[4.221px] ${
            segment === "special" ? "bg-white shadow-[0px_1px_4px_0px_rgba(0,0,0,0.14)]" : ""
          }`}
        >
          <span className={`whitespace-nowrap text-[12.662px] ${segment === "special" ? "font-medium text-[#1a1a1a]" : "text-[#8a8a8a]"}`}>
            특별관
          </span>
        </button>
      </div>

      {/* Theater sections */}
      <div className="mt-[20px]">
        {THEATERS.map((theater) => (
          <TheaterSection
            key={theater.name}
            theater={theater}
            expanded={expanded[theater.name] ?? false}
            onToggle={() => setExpanded((e) => ({ ...e, [theater.name]: !e[theater.name] }))}
            onSelectShowtime={onSelectShowtime}
          />
        ))}
      </div>
    </div>
  );
}
