/**
 * Event logger for the A/B experiments, per the design doc's "공통 로깅
 * 규칙" (0.5) and the seat-grid experiment's AI guide (section 6): every
 * event gets participant/condition/task context plus a timestamp, logged
 * to the console, appended to localStorage, and also batched out to
 * POST /api/log (백엔드 연동 계획서.md) so a session's full event list
 * survives even if the participant's device is never seen again.
 *
 * The console/localStorage copy stays as a safety net — if the network
 * call fails (or the backend isn't configured), nothing about this
 * session's own logging breaks.
 */

const STORAGE_KEY = "megabox_exp_log";
const FLUSH_DELAY_MS = 2000;

let pendingEvents: LogEvent[] = [];
let flushTimer: ReturnType<typeof setTimeout> | null = null;

function sendToServer(events: LogEvent[], useBeacon: boolean) {
  if (events.length === 0) return;
  if (useBeacon && typeof navigator !== "undefined" && navigator.sendBeacon) {
    const blob = new Blob([JSON.stringify(events)], { type: "application/json" });
    navigator.sendBeacon("/api/log", blob);
    return;
  }
  fetch("/api/log", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(events),
    keepalive: true,
  }).catch(() => {
    // Best-effort — console/localStorage copy already has this event.
  });
}

function scheduleFlush() {
  if (flushTimer) return;
  flushTimer = setTimeout(() => {
    flushTimer = null;
    const batch = pendingEvents;
    pendingEvents = [];
    sendToServer(batch, false);
  }, FLUSH_DELAY_MS);
}

if (typeof window !== "undefined") {
  window.addEventListener("pagehide", () => {
    if (flushTimer) {
      clearTimeout(flushTimer);
      flushTimer = null;
    }
    sendToServer(pendingEvents, true);
    pendingEvents = [];
  });
}

export type ExperimentContext = {
  participantId?: string;
  participantNo?: number;
  group?: string;
  experiment: string;
  version: string; // "A" | "B"
  versionOrder?: 1 | 2; // 1st or 2nd version this participant performed, per 설계서 0.4
  dataset?: string; // "X" | "Y"
  taskId?: string;
  viewport?: string; // "<width>x<height>", per 설계서 0.1 반응형 기준
};

export type LogEvent = ExperimentContext & {
  event: string;
  t_ms: number; // ms since this task's task_start (0 if not started yet)
  ts: string; // ISO wall-clock time
  [key: string]: unknown;
};

function readAll(): LogEvent[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "[]") as LogEvent[];
  } catch {
    return [];
  }
}

function writeAll(events: LogEvent[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(events));
  } catch {
    // localStorage full/unavailable — logging is best-effort only.
  }
}

export function logEvent(ctx: ExperimentContext, event: string, t_ms: number, detail?: Record<string, unknown>) {
  const entry: LogEvent = { ...ctx, event, t_ms, ts: new Date().toISOString(), ...detail };
  console.log("[exp]", entry);
  writeAll([...readAll(), entry]);
  pendingEvents.push(entry);
  scheduleFlush();
}

export function readExperimentLog(): LogEvent[] {
  return readAll();
}

export function clearExperimentLog() {
  writeAll([]);
}

export function downloadExperimentLog() {
  const events = readAll();
  const blob = new Blob([JSON.stringify(events, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `megabox_exp_log_${Date.now()}.json`;
  a.click();
  URL.revokeObjectURL(url);
}
