"use client";

import { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";

import PhoneFrame from "@/components/phone/PhoneFrame";
import PaymentMethodTask from "@/components/experiments/PaymentMethodTask";

// Experiment 4 (설계서 4장): 간편결제 수단 선택 비교.
// /exp4?variant=A|B&task=T1|T2|T3&pid=...&group=...&dataset=...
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
  const taskParam = params.get("task");
  const task = taskParam === "T2" || taskParam === "T3" ? taskParam : "T1";
  const pid = params.get("pid") ?? undefined;
  const group = params.get("group") ?? undefined;
  const dataset = params.get("dataset") ?? undefined;

  return (
    <PhoneFrame>
      <PaymentMethodTask
        variant={variant}
        task={task}
        participantId={pid}
        group={group}
        dataset={dataset}
        onExit={() => router.push("/")}
      />
    </PhoneFrame>
  );
}
