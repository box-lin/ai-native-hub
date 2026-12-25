# AGENTS.md — AI-Native Hub Engineering Conventions

This monorepo implements **AI-Native Hub**: a \$0/month personal engineering evolution system that converts high-signal AI workflows into enterprise-ready practices (`Angular` + `Go` / `Kotlin` / `Python` + `Postgres`), reinforces them with 15-minute interactive Katas, and commits adopted skills directly into `arsenal/`.

## Monorepo Map

| Path | Responsibility |
| :--- | :--- |
| `apps/web/` | Angular 20 (Zoneless, Standalone, Signals) Web App / PWA & in-app Kata Workbench |
| `jetson/` | Jetson Orin Nano 8GB (`linux/arm64`) worker: host `uv` + `systemd` calling `agy` CLI + ephemeral air-gapped Docker sandboxes |
| `supabase/` | Declarative numbered Postgres + `pgvector` migrations, RLS policies, Realtime `sandbox_jobs` queue, and seed data |
| `arsenal/` | Adopted personal `SKILL.md` assets and master `arsenal/AGENTS.md` index committed from the Web App |

## Angular 20 Conventions (`apps/web/`)

- **Zoneless & Signals**: Use `signal()`, `computed()`, and `effect()` strictly; never mutate signals inside `effect()` without explicit guards.
- **Standalone & OnPush**: Every component must be standalone and use `ChangeDetectionStrategy.OnPush`.
- **Control Flow**: Prefer `@if`, `@for (...; track ...)`, and `@switch`. Keep templates free of arrow functions or complex side effects.
- **Strict TypeScript**: Avoid `any`; define explicit interfaces under `src/app/models/`.
- **Dynamic Runtime Imports**: Never statically bundle heavy WASM packages like `@electric-sql/pglite` through esbuild; load lazily via browser ESM with deterministic fallback.

## Python Conventions (`jetson/`)

- **Environment**: Manage dependencies with `uv` (`Python >= 3.11`). Keep dependencies pure-wheel where possible so `darwin/arm64` and `linux/arm64` stay in lockstep.
- **Validation**: Model all external feeds, LLM outputs, and runner payloads with strict Pydantic v2 models matching JSON schemas in `jetson/schemas/`.
- **Subprocess Safety**: Always run untrusted Kata tests inside ephemeral `--network=none`, `--read-only`, memory- and PID-capped Docker containers and reject any path traversal in uploaded file paths.
- **Testing**: Write unit tests in `jetson/tests/` runnable via `uv run pytest -v` without requiring network access or a live `agy` login.

## Database Conventions (`supabase/`)

- Schema changes belong in numbered SQL migrations under `supabase/migrations/` (e.g. `0001_init_ai_native_hub.sql`).
- Keep migrations idempotent where practical (`if not exists`, `on conflict do nothing` in `seed.sql`).
- Every table must enable Row Level Security (RLS) with explicit policies for `authenticated` and restricted read-only access for `anon` where needed.
