/**
 * 백엔드 연동 계획서.md 3절 — 참가자 번호/그룹 교대배정.
 * 실제 카운터+교대배정 로직은 apps-script/Code.gs 쪽(LockService로 동시
 * 요청에도 안전하게)에서 하고, 여기서는 그 웹앱에 요청만 넘긴다.
 */

import { NextResponse } from "next/server";
import { callAppsScript } from "@/lib/appsScript";

export async function POST() {
  try {
    const result = await callAppsScript<{ participantNo: number; group: string }>({
      type: "participant",
    });
    return NextResponse.json(result);
  } catch (err) {
    console.error("[api/participant]", err);
    return NextResponse.json({ error: "assignment_failed" }, { status: 500 });
  }
}
