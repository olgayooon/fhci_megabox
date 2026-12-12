"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import PhoneFrame from "@/components/phone/PhoneFrame";
import PersonSelectSheet from "@/components/phone/PersonSelectSheet";
import BookingGuideSheet from "@/components/phone/BookingGuideSheet";
import MovieSelectScreen, {
  type Auditorium,
  type Showtime,
  type Theater,
} from "@/components/screens/MovieSelectScreen";

type Selection = { theater: Theater; auditorium: Auditorium; slot: Showtime; date: "16" | "17" };

// Booking sub-flow screens don't show the bottom tab bar in the Figma
// file — only the Home screen does.
export default function MovieSelectPageClient() {
  const router = useRouter();
  const [selection, setSelection] = useState<Selection | null>(null);
  // 회차 선택 → 예매안내(주차 안내) → 인원선택, 실제 앱 순서 그대로.
  const [showGuide, setShowGuide] = useState(false);

  return (
    <PhoneFrame
      overlay={
        selection && showGuide ? (
          <BookingGuideSheet theaterName={selection.theater.name} onConfirm={() => setShowGuide(false)} />
        ) : selection ? (
          <PersonSelectSheet
            movieTitle="어벤져스: 둠스데이"
            theaterLabel={`${selection.theater.name} ${selection.auditorium.name}`}
            showtimeLabel={`12/${selection.date}(${selection.date === "16" ? "수" : "목"}) ${selection.slot.time}`}
            remainingSeats={selection.slot.available}
            totalSeats={selection.slot.total}
            hall={selection.slot.hall}
            onClose={() => {
              setSelection(null);
              setShowGuide(false);
            }}
            onConfirm={(counts) => {
              const total = counts.adult + counts.teen + counts.senior;
              const params = new URLSearchParams({
                theaterName: selection.theater.name,
                theater: selection.auditorium.name,
                date: selection.date,
                time: selection.slot.time,
                remaining: String(selection.slot.available),
                total: String(selection.slot.total),
                hall: selection.slot.hall,
                adult: String(counts.adult),
                teen: String(counts.teen),
                senior: String(counts.senior),
                seats: String(total),
              });
              router.push(`/seat-select?${params.toString()}`);
            }}
          />
        ) : null
      }
    >
      <MovieSelectScreen
        onSelectShowtime={(theater, auditorium, slot, date) => {
          setSelection({ theater, auditorium, slot, date });
          setShowGuide(true);
        }}
        onClose={() => router.push("/")}
      />
    </PhoneFrame>
  );
}
