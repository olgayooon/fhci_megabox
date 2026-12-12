/**
 * Server-only call into the Apps Script web app (apps-script/Code.gs) that
 * reads/writes the experiment Google Sheet directly — replaces the earlier
 * Google Cloud service-account + Sheets REST API approach, which needed a
 * GCP project (and sometimes a billing account to create one). A sheet's
 * own Apps Script needs neither: it runs as the sheet owner's regular
 * Google account, no Cloud Console involved.
 */

function scriptUrl(): string {
  const value = process.env.APPS_SCRIPT_URL;
  if (!value) throw new Error("APPS_SCRIPT_URL is not set");
  return value;
}

export async function callAppsScript<T>(body: Record<string, unknown>): Promise<T> {
  const res = await fetch(scriptUrl(), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    throw new Error(`Apps Script call failed (${res.status}): ${await res.text()}`);
  }
  return (await res.json()) as T;
}
