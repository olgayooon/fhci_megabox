"use client";

import { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";

import PhoneFrame from "@/components/phone/PhoneFrame";
import BookingGuideTask from "@/components/experiments/BookingGuideTask";

// Experiment 2 (설계서 2장): 예매안내 순서 개선.
// /exp2?variant=A|B&dataset=X|Y&pid=...&group=...
export default function Exp2Page() {
  return (
    <Suspense>
      <Exp2PageInner />
    </Suspense>
  );
}

function Exp2PageInner() {
  const router = useRouter();
  const params = useSearchParams();

  const variant = params.get("variant") === "B" ? "B" : "A";
  const dataset = params.get("dataset") === "Y" ? "Y" : "X";
  const pid = params.get("pid") ?? undefined;
  const group = params.get("group") ?? undefined;

  return (
    <PhoneFrame>
      <BookingGuideTask variant={variant} dataset={dataset} participantId={pid} group={group} onExit={() => router.push("/")} />
    </PhoneFrame>
  );
}
