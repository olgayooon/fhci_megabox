"use client";

/* eslint-disable @next/next/no-img-element */

import { useMemo, useState, type ReactNode } from "react";

import StatusBar from "@/components/phone/StatusBar";
import SunBadge from "@/components/phone/SunBadge";
import { theatersFor, isEvening, type Dataset } from "@/lib/experiment1Data";
import { SMALL_HALL_SEATS, BIG_HALL_SEATS, type HallSize } from "@/lib/seatLayout";

export type { HallSize };

// 실제 좌석선택 화면이 쓰는 두 상영관(참고 레포 추출 데이터): 소형관 210석, 대형관 342석.
const HALL_SEAT_COUNT: Record<HallSize, number> = {
  small: SMALL_HALL_SEATS.length,
  big: BIG_HALL_SEATS.length,
};

// 저녁 시간대(17~22시, experiment1Data.ts의 isEvening과 동일 정의)에
// 대형관을 쓰는 극장 — 광명AK플라자(0), 금정AK플라자(2), 안양일번가(3).
const BIG_HALL_THEATER_INDICES = new Set([0, 2, 3]);

// 설계서 1.4의 회차 데이터(세트 X/Y)는 극장마다 서로 다른 가상 상영관
// 크기(171/148/120/200/96석)를 쓰지만, 실제 좌석선택 화면은 이 소형관/
// 대형관 두 곳뿐이다. 두 숫자 체계가 서로 달라 보이지 않도록 —
// "63/171" 다음에 210석 좌석판이 뜨는 식이 아니라 — 이 화면에 보여줄
// "잔여/전체"만 점유율은 그대로 두고 분모를 실제 좌석판(해당 회차가 쓸
// hall)과 맞춰 다시 스케일한다. 실험 데이터(src/lib/experiment1Data.ts)
// 자체, 그리고 /exp1·/session이 쓰는 원래 숫자는 건드리지 않는다 —
// 설계서에 명시된 실험용 수치이기 때문이다.
function scaleToRealHall(remaining: number, total: number, hall: HallSize) {
  const seatCount = HALL_SEAT_COUNT[hall];
  const ratio = remaining / Math.max(1, total);
  return { available: Math.round(ratio * seatCount), total: seatCount };
}

const asset = (name: string) => `/assets/movie-select/${name}.svg`;

// 상영 종료 시각은 설계서에 없어 실험 2(experiment2Data.ts)와 같은 가정을 쓴다:
// 러닝타임 2시간 + 쉬는 시간 10분.
function addRuntime(time: string) {
  const [h, m] = time.split(":").map(Number);
  const total = h * 60 + m + 2 * 60 + 10;
  const hh = Math.floor(total / 60) % 24;
  const mm = total % 60;
  return `~${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
}

export type Showtime = {
  time: string;
  end: string;
  available: number;
  total: number;
  hall: HallSize;
  morning?: boolean;
  soldout?: boolean;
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

const POSTERS: { label: string; from: string; to: string; src?: string }[] = [
  { label: "어벤져스", from: "#2c5a38", to: "#0b1a10", src: "/posters/avengers-doomsday.jpg" },
  { label: "듄", from: "#e0a441", to: "#7a4a14", src: "/posters/dune-part3.jpg" },
  { label: "뉘른베르크", from: "#3a404c", to: "#14171c", src: "/posters/nuremberg.jpg" },
  { label: "짱구는 못말려: 나의 요괴 바캉스", from: "#f0b64e", to: "#d8587f", src: "/posters/crayon-shin-chan.jpg" },
  { label: "헥스", from: "#2b3f7c", to: "#8a3f8c", src: "/posters/hex.jpg" },
  { label: "천년여우", from: "#e6daf0", to: "#bda6d8", src: "/posters/sennen-joyuu.jpg" },
];

// 설계서 1.4 "회차 데이터 (세트 X, Y)"의 극장 5곳 — 1~3번은 설계서가 준
// 실제 지점명, 4·5번("극장 4"/"극장 5")은 설계서가 "팀에서 정해야 한다"고
// 비워 둔 자리라 실존 메가박스 지점명(안양일번가, 시흥배곧)으로 채웠다.
const THEATER_NAMES = ["광명AK플라자", "광명소하", "금정AK플라자", "안양일번가", "시흥배곧"];

const DATES: { day: string; label: string; color: string }[] = [
  { day: "12.16", label: "수", color: "text-[#1a1a1a]" },
  { day: "17", label: "목", color: "text-[#1a1a1a]" },
  { day: "18", label: "금", color: "text-[#1a1a1a]" },
  { day: "19", label: "토", color: "text-[#37a6f7]" },
  { day: "20", label: "일", color: "text-[#f4524d]" },
];

// scaleSeatCounts=false면 experiment1Data.ts의 원본 숫자(171/148/120/200/96
// 기준)를 그대로 보여준다 — 지금은 쓰지 않지만(모든 화면이 기본값 true로
// 실제 좌석판 기준 숫자를 보여줌) 필요하면 다시 끌 수 있도록 남겨둔다.
// 실험 1(TheaterToggleTask)의 정답 판정 기준(ANSWER_THRESHOLD)은 이 재스케일
// 이후의 숫자(실제 소형관 210석·대형관 342석 기준)에 맞춰 따로 잡혀 있다 —
// experiment1Data.ts의 answerFor()가 쓰던 원본 수치 기준 "10석 이상"은
// 더 이상 쓰지 않는다.
function buildTheaters(dataset: Dataset, date: "16" | "17", scaleSeatCounts: boolean): Theater[] {
  const data = theatersFor(dataset);
  return data.map((t, i) => ({
    name: THEATER_NAMES[i] ?? t.name,
    expanded: i === 0,
    auditoriums: [
      {
        name: t.auditorium,
        format: "2D(자막)",
        showtimes: (date === "16" ? t.d16 : t.d17).map((s) => {
          const remaining = s.remaining === "soldout" ? 0 : s.remaining;
          const hall: HallSize = BIG_HALL_THEATER_INDICES.has(i) && isEvening(s.time) ? "big" : "small";
          const scaled = scaleSeatCounts ? scaleToRealHall(remaining, t.totalSeats, hall) : { available: remaining, total: t.totalSeats };
          return {
            time: s.time,
            end: addRuntime(s.time),
            available: s.remaining === "soldout" ? 0 : scaled.available,
            total: scaled.total,
            hall,
            morning: Number(s.time.split(":")[0]) < 12,
            soldout: s.remaining === "soldout",
          };
        }),
      },
    ],
  }));
}

function PosterChip({ label, from, to, src, selected }: { label: string; from: string; to: string; src?: string; selected?: boolean }) {
  return (
    <div
      className="relative h-[84px] w-[59.935px] shrink-0 overflow-hidden rounded-[5.909px]"
      style={{
        backgroundImage: src ? undefined : `linear-gradient(to bottom, ${from}, ${to})`,
        boxShadow: selected ? "0 0 0 2.532px #6519dc" : undefined,
      }}
      data-node-id="9:26"
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={label || "포스터"} className="size-full object-cover" />
      ) : null}
      {label && !src ? (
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
      disabled={slot.soldout}
      onClick={() => onSelect?.(slot)}
      className={`flex h-[71.331px] w-[81.883px] shrink-0 flex-col items-center rounded-[4.221px] border-[0.844px] border-solid pt-[12px] ${
        slot.soldout ? "border-[#e2e2e5] bg-[#f4f4f6]" : "border-[#d5d5d8] bg-white"
      }`}
      data-name={`Time ${slot.time}`}
    >
      <div className="flex items-center gap-[2px]">
        <p className={`whitespace-nowrap text-[16.883px] font-bold ${slot.soldout ? "text-[#9a9a9a]" : "text-[#1a1a1a]"}`}>{slot.time}</p>
        {slot.morning ? <SunBadge className="mb-[2px]" /> : null}
      </div>
      <p className="mt-[2px] whitespace-nowrap text-[10.13px] text-[#9a9a9a]">{slot.end}</p>
      <div className="mt-auto flex w-full justify-center rounded-b-[3.799px] bg-[#f1f1f4] py-[2px]">
        {slot.soldout ? (
          <p className="whitespace-nowrap text-[12.662px] text-[#9a9a9a]">매진</p>
        ) : (
          <p className="whitespace-nowrap text-[12.662px]">
            <span className="text-[#5b1dd1]">{slot.available}</span>
            <span className="text-[#cfcfd4]"> | </span>
            <span className="text-[#8e8e93]">{slot.total}</span>
          </p>
        )}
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
      <div className="mt-[8px] flex flex-wrap gap-[12px]">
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
      {onToggle ? (
        <button
          type="button"
          onClick={onToggle}
          className="flex w-full items-center justify-between px-[18.15px] pt-[19px]"
        >
          <span className="flex items-center gap-[5.4px]">
            <img alt="" className="block size-[16.883px]" src={asset("star")} />
            <span className="whitespace-nowrap text-[16.883px] font-bold text-[#1a1a1a]">{theater.name}</span>
            <img
              alt=""
              className="block h-[5.06px] w-[10.13px]"
              style={{ transform: expanded ? undefined : "rotate(180deg)" }}
              src={asset("chevron")}
            />
          </span>
          <span className="flex h-[29.545px] w-[59.935px] items-center justify-center rounded-[3.377px] border-[0.844px] border-solid border-[#bebec3] bg-white">
            <span className="whitespace-nowrap text-[12.24px] text-[#666]">극장안내</span>
          </span>
        </button>
      ) : (
        <div className="flex items-center justify-between px-[18.15px] pt-[19px]">
          <div className="flex items-center gap-[5.4px]">
            <img alt="" className="block size-[16.883px]" src={asset("star")} />
            <p className="whitespace-nowrap text-[16.883px] font-bold text-[#1a1a1a]">{theater.name}</p>
          </div>
          <div className="flex h-[29.545px] w-[59.935px] items-center justify-center rounded-[3.377px] border-[0.844px] border-solid border-[#bebec3] bg-white">
            <span className="whitespace-nowrap text-[12.24px] text-[#666]">극장안내</span>
          </div>
        </div>
      )}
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
  dataset = "X",
  variant = "A",
  scaleSeatCounts = true,
  theatersOverride,
  onSelectShowtime,
  onClose,
  onDateChange,
  closeButton,
  onSpecialBlocked,
  onToggleTheater,
}: {
  dataset?: Dataset;
  /** 실험1(설계서 1장): A는 첫 극장만 펼친 채 시작, B는 5곳 전부 펼친 채
   * 시작한다 — 토글 자체는 둘 다 동일하게 있다. */
  variant?: "A" | "B";
  /** false면 experiment1Data.ts의 원본 좌석 숫자를 그대로 보여준다(실험1 전용 — 정답 판정 기준과 화면 숫자를 일치시키기 위함). */
  scaleSeatCounts?: boolean;
  /** 주어지면 buildTheaters()(설계서 1.4의 5극장 데이터) 대신 이 목록을 그대로 쓴다 — 날짜 탭도 비활성화된다(실험2처럼 단일 날짜·단일 극장 회차표만 보여줄 때 사용). */
  theatersOverride?: Theater[];
  onSelectShowtime?: (theater: Theater, auditorium: Auditorium, slot: Showtime, date: "16" | "17") => void;
  onClose?: () => void;
  onDateChange?: (date: "16" | "17") => void;
  /** 실험에서 헤더의 "닫기"(X) 자리를 대신 쓸 요소 — 주어지면 X 대신 이걸 그 자리에 렌더링한다(메인 플로우는 생략해서 그대로 X를 쓴다). */
  closeButton?: ReactNode;
  /** 주어지면 "특별관" 세그먼트를 눌러도 전환하지 않고 이 콜백만 호출한다(실험1·2: 올바른 진입경로가 아님을 안내). 메인 플로우는 생략해서 그대로 전환된다. */
  onSpecialBlocked?: () => void;
  /** 실험1(설계서 1.6 "토글 조작 수", A에서만 집계): 극장 펼침/접힘 토글을 누를 때마다 호출된다. */
  onToggleTheater?: (theaterName: string, nextExpanded: boolean) => void;
}) {
  const [date, setDate] = useState<"16" | "17">("16");
  const theaters = useMemo(
    () => theatersOverride ?? buildTheaters(dataset, date, scaleSeatCounts),
    [theatersOverride, dataset, date, scaleSeatCounts],
  );

  // B안은 토글 자체가 없는 게 아니라 기본값이 "전체 펼침"일 뿐이다 — 극장
  // 행을 눌러 개별적으로 접고 펼 수 있다(A와 동일한 토글 UI). 초기 상태만
  // A(첫 극장만 펼침)와 B(5곳 전부 펼침)로 다르다.
  const [expanded, setExpanded] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(theaters.map((t) => [t.name, variant === "B" ? true : t.expanded])),
  );
  const [segment, setSegment] = useState<"all" | "special">("all");

  const changeDate = (next: "16" | "17") => {
    if (theatersOverride) return;
    setDate(next);
    setExpanded(
      Object.fromEntries(
        theaters.map((t) => [t.name, variant === "B" ? true : t.name === theaters[0]?.name]),
      ),
    );
    onDateChange?.(next);
  };

  return (
    <div className="relative min-h-full w-[390px] bg-white pb-[24px]" data-node-id="9:2" data-name="Screen 2 - 영화별 예매">
      {/* Header */}
      <div className="relative h-[55.987px] w-[390px] bg-[#6519dc]" data-node-id="9:3" data-name="Header">
        <StatusBar time="11:27" dark />
        <p className="absolute left-[18.15px] top-[18.21px] whitespace-nowrap text-[16.039px] font-bold text-[#d6bff6]">
          극장별 예매
        </p>
        <p className="absolute left-[116.49px] top-[18.21px] whitespace-nowrap text-[16.039px] font-bold text-white">
          영화별 예매
        </p>
        {closeButton ?? (
          <button type="button" onClick={onClose} aria-label="닫기" className="absolute left-[352px] top-[19.7px] size-[16.04px]">
            <img alt="" className="absolute inset-0 block size-full" src={asset("menu1")} />
            <img alt="" className="absolute inset-0 block size-full" src={asset("menu2")} />
          </button>
        )}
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
          {/* 실험2처럼 theatersOverride로 단일 극장만 줄 때는 그 극장 이름만
              남긴다 — 설계서 원본 5극장 목록(THEATER_NAMES)을 그대로 보여주면
              실제로 고를 수 있는 극장과 안 맞아 혼란을 준다. */}
          {(theatersOverride ? theaters.map((t) => t.name) : THEATER_NAMES).map((pill) => (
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

      {/* Date selector — 설계서 1.5: 12/16, 12/17만 동작한다. */}
      <div className="mt-[16px] flex px-[18.15px]">
        {DATES.map((d, i) => {
          const dayKey = i === 0 ? "16" : (d.day as "17");
          const selectable = (i === 0 || i === 1) && !theatersOverride;
          const selected = selectable && dayKey === date;
          return (
            <button
              type="button"
              key={d.day}
              disabled={!selectable}
              onClick={() => selectable && changeDate(dayKey as "16" | "17")}
              className={`flex h-[55.714px] w-[52px] flex-col items-center justify-center rounded-[6.753px] ${
                selected ? "bg-[#6519dc]" : ""
              }`}
            >
              <p className={`whitespace-nowrap text-[16.039px] font-bold ${selected ? "text-white" : d.color}`}>
                {d.day}
              </p>
              <p className={`mt-[2px] whitespace-nowrap text-[10.974px] ${selected ? "text-white" : d.color}`}>
                {d.label}
              </p>
            </button>
          );
        })}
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
          onClick={() => (onSpecialBlocked ? onSpecialBlocked() : setSegment("special"))}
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
        {theaters.map((theater) => (
          <TheaterSection
            key={theater.name}
            theater={theater}
            expanded={expanded[theater.name] ?? false}
            onToggle={() => {
              const next = !expanded[theater.name];
              setExpanded((e) => ({ ...e, [theater.name]: next }));
              onToggleTheater?.(theater.name, next);
            }}
            onSelectShowtime={(t, a, s) => onSelectShowtime?.(t, a, s, date)}
          />
        ))}
      </div>
    </div>
  );
}
