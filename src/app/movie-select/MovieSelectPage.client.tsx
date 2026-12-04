"use client";

import { useState } from "react";

import PhoneFrame from "@/components/phone/PhoneFrame";
import PersonSelectSheet from "@/components/phone/PersonSelectSheet";
import MovieSelectScreen, {
  type Auditorium,
  type Showtime,
  type Theater,
} from "@/components/screens/MovieSelectScreen";

type Selection = { theater: Theater; auditorium: Auditorium; slot: Showtime };

// Booking sub-flow screens don't show the bottom tab bar in the Figma
// file — only the Home screen does.
export default function MovieSelectPageClient() {
  const [selection, setSelection] = useState<Selection | null>(null);

  return (
    <PhoneFrame
      overlay={
        selection ? (
          <PersonSelectSheet
            movieTitle="어벤져스: 둠스데이"
            theaterLabel={`수원 ${selection.auditorium.name}`}
            showtimeLabel={`12/16(수) ${selection.slot.time}`}
            remainingSeats={selection.slot.available}
            totalSeats={selection.slot.total}
            onClose={() => setSelection(null)}
            onConfirm={() => setSelection(null)}
          />
        ) : null
      }
    >
      <MovieSelectScreen onSelectShowtime={(theater, auditorium, slot) => setSelection({ theater, auditorium, slot })} />
    </PhoneFrame>
  );
}
