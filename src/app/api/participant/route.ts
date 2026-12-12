/**
 * 백엔드 연동 계획서.md 3절 — 참가자 번호/그룹 교대배정.
 * `Participants` 탭의 현재 행 수를 세어 다음 participant_no를 매기고,
 * 홀수면 그룹1·짝수면 그룹2로 교대 배정한 뒤 그 배정을 한 행 기록한다.
 */

import { NextResponse } from "next/server";
import { appendRows, countRows } from "@/lib/googleSheets";

export async function POST() {
  try {
    const existing = await countRows("Participants");
    const participantNo = existing + 1;
    const group = participantNo % 2 === 1 ? "1" : "2";

    await appendRows("Participants", [[participantNo, group, new Date().toISOString()]]);

    return NextResponse.json({ participantNo, group });
  } catch (err) {
    console.error("[api/participant]", err);
    return NextResponse.json({ error: "assignment_failed" }, { status: 500 });
  }
}
