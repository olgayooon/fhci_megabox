"use client";

/* eslint-disable @next/next/no-img-element */

import { useState } from "react";

import AppHeader from "@/components/phone/AppHeader";

const CATEGORY_TABS = ["전체", "메가Pick", "영화", "극장", "제휴/할인", "시사회"] as const;
type CategoryTab = (typeof CATEGORY_TABS)[number];

type EventItem = {
  title: string;
  period: string;
  from: string;
  to: string;
};

const EVENTS: EventItem[] = [
  { title: "<완벽한 초대> 오리지널 슬라이드 No.31", period: "2026.12.09 ~ 2026.12.22", from: "#d8c9a3", to: "#8a7550" },
  { title: "<둔: 파트3> 피날레 얼리버드 이벤트", period: "2026.12.16 ~ 2026.12.16", from: "#f0b64e", to: "#8a3f8c" },
  { title: "고레에다 히로카즈 감독전", period: "2026.12.09 ~ 2026.12.15", from: "#dfe5df", to: "#9fa89f" },
  { title: "<둔: 파트 2> 돌비 포스터 증정", period: "2026.12.09 ~ 2026.12.15", from: "#6a1fd6", to: "#d6246b" },
];

/**
 * 이벤트 탭 (per the app screenshots in public/assets/screenshot/이벤트
 * 탭*.PNG) — a filterable list of promotional events. Built as a practical
 * flex layout rather than literal Figma coordinates, since there's no
 * Figma source for this tab, only reference screenshots.
 */
export default function EventScreen() {
  const [tab, setTab] = useState<CategoryTab>("전체");

  return (
    <div className="relative min-h-dvh w-[390px] bg-white pb-[calc(110px+var(--safe-b))]" data-name="Screen - 이벤트">
      <AppHeader active="event" />

      {/* Category tabs */}
      <div className="flex gap-[22px] overflow-x-auto px-[18.15px] pt-[14px] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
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

      {/* Search box */}
      <div className="mx-[18.15px] mt-[14px] flex h-[42px] items-center justify-between rounded-[8px] border-[0.844px] border-solid border-[#d5d5d8] px-[14px]">
        <span className="whitespace-nowrap text-[13.506px] text-[#b0b0b5]">검색어를 입력해주세요.</span>
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className="shrink-0">
          <circle cx="7" cy="7" r="5.5" stroke="#b0b0b5" strokeWidth="1.5" />
          <path d="M11.5 11.5 L15 15" stroke="#b0b0b5" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      </div>

      {/* Event list */}
      <div className="mt-[16px] flex flex-col gap-[22px] px-[18.15px]">
        {EVENTS.map((item) => (
          <button key={item.title} type="button" className="block text-left" data-name={item.title}>
            <div
              className="h-[148px] w-full rounded-[10px]"
              style={{ backgroundImage: `linear-gradient(135deg, ${item.from}, ${item.to})` }}
            />
            <p className="mt-[10px] whitespace-nowrap text-[14.351px] font-bold text-[#111]">{item.title}</p>
            <p className="mt-[4px] whitespace-nowrap text-[12.24px] text-[#9a9aa0]">{item.period}</p>
          </button>
        ))}
      </div>
    </div>
  );
}
