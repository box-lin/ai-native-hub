from __future__ import annotations

from dataclasses import dataclass
from typing import Literal


@dataclass(frozen=True)
class SourceDef:
    name: str
    source_type: Literal["rss", "hn_algolia", "github_search"]
    url: str
    max_items: int = 8


CURATED_SOURCES: tuple[SourceDef, ...] = (
    SourceDef(
        name="Hacker News AI Engineering",
        source_type="hn_algolia",
        url=(
            "https://hn.algolia.com/api/v1/search_by_date"
            "?tags=story&numericFilters=points>80"
            "&query=(AGENTS.md%20OR%20%22coding%20agent%22%20OR%20evals%20OR%20TDD%20OR%20mcp)"
        ),
        max_items=10,
    ),
    SourceDef(
        name="GitHub AGENTS.md & SKILL.md Repos",
        source_type="github_search",
        url=(
            "https://api.github.com/search/repositories"
            "?q=(AGENTS.md+OR+SKILL.md)+stars:>200&sort=updated&order=desc&per_page=8"
        ),
        max_items=8,
    ),
    SourceDef(
        name="Simon Willison",
        source_type="rss",
        url="https://simonwillison.net/atom/everything/",
        max_items=6,
    ),
    SourceDef(
        name="Go Official Blog",
        source_type="rss",
        url="https://go.dev/blog/feed.atom",
        max_items=4,
    ),
    SourceDef(
        name="Kotlin Official Blog",
        source_type="rss",
        url="https://blog.jetbrains.com/kotlin/feed/",
        max_items=4,
    ),
    SourceDef(
        name="Angular Official Blog",
        source_type="rss",
        url="https://blog.angular.dev/feed",
        max_items=4,
    ),
    SourceDef(
        name="Google Testing Blog",
        source_type="rss",
        url="https://testing.googleblog.com/feeds/posts/default",
        max_items=4,
    ),
)
