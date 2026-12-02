/**
 * Client-side batched translation of report summaries.
 * Cards call translateText() independently; requests made in the same tick are grouped
 * into a few POSTs to /api/translate (BATCH_MAX texts each, sent one after another),
 * so a page with hundreds of reports does not hit the per-visitor rate limit.
 * Failed translations resolve to "" and are not cached, so a later visit retries them.
 */

const BATCH_MAX = 20;
const FLUSH_DELAY_MS = 30;

interface Pending {
  text: string;
  resolve: (translated: string) => void;
}

const cache = new Map<string, string>();
const inflight = new Map<string, Promise<string>>();
const queues = new Map<string, Pending[]>();
const timers = new Map<string, ReturnType<typeof setTimeout>>();

const keyOf = (text: string, lang: string) => `${lang}:${text}`;

export function getCachedTranslation(text: string, lang: string): string | undefined {
  return cache.get(keyOf(text, lang));
}

async function sendChunk(lang: string, chunk: Pending[]): Promise<void> {
  try {
    const res = await fetch("/api/translate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ texts: chunk.map((p) => p.text), targetLang: lang }),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data: { translations?: unknown } = await res.json();
    const list = Array.isArray(data.translations) ? data.translations : [];
    chunk.forEach((p, i) => p.resolve(typeof list[i] === "string" ? list[i] : ""));
  } catch (err) {
    console.warn("[translate] batch failed:", err);
    chunk.forEach((p) => p.resolve(""));
  }
}

async function flush(lang: string): Promise<void> {
  const items = queues.get(lang) ?? [];
  queues.delete(lang);
  timers.delete(lang);
  for (let i = 0; i < items.length; i += BATCH_MAX) {
    await sendChunk(lang, items.slice(i, i + BATCH_MAX)); // sequential: avoids request bursts
  }
}

/** Resolves to the translated text, or "" when translation failed (caller keeps the original). */
export function translateText(text: string, lang: string): Promise<string> {
  const key = keyOf(text, lang);
  const cached = cache.get(key);
  if (cached !== undefined) return Promise.resolve(cached);
  const running = inflight.get(key);
  if (running) return running;

  const promise = new Promise<string>((resolve) => {
    const queue = queues.get(lang) ?? [];
    queue.push({ text, resolve });
    queues.set(lang, queue);
    if (!timers.has(lang)) timers.set(lang, setTimeout(() => void flush(lang), FLUSH_DELAY_MS));
  }).then((translated) => {
    inflight.delete(key);
    if (translated) cache.set(key, translated);
    return translated;
  });
  inflight.set(key, promise);
  return promise;
}
