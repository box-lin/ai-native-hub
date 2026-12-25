from __future__ import annotations

import asyncio
import json
import re
from pathlib import Path
from typing import Protocol, TypeVar

from pydantic import BaseModel

from .models import (
    KataFile,
    KataSpec,
    RawArticle,
    StackTranslation,
    SynthesizedCard,
    TriageResult,
    VerificationSuite,
)

T = TypeVar("T", bound=BaseModel)

SCHEMAS_DIR = Path(__file__).resolve().parent.parent / "schemas"
TRIAGE_SCHEMA_PATH = SCHEMAS_DIR / "triage_schema.json"
KATA_CARD_SCHEMA_PATH = SCHEMAS_DIR / "kata_card_schema.json"

_ENVELOPE_KEYS = ("structured_output", "result", "response", "output", "data")
_CODE_FENCE_RE = re.compile(r"```(?:json)?\s*(\{.*\})\s*```", re.DOTALL)


def _strip_code_fence(text: str) -> str:
    match = _CODE_FENCE_RE.search(text.strip())
    return match.group(1).strip() if match else text.strip()


def extract_structured_payload(raw_stdout: str, model_cls: type[T]) -> T:
    """Parse structured JSON from agy CLI output across direct, enveloped, or fenced formats."""
    cleaned = _strip_code_fence(raw_stdout)
    try:
        parsed = json.loads(cleaned)
    except json.JSONDecodeError as exc:
        # Try locating the outermost JSON object if CLI printed preamble/log lines
        start = cleaned.find("{")
        end = cleaned.rfind("}")
        if start == -1 or end == -1 or end <= start:
            raise ValueError(f"Could not locate JSON payload in agy output: {exc}") from exc
        parsed = json.loads(cleaned[start : end + 1])

    # Direct match first
    try:
        return model_cls.model_validate(parsed)
    except Exception:
        pass

    # Envelope unwrapping (handles JSON strings nested inside envelope keys)
    if isinstance(parsed, dict):
        for key in _ENVELOPE_KEYS:
            if key not in parsed:
                continue
            inner = parsed[key]
            if isinstance(inner, str):
                inner_clean = _strip_code_fence(inner)
                try:
                    inner = json.loads(inner_clean)
                except json.JSONDecodeError:
                    continue
            try:
                return model_cls.model_validate(inner)
            except Exception:
                continue

    return model_cls.model_validate(parsed)


class AgentClient(Protocol):
    async def triage(self, article: RawArticle) -> TriageResult: ...
    async def synthesize(self, article: RawArticle, triage: TriageResult) -> SynthesizedCard: ...


class AgyHeadlessClient:
    """Invokes host `agy` CLI non-interactively using existing OAuth session."""

    def __init__(
        self,
        agy_bin: str = "agy",
        triage_model: str = "flash",
        synth_model: str = "",
        timeout_sec: int = 120,
    ) -> None:
        self.agy_bin = agy_bin
        self.triage_model = triage_model
        self.synth_model = synth_model
        self.timeout_sec = timeout_sec

    async def _run_structured(
        self,
        prompt: str,
        schema_path: Path,
        model: str,
        model_cls: type[T],
    ) -> T:
        cmd = [
            self.agy_bin,
            "-p",
            prompt,
            "--output-format",
            "json",
            "--json-schema",
            str(schema_path),
            "--disable-slash-commands",
        ]
        if model:
            cmd.extend(["--model", model])

        proc = await asyncio.create_subprocess_exec(
            *cmd,
            stdout=asyncio.subprocess.PIPE,
            stderr=asyncio.subprocess.PIPE,
        )
        try:
            stdout_bytes, stderr_bytes = await asyncio.wait_for(
                proc.communicate(),
                timeout=self.timeout_sec,
            )
        except asyncio.TimeoutError as exc:
            proc.kill()
            await proc.wait()
            raise TimeoutError(f"agy CLI timed out after {self.timeout_sec}s") from exc

        if proc.returncode != 0:
            err = stderr_bytes.decode("utf-8", errors="replace").strip()
            raise RuntimeError(f"agy CLI exited with code {proc.returncode}: {err}")

        raw_out = stdout_bytes.decode("utf-8", errors="replace")
        return extract_structured_payload(raw_out, model_cls)

    async def triage(self, article: RawArticle) -> TriageResult:
        prompt = (
            "You are a ruthless engineering signal filter for a senior software engineer working with "
            "Angular (Signals/Standalone), Go, Kotlin, Python, and Postgres.\n"
            "Score this item from 0 to 10 on whether it contains a concrete, repeatable AI-native "
            "software engineering workflow (NOT fundraising, benchmark hype, or toy landing-page demos).\n"
            "Reserve 8-10 strictly for techniques that improve design specs, frontend reliability, "
            "backend boundaries, database migrations, testing/evals, or code review standards.\n\n"
            f"Source: {article.source_name}\n"
            f"Title: {article.title}\n"
            f"URL: {article.url}\n\n"
            f"Content:\n{article.content}"
        )
        return await self._run_structured(
            prompt=prompt,
            schema_path=TRIAGE_SCHEMA_PATH,
            model=self.triage_model,
            model_cls=TriageResult,
        )

    async def synthesize(self, article: RawArticle, triage: TriageResult) -> SynthesizedCard:
        prompt = (
            "Translate the following high-signal AI engineering item into an enterprise-grade "
            "workflow card and a 15-minute interactive Kata.\n"
            "Strip toy-framework hype and explicitly map the mechanism to ALL four stacks:\n"
            "- Angular 20 (Zoneless, Signals, ComponentHarness)\n"
            "- Go (explicit interfaces, context, table-driven -race tests)\n"
            "- Kotlin (sealed interfaces, coroutines, JUnit 5)\n"
            "- Python (Pydantic v2, pytest, hypothesis)\n"
            "Include a ready-to-commit SKILL.md draft in `skill_draft` with valid YAML frontmatter "
            "(`name` and `description`). Choose sandbox_mode among `spec_review`, `browser_pglite`, "
            "or `jetson_runner`.\n\n"
            f"Triage Mechanism: {triage.core_mechanism}\n"
            f"Quadrant: {triage.quadrant}\n"
            f"Title: {article.title}\n"
            f"URL: {article.url}\n\n"
            f"Content:\n{article.content}"
        )
        return await self._run_structured(
            prompt=prompt,
            schema_path=KATA_CARD_SCHEMA_PATH,
            model=self.synth_model,
            model_cls=SynthesizedCard,
        )


def _slugify(value: str) -> str:
    slug = re.sub(r"[^a-z0-9]+", "-", value.lower()).strip("-")
    return slug[:48] or "workflow-practice"


class MockAgyClient:
    """Deterministic offline client for dry-run verification without agy installed."""

    async def triage(self, article: RawArticle) -> TriageResult:
        text = f"{article.title} {article.content}".lower()
        high_signal_keywords = (
            "agent",
            "tdd",
            "test",
            "eval",
            "sql",
            "migration",
            "angular",
            "signal",
            "go",
            "kotlin",
            "spec",
            "review",
            "harness",
            "agents.md",
            "skill.md",
        )
        hits = sum(1 for kw in high_signal_keywords if kw in text)
        score = min(10, 5 + hits)
        if "sql" in text or "migration" in text or "postgres" in text:
            quadrant = "database_sql"
        elif "angular" in text or "signal" in text:
            quadrant = "frontend_angular"
        elif "test" in text or "tdd" in text or "eval" in text:
            quadrant = "testing_evals"
        elif "spec" in text or "rfc" in text or "proto" in text:
            quadrant = "design_specs"
        elif "agents.md" in text or "review" in text or "harness" in text:
            quadrant = "standards_harness"
        else:
            quadrant = "backend_services"

        return TriageResult(
            is_actionable_workflow=score >= 8,
            triage_score=score,
            quadrant=quadrant,
            triage_reason=f"Matched {hits} engineering workflow keywords in mock triage.",
            core_mechanism="Constrain AI-generated edits behind explicit verifiable contracts.",
        )

    async def synthesize(self, article: RawArticle, triage: TriageResult) -> SynthesizedCard:
        slug = _slugify(article.title)
        skill_md = (
            f"---\nname: {slug}\n"
            f"description: Enterprise workflow distilled from {article.source_name}.\n---\n\n"
            f"# {article.title}\n\n"
            f"## Core Mechanism\n\n{triage.core_mechanism}\n\n"
            "## Steps\n\n"
            "1. Define explicit interface and failure-mode invariants.\n"
            "2. Constrain the agent to a narrow module boundary.\n"
            "3. Verify changes with automated tests before merging.\n"
        )
        return SynthesizedCard(
            slug=slug,
            quadrant=triage.quadrant,
            title=article.title[:90],
            summary=f"Mock synthesized workflow from {article.source_name}: {triage.core_mechanism}",
            enterprise_score=4,
            why_enterprise=(
                "Separates contract specification from AI code emission so large monorepo "
                "reviewers only audit small invariants and deterministic verification suites."
            ),
            core_workflow=[
                "Capture explicit behavioral invariants and failure modes before prompting for code.",
                "Restrict agent write scope to one cohesive package or standalone component seam.",
                "Verify outputs automatically via race-checked unit tests or schema assertions.",
            ],
            stack_translation=StackTranslation(
                angular="Use Zoneless Angular 20 Signals + computed() DAGs and lock behavior with ComponentHarness.",
                go="Expose minimal package interfaces and validate concurrency via table-driven `go test -race ./...`.",
                kotlin="Encode legal state transitions as sealed interfaces and verify in JUnit 5.",
                python="Freeze schemas with Pydantic v2 and check invariants with pytest + hypothesis.",
            ),
            skill_draft=skill_md,
            kata=KataSpec(
                title=f"15-min Practice: {article.title[:50]}",
                duration_minutes=15,
                sandbox_mode="spec_review",
                language="go",
                scenario=f"Draft a strict contract and review checklist applying: {triage.core_mechanism}",
                constraints=[
                    "Define at least 3 explicit invariants.",
                    "Include at least 1 negative/failure-mode assertion.",
                    "Keep module context boundary minimal.",
                ],
                starter_files=[
                    KataFile(
                        path="contract_brief.md",
                        content=f"# Brief\n\nSource: {article.url}\nTask: Define invariants before implementation.\n",
                    )
                ],
                verification_suite=VerificationSuite(
                    rubric=["invariants", "failure mode", "boundary", "test"],
                    test_command="go test -v ./...",
                ),
            ),
        )
