/**
 * Server-only Google Sheets access for the experiment backend
 * (백엔드 연동 계획서.md). Authenticates as a service account via
 * google-auth-library's JWT client, then talks to the Sheets REST API
 * directly with fetch — no need for the full `googleapis` package just to
 * append/read a couple of tabs.
 *
 * Never import this from a client component: GOOGLE_PRIVATE_KEY must stay
 * server-only.
 */

import { JWT } from "google-auth-library";

const SHEETS_SCOPE = "https://www.googleapis.com/auth/spreadsheets";

function getEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set`);
  return value;
}

let client: JWT | null = null;

function getClient(): JWT {
  if (client) return client;
  const email = getEnv("GOOGLE_SERVICE_ACCOUNT_EMAIL");
  // Vercel env vars store literal "\n" inside the value; JWT needs real newlines.
  const key = getEnv("GOOGLE_PRIVATE_KEY").replace(/\\n/g, "\n");
  client = new JWT({ email, key, scopes: [SHEETS_SCOPE] });
  return client;
}

async function authHeader(): Promise<Record<string, string>> {
  const token = await getClient().getAccessToken();
  if (!token.token) throw new Error("Failed to obtain Google access token");
  return { Authorization: `Bearer ${token.token}` };
}

function sheetId(): string {
  return getEnv("GOOGLE_SHEET_ID");
}

/** Appends one or more rows to the end of `sheetName` (a tab name, e.g. "Events"). */
export async function appendRows(sheetName: string, rows: unknown[][]): Promise<void> {
  const headers = await authHeader();
  const range = encodeURIComponent(`${sheetName}!A1`);
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${sheetId()}/values/${range}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`;
  const res = await fetch(url, {
    method: "POST",
    headers: { ...headers, "Content-Type": "application/json" },
    body: JSON.stringify({ values: rows }),
  });
  if (!res.ok) {
    throw new Error(`Sheets append failed (${res.status}): ${await res.text()}`);
  }
}

/** Returns how many data rows `sheetName` currently has, by reading column A. */
export async function countRows(sheetName: string): Promise<number> {
  const headers = await authHeader();
  const range = encodeURIComponent(`${sheetName}!A:A`);
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${sheetId()}/values/${range}`;
  const res = await fetch(url, { headers });
  if (!res.ok) {
    throw new Error(`Sheets read failed (${res.status}): ${await res.text()}`);
  }
  const data = (await res.json()) as { values?: unknown[][] };
  const rows = data.values?.length ?? 0;
  // Row 1 is the header row, so subtract it when present.
  return Math.max(0, rows - 1);
}
