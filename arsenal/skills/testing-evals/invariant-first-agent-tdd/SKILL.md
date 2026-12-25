---
name: invariant-first-agent-tdd
description: Lock behavioral invariants and executable tests before letting an AI agent write implementation code. Prevents silent logic bugs, race conditions, and shallow happy-path implementations across Go, Python, Kotlin, and Angular.
---

# Invariant-First Agent TDD

Use this workflow whenever delegating non-trivial state machines, concurrency primitives, financial/accounting logic, or complex UI interactions to an AI coding agent.

## Core Workflow

1. **Freeze the Contract & 3–5 Non-Negotiable Invariants**
   - Before requesting implementation code, write down invariants that must *always* hold (conservation laws, monotonicity, idempotency, bounded latency/memory, or illegal state transitions).
2. **Generate Failing Executable Tests First**
   - Instruct the agent to write *only* the test suite encoding those invariants and verify the suite fails against a stub implementation.
   - Review the tests yourself — tests are far shorter and easier to audit than implementation code.
3. **Grant Implementation Autonomy Against the Locked Tests**
   - Only after you approve the test file, instruct the agent to implement the module without modifying the locked test file until every test passes cleanly (including race/strict detectors).

## Stack-Specific Idioms

### Go (`testing` + `-race`)
- Express invariants as table-driven tests (`[]struct{ name string; ... }`) covering zero-values, boundary capacities, and concurrent access under `go test -race ./...`.
- Require explicit clock injection (`func() time.Time`) so rate limiters and TTL caches are deterministic.

### Python (`pytest` + `hypothesis`)
- Pair concrete boundary cases with `@given(...)` property-based tests in `hypothesis` to uncover counterexamples the author never imagined.
- Freeze inputs with `pydantic` or `frozen=True` dataclasses to simplify invariant checks.

### Kotlin (`JUnit 5` / `Kotest`)
- Model legal states with `sealed interface` hierarchies so invalid transitions fail at compile time.
- Verify concurrent state transitions with deterministic dispatchers and assert post-conditions across repeated runs.

### Angular 20 (`ComponentHarness` + Signals)
- Lock user-visible invariants through `ComponentHarness` queries (disabled states, aria roles, emitted counts, rendered rows) instead of asserting internal component fields.
- Test rapid signal input updates and verify derived `computed()` outputs stay consistent without cyclic `effect()` mutations.

## Guardrails

- Never let the agent edit both the locked invariant test file and the production file in the same turn.
- Require at least one negative/failure-mode assertion (invalid input, timeout, or exhausted quota) for every happy-path assertion.
- Reject mock-heavy tests that merely mirror the implementation's call order instead of asserting state or output invariants.
