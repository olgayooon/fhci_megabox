"use client";

import { useRef, useState, type ReactNode } from "react";

import StatusBar from "@/components/phone/StatusBar";
import BlockedPopup from "@/components/experiments/BlockedPopup";
import TaskPromptButton from "@/components/experiments/TaskPromptButton";
import PaymentScreen, { type EasyPayProvider, type PaymentMethodId } from "@/components/screens/PaymentScreen";
import { logEvent, type ExperimentContext } from "@/lib/experimentLog";
import { viewportTag } from "@/lib/sessionAssignment";

const PRICE_PER_SEAT = 10000;

type TaskId = "T1" | "T2" | "T3";
const PAY_TASKS: Record<TaskId, { provider: EasyPayProvider; prompt: ReactNode }> = {
  T1: {
    provider: "npay",
    prompt: (
      <>
        간편결제 중 <strong className="text-[#6519dc]">네이버페이</strong>로 결제를 완료하세요.
      </>
    ),
  },
  T2: {
    provider: "kakaopay",
    prompt: (
      <>
        간편결제 중 <strong className="text-[#6519dc]">카카오페이</strong>로 결제를 완료하세요.
      </>
    ),
  },
  T3: {
    provider: "kbpay",
    prompt: (
      <>
        간편결제 중 <strong className="text-[#6519dc]">KB Pay</strong>로 결제를 완료하세요.
      </>
    ),
  },
};

type Variant = "A" | "B";

/**
 * Experiment 4 — 간편결제 수단 선택 비교 (설계서 4장). 결제 화면은 메인
 * 플로우의 PaymentScreen을 그대로 재사용한다(실제 EasyPayConfirmScreen,
 * 약관 팝업 등 포함) — variant prop 하나만 다르게 넘겨서 A(필드+바텀시트)/
 * B(3개 제공사 타일 바로 표시)를 가른다. Flow: 좌석선택 스텁(과제 문구 +
 * 결제하기 = 타이머 시작) → 결제 화면(지정 수단으로 결제 완료) → 약관
 * 동의 팝업(항상 먼저 뜸) → 동의 시점에 판정.
 */
export default function PaymentMethodTask({
  variant,
  task = "T1",
  participantId,
  participantNo,
  group,
  versionOrder,
  dataset,
  onExit,
}: {
  variant: Variant;
  task?: TaskId;
  participantId?: string;
  participantNo?: number;
  group?: string;
  versionOrder?: 1 | 2;
  dataset?: string;
  onExit?: () => void;
}) {
  const ctx: ExperimentContext = {
    participantId,
    participantNo,
    group,
    versionOrder,
    experiment: "exp4_easy_pay",
    version: variant,
    dataset,
    taskId: task,
    viewport: viewportTag(),
  };
  const taskConfig = PAY_TASKS[task];

  const [step, setStep] = useState<"seats" | "payment" | "done">("seats");
  const [blocked, setBlocked] = useState(false);

  const taskStartRef = useRef(0);
  const methodChangesRef = useRef(0);
  const firstTapLoggedRef = useRef(false);
  const lastMethodRef = useRef<PaymentMethodId>("easy");
  const lastProviderRef = useRef<EasyPayProvider>("npay");

  const elapsed = () => Math.round(performance.now() - taskStartRef.current);
  const blockedClick = (elementId: string) => {
    logEvent(ctx, "blocked_click", step === "payment" ? elapsed() : 0, { element_id: elementId });
    setBlocked(true);
  };

  const seatCount = 2;
  const price = seatCount * PRICE_PER_SEAT;

  const startTask = () => {
    taskStartRef.current = performance.now();
    firstTapLoggedRef.current = false;
    methodChangesRef.current = 0;
    logEvent(ctx, "task_start", 0);
    setStep("payment");
  };

  const markTap = (detail: Record<string, unknown>) => {
    if (!firstTapLoggedRef.current) {
      firstTapLoggedRef.current = true;
      logEvent(ctx, "first_tap", elapsed(), detail);
    }
  };

  const handleMethodChange = (next: PaymentMethodId) => {
    markTap({ element_id: `method_${next}` });
    if (next !== lastMethodRef.current) {
      lastMethodRef.current = next;
      methodChangesRef.current += 1;
      logEvent(ctx, "method_change", elapsed(), { to: next });
    }
  };

  const handleProviderChange = (p: EasyPayProvider) => {
    markTap({ element_id: `provider_${p}` });
    if (p !== lastProviderRef.current) {
      lastProviderRef.current = p;
      methodChangesRef.current += 1;
      logEvent(ctx, "method_change", elapsed(), { to: `easy:${p}` });
    }
  };

  const handleTermsAgree = (method: PaymentMethodId, provider: EasyPayProvider) => {
    markTap({ element_id: "final_pay_cta" });
    const correct = method === "easy" && provider === taskConfig.provider;
    if (correct) {
      logEvent(ctx, "submit_correct", elapsed(), { task_time_ms: elapsed(), method_changes: methodChangesRef.current });
      // 정답이면 메인 플로우처럼 EasyPayConfirmScreen으로 넘어가게 허용한다
      // (true) — 거기서 "동의하고 결제하기"를 누르면 아래 onConfirm이 완료
      // 처리한다. method !== "easy"로 들어온 경우는 애초에 오답이라 여기
      // 오지 않으므로, true일 때는 항상 간편결제 확인 화면으로 간다.
      return true;
    }
    logEvent(ctx, "submit_wrong", elapsed(), { method, provider: method === "easy" ? provider : null });
    window.alert("선택한 결제수단이 올바르지 않습니다. 다시 확인해 주세요.");
    return false;
  };

  if (step === "seats") {
    return (
      <div className="relative flex h-dvh w-full flex-col bg-[#1b1b1b]" data-name={`Exp4 seats-stub ${variant}`}>
        <div className="relative h-[102.987px] w-[390px] shrink-0 bg-white">
          <StatusBar time="11:28" />
          <button
            type="button"
            onClick={() => blockedClick("back")}
            aria-label="뒤로가기"
            className="absolute left-[18.15px] top-[64.58px] h-[20.26px] w-[19.84px]"
          >
            <svg viewBox="0 0 20 20" fill="none" className="h-full w-full">
              <path d="M12.5 3.5 5 10l7.5 6.5" stroke="#111" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <p className="absolute left-1/2 top-[64.71px] -translate-x-1/2 whitespace-nowrap text-[14.351px] text-[#111]">좌석선택</p>
        </div>

        <div className="flex-1 px-[18.15px] pt-[24px] text-white">
          <p className="text-[16.039px] font-bold">어벤져스: 둠스데이</p>
          <p className="mt-[6px] text-[13.084px] text-[#bdbdc2]">수원 컴포트 1관(프리미어시네마EX) · 12.16(수) 08:30</p>
          <p className="mt-[16px] text-[14.351px]">선택 좌석: F9, F10 (성인 2)</p>
        </div>

        <div className="shrink-0 rounded-t-[12px] bg-white px-[18.15px] pb-[20px] pt-[20px]">
          <div className="flex items-center justify-between">
            <p className="whitespace-nowrap text-[14.351px] text-[#111]">성인2</p>
            <p className="whitespace-nowrap text-[14.351px] font-bold text-[#111]">{price.toLocaleString("ko-KR")}원</p>
          </div>
          <button
            type="button"
            onClick={startTask}
            className="mt-[14px] h-[53.6px] w-full rounded-[12.662px] bg-[#6519dc] text-[16.039px] font-bold text-white"
          >
            결제하기
          </button>
        </div>

        <BlockedPopup open={blocked} onClose={() => setBlocked(false)} />
        <TaskPromptButton prompt={taskConfig.prompt} />
      </div>
    );
  }

  if (step === "done") {
    return (
      <div className="relative flex h-dvh w-full flex-col items-center justify-center bg-white px-[28px] text-center">
        <p className="text-[18px] font-bold text-[#111]">결제가 완료되었습니다</p>
        <p className="mt-[10px] text-[13.506px] text-[#666]">완료 시간: {(elapsed() / 1000).toFixed(1)}초</p>
        {onExit ? (
          <button
            type="button"
            onClick={onExit}
            className="mt-[22px] flex h-[49px] w-[200px] items-center justify-center rounded-full bg-[#6519dc] text-[16.039px] font-bold text-white"
          >
            확인
          </button>
        ) : null}
      </div>
    );
  }

  return (
    <>
      <PaymentScreen
        seatCountLabel="성인 2"
        seatCount={seatCount}
        variant={variant}
        onMethodChange={handleMethodChange}
        onProviderChange={handleProviderChange}
        onTermsAgree={handleTermsAgree}
        onBack={() => blockedClick("back")}
        onConfirm={() => setStep("done")}
      />
      <BlockedPopup open={blocked} onClose={() => setBlocked(false)} />
      <TaskPromptButton prompt={taskConfig.prompt} />
    </>
  );
}
