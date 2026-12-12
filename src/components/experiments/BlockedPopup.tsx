"use client";

/**
 * The one shared "차단 팝업" from the design doc (0.3): every button/tab/link
 * that isn't wired up for an experiment shows this same center alert instead
 * ("적절한 진입이 아닙니다." + 확인), and the screen behind it doesn't scroll
 * while it's open.
 */
export default function BlockedPopup({ open, onClose }: { open: boolean; onClose: () => void }) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center" data-name="Popup - 적절한 진입이 아닙니다">
      <div className="fixed inset-0 mx-auto w-full max-w-[390px] bg-black/20" />
      <div className="relative mx-[35.45px] w-[319.091px] rounded-[24px] bg-[#f2f2f2] px-[20px] py-[24px] text-center shadow-[0px_1px_4px_0px_rgba(0,0,0,0.14)]">
        <p className="whitespace-nowrap text-[16.039px] leading-[22.37px] text-[#111]">적절한 진입이 아닙니다.</p>
        <button
          type="button"
          onClick={onClose}
          className="mt-[20px] flex h-[47.273px] w-full items-center justify-center rounded-full bg-[#6519dc] text-[16.039px] font-medium text-white"
        >
          확인
        </button>
      </div>
    </div>
  );
}
