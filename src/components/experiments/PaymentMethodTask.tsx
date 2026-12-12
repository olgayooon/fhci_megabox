"use client";

/* eslint-disable @next/next/no-img-element */

import { useRef, useState } from "react";

import StatusBar from "@/components/phone/StatusBar";
import BlockedPopup from "@/components/experiments/BlockedPopup";
import { logEvent, type ExperimentContext } from "@/lib/experimentLog";
import { viewportTag } from "@/lib/sessionAssignment";

const PRICE_PER_SEAT = 10000;

type EasyPayProvider = "npay" | "kakaopay" | "kbpay";
const EASY_PAY_PROVIDERS: EasyPayProvider[] = ["npay", "kakaopay", "kbpay"];
const EASY_PAY_LABELS: Record<EasyPayProvider, string> = { npay: "네이버페이", kakaopay: "카카오페이", kbpay: "KB페이" };

type TaskId = "T1" | "T2" | "T3";
const PAY_TASKS: Record<TaskId, { provider: EasyPayProvider; prompt: string }> = {
  T1: { provider: "npay", prompt: "간편결제 중 네이버페이로 결제를 완료하세요." },
  T2: { provider: "kakaopay", prompt: "간편결제 중 카카오페이로 결제를 완료하세요." },
  T3: { provider: "kbpay", prompt: "간편결제 중 KB Pay로 결제를 완료하세요." },
};

type Variant = "A" | "B";
type Method = "card" | "transfer" | "easy" | "other";

function PayMark({ provider }: { provider: EasyPayProvider }) {
  if (provider === "npay") {
    return (
      <span className="flex h-[19.416px] w-[52.338px] items-center rounded-full bg-[#03db5d] pl-[6px]">
        <span className="flex size-[15.195px] items-center justify-center rounded-full bg-white text-[9.286px] font-bold text-[#03db5d]">
          N
        </span>
      </span>
    );
  }
  if (provider === "kakaopay") {
    return (
      <span className="flex h-[19.416px] w-[48.117px] items-center rounded-full bg-[#ffe812] pl-[9px]">
        <span className="size-[12.662px] rounded-full bg-[#111]" />
      </span>
    );
  }
  return (
    <span className="flex size-[16.883px] items-center justify-center rounded-[3.377px] bg-[#ffc20e] text-[6.753px] font-bold text-[#111]">
      KB
    </span>
  );
}

function PayBrand({ provider }: { provider: EasyPayProvider }) {
  return (
    <span className="inline-flex items-center gap-[10px]">
      <PayMark provider={provider} />
      <span className="whitespace-nowrap text-[15.195px] font-bold text-[#111]">{provider === "kbpay" ? "KB Pay" : "pay"}</span>
    </span>
  );
}

function Toggle({ checked }: { checked: boolean }) {
  return (
    <span
      className={`relative flex h-[17.727px] w-[30px] items-center rounded-full px-[2px] transition-colors ${
        checked ? "bg-[#6519dc]" : "bg-[#d3d3d8]"
      }`}
    >
      <span
        className={`size-[13.727px] rounded-full bg-white transition-transform ${checked ? "translate-x-[12.3px]" : "translate-x-0"}`}
      />
    </span>
  );
}

/**
 * Experiment 4 — 간편결제 수단 선택 비교 (설계서 4장). A keeps today's field +
 * bottom-sheet flow; B shows the 3 provider tiles inline in the 결제수단
 * 영역 with no sheet/field — the one element the design doc asks to change.
 * Flow: 좌석선택 스텁(과제 문구 + 결제하기 = 타이머 시작) → 결제 화면(지정
 * 수단으로 결제 완료) → 약관 동의 팝업(항상 먼저 뜸, Screen 4-2 그대로) →
 * 동의 시점에 판정.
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
  const [method, setMethod] = useState<Method>("card");
  const [easyPayProvider, setEasyPayProvider] = useState<EasyPayProvider>("npay");
  const [showEasyPaySheet, setShowEasyPaySheet] = useState(false); // A only
  const [agree, setAgree] = useState(true);
  const [showTermsAlert, setShowTermsAlert] = useState(false);
  const [blocked, setBlocked] = useState(false);

  const taskStartRef = useRef(0);
  const methodChangesRef = useRef(0);
  const firstTapLoggedRef = useRef(false);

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

  const chooseMethod = (next: Method) => {
    markTap({ element_id: `method_${next}` });
    if (next !== method) {
      methodChangesRef.current += 1;
      logEvent(ctx, "method_change", elapsed(), { to: next });
    }
    setMethod(next);
    if (next === "easy" && variant === "A") setShowEasyPaySheet(true);
  };

  const chooseProvider = (p: EasyPayProvider) => {
    markTap({ element_id: `provider_${p}` });
    if (p !== easyPayProvider) {
      methodChangesRef.current += 1;
      logEvent(ctx, "method_change", elapsed(), { to: `easy:${p}` });
    }
    setEasyPayProvider(p);
    setShowEasyPaySheet(false);
  };

  const submitTerms = () => {
    const correct = method === "easy" && easyPayProvider === taskConfig.provider;
    setShowTermsAlert(false);
    if (correct) {
      logEvent(ctx, "submit_correct", elapsed(), { task_time_ms: elapsed(), method_changes: methodChangesRef.current });
      setStep("done");
      return;
    }
    logEvent(ctx, "submit_wrong", elapsed(), { method, provider: method === "easy" ? easyPayProvider : null });
    window.alert("선택한 결제수단이 올바르지 않습니다. 다시 확인해 주세요.");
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

        <div className="shrink-0 bg-[#f3e9ff] px-[18.15px] py-[12px]">
          <p className="text-[13.084px] leading-[18px] text-[#4a2a8c]">{taskConfig.prompt}</p>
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
      </div>
    );
  }

  if (step === "done") {
    return (
      <div className="relative flex h-dvh w-full flex-col items-center justify-center bg-white px-[28px] text-center">
        <p className="text-[18px] font-bold text-[#111]">결제가 완료되었습니다</p>
        <p className="mt-[10px] text-[13.506px] text-[#666]">완료 시간: {(elapsed() / 1000).toFixed(1)}초</p>
        {onExit ? (
          <button type="button" onClick={onExit} className="mt-[22px] flex h-[49px] w-[200px] items-center justify-center rounded-full bg-[#6519dc] text-[16.039px] font-bold text-white">
            확인
          </button>
        ) : null}
      </div>
    );
  }

  const methodCardClass = (selected: boolean) =>
    `relative flex h-[43.474px] items-center justify-center rounded-[3.377px] border-[0.844px] border-solid text-[15.195px] ${
      selected ? "border-[1.477px] border-[#6519dc] text-[#6519dc]" : "border-[#d3d3d8] text-[#666]"
    }`;

  return (
    <div className="relative flex min-h-full w-[390px] flex-col bg-white" data-name={`Exp4 payment ${variant}`}>
      <div className="relative h-[102.987px] w-[390px] shrink-0 bg-white">
        <StatusBar time="11:29" />
        <button type="button" onClick={() => blockedClick("back")} aria-label="뒤로가기" className="absolute left-[18.15px] top-[64.58px] h-[20.26px] w-[19.84px]">
          <svg viewBox="0 0 20 20" fill="none" className="h-full w-full">
            <path d="M12.5 3.5 5 10l7.5 6.5" stroke="#111" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <p className="absolute left-1/2 top-[64.71px] -translate-x-1/2 whitespace-nowrap text-[16.883px] text-[#111]">결제하기</p>
      </div>

      <div className="shrink-0 bg-[#f3e9ff] px-[18.15px] py-[10px]">
        <p className="text-[13.084px] text-[#4a2a8c]">{taskConfig.prompt}</p>
      </div>

      <div className="flex-1 pb-[75px]">
        <div className="px-[18.15px] pt-[17px]">
          <div className="flex items-center justify-between">
            <p className="whitespace-nowrap text-[16.883px] font-bold text-[#111]">예매정보</p>
            <button type="button" onClick={() => blockedClick("fold_booking_info")} className="text-[11.818px] text-[#8a8a8f]">
              접기
            </button>
          </div>
          <p className="mt-[8px] whitespace-nowrap text-[14.351px] text-[#111]">어벤져스: 둠스데이</p>
          <p className="mt-[4px] whitespace-nowrap text-[12.24px] text-[#8a8a8f]">
            수원 컴포트 1관(프리미어시네마EX) · 12.16(수) 08:30 · 성인 2
          </p>
        </div>

        <div className="mt-[20px] h-[7.597px] w-full bg-[#f4f4f6]" />

        <div className="px-[18.15px] pt-[20px]">
          <div className="flex items-baseline justify-between">
            <p className="whitespace-nowrap text-[16.883px] font-bold text-[#111]">할인적용</p>
          </div>
          <div className="mt-[12px] flex gap-[8px]">
            {["쿠폰/관람권/기타", "포인트"].map((label) => (
              <button
                key={label}
                type="button"
                onClick={() => blockedClick(`discount_tab_${label}`)}
                className="flex h-[36px] flex-1 items-center justify-center rounded-[5.065px] border-[0.844px] border-solid border-[#e5e5e8] text-[13.506px] text-[#666]"
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-[18px] h-[8.019px] w-full bg-[#f4f4f6]" />

        <div className="flex items-center justify-between px-[18.15px] pt-[22px]">
          <p className="whitespace-nowrap text-[16.883px] font-bold text-[#111]">메가박스 기프트카드</p>
          <button
            type="button"
            onClick={() => blockedClick("gift_card_lookup")}
            className="flex h-[29.545px] items-center justify-center rounded-[3.377px] border-[0.844px] border-solid border-[#bebec3] px-[10px]"
          >
            <span className="whitespace-nowrap text-[12.24px] text-[#666]">카드조회</span>
          </button>
        </div>

        <div className="mt-[22px] h-[8.019px] w-full bg-[#f4f4f6]" />

        {/* 결제수단 — the one area this experiment actually tests */}
        <div className="px-[18.15px] pt-[22px]">
          <div className="flex items-baseline justify-between">
            <p className="whitespace-nowrap text-[16.883px] font-bold text-[#111]">결제수단</p>
            <span className="whitespace-nowrap text-[11.818px] text-[#8a8a8f]">
              {method === "card" ? "신용/체크카드" : method === "transfer" ? "퀵계좌이체" : method === "other" ? "기타결제" : EASY_PAY_LABELS[easyPayProvider]}
            </span>
          </div>

          <div className="mt-[16px] grid grid-cols-2 gap-x-[8.4px] gap-y-[8.4px]">
            <button type="button" onClick={() => chooseMethod("card")} className={methodCardClass(method === "card")}>
              신용/체크카드
            </button>
            <button type="button" onClick={() => chooseMethod("transfer")} className={methodCardClass(method === "transfer")}>
              퀵계좌이체
            </button>
            <button type="button" onClick={() => chooseMethod("easy")} className={methodCardClass(method === "easy")}>
              간편결제
            </button>
            <button type="button" onClick={() => chooseMethod("other")} className={methodCardClass(method === "other")}>
              기타결제
            </button>
          </div>

          {/* A: a field that opens a bottom sheet. B: the 3 tiles inline, no sheet. */}
          {method === "easy" ? (
            variant === "A" ? (
              <button
                type="button"
                onClick={() => setShowEasyPaySheet(true)}
                className="mt-[12px] flex h-[43.474px] w-full items-center justify-between rounded-[3.377px] border-[0.844px] border-solid border-[#d3d3d8] bg-white px-[14px] text-[14.351px] text-[#111]"
              >
                <span>카드를 선택하세요!</span>
                <PayBrand provider={easyPayProvider} />
              </button>
            ) : (
              <div className="mt-[12px] grid grid-cols-3 gap-[9.71px]">
                {EASY_PAY_PROVIDERS.map((p) => {
                  const selected = easyPayProvider === p;
                  return (
                    <button
                      key={p}
                      type="button"
                      onClick={() => chooseProvider(p)}
                      className={`relative flex h-[52.76px] items-center justify-center rounded-[4.221px] border-solid bg-white ${
                        selected ? "border-[1.688px] border-[#5a1bd6]" : "border-[0.844px] border-[#d0d0d4]"
                      }`}
                    >
                      <PayBrand provider={p} />
                      {selected ? (
                        <span className="absolute right-[4px] top-[4px] flex size-[14px] items-center justify-center rounded-full bg-[#5a1bd6] text-[9px] text-white">
                          ✓
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            )
          ) : null}
        </div>

        <div className="px-[18.15px] pt-[28px]">
          <button type="button" onClick={() => setAgree((v) => !v)} className="flex w-full items-center gap-[8px]">
            <Toggle checked={agree} />
            <span className="whitespace-nowrap text-[14.351px] text-[#222]">결제대행 서비스 약관 필수 동의</span>
          </button>
          <button type="button" onClick={() => blockedClick("terms_detail")} className="mt-[10px] text-[11.818px] text-[#8a8a8f]">
            약관 내용보기
          </button>
        </div>

        <div className="mt-[20px] h-[7.597px] w-full bg-[#f4f4f6]" />

        <div className="px-[18.15px] pt-[20px]">
          <p className="whitespace-nowrap text-[16.883px] font-bold text-[#111]">결제금액</p>
          <div className="mt-[14px] flex justify-between text-[14.351px] font-bold">
            <span className="text-[#222]">총 결제금액</span>
            <span className="text-[#111]">{price.toLocaleString("ko-KR")}원</span>
          </div>
        </div>
      </div>

      <button
        type="button"
        disabled={!agree}
        onClick={() => {
          markTap({ element_id: "final_pay_cta" });
          setShowTermsAlert(true);
        }}
        className={`fixed inset-x-0 bottom-0 z-30 mx-auto flex h-[55.292px] w-full max-w-[390px] items-center justify-center text-[16.883px] text-white ${
          agree ? "bg-[#6a10d9]" : "bg-[#cdcdd2]"
        }`}
      >
        {price.toLocaleString("ko-KR")}원 결제하기
      </button>

      {showTermsAlert ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center" data-name="약관 동의 팝업">
          <button type="button" aria-label="닫기" className="fixed inset-0 mx-auto w-full max-w-[390px] bg-black/20" onClick={() => setShowTermsAlert(false)} />
          <div className="relative mx-[35.45px] w-[319.091px] rounded-[24px] bg-[#f2f2f2] px-[20px] py-[24px] text-center shadow-[0px_1px_4px_0px_rgba(0,0,0,0.14)]">
            <p className="whitespace-nowrap text-[16.039px] leading-[22.37px] text-[#111]">
              결제대행 서비스 약관에 동의
              <br />
              하시겠습니까?
            </p>
            <div className="mt-[20px] flex justify-center gap-[12px]">
              <button
                type="button"
                onClick={() => setShowTermsAlert(false)}
                className="flex h-[47.273px] w-[139.708px] items-center justify-center rounded-full bg-[#d3d3d6] text-[16.039px] font-medium text-[#111]"
              >
                동의안함
              </button>
              <button
                type="button"
                onClick={submitTerms}
                className="flex h-[47.273px] w-[139.708px] items-center justify-center rounded-full bg-[#d3d3d6] text-[16.039px] font-medium text-[#111]"
              >
                동의
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* A only: 간편결제 선택 바텀시트 */}
      {showEasyPaySheet && variant === "A" ? (
        <div className="fixed inset-0 z-40" data-name="간편결제 선택 시트">
          <button type="button" aria-label="닫기" className="fixed inset-0 mx-auto w-full max-w-[390px] bg-black/60" onClick={() => setShowEasyPaySheet(false)} />
          <div className="fixed inset-x-0 bottom-0 mx-auto w-full max-w-[390px] rounded-t-[23.214px] bg-white px-[18.15px] pb-[28px] pt-[20.81px]">
            <div className="flex items-center justify-between">
              <p className="whitespace-nowrap text-[16.883px] font-bold text-[#111]">간편결제 선택</p>
              <button type="button" aria-label="닫기" onClick={() => setShowEasyPaySheet(false)} className="size-[14.35px]">
                <svg viewBox="0 0 20 20" fill="none" className="h-full w-full">
                  <path d="M4 4 L16 16 M16 4 L4 16" stroke="#111" strokeWidth="1.8" strokeLinecap="round" />
                </svg>
              </button>
            </div>
            <div className="mt-[16px] grid grid-cols-3 gap-[9.71px]">
              {EASY_PAY_PROVIDERS.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => chooseProvider(p)}
                  className={`flex h-[52.76px] items-center justify-center rounded-[4.221px] border-solid bg-white ${
                    easyPayProvider === p ? "border-[1.688px] border-[#5a1bd6]" : "border-[0.844px] border-[#d0d0d4]"
                  }`}
                >
                  <PayBrand provider={p} />
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : null}

      <BlockedPopup open={blocked} onClose={() => setBlocked(false)} />
    </div>
  );
}
