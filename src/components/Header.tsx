"use client";

import { useState, useRef, useEffect, useSyncExternalStore } from "react";
import { useTranslation } from "react-i18next";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { incentivesPath, isLocale, localizePath, swapLocale } from "@/lib/i18nRoutes";
import { rememberLocale, useLocale } from "@/lib/useLocale";
import { useUnit } from "@/components/Providers";
import { getServerTheme, getTheme, setTheme, subscribeTheme } from "@/lib/theme";

function FlagIcon({ code }: { code: string }) {
  if (code === "pt") {
    // Half Portugal (left/top-left) + Half Brazil (right/bottom-right)
    return (
      <svg viewBox="0 0 24 16" className="w-5 h-3.5 rounded-[2px] shadow-sm shrink-0 overflow-hidden">
        <defs>
          <clipPath id="ptHalf">
            <polygon points="0,0 24,0 0,16" />
          </clipPath>
          <clipPath id="brHalf">
            <polygon points="24,0 24,16 0,16" />
          </clipPath>
        </defs>
        {/* Portugal Half */}
        <g clipPath="url(#ptHalf)">
          <rect x="0" y="0" width="9.5" height="16" fill="#006600" />
          <rect x="9.5" y="0" width="14.5" height="16" fill="#ff0000" />
          <circle cx="9.5" cy="8" r="3" fill="#ffcc00" />
        </g>
        {/* Brazil Half */}
        <g clipPath="url(#brHalf)">
          <rect x="0" y="0" width="24" height="16" fill="#009c3b" />
          <polygon points="12,2.2 21.5,8 12,13.8 2.5,8" fill="#ffdf00" />
          <circle cx="12" cy="8" r="3.2" fill="#002776" />
        </g>
        <line x1="0" y1="16" x2="24" y2="0" stroke="#ffffff" strokeWidth="0.8" strokeOpacity="0.7" />
      </svg>
    );
  }

  if (code === "en") {
    // Half USA (top-left) + Half UK (bottom-right)
    return (
      <svg viewBox="0 0 24 16" className="w-5 h-3.5 rounded-[2px] shadow-sm shrink-0 overflow-hidden">
        <defs>
          <clipPath id="usHalf">
            <polygon points="0,0 24,0 0,16" />
          </clipPath>
          <clipPath id="ukHalf">
            <polygon points="24,0 24,16 0,16" />
          </clipPath>
        </defs>
        {/* USA Half */}
        <g clipPath="url(#usHalf)">
          <rect width="24" height="16" fill="#b22234" />
          <rect y="2.4" width="24" height="1.8" fill="#ffffff" />
          <rect y="6" width="24" height="1.8" fill="#ffffff" />
          <rect y="9.6" width="24" height="1.8" fill="#ffffff" />
          <rect y="13.2" width="24" height="1.8" fill="#ffffff" />
          <rect width="11" height="8.5" fill="#3c3b6e" />
        </g>
        {/* UK Half */}
        <g clipPath="url(#ukHalf)">
          <rect width="24" height="16" fill="#012169" />
          <path d="M0,0 L24,16 M24,0 L0,16" stroke="#ffffff" strokeWidth="3" />
          <path d="M0,0 L24,16 M24,0 L0,16" stroke="#c8102e" strokeWidth="1.5" />
          <path d="M12,0 V16 M0,8 H24" stroke="#ffffff" strokeWidth="4.5" />
          <path d="M12,0 V16 M0,8 H24" stroke="#c8102e" strokeWidth="2.5" />
        </g>
        <line x1="0" y1="16" x2="24" y2="0" stroke="#ffffff" strokeWidth="0.8" strokeOpacity="0.7" />
      </svg>
    );
  }

  if (code === "fr") {
    return (
      <svg viewBox="0 0 24 16" className="w-5 h-3.5 rounded-[2px] shadow-sm shrink-0 overflow-hidden">
        <rect x="0" y="0" width="8" height="16" fill="#002395" />
        <rect x="8" y="0" width="8" height="16" fill="#ffffff" />
        <rect x="16" y="0" width="8" height="16" fill="#ed2939" />
      </svg>
    );
  }

  if (code === "es") {
    return (
      <svg viewBox="0 0 24 16" className="w-5 h-3.5 rounded-[2px] shadow-sm shrink-0 overflow-hidden">
        <rect x="0" y="0" width="24" height="4" fill="#aa151b" />
        <rect x="0" y="4" width="24" height="8" fill="#f1bf00" />
        <rect x="0" y="12" width="24" height="4" fill="#aa151b" />
      </svg>
    );
  }

  // DE
  return (
    <svg viewBox="0 0 24 16" className="w-5 h-3.5 rounded-[2px] shadow-sm shrink-0 overflow-hidden">
      <rect x="0" y="0" width="24" height="5.33" fill="#000000" />
      <rect x="0" y="5.33" width="24" height="5.33" fill="#dd0000" />
      <rect x="0" y="10.66" width="24" height="5.34" fill="#ffce00" />
    </svg>
  );
}

/** Shared pill style for every top-bar control (VS, Incentives, units, language, theme). */
const PILL =
  "px-2.5 py-1 rounded-full border transition text-xs font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0";

function ThemeToggle() {
  const { t } = useTranslation();
  const theme = useSyncExternalStore(subscribeTheme, getTheme, getServerTheme);
  const next = theme === "dark" ? "light" : "dark";
  const label = next === "light" ? t("theme_to_light") : t("theme_to_dark");

  return (
    <button
      type="button"
      onClick={() => setTheme(next)}
      title={label}
      aria-label={label}
      className={`${PILL} bg-orange-900/30 text-orange-300 border-orange-500/40 hover:bg-orange-900/50`}
    >
      {theme === "dark" ? (
        // Sun: switch to light
        <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
        </svg>
      ) : (
        // Moon: switch to dark
        <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
        </svg>
      )}
    </button>
  );
}

const LANGUAGES = [
  { code: "pt", label: "PT", name: "Português" },
  { code: "en", label: "EN", name: "English" },
  { code: "fr", label: "FR", name: "Français" },
  { code: "es", label: "ES", name: "Español" },
  { code: "de", label: "DE", name: "Deutsch" },
];

export default function Header() {
  const { t } = useTranslation();
  const lang = useLocale();
  const pathname = usePathname();
  const router = useRouter();
  const { unit, toggleUnit } = useUnit();
  const [open, setOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const currentLangCode = lang;
  const currentLang =
    LANGUAGES.find((l) => l.code === currentLangCode) || LANGUAGES[0];

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Language = URL: go to the same page in the chosen language and remember the choice (cookie).
  const changeLanguage = (lng: string) => {
    setOpen(false);
    if (!isLocale(lng) || lng === lang) return;
    rememberLocale(lng);
    router.push(swapLocale(pathname || "/", lng) + window.location.search);
  };

  return (
    <header className="w-full border-b border-border bg-card relative z-30">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
        <Link href={localizePath(lang, "/")} className="font-bold text-lg tracking-tight hover:opacity-80 transition-opacity">
          EVRS <span className="text-primary hidden sm:inline">| by NeoVolt-PT</span>
        </Link>

        <div className="flex items-center gap-2 sm:gap-3 text-sm">
          <Link
            href={localizePath(lang, "/compare")}
            className={`${PILL} bg-emerald-900/30 text-emerald-300 border-emerald-500/40 hover:bg-emerald-900/50 hidden! md:inline-flex!`}
          >
            <svg
              className="w-3.5 h-3.5 text-white"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M7 3v18M7 3l-4 4M7 3l4 4" />
              <path d="M17 21V3M17 21l-4-4M17 21l4-4" />
            </svg>
            <span>VS</span>
          </Link>
          <Link
            href={incentivesPath(lang)}
            className={`${PILL} bg-purple-900/30 text-purple-300 border-purple-500/40 hover:bg-purple-900/50 hidden! sm:inline-flex!`}
          >
            {t("nav_incentives")}
          </Link>
          <Link
            href={localizePath(lang, "/about")}
            className={`${PILL} bg-amber-900/30 text-amber-300 border-amber-500/40 hover:bg-amber-900/50 hidden! md:inline-flex!`}
          >
            {t("nav_about")}
          </Link>
          <Link
            href={localizePath(lang, "/contact")}
            className={`${PILL} bg-pink-900/30 text-pink-300 border-pink-500/40 hover:bg-pink-900/50 hidden! md:inline-flex!`}
          >
            {t("nav_contact")}
          </Link>

          <button
            type="button"
            onClick={toggleUnit}
            title={t("unit_toggle_tooltip")}
            className={`${PILL} bg-blue-900/30 text-blue-300 border-blue-500/40 hover:bg-blue-900/50`}
          >
            {unit.toUpperCase()}
          </button>

          <ThemeToggle />

          {/* Language Dropdown with Flags & Initials */}
          <div ref={dropdownRef} className="relative">
            <button
              type="button"
              onClick={() => setOpen((prev) => !prev)}
              aria-haspopup="listbox"
              aria-expanded={open}
              className={`${PILL} gap-1.5 bg-teal-900/30 text-teal-300 border-teal-500/40 hover:bg-teal-900/50`}
            >
              <FlagIcon code={currentLang.code} />
              <span>{currentLang.label}</span>
              <svg
                className={`w-3.5 h-3.5 transition-transform ${open ? "rotate-180" : ""}`}
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </button>

            {open && (
              <div className="absolute right-0 mt-1.5 w-40 rounded-xl bg-card border border-border shadow-xl overflow-hidden py-1 z-50">
                {LANGUAGES.map((l) => {
                  const isActive = l.code === currentLang.code;
                  return (
                    <button
                      key={l.code}
                      type="button"
                      onClick={() => changeLanguage(l.code)}
                      className={`w-full px-3 py-2 text-xs flex items-center justify-between transition cursor-pointer ${
                        isActive
                          ? "bg-primary/20 text-primary font-bold"
                          : "text-gray-200 hover:bg-border/60"
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <FlagIcon code={l.code} />
                        <span>{l.label}</span>
                      </span>
                      <span className="text-[11px] text-gray-400">{l.name}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}

