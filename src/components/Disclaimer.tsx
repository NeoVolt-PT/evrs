"use client";

import { useTranslation } from "react-i18next";

/** Legal notice: EVRS aggregates third-party publications and does not rate or recommend vehicles. */
export default function Disclaimer({ compact = false }: { compact?: boolean }) {
  const { t } = useTranslation();

  if (compact) {
    return (
      <p className="text-[11px] text-gray-500 max-w-3xl mx-auto leading-relaxed">
        <strong className="text-gray-400">{t("disclaimer_title")}:</strong> {t("disclaimer_text")}
      </p>
    );
  }

  return (
    <aside
      aria-label={t("disclaimer_title")}
      className="rounded-lg border border-amber-700/40 bg-amber-950/20 p-4 text-xs leading-relaxed text-amber-100/90"
    >
      <strong className="block mb-1 text-amber-300">⚖️ {t("disclaimer_title")}</strong>
      {t("disclaimer_text")}
    </aside>
  );
}
