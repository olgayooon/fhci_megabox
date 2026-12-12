"use client";

/* eslint-disable @next/next/no-img-element */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import StatusBar from "@/components/phone/StatusBar";
import BlockedPopup from "@/components/experiments/BlockedPopup";
import { findPartner } from "@/lib/seatPairing";
import { zonePalette, type ZonePalette } from "@/lib/seatZones";
import {
  SMALL_HALL_SEATS, SMALL_HALL_DISABLED, SMALL_HALL_WIDTH, SMALL_HALL_HEIGHT,
  BIG_HALL_SEATS, BIG_HALL_DISABLED, BIG_HALL_WIDTH, BIG_HALL_HEIGHT,
  SEAT_PITCH, SEAT_SIZE, type SeatPos,
} from "@/lib/seatLayout";
import { logEvent, type ExperimentContext } from "@/lib/experimentLog";
import { viewportTag } from "@/lib/sessionAssignment";

const MINIMAP_HIDE_DELAY = 700;

type Variant = "A" | "B";
type TaskId = "T1" | "T2";
type Dataset = "X" | "Y";

type Seat = SeatPos;
type Zone = { rowBand: number; colBand: number; palette: ZonePalette };
type ZoneRect = { rowBand: number; colBand: number; x: number; y: number; width: number; height: number; palette: ZonePalette };

type Hall = {
  seats: Seat[];
  disabled: Set<string>;
  canvasWidth: number;
  canvasHeight: number;
  minimapScale: number;
  minimapWidth: number;
  minimapHeight: number;
  minimapPadding: number;
  miniDot: number;
  zoneOf: Map<string, Zone>;
  zoneRects: ZoneRect[];
};

// Groups seats sharing a (rowBand, colBand) — assigned by seatLayout.ts
// using the reference's own aisle-aware partitions() algorithm — and takes
// their bounding box, so the colored zone rect lines up with the real
// hall's irregular per-row seat counts instead of a uniform grid.
function buildZoneRects(seats: Seat[]): ZoneRect[] {
  const bounds = new Map<string, { minX: number; maxX: number; minY: number; maxY: number }>();
  for (const s of seats) {
    const key = `${s.rowBand}-${s.colBand}`;
    const b = bounds.get(key);
    if (!b) bounds.set(key, { minX: s.x, maxX: s.x, minY: s.y, maxY: s.y });
    else {
      b.minX = Math.min(b.minX, s.x);
      b.maxX = Math.max(b.maxX, s.x);
      b.minY = Math.min(b.minY, s.y);
      b.maxY = Math.max(b.maxY, s.y);
    }
  }
  return [...bounds.entries()].map(([key, b]) => {
    const [rowBand, colBand] = key.split("-").map(Number);
    return {
      rowBand,
      colBand,
      x: b.minX,
      y: b.minY,
      width: b.maxX - b.minX + SEAT_SIZE,
      height: b.maxY - b.minY + SEAT_SIZE,
      palette: zonePalette(rowBand, colBand),
    };
  });
}

// Minimap box sized and padded off the reference implementation's own
// captured `.seat-mini-view` (171px wide, with its seat-dot canvas inset
// ~7.5px from every edge) — not a flush, edge-to-edge shrink of the seat
// canvas like a naive scale-to-fit would give.
const MINIMAP_BOX_WIDTH = 171;
const MINIMAP_PADDING = 8;

function buildHallView(seats: Seat[], disabled: Set<string>, width: number, height: number): Hall {
  const minimapScale = (MINIMAP_BOX_WIDTH - MINIMAP_PADDING * 2) / width;
  const minimapWidth = width * minimapScale + MINIMAP_PADDING * 2;
  const minimapHeight = height * minimapScale + MINIMAP_PADDING * 2;
  const miniDot = Math.max(1, SEAT_PITCH * minimapScale * 0.62);
  const zoneOf = new Map<string, Zone>(
    seats.map((seat) => [seat.id, { rowBand: seat.rowBand, colBand: seat.colBand, palette: zonePalette(seat.rowBand, seat.colBand) }]),
  );
  return {
    seats,
    disabled,
    canvasWidth: width,
    canvasHeight: height,
    minimapScale,
    minimapWidth,
    minimapHeight,
    minimapPadding: MINIMAP_PADDING,
    miniDot,
    zoneOf,
    zoneRects: buildZoneRects(seats),
  };
}

// Real seat-chart geometry extracted from the reference repo
// (ndog-bcat/megabox_a-b) — see src/lib/seatLayout.ts. Small hall: 210
// seats, A~M, with 장애인석 at A5/A6. Big hall: 342 seats, A~O, with
// 장애인석 at O10/O11/O13/O14.
const SMALL_HALL = buildHallView(SMALL_HALL_SEATS, SMALL_HALL_DISABLED, SMALL_HALL_WIDTH, SMALL_HALL_HEIGHT);
const BIG_HALL = buildHallView(BIG_HALL_SEATS, BIG_HALL_DISABLED, BIG_HALL_WIDTH, BIG_HALL_HEIGHT);

// Task T1 (design doc 3.2 / the seat-grid AI guide §1): find the one pair
// of adjacent empty seats on the hall's center vertical lines (columns 9
// & 10) — every other seat on those two lines is pre-booked except row F.
// Row M has no column 10 in the real layout (M10–M14 is a structural gap),
// so M9 simply has no partner — it's marked occupied like the rest of the
// line rather than needing special-case handling.
const TASK_T1 = {
  hall: SMALL_HALL,
  people: 2,
  prompt: "가운데 구역의 세로줄 중, 유일하게 나란히 비어 있는 두 자리를 찾아 선택하세요.",
  occupied: new Set(
    SMALL_HALL.seats.filter((s) => (s.col === 9 || s.col === 10) && s.row !== "F").map((s) => s.id),
  ),
  answer: new Set(["F9", "F10"]),
  redDotSeat: undefined as string | undefined,
};

// Task T2 (design doc 3.2): a red dot is shown on the minimap only, for as
// long as it's visible while scrolling — the seat it marks is the answer.
// 설계서: "A_big와 B_big의 정답 좌석은 다른 위치로 두되, 뷰포트 시작점에서
// 거리와 소속 블록(행/열 밴드)은 비슷하게 맞춘다" — X and Y use mirrored
// columns in the same row band so the two sets are equally hard without
// sharing an answer seat.
const TASK_T2_ANSWER: Record<Dataset, string> = { X: "H15", Y: "H6" };

function taskT2(dataset: Dataset) {
  const answerSeat = TASK_T2_ANSWER[dataset];
  // A modest, deterministic occupancy pattern so the hall doesn't look
  // empty; the answer seat and 장애인석 are always left out of it.
  const occupied = new Set(
    BIG_HALL.seats
      .filter((s) => (s.row.charCodeAt(0) * 7 + s.col) % 5 === 0 && s.id !== answerSeat && !BIG_HALL.disabled.has(s.id))
      .map((s) => s.id),
  );
  return {
    hall: BIG_HALL,
    people: 1,
    prompt: "왼쪽 위 전체 뷰에 빨간색으로 표시된 좌석을 찾아 선택하세요.",
    occupied,
    answer: new Set([answerSeat]),
    redDotSeat: answerSeat,
  };
}

type Step = "intro" | "active" | "done";
type GuideRect = { left: number; top: number; width: number; height: number };

function SeatButton({
  seat,
  booked,
  selected,
  blocked,
  variant,
  zoneOf,
  onToggle,
}: {
  seat: Seat;
  booked: boolean;
  selected: boolean;
  blocked: boolean;
  variant: Variant;
  zoneOf: Map<string, Zone>;
  onToggle: () => void;
}) {
  const zone = zoneOf.get(seat.id)!;
  const style: React.CSSProperties = { left: seat.x, top: seat.y, width: SEAT_SIZE, height: SEAT_SIZE };

  let className = "absolute flex items-center justify-center rounded-[1.266px] text-[12.662px] ";
  if (booked) {
    className += "bg-[#302d2d] text-[#5c5c5c] cursor-not-allowed";
  } else if (selected) {
    className += "bg-[#8447ff] text-white";
  } else if (blocked) {
    className += "bg-[#aaaaaa] text-white cursor-not-allowed";
  } else if (variant === "B") {
    style.background = zone.palette.seatFill;
    style.color = "#999";
    className += "border-[0.844px] border-solid";
    style.borderColor = zone.palette.edge;
  } else {
    className += "border-[1.097px] border-solid border-[#e8e8e8] bg-[#454545] text-white";
  }

  return (
    <button
      type="button"
      disabled={booked || blocked}
      onClick={onToggle}
      aria-label={`좌석 ${seat.id}`}
      aria-pressed={selected}
      data-node-id={seat.id}
      className={className}
      style={style}
    >
      {booked ? null : seat.id}
    </button>
  );
}

function SeatMinimap({
  variant,
  hall,
  guide,
  bookedIds,
  selectedIds,
  redDotSeat,
}: {
  variant: Variant;
  hall: Hall;
  guide: GuideRect;
  bookedIds: Set<string>;
  selectedIds: Set<string>;
  redDotSeat?: string;
}) {
  return (
    <div className="relative overflow-hidden bg-black/90" style={{ width: hall.minimapWidth, height: hall.minimapHeight }}>
      {/* B draws the same fixed zone grid on the minimap too, not just on
          the seat map (reference's zones.js calls draw() for both
          mainLayer and miniLayer) — a thin-bordered rect per zone, sitting
          behind the seat dots. */}
      {variant === "B"
        ? hall.zoneRects.map((rect) => (
            <div
              key={`mini-${rect.rowBand}-${rect.colBand}`}
              className="absolute border-[0.5px]"
              style={{
                left: rect.x * hall.minimapScale + hall.minimapPadding,
                top: rect.y * hall.minimapScale + hall.minimapPadding,
                width: rect.width * hall.minimapScale,
                height: rect.height * hall.minimapScale,
                background: rect.palette.fill,
                borderColor: rect.palette.edge,
              }}
            />
          ))
        : null}
      {hall.seats.map((seat) => {
        const zone = hall.zoneOf.get(seat.id)!;
        const booked = bookedIds.has(seat.id);
        const selected = selectedIds.has(seat.id);
        const isRedDot = redDotSeat === seat.id;
        const background = isRedDot
          ? "#ff3b30"
          : booked
            ? "#4a4a4a"
            : selected
              ? "#8447ff"
              : variant === "B"
                ? zone.palette.miniFill
                : "#f1f1f2";
        return (
          <div
            key={seat.id}
            className="absolute"
            style={{
              left: seat.x * hall.minimapScale + hall.minimapPadding,
              top: seat.y * hall.minimapScale + hall.minimapPadding,
              width: hall.miniDot,
              height: hall.miniDot,
              background,
            }}
          />
        );
      })}
      {variant === "A" ? (
        <div
          className="pointer-events-none absolute border-[4px] border-solid border-[#8447ff]"
          style={{ left: guide.left, top: guide.top, width: guide.width, height: guide.height }}
        />
      ) : null}
    </div>
  );
}

/**
 * Experiment 3 — 좌석선택 전체 뷰 비교 (설계서 3장 / seat-grid AI guide).
 * Variant A keeps today's moving purple viewport box; variant B replaces
 * it with a fixed 4x4 zone grid painted on both the seat map and the
 * minimap, so the two screens differ in exactly one element per the
 * design doc's "실험은 한 번에 한 요소만 바꾼다" rule. Task is T1 (소형관,
 * 성인 2명, find the one open pair on the center columns) or T2 (대형관,
 * 성인 1명, find the seat the minimap flags red while scrolling) — both
 * wired end to end: intro → timed task → answer check → done, logged via
 * src/lib/experimentLog.ts.
 */
export default function SeatGridTask({
  variant,
  task = "T1",
  dataset = "X",
  participantId,
  participantNo,
  group,
  versionOrder,
  onExit,
}: {
  variant: Variant;
  task?: TaskId;
  dataset?: Dataset;
  participantId?: string;
  participantNo?: number;
  group?: string;
  versionOrder?: 1 | 2;
  onExit?: () => void;
}) {
  const taskConfig = useMemo(() => (task === "T1" ? TASK_T1 : taskT2(dataset)), [task, dataset]);
  const hall = taskConfig.hall;
  const redDotSeat = taskConfig.redDotSeat;

  const ctx: ExperimentContext = useMemo(
    () => ({
      participantId,
      participantNo,
      group,
      versionOrder,
      experiment: "exp3_seat_grid",
      version: variant,
      dataset,
      taskId: task,
      viewport: viewportTag(),
    }),
    [participantId, participantNo, group, versionOrder, variant, dataset, task],
  );

  const [step, setStep] = useState<Step>("intro");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [groups, setGroups] = useState<Record<string, string[]>>({});
  const [blocked, setBlocked] = useState(false);

  const taskStartRef = useRef<number>(0);
  const firstSeatLoggedRef = useRef(false);

  // 장애인석 (hall.disabled) are always unavailable regardless of task,
  // on top of whatever the task marks as pre-booked.
  const bookedIds = useMemo(() => new Set([...taskConfig.occupied, ...hall.disabled]), [taskConfig, hall]);
  const requiredSeatCount = taskConfig.people;

  const scrollRef = useRef<HTMLDivElement>(null);
  const seatCanvasRef = useRef<HTMLDivElement>(null);
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [guide, setGuide] = useState<GuideRect>({ left: 0, top: 0, width: hall.minimapWidth, height: hall.minimapHeight });
  const [miniVisible, setMiniVisible] = useState(false);

  useEffect(() => {
    setStep("intro");
    setSelected(new Set());
    setGroups({});
  }, [task, dataset]);

  const updateGuideRect = useCallback(() => {
    const el = scrollRef.current;
    const canvas = seatCanvasRef.current;
    if (!el || !canvas) return;
    const innerWidth = hall.minimapWidth - hall.minimapPadding * 2;
    const innerHeight = hall.minimapHeight - hall.minimapPadding * 2;
    const guideWidth = Math.min(innerWidth, el.clientWidth * hall.minimapScale);
    const guideHeight = Math.min(innerHeight, el.clientHeight * hall.minimapScale);
    const left = hall.minimapPadding + Math.min(Math.max(0, (el.scrollLeft - canvas.offsetLeft) * hall.minimapScale), innerWidth - guideWidth);
    const top = hall.minimapPadding + Math.min(Math.max(0, (el.scrollTop - canvas.offsetTop) * hall.minimapScale), innerHeight - guideHeight);
    setGuide({ left, top, width: guideWidth, height: guideHeight });
  }, [hall]);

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

  const elapsed = () => Math.round(performance.now() - taskStartRef.current);

  const startTask = () => {
    taskStartRef.current = performance.now();
    firstSeatLoggedRef.current = false;
    setStep("active");
    logEvent(ctx, "task_start", 0);
  };

  const remaining = requiredSeatCount - selected.size;
  const singleRemaining = requiredSeatCount >= 2 && remaining === 1;

  const isBlockedSeat = (seat: Seat) => {
    if (!singleRemaining || bookedIds.has(seat.id) || selected.has(seat.id)) return false;
    if (seat.col % 2 !== 1) return false;
    const pairable = hall.seats.map((s) => ({ id: s.id, row: s.row, x: s.x, booked: bookedIds.has(s.id) }));
    return Boolean(findPartner(pairable, SEAT_PITCH, { id: seat.id, row: seat.row, x: seat.x, booked: false }, selected));
  };

  const toggleSeat = (seat: Seat) => {
    if (bookedIds.has(seat.id) || step !== "active") return;

    if (!firstSeatLoggedRef.current) {
      firstSeatLoggedRef.current = true;
      logEvent(ctx, "first_seat_tap", elapsed(), { seat: seat.id });
    }

    const wasSelected = selected.has(seat.id);
    logEvent(ctx, "seat_click", elapsed(), { seat: seat.id, action: wasSelected ? "cancel" : "select" });

    if (wasSelected) {
      const batch = groups[seat.id] ?? [seat.id];
      setSelected((prev) => {
        const next = new Set(prev);
        batch.forEach((id) => next.delete(id));
        return next;
      });
      setGroups((prev) => {
        const next = { ...prev };
        batch.forEach((id) => delete next[id]);
        return next;
      });
      return;
    }

    if (selected.size === requiredSeatCount) {
      window.alert("좌석 선택이 완료되었습니다.");
      return;
    }

    const pairable = hall.seats.map((s) => ({ id: s.id, row: s.row, x: s.x, booked: bookedIds.has(s.id) }));
    const batch = [seat.id];
    if (requiredSeatCount - selected.size >= 2) {
      const partner = findPartner(pairable, SEAT_PITCH, { id: seat.id, row: seat.row, x: seat.x, booked: false }, selected);
      if (partner) batch.push(partner.id);
    }

    setSelected((prev) => new Set([...prev, ...batch]));
    setGroups((prev) => {
      const next = { ...prev };
      batch.forEach((id) => (next[id] = batch));
      return next;
    });
    flashMinimap();
  };

  const submit = () => {
    const correct = selected.size === taskConfig.answer.size && [...selected].every((id) => taskConfig.answer.has(id));
    if (correct) {
      logEvent(ctx, "submit_correct", elapsed(), { task_time_ms: elapsed() });
      setStep("done");
      return;
    }
    logEvent(ctx, "submit_wrong", elapsed(), { seats: [...selected] });
    window.alert("좌석이 틀렸습니다. 다시 선택해 주세요.");
    // Per the design doc (3.3): clear the picked seats but keep the
    // viewport position, so re-finding the answer isn't penalized twice.
    setSelected(new Set());
    setGroups({});
  };

  const blockedClick = (elementId: string) => {
    logEvent(ctx, "blocked_click", step === "active" ? elapsed() : 0, { element_id: elementId });
    setBlocked(true);
  };

  const canConfirm = selected.size === requiredSeatCount;

  return (
    <div className="relative flex h-dvh w-full flex-col bg-[#1b1b1b]" data-name={`Exp3 SeatGridTask ${variant} ${task}`}>
      <div className="relative h-[102.987px] w-[390px] shrink-0 bg-white">
        <StatusBar time="11:28" />
        <button
          type="button"
          onClick={() => blockedClick("back")}
          aria-label="뒤로가기"
          className="absolute left-[18.15px] top-[64.58px] h-[20.26px] w-[19.84px]"
        >
          <svg viewBox="0 0 20 20" fill="none" className="h-full w-full">
            <path d="M12.5 3.5 5 10l7.5 6.5" stroke="#111" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <p className="absolute left-1/2 top-[64.71px] -translate-x-1/2 whitespace-nowrap text-[14.351px] text-[#111]">
          실험 3 · {task} · {variant === "A" ? "전체 뷰 (기존)" : "전체 뷰 (4x4 격자)"}
        </p>
      </div>

      {step === "active" ? (
        <div className="shrink-0 bg-[#f3e9ff] px-[18.15px] py-[12px]">
          <p className="text-[13.084px] leading-[18px] text-[#4a2a8c]">{taskConfig.prompt}</p>
        </div>
      ) : null}

      <div className="pointer-events-none fixed inset-x-0 top-0 z-30 mx-auto w-full max-w-[390px]">
        <div
          className={`absolute left-[8px] top-[111px] transition-opacity duration-150 ${
            step === "active" && miniVisible ? "opacity-100" : "opacity-0"
          }`}
        >
          <SeatMinimap variant={variant} hall={hall} guide={guide} bookedIds={bookedIds} selectedIds={selected} redDotSeat={redDotSeat} />
        </div>
      </div>

      <div ref={scrollRef} onScroll={flashMinimap} className="relative flex-1 overflow-auto">
        <div className="relative" style={{ width: hall.canvasWidth + 48, height: hall.canvasHeight + 60, padding: "24px 24px 0" }}>
          <div ref={seatCanvasRef} className="relative" style={{ width: hall.canvasWidth, height: hall.canvasHeight }}>
            {variant === "B"
              ? hall.zoneRects.map((rect) => (
                  <div
                    key={`${rect.rowBand}-${rect.colBand}`}
                    className="absolute border"
                    style={{
                      left: rect.x,
                      top: rect.y,
                      width: rect.width,
                      height: rect.height,
                      background: rect.palette.fill,
                      borderColor: rect.palette.edge,
                    }}
                  />
                ))
              : null}
            {hall.seats.map((seat) => (
              <SeatButton
                key={seat.id}
                seat={seat}
                booked={bookedIds.has(seat.id)}
                selected={selected.has(seat.id)}
                blocked={isBlockedSeat(seat)}
                variant={variant}
                zoneOf={hall.zoneOf}
                onToggle={() => toggleSeat(seat)}
              />
            ))}
          </div>
        </div>
      </div>

      <div className="shrink-0 rounded-t-[12px] bg-white px-[18.15px] pb-[20px] pt-[20px]">
        <p className="whitespace-nowrap text-[16.039px] font-bold text-[#111]">어벤져스: 둠스데이</p>
        <p className="mt-[8px] whitespace-nowrap text-[12.24px] text-[#555]">
          {task === "T1" ? "소형관" : "대형관"} · Experiment 3 Task {task}
        </p>
        <div className="mt-[14px] h-[0.844px] w-full bg-[#e6e6e9]" />
        <div className="mt-[12px] flex items-center justify-between">
          <div className="flex items-center gap-[10px]">
            <p className="whitespace-nowrap text-[14.351px] text-[#111]">성인{requiredSeatCount}</p>
            <button
              type="button"
              onClick={() => blockedClick("changePeople")}
              className="flex h-[29.545px] w-[59.935px] items-center justify-center rounded-[3.377px] border-[0.844px] border-solid border-[#bebec3] bg-white"
            >
              <span className="whitespace-nowrap text-[12.24px] text-[#666]">인원변경</span>
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={() => blockedClick("banner")}
          className="mt-[14px] flex w-full items-center gap-[8px] rounded-[14.773px] bg-gradient-to-r from-[#eee2fb] to-[#c79bf7] px-[14px] py-[7px] text-left"
        >
          <span className="whitespace-nowrap text-[7.175px] font-bold text-[#e5602b]">청년문화예술패스</span>
          <span className="whitespace-nowrap text-[10.552px] font-medium text-[#4a2a8c]">
            콤보 3천원 할인! 영화 초대권 당첨 기회까지!
          </span>
        </button>

        <button
          type="button"
          disabled={!canConfirm || step !== "active"}
          onClick={submit}
          className={`mt-[14px] h-[53.6px] w-full rounded-[12.662px] text-[16.039px] font-bold text-white transition-colors ${
            canConfirm && step === "active" ? "bg-[#660ed8]" : "bg-[#cdcdd2]"
          }`}
        >
          결제하기
        </button>
      </div>

      {step === "intro" ? (
        <div className="fixed inset-0 z-40 flex items-center justify-center">
          <div className="fixed inset-0 mx-auto w-full max-w-[390px] bg-black/60" />
          <div className="relative mx-[28px] w-[334px] rounded-[20px] bg-white px-[24px] py-[28px] text-center">
            <p className="text-[16.039px] font-bold text-[#111]">과제 안내</p>
            <p className="mt-[14px] text-[14.351px] leading-[20px] text-[#333]">{taskConfig.prompt}</p>
            <button
              type="button"
              onClick={startTask}
              className="mt-[22px] flex h-[49px] w-full items-center justify-center rounded-full bg-[#660ed8] text-[16.039px] font-bold text-white"
            >
              시작
            </button>
          </div>
        </div>
      ) : null}

      {step === "done" ? (
        <div className="fixed inset-0 z-40 flex items-center justify-center">
          <div className="fixed inset-0 mx-auto w-full max-w-[390px] bg-black/60" />
          <div className="relative mx-[28px] w-[334px] rounded-[20px] bg-white px-[24px] py-[28px] text-center">
            <p className="text-[16.039px] font-bold text-[#111]">과제가 끝났습니다</p>
            <p className="mt-[10px] text-[13.506px] text-[#666]">완료 시간: {(elapsed() / 1000).toFixed(1)}초</p>
            {onExit ? (
              <button
                type="button"
                onClick={onExit}
                className="mt-[22px] flex h-[49px] w-full items-center justify-center rounded-full bg-[#660ed8] text-[16.039px] font-bold text-white"
              >
                확인
              </button>
            ) : null}
          </div>
        </div>
      ) : null}

      <BlockedPopup open={blocked} onClose={() => setBlocked(false)} />
    </div>
  );
}
