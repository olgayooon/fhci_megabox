"use client";

import { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";

import PhoneFrame from "@/components/phone/PhoneFrame";
import PaymentScreen from "@/components/screens/PaymentScreen";

// Booking sub-flow screens don't show the bottom tab bar in the Figma
// file — only the Home screen does.
export default function PaymentPage() {
  return (
    <Suspense>
      <PaymentPageInner />
    </Suspense>
  );
}

function PaymentPageInner() {
  const router = useRouter();
  const params = useSearchParams();

  const theater = params.get("theater") ?? "컴포트 1관(프리미어시네마EX)";
  const time = params.get("time") ?? "08:30";
  const adult = Number(params.get("adult") ?? "1") || 1;
  const seats = Number(params.get("seats") ?? "1") || 1;

  return (
    <PhoneFrame>
      <PaymentScreen
        showtimeLabel={`2026.12.16 (수) ${time} ~ 11:10`}
        theaterLabel={`수원/${theater}·2D(자막)`}
        seatCountLabel={`성인 ${adult}`}
        seatCount={seats}
        onBack={() => router.back()}
        onConfirm={() => {
          // Booking-completion screen isn't built yet; stay on this screen.
        }}
      />
    </PhoneFrame>
  );
}
