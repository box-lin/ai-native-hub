-- Starter seed data for AI-Native Hub (idempotent via ON CONFLICT DO NOTHING)

insert into workflow_cards (
    quadrant,
    slug,
    title,
    summary,
    source_url,
    source_name,
    enterprise_score,
    why_enterprise,
    core_workflow,
    stack_translation,
    skill_draft,
    status
)
values
(
    'testing_evals',
    'invariant-first-agent-tdd',
    'Invariant-First Agent TDD',
    'Freeze 3-5 non-negotiable behavioral invariants and executable tests before letting an AI agent author implementation code.',
    'https://go.dev/blog/testing',
    'Go Engineering Blog',
    5,
    'In large monorepos, reviewing a 40-line invariant test suite is vastly cheaper and safer than auditing 400 lines of AI-generated implementation code. Prevents silent concurrency bugs and shallow happy-path mocks.',
    '[
        "Enumerate 3-5 conservation, monotonicity, or failure-mode invariants before prompting for production code.",
        "Ask the agent to generate ONLY failing table-driven or property tests and audit them yourself.",
        "Lock the test file and let the agent iterate on the implementation until every test passes under strict race detection."
    ]'::jsonb,
    '{
        "angular": "Write ComponentHarness assertions over user-visible states, aria attributes, and emitted counts before letting the agent implement signal logic.",
        "go": "Use table-driven tests with injected clock func() time.Time and enforce go test -race -timeout 10s ./...",
        "kotlin": "Encode valid state transitions via sealed interfaces and assert invariants across deterministic coroutine dispatchers in JUnit 5.",
        "python": "Combine concrete pytest edge cases with hypothesis @given(...) property-based checks against frozen Pydantic models."
    }'::jsonb,
    E'---\nname: invariant-first-agent-tdd\ndescription: Lock behavioral invariants and executable tests before letting an AI agent write implementation code.\n---\n\n# Invariant-First Agent TDD\n\n1. Write 3-5 non-negotiable invariants.\n2. Generate failing executable tests first and review them.\n3. Lock the test file and let the agent implement until green under race/strict checks.\n',
    'adopted'
),
(
    'database_sql',
    'expand-contract-migration-audit',
    'Expand-Contract Zero-Downtime Migration Audit',
    'Require AI agents to decompose schema changes into backward-compatible expand, backfill, and contract phases verified on Postgres before merging.',
    'https://www.postgresql.org/docs/current/ddl-alter.html',
    'PostgreSQL Engineering Docs',
    5,
    'Single-step NOT NULL or column rename migrations take ACCESS EXCLUSIVE locks and break rolling deploys across active service replicas. Expand-contract prevents production incidents.',
    '[
        "Phase 1 (Expand): Add nullable column or shadow table without rewriting existing rows or blocking writers.",
        "Phase 2 (Dual-Write & Backfill): Deploy app dual-writes, backfill historical rows in bounded batches, and add NOT VALID constraints before VALIDATE CONSTRAINT.",
        "Phase 3 (Contract): Flip readers, monitor error budget, then drop legacy columns in a separate follow-up CL."
    ]'::jsonb,
    '{
        "angular": "Keep API DTO fields optional during rollout windows and guard templates on nullability with strict type narrowing.",
        "go": "Read new column with fallback COALESCE to legacy column inside sqlc/pgx repositories during transition deploys.",
        "kotlin": "Mark old data class properties @Deprecated during phase 2 while dual-writing both columns inside explicit transactions.",
        "python": "Write batched SQLAlchemy/asyncpg backfill jobs with cursor pagination and idempotent WHERE new_col IS NULL filters."
    }'::jsonb,
    E'---\nname: expand-contract-migration-audit\ndescription: Audit database migrations to enforce zero-downtime expand-contract rollout safety.\n---\n\n# Expand-Contract Migration Audit\n\nAlways split destructive or locking DDL into Expand, Backfill, and Contract phases verified in an isolated Postgres sandbox.\n',
    'unread'
),
(
    'frontend_angular',
    'signal-state-graph-harness',
    'Signal State Graph & Harness-Driven UI',
    'Replace cyclic effect() mutations with pure computed() derivations and validate Angular 20 UI contracts exclusively via ComponentHarness.',
    'https://blog.angular.dev/',
    'Angular Official Blog',
    5,
    'AI agents frequently emit cascading effect() chains that trigger ExpressionChanged glitches or infinite loops in zoneless Angular apps. Enforcing pure DAG derivations keeps state predictable at scale.',
    '[
        "Diagram the state DAG: raw input/signal sources at roots, pure computed() derivations in the middle, side-effectful effects only at leaf boundaries.",
        "Disallow writable signal .set()/.update() inside effect() unless strictly guarded by an external async boundary.",
        "Lock UI behavior with ComponentHarness selectors and role assertions rather than brittle CSS selectors."
    ]'::jsonb,
    '{
        "angular": "Prefer linkedSignal() and computed() over effect() synchronization; set ChangeDetectionStrategy.OnPush on every standalone component.",
        "go": "Mirror unidirectional data flow in backend view-model builders by separating pure transforms from I/O fetchers.",
        "kotlin": "Expose immutable StateFlow via combine/map operators instead of mutating MutableStateFlow inside collectors.",
        "python": "Model derived state as @computed_field properties on Pydantic v2 models rather than mutating dicts in post-init hooks."
    }'::jsonb,
    E'---\nname: signal-state-graph-harness\ndescription: Enforce acyclic Angular Signal derivations and ComponentHarness verification contracts.\n---\n\n# Signal State Graph & Harness-Driven UI\n\n1. Model state as a pure DAG using signal() and computed().\n2. Restrict effect() strictly to external I/O leaf boundaries.\n3. Verify user flows via ComponentHarness.\n',
    'unread'
)
on conflict (slug) do nothing;

insert into katas (
    card_id,
    title,
    duration_minutes,
    sandbox_mode,
    language,
    scenario,
    constraints,
    starter_files,
    verification_suite
)
select
    c.id,
    'Lock 4 Invariants for a Go Token-Bucket Limiter',
    15,
    'jetson_runner',
    'go',
    'Before asking an AI to optimize a token-bucket rate limiter, verify your invariant tests catch burst overflow, negative clock skew, and concurrent data races.',
    '[
        "Do not allow tokens to exceed burst capacity.",
        "Reject backward clock jumps without panicking or minting negative tokens.",
        "Inject a deterministic fake clock instead of time.Sleep."
    ]'::jsonb,
    '[
        {
            "path": "go.mod",
            "content": "module kata/limiter\n\ngo 1.23\n"
        },
        {
            "path": "limiter.go",
            "content": "package limiter\n\nimport (\n\t\"sync\"\n\t\"time\"\n)\n\ntype Limiter struct {\n\tmu       sync.Mutex\n\tcapacity float64\n\trate     float64\n\ttokens   float64\n\tlast     time.Time\n\tnow      func() time.Time\n}\n\nfunc New(capacity, rate float64, now func() time.Time) *Limiter {\n\tif now == nil {\n\t\tnow = time.Now\n\t}\n\treturn &Limiter{capacity: capacity, rate: rate, tokens: capacity, last: now(), now: now}\n}\n\nfunc (l *Limiter) Allow(n float64) bool {\n\tl.mu.Lock()\n\tdefer l.mu.Unlock()\n\tcur := l.now()\n\telapsed := cur.Sub(l.last).Seconds()\n\tif elapsed > 0 {\n\t\tl.tokens = min(l.capacity, l.tokens+elapsed*l.rate)\n\t\tl.last = cur\n\t}\n\tif n <= 0 || n > l.tokens {\n\t\treturn false\n\t}\n\tl.tokens -= n\n\treturn true\n}\n"
        },
        {
            "path": "limiter_test.go",
            "content": "package limiter\n\nimport (\n\t\"sync\"\n\t\"testing\"\n\t\"time\"\n)\n\nfunc TestLimiterInvariants(t *testing.T) {\n\tcur := time.Unix(1000, 0)\n\tlim := New(5, 2, func() time.Time { return cur })\n\tif !lim.Allow(5) {\n\t\tt.Fatalf(\"expected initial burst of 5 to pass\")\n\t}\n\tif lim.Allow(1) {\n\t\tt.Fatalf(\"expected 6th token to be denied\")\n\t}\n\t// Clock moves backwards: must not mint tokens\n\tcur = cur.Add(-10 * time.Second)\n\tif lim.Allow(1) {\n\t\tt.Fatalf(\"backward clock skew must not allow token\")\n\t}\n\t// Concurrent safety\n\tcur = cur.Add(12 * time.Second)\n\tvar wg sync.WaitGroup\n\tfor range 20 {\n\t\twg.Add(1)\n\t\tgo func() {\n\t\t\tdefer wg.Done()\n\t\t\t_ = lim.Allow(1)\n\t\t}()\n\t}\n\twg.Wait()\n}\n"
        }
    ]'::jsonb,
    '{"test_command": "go test -v -timeout 10s ./...", "rubric": ["Rejects burst overflow", "Handles negative clock skew", "Uses injected clock", "Passes concurrent execution"]}'::jsonb
from workflow_cards c
where c.slug = 'invariant-first-agent-tdd'
  and not exists (select 1 from katas k where k.card_id = c.id);

insert into katas (
    card_id,
    title,
    duration_minutes,
    sandbox_mode,
    language,
    scenario,
    constraints,
    starter_files,
    verification_suite
)
select
    c.id,
    'Zero-Downtime User Tier Migration in Live Postgres',
    15,
    'browser_pglite',
    'sql',
    'Migrate accounts.plan_name (nullable text) to a constrained accounts.tier column without failing on existing rows or breaking legacy readers.',
    '[
        "Keep legacy plan_name column intact during the expand phase.",
        "Backfill null values cleanly to ''free''.",
        "Add CHECK constraint restricting tier to free, pro, or enterprise."
    ]'::jsonb,
    '[
        {
            "path": "001_setup.sql",
            "content": "CREATE TABLE accounts (id SERIAL PRIMARY KEY, email TEXT NOT NULL, plan_name TEXT);\nINSERT INTO accounts (email, plan_name) VALUES (''a@example.com'', ''pro''), (''b@example.com'', NULL), (''c@example.com'', ''enterprise'');"
        },
        {
            "path": "002_migration.sql",
            "content": "-- Write your zero-downtime expand + backfill migration here:\nALTER TABLE accounts ADD COLUMN tier TEXT;\nUPDATE accounts SET tier = COALESCE(plan_name, ''free'') WHERE tier IS NULL;\nALTER TABLE accounts ALTER COLUMN tier SET NOT NULL;\nALTER TABLE accounts ADD CONSTRAINT chk_accounts_tier CHECK (tier IN (''free'', ''pro'', ''enterprise''));"
        }
    ]'::jsonb,
    '{"assertion_sql": "SELECT count(*) AS invalid_rows FROM accounts WHERE tier IS NULL OR tier NOT IN (''free'',''pro'',''enterprise'');", "rubric": ["Preserves legacy column", "Backfills NULL plan_name to free", "Applies CHECK constraint on tier"]}'::jsonb
from workflow_cards c
where c.slug = 'expand-contract-migration-audit'
  and not exists (select 1 from katas k where k.card_id = c.id);

insert into katas (
    card_id,
    title,
    duration_minutes,
    sandbox_mode,
    language,
    scenario,
    constraints,
    starter_files,
    verification_suite
)
select
    c.id,
    'Refactor Cyclic Angular Signal Effects into Pure DAG',
    15,
    'spec_review',
    'angular',
    'Write a strict Spec & Review prompt that eliminates two cascading effect() writes inside a Zoneless Angular 20 dashboard filter component.',
    '[
        "Prohibit signal .set() / .update() inside effect().",
        "Express filtered items and badge counts via pure computed().",
        "Specify at least 2 ComponentHarness verification assertions."
    ]'::jsonb,
    '[
        {
            "path": "filter-panel.component.ts",
            "content": "effect(() => {\n  const rows = this.allRows().filter(r => r.tag === this.selectedTag());\n  this.filteredRows.set(rows); // BAD: cascading write inside effect\n});\neffect(() => {\n  this.totalCount.set(this.filteredRows().length); // BAD: derived state stored in writable signal\n});"
        }
    ]'::jsonb,
    '{"rubric": ["forbid effect", "computed", "ComponentHarness", "OnPush", "immutable"]}'::jsonb
from workflow_cards c
where c.slug = 'signal-state-graph-harness'
  and not exists (select 1 from katas k where k.card_id = c.id);
