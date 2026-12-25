from __future__ import annotations

from datetime import datetime, timezone
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

Quadrant = Literal[
    "design_specs",
    "frontend_angular",
    "backend_services",
    "database_sql",
    "testing_evals",
    "standards_harness",
]

SandboxMode = Literal["spec_review", "browser_pglite", "jetson_runner"]
KataLanguage = Literal["angular", "go", "kotlin", "python", "sql"]
RunnerLanguage = Literal["go", "kotlin", "python"]


class RawArticle(BaseModel):
    model_config = ConfigDict(extra="ignore")

    url: str
    title: str
    source_name: str
    source_type: Literal["rss", "hn_algolia", "github_search"]
    content: str
    content_hash: str
    fetched_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class TriageResult(BaseModel):
    model_config = ConfigDict(extra="forbid")

    is_actionable_workflow: bool
    triage_score: int = Field(ge=0, le=10)
    quadrant: Quadrant
    triage_reason: str
    core_mechanism: str


class StackTranslation(BaseModel):
    model_config = ConfigDict(extra="forbid")

    angular: str
    go: str
    kotlin: str
    python: str


class KataFile(BaseModel):
    model_config = ConfigDict(extra="forbid")

    path: str
    content: str


class VerificationSuite(BaseModel):
    model_config = ConfigDict(extra="ignore")

    rubric: list[str] = Field(default_factory=list)
    test_command: str = ""
    assertion_sql: str = ""


class KataSpec(BaseModel):
    model_config = ConfigDict(extra="forbid")

    title: str
    duration_minutes: int = Field(default=15, ge=5, le=45)
    sandbox_mode: SandboxMode
    language: KataLanguage
    scenario: str
    constraints: list[str] = Field(min_length=1)
    starter_files: list[KataFile] = Field(min_length=1)
    verification_suite: VerificationSuite


class SynthesizedCard(BaseModel):
    model_config = ConfigDict(extra="forbid")

    slug: str = Field(pattern=r"^[a-z0-9]+(-[a-z0-9]+)*$")
    quadrant: Quadrant
    title: str
    summary: str
    enterprise_score: int = Field(ge=1, le=5)
    why_enterprise: str
    core_workflow: list[str] = Field(min_length=2, max_length=6)
    stack_translation: StackTranslation
    skill_draft: str
    kata: KataSpec
