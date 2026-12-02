"""
Vehicle-history / VIN-check provider blocklist.

Content policy: the platform does not feature vehicle-history / VIN-check companies; publications that mention any of them must not be
published. This module:
  * loads the shared seed list (src/lib/providerBlocklist.seed.json, also used by the web app),
  * merges providers already stored in Supabase (table `blocked_providers`),
  * runs a BACKGROUND discovery job that searches worldwide news (Google News RSS, several
    languages/countries), asks the LLM to extract provider brand names, keeps only names seen in
    at least MIN_DISCOVERY_MENTIONS articles, and upserts them into `blocked_providers`,
  * exposes a matcher used to skip articles and (optionally) purge existing reports.

Run standalone to refresh the list without scraping:  python provider_blocklist.py
"""
from __future__ import annotations

import json
import os
import re
import threading
from datetime import datetime, timezone
from pathlib import Path
from typing import Callable, Iterable, Optional

import feedparser

SEED_PATH = Path(__file__).resolve().parent.parent / "src" / "lib" / "providerBlocklist.seed.json"
MIN_TERM_LENGTH = 4
MIN_DISCOVERY_MENTIONS = 2
LLM_BATCH_SIZE = 15

# (query, hl, gl, ceid) — localized searches so discovery covers providers worldwide.
DISCOVERY_QUERIES: list[tuple[str, str, str, str]] = [
    ('"vehicle history report" OR "VIN check" provider', "en-US", "US", "US:en"),
    ('"vehicle history check" OR "car history check"', "en-GB", "GB", "GB:en"),
    ('"vehicle history report" Canada OR Australia OR "New Zealand"', "en-AU", "AU", "AU:en"),
    ('"histórico do veículo" OR "relatório de histórico" automóvel usado', "pt-PT", "PT", "PT:pt-150"),
    ('"histórico veicular" OR "consulta de chassi" carro usado', "pt-BR", "BR", "BR:pt-419"),
    ('"informe de historial" vehículo OR "historial del coche" usado', "es-ES", "ES", "ES:es"),
    ('"historique du véhicule" OR "rapport d\'historique" voiture occasion', "fr-FR", "FR", "FR:fr"),
    ('"Fahrzeughistorie" OR "Fahrzeughistorienbericht" Gebrauchtwagen', "de-DE", "DE", "DE:de"),
    ('"storico veicolo" OR "report storico" auto usata', "it-IT", "IT", "IT:it"),
    ('"historia pojazdu" OR "raport historii pojazdu"', "pl-PL", "PL", "PL:pl"),
]

# Words that must never become a blocking term on their own (would hide legitimate EV reports).
GENERIC_TERMS = {
    "vin", "vin check", "vin decoder", "car check", "vehicle check", "history report", "vehicle history",
    "car history", "report", "dmv", "nhtsa", "police", "insurance", "dealer", "google", "facebook",
    "ebay", "amazon", "reddit", "youtube", "government", "ministry", "used car", "used cars",
}

_lock = threading.Lock()


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def load_seed() -> list[dict]:
    """Providers from the shared seed JSON. Returns [] (and logs) if the file is missing/invalid."""
    try:
        with open(SEED_PATH, encoding="utf-8") as f:
            return list(json.load(f).get("providers", []))
    except (OSError, ValueError) as e:
        print(f"[Blocklist] Could not read seed list {SEED_PATH}: {e}")
        return []


def _normalize_term(term: str) -> str:
    return re.sub(r"\s+", " ", (term or "").strip().lower())


def build_matcher(providers: Iterable[dict]) -> Optional[re.Pattern]:
    """Same semantics as buildBlocklistRegex in src/lib/providerBlocklist.ts."""
    terms: set[str] = set()
    for p in providers:
        for raw in [p.get("name", "")] + list(p.get("aliases") or []):
            term = _normalize_term(raw)
            if len(re.sub(r"[^a-z0-9]", "", term)) >= MIN_TERM_LENGTH:
                terms.add(term)
    if not terms:
        return None
    patterns = [
        r"[\s\-._]*".join(re.escape(part) for part in re.split(r"[\s\-._]+", term) if part)
        for term in sorted(terms, key=len, reverse=True)
    ]
    return re.compile(r"(?<![a-z0-9])(?:" + "|".join(patterns) + r")(?![a-z0-9])", re.IGNORECASE)


def mentions_blocked_provider(matcher: Optional[re.Pattern], *texts: str) -> bool:
    if matcher is None:
        return False
    return any(matcher.search(t or "") for t in texts)


def load_db_providers(supabase) -> list[dict]:
    if not supabase:
        return []
    try:
        res = supabase.table("blocked_providers").select("name, aliases").execute()
        return list(res.data or [])
    except Exception as e:
        print(f"[Blocklist] Could not load blocked_providers table (run schema.sql?): {e}")
        return []


def _is_valid_candidate(name: str, excluded: set[str]) -> bool:
    norm = _normalize_term(name)
    alnum = re.sub(r"[^a-z0-9]", "", norm)
    return (
        MIN_TERM_LENGTH <= len(alnum) <= 40
        and norm not in GENERIC_TERMS
        and norm not in excluded
        and not norm.isdigit()
    )


def discover_providers(
    llm_json: Callable[[str], Optional[dict]],
    build_rss_url: Callable[..., str],
    excluded_names: set[str],
) -> list[dict]:
    """Searches worldwide news and returns newly discovered providers [{name, aliases, mention_count}]."""
    corpus: list[str] = []
    headers = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) EVRS_Bot/1.0"}
    for query, hl, gl, ceid in DISCOVERY_QUERIES:
        try:
            feed = feedparser.parse(build_rss_url(query, hl=hl, gl=gl, ceid=ceid), request_headers=headers)
            for entry in feed.entries[:15]:
                summary = getattr(entry, "summary", "") or ""
                corpus.append(f"{getattr(entry, 'title', '')} — {re.sub(r'<[^>]+>', ' ', summary)[:400]}")
        except Exception as e:
            print(f"[Blocklist] Discovery query failed ({gl}): {e}")

    if not corpus:
        print("[Blocklist] Discovery found no articles.")
        return []

    candidates: dict[str, dict] = {}
    for i in range(0, len(corpus), LLM_BATCH_SIZE):
        batch = corpus[i:i + LLM_BATCH_SIZE]
        prompt = (
            "The following are news headlines/snippets. List the brand names of COMPANIES or WEBSITES that sell "
            "vehicle history reports, VIN checks, or used-car history/background checks (e.g. Carfax, autoDNA). "
            "Include only specific company or website names that appear in the text. Do NOT include car "
            "manufacturers, marketplaces, government agencies, or generic terms.\n"
            'Return ONLY JSON: {"providers": [{"name": "Brand", "domain": "brand.com or null"}]}\n\n'
            + "\n".join(f"- {line}" for line in batch)
        )
        try:
            result = llm_json(prompt)
        except Exception as e:
            print(f"[Blocklist] LLM extraction failed: {e}")
            continue
        items = result.get("providers", []) if isinstance(result, dict) else []
        for item in items:
            if not isinstance(item, dict):
                continue
            name = str(item.get("name") or "").strip()
            if not _is_valid_candidate(name, excluded_names):
                continue
            domain = str(item.get("domain") or "").strip().lower()
            entry = candidates.setdefault(_normalize_term(name), {"name": name, "aliases": []})
            if domain and "." in domain and domain not in entry["aliases"] and len(domain) <= 60:
                entry["aliases"].append(domain)

    # Keep only names that genuinely recur across the corpus (guards against LLM hallucinations).
    accepted: list[dict] = []
    for entry in candidates.values():
        matcher = build_matcher([entry])
        mentions = sum(1 for text in corpus if matcher and matcher.search(text))
        if mentions >= MIN_DISCOVERY_MENTIONS:
            entry["mention_count"] = mentions
            accepted.append(entry)
    print(f"[Blocklist] Discovery: {len(candidates)} candidates, {len(accepted)} accepted.")
    return accepted


def persist_providers(supabase, providers: list[dict], source: str) -> None:
    if not supabase or not providers:
        return
    rows = [
        {
            "name": p["name"][:120],
            "aliases": [a[:120] for a in (p.get("aliases") or [])][:10],
            "source": source,
            "mention_count": int(p.get("mention_count") or 0),
            "last_seen": _now_iso(),
        }
        for p in providers
    ]
    try:
        supabase.table("blocked_providers").upsert(rows, on_conflict="name").execute()
        print(f"[Blocklist] Stored {len(rows)} {source} providers.")
    except Exception as e:
        print(f"[Blocklist] Could not store providers: {e}")


def purge_blocked_reports(supabase, matcher: Optional[re.Pattern]) -> int:
    """Deletes existing reports referencing a blocked provider. Irreversible: opt-in via PURGE_BLOCKED_REPORTS=1."""
    if not supabase or matcher is None:
        return 0
    deleted = 0
    try:
        res = supabase.table("reports").select("id, description, source_link").limit(10000).execute()
        for r in res.data or []:
            if mentions_blocked_provider(matcher, r.get("description", ""), r.get("source_link", "")):
                try:
                    supabase.table("reports").delete().eq("id", r["id"]).execute()
                    deleted += 1
                except Exception as e:
                    print(f"[Blocklist] Could not delete report {r['id']}: {e}")
    except Exception as e:
        print(f"[Blocklist] Purge scan failed: {e}")
    print(f"[Blocklist] Purged {deleted} reports referencing blocked providers.")
    return deleted


class BlocklistRefresher:
    """Starts discovery on a daemon thread; `matcher()` always returns the best list available so far."""

    def __init__(self, supabase, llm_json, build_rss_url, excluded_names: set[str]):
        self._supabase = supabase
        self._llm_json = llm_json
        self._build_rss_url = build_rss_url
        self._excluded = {_normalize_term(n) for n in excluded_names}
        self._providers = load_seed() + load_db_providers(supabase)
        self._matcher = build_matcher(self._providers)
        self._thread: Optional[threading.Thread] = None

    def start(self) -> "BlocklistRefresher":
        # Persist the seed so the web app always has at least the curated list in the DB too.
        persist_providers(self._supabase, load_seed(), "seed")
        self._thread = threading.Thread(target=self._run, name="provider-blocklist", daemon=True)
        self._thread.start()
        return self

    def _run(self) -> None:
        try:
            discovered = discover_providers(self._llm_json, self._build_rss_url, self._excluded)
            persist_providers(self._supabase, discovered, "discovered")
            with _lock:
                self._providers = self._providers + discovered
                self._matcher = build_matcher(self._providers)
        except Exception as e:
            print(f"[Blocklist] Background discovery crashed: {e}")

    def wait(self, timeout: float) -> bool:
        if self._thread:
            self._thread.join(timeout)
            return not self._thread.is_alive()
        return True

    def matcher(self) -> Optional[re.Pattern]:
        with _lock:
            return self._matcher


if __name__ == "__main__":
    import main as scraper  # noqa: E402 — standalone refresh reuses the scraper's LLM + Supabase clients
    from agents_config import build_google_news_rss_url

    refresher = BlocklistRefresher(
        scraper.supabase, scraper.call_llm_json, build_google_news_rss_url, set(scraper.BRAND_ALIASES.values())
    ).start()
    refresher.wait(timeout=1800)
    if os.getenv("PURGE_BLOCKED_REPORTS") == "1":
        purge_blocked_reports(scraper.supabase, refresher.matcher())
