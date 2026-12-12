"use client";

/* eslint-disable @next/next/no-img-element */

import { useState } from "react";

import AppHeader from "@/components/phone/AppHeader";

const CATEGORY_TABS = ["전체", "기프트카드", "메가티켓", "팝콘/음료/굿즈", "포인트"] as const;
type CategoryTab = (typeof CATEGORY_TABS)[number];

type Product = {
  title: string;
  subtitle: string;
  price?: string;
  badge: "NEW" | "EVENT";
  from: string;
  to: string;
};

const PRODUCTS: Product[] = [
  { title: "메가박스 기프트카드 A", subtitle: "금액충전형", badge: "NEW", from: "#241052", to: "#6a2fd6" },
  { title: "메가박스 기프트카드 B", subtitle: "금액충전형", badge: "NEW", from: "#f2c230", to: "#e07a1d" },
  { title: "메가박스 기프트카드 C", subtitle: "금액충전형", badge: "NEW", from: "#2bd6c8", to: "#1d8fe0" },
  { title: "고레에다 히로카즈 감독전", subtitle: "전용 예매권", price: "20,000원", badge: "EVENT", from: "#2b2340", to: "#4a3a7a" },
];

/**
 * 스토어 탭 (per public/assets/screenshot/스토어 탭*.PNG) — a 2-column
 * product grid with category filter tabs. Practical flex/grid layout, not
 * literal Figma coordinates (no Figma source for this tab).
 */
export default function StoreScreen() {
  const [tab, setTab] = useState<CategoryTab>("전체");

  return (
    <div className="relative min-h-dvh w-[390px] bg-white pb-[calc(110px+var(--safe-b))]" data-name="Screen - 스토어">
      <AppHeader active="store" />

      {/* Banner */}
      <div className="relative mx-[18.15px] mt-[14px] h-[148px] overflow-hidden rounded-[10px] bg-gradient-to-br from-[#1b8fe0] to-[#0a3f94]">
        <p className="absolute left-[16px] top-[20px] whitespace-nowrap text-[14.351px] font-bold text-white">기프트카드</p>
        <p className="absolute left-[16px] top-[44px] whitespace-nowrap text-[18.994px] font-bold leading-[26px] text-white">
          소중한 사람에게
          <br />
          선물하세요!
        </p>
      </div>

      {/* Category tabs */}
      <div className="mt-[18px] flex gap-[22px] overflow-x-auto px-[18.15px] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {CATEGORY_TABS.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`shrink-0 whitespace-nowrap pb-[10px] text-[15.195px] ${
              tab === t ? "border-b-[2px] border-[#111] font-bold text-[#111]" : "text-[#9a9aa0]"
            }`}
          >
            {t}
          </button>
        ))}
      </div>
      <div className="h-[0.844px] w-full bg-[#e6e6e9]" />

      {/* Product grid */}
      <div className="mt-[16px] grid grid-cols-2 gap-x-[16px] gap-y-[24px] px-[18.15px]">
        {PRODUCTS.map((p) => (
          <button key={p.title} type="button" className="block text-left" data-name={p.title}>
            <div className="relative flex h-[128px] w-full items-center justify-center rounded-[8px] bg-[#f4f4f6]">
              <span
                className={`absolute left-[10px] top-[10px] rounded-[4px] px-[8px] py-[3px] text-[10.13px] font-bold text-white ${
                  p.badge === "NEW" ? "bg-[#1dc9c9]" : "bg-[#6519dc]"
                }`}
              >
                {p.badge}
              </span>
              <div
                className="h-[74px] w-[90%] rounded-[4px]"
                style={{ backgroundImage: `linear-gradient(135deg, ${p.from}, ${p.to})` }}
              />
            </div>
            <p className="mt-[10px] whitespace-nowrap text-[13.506px] text-[#111]">{p.title}</p>
            <p className="mt-[2px] whitespace-nowrap text-[13.506px] font-bold text-[#111]">
              {p.price ?? p.subtitle}
            </p>
          </button>
        ))}
      </div>
    </div>
  );
}
