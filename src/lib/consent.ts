/**
 * Analytics consent store. Persists the visitor's choice in localStorage and notifies
 * subscribers in the same tab (custom event) and other tabs (storage event).
 */
export type ConsentStatus = "granted" | "denied" | "unset";

const STORAGE_KEY = "evrs_consent_v1";
const CHANGE_EVENT = "evrs:consent-change";
const OPEN_EVENT = "evrs:consent-open";

export function getConsent(): ConsentStatus {
  if (typeof window === "undefined") return "unset";
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return "unset";
    const parsed = JSON.parse(raw) as { status?: unknown };
    return parsed.status === "granted" || parsed.status === "denied" ? parsed.status : "unset";
  } catch (err) {
    console.warn("[consent] Could not read stored consent:", err);
    return "unset";
  }
}

export function setConsent(status: "granted" | "denied"): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ status, decidedAt: new Date().toISOString() }));
  } catch (err) {
    console.warn("[consent] Could not persist consent:", err);
  }
  if (typeof window.gtag === "function") {
    window.gtag("consent", "update", {
      analytics_storage: status,
      ad_storage: "denied",
      ad_user_data: "denied",
      ad_personalization: "denied",
    });
  }
  if (status === "denied") clearGaCookies();
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

/** Server snapshot for useSyncExternalStore: nothing is decided during SSR. */
export function getServerConsent(): ConsentStatus {
  return "unset";
}

export function subscribeConsent(callback: () => void): () => void {
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) callback();
  };
  window.addEventListener(CHANGE_EVENT, callback);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(CHANGE_EVENT, callback);
    window.removeEventListener("storage", onStorage);
  };
}

/** Asks the banner to reappear (e.g. from a "Cookie preferences" footer link). */
export function openConsentBanner(): void {
  window.dispatchEvent(new Event(OPEN_EVENT));
}

export function subscribeOpenBanner(callback: () => void): () => void {
  window.addEventListener(OPEN_EVENT, callback);
  return () => window.removeEventListener(OPEN_EVENT, callback);
}

/** Removes first-party GA cookies (_ga, _ga_<id>, _gid) after consent is withdrawn. */
function clearGaCookies(): void {
  const host = window.location.hostname;
  const domains = ["", host, `.${host}`, `.${host.replace(/^www\./, "")}`];
  for (const cookie of document.cookie.split(";")) {
    const name = cookie.split("=")[0].trim();
    if (name === "_gid" || name === "_ga" || name.startsWith("_ga_")) {
      for (const d of domains) {
        document.cookie = `${name}=; Max-Age=0; path=/${d ? `; domain=${d}` : ""}`;
      }
    }
  }
}
