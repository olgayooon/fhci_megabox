"use client";

/* eslint-disable @next/next/no-img-element */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import StatusBar from "@/components/phone/StatusBar";
import { bookedSeatIds } from "@/lib/seatOccupancy";
import {
  SMALL_HALL_SEATS, SMALL_HALL_DISABLED, SMALL_HALL_WIDTH, SMALL_HALL_HEIGHT,
  BIG_HALL_SEATS, BIG_HALL_DISABLED, BIG_HALL_WIDTH, BIG_HALL_HEIGHT,
  SEAT_PITCH, SEAT_SIZE, type SeatPos, type HallSize,
} from "@/lib/seatLayout";

export type { HallSize };

const asset = (name: string) => `/assets/seat-select/${name}.svg`;
const sheetAsset = (name: string) => `/assets/sheet/${name}.svg`;

const PRICE_PER_SEAT = 10000;
const MINIMAP_HIDE_DELAY = 700;
const MAX_PEOPLE = 8;

// 'tone' is purely a cosmetic checkerboard texture (no booking meaning,
// the real layout carries no such data) so the seat chart doesn't read as
// one flat block of identical buttons. Which seats are actually booked is
// computed per showtime from remainingSeats/totalSeats (src/lib/seatOccupancy.ts).
type Seat = SeatPos & { tone: "s" | "b" };

// Top-left minimap preview box, sized and padded off the reference
// implementation's own captured `.seat-mini-view` (171px wide, with its
// seat-dot canvas inset ~7.5px from every edge — not a flush, edge-to-edge
// shrink of the seat canvas like a naive scale-to-fit would give).
const MINIMAP_BOX_WIDTH = 171;
const MINIMAP_PADDING = 8;

type HallConfig = {
  seats: Seat[];
  disabled: Set<string>;
  totalSeatCells: number;
  canvasWidth: number;
  canvasHeight: number;
  minimapScale: number;
  minimapWidth: number;
  minimapHeight: number;
  minimapPadding: number;
  miniDot: number;
};

function buildHallConfig(seats: SeatPos[], disabled: Set<string>, width: number, height: number): HallConfig {
  const minimapScale = (MINIMAP_BOX_WIDTH - MINIMAP_PADDING * 2) / width;
  // A visible gap between neighboring mini-seat dots (reference draws each
  // dot at 3px with a 3px right margin against a ~34px seat pitch, i.e. ~9%
  // of the pitch) — reproduced at our own scale instead of a flat shrink of
  // the real seat width, so the grid reads as a grid rather than a block.
  const miniDot = Math.max(1, SEAT_PITCH * minimapScale * 0.62);
  return {
    seats: seats.map((s) => ({ ...s, tone: s.col % 2 === 0 ? "b" : "s" })),
    disabled,
    totalSeatCells: seats.length,
    canvasWidth: width,
    canvasHeight: height,
    minimapScale,
    minimapWidth: width * minimapScale + MINIMAP_PADDING * 2,
    minimapHeight: height * minimapScale + MINIMAP_PADDING * 2,
    minimapPadding: MINIMAP_PADDING,
    miniDot,
  };
}

// Real seat-chart geometry extracted from the reference repo
// (ndog-bcat/megabox_a-b, see src/lib/seatLayout.ts). 장애인석 (small hall
// A5/A6, big hall O10/O11/O13/O14) are always unavailable regardless of
// showtime.
const HALLS: Record<HallSize, HallConfig> = {
  small: buildHallConfig(SMALL_HALL_SEATS, SMALL_HALL_DISABLED, SMALL_HALL_WIDTH, SMALL_HALL_HEIGHT),
  big: buildHallConfig(BIG_HALL_SEATS, BIG_HALL_DISABLED, BIG_HALL_WIDTH, BIG_HALL_HEIGHT),
};

// Adjacent free seat in the same row, one pitch away in `direction` (+1
// right, -1 left) — mirrors the reference's `freeNeighbor`.
function freeNeighbor(seats: Seat[], seat: Seat, direction: 1 | -1, bookedIds: Set<string>, selectedIds: Set<string>) {
  return seats.find(
    (n) =>
      n.id !== seat.id &&
      n.row === seat.row &&
      !bookedIds.has(n.id) &&
      !selectedIds.has(n.id) &&
      Math.abs(n.x - seat.x - direction * SEAT_PITCH) < 1,
  );
}

// Picks the seat to auto-select alongside `seat` so selections land as
// pairs: walk left to the free block's edge, then pair left/right by the
// block's parity — mirrors the reference's `partner`.
function findPartner(seats: Seat[], seat: Seat, bookedIds: Set<string>, selectedIds: Set<string>) {
  let left = seat;
  let index = 0;
  let previous = freeNeighbor(seats, left, -1, bookedIds, selectedIds);
  while (previous) {
    left = previous;
    index++;
    previous = freeNeighbor(seats, left, -1, bookedIds, selectedIds);
  }
  const direction: 1 | -1 = index % 2 === 0 ? 1 : -1;
  return (
    freeNeighbor(seats, seat, direction, bookedIds, selectedIds) ??
    freeNeighbor(seats, seat, direction === 1 ? -1 : 1, bookedIds, selectedIds) ??
    null
  );
}

type Selection = { ids: string[]; groups: Record<string, string[]> };
type Counts = { adult: number; teen: number; senior: number };

const EMPTY_COUNTS: Counts = { adult: 0, teen: 0, senior: 0 };
const peopleTotal = (c: Counts) => c.adult + c.teen + c.senior;

function SeatButton({
  seat,
  booked,
  selected,
  blocked,
  onToggle,
}: {
  seat: Seat;
  booked: boolean;
  selected: boolean;
  blocked: boolean;
  onToggle: () => void;
}) {
  // 예매불가 좌석: 테두리 없는 진한 회색 사각형.
  const base = booked
    ? "bg-[#302d2d] text-[#5c5c5c] cursor-not-allowed"
    : selected
      ? "bg-[#8447ff] text-white"
      : blocked
        ? "bg-[#aaaaaa] text-white cursor-not-allowed"
        : seat.tone === "s"
          ? "bg-[#a6a6a6] text-white"
          : "border-[1.097px] border-solid border-[#e8e8e8] bg-[#454545] text-white";

  return (
    <button
      type="button"
      disabled={booked || blocked}
      onClick={onToggle}
      aria-label={`좌석 ${seat.id}`}
      aria-pressed={selected}
      data-node-id={seat.id}
      className={`absolute flex items-center justify-center rounded-[1.266px] text-[12.662px] ${base}`}
      style={{ left: seat.x, top: seat.y, width: SEAT_SIZE, height: SEAT_SIZE }}
    >
      {booked ? null : seat.id}
    </button>
  );
}

type GuideRect = { left: number; top: number; width: number; height: number };

/**
 * Top-left preview inset, reproduced from the reference implementation
 * (https://ndog-bcat.github.io/megabox_a-b/select_seat/A_big/): fixed to
 * the viewport under the header, showing the whole seat chart as tiny
 * square dots with a visible grid gap (tinted by booked/selected state)
 * plus a purple-bordered rectangle for the currently visible slice. It
 * fades in on scroll/selection then auto-hides after a short idle delay
 * instead of staying on screen.
 */
function SeatMinimap({
  hall,
  guide,
  bookedIds,
  selectedIds,
}: {
  hall: HallConfig;
  guide: GuideRect;
  bookedIds: Set<string>;
  selectedIds: Set<string>;
}) {
  return (
    <div
      className="relative overflow-hidden bg-black/90"
      style={{ width: hall.minimapWidth, height: hall.minimapHeight }}
    >
      {hall.seats.map((seat) => (
        <div
          key={seat.id}
          className="absolute"
          style={{
            left: seat.x * hall.minimapScale + hall.minimapPadding,
            top: seat.y * hall.minimapScale + hall.minimapPadding,
            width: hall.miniDot,
            height: hall.miniDot,
            background: bookedIds.has(seat.id) ? "#4a4a4a" : selectedIds.has(seat.id) ? "#8447ff" : "#f1f1f2",
          }}
        />
      ))}
      <div
        className="pointer-events-none absolute border-[4px] border-solid border-[#8447ff]"
        style={{ left: guide.left, top: guide.top, width: guide.width, height: guide.height }}
      />
    </div>
  );
}

const PEOPLE_ROWS: { key: keyof Counts; label: string }[] = [
  { key: "adult", label: "성인" },
  { key: "teen", label: "청소년" },
  { key: "senior", label: "우대" },
];

function PeopleStepper({
  value,
  disabled,
  onDecrease,
  onIncrease,
}: {
  value: number;
  disabled: boolean;
  onDecrease: () => void;
  onIncrease: () => void;
}) {
  return (
    <div className="flex h-[31.234px] w-[81.883px] items-center justify-between rounded-[5.065px] border-[0.844px] border-solid border-[#cfcfd3] bg-white px-[10px]">
      <button
        type="button"
        aria-label="감소"
        disabled={value <= 0}
        onClick={onDecrease}
        className="flex size-[16px] items-center justify-center disabled:opacity-30"
      >
        <img alt="" className="block h-[1.27px] w-[11px]" src={sheetAsset("dash")} />
      </button>
      <p className="w-[16px] whitespace-nowrap text-center text-[14.351px] text-[#111]">{value}</p>
      <button
        type="button"
        aria-label="증가"
        disabled={disabled}
        onClick={onIncrease}
        className="relative flex size-[16px] items-center justify-center disabled:opacity-30"
      >
        <img alt="" className="absolute block h-[1.27px] w-[11px]" src={sheetAsset("dash")} />
        <img alt="" className="absolute block h-[11px] w-[1.27px]" src={sheetAsset("dash-vert")} />
      </button>
    </div>
  );
}

/**
 * 인원변경 바텀시트, ported from the reference's in-page `<dialog>`: a
 * draft of the counts is edited here and only committed on "인원변경 완료".
 * Decreasing any count while seats are already selected first confirms
 * (`window.confirm`) clearing them — same text, same behavior — and
 * "초기화" resets everything (counts + seat selection) after its own
 * confirmation.
 */
function PeopleChangeSheet({
  draft,
  hasSelection,
  onDecrease,
  onIncrease,
  onReset,
  onApply,
  onClose,
}: {
  draft: Counts;
  hasSelection: boolean;
  onDecrease: (key: keyof Counts) => void;
  onIncrease: (key: keyof Counts) => void;
  onReset: () => void;
  onApply: () => void;
  onClose: () => void;
}) {
  const total = peopleTotal(draft);

  return (
    <div className="fixed inset-0 z-40" data-name="인원변경 바텀시트">
      <button
        type="button"
        aria-label="닫기"
        className="fixed inset-0 mx-auto w-full max-w-[390px] bg-black/60"
        onClick={onClose}
      />
      <div className="fixed inset-x-0 bottom-0 mx-auto flex max-h-[80vh] w-full max-w-[390px] flex-col rounded-t-[20px] bg-white px-[18.15px] pb-[20px] pt-[18px]">
        <div className="flex items-center justify-between">
          <p className="whitespace-nowrap text-[16.883px] font-bold text-[#111]">인원변경</p>
          <button type="button" aria-label="닫기" onClick={onClose} className="size-[16.883px]">
            <svg viewBox="0 0 20 20" fill="none" className="h-full w-full">
              <path d="M4 4 L16 16 M16 4 L4 16" stroke="#111" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        <div className="mt-[14px] flex items-center justify-between">
          <p className="whitespace-nowrap text-[13.084px] text-[#666]">
            {total > 0
              ? PEOPLE_ROWS.map((row) => (draft[row.key] ? `${row.label}${draft[row.key]}` : "")).filter(Boolean).join(" · ")
              : "관람 인원을 선택해주세요."}
          </p>
          <button type="button" onClick={onReset} className="whitespace-nowrap text-[13.084px] font-medium text-[#8e8e93]">
            초기화 ↻
          </button>
        </div>

        <div className="mt-[16px] flex flex-col gap-[14px]">
          {PEOPLE_ROWS.map((row) => (
            <div key={row.key} className="flex items-center justify-between">
              <p className="whitespace-nowrap text-[14.351px] text-[#111]">{row.label}</p>
              <PeopleStepper
                value={draft[row.key]}
                disabled={total >= MAX_PEOPLE}
                onDecrease={() => onDecrease(row.key)}
                onIncrease={() => onIncrease(row.key)}
              />
            </div>
          ))}
        </div>

        <button
          type="button"
          disabled={total <= 0}
          onClick={onApply}
          className={`mt-[18px] h-[53.6px] w-full shrink-0 rounded-[12.662px] text-[16.039px] font-bold text-white transition-colors ${
            total > 0 ? "bg-[#660ed8]" : "bg-[#cdcdd2]"
          }`}
        >
          {total > 0 ? `인원변경 완료 (총 ${total}명)` : "인원변경 완료"}
        </button>
        {hasSelection ? (
          <p className="mt-[8px] text-center text-[11.818px] text-[#8a8a8f]">인원을 변경하면 선택한 좌석은 초기화됩니다.</p>
        ) : null}
      </div>
    </div>
  );
}

/**
 * Screen 3 — 좌석선택 (Figma node 12:534), with the selected-seat styling
 * from node 12:1960 modeled as interactive state rather than a separate
 * screen. The ~280 seats (node 12:535 "Seat Map Canvas") are generated from
 * a compact per-row grid string instead of one literal element per seat.
 *
 * The minimap-flash behavior, seat-pairing/single-seat rules, and the
 * 인원변경 sheet's draft/confirm/reset behavior are all ported from
 * https://ndog-bcat.github.io/megabox_a-b/select_seat/A_big/'s
 * interactions.js, rather than navigating back to a separate screen:
 * the minimap only appears while scrolling/selecting and fades out after
 * an idle delay; clicking a seat auto-pairs it with a neighbor (chosen by
 * the free block's edge parity) whenever 2+ seats are still needed; an
 * isolated single seat is blocked once exactly one more seat remains; and
 * 인원변경 opens an in-page sheet whose draft only commits on apply, with
 * decreasing a count while seats are selected requiring confirmation.
 */
export default function SeatSelectScreen({
  movieTitle = "어벤져스: 둠스데이",
  theaterLabel = "수원 컴포트 1관(프리미어시네마EX)",
  showtimeLabel = "12.16(수) 08:30",
  hall = "small",
  remainingSeats,
  totalSeats,
  initialAdult = 1,
  initialTeen = 0,
  initialSenior = 0,
  onBack,
  onConfirm,
}: {
  movieTitle?: string;
  theaterLabel?: string;
  showtimeLabel?: string;
  /** 어느 상영관 모양을 쓸지 — 광명AK플라자·금정AK플라자·안양일번가의 저녁 회차는 대형관. */
  hall?: HallSize;
  /** 영화별예매에서 보던 그 회차의 "예매가능/전체" — 좌석판의 예매불가 비율을 여기에 맞춘다. */
  remainingSeats?: number;
  totalSeats?: number;
  initialAdult?: number;
  initialTeen?: number;
  initialSenior?: number;
  onBack?: () => void;
  onConfirm?: (seatIds: string[], counts: Counts) => void;
}) {
  const hallConfig = HALLS[hall];
  const seats = hallConfig.seats;
  const effectiveTotalSeats = totalSeats ?? hallConfig.totalSeatCells;
  const effectiveRemainingSeats = remainingSeats ?? Math.round(effectiveTotalSeats * 0.89);

  // 어느 좌석이 실제로 예약돼 있는지는 데이터가 없어, 영화별예매에서 본
  // 잔여석 비율을 이 상영관 모양 위에 그대로 재현한다 — 중앙 좌석부터
  // 팔리는 실제 매표 패턴을 따르도록 중심에서부터 채우고, 극장/회차가
  // 같으면 항상 같은 배치가 나오도록 그 둘을 시드로 쓴다. 장애인석은
  // 비율과 무관하게 항상 예매불가로 둔다.
  const bookableSeats = useMemo(() => seats.filter((s) => !hallConfig.disabled.has(s.id)), [seats, hallConfig.disabled]);
  const bookedIds = useMemo(() => {
    const dynamic = bookedSeatIds(bookableSeats, effectiveRemainingSeats, effectiveTotalSeats, `${theaterLabel}|${showtimeLabel}`);
    return new Set([...dynamic, ...hallConfig.disabled]);
  }, [bookableSeats, effectiveRemainingSeats, effectiveTotalSeats, theaterLabel, showtimeLabel, hallConfig.disabled]);

  const [counts, setCounts] = useState<Counts>({ adult: initialAdult, teen: initialTeen, senior: initialSenior });
  const [draft, setDraft] = useState<Counts>(counts);
  const [peopleSheetOpen, setPeopleSheetOpen] = useState(false);
  const requiredSeatCount = peopleTotal(counts);

  const [selection, setSelection] = useState<Selection>({ ids: [], groups: {} });
  const canConfirm = selection.ids.length === requiredSeatCount && requiredSeatCount > 0;
  // Mirrors the reference: the price only ever shows the real total once
  // selection is complete, not a running partial sum while picking seats.
  const price = canConfirm ? selection.ids.length * PRICE_PER_SEAT : 0;

  const scrollRef = useRef<HTMLDivElement>(null);
  const seatCanvasRef = useRef<HTMLDivElement>(null);
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const [guide, setGuide] = useState<GuideRect>({ left: 0, top: 0, width: hallConfig.minimapWidth, height: hallConfig.minimapHeight });
  const [miniVisible, setMiniVisible] = useState(false);

  // Recomputes the guide rectangle without touching visibility — used on
  // mount/resize so the rect is correct the first time it's ever shown.
  const updateGuideRect = useCallback(() => {
    const el = scrollRef.current;
    const canvas = seatCanvasRef.current;
    if (!el || !canvas) return;

    const innerWidth = hallConfig.minimapWidth - hallConfig.minimapPadding * 2;
    const innerHeight = hallConfig.minimapHeight - hallConfig.minimapPadding * 2;
    const guideWidth = Math.min(innerWidth, el.clientWidth * hallConfig.minimapScale);
    const guideHeight = Math.min(innerHeight, el.clientHeight * hallConfig.minimapScale);
    const left =
      hallConfig.minimapPadding +
      Math.min(Math.max(0, (el.scrollLeft - canvas.offsetLeft) * hallConfig.minimapScale), innerWidth - guideWidth);
    const top =
      hallConfig.minimapPadding +
      Math.min(Math.max(0, (el.scrollTop - canvas.offsetTop) * hallConfig.minimapScale), innerHeight - guideHeight);
    setGuide({ left, top, width: guideWidth, height: guideHeight });
  }, [hallConfig]);

  // Mirrors the reference's `showMini()`: flashes the minimap on, then
  // auto-hides it after an idle delay. Only called from scroll/seat-click,
  // never on mount — the minimap stays hidden until the user interacts.
  const flashMinimap = useCallback(() => {
    updateGuideRect();
    setMiniVisible(true);
    clearTimeout(hideTimerRef.current);
    hideTimerRef.current = setTimeout(() => setMiniVisible(false), MINIMAP_HIDE_DELAY);
  }, [updateGuideRect]);

  useEffect(() => {
    updateGuideRect();
    window.addEventListener("resize", updateGuideRect);
    return () => {
      window.removeEventListener("resize", updateGuideRect);
      clearTimeout(hideTimerRef.current);
    };
  }, [updateGuideRect]);

  const selectedIds = new Set(selection.ids);
  const remaining = requiredSeatCount - selection.ids.length;
  const singleRemaining = remaining === 1;

  const isBlocked = (seat: Seat) => {
    if (!singleRemaining || bookedIds.has(seat.id) || selectedIds.has(seat.id)) return false;
    if (seat.col % 2 !== 1) return false;
    return Boolean(findPartner(seats, seat, bookedIds, selectedIds));
  };

  const toggleSeat = (seat: Seat) => {
    if (bookedIds.has(seat.id)) return;

    setSelection((prev) => {
      const prevIds = new Set(prev.ids);

      if (prevIds.has(seat.id)) {
        const batch = prev.groups[seat.id] ?? [seat.id];
        const nextGroups = { ...prev.groups };
        batch.forEach((id) => delete nextGroups[id]);
        return { ids: prev.ids.filter((id) => !batch.includes(id)), groups: nextGroups };
      }

      if (requiredSeatCount <= 0) {
        window.alert("관람하실 인원을 먼저 선택해주세요.");
        return prev;
      }
      if (prev.ids.length === requiredSeatCount) {
        window.alert("좌석 선택이 완료되었습니다.");
        return prev;
      }

      const batch = [seat.id];
      if (requiredSeatCount - prev.ids.length >= 2) {
        const partner = findPartner(seats, seat, bookedIds, prevIds);
        if (partner) batch.push(partner.id);
      }

      const nextGroups = { ...prev.groups };
      batch.forEach((id) => (nextGroups[id] = batch));
      return { ids: [...prev.ids, ...batch], groups: nextGroups };
    });

    flashMinimap();
  };

  const openPeopleSheet = () => {
    setDraft(counts);
    setPeopleSheetOpen(true);
    setMiniVisible(false);
    clearTimeout(hideTimerRef.current);
  };

  const clearAll = () => {
    setSelection({ ids: [], groups: {} });
    setCounts(EMPTY_COUNTS);
    setDraft(EMPTY_COUNTS);
  };

  const decreaseDraft = (key: keyof Counts) => {
    if (draft[key] <= 0) return;
    if (selection.ids.length > 0) {
      if (!window.confirm("선택하신 좌석을 모두 취소하고 다시 선택하시겠습니까?")) return;
      clearAll();
      return;
    }
    setDraft((d) => ({ ...d, [key]: d[key] - 1 }));
  };

  const increaseDraft = (key: keyof Counts) => {
    if (peopleTotal(draft) >= MAX_PEOPLE) return;
    setDraft((d) => ({ ...d, [key]: d[key] + 1 }));
  };

  const resetPeople = () => {
    if (!window.confirm("선택한 좌석이 초기화됩니다. 좌석을 새로고침하시겠습니까?")) return;
    clearAll();
  };

  const applyPeople = () => {
    if (peopleTotal(draft) <= 0) return;
    setCounts(draft);
    setSelection({ ids: [], groups: {} });
    setPeopleSheetOpen(false);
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

      {/* Fixed-to-viewport minimap: flashes on scroll/selection, then auto-hides.
          Wrapped the same way PhoneFrame pins its footer/overlay, so this lands
          inside the 390px mock column instead of the real (possibly wider)
          browser viewport's left edge. */}
      <div className="pointer-events-none fixed inset-x-0 top-0 z-30 mx-auto w-full max-w-[390px]">
        <div
          className={`absolute left-[8px] top-[111px] transition-opacity duration-150 ${
            miniVisible ? "opacity-100" : "opacity-0"
          }`}
        >
          <SeatMinimap hall={hallConfig} guide={guide} bookedIds={bookedIds} selectedIds={selectedIds} />
        </div>
      </div>

      {/* Seat map (pans both ways, like a real cinema seat chart) */}
      <div ref={scrollRef} onScroll={flashMinimap} className="relative flex-1 overflow-auto">
        <div className="relative" style={{ width: hallConfig.canvasWidth + 48, height: hallConfig.canvasHeight + 96, padding: "56px 24px 0" }}>
          <img
            alt=""
            className="mx-auto block"
            style={{ width: hallConfig.canvasWidth - 10, height: 24 }}
            src={asset("screen-curve")}
          />
          <p className="mt-[8px] text-center text-[26.169px] font-bold tracking-wide text-[#5c5c5c]">SCREEN</p>
          <div ref={seatCanvasRef} className="relative mt-[36px]" style={{ width: hallConfig.canvasWidth, height: hallConfig.canvasHeight }}>
            {seats.map((seat) => (
              <SeatButton
                key={seat.id}
                seat={seat}
                booked={bookedIds.has(seat.id)}
                selected={selectedIds.has(seat.id)}
                blocked={isBlocked(seat)}
                onToggle={() => toggleSeat(seat)}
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
              {requiredSeatCount > 0
                ? PEOPLE_ROWS.map((row) => (counts[row.key] ? `${row.label}${counts[row.key]}` : "")).filter(Boolean).join(" · ")
                : "인원을 선택해주세요"}
            </p>
            <button
              type="button"
              onClick={openPeopleSheet}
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
          onClick={() => onConfirm?.(selection.ids, counts)}
          className={`mt-[14px] h-[53.6px] w-full rounded-[12.662px] text-[16.039px] font-bold text-white transition-colors ${
            canConfirm ? "bg-[#660ed8]" : "bg-[#cdcdd2]"
          }`}
        >
          결제하기
        </button>
      </div>

      {peopleSheetOpen ? (
        <PeopleChangeSheet
          draft={draft}
          hasSelection={selection.ids.length > 0}
          onDecrease={decreaseDraft}
          onIncrease={increaseDraft}
          onReset={resetPeople}
          onApply={applyPeople}
          onClose={() => setPeopleSheetOpen(false)}
        />
      ) : null}
    </div>
  );
}
