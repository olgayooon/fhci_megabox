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

  const theater = params.get("theater") ?? "컴포트 1관(프리미어시네마EX)";
  const time = params.get("time") ?? "08:30";
  const adult = params.get("adult") ?? "1";
  const seats = Number(params.get("seats") ?? "1") || 1;

  return (
    <PhoneFrame>
      <SeatSelectScreen
        theaterLabel={`수원 ${theater}`}
        showtimeLabel={`12.16(수) ${time}`}
        requiredSeatCount={seats}
        onBack={() => router.back()}
        onChangePeople={() => router.back()}
        onConfirm={() => {
          const paymentParams = new URLSearchParams({ theater, time, adult, seats: String(seats) });
          router.push(`/payment?${paymentParams.toString()}`);
        }}
      />
    </PhoneFrame>
  );
}
