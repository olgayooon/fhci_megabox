"use client";

/**
 * 예매안내 바텀시트 — 회차를 고른 뒤, 인원선택보다 먼저 뜨는 주차 안내.
 * 메가박스 실제 앱 동작(및 설계서 2.2 Sample A)을 기본 플로우에도 반영한
 * 것으로, 극장명만 선택한 극장에 맞춰 바뀐다. [확인]으로만 닫힌다.
 */
export default function BookingGuideSheet({ theaterName, onConfirm }: { theaterName: string; onConfirm: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center" data-name="예매안내 바텀시트">
      <div className="fixed inset-0 mx-auto w-full max-w-[390px] bg-black/50" />
      <div className="relative mx-auto w-full max-w-[390px] rounded-t-[20px] bg-white px-[20px] pt-[22px] pb-[calc(26px+var(--safe-b))] text-left">
        <p className="text-[16.039px] font-bold text-[#111]">예매안내</p>
        <p className="mt-[10px] text-[14.351px] font-bold text-[#111]">{theaterName}</p>
        <p className="mt-[8px] text-[13px] leading-[19px] text-[#444]">
          주말 및 공휴일은 주차장이 혼잡할 수 있으니, 가급적 대중교통 이용 부탁드립니다.
        </p>
        <p className="mt-[12px] text-[12.5px] leading-[19px] text-[#666]">
          &lt;메가박스 {theaterName} 주차안내&gt;
          <br />
          - 건물 내 주차장 이용 가능
          <br />
          - 영화 런닝타임에 관계없이 최대 3시간 무료 주차 가능 (초과시 10분당 500원)
          <br />- 주차 미등록으로 인하여 발생한 요금의 경우, {theaterName}점에서 보상 불가하니 주차장 이용시 유의하여 주시기 바랍니다.
        </p>
        <button
          type="button"
          onClick={onConfirm}
          className="mt-[20px] flex h-[49px] w-full items-center justify-center rounded-full bg-[#6519dc] text-[16.039px] font-bold text-white"
        >
          확인
        </button>
      </div>
    </div>
  );
}
