"""
Deferred-analysis queue (public.pending_analysis).

When every AI provider fails (daily token quota exhausted, rate limits, outages), articles are not
dropped: they are stored here and retried on the next daily run, when quotas have reset.
Feeds roll over quickly (forums especially), so without this queue those posts would be lost.
"""
from __future__ import annotations

import json
from datetime import datetime, timedelta, timezone
from typing import Any

TABLE = "pending_analysis"
RETRY_AFTER = timedelta(hours=20)  # next daily run (cron 03:17 UTC), even if today's run started late
MAX_ATTEMPTS = 7                   # about a week of retries, then the article is dropped
MAX_LOAD = 500


def _jsonable(article: dict) -> dict:
    """Article dicts may hold datetimes or feed objects; keep only JSON-safe values."""
    return json.loads(json.dumps(article, default=str))


def load_due(supabase: Any) -> list[dict]:
    """Queued articles whose retry time has come, oldest first. Each gets from_queue=True."""
    if not supabase:
        return []
    try:
        now = datetime.now(timezone.utc).isoformat()
        res = (
            supabase.table(TABLE)
            .select("source_link, article, attempts")
            .lte("next_attempt_at", now)
            .order("queued_at")
            .limit(MAX_LOAD)
            .execute()
        )
    except Exception as e:
        print(f"Warning: could not load {TABLE} (run schema.sql?): {e}")
        return []
    due: list[dict] = []
    for row in res.data or []:
        article = row.get("article") or {}
        if not isinstance(article, dict) or not row.get("source_link"):
            continue
        article["link"] = row["source_link"]
        article["from_queue"] = True
        article["queue_attempts"] = int(row.get("attempts") or 0)
        due.append(article)
    print(f"Loaded {len(due)} queued articles awaiting AI analysis.")
    return due


def defer(supabase: Any, article: dict, reason: str) -> bool:
    """Queue (or re-queue) an article for the next run. Returns False when it was dropped or not stored."""
    if not supabase:
        return False
    link = article.get("link", "")
    attempts = int(article.get("queue_attempts") or 0) + 1
    if attempts > MAX_ATTEMPTS:
        print(f" -> Dropped after {MAX_ATTEMPTS} deferred attempts: {link}")
        resolve(supabase, [link])
        return False
    payload = {
        k: v for k, v in article.items() if k not in ("link", "from_queue", "queue_attempts")
    }
    try:
        supabase.table(TABLE).upsert(
            {
                "source_link": link,
                "article": _jsonable(payload),
                "attempts": attempts,
                "last_error": reason[:500],
                "next_attempt_at": (datetime.now(timezone.utc) + RETRY_AFTER).isoformat(),
            },
            on_conflict="source_link",
        ).execute()
        return True
    except Exception as e:
        print(f"Warning: could not queue {link} for retry: {e}")
        return False


def resolve(supabase: Any, links: list[str]) -> None:
    """Remove processed links (saved, ignored as irrelevant, blocked, duplicate...) from the queue."""
    if not supabase or not links:
        return
    try:
        for i in range(0, len(links), 100):
            supabase.table(TABLE).delete().in_("source_link", links[i : i + 100]).execute()
    except Exception as e:
        print(f"Warning: could not clear processed links from {TABLE}: {e}")
