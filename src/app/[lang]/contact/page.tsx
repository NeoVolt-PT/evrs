"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { localizePath } from "@/lib/i18nRoutes";
import { useLocale } from "@/lib/useLocale";
import { useSearchParams } from "next/navigation";
import { useTranslation } from "react-i18next";
import { trackEvent } from "@/lib/analytics";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default function ContactPage() {
  // useSearchParams requires a Suspense boundary for the statically rendered page.
  return (
    <Suspense fallback={null}>
      <ContactForm />
    </Suspense>
  );
}

function ContactForm() {
  const { t } = useTranslation();
  const lang = useLocale();
  const searchParams = useSearchParams();
  // "?ref=<publication id>" comes from a report's "Request removal" link.
  const ref = searchParams.get("ref") || "";
  const removalId = UUID_RE.test(ref) ? ref : "";
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState(() => (removalId ? t("removal_subject", { id: removalId }) : ""));
  const [message, setMessage] = useState(() => (removalId ? t("removal_message", { id: removalId }) : ""));
  const [honeypot, setHoneypot] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "success" | "error">("idle");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (honeypot) {
      setStatus("success");
      return;
    }
    if (!name.trim() || !email.trim() || !message.trim()) return;

    setStatus("sending");
    trackEvent("submit_contact_form", { subject: subject || "General" });

    try {
      // Single server-side delivery path: it applies rate limiting, the honeypot and its own fallback.
      const apiRes = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, subject, message, website_url: honeypot }),
      });

      if (apiRes.ok) {
        setStatus("success");
        setName("");
        setEmail("");
        setSubject("");
        setMessage("");
      } else {
        setStatus("error");
      }
    } catch (err) {
      console.error("[Contact] Submit failed:", err);
      setStatus("error");
    }
  };

  return (
    <main className="max-w-3xl mx-auto px-6 py-10 mt-6 mb-16">
      <div className="flex items-center justify-between mb-6">
        <div>
          <span className="inline-block px-3 py-1 text-[11px] font-mono uppercase tracking-wider rounded-full bg-blue-500/15 text-blue-400 border border-blue-500/30 mb-2">
            ✉️ {t("contact_badge")}
          </span>
          <h1 className="text-3xl font-bold text-white">{t("contact_title")}</h1>
        </div>
        <Link href={localizePath(lang, "/")} className="px-4 py-2 border border-border rounded-lg bg-card hover:bg-border transition text-sm">
          {t("new_search")}
        </Link>
      </div>

      <div className="glow-card p-6 md:p-8 rounded-2xl bg-card/80 border border-border">
        <p className="text-sm text-gray-400 mb-6">{t("contact_subtitle")}</p>

        {removalId && (
          <div
            role="note"
            className="mb-6 rounded-lg border border-amber-700/40 bg-amber-950/20 p-4 text-xs leading-relaxed text-amber-100/90"
          >
            <strong className="block mb-1 text-amber-300">⚖️ {t("request_removal")}</strong>
            {t("removal_policy")}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Anti-spam Honeypot field (hidden from real users) */}
          <input
            type="text"
            name="website_url"
            tabIndex={-1}
            autoComplete="off"
            value={honeypot}
            onChange={(e) => setHoneypot(e.target.value)}
            className="hidden"
            aria-hidden="true"
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-gray-300 mb-1">
                {t("contact_name_label")} *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={t("contact_name_placeholder")}
                className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-background border border-border text-white placeholder-gray-500 focus:border-primary outline-none transition"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-300 mb-1">
                {t("contact_email_label")} *
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={t("contact_email_placeholder")}
                className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-background border border-border text-white placeholder-gray-500 focus:border-primary outline-none transition"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-300 mb-1">
              {t("contact_subject_label")}
            </label>
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder={t("contact_subject_placeholder")}
              className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-background border border-border text-white placeholder-gray-500 focus:border-primary outline-none transition"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-300 mb-1">
              {t("contact_message_label")} *
            </label>
            <textarea
              rows={5}
              required
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={t("contact_message_placeholder")}
              className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-background border border-border text-white placeholder-gray-500 focus:border-primary outline-none transition resize-y"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <button
              type="submit"
              disabled={status === "sending"}
              className="px-6 py-2.5 rounded-xl bg-primary hover:bg-emerald-600 disabled:opacity-50 text-primary-foreground font-semibold text-sm transition cursor-pointer"
            >
              {status === "sending" ? t("contact_sending") : t("contact_submit_btn")}
            </button>

            {status === "success" && (
              <span className="text-xs font-medium text-emerald-400">
                ✅ {t("contact_success_msg")}
              </span>
            )}

            {status === "error" && (
              <span className="text-xs font-medium text-red-400">
                ❌ {t("contact_error_msg")}{" "}
                <a href="mailto:filmfer@gmail.com" className="underline">
                  filmfer@gmail.com
                </a>
              </span>
            )}
          </div>
        </form>
      </div>
    </main>
  );
}
