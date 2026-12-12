"use client";

import { useState, type ReactNode } from "react";

/**
 * 실험 화면이 메인 플로우 화면과 완전히 같아 보이도록, 과제 문구를 화면에
 * 끼워 넣는 배너 대신 떠 있는 작은 버튼 하나로 대체한다 — 탭하면 과제
 * 안내를 다시 보여주고, 그 외에는 화면에 아무 영향도 주지 않는다.
 */
export default function TaskPromptButton({ prompt }: { prompt: ReactNode }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <div className="pointer-events-none fixed inset-x-0 top-[115px] z-20 mx-auto flex w-full max-w-[390px] justify-end px-[16px]">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="pointer-events-auto flex h-[36px] items-center gap-[6px] rounded-full bg-[#6519dc] px-[14px] text-[12.5px] font-bold text-white shadow-[0px_2px_8px_0px_rgba(0,0,0,0.25)]"
        >
          과제 다시보기
        </button>
      </div>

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
