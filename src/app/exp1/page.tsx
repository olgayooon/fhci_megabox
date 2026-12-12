"use client";

import { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";

import PhoneFrame from "@/components/phone/PhoneFrame";
import TheaterToggleTask from "@/components/experiments/TheaterToggleTask";

// Experiment 1 (설계서 1장): 선호극장 토글 개선.
// /exp1?variant=A|B&dataset=X|Y&pid=...&group=...
export default function Exp1Page() {
  return (
    <Suspense>
      <Exp1PageInner />
    </Suspense>
  );
}

function Exp1PageInner() {
  const router = useRouter();
  const params = useSearchParams();

  const variant = params.get("variant") === "B" ? "B" : "A";
  const dataset = params.get("dataset") === "Y" ? "Y" : "X";
  const pid = params.get("pid") ?? undefined;
  const group = params.get("group") ?? undefined;

  return (
    <PhoneFrame>
      <TheaterToggleTask variant={variant} dataset={dataset} participantId={pid} group={group} onExit={() => router.push("/")} />
    </PhoneFrame>
  );
}
