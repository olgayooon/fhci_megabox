"use client";

import { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";

import PhoneFrame from "@/components/phone/PhoneFrame";
import SeatGridTask from "@/components/experiments/SeatGridTask";

// Experiment 3 (설계서 3장): 좌석선택 전체 뷰 비교. Variant/participant/group
// are all driven by query params, per 0.4's "링크 파라미터로 그룹을 지정"
// — e.g. /exp3?variant=B&pid=p07&group=1.
export default function Exp3Page() {
  return (
    <Suspense>
      <Exp3PageInner />
    </Suspense>
  );
}

function Exp3PageInner() {
  const router = useRouter();
  const params = useSearchParams();

  const variant = params.get("variant") === "B" ? "B" : "A";
  const task = params.get("task") === "T2" ? "T2" : "T1";
  const pid = params.get("pid") ?? undefined;
  const group = params.get("group") ?? undefined;
  const dataset = params.get("dataset") === "Y" ? "Y" : "X";

  return (
    <PhoneFrame>
      <SeatGridTask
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
