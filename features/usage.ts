import { auth } from "@clerk/nextjs/server";
import { sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";

// Rolling windows, in order: per-user minute/day, app-wide minute/day.
const defaults = {
  gemini: [3, 10, 5, 50],
  assemblyai: [1, 3, 3, 12],
  liveblocks: [10, 80, 30, 500],
} as const;
type Provider = keyof typeof defaults;
const suffixes = ["USER_MINUTE", "USER_DAY", "APP_MINUTE", "APP_DAY"];
const minute = 60_000;
const day = 1440 * minute;
const snapshot = z.object({
  revision: z.number().int().nonnegative(),
  now_ms: z.coerce.number().int().positive(),
  attempts: z.array(z.tuple([z.string(), z.number().int().positive()])),
});

export class UsageError extends Error {
  constructor(message: string, readonly status: number, readonly retry?: number) {
    super(message);
    this.name = "UsageError";
  }

  response(plain = false) {
    const headers = new Headers({ "Cache-Control": "private, no-store" });
    if (this.retry) headers.set("Retry-After", String(this.retry));
    const init = { status: this.status, headers };
    return plain ? new Response(this.message, init) : Response.json({ error: this.message }, init);
  }
}

function limits(provider: Provider) {
  return defaults[provider].map((fallback, i) => {
    const raw = process.env[provider.toUpperCase() + "_" + suffixes[i]];
    if (raw === undefined) return fallback;
    if (!/^\d+$/.test(raw) || Number(raw) > 2000) throw Error("Invalid usage limit");
    return Number(raw);
  });
}

async function read(provider: Provider) {
  const query = sql`SELECT revision, attempts,
    floor(extract(epoch FROM clock_timestamp()) * 1000)::bigint AS now_ms
    FROM api_budgets WHERE provider = ${provider}`;
  try {
    return (await db.execute(query)).rows[0];
  } catch (error) {
    // Existing installations can upgrade without running a full schema push.
    const cause = (error as { cause?: {code?: string} })?.cause ?? error;
    if ((cause as {code?: string})?.code !== "42P01") throw error;
    await db.execute(sql`CREATE TABLE IF NOT EXISTS api_budgets (
      provider text PRIMARY KEY, revision integer NOT NULL DEFAULT 0,
      attempts jsonb NOT NULL DEFAULT '[]'::jsonb)`);
    return undefined;
  }
}

// Reserve before contacting the provider. Failed and cancelled attempts still count.
// A revision mismatch means another invocation won the last slot. Recheck both limits.
export async function reserve(provider: Provider): Promise<UsageError | null> {
  try {
    const { userId } = await auth();
    if (!userId) return new UsageError("Sign in to continue.", 401);
    const caps = limits(provider);
    if (caps.includes(0)) return new UsageError("This service is disabled.", 503);
    for (let attempt = 0; attempt < 6; attempt++) {
      const row = await read(provider);
      if (!row) {
        await db.execute(sql`INSERT INTO api_budgets (provider) VALUES (${provider})
          ON CONFLICT (provider) DO NOTHING`);
        continue;
      }
      const { revision, now_ms: now, attempts } = snapshot.parse(row);
      const active = attempts.filter(([, time]) => time > now - day);
      const own = active.filter(([id]) => id === userId);
      let wait = 0;
      let shared = false;
      for (const [i, cap] of caps.entries()) {
        const entries = i < 2 ? own : active;
        const duration = i % 2 ? day : minute;
        const oldest = entries.at(-cap);
        if (!oldest) continue;
        const delay = oldest[1] + duration - now;
        if (delay > wait) {
          wait = delay;
          shared = i >= 2;
        }
      }
      if (wait > 0) {
        const seconds = Math.ceil(wait / 1000);
        const delay = seconds < 60 ? seconds + "s" : Math.ceil(seconds / 60) + " min";
        const scope = shared ? "ZSpace's shared" : "Your";
        return new UsageError(`${scope} ${provider === "gemini" ? "AI" : provider === "assemblyai" ? "voice" : "collaboration"} limit has been reached. Try again in ${delay}.`, 429, seconds);
      }
      active.push([userId, now]);
      const result = await db.execute(sql`UPDATE api_budgets
        SET attempts = ${JSON.stringify(active)}::jsonb, revision = revision + 1
        WHERE provider = ${provider} AND revision = ${revision} RETURNING revision`);
      if (result.rows.length) return null;
    }
  } catch {
    console.warn("Unable to verify API budget", provider);
  }
  return new UsageError("Usage check unavailable. Please retry shortly.", 503, 10);
}
