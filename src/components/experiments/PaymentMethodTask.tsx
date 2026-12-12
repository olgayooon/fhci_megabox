"use client";

import { useRef, useState, type ReactNode } from "react";

import PhoneFrame from "@/components/phone/PhoneFrame";
import BlockedPopup from "@/components/experiments/BlockedPopup";
import TaskPromptButton, { TASK_PROMPT_SUBTITLE } from "@/components/experiments/TaskPromptButton";
import SeatSelectScreen from "@/components/screens/SeatSelectScreen";
import PaymentScreen, { type EasyPayProvider, type PaymentMethodId } from "@/components/screens/PaymentScreen";
import { logEvent, type ExperimentContext } from "@/lib/experimentLog";
import { viewportTag } from "@/lib/sessionAssignment";

type TaskId = "T1" | "T2" | "T3";
// 좌석선택 화면에서 "어떤 좌석을 골라야 하지?"라고 헷갈리지 않도록, 좌석
// 번호를 콕 집어 알려준다 — 이 실험이 측정하는 건 간편결제 제공사
// 선택뿐이라 좌석 자체는 채점 대상이 아니지만, 참가자마다 동일한 좌석을
// 고르게 해서 좌석 찾기 시간이 결제 과정 측정에 섞여 들지 않게 한다.
// F5·F6은 기본 예매가능 비율(약 89%)에서 항상 비어 있는 좌석이다(중앙부터
// 채워지는 점유 패턴 위에서 F열 5·6번은 중심에서 떨어져 있어 거의 매번
// 예매가능으로 남음).
const SEAT_INSTRUCTION = (
  <>
    좌석 <strong>F5, F6</strong>을 선택하고
    <br />
    결제 화면으로 이동하세요.
  </>
);
const PAY_TASKS: Record<TaskId, { provider: EasyPayProvider; prompt: ReactNode }> = {
  T1: {
    provider: "npay",
    prompt: (
      <>
        {SEAT_INSTRUCTION}
        <br />
        <br />
        그다음 간편결제 중 <strong className="text-[#6519dc]">네이버페이</strong>로
        <br />
        결제를 완료하세요.
      </>
    ),
  },
  T2: {
    provider: "kakaopay",
    prompt: (
      <>
        {SEAT_INSTRUCTION}
        <br />
        <br />
        그다음 간편결제 중 <strong className="text-[#6519dc]">카카오페이</strong>로
        <br />
        결제를 완료하세요.
      </>
    ),
  },
  T3: {
    provider: "kbpay",
    prompt: (
      <>
        {SEAT_INSTRUCTION}
        <br />
        <br />
        그다음 간편결제 중 <strong className="text-[#6519dc]">KB Pay</strong>로
        <br />
        결제를 완료하세요.
      </>
    ),
  },
};

type Variant = "A" | "B";

/**
 * Experiment 4 — 간편결제 수단 선택 비교 (설계서 4장). 좌석선택·결제 화면
 * 모두 메인 플로우의 실제 컴포넌트(SeatSelectScreen, PaymentScreen —
 * EasyPayConfirmScreen, 약관 팝업 포함)를 그대로 재사용한다 — variant prop
 * 하나만 다르게 넘겨서 결제 화면의 A(필드+바텀시트)/B(3개 제공사 타일 바로
 * 표시)를 가른다. Flow: 과제 안내 → 좌석선택(실제 좌석판에서 직접 선택) →
 * 결제하기 = 타이머 시작 → 결제 화면(지정 수단으로 결제 완료) → 약관 동의
 * 팝업(항상 먼저 뜸) → 동의 시점에 판정.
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

  const [step, setStep] = useState<"intro" | "seats" | "payment" | "done">("intro");
  const [seatCount, setSeatCount] = useState(2);
  const [blocked, setBlocked] = useState(false);

  const taskStartRef = useRef(0);
  const methodChangesRef = useRef(0);
  const firstTapLoggedRef = useRef(false);
  // PaymentScreen의 결제수단은 이제 처음에 아무것도 선택돼 있지 않으므로
  // (null), 참가자가 처음 고르는 수단(설령 그게 "easy"라도)이 변경으로
  // 잡히도록 이 ref도 null에서 시작한다.
  const lastMethodRef = useRef<PaymentMethodId | null>(null);
  const lastProviderRef = useRef<EasyPayProvider>("npay");

  // 과제 다시보기 팝업을 보는 동안은 시간 측정에서 빼기 위한 누적값.
  const pausedStartRef = useRef<number | null>(null);
  const totalPausedRef = useRef(0);
  const elapsed = () => Math.round(performance.now() - taskStartRef.current - totalPausedRef.current);
  const pauseTimer = () => {
    pausedStartRef.current = performance.now();
  };
  const resumeTimer = () => {
    if (pausedStartRef.current !== null) {
      totalPausedRef.current += performance.now() - pausedStartRef.current;
      pausedStartRef.current = null;
    }
  };
  const blockedClick = (elementId: string) => {
    logEvent(ctx, "blocked_click", step === "payment" ? elapsed() : 0, { element_id: elementId });
    setBlocked(true);
  };

  const startSeats = () => setStep("seats");

  // 타이머는 설계서 의도대로 "결제하기"를 눌러 결제 화면으로 넘어가는
  // 시점부터 잰다 — 좌석선택 자체는 이 실험이 측정하는 대상이 아니다.
  const confirmSeats = (seatIds: string[]) => {
    setSeatCount(seatIds.length);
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

  if (step === "payment") {
    return (
      <>
        <PaymentScreen
          seatCountLabel={`성인 ${seatCount}`}
          seatCount={seatCount}
          variant={variant}
          onMethodChange={handleMethodChange}
          onProviderChange={handleProviderChange}
          onTermsAgree={handleTermsAgree}
          onBack={() => blockedClick("back")}
          onConfirm={() => setStep("done")}
        />
        <BlockedPopup open={blocked} onClose={() => setBlocked(false)} />
        <TaskPromptButton prompt={taskConfig.prompt} onOpen={pauseTimer} onClose={resumeTimer} />
      </>
    );
  }

  // step === "intro" | "seats" — 메인 플로우의 실제 좌석선택 화면을 그대로
  // 쓴다. intro 단계에서는 그 화면을 반투명 오버레이 뒤에 둔 채 과제 안내
  // 다이얼로그만 보여주고, "시작"을 눌러야 실제로 좌석을 고를 수 있다.
  return (
    <PhoneFrame
      overlay={
        step === "intro" ? (
          <div className="relative flex h-full items-center justify-center">
            <div className="fixed inset-0 mx-auto w-full max-w-[390px] bg-black/60" />
            <div className="relative mx-[28px] w-[334px] rounded-[20px] bg-white px-[24px] py-[28px] text-center">
              <p className="text-[16.039px] font-bold text-[#111]">과제 안내</p>
              <p className="mt-[8px] text-[11px] leading-[16px] text-[#999]">{TASK_PROMPT_SUBTITLE}</p>
              <p className="mt-[14px] text-[14.351px] leading-[21px] text-[#333]">{taskConfig.prompt}</p>
              <button
                type="button"
                onClick={startSeats}
                className="mt-[22px] flex h-[49px] w-full items-center justify-center rounded-full bg-[#6519dc] text-[16.039px] font-bold text-white"
              >
                시작
              </button>
            </div>
          </div>
        ) : blocked ? (
          <BlockedPopup open={blocked} onClose={() => setBlocked(false)} />
        ) : null
      }
    >
      <SeatSelectScreen
        theaterLabel="광명AK플라자 컴포트 6관(Laser)"
        showtimeLabel="12/16(수) 20:00"
        hall="small"
        initialAdult={2}
        onBack={() => blockedClick("back")}
        onConfirm={(seatIds) => confirmSeats(seatIds)}
      />
      {step === "seats" ? <TaskPromptButton prompt={taskConfig.prompt} onOpen={pauseTimer} onClose={resumeTimer} /> : null}
    </PhoneFrame>
  );
}
