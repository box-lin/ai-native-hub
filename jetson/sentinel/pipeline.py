from __future__ import annotations

import argparse
import asyncio
import json
import logging
import os
from typing import Any

from dotenv import load_dotenv

from .agy_client import AgentClient, AgyHeadlessClient, MockAgyClient
from .fetcher import fetch_all_sources
from .models import RawArticle, SynthesizedCard, TriageResult

logger = logging.getLogger(__name__)


def _create_supabase_client() -> Any | None:
    url = os.getenv("SUPABASE_URL", "").strip()
    key = os.getenv("SUPABASE_SERVICE_ROLE_KEY", "").strip()
    if not url or not key or "your-project-ref" in url:
        return None
    from supabase import create_client

    return create_client(url, key)


def _fetch_existing_urls(sb: Any) -> set[str]:
    resp = sb.table("raw_items").select("url").execute()
    return {row["url"] for row in (resp.data or []) if "url" in row}


def _persist_raw_item(sb: Any, article: RawArticle, triage: TriageResult) -> str | None:
    row = {
        "url": article.url,
        "title": article.title,
        "source_name": article.source_name,
        "source_type": article.source_type,
        "content_hash": article.content_hash,
        "triage_score": triage.triage_score,
        "triage_reason": triage.triage_reason,
    }
    resp = sb.table("raw_items").upsert(row, on_conflict="url").execute()
    data = resp.data or []
    return data[0]["id"] if data else None


def _persist_card_and_kata(
    sb: Any,
    raw_item_id: str | None,
    article: RawArticle,
    card: SynthesizedCard,
) -> None:
    card_row = {
        "raw_item_id": raw_item_id,
        "quadrant": card.quadrant,
        "slug": card.slug,
        "title": card.title,
        "summary": card.summary,
        "source_url": article.url,
        "source_name": article.source_name,
        "enterprise_score": card.enterprise_score,
        "why_enterprise": card.why_enterprise,
        "core_workflow": card.core_workflow,
        "stack_translation": card.stack_translation.model_dump(),
        "skill_draft": card.skill_draft,
        "status": "unread",
    }
    resp = sb.table("workflow_cards").upsert(card_row, on_conflict="slug").execute()
    if not resp.data:
        return
    card_id = resp.data[0]["id"]

    existing_kata = sb.table("katas").select("id").eq("card_id", card_id).limit(1).execute()
    if existing_kata.data:
        return

    kata = card.kata
    kata_row = {
        "card_id": card_id,
        "title": kata.title,
        "duration_minutes": kata.duration_minutes,
        "sandbox_mode": kata.sandbox_mode,
        "language": kata.language,
        "scenario": kata.scenario,
        "constraints": kata.constraints,
        "starter_files": [f.model_dump() for f in kata.starter_files],
        "verification_suite": kata.verification_suite.model_dump(),
    }
    sb.table("katas").insert(kata_row).execute()


async def run_pipeline(
    articles: list[RawArticle],
    agent_client: AgentClient,
    min_score: int = 8,
    max_synth: int = 5,
    dry_run: bool = False,
    sb: Any | None = None,
) -> dict[str, Any]:
    existing_urls = _fetch_existing_urls(sb) if (sb and not dry_run) else set()
    candidates = [a for a in articles if a.url not in existing_urls]

    triaged: list[dict[str, Any]] = []
    synthesized: list[dict[str, Any]] = []

    for article in candidates:
        try:
            triage = await agent_client.triage(article)
        except Exception as exc:
            logger.warning("Triage failed for %s: %s", article.url, exc)
            continue

        triaged.append(
            {
                "url": article.url,
                "title": article.title,
                "score": triage.triage_score,
                "actionable": triage.is_actionable_workflow,
                "quadrant": triage.quadrant,
                "reason": triage.triage_reason,
            }
        )

        raw_item_id: str | None = None
        if sb and not dry_run:
            raw_item_id = _persist_raw_item(sb, article, triage)

        if not triage.is_actionable_workflow or triage.triage_score < min_score:
            continue

        if len(synthesized) >= max_synth:
            continue

        try:
            card = await agent_client.synthesize(article, triage)
        except Exception as exc:
            logger.warning("Synthesis failed for %s: %s", article.url, exc)
            continue

        if sb and not dry_run:
            _persist_card_and_kata(sb, raw_item_id, article, card)

        synthesized.append(card.model_dump())

    return {
        "fetched_count": len(articles),
        "skipped_existing_count": len(articles) - len(candidates),
        "triaged_count": len(triaged),
        "synthesized_count": len(synthesized),
        "triaged": triaged,
        "synthesized": synthesized,
    }


def _sample_offline_articles() -> list[RawArticle]:
    return [
        RawArticle(
            url="https://example.com/invariant-tdd-agents",
            title="Invariant-First TDD for Go & Kotlin Coding Agents",
            source_name="Offline Sample",
            source_type="rss",
            content=(
                "Write table-driven invariant tests first and freeze the test harness "
                "before letting an agent implement concurrent backend logic in Go or Kotlin."
            ),
            content_hash="sample-1",
        ),
        RawArticle(
            url="https://example.com/ai-funding-round",
            title="Startup Raises $200M for AI Coding Slides",
            source_name="Offline Sample",
            source_type="rss",
            content="A company announced a large venture fundraising round today.",
            content_hash="sample-2",
        ),
        RawArticle(
            url="https://example.com/angular-signals-harness",
            title="Eliminating Cyclic Effect Bugs in Angular Signal Graphs with ComponentHarness",
            source_name="Offline Sample",
            source_type="rss",
            content=(
                "How to enforce acyclic computed() derivations and validate UI invariants "
                "through Angular ComponentHarness specs with coding agents."
            ),
            content_hash="sample-3",
        ),
    ]


async def _main_async() -> None:
    load_dotenv()
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")

    parser = argparse.ArgumentParser(description="AI-Native Hub Jetson sentinel pipeline")
    parser.add_argument("--dry-run", action="store_true", help="Do not write to Supabase; print JSON report.")
    parser.add_argument("--mock-agy", action="store_true", help="Use deterministic mock agy client for testing.")
    parser.add_argument("--offline", action="store_true", help="Use built-in sample articles instead of network feeds.")
    parser.add_argument("--limit", type=int, default=int(os.getenv("MAX_SYNTH_PER_RUN", "5")))
    parser.add_argument("--min-score", type=int, default=int(os.getenv("TRIAGE_MIN_SCORE", "8")))
    args = parser.parse_args()

    if args.offline:
        articles = _sample_offline_articles()
    else:
        articles = await fetch_all_sources()
        if not articles and args.mock_agy:
            logger.info("No live feed articles fetched; falling back to sample offline articles.")
            articles = _sample_offline_articles()

    agent_client: AgentClient
    if args.mock_agy:
        agent_client = MockAgyClient()
    else:
        agent_client = AgyHeadlessClient(
            agy_bin=os.getenv("AGY_BIN", "agy"),
            triage_model=os.getenv("AGY_TRIAGE_MODEL", "flash"),
            synth_model=os.getenv("AGY_SYNTH_MODEL", ""),
        )

    sb = None if args.dry_run else _create_supabase_client()
    report = await run_pipeline(
        articles=articles,
        agent_client=agent_client,
        min_score=args.min_score,
        max_synth=args.limit,
        dry_run=args.dry_run,
        sb=sb,
    )
    print(json.dumps(report, indent=2, ensure_ascii=False))


if __name__ == "__main__":
    asyncio.run(_main_async())
