import { createSign } from "node:crypto";
import { readFileSync } from "node:fs";
import type { Driver, Job } from "@prisma/client";
import { prisma } from "@/lib/prisma";

/*
 * Push notifications to the driver app through Firebase Cloud Messaging (HTTP v1).
 * Needs a Firebase service-account key on the server:
 *   FIREBASE_SERVICE_ACCOUNT_FILE=/root/firebase-sa.json   (path to the JSON key), or
 *   FIREBASE_SERVICE_ACCOUNT='{"project_id":...}'           (the JSON itself)
 * Without it, sending is skipped; the app still finds new jobs by polling.
 */

type ServiceAccount = { project_id: string; client_email: string; private_key: string };

let account: ServiceAccount | null | undefined;
function serviceAccount(): ServiceAccount | null {
  if (account !== undefined) return account;
  try {
    const raw = process.env.FIREBASE_SERVICE_ACCOUNT_FILE
      ? readFileSync(process.env.FIREBASE_SERVICE_ACCOUNT_FILE, "utf8")
      : process.env.FIREBASE_SERVICE_ACCOUNT;
    const sa = raw ? (JSON.parse(raw) as ServiceAccount) : null;
    account = sa?.project_id && sa.client_email && sa.private_key ? sa : null;
  } catch (e) {
    console.error("[push] cannot read Firebase service account:", e);
    account = null;
  }
  return account;
}

const b64url = (v: string | Buffer) => Buffer.from(v).toString("base64url");

let cached: { token: string; exp: number } | null = null;
async function accessToken(sa: ServiceAccount): Promise<string> {
  if (cached && cached.exp > Date.now() + 60_000) return cached.token;
  const now = Math.floor(Date.now() / 1000);
  const head = b64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claims = b64url(
    JSON.stringify({
      iss: sa.client_email,
      scope: "https://www.googleapis.com/auth/firebase.messaging",
      aud: "https://oauth2.googleapis.com/token",
      iat: now,
      exp: now + 3600,
    }),
  );
  const signature = createSign("RSA-SHA256").update(`${head}.${claims}`).sign(sa.private_key);
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: `${head}.${claims}.${b64url(signature)}`,
    }),
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error(`oauth ${res.status}: ${await res.text()}`);
  const j = (await res.json()) as { access_token: string; expires_in: number };
  cached = { token: j.access_token, exp: Date.now() + j.expires_in * 1000 };
  return j.access_token;
}

/** Sends a data-only, high-priority message (the app builds the notification itself). Returns false if not sent. */
async function sendData(driverId: string, token: string, data: Record<string, string>): Promise<boolean> {
  const sa = serviceAccount();
  if (!sa) return false;
  const res = await fetch(`https://fcm.googleapis.com/v1/projects/${sa.project_id}/messages:send`, {
    method: "POST",
    headers: { Authorization: `Bearer ${await accessToken(sa)}`, "Content-Type": "application/json" },
    body: JSON.stringify({ message: { token, data, android: { priority: "high", ttl: "86400s" } } }),
    signal: AbortSignal.timeout(8000),
  });
  if (res.ok) return true;
  const text = await res.text();
  // App uninstalled / token rotated: forget it so we stop trying.
  if (res.status === 404 || text.includes("UNREGISTERED")) {
    await prisma.driver.updateMany({ where: { id: driverId, pushToken: token }, data: { pushToken: null } });
  }
  console.error(`[push] FCM ${res.status}: ${text.slice(0, 300)}`);
  return false;
}

export async function notifyDriverNewJob(driver: Pick<Driver, "id" | "pushToken">, job: Job): Promise<void> {
  if (!driver.pushToken) {
    console.warn(`[push] job ${job.jobNo}: driver ${driver.id} has no push token (app not registered yet)`);
    return;
  }
  try {
    await sendData(driver.id, driver.pushToken, {
      type: "new_job",
      jobId: job.id,
      jobNo: job.jobNo,
      origin: job.origin,
      destination: job.destination,
      plannedStart: job.plannedStart?.toISOString() ?? "",
    }).then((sent) => console.log(`[push] job ${job.jobNo} -> driver ${driver.id}: ${sent ? "sent" : "not sent"}`));
  } catch (e) {
    console.error("[push] new job notification failed:", e);
  }
}
