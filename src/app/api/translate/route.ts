import { NextResponse } from "next/server";
import { checkRateLimit, getClientIp, isJsonRequest, str } from "@/lib/rateLimit";

const MAX_CACHE_ENTRIES = 2000;
const MAX_TEXTS = 20; // must match BATCH_MAX in src/lib/translateClient.ts
const MAX_TEXT_CHARS = 2500;
const UPSTREAM_CONCURRENCY = 4;
const memoryCache = new Map<string, string>();
const SUPPORTED_LANGS = new Set(["pt", "en", "fr", "es", "de"]);

function cacheSet(key: string, value: string): void {
  if (memoryCache.size >= MAX_CACHE_ENTRIES) {
    const oldest = memoryCache.keys().next().value;
    if (oldest !== undefined) memoryCache.delete(oldest);
  }
  memoryCache.set(key, value);
}

/** Translated text, or "" on failure (failures are not cached, so they are retried later). */
async function translateOne(text: string, targetLang: string): Promise<string> {
  if (!text) return "";
  const cacheKey = `${targetLang}:${text}`;
  const cached = memoryCache.get(cacheKey);
  if (cached) return cached;

  try {
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${targetLang}&dt=t&q=${encodeURIComponent(
      text
    )}`;
    const res = await fetch(url, {
      headers: { "User-Agent": "Mozilla/5.0 (compatible; EVRS_Translator/1.0)" },
      next: { revalidate: 86400 },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) {
      console.warn("[translate] Upstream HTTP", res.status);
      return "";
    }
    const data = await res.json();
    const result = Array.isArray(data?.[0])
      ? data[0].map((part: unknown[]) => (typeof part?.[0] === "string" ? part[0] : "")).join("")
      : "";
    if (result) cacheSet(cacheKey, result);
    return result;
  } catch (err) {
    console.warn("[translate] Upstream failed:", err);
    return "";
  }
}

/** Runs translateOne over all texts with a small concurrency cap, keeping input order. */
async function translateAll(texts: string[], targetLang: string): Promise<string[]> {
  const out = new Array<string>(texts.length).fill("");
  let next = 0;
  const worker = async () => {
    while (next < texts.length) {
      const i = next++;
      out[i] = await translateOne(texts[i], targetLang);
    }
  };
  await Promise.all(Array.from({ length: Math.min(UPSTREAM_CONCURRENCY, texts.length) }, worker));
  return out;
}

export async function POST(request: Request) {
  try {
    if (!isJsonRequest(request)) {
      return NextResponse.json({ translations: [] }, { status: 415 });
    }

    const ip = getClientIp(request);
    if (!checkRateLimit(ip, "translate", 40, 60_000)) {
      return NextResponse.json({ translations: [] }, { status: 429 });
    }

    const body = await request.json();
    const rawTexts: unknown[] = Array.isArray(body?.texts) ? body.texts.slice(0, MAX_TEXTS) : [];
    const texts = rawTexts.map((t) => str(t).trim().slice(0, MAX_TEXT_CHARS));
    const rawLang = (str(body?.targetLang) || "pt").toLowerCase().slice(0, 2);
    const targetLang = SUPPORTED_LANGS.has(rawLang) ? rawLang : "en";

    return NextResponse.json({ translations: await translateAll(texts, targetLang) });
  } catch (err) {
    console.error("[translate] Failed:", err);
    return NextResponse.json({ translations: [] }, { status: 500 });
  }
}
