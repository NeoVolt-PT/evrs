/**
 * NEXT_PUBLIC_* variables are inlined into the browser bundle, so the Supabase key used by the website
 * must be the public anon/publishable key. A service-role/secret key there gives every visitor full
 * read/write access to the database (it bypasses RLS). This check fails the build instead.
 */
export function assertPublicSupabaseKey(key: string | undefined): void {
  if (!key || key === "placeholder") return;
  if (key.startsWith("sb_secret_")) {
    throw new Error("NEXT_PUBLIC_SUPABASE_ANON_KEY holds a Supabase SECRET key. Use the publishable/anon key.");
  }
  const payload = key.split(".")[1];
  if (!payload) return; // not a JWT (e.g. sb_publishable_...): fine
  let role: unknown;
  try {
    role = JSON.parse(Buffer.from(payload.replace(/-/g, "+").replace(/_/g, "/"), "base64").toString("utf8")).role;
  } catch (err) {
    throw new Error(`NEXT_PUBLIC_SUPABASE_ANON_KEY is not a valid Supabase key: ${String(err)}`);
  }
  if (role !== "anon") {
    throw new Error(
      `NEXT_PUBLIC_SUPABASE_ANON_KEY has role "${String(role)}". Only the anon key may be public: ` +
        "set it to the anon key in Vercel and rotate the exposed key in Supabase."
    );
  }
}
