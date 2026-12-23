/** Keep upstream response bodies, request headers and user prompts out of logs and UI. */
export function generationError(error: unknown, feature: "assistant" | "builder" | "notes" | "whiteboard") {
  let current = error;
  let status: number | undefined;
  let reason = "";
  let timeout = false;
  let network = false;
  for (let depth = 0; depth < 5 && current && typeof current === "object"; depth++) {
    const e = current as Record<string, unknown>;
    if (e.name === "UsageError" && typeof e.message === "string") return e.message;
    const code = e.statusCode ?? e.status;
    if (typeof code === "number") status = code;
    const message = typeof e.message === "string" ? e.message : "";
    reason ||= message.match(/API_KEY_INVALID|API_KEY_SERVICE_BLOCKED|API_KEY_HTTP_REFERRER_BLOCKED|API_KEY_EXPIRED|API_KEY_IP_ADDRESS_BLOCKED|SERVICE_DISABLED|API key not valid|API key expired|reported as leaked/i)?.[0] ?? "";
    timeout ||= e.name === "TimeoutError" || e.name === "AbortError" || /timed out|timeout/i.test(message);
    network ||= /fetch failed|failed to fetch|ENOTFOUND|ECONNRESET/i.test(message);
    current = e.lastError ?? e.cause;
  }
  console.warn("Gemini generation failed", JSON.stringify({feature, status, reason, timeout, network}));
  if (reason === "SERVICE_DISABLED") return "The Gemini API is disabled for this project.";
  if (reason || status === 401 || status === 403) return "Gemini denied access. Check the server key, restrictions and project permissions.";
  if (status === 404) return "Gemini model unavailable for this project. Check GEMINI_MODEL.";
  if (status === 429) return "Gemini hit a rate or quota limit. Check this model’s limits and retry later.";
  if (timeout || status === 408 || status === 504) return "Gemini took too long to respond. Try a shorter prompt.";
  if (status === 400) return "Gemini rejected the request. Check the model and request format.";
  if (status && status >= 500) return "Gemini is temporarily unavailable. Try again later.";
  if (network) return "The server could not reach Gemini. Check its network connection.";
  return "Generation failed. Try a different prompt.";
}

export function generationModels(env: NodeJS.ProcessEnv) {
  const primary = env.GEMINI_MODEL?.trim() || "gemini-3.1-flash-lite";
  const fallback = env.GEMINI_FALLBACK_MODEL?.trim() ??
    (env.GEMINI_MODEL?.trim() ? "" : "gemini-3.5-flash-lite");
  return { primary, fallback: fallback === primary ? "" : fallback };
}

// Only retry a rejected provider request. Never restart a stream or a tool loop.
export async function withModelFallback<T>(
  models: ReturnType<typeof generationModels>,
  request: (model: string) => PromiseLike<T>,
  beforeFallback?: () => Promise<Error | null>,
) {
  try {
    return await request(models.primary);
  } catch (error) {
    const e = error as { statusCode?: number; status?: number } | null;
    const status = e?.statusCode ?? e?.status;
    if (!models.fallback || !status || ![404, 500, 502, 503, 504].includes(status)) throw error;
    console.warn(`Gemini returned HTTP ${status}. Trying the fallback model.`);
    const denial = await beforeFallback?.();
    if (denial) throw denial;
    return await request(models.fallback);
  }
}
