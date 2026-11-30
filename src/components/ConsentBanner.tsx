"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { useTranslation } from "react-i18next";
import {
  getConsent,
  getServerConsent,
  setConsent,
  subscribeConsent,
  subscribeOpenBanner,
} from "@/lib/consent";

const noopSubscribe = () => () => {};

/** Cookie / analytics consent prompt. Shown on first visit and whenever reopened from the footer. */
export default function ConsentBanner() {
  const { t } = useTranslation();
  // false during SSR + hydration, true afterwards: avoids flashing the banner for visitors who already chose.
  const isClient = useSyncExternalStore(noopSubscribe, () => true, () => false);
  const consent = useSyncExternalStore(subscribeConsent, getConsent, getServerConsent);
  const [reopened, setReopened] = useState(false);

  useEffect(() => subscribeOpenBanner(() => setReopened(true)), []);

  if (!isClient || (consent !== "unset" && !reopened)) return null;

  const decide = (status: "granted" | "denied") => {
    setConsent(status);
    setReopened(false);
  };

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-labelledby="consent-title"
      aria-describedby="consent-text"
      className="fixed inset-x-0 bottom-0 z-50 p-4"
    >
      <div className="max-w-3xl mx-auto rounded-2xl border border-border bg-card/95 backdrop-blur p-5 shadow-2xl">
        <h2 id="consent-title" className="text-sm font-semibold text-white mb-1.5">
          🍪 {t("consent_title")}
        </h2>
        <p id="consent-text" className="text-xs text-gray-300 leading-relaxed">
          {t("consent_text")}
        </p>
        <div className="mt-4 flex flex-wrap justify-end gap-2">
          <button
            type="button"
            onClick={() => decide("denied")}
            className="px-4 py-2 text-xs font-semibold rounded-lg border border-border bg-background text-gray-200 hover:bg-border transition"
          >
            {t("consent_reject")}
          </button>
          <button
            type="button"
            onClick={() => decide("granted")}
            className="px-4 py-2 text-xs font-semibold rounded-lg border border-primary bg-primary/15 text-primary hover:bg-primary/25 transition"
          >
            {t("consent_accept")}
          </button>
        </div>
      </div>
    </div>
  );
}
