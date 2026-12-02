"""
Source collection for the EVRS scraper: owner forums, news and video feeds.
Reddit is not collected (commercial reuse requires a Reddit licence); see is_excluded_source().

Why this module exists:
  * feedparser silently returns an EMPTY feed on HTTP 403/404/429, so blocked sources looked like
    "no new posts". Every feed is now fetched with requests (timeout, retries, backoff) and the HTTP
    status + entry count is logged per source.
  * Single-model owner forums ("Polestar Forum", "Ioniq Forum") rarely repeat the car's name in a post,
    so each source carries a vehicle hint that is passed to the LLM.
  * Forum HTML is stripped and the full post body is used instead of a truncated summary.

"""
from __future__ import annotations

import html
import re
import time
from datetime import datetime, timezone
from typing import Optional
from urllib.parse import urlparse

import feedparser
import requests

USER_AGENT = "EVRS-Scraper/1.2 (+https://www.neovolt.app)"
HTTP_TIMEOUT = 20
MAX_RETRIES = 3
FORUM_TEXT_LIMIT = 2500
NEWS_TEXT_LIMIT = 1000

# Owner forums with verified RSS feeds (XenForo /forums/-/index.rss, phpBB feed.php).
FORUM_FEEDS: list[tuple[str, str, Optional[str]]] = [
    ("SpeakEV (UK)", "https://www.speakev.com/forums/-/index.rss", None),
    ("Tesla Motors Club", "https://teslamotorsclub.com/tmc/forums/-/index.rss", "Tesla"),
    ("Kia EV Forums", "https://www.kiaevforums.com/forums/-/index.rss", "Kia"),
    ("Ioniq Forum", "https://www.ioniqforum.com/forums/-/index.rss", "Hyundai Ioniq"),
    ("Mach-E Forum", "https://www.macheforum.com/site/forums/-/index.rss", "Ford Mustang Mach-E"),
    ("Rivian Forums", "https://www.rivianforums.com/forum/forums/-/index.rss", "Rivian"),
    ("Polestar Forum", "https://www.polestar-forum.com/forums/-/index.rss", "Polestar"),
    ("VW ID Talk", "https://www.vwidtalk.com/forums/-/index.rss", "Volkswagen ID"),
    ("GoingElectric (DE)", "https://www.goingelectric.de/forum/feed.php", None),
    # Added after feed verification (valid RSS, real owner discussions):
    ("Tesla Owners Online", "https://www.teslaownersonline.com/forums/-/index.rss", "Tesla"),
    ("Model 3 Owners Club", "https://www.model3ownersclub.com/forums/-/index.rss", "Tesla Model 3"),
    ("Cybertruck Owners Club", "https://www.cybertruckownersclub.com/forum/forums/-/index.rss", "Tesla Cybertruck"),
    ("Taycan Forum", "https://www.taycanforum.com/forum/forums/-/index.rss", "Porsche Taycan"),
    ("BMW i4 Talk", "https://www.i4talk.com/forums/-/index.rss", "BMW i4"),
    ("Rivian Owners Forum", "https://www.rivianownersforum.com/forums/-/index.rss", "Rivian"),
    ("Chevy Bolt Forum", "https://www.chevybolt.org/forums/-/index.rss", "Chevrolet Bolt EV"),
    ("Equinox EV Forum", "https://www.equinoxevforum.com/forums/-/index.rss", "Chevrolet Equinox EV"),
    ("Blazer EV Forum", "https://www.blazerevforum.com/forums/-/index.rss", "Chevrolet Blazer EV"),
    ("F-150 Lightning Forum", "https://www.f150lightningforum.com/forums/-/index.rss", "Ford F-150 Lightning"),
    ("Hummer EV Forum", "https://www.hummerevforum.com/forums/-/index.rss", "GMC Hummer EV"),
    ("Lucid Owners", "https://lucidowners.com/forums/-/index.rss", "Lucid Air"),
    # Not added: Kia Niro Forum (mixes hybrid and EV models), Kia EV6 Forum (inactive),
    # Tesla Fahrer Forum / Forum Tesla FR / Volvo EX30 Forum / My Nissan Leaf / Kona Forum (HTTP 403 to bots),
    # Nissan Ariya Forum (no posts).
]

_TAG = re.compile(r"<[^>]+>")
_WS = re.compile(r"\s+")


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def clean_text(raw: str, limit: int) -> str:
    """HTML -> plain text, whitespace-collapsed and truncated."""
    text = html.unescape(_TAG.sub(" ", raw or ""))
    text = _WS.sub(" ", text).strip()
    return text[:limit]


def _entry_body(entry) -> str:
    """Prefer the full content over the summary (forums put the whole post in content)."""
    contents = getattr(entry, "content", None) or []
    if contents and getattr(contents[0], "value", ""):
        return contents[0].value
    return getattr(entry, "summary", "") or getattr(entry, "description", "") or ""


EXCLUDED_SOURCE_HOSTS = ("reddit.com", "redd.it")


def is_excluded_source(link: str) -> bool:
    """True for sources whose content must not be published (mirrors isExcludedSource in the web app)."""
    try:
        host = (urlparse(link).hostname or "").lower()
    except ValueError:
        return False
    return any(host == h or host.endswith("." + h) for h in EXCLUDED_SOURCE_HOSTS)


def http_get(url: str, headers: Optional[dict] = None) -> Optional[requests.Response]:
    """GET with timeout and retries (backoff on 429/5xx). Returns None after final failure (logged)."""
    hdrs = {"User-Agent": USER_AGENT, **(headers or {})}
    for attempt in range(1, MAX_RETRIES + 1):
        try:
            resp = requests.get(url, headers=hdrs, timeout=HTTP_TIMEOUT)
        except requests.RequestException as e:
            print(f"    ! {url} attempt {attempt}: {e}")
            resp = None
        if resp is not None and resp.status_code == 200:
            return resp
        status = resp.status_code if resp is not None else "network-error"
        retryable = resp is None or resp.status_code == 429 or resp.status_code >= 500
        if not retryable or attempt == MAX_RETRIES:
            print(f"    ! {url} failed with HTTP {status}")
            return None
        wait = int(resp.headers.get("Retry-After", 0)) if resp is not None else 0
        time.sleep(max(wait, 2 ** attempt))
    return None


def fetch_feed(url: str, source_type: str, source_name: str, vehicle_hint: Optional[str],
               limit: int, max_entries: Optional[int] = None, extra: Optional[dict] = None) -> tuple[list[dict], bool]:
    """Fetches one RSS/Atom feed. Returns (articles, ok)."""
    resp = http_get(url, {"Accept": "application/rss+xml, application/atom+xml, application/xml;q=0.9, */*;q=0.5"})
    if resp is None:
        return [], False
    feed = feedparser.parse(resp.content)
    if feed.bozo and not feed.entries:
        print(f"    ! {source_name}: unparsable feed ({feed.bozo_exception})")
        return [], False
    articles = []
    entries = feed.entries[:max_entries] if max_entries else feed.entries
    for entry in entries:
        link = getattr(entry, "link", "") or ""
        title = clean_text(getattr(entry, "title", "") or "", 300)
        if not link or not title:
            continue
        articles.append({
            "title": title,
            "summary": clean_text(_entry_body(entry), limit),
            "link": link,
            "published": getattr(entry, "published", "") or now_iso(),
            "consulted_at": now_iso(),
            "agent_role": "review",
            "source_type": source_type,
            "source_name": source_name,
            "vehicle_hint": vehicle_hint,
            **(extra or {}),
        })
    print(f"    {source_name}: {len(articles)} entries")
    return articles, True


def fetch_forums(stats: dict) -> list[dict]:
    print("[Forums] Owner forums")
    articles: list[dict] = []
    for name, url, hint in FORUM_FEEDS:
        items, ok = fetch_feed(url, "forum", name, hint, FORUM_TEXT_LIMIT)
        _record_source(stats, name, ok, items)
        articles.extend(items)
    return articles


def _record_source(stats: dict, name: str, ok: bool, items: list[dict]) -> None:
    """Per-run source health: how many feeds worked, which failed, how many posts were fetched."""
    key = "sources_ok" if ok else "sources_failed"
    stats[key] = stats.get(key, 0) + 1
    if not ok:
        stats.setdefault("failed_sources", []).append(name)
    stats["fetched"] = stats.get("fetched", 0) + len(items)


def describe_source(article: dict) -> str:
    """Context line given to the LLM so owner posts without the car's name can still be attributed."""
    if article.get("source_type") != "forum":
        return ""
    hint = article.get("vehicle_hint")
    name = article.get("source_name", "an owners' forum")
    if hint:
        return (f"SOURCE CONTEXT: This is an owner post from {name}, a community dedicated to the {hint}. "
                f"If the post does not name a specific vehicle, assume it is about the {hint} "
                f"(use the most likely specific model if the hint is only a brand and the post makes it clear).")
    return (f"SOURCE CONTEXT: This is an owner post from {name}, a general EV owners' forum. "
            f"First-hand owner experiences (range, charging, faults, battery health, repairs) are valuable reports.")
