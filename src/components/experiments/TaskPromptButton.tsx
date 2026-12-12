"use client";

import { useState, type ReactNode } from "react";

/**
 * 실험 화면이 메인 플로우 화면과 완전히 같아 보이도록, 과제 문구를 화면에
 * 끼워 넣는 배너 대신 작은 버튼 하나로 대체한다 — 탭하면 과제 안내를 다시
 * 보여주고, 그 외에는 화면에 아무 영향도 주지 않는다.
 *
 * variant:
 * - "floating" (기본): 화면 위에 떠 있는 둥근 버튼. 헤더가 없는 화면(좌석
 *   선택·결제 등)에서 쓴다.
 * - "headerInline": 메인 플로우 헤더의 "닫기"(X) 자리에 절대 위치로 끼워
 *   넣는 용도(MovieSelectScreen처럼 헤더 요소들이 absolute로 배치된
 *   화면). 실험에서는 그 X가 실제로 화면을 닫지 않으므로(막힌 클릭
 *   처리), 같은 자리에 과제 버튼을 대신 둔다.
 * - "headerFlex": 헤더가 flex 레이아웃으로 짜여 있는 화면(실험 2의 회차
 *   목록 헤더 등)에서, X 버튼 자리에 자연스럽게 끼워 넣는 용도 — 위치를
 *   직접 지정하지 않고 부모의 flex 정렬을 그대로 따른다.
 *
 * 두 헤더용 variant 모두 헤더 배경(보라색)과 겹치므로 꽉 찬 보라색 버튼
 * 대신 테두리만 있는 작은 스타일을 쓰고, 그림자는 넣지 않는다.
 */
/** 모든 "과제 안내" 다이얼로그(최초 시작 팝업 + 이 버튼의 다시보기 팝업)가 공유하는 안내 문구. */
export const TASK_PROMPT_SUBTITLE =
  "과제를 꼼꼼히 확인해주세요. 또한 우측 상단의 과제 다시보기 버튼을 눌러 과제를 다시 확인할 수 있으니 참고해주세요.";

export default function TaskPromptButton({
  prompt,
  variant = "floating",
  onOpen,
  onClose,
}: {
  prompt: ReactNode;
  variant?: "floating" | "headerInline" | "headerFlex";
  /** 다이얼로그가 열리고 닫힐 때 호출 — 과제 확인 중에는 시간 측정을 멈추도록 실험 쪽에서 쓴다. */
  onOpen?: () => void;
  onClose?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const openDialog = () => {
    setOpen(true);
    onOpen?.();
  };
  const closeDialog = () => {
    setOpen(false);
    onClose?.();
  };

  const headerButtonClassName =
    "flex h-[24px] items-center rounded-full border border-white/70 px-[10px] text-[11px] font-bold whitespace-nowrap text-white";

  return (
    <>
      {variant === "floating" ? (
        <div className="pointer-events-none fixed inset-x-0 top-[68px] z-20 mx-auto flex w-full max-w-[390px] justify-end px-[16px]">
          <button
            type="button"
            onClick={openDialog}
            className="pointer-events-auto flex h-[36px] items-center gap-[6px] rounded-full bg-[#6519dc] px-[14px] text-[12.5px] font-bold text-white shadow-[0px_2px_8px_0px_rgba(0,0,0,0.25)]"
          >
            과제 다시보기
          </button>
        </div>
      ) : variant === "headerInline" ? (
        <button type="button" onClick={openDialog} className={`absolute right-[18.15px] top-[14px] ${headerButtonClassName}`}>
          과제 다시보기
        </button>
      ) : (
        <button type="button" onClick={openDialog} className={headerButtonClassName}>
          과제 다시보기
        </button>
      )}

      {open ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center" data-name="과제 다시보기 팝업">
          <button
            type="button"
            aria-label="닫기"
            className="fixed inset-0 mx-auto w-full max-w-[390px] bg-black/60"
            onClick={closeDialog}
          />
          <div className="relative mx-[28px] w-[334px] rounded-[20px] bg-white px-[24px] py-[28px] text-center">
            <p className="text-[16.039px] font-bold text-[#111]">과제 안내</p>
            <p className="mt-[8px] text-[11px] leading-[16px] text-[#999]">{TASK_PROMPT_SUBTITLE}</p>
            <p className="mt-[14px] text-[13.5px] leading-[21px] text-[#333]">{prompt}</p>
            <button
              type="button"
              onClick={closeDialog}
              className="mt-[22px] flex h-[49px] w-full items-center justify-center rounded-full bg-[#6519dc] text-[16.039px] font-bold text-white"
            >
              확인
            </button>
          </div>
        </div>
      ) : null}
    </>
  );
}
