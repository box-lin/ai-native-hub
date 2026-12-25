from __future__ import annotations

from sentinel.agy_client import MockAgyClient
from sentinel.models import RawArticle
from sentinel.pipeline import run_pipeline


async def test_pipeline_filters_low_signal_and_synthesizes_high_signal() -> None:
    articles = [
        RawArticle(
            url="https://example.com/high-signal-tdd",
            title="Invariant TDD for Go & Angular Signals with AGENTS.md Harness",
            source_name="Test Feed",
            source_type="rss",
            content="Detailed workflow for test-driven agent review and sql migration safety.",
            content_hash="h1",
        ),
        RawArticle(
            url="https://example.com/low-signal-funding",
            title="Startup Raises Mega Seed Round",
            source_name="Noise Feed",
            source_type="rss",
            content="Funding announcement with zero engineering workflow.",
            content_hash="h2",
        ),
    ]

    report = await run_pipeline(
        articles=articles,
        agent_client=MockAgyClient(),
        min_score=8,
        max_synth=5,
        dry_run=True,
    )

    assert report["fetched_count"] == 2
    assert report["triaged_count"] == 2
    assert report["synthesized_count"] == 1
    assert report["synthesized"][0]["stack_translation"]["angular"]
    assert report["synthesized"][0]["stack_translation"]["go"]
    assert report["synthesized"][0]["stack_translation"]["kotlin"]
    assert report["synthesized"][0]["stack_translation"]["python"]
