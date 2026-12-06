/* eslint-disable @next/next/no-img-element */

import Link from "next/link";

import StatusBar from "@/components/phone/StatusBar";

const asset = (name: string) => `/assets/home/${name}.svg`;

const LOGO_LETTERS = ["M", "E", "G", "A", "B", "O", "X"];

type Tab = "home" | "event" | "store";

const TABS: { key: Tab; label: string; href: string }[] = [
  { key: "home", label: "홈", href: "/" },
  { key: "event", label: "이벤트", href: "/event" },
  { key: "store", label: "스토어", href: "/store" },
];

/**
 * Shared chrome at the top of every top-level tab screen (Figma nodes
 * 10:2's header region, reused identically on the 이벤트/스토어 tabs per
 * the app screenshots): status bar, MEGABOX wordmark, and the
 * 홈/이벤트/스토어/선호극장 tab row. `active` highlights the current tab;
 * the first three are real routes, "선호극장" has no destination screen
 * yet so it stays a static label.
 */
export default function AppHeader({ active, time = "11:33" }: { active: Tab; time?: string }) {
  return (
    <div className="relative h-[147.73px] w-[390px] shrink-0 bg-white" data-name="Header">
      <StatusBar time={time} />

      {/* MEGABOX logo */}
      {LOGO_LETTERS.map((letter, i) => (
        <div
          key={letter + i}
          className="absolute top-[63.31px] h-[23.214px] w-[15.195px] rounded-[2.11px] border-[0.844px] border-solid border-[#b9a4f2] bg-[#5a12d4]"
          style={{ left: 30.81 + i * 17.18 }}
        >
          <p className="absolute left-1/2 top-[1.82px] -translate-x-1/2 whitespace-nowrap text-center text-[16.883px] font-bold text-white">
            {letter}
          </p>
        </div>
      ))}

      <div className="absolute left-[9.71px] top-[73.02px] size-[14.351px]">
        <div className="absolute inset-[0_6.7%]">
          <img alt="" className="block size-full max-w-none" src={asset("star")} />
        </div>
      </div>
      <div className="absolute left-[152.79px] top-[81.46px] size-[16.883px]">
        <div className="absolute inset-[0_6.7%]">
          <img alt="" className="block size-full max-w-none" src={asset("star1")} />
        </div>
      </div>
      <div className="absolute left-[148.99px] top-[57.82px] size-[9.286px]">
        <div className="absolute inset-[0_6.7%]">
          <img alt="" className="block size-full max-w-none" src={asset("star2")} />
        </div>
      </div>

      {/* Ticket icon (menu) */}
      <div className="absolute left-[306.43px] top-[66.69px] h-[16.883px] w-[23.636px] rounded-[2.532px] border-[1.435px] border-solid border-[#111]" />
      <div className="absolute left-[314.03px] top-[72.6px] h-[5.06px] w-0">
        <div className="absolute inset-[-12.51%_-0.63px]">
          <img alt="" className="block size-full max-w-none" src={asset("vector3")} />
        </div>
      </div>
      <div className="absolute left-[318.67px] top-[72.6px] h-[5.06px] w-0">
        <div className="absolute inset-[-12.51%_-0.63px]">
          <img alt="" className="block size-full max-w-none" src={asset("vector3")} />
        </div>
      </div>
      <div className="absolute left-[323.31px] top-[72.6px] h-[5.06px] w-0">
        <div className="absolute inset-[-12.51%_-0.63px]">
          <img alt="" className="block size-full max-w-none" src={asset("vector3")} />
        </div>
      </div>
      <div className="absolute left-[349.48px] top-[67.53px] h-0 w-[21.1px]">
        <div className="absolute inset-[-0.72px_-3.4%]">
          <img alt="" className="block size-full max-w-none" src={asset("vector4")} />
        </div>
      </div>
      <div className="absolute left-[349.48px] top-[74.71px] h-0 w-[21.1px]">
        <div className="absolute inset-[-0.72px_-3.4%]">
          <img alt="" className="block size-full max-w-none" src={asset("vector4")} />
        </div>
      </div>
      <div className="absolute left-[349.48px] top-[82.31px] h-0 w-[21.1px]">
        <div className="absolute inset-[-0.72px_-3.4%]">
          <img alt="" className="block size-full max-w-none" src={asset("vector4")} />
        </div>
      </div>
      <div className="absolute left-[370.58px] top-[59.51px] size-[5.065px]">
        <img alt="" className="absolute inset-0 block size-full" src={asset("ellipse1")} />
      </div>

      {/* Tab row */}
      <div className="absolute left-[18.15px] top-[109px] flex items-center gap-[15px]">
        {TABS.map((tab) => (
          <Link
            key={tab.key}
            href={tab.href}
            className={`whitespace-nowrap text-[16.039px] ${
              active === tab.key ? "font-bold text-[#111]" : "font-medium text-[#8e8e93]"
            }`}
          >
            {tab.label}
          </Link>
        ))}
        <span className="whitespace-nowrap text-[16.039px] font-medium text-[#8e8e93]">
          김*윤님의선호극장
        </span>
      </div>
      <div className="absolute left-0 top-[146.88px] h-[0.844px] w-[390px] bg-[#e6e6e9]" />
    </div>
  );
}
