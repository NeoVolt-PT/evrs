"use client";

import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

const SHOW_AFTER_PX = 600;

/**
 * Floating "back to top" button, shown after scrolling down. Uses theme tokens (bg-card, border-border,
 * text-foreground) and the emerald scale, which the light theme mirrors, so it fits both themes.
 */
export default function BackToTop() {
  const { t } = useTranslation();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let frame = 0;
    const onScroll = () => {
      if (frame) return; // throttle to one check per animation frame
      frame = requestAnimationFrame(() => {
        frame = 0;
        setVisible(window.scrollY > SHOW_AFTER_PX);
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  const scrollUp = () => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
  };

  const label = t("back_to_top");

  return (
    <button
      type="button"
      onClick={scrollUp}
      aria-label={label}
      title={label}
      tabIndex={visible ? 0 : -1}
      aria-hidden={!visible}
      className={`fixed bottom-6 right-6 z-40 w-12 h-12 rounded-full flex items-center justify-center
        bg-card text-foreground border border-emerald-500/60 shadow-lg shadow-black/20
        hover:bg-emerald-900/40 hover:text-emerald-300 focus-visible:outline-none focus-visible:ring-2
        focus-visible:ring-emerald-400 transition-all duration-300
        ${visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4 pointer-events-none"}`}
    >
      <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 19V5M5 12l7-7 7 7" />
      </svg>
    </button>
  );
}
