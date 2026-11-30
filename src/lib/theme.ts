/** Dark/light theme: stored in localStorage, applied as <html data-theme="...">. Dark is the default. */
export type Theme = "dark" | "light";

const STORAGE_KEY = "evrs_theme";
const CHANGE_EVENT = "evrs:theme-change";

/**
 * Runs inline in <head> before first paint so a saved light theme never flashes dark.
 * Static string (no user data) — safe to inline.
 */
export const THEME_INIT_SCRIPT = `try{var t=localStorage.getItem("${STORAGE_KEY}");if(t==="light"||t==="dark"){document.documentElement.setAttribute("data-theme",t)}}catch(e){}`;

export function getTheme(): Theme {
  if (typeof document === "undefined") return "dark";
  return document.documentElement.getAttribute("data-theme") === "light" ? "light" : "dark";
}

export function getServerTheme(): Theme {
  return "dark";
}

export function setTheme(theme: Theme): void {
  document.documentElement.setAttribute("data-theme", theme);
  try {
    window.localStorage.setItem(STORAGE_KEY, theme);
  } catch (err) {
    console.warn("[theme] Could not persist theme:", err);
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function subscribeTheme(callback: () => void): () => void {
  window.addEventListener(CHANGE_EVENT, callback);
  return () => window.removeEventListener(CHANGE_EVENT, callback);
}
