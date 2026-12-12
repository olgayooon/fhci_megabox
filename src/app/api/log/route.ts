/**
 * 백엔드 연동 계획서.md 3절 — 실험 이벤트 적재.
 * 클라이언트가 experimentLog.ts에서 배치로 보낸 LogEvent[]를 받아
 * `Events` 탭에 한 행씩 추가한다. 공통 필드는 각자 컬럼으로, 그중에서도
 * 자주 보는 성공/실패(outcome)와 완료 시간(task_time_ms)은 detail_json을
 * 열어보지 않아도 되도록 전용 컬럼으로 따로 뺀다. 나머지(이벤트마다
 * 달라지는 detail)만 detail_json 컬럼 하나에 몰아넣는다.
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

/** 자주 보는 성공/실패 결과를 detail_json 속 JSON을 열어보지 않고도 시트에서 바로 읽을 수 있게 뽑아낸다. */
function deriveOutcome(entry: LogEvent, detail: Record<string, unknown>): string {
  if (typeof detail.result === "string") return detail.result;
  if (typeof detail.correct === "boolean") return detail.correct ? "correct" : "wrong";
  if (entry.event === "submit_correct") return "correct";
  if (entry.event === "submit_wrong" || entry.event === "wrong_submit") return "wrong";
  return "";
}

function toRow(entry: LogEvent): unknown[] {
  const detail: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(entry)) {
    if (!KNOWN_KEYS.has(key)) detail[key] = value;
  }
  const outcome = deriveOutcome(entry, detail);
  const taskTimeMs = typeof detail.task_time_ms === "number" ? detail.task_time_ms : "";
  // 전용 컬럼으로 뺀 필드는 detail_json에서 중복되지 않게 지운다.
  delete detail.result;
  delete detail.correct;
  delete detail.task_time_ms;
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
    outcome,
    taskTimeMs,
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
