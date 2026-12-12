"use client";

import { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";

import PhoneFrame from "@/components/phone/PhoneFrame";
import PaymentMethodTask from "@/components/experiments/PaymentMethodTask";

// Experiment 4 (설계서 4장): 간편결제 수단 선택 비교. 설계서 4.4대로 두
// 화면 모두 같은 과제 T1(카카오페이) 하나만 수행하므로 task 파라미터는
// 받지 않는다.
// /exp4?variant=A|B&pid=...&group=...&dataset=...
export default function Exp4Page() {
  return (
    <Suspense>
      <Exp4PageInner />
    </Suspense>
  );
}

function Exp4PageInner() {
  const router = useRouter();
  const params = useSearchParams();

  const variant = params.get("variant") === "B" ? "B" : "A";
  const pid = params.get("pid") ?? undefined;
  const group = params.get("group") ?? undefined;
  const dataset = params.get("dataset") ?? undefined;

  return (
    <PhoneFrame>
      <PaymentMethodTask
        variant={variant}
        participantId={pid}
        group={group}
        dataset={dataset}
        onExit={() => router.push("/")}
      />
    </PhoneFrame>
  );
}
