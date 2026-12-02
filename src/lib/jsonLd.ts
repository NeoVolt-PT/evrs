/**
 * Serialises structured data for <script type="application/ld+json">. Every "<" becomes the JSON
 * escape <, so values derived from URLs or the database can never close the script tag.
 */
export function jsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
