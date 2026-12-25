# AI-Native Arsenal (`arsenal/`)

This directory is the durable output of your AI-Native Hub loop. Every workflow card you practice and click **Adopt to Arsenal** on commits a standardized `SKILL.md` file into one of the six quadrant folders below.

## Quadrant Index

| Quadrant | Folder | Focus |
| :--- | :--- | :--- |
| Design & Specs | `arsenal/skills/design-specs/` | Schema/Proto-first RFCs, failure-mode contracts, interface design before code generation |
| Frontend (Angular) | `arsenal/skills/frontend-angular/` | Angular Signals state graphs, Standalone components, `ComponentHarness` contracts |
| Backend Services | `arsenal/skills/backend-services/` | Go / Kotlin / Python context-bounded package seams, concurrency safety, explicit error types |
| Database & SQL | `arsenal/skills/database-sql/` | Expand-contract zero-downtime migrations, Postgres `EXPLAIN` diagnostics, RLS hygiene |
| Testing & Evals | `arsenal/skills/testing-evals/` | Invariant-first Agent TDD, table-driven/property-based tests, regression harnesses |
| Standards & Harness | `arsenal/skills/standards-harness/` | Multi-persona CL review harnesses, `AGENTS.md` scoping, monorepo context pruning |

## Adopted Skills

- [`invariant-first-agent-tdd`](skills/testing-evals/invariant-first-agent-tdd/SKILL.md) — Lock behavioral invariants and edge-case tests before allowing an AI agent to author production code.
