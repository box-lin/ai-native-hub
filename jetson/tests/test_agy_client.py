from __future__ import annotations

import json

import pytest

from sentinel.agy_client import extract_structured_payload
from sentinel.models import SynthesizedCard, TriageResult


SAMPLE_TRIAGE = {
    "is_actionable_workflow": True,
    "triage_score": 9,
    "quadrant": "testing_evals",
    "triage_reason": "Concrete invariant-first testing loop for coding agents.",
    "core_mechanism": "Freeze executable invariants before code emission.",
}


def test_extract_direct_json() -> None:
    parsed = extract_structured_payload(json.dumps(SAMPLE_TRIAGE), TriageResult)
    assert parsed.triage_score == 9
    assert parsed.quadrant == "testing_evals"
    assert parsed.is_actionable_workflow is True


def test_extract_envelope_json_string() -> None:
    envelope = {"status": "ok", "result": f"```json\n{json.dumps(SAMPLE_TRIAGE)}\n```"}
    parsed = extract_structured_payload(json.dumps(envelope), TriageResult)
    assert parsed.is_actionable_workflow is True
    assert parsed.core_mechanism == SAMPLE_TRIAGE["core_mechanism"]


def test_extract_with_preamble_and_fence() -> None:
    raw = f"INFO: invoking flash\n```json\n{json.dumps(SAMPLE_TRIAGE)}\n```\nDone."
    parsed = extract_structured_payload(raw, TriageResult)
    assert parsed.triage_score == 9


def test_extract_synthesized_card_validates_all_stacks() -> None:
    card_payload = {
        "slug": "invariant-agent-loop",
        "quadrant": "testing_evals",
        "title": "Invariant-First Agent Loop",
        "summary": "Lock invariants before asking an agent to implement.",
        "enterprise_score": 5,
        "why_enterprise": "Smaller PR review surface.",
        "core_workflow": ["Define invariants", "Write failing tests", "Implement until green"],
        "stack_translation": {
            "angular": "ComponentHarness specs",
            "go": "Table-driven -race tests",
            "kotlin": "Sealed interfaces + JUnit5",
            "python": "pytest + hypothesis",
        },
        "skill_draft": "---\nname: invariant-agent-loop\ndescription: Test\n---\n",
        "kata": {
            "title": "Lock 3 invariants",
            "duration_minutes": 15,
            "sandbox_mode": "jetson_runner",
            "language": "go",
            "scenario": "Test limiter invariants",
            "constraints": ["No negative tokens"],
            "starter_files": [{"path": "main_test.go", "content": "package main\n"}],
            "verification_suite": {"rubric": ["invariants"], "test_command": "go test ./..."},
        },
    }
    parsed = extract_structured_payload(
        json.dumps({"structured_output": card_payload}),
        SynthesizedCard,
    )
    assert parsed.slug == "invariant-agent-loop"
    assert parsed.kata.language == "go"


def test_extract_invalid_output_raises() -> None:
    with pytest.raises(ValueError):
        extract_structured_payload("not json at all", TriageResult)
