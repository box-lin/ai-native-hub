from __future__ import annotations

import hashlib
import logging
from typing import Iterable

import feedparser
import httpx
from bs4 import BeautifulSoup

from .models import RawArticle
from .sources import CURATED_SOURCES, SourceDef

logger = logging.getLogger(__name__)

MAX_CONTENT_CHARS = 12_000
DEFAULT_HEADERS = {
    "User-Agent": "ai-native-hub-sentinel/0.1 (+https://github.com/box-lin/ai-native-hub)",
    "Accept": "application/json, application/atom+xml, application/rss+xml, text/html;q=0.9",
}


def strip_html(raw_html: str) -> str:
    soup = BeautifulSoup(raw_html or "", "html.parser")
    for tag in soup(["script", "style", "noscript"]):
        tag.decompose()
    text = soup.get_text(separator="\n", strip=True)
    return text[:MAX_CONTENT_CHARS]


def compute_hash(text: str) -> str:
    return hashlib.sha256(text.encode("utf-8", errors="ignore")).hexdigest()


async def _fetch_rss(client: httpx.AsyncClient, source: SourceDef) -> list[RawArticle]:
    resp = await client.get(source.url)
    resp.raise_for_status()
    parsed = feedparser.parse(resp.text)
    articles: list[RawArticle] = []
    for entry in parsed.entries[: source.max_items]:
        url = str(entry.get("link") or "").strip()
        title = str(entry.get("title") or "").strip()
        if not url or not title:
            continue
        body_parts: list[str] = []
        if entry.get("summary"):
            body_parts.append(str(entry["summary"]))
        for content_block in entry.get("content", []) or []:
            if isinstance(content_block, dict) and content_block.get("value"):
                body_parts.append(str(content_block["value"]))
        clean_text = strip_html("\n\n".join(body_parts)) or title
        articles.append(
            RawArticle(
                url=url,
                title=title,
                source_name=source.name,
                source_type="rss",
                content=clean_text,
                content_hash=compute_hash(clean_text),
            )
        )
    return articles


async def _fetch_hn_algolia(client: httpx.AsyncClient, source: SourceDef) -> list[RawArticle]:
    resp = await client.get(source.url)
    resp.raise_for_status()
    payload = resp.json()
    articles: list[RawArticle] = []
    for hit in (payload.get("hits") or [])[: source.max_items]:
        title = str(hit.get("title") or "").strip()
        url = str(hit.get("url") or "").strip()
        object_id = str(hit.get("objectID") or "").strip()
        if not url and object_id:
            url = f"https://news.ycombinator.com/item?id={object_id}"
        if not url or not title:
            continue
        story_text = strip_html(str(hit.get("story_text") or ""))
        points = hit.get("points", 0)
        comments = hit.get("num_comments", 0)
        content = (
            f"Title: {title}\nPoints: {points} | Comments: {comments}\nURL: {url}\n\n"
            f"{story_text}"
        )[:MAX_CONTENT_CHARS]
        articles.append(
            RawArticle(
                url=url,
                title=title,
                source_name=source.name,
                source_type="hn_algolia",
                content=content,
                content_hash=compute_hash(content),
            )
        )
    return articles


async def _fetch_github_search(client: httpx.AsyncClient, source: SourceDef) -> list[RawArticle]:
    resp = await client.get(source.url)
    resp.raise_for_status()
    payload = resp.json()
    articles: list[RawArticle] = []
    for repo in (payload.get("items") or [])[: source.max_items]:
        url = str(repo.get("html_url") or "").strip()
        full_name = str(repo.get("full_name") or "").strip()
        if not url or not full_name:
            continue
        desc = str(repo.get("description") or "").strip()
        stars = repo.get("stargazers_count", 0)
        language = repo.get("language") or "unknown"
        topics = ", ".join(repo.get("topics") or [])
        content = (
            f"Repository: {full_name}\nStars: {stars} | Primary Language: {language}\n"
            f"Topics: {topics}\nDescription: {desc}\nURL: {url}"
        )[:MAX_CONTENT_CHARS]
        articles.append(
            RawArticle(
                url=url,
                title=f"{full_name} — {desc[:90]}" if desc else full_name,
                source_name=source.name,
                source_type="github_search",
                content=content,
                content_hash=compute_hash(content),
            )
        )
    return articles


async def fetch_all_sources(
    sources: Iterable[SourceDef] = CURATED_SOURCES,
    timeout_sec: float = 15.0,
) -> list[RawArticle]:
    results: list[RawArticle] = []
    seen_urls: set[str] = set()
    async with httpx.AsyncClient(headers=DEFAULT_HEADERS, timeout=timeout_sec, follow_redirects=True) as client:
        for source in sources:
            try:
                if source.source_type == "rss":
                    items = await _fetch_rss(client, source)
                elif source.source_type == "hn_algolia":
                    items = await _fetch_hn_algolia(client, source)
                elif source.source_type == "github_search":
                    items = await _fetch_github_search(client, source)
                else:
                    continue
                for item in items:
                    if item.url not in seen_urls:
                        seen_urls.add(item.url)
                        results.append(item)
            except Exception as exc:
                logger.warning("Failed fetching source '%s': %s", source.name, exc)
    return results
