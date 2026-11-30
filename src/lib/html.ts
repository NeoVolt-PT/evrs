/** Escapes a string for safe interpolation into HTML text or a quoted attribute. */
export function escapeHtml(str: string): string {
  return (str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Removes CR/LF so a value cannot break out of a single-line field (e.g. an email subject). */
export function singleLine(str: string): string {
  return (str || "").replace(/[\r\n]+/g, " ").trim();
}

/** Returns the URL only if it is an absolute http(s) URL; otherwise an empty string. */
export function safeHttpUrl(value: string | null | undefined): string {
  if (!value) return "";
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:" ? parsed.toString() : "";
  } catch {
    return "";
  }
}
