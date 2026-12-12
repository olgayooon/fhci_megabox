"use client";

/* eslint-disable @next/next/no-img-element */

import { useState } from "react";

import StatusBar from "@/components/phone/StatusBar";

const asset = (name: string) => `/assets/payment/${name}.svg`;
const star = "/assets/movie-select/star.svg";

const PRICE_PER_SEAT = 10000;

type DiscountOption = { id: string; label: string };

const DISCOUNT_OPTIONS: DiscountOption[] = [
  { id: "coupon", label: "할인쿠폰" },
  { id: "vip", label: "VIP 영화쿠폰" },
  { id: "ticket", label: "메가박스 관람권" },
  { id: "store", label: "스토어 교환권" },
  { id: "mobile", label: "모바일 관람권" },
  { id: "phace", label: "페이즈 금액권" },
  { id: "family", label: "중앙패밀리" },
];

export type PaymentMethodId = "joongang" | "card" | "transfer" | "easy" | "other" | "naverpay";

export type EasyPayProvider = "npay" | "kakaopay" | "kbpay";

const EASY_PAY_PROVIDERS: EasyPayProvider[] = ["npay", "kakaopay", "kbpay"];

const EASY_PAY_LABELS: Record<EasyPayProvider, string> = {
  npay: "네이버페이",
  kakaopay: "카카오페이",
  kbpay: "KB페이",
};

const EASY_PAY_ACCENT: Record<EasyPayProvider, string> = {
  npay: "#03db5d",
  kakaopay: "#ffe812",
  kbpay: "#ffc20e",
};

// 말풍선 모양 카카오페이 아이콘 — 두 곳(단독 아이콘·선택 타일) 모두 같은
// path를 쓴다.
const KAKAO_BUBBLE_PATH =
  "M6.5 0C2.9 0 0 2.2 0 5c0 1.8 1.2 3.4 3 4.3l-.7 2.4c-.1.3.2.5.5.3l2.8-1.9c.3 0 .6.1.9.1 3.6 0 6.5-2.2 6.5-5S10.1 0 6.5 0z";

/**
 * 로고 아이콘만(배경 색 띠 없이) — 결제 확인 화면 헤더(티켓 결제6.PNG)와
 * 포인트 사용 행에서 쓰는 형태로, 아이콘 뒤에 "pay"/"Pay" 글자를 바로
 * 옆에 평범하게 붙여 쓴다. 선택 타일(PayTile)의 색깔 알약 모양과는 다른
 * 용도다.
 */
function PayMark({ provider }: { provider: EasyPayProvider }) {
  if (provider === "npay") {
    return (
      <span className="flex size-[22px] shrink-0 items-center justify-center rounded-full bg-[#111]">
        <span className="text-[12px] font-bold text-white">N</span>
      </span>
    );
  }
  if (provider === "kakaopay") {
    return (
      <span className="flex size-[22px] shrink-0 items-center justify-center rounded-full bg-[#111]">
        <svg width="13" height="11" viewBox="0 0 13 11" fill="none">
          <path d={KAKAO_BUBBLE_PATH} fill="white" />
        </svg>
      </span>
    );
  }
  return (
    <span className="flex h-[16.883px] shrink-0 items-center justify-center rounded-[3.377px] bg-[#ffc20e] px-[4px] text-[8px] font-bold text-white">
      KB
    </span>
  );
}

/** 아이콘(PayMark) + "pay"/"Pay" 텍스트 — 색 띠 없이 평범하게 나란히. */
function PayBrand({ provider, labelClassName }: { provider: EasyPayProvider; labelClassName?: string }) {
  return (
    <span className="inline-flex items-center gap-[8px]">
      <PayMark provider={provider} />
      <span className={`whitespace-nowrap font-bold text-[#111] ${labelClassName ?? "text-[15.195px]"}`}>
        {provider === "kbpay" ? "Pay" : "pay"}
      </span>
    </span>
  );
}

/**
 * 간편결제 선택 타일(바텀시트·변형 B 인라인 그리드)용 — 티켓 결제4.PNG처럼
 * 네이버페이·카카오페이는 아이콘+워드마크가 한 덩어리로 색깔 있는 알약
 * 배경 안에 들어가고, KB Pay는 색 배경 없이 작은 "KB" 배지 + "Pay" 글자만
 * 흰 타일 위에 그대로 올라간다(참고 레포 스크린샷에 KB Pay만 색 배경이
 * 없다).
 */
function PayTile({ provider }: { provider: EasyPayProvider }) {
  if (provider === "npay") {
    return (
      <span className="inline-flex h-[28px] items-center gap-[6px] rounded-full bg-[#03db5d] py-[4px] pl-[4px] pr-[14px]">
        <span className="flex size-[20px] shrink-0 items-center justify-center rounded-full bg-[#111]">
          <span className="text-[11px] font-bold text-white">N</span>
        </span>
        <span className="whitespace-nowrap text-[15px] font-bold text-[#111]">pay</span>
      </span>
    );
  }
  if (provider === "kakaopay") {
    return (
      <span className="inline-flex h-[28px] items-center gap-[6px] rounded-full bg-[#ffe812] py-[4px] pl-[10px] pr-[14px]">
        <svg width="14" height="12" viewBox="0 0 13 11" fill="none">
          <path d={KAKAO_BUBBLE_PATH} fill="#111" />
        </svg>
        <span className="whitespace-nowrap text-[15px] font-bold text-[#111]">pay</span>
      </span>
    );
  }
  return <PayBrand provider={provider} labelClassName="text-[16px]" />;
}

function Toggle({ checked }: { checked: boolean }) {
  return (
    <div className="relative size-[17.727px] shrink-0">
      {checked ? (
        <div className="absolute inset-0 rounded-full bg-[#6519dc]" />
      ) : (
        <img alt="" className="absolute inset-0 block size-full" src={asset("toggle-off")} />
      )}
      {checked ? (
        <img
          alt=""
          className="absolute"
          style={{ left: "29%", top: "32%", width: "43%", height: "33%" }}
          src={asset("toggle-check")}
        />
      ) : null}
    </div>
  );
}

function TermRow({ label, onViewClick }: { label: string; onViewClick?: () => void }) {
  return (
    <div className="flex items-center justify-between border-b-[0.844px] border-solid border-[#e5e5e8] py-[12px]">
      <p className="whitespace-nowrap text-[13.084px] text-[#111]">{label}</p>
      <button type="button" onClick={onViewClick} className="whitespace-nowrap text-[11.818px] text-[#8a8a8f]">
        내용보기
      </button>
    </div>
  );
}

/**
 * Screen 4-3 — 간편결제 결제 (Figma node 11:445, "네이버페이 결제"; themed here
 * for whichever provider was chosen in the 간편결제 선택 시트, not just Naver).
 * Reached by confirming the 결제대행 서비스 약관 동의 alert while 간편결제 is
 * the selected method; "뒤로가기"/"닫기" return to the regular payment form.
 */
function EasyPayConfirmScreen({
  provider,
  movieTitle,
  price,
  onBack,
  onConfirm,
}: {
  provider: EasyPayProvider;
  movieTitle: string;
  price: number;
  onBack?: () => void;
  onConfirm?: () => void;
}) {
  const accent = EASY_PAY_ACCENT[provider];
  const [pointUsed, setPointUsed] = useState(false);

  return (
    <div className="relative min-h-dvh w-[390px] bg-[#f4f5f7] pb-[calc(210px+var(--safe-b))]" data-name="Screen 4-3 - 간편결제 결제">
      {/* 티켓 결제6.PNG 기준 헤더는 흰색이 아니라 옅은 회색 띠다. */}
      <div className="relative h-[102.987px] w-[390px] bg-[#f4f5f7]">
        <StatusBar time="11:29" />
        <button
          type="button"
          onClick={onBack}
          aria-label="뒤로가기"
          className="absolute left-[18.15px] top-[64.58px] h-[20.26px] w-[19.84px]"
        >
          <svg viewBox="0 0 20 20" fill="none" className="h-full w-full">
            <path d="M12.5 3.5 5 10l7.5 6.5" stroke="#111" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>

      <div className="flex items-center justify-between px-[19.84px] pt-[17px]">
        <PayBrand provider={provider} labelClassName="text-[19.416px]" />
        <div className="flex items-center gap-[10px]">
          <span className="whitespace-nowrap text-[12.24px] font-medium text-[#444]">crus*******</span>
          <svg width="12" height="7" viewBox="0 0 12 7" fill="none">
            <path d="M1 1l5 5 5-5" stroke="#444" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <button type="button" onClick={onBack} aria-label="닫기" className="size-[16.883px]">
            <svg viewBox="0 0 17 17" fill="none" className="h-full w-full">
              <path d="M3 3l11 11M14 3 3 14" stroke="#111" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
          </button>
        </div>
      </div>

      <p className="mt-[40px] text-center text-[15.195px] text-[#444]">{movieTitle}</p>
      <p className="mt-[8px] text-center text-[26.169px] font-bold text-[#111]">{price.toLocaleString("ko-KR")}원</p>

      <div className="mx-[19.84px] mt-[32px] flex h-[61.623px] items-center justify-between rounded-[11.818px] bg-white px-[14px] shadow-[0px_1px_4px_0px_rgba(0,0,0,0.14)]">
        <div className="flex items-center gap-[8px]">
          {/* 포인트 아이콘은 제공사 마크가 아니라 초록 원 안의 "N+" 표시 전용 아이콘(티켓 결제6.PNG). */}
          <span className="flex size-[22px] shrink-0 items-center justify-center rounded-full bg-[#03db5d] text-[10px] font-bold text-white">
            N+
          </span>
          <span className="whitespace-nowrap text-[15.195px] font-bold text-[#111]">포인트</span>
        </div>
        <div className="flex items-center gap-[10px]">
          <span className="whitespace-nowrap text-[13.506px] text-[#9a9a9f]">사용 가능 180원</span>
          <button
            type="button"
            onClick={() => setPointUsed((v) => !v)}
            style={{ backgroundColor: accent }}
            className="flex h-[35.455px] items-center justify-center rounded-[5.909px] px-[14px] text-[15.195px] font-bold text-[#111]"
          >
            {pointUsed ? "사용취소" : "사용"}
          </button>
        </div>
      </div>

      <div className="mt-[24px] flex gap-[10px] overflow-x-auto px-[19.84px] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <div
          className="relative h-[162.078px] w-[249.448px] shrink-0 overflow-hidden rounded-[16.883px]"
          style={{ backgroundImage: `linear-gradient(140deg, ${accent}, ${accent}cc)` }}
        >
          <span className="absolute left-[16px] top-[16px] whitespace-nowrap text-[16.883px] font-bold text-[#111]">
            머니 충전결제
          </span>
          <span className="absolute right-[14px] top-[14px] flex h-[23.636px] items-center justify-center whitespace-nowrap rounded-full bg-[#111] px-[10px] text-[11.818px] font-bold text-white">
            최대 1.7% 적립
          </span>
          <div className="absolute bottom-[14px] left-[16px] flex items-baseline gap-[8px]">
            <span className="whitespace-nowrap text-[13.506px] text-[#111]">보유</span>
            <span className="whitespace-nowrap text-[16.883px] font-bold text-[#111]">38,917원</span>
          </div>
        </div>
        <div className="relative flex h-[162.078px] w-[84.416px] shrink-0 items-end rounded-[16.883px] bg-[#111] p-[12px]">
          <span className="whitespace-nowrap text-[12.662px] text-[#cfcfd3]">토스</span>
        </div>
      </div>

      <div className="mx-[19.84px] mt-[20px] flex items-center justify-between">
        <span className="flex items-center gap-[8px] whitespace-nowrap text-[13.084px] text-[#333]">
          <span className="flex h-[18.149px] items-center justify-center rounded-full border-[0.844px] border-solid border-[#bebec3] px-[8px] text-[9.286px] text-[#666]">
            혜택
          </span>
          할부/무이자 혜택 안내
        </span>
        <span className="whitespace-nowrap text-[13.084px] text-[#888]">자세히</span>
      </div>

      {/* Bottom sheet */}
      <div className="fixed inset-x-0 bottom-0 z-30 mx-auto w-full max-w-[390px] rounded-t-[21.104px] bg-white px-[19.84px] pt-[16px] pb-[calc(28px+var(--safe-b))] shadow-[0px_-1px_4px_0px_rgba(0,0,0,0.08)]">
        <p className="flex items-center justify-center gap-[6px] text-center text-[14.351px] font-bold text-[#111]">
          {/* 점선 원 안의 작은 "N+" 장식 — 티켓 결제6.PNG */}
          <span className="flex size-[16px] shrink-0 items-center justify-center rounded-full border border-dashed border-[#03db5d] text-[8px] font-bold text-[#03db5d]">
            N+
          </span>
          머니 결제로 <span style={{ color: accent === "#ffe812" ? "#3a1d1d" : accent }}>최대 170원</span> 받아요!
        </p>
        <button
          type="button"
          onClick={onConfirm}
          style={{ backgroundColor: accent }}
          className="mt-[14px] flex h-[51.916px] w-full items-center justify-center gap-[8px] rounded-[7.597px] text-[16.883px] font-bold text-[#111]"
        >
          <PayMark provider={provider} />
          {provider === "npay" ? "pay" : provider === "kakaopay" ? "pay" : "Pay"} 동의하고 결제하기
        </button>
        <p className="mt-[10px] text-center text-[11.818px] text-[#8a8a8f]">
          결제 내용 확인 및 개인정보 제공에 동의합니다 <span className="text-[#222] underline">상세보기</span>
        </p>
      </div>
    </div>
  );
}

/**
 * Screen 4 — 결제 (Figma node 11:2). The three sibling variants (간편결제
 * 바텀시트 11:141, 약관 동의 팝업 11:298, 네이버페이 결제 11:445) are modeled as
 * interactive state on this one screen: payment-method selection and the
 * terms-agreement toggles, rather than separate static screens.
 */
export default function PaymentScreen({
  userName = "김*윤",
  movieTitle = "어벤져스: 둠스데이",
  showtimeLabel = "2026.12.16 (수) 08:30 ~ 11:10",
  theaterLabel = "수원/컴포트 1관(프리미어시네마EX)·2D(자막)",
  seatCountLabel = "성인 1",
  seatCount = 1,
  variant = "A",
  onMethodChange,
  onProviderChange,
  onTermsAgree,
  onBack,
  onConfirm,
}: {
  userName?: string;
  movieTitle?: string;
  showtimeLabel?: string;
  theaterLabel?: string;
  seatCountLabel?: string;
  seatCount?: number;
  /** 실험4(설계서 4장): A는 간편결제 필드+바텀시트, B는 3개 제공사 타일을 바로 표시. */
  variant?: "A" | "B";
  onMethodChange?: (method: PaymentMethodId) => void;
  onProviderChange?: (provider: EasyPayProvider) => void;
  /** "동의" 클릭 시 호출 — false를 반환하면 팝업만 닫고 다음 단계로 넘어가지 않는다(실험 판정용). 기본은 항상 true(메인 플로우 그대로). */
  onTermsAgree?: (method: PaymentMethodId, provider: EasyPayProvider) => boolean;
  onBack?: () => void;
  onConfirm?: () => void;
}) {
  const [discountTab, setDiscountTab] = useState<"coupon" | "point">("coupon");
  const [selectedDiscount, setSelectedDiscount] = useState<string | null>(null);
  const [autoApplyCoupon, setAutoApplyCoupon] = useState(false);
  // 간편결제가 기본 선택돼 보이지 않도록, 결제수단은 참가자가 실제로
  // 고르기 전까지 아무것도 선택되지 않은 상태(null)로 시작한다.
  const [method, setMethodState] = useState<PaymentMethodId | null>(null);
  // IMG_4612.PNG처럼 간편결제를 고른 뒤에도 제공사는 아무것도 선택 안 된
  // 상태("간편결제 수단을 선택해주세요!")로 시작한다.
  const [easyPayProvider, setEasyPayProviderState] = useState<EasyPayProvider | null>(null);
  const [showEasyPaySheet, setShowEasyPaySheet] = useState(false);
  // 약관 동의 토글도 둘 다 체크 안 된 상태로 시작한다 — 전에는
  // agreeRequired가 true로 시작해서 아무것도 안 해도 결제 가능 상태였다.
  const [agreeRequired, setAgreeRequired] = useState(false);
  const [agreeRefundPolicy, setAgreeRefundPolicy] = useState(false);
  const [showTermsAlert, setShowTermsAlert] = useState(false);
  const [step, setStep] = useState<"form" | "provider">("form");

  const setMethod = (next: PaymentMethodId) => {
    setMethodState(next);
    onMethodChange?.(next);
  };
  const setEasyPayProvider = (next: EasyPayProvider) => {
    setEasyPayProviderState(next);
    onProviderChange?.(next);
  };

  const price = seatCount * PRICE_PER_SEAT;
  // 결제수단(간편결제라면 제공사까지)을 고르면 결제하기가 활성화된다 —
  // 약관 동의는 버튼을 누른 뒤 팝업에서 처리하므로 여기서는 요구하지 않는다.
  const canPay = method !== null && (method !== "easy" || easyPayProvider !== null);
  // 이미 두 약관에 모두 동의해둔 상태라면 팝업을 다시 띄우지 않고 그대로 진행한다.
  const completeCheckout = () => {
    setAgreeRequired(true);
    setAgreeRefundPolicy(true);
    if (method === "easy") {
      setStep("provider");
    } else {
      onConfirm?.();
    }
  };

  if (step === "provider" && easyPayProvider) {
    return (
      <EasyPayConfirmScreen
        provider={easyPayProvider}
        movieTitle={movieTitle}
        price={price}
        onBack={() => setStep("form")}
        onConfirm={onConfirm}
      />
    );
  }

  const methodCardClass = (id: PaymentMethodId, selected: boolean) =>
    `relative flex h-[43.474px] items-center justify-center rounded-[3.377px] border-[0.844px] border-solid text-[15.195px] ${
      selected ? "border-[1.477px] border-[#6519dc] text-[#6519dc]" : "border-[#d3d3d8] text-[#666]"
    }`;

  return (
    <div className="relative flex min-h-full w-[390px] flex-col bg-white" data-node-id="11:2" data-name="Screen 4 - 결제">
      {/* Header */}
      <div className="relative h-[102.987px] w-[390px] shrink-0 bg-white">
        <StatusBar time="11:29" />
        <button type="button" onClick={onBack} aria-label="뒤로가기" className="absolute left-[18.15px] top-[64.58px] h-[20.26px] w-[19.84px]">
          <svg viewBox="0 0 20 20" fill="none" className="h-full w-full">
            <path d="M12.5 3.5 5 10l7.5 6.5" stroke="#111" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <p className="absolute left-1/2 top-[64.71px] -translate-x-1/2 whitespace-nowrap text-[16.883px] text-[#111]">
          결제하기
        </p>
      </div>

      <div className="flex-1 pb-[calc(75px+var(--safe-b))]">
        {/* 예매정보 */}
        <div className="px-[18.15px] pt-[17px]">
          <p className="whitespace-nowrap text-[16.883px] font-bold text-[#111]">{userName}님의 예매정보</p>
          <div className="mt-[14px] flex gap-[12px]">
            <div className="relative h-[114.805px] w-[79.773px] shrink-0 rounded-[3.377px] bg-gradient-to-b from-[#2c5a38] to-[#0b1a10]">
              <p className="absolute left-1/2 top-[88px] -translate-x-1/2 whitespace-nowrap text-[10.974px] font-bold text-[rgba(255,255,255,0.85)]">
                어벤져스
              </p>
              <div className="absolute left-[2.95px] top-[99.2px] flex h-[10.552px] w-[10.974px] items-center justify-center rounded-[1.266px] bg-[#f2a81d]">
                <span className="text-[7.175px] font-bold text-white">12</span>
              </div>
            </div>
            <div className="min-w-0 flex-1 pt-[2px]">
              <p className="whitespace-nowrap text-[15.195px] font-bold text-[#111]">{movieTitle}</p>
              <p className="mt-[5px] whitespace-nowrap text-[12.24px] text-[#8a8a8f]">{showtimeLabel}</p>
              <p className="mt-[2px] whitespace-nowrap text-[12.24px] text-[#8a8a8f]">{theaterLabel}</p>
              <p className="mt-[10px] whitespace-nowrap text-[14.351px] text-[#111]">{seatCountLabel}</p>
            </div>
          </div>
        </div>

        <div className="mt-[20px] h-[7.597px] w-full bg-[#f4f4f6]" />

        {/* 할인적용 */}
        <div className="px-[18.15px] pt-[20px]">
          <div className="flex items-baseline justify-between">
            <p className="whitespace-nowrap text-[16.883px] font-bold text-[#111]">할인적용</p>
            <span className="whitespace-nowrap text-[11.818px] text-[#8a8a8f]">할인 수단을 선택하세요!</span>
          </div>

          <div className="relative mt-[20px] flex h-[51.494px] items-center rounded-[5.909px] bg-[#f1f1f4] p-[3.5px]">
            <button
              type="button"
              onClick={() => setDiscountTab("coupon")}
              className={`flex h-[44.318px] w-1/2 items-center justify-center rounded-[5.065px] text-[15.195px] transition-colors ${
                discountTab === "coupon" ? "bg-white font-bold text-[#111] shadow-[0px_1px_4px_0px_rgba(0,0,0,0.14)]" : "text-[#666]"
              }`}
            >
              쿠폰/관람권/기타
            </button>
            <button
              type="button"
              onClick={() => setDiscountTab("point")}
              className={`flex h-[44.318px] w-1/2 items-center justify-center rounded-[5.065px] text-[15.195px] transition-colors ${
                discountTab === "point" ? "bg-white font-bold text-[#111] shadow-[0px_1px_4px_0px_rgba(0,0,0,0.14)]" : "text-[#666]"
              }`}
            >
              포인트
            </button>
          </div>

          {discountTab === "coupon" ? (
            <div className="mt-[18px] grid grid-cols-2 gap-x-[8.3px] gap-y-[8.3px]">
              {DISCOUNT_OPTIONS.map((opt) => {
                const selected = selectedDiscount === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setSelectedDiscount(selected ? null : opt.id)}
                    className={`flex h-[43.474px] items-center gap-[7px] rounded-[3.377px] border-[0.844px] border-solid bg-white pl-[11px] text-[14.351px] ${
                      selected ? "border-[1.477px] border-[#6519dc] text-[#6519dc]" : "border-[#d3d3d8] text-[#666]"
                    }`}
                  >
                    <img alt="" className="size-[18.571px]" src={star} />
                    <span className="whitespace-nowrap">{opt.label}</span>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="mt-[18px] flex h-[43.474px] items-center justify-center rounded-[3.377px] border-[0.844px] border-solid border-[#d3d3d8] text-[14.351px] text-[#666]">
              보유 포인트 0P
            </div>
          )}

          <button
            type="button"
            onClick={() => setAutoApplyCoupon((v) => !v)}
            className="mt-[14px] flex w-full items-center justify-between"
          >
            <span className="flex items-center gap-[8px]">
              <Toggle checked={autoApplyCoupon} />
              <span className="whitespace-nowrap text-[14.351px] text-[#111]">할인 쿠폰 자동 적용</span>
            </span>
            <span className="whitespace-nowrap text-[11.818px] text-[#b0b0b5]">적용 쿠폰 확인</span>
          </button>

          <p className="mt-[18px] text-[11.373px] leading-[17.727px] text-[#8a8a8f]">
            기프트콘, 기프티쇼, 아이넘버, 도넛북, 스마트콘, 스마일콘, G마켓 예매권은
            <br />
            [모바일관람권]에서 사용하실 수 있습니다.
          </p>
        </div>

        <div className="mt-[18px] h-[8.019px] w-full bg-[#f4f4f6]" />

        {/* 메가박스 기프트카드 */}
        <div className="flex items-center justify-between px-[18.15px] pt-[22px]">
          <p className="whitespace-nowrap text-[16.883px] font-bold text-[#111]">메가박스 기프트카드</p>
          <button
            type="button"
            className="flex h-[29.545px] items-center justify-center rounded-[3.377px] border-[0.844px] border-solid border-[#bebec3] px-[10px]"
          >
            <span className="whitespace-nowrap text-[12.24px] text-[#666]">카드조회</span>
          </button>
        </div>

        <div className="mt-[22px] h-[8.019px] w-full bg-[#f4f4f6]" />

        {/* 결제수단 */}
        <div className="px-[18.15px] pt-[22px]">
          <div className="flex items-baseline justify-between">
            <p className="whitespace-nowrap text-[16.883px] font-bold text-[#111]">결제수단</p>
            <span className="whitespace-nowrap text-[11.818px] text-[#8a8a8f]">
              {method === null
                ? "결제수단을 선택해주세요"
                : method === "joongang"
                  ? "JoongAng PAY"
                  : method === "card"
                    ? "신용/체크카드"
                    : method === "transfer"
                      ? "퀵계좌이체"
                      : method === "easy"
                        ? easyPayProvider
                          ? EASY_PAY_LABELS[easyPayProvider]
                          : "결제수단을 선택해주세요"
                        : method === "other"
                          ? "기타결제"
                          : "네이버페이"}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setMethod("joongang")}
            className={`relative mt-[18px] flex h-[172.208px] w-full flex-col rounded-[5.909px] border-[0.844px] border-solid bg-white text-left ${
              method === "joongang" ? "border-[1.477px] border-[#6519dc]" : "border-[#d3d3d8]"
            }`}
          >
            <span className="px-[16.4px] pt-[12.3px] text-[16.883px] font-bold text-[#111]">JoongAng PAY</span>
            <div className="mx-[16.4px] mt-[16px] h-[0.844px] bg-[#d3d3d8]" />
            <div className="flex flex-1 flex-col items-center justify-center gap-[6px]">
              <div className="flex items-center gap-[10px]">
                <img alt="" className="h-[18.57px]" src={asset("card-vec1")} />
                <img alt="" className="h-[4px] w-[18.57px]" src={asset("card-vec2")} />
              </div>
              <p className="text-center text-[12.662px] leading-[17.727px] text-[#8a8a8f]">
                자주 사용하는 카드 등록하고
                <br />
                더욱 빠르게 결제하세요!
              </p>
            </div>
          </button>

          <div className="mt-[16px] grid grid-cols-2 gap-x-[8.4px] gap-y-[8.4px]">
            <button type="button" onClick={() => setMethod("card")} className={methodCardClass("card", method === "card")}>
              신용/체크카드
            </button>
            <button type="button" onClick={() => setMethod("transfer")} className={methodCardClass("transfer", method === "transfer")}>
              퀵계좌이체
              <span className="absolute -top-[0.844px] left-[0px] flex h-[17.727px] items-center justify-center rounded-br-[3.377px] rounded-tl-[3.377px] bg-[#19b7cc] px-[6px] text-[10.13px] font-medium text-white">
                즉시할인
              </span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMethod("easy");
                if (variant === "A") setShowEasyPaySheet(true);
              }}
              className={methodCardClass("easy", method === "easy")}
            >
              간편결제
              <span className="absolute -top-[0.844px] left-[0px] flex h-[17.727px] items-center justify-center rounded-br-[3.377px] rounded-tl-[3.377px] bg-[#19b7cc] px-[6px] text-[10.13px] font-medium text-white">
                혜택
              </span>
            </button>
            <button type="button" onClick={() => setMethod("other")} className={methodCardClass("other", method === "other")}>
              기타결제
            </button>
          </div>

          {/* A: 간편결제를 고르면 바텀시트를 거쳐 선택한 제공사를 보여주는
              접힌 필드 하나만 남는다(티켓 결제4.PNG) — 아직 아무것도 안
              골랐으면 옅은 회색 안내문구. */}
          {method === "easy" && variant === "A" ? (
            <button
              type="button"
              onClick={() => setShowEasyPaySheet(true)}
              className="mt-[12px] flex h-[43.474px] w-full items-center justify-between rounded-[3.377px] border-[0.844px] border-solid border-[#d3d3d8] bg-white px-[11.4px]"
            >
              {easyPayProvider ? (
                <PayTile provider={easyPayProvider} />
              ) : (
                <span className="whitespace-nowrap text-[13.5px] text-[#b0b0b5]">간편결제 수단을 선택해주세요!</span>
              )}
              <img alt="" className="h-[5.91px] w-[11.82px]" src={asset("chevron-right")} />
            </button>
          ) : null}

          {/* B: 3개 제공사 타일을 간편결제 선택 즉시 바로 표시(바텀시트 없음) — 실험 4가 비교하는 그 하나의 요소. */}
          {method === "easy" && variant === "B" ? (
            <div className="mt-[12px] grid grid-cols-3 gap-[9.71px]">
              {EASY_PAY_PROVIDERS.map((p) => {
                const selected = easyPayProvider === p;
                return (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setEasyPayProvider(p)}
                    className={`relative flex h-[52.76px] items-center justify-center rounded-[4.221px] border-solid bg-white ${
                      selected ? "border-[1.688px] border-[#5a1bd6]" : "border-[0.844px] border-[#d0d0d4]"
                    }`}
                  >
                    <PayTile provider={p} />
                    {selected ? (
                      <span className="absolute right-[4px] top-[4px] flex size-[14px] items-center justify-center rounded-full bg-[#5a1bd6] text-[9px] text-white">
                        ✓
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          ) : null}

          <button
            type="button"
            onClick={() => setMethod("naverpay")}
            className={`mt-[16px] flex h-[43.474px] w-full items-center justify-between rounded-[3.377px] border-[0.844px] border-solid bg-white px-[11.4px] ${
              method === "naverpay" ? "border-[1.477px] border-[#6519dc]" : "border-[#d3d3d8]"
            }`}
          >
            <span className="whitespace-nowrap text-[15.195px] text-[#111]">네이버페이</span>
            <img alt="" className="h-[5.91px] w-[11.82px]" src={asset("chevron-right")} />
          </button>

          <div className="mt-[16px] space-y-[8px] text-[11.818px] leading-[18.149px] text-[#8a8a8f]">
            <p>• 네이버페이 결제 시, 카드사 할인 및 포인트 사용이 불가할 수 있습니다.</p>
            <p>
              • 네이버페이 결제 시 결제금액의 최대 1%가 적립됩니다. (네이버 유입 1% / 기타경로 0.2%)
            </p>
            <p>• 상기 적립율은 2023년 6월 1일 결제 건부터 적용됩니다.</p>
          </div>
        </div>

        {/* 약관동의 */}
        <div className="px-[18.15px] pt-[28px]">
          <button type="button" onClick={() => setAgreeRequired((v) => !v)} className="flex w-full items-center gap-[8px]">
            <Toggle checked={agreeRequired} />
            <span className="whitespace-nowrap text-[14.351px] text-[#222]">결제대행 서비스 약관 필수 동의</span>
          </button>

          <div className="mt-[18px]">
            <TermRow label="전자금융거래 기본약관 [필수]" />
            <TermRow label="개인정보 수집 및 이용에 대한 동의 [필수]" />
            <TermRow label="개인정보의 제 3자 제공 동의 [필수]" />
            <TermRow label="개인정보의 처리 위탁 동의 [필수]" />
          </div>

          <button
            type="button"
            onClick={() => setAgreeRefundPolicy((v) => !v)}
            className="mt-[14px] flex w-full items-center gap-[8px]"
          >
            <Toggle checked={agreeRefundPolicy} />
            <span className="whitespace-nowrap text-[14.351px] text-[#222]">취소/환불 정책에 대한 동의</span>
          </button>

          <div className="mt-[12px] border-b-[0.844px] border-solid border-[#e5e5e8] pb-[12px] text-[11.395px] leading-[20.049px] text-[#a0a0a5]">
            <p>- 온라인 예매는 영화 상영시간 20분전까지 취소 가능하며, 20분 이후 현장 취소만 가능합니다.</p>
            <p>- 현장 취소 시 영화 상영시간 이전까지만 가능합니다.</p>
          </div>
        </div>

        <div className="mt-[20px] h-[7.597px] w-full bg-[#f4f4f6]" />

        {/* 결제금액 */}
        <div className="px-[18.15px] pt-[20px]">
          <p className="whitespace-nowrap text-[16.883px] font-bold text-[#111]">결제금액</p>
          <div className="mt-[20px] space-y-[11px] text-[14.351px]">
            <div className="flex justify-between">
              <span className="text-[#222]">상품금액</span>
              <span className="text-[#111]">{price.toLocaleString("ko-KR")}원</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#222]">할인금액</span>
              <span className="text-[#111]">0원</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#222]">차감금액</span>
              <span className="text-[#111]">0원</span>
            </div>
            <div className="flex justify-between font-bold">
              <span className="text-[#222]">총 결제금액</span>
              <span className="text-[#111]">{price.toLocaleString("ko-KR")}원</span>
            </div>
          </div>

          <div className="relative mt-[28px] mb-[24px] h-[79.773px] overflow-hidden rounded-[3.377px] bg-gradient-to-r from-[#c8a6f4] to-[#ddb8f8]">
            <div className="absolute left-[25.3px] top-[9.5px]">
              <p className="whitespace-nowrap text-[11.396px] font-medium text-white">청년문화예술패스 X 메가박스</p>
              <p className="mt-[6px] whitespace-nowrap text-[16.883px] font-bold leading-[21.948px] text-white">
                콤보 3천원 할인!
                <br />
                영화 초대권 당첨 기회까지!
              </p>
            </div>
            <div className="absolute right-[12px] top-[8px] size-[57.403px] rounded-full bg-white/25" />
          </div>
        </div>
      </div>

      {/* CTA — pinned to the real viewport bottom like a checkout bar, not
          just the end of the document (the content above reserves space for
          it via `pb-[75px]` on its wrapper). */}
      <button
        type="button"
        disabled={!canPay}
        onClick={() => {
          // 두 약관에 이미 동의해둔 상태면 팝업 없이 바로 진행한다.
          if (agreeRequired && agreeRefundPolicy) {
            completeCheckout();
          } else {
            setShowTermsAlert(true);
          }
        }}
        className={`fixed inset-x-0 bottom-0 z-30 mx-auto flex min-h-[55.292px] w-full max-w-[390px] items-center justify-center pb-[var(--safe-b)] text-[16.883px] text-white ${
          canPay ? "bg-[#6a10d9]" : "bg-[#cdcdd2]"
        }`}
      >
        {price.toLocaleString("ko-KR")}원 결제하기
      </button>

      {/* 약관 동의 팝업 (Figma node 11:298/11:437) — confirming here either
          finishes checkout directly, or for 간편결제 moves to the provider's
          confirmation screen (node 11:445) before finishing. */}
      {showTermsAlert ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center" data-name="약관 동의 팝업">
          <button
            type="button"
            aria-label="닫기"
            className="fixed inset-0 mx-auto w-full max-w-[390px] bg-black/20"
            onClick={() => setShowTermsAlert(false)}
          />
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
                onClick={() => {
                  setShowTermsAlert(false);
                  // canPay(결제수단 선택됨, 간편결제면 제공사까지 선택됨)를
                  // 통과해야만 여기 도달하므로 method/easyPayProvider는
                  // 항상 값이 있지만, 타입은 그대로 지켜본다.
                  if (!method) return;
                  if (method === "easy" && !easyPayProvider) return;
                  if (!(onTermsAgree?.(method, easyPayProvider ?? "npay") ?? true)) return;
                  completeCheckout();
                }}
                className="flex h-[47.273px] w-[139.708px] items-center justify-center rounded-full bg-[#d3d3d6] text-[16.039px] font-medium text-[#111]"
              >
                동의
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* 간편결제 선택 바텀시트 (public/assets/screenshot/티켓 결제4.PNG) */}
      {showEasyPaySheet ? (
        <div className="fixed inset-0 z-40" data-name="간편결제 선택 시트">
          <button
            type="button"
            aria-label="닫기"
            className="fixed inset-0 mx-auto w-full max-w-[390px] bg-black/60"
            onClick={() => setShowEasyPaySheet(false)}
          />
          <div className="fixed inset-x-0 bottom-0 mx-auto w-full max-w-[390px] rounded-t-[23.214px] bg-white px-[18.15px] pt-[20.81px] pb-[calc(28px+var(--safe-b))]">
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
                  onClick={() => {
                    setEasyPayProvider(p);
                    setShowEasyPaySheet(false);
                  }}
                  className={`flex h-[52.76px] items-center justify-center rounded-[4.221px] border-solid bg-white ${
                    easyPayProvider === p ? "border-[1.688px] border-[#5a1bd6]" : "border-[0.844px] border-[#d0d0d4]"
                  }`}
                >
                  <PayTile provider={p} />
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
