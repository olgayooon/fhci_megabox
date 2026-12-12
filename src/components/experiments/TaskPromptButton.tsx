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
export default function TaskPromptButton({
  prompt,
  variant = "floating",
}: {
  prompt: ReactNode;
  variant?: "floating" | "headerInline" | "headerFlex";
}) {
  const [open, setOpen] = useState(false);

  const headerButtonClassName =
    "flex h-[24px] items-center rounded-full border border-white/70 px-[10px] text-[11px] font-bold whitespace-nowrap text-white";

  return (
    <>
      {variant === "floating" ? (
        <div className="pointer-events-none fixed inset-x-0 top-[115px] z-20 mx-auto flex w-full max-w-[390px] justify-end px-[16px]">
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="pointer-events-auto flex h-[36px] items-center gap-[6px] rounded-full bg-[#6519dc] px-[14px] text-[12.5px] font-bold text-white shadow-[0px_2px_8px_0px_rgba(0,0,0,0.25)]"
          >
            과제 다시보기
          </button>
        </div>
      ) : variant === "headerInline" ? (
        <button type="button" onClick={() => setOpen(true)} className={`absolute right-[18.15px] top-[61px] ${headerButtonClassName}`}>
          과제 다시보기
        </button>
      ) : (
        <button type="button" onClick={() => setOpen(true)} className={headerButtonClassName}>
          과제 다시보기
        </button>
      )}

      {open ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center" data-name="과제 다시보기 팝업">
          <button
            type="button"
            aria-label="닫기"
            className="fixed inset-0 mx-auto w-full max-w-[390px] bg-black/60"
            onClick={() => setOpen(false)}
          />
          <div className="relative mx-[28px] w-[334px] rounded-[20px] bg-white px-[24px] py-[28px] text-center">
            <p className="text-[16.039px] font-bold text-[#111]">과제 안내</p>
            <p className="mt-[14px] text-left text-[13.5px] leading-[21px] text-[#333]">{prompt}</p>
            <button
              type="button"
              onClick={() => setOpen(false)}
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
