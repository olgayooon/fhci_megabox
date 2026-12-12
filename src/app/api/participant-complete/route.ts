/**
 * 마무리 설문까지 끝내고 session_complete가 찍히는 순간, Participants 탭의
 * 해당 참가자 행(E열 "completed_at")에 완료 시각을 덧써 넣는다 — 그 행은
 * 첫 화면에 들어오기만 해도 이미 생기므로, 이 열이 비어 있으면 중간 이탈,
 * 채워져 있으면 끝까지 완료한 참가자로 구분할 수 있다.
 */

import { NextResponse } from "next/server";
import { callAppsScript } from "@/lib/appsScript";

export async function POST(req: Request) {
  try {
    const { participantNo } = (await req.json()) as { participantNo: number };
    await callAppsScript({ type: "mark_complete", participantNo });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[api/participant-complete]", err);
    return NextResponse.json({ error: "update_failed" }, { status: 500 });
  }
}
