/* eslint-disable @next/next/no-img-element */

import Link from "next/link";

/**
 * Bottom tab bar ("Navigator" in Figma), shared across app screens.
 * Pinned to the bottom of the device viewport, outside the scroll area.
 */
export default function BottomNav() {
  return (
    <div
      className="relative min-h-[93.701px] w-[390px] pb-[var(--safe-b)]"
      data-node-id="8:64"
      data-name="Navigator"
    >
      <div className="absolute inset-0 w-[390px] bg-white" />
      <div className="absolute left-0 top-0 h-[0.844px] w-[390px] bg-[#e6e6e9]" />

      <div className="absolute left-[59.94px] top-[9.29px] h-[25.32px] w-[24.9px]">
        <img
          alt=""
          className="block size-full"
          src="/assets/home/vector9.svg"
        />
      </div>
      <div className="absolute left-[68.38px] top-[25.32px] h-[9.286px] w-[8.019px] rounded-t-[3.377px] bg-white" />
      <p className="absolute left-[72.18px] top-[38.51px] -translate-x-1/2 whitespace-nowrap text-[12.662px] text-[#222]">
        홈
      </p>

      <Link
        href="/movie-select"
        className="absolute left-[168.62px] top-[3.59px] block size-[51.916px] cursor-pointer"
        data-node-id="10:173"
        data-name="바로예매"
      >
        <img
          alt=""
          className="absolute inset-0 block size-full max-w-none"
          src="/assets/home/ellipse7.svg"
        />
        <div className="absolute left-1/2 top-[9.46px] -translate-x-1/2 whitespace-nowrap text-center text-[14.351px] font-bold leading-[16.039px] text-white">
          <p className="mb-0">바로</p>
          <p>예매</p>
        </div>
      </Link>

      <div className="absolute left-[309.38px] top-[21.95px] h-[14.35px] w-[16.88px]">
        <img
          alt=""
          className="block size-full"
          src="/assets/home/vector10.svg"
        />
      </div>
      <div className="absolute left-[309.38px] top-[14.35px] size-[6.753px]">
        <img alt="" className="block size-full" src="/assets/home/ellipse8.svg" />
      </div>
      <div className="absolute left-[314.45px] top-[12.24px] size-[6.753px]">
        <img alt="" className="block size-full" src="/assets/home/ellipse8.svg" />
      </div>
      <div className="absolute left-[319.51px] top-[14.35px] size-[6.753px]">
        <img alt="" className="block size-full" src="/assets/home/ellipse8.svg" />
      </div>
      <p className="absolute left-[317.4px] top-[38.51px] -translate-x-1/2 whitespace-nowrap text-[12.662px] text-[#222]">
        모바일오더
      </p>
    </div>
  );
}
