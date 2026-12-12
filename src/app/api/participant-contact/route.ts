/**
 * 참가자 정보 설문에서 입력한 이메일/전화번호를 Participants 탭의 해당
 * 참가자 행(D열 "contact")에 덧써 넣는다. 참가자 번호는 session/page.tsx가
 * 세션 시작 시 이미 받아 둔 값을 그대로 쓴다.
 */

import { NextResponse } from "next/server";
import { callAppsScript } from "@/lib/appsScript";

export async function POST(req: Request) {
  try {
    const { participantNo, contact } = (await req.json()) as { participantNo: number; contact: string };
    await callAppsScript({ type: "update_contact", participantNo, contact });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[api/participant-contact]", err);
    return NextResponse.json({ error: "update_failed" }, { status: 500 });
  }
}
