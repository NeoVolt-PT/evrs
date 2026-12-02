"""
Reclassify EXISTING reports into the current categories
(Positives, Real Range, Battery, Mechanical, Electronics, Informational).

- Resumable: every report handled is recorded in public.report_classification (old and new type, also an
  audit log that allows reverting). Reports already recorded there are skipped, including new reports
  that the scraper saved with the current rules.
- Quota-safe: when every AI provider fails (daily tokens exhausted), the run stops and the next daily
  run continues where it stopped.
- Incentive measures are never touched.

Run:  cd scrapers && python reclassify_reports.py      (env: SUPABASE_URL, SUPABASE_SERVICE_KEY, GROQ_API_KEY)
"""
from __future__ import annotations

import json
import os
from datetime import datetime, timezone

from main import REPORT_TYPE_RULES, call_llm_json, supabase

AUDIT_TABLE = "report_classification"
CLASSIFIABLE = {"Positives", "Real Range", "Battery", "Mechanical", "Electronics", "Informational"}
BATCH_SIZE = 15
PAGE = 1000
MAX_PER_RUN = int(os.getenv("RECLASSIFY_MAX", "900"))


def fetch_all(table: str, columns: str) -> list[dict]:
    rows: list[dict] = []
    start = 0
    while True:
        res = supabase.table(table).select(columns).range(start, start + PAGE - 1).execute()
        batch = res.data or []
        rows.extend(batch)
        if len(batch) < PAGE:
            return rows
        start += PAGE


def build_prompt(batch: list[dict]) -> str:
    items = [
        {"id": r["id"], "vehicle": r["vehicle"], "summary": (r.get("description") or "")[:1200]}
        for r in batch
    ]
    return f"""
    You classify electric-vehicle report summaries. For EACH item choose exactly one type:
    'Positives' (explicit praise or good owner experience), 'Real Range' (measured or reported real-world
    range/consumption), 'Battery', 'Mechanical', 'Electronics' (issues, see rules), or 'Informational'
    (neutral content with no positive or negative verdict: guides, maintenance, specifications, launches,
    prices, general news).
    {REPORT_TYPE_RULES}
    When in doubt between an issue type and 'Informational', choose 'Informational'.

    Reply in strict JSON: {{"results": [{{"id": "<item id>", "type": "<type>"}}, ...]}} with one entry per item.

    ITEMS: {json.dumps(items, ensure_ascii=False)}
    """


def main() -> None:
    if not supabase:
        print("Supabase credentials missing: nothing to do.")
        return
    try:
        done = {r["report_id"] for r in fetch_all(AUDIT_TABLE, "report_id")}
    except Exception as e:
        print(f"Cannot read {AUDIT_TABLE} (run the latest schema.sql first): {e}")
        return

    vehicles = {v["id"]: f'{v["brand"]} {v["model"]}' for v in fetch_all("vehicles", "id, brand, model")}
    todo = [
        {**r, "vehicle": vehicles.get(r["vehicle_id"], "")}
        for r in fetch_all("reports", "id, vehicle_id, type, description")
        if r["id"] not in done and r.get("type") != "Incentives"
        and not vehicles.get(r["vehicle_id"], "").startswith("Incentives ")
    ]
    print(f"Reports to reclassify: {len(todo)} (this run handles up to {MAX_PER_RUN}).")

    handled = changed = 0
    summary: dict[str, int] = {}
    for i in range(0, min(len(todo), MAX_PER_RUN), BATCH_SIZE):
        batch = todo[i : i + BATCH_SIZE]
        data = call_llm_json(build_prompt(batch))
        if data is None:
            print("AI unavailable (quota or outage): stopping; the next run continues from here.")
            break
        results = data.get("results") if isinstance(data, dict) else None
        if not isinstance(results, list):
            print(f"Unexpected AI reply for batch {i // BATCH_SIZE + 1}; skipping it for now.")
            continue
        by_id = {str(x.get("id")): x.get("type") for x in results if isinstance(x, dict)}

        now = datetime.now(timezone.utc).isoformat()
        for r in batch:
            new_type = by_id.get(r["id"])
            if new_type not in CLASSIFIABLE:
                continue  # missing/invalid answer: retried on a later run
            try:
                if new_type != r["type"]:
                    supabase.table("reports").update({"type": new_type}).eq("id", r["id"]).execute()
                    changed += 1
                    key = f'{r["type"]} -> {new_type}'
                    summary[key] = summary.get(key, 0) + 1
                supabase.table(AUDIT_TABLE).upsert(
                    {"report_id": r["id"], "old_type": r["type"], "new_type": new_type, "classified_at": now},
                    on_conflict="report_id",
                ).execute()
                handled += 1
            except Exception as e:
                print(f"Warning: could not update report {r['id']}: {e}")

    print(f"Reclassified {handled} reports, {changed} changed type. Remaining: {max(0, len(todo) - handled)}.")
    for k, v in sorted(summary.items(), key=lambda kv: -kv[1]):
        print(f"  {k}: {v}")


if __name__ == "__main__":
    main()
