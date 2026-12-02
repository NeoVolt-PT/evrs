import { supabase } from "@/lib/supabase";

const PAGE_SIZE = 1000; // Supabase returns at most 1000 rows per request
const MAX_ROWS = 50_000;

/**
 * Reads every row of a table in 1000-row pages. A single select (even with .limit(5000)) silently
 * stops at the project's 1000-row maximum, which made counts and rankings wrong.
 */
export async function fetchAll<T>(table: string, columns: string): Promise<T[]> {
  const rows: T[] = [];
  for (let from = 0; from < MAX_ROWS; from += PAGE_SIZE) {
    const { data, error } = await supabase.from(table).select(columns).range(from, from + PAGE_SIZE - 1);
    if (error) throw error;
    rows.push(...((data || []) as T[]));
    if (!data || data.length < PAGE_SIZE) break;
  }
  return rows;
}
