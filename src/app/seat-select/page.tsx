"use client";

import { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";

import PhoneFrame from "@/components/phone/PhoneFrame";
import SeatSelectScreen from "@/components/screens/SeatSelectScreen";

// Booking sub-flow screens don't show the bottom tab bar in the Figma
// file — only the Home screen does.
export default function SeatSelectPage() {
  return (
    <Suspense>
      <SeatSelectPageInner />
    </Suspense>
  );
}

function SeatSelectPageInner() {
  const router = useRouter();
  const params = useSearchParams();

  const theaterName = params.get("theaterName") ?? "광명AK플라자";
  const theater = params.get("theater") ?? "컴포트 1관(프리미어시네마EX)";
  const date = params.get("date") === "17" ? "17" : "16";
  const time = params.get("time") ?? "08:30";
  const remaining = Number(params.get("remaining") ?? "246") || 0;
  const total = Number(params.get("total") ?? "277") || 277;
  const hall = params.get("hall") === "big" ? "big" : "small";
  const adult = Number(params.get("adult") ?? "1") || 1;
  const teen = Number(params.get("teen") ?? "0") || 0;
  const senior = Number(params.get("senior") ?? "0") || 0;

  return (
    <PhoneFrame>
      <SeatSelectScreen
        theaterLabel={`${theaterName} ${theater}`}
        showtimeLabel={`12.${date}(${date === "16" ? "수" : "목"}) ${time}`}
        remainingSeats={remaining}
        totalSeats={total}
        hall={hall}
        initialAdult={adult}
        initialTeen={teen}
        initialSenior={senior}
        onBack={() => router.back()}
        onConfirm={(seatIds, counts) => {
          const paymentParams = new URLSearchParams({
            theater,
            time,
            adult: String(counts.adult),
            teen: String(counts.teen),
            senior: String(counts.senior),
            seats: String(seatIds.length),
          });
          router.push(`/payment?${paymentParams.toString()}`);
        }}
      />
    </PhoneFrame>
  );
}
