/**
 * 백엔드 연동 계획서.md 3절 — 실험 이벤트 적재.
 * 클라이언트가 experimentLog.ts에서 배치로 보낸 LogEvent[]를 받아
 * `Events` 탭에 한 행씩 추가한다. 공통 필드는 각자 컬럼으로, 나머지(이벤트
 * 마다 달라지는 detail)는 detail_json 컬럼 하나에 몰아넣는다.
 */

import { NextResponse } from "next/server";
import { callAppsScript } from "@/lib/appsScript";
import type { LogEvent } from "@/lib/experimentLog";

const KNOWN_KEYS = new Set([
  "participantId",
  "participantNo",
  "group",
  "experiment",
  "version",
  "versionOrder",
  "dataset",
  "taskId",
  "viewport",
  "event",
  "t_ms",
  "ts",
]);

function toRow(entry: LogEvent): unknown[] {
  const detail: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(entry)) {
    if (!KNOWN_KEYS.has(key)) detail[key] = value;
  }
  return [
    entry.ts,
    entry.participantNo ?? "",
    entry.group ?? "",
    entry.experiment,
    entry.version,
    entry.versionOrder ?? "",
    entry.dataset ?? "",
    entry.taskId ?? "",
    entry.event,
    entry.t_ms,
    entry.viewport ?? "",
    JSON.stringify(detail),
  ];
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as LogEvent[];
    if (!Array.isArray(body) || body.length === 0) {
      return NextResponse.json({ ok: true, written: 0 });
    }
    await callAppsScript({ type: "append", sheet: "Events", rows: body.map(toRow) });
    return NextResponse.json({ ok: true, written: body.length });
  } catch (err) {
    console.error("[api/log]", err);
    return NextResponse.json({ error: "log_failed" }, { status: 500 });
  }
}
