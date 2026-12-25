import { Kata, WorkflowCard } from '../models/hub.models';

export const SEED_CARDS: WorkflowCard[] = [
  {
    id: 'seed-card-testing',
    quadrant: 'testing_evals',
    slug: 'invariant-first-agent-tdd',
    title: 'Invariant-First Agent TDD',
    summary:
      'Freeze 3–5 non-negotiable behavioral invariants and executable tests before letting an AI agent author production code.',
    sourceUrl: 'https://go.dev/blog/testing',
    sourceName: 'Go Engineering Blog',
    enterpriseScore: 5,
    whyEnterprise:
      'Reviewing a 40-line invariant test suite is dramatically cheaper and safer than auditing 400 lines of AI-generated implementation code. Eliminates silent race conditions and shallow mocks.',
    coreWorkflow: [
      'Enumerate 3–5 conservation, monotonicity, or failure-mode invariants before prompting for implementation.',
      'Ask the agent to author ONLY failing table-driven or property tests, and audit them yourself.',
      'Lock the test file and grant implementation autonomy until every check passes under strict race detection.',
    ],
    stackTranslation: {
      angular:
        'Lock user-visible contracts via ComponentHarness assertions (roles, disabled states, emitted counts) before implementing signal logic.',
      go: 'Use table-driven tests with injected clock func() time.Time and enforce `go test -race -timeout 10s ./...`.',
      kotlin:
        'Encode legal transitions with sealed interfaces and verify invariants across deterministic coroutine dispatchers in JUnit 5.',
      python:
        'Pair concrete pytest edge cases with hypothesis `@given(...)` property-based tests against frozen Pydantic v2 models.',
    },
    skillDraft: `---
name: invariant-first-agent-tdd
description: Lock behavioral invariants and executable tests before letting an AI agent write implementation code.
---

# Invariant-First Agent TDD

## Workflow
1. Write 3–5 non-negotiable invariants (conservation, monotonicity, illegal transitions, failure modes).
2. Generate failing executable tests first and review them yourself.
3. Lock the test file and let the agent implement until all tests pass under strict race/type checks.

## Stack Checks
- **Go**: \`go test -race -timeout 10s ./...\` with injected clock.
- **Python**: \`pytest\` + \`hypothesis\` property checks.
- **Kotlin**: Sealed interfaces + JUnit 5 deterministic dispatchers.
- **Angular 20**: \`ComponentHarness\` user-visible state assertions.
`,
    status: 'adopted',
    createdAt: '2026-12-25T04:00:00Z',
  },
  {
    id: 'seed-card-angular',
    quadrant: 'frontend_angular',
    slug: 'signal-state-graph-harness',
    title: 'Signal State Graph & Harness-Driven UI',
    summary:
      'Replace cascading effect() mutations with pure computed() DAG derivations and validate Angular 20 UI contracts exclusively via ComponentHarness.',
    sourceUrl: 'https://blog.angular.dev/',
    sourceName: 'Angular Official Blog',
    enterpriseScore: 5,
    whyEnterprise:
      'AI agents often emit chained effect() writes that introduce glitches or infinite loops in zoneless Angular apps. Enforcing pure acyclic derivations makes UI state trivial to reason about and review.',
    coreWorkflow: [
      'Separate raw source signals at roots, pure computed() derivations in the middle, and side-effectful effects strictly at leaf boundaries.',
      'Forbid writable signal .set() / .update() inside effect() unless explicitly guarded by an external async I/O boundary.',
      'Assert rendered DOM behavior exclusively via ComponentHarness selectors and ARIA roles instead of brittle CSS classes.',
    ],
    stackTranslation: {
      angular:
        'Enforce ChangeDetectionStrategy.OnPush, standalone components, `@if`/`@for (...; track ...)`, and `computed()`/`linkedSignal()` over effect syncing.',
      go: 'Mirror unidirectional flow in backend view-model builders: separate pure domain transforms from I/O fetchers.',
      kotlin:
        'Expose immutable `StateFlow` pipelines built with `combine`/`map` instead of mutating `MutableStateFlow` inside collectors.',
      python:
        'Model derived state as `@computed_field` properties on frozen Pydantic v2 schemas rather than mutating dicts in post-init hooks.',
    },
    skillDraft: `---
name: signal-state-graph-harness
description: Enforce acyclic Angular 20 Signal derivations and ComponentHarness verification contracts.
---

# Signal State Graph & Harness-Driven UI

## Workflow
1. Model state as a pure DAG using \`signal()\` sources and \`computed()\` derivations.
2. Restrict \`effect()\` strictly to external async/DOM/storage leaf boundaries.
3. Verify all user-facing behavior through Angular \`ComponentHarness\`.
`,
    status: 'unread',
    createdAt: '2026-12-24T04:00:00Z',
  },
  {
    id: 'seed-card-database',
    quadrant: 'database_sql',
    slug: 'expand-contract-migration-audit',
    title: 'Expand-Contract Zero-Downtime Migration Audit',
    summary:
      'Force AI agents to decompose risky Postgres DDL changes into backward-compatible expand, backfill, and contract phases verified on live Postgres.',
    sourceUrl: 'https://www.postgresql.org/docs/current/ddl-alter.html',
    sourceName: 'PostgreSQL Engineering Docs',
    enterpriseScore: 5,
    whyEnterprise:
      'Single-step column renames or eager NOT NULL constraints acquire ACCESS EXCLUSIVE locks and break rolling deploys. Expand-contract keeps old and new service replicas safe simultaneously.',
    coreWorkflow: [
      'Expand: add nullable column or shadow table without rewriting existing rows or blocking writers.',
      'Dual-write & Backfill: deploy dual-write code, backfill historical rows in idempotent bounded batches, add NOT VALID constraints then VALIDATE CONSTRAINT.',
      'Contract: switch readers after soak period and drop legacy columns in an isolated follow-up CL.',
    ],
    stackTranslation: {
      angular:
        'Keep API DTO fields optional during rollout windows and rely on strict null narrowing in Angular templates.',
      go: 'Read new column with `COALESCE(new_col, legacy_col)` fallback inside `pgx`/`sqlc` repositories during transition deploys.',
      kotlin:
        'Mark old data class fields `@Deprecated` during Phase 2 while dual-writing inside explicit database transactions.',
      python:
        'Run cursor-paginated backfill scripts using idempotent `WHERE new_col IS NULL` batches.',
    },
    skillDraft: `---
name: expand-contract-migration-audit
description: Audit Postgres migrations to enforce zero-downtime expand-contract rollout safety.
---

# Expand-Contract Migration Audit

## Workflow
1. Expand: add nullable columns without table rewrites.
2. Backfill: dual-write and backfill NULL rows idempotently in batches.
3. Validate: add \`CHECK ... NOT VALID\` then \`VALIDATE CONSTRAINT\`.
4. Contract: drop legacy column only in a follow-up migration after readers switch.
`,
    status: 'unread',
    createdAt: '2026-12-23T04:00:00Z',
  },
  {
    id: 'seed-card-backend',
    quadrant: 'backend_services',
    slug: 'context-bounded-package-seams',
    title: 'Context-Bounded Package Seams for Agentic Refactors',
    summary:
      'Design narrow interface seams and sealed result types so coding agents can modify service implementations cleanly within <4k context tokens.',
    sourceUrl: 'https://blog.jetbrains.com/kotlin/',
    sourceName: 'Kotlin Engineering Blog',
    enterpriseScore: 4,
    whyEnterprise:
      'Agents hallucinate and introduce regressions when forced to read 15 cross-coupled service files per change. Explicit seams shrink blast radius for both human reviewers and automated agents.',
    coreWorkflow: [
      'Define a single cohesive contract file containing input/output DTOs and explicit failure cases.',
      'Keep concrete persistence, HTTP, and retry implementations behind small unexported package adapters.',
      'Direct agents to edit only one implementation seam plus its contract test suite per CL.',
    ],
    stackTranslation: {
      angular:
        'Isolate feature API adapters behind `InjectionToken` + thin signal store facades so components never import raw HTTP clients.',
      go: 'Define minimal consumer-owned interfaces (`type Store interface { ... }`) in the caller package.',
      kotlin:
        'Use `sealed interface Result` for domain failures instead of throwing unchecked exceptions across module boundaries.',
      python:
        'Define `typing.Protocol` boundaries with strict Pydantic v2 payloads and avoid global singleton imports.',
    },
    skillDraft: `---
name: context-bounded-package-seams
description: Structure backend services behind explicit sealed contracts so agents operate within small context windows.
---

# Context-Bounded Package Seams

1. Put DTOs, interfaces, and explicit failure cases in one small contract file.
2. Hide transport and storage details behind narrow package-local adapters.
3. Scope each agent task to a single implementation seam plus contract tests.
`,
    status: 'unread',
    createdAt: '2026-12-22T04:00:00Z',
  },
  {
    id: 'seed-card-design',
    quadrant: 'design_specs',
    slug: 'executable-schema-rfc-before-code',
    title: 'Executable Schema RFC Before Code',
    summary:
      'Turn ambiguous feature briefs into an idempotent request/response schema, state matrix, and failure-mode spec before asking an agent to scaffold code.',
    sourceUrl: 'https://testing.googleblog.com/',
    sourceName: 'Google Engineering Practices',
    enterpriseScore: 5,
    whyEnterprise:
      'Ambiguity compounds exponentially during code generation. Fixing a missing idempotency key or retry semantics in a 1-page RFC takes 2 minutes instead of a week of production bug fixes.',
    coreWorkflow: [
      'Capture the API schema (Proto / OpenAPI / Pydantic) and exact error codes first.',
      'Complete a mandatory failure-mode matrix: duplicate delivery, timeout, partial write, auth mismatch.',
      'Generate implementation stubs and contract tests directly from the approved RFC.',
    ],
    stackTranslation: {
      angular:
        'Specify loading, empty, error, and optimistic-rollback UI states explicitly in the component spec before generating templates.',
      go: 'Define `.proto` or typed request structs with explicit `context.Context` cancellation and idempotency keys.',
      kotlin:
        'Encode webhook lifecycle states (`Received`, `Duplicate`, `Processed`, `RetryableError`) as sealed classes.',
      python:
        'Author strict Pydantic v2 schemas (`extra="forbid"`) with JSON Schema export as the single source of truth.',
    },
    skillDraft: `---
name: executable-schema-rfc-before-code
description: Author strict schema contracts and failure-mode matrices before delegating implementation to AI agents.
---

# Executable Schema RFC Before Code

1. Freeze wire schema and error codes before writing service code.
2. Explicitly document idempotency, timeout, partial-write, and retry behavior.
3. Generate contract tests and stubs from the approved schema.
`,
    status: 'unread',
    createdAt: '2026-12-21T04:00:00Z',
  },
  {
    id: 'seed-card-standards',
    quadrant: 'standards_harness',
    slug: 'adversarial-multi-persona-cl-review',
    title: 'Adversarial Multi-Persona CL Review Harness',
    summary:
      'Run three narrow adversarial reviewer prompts (Architecture, Failure Modes, Minimalism) over every AI-generated diff before opening a CL.',
    sourceUrl: 'https://simonwillison.net/',
    sourceName: 'Simon Willison Weblog',
    enterpriseScore: 4,
    whyEnterprise:
      'Asking one generalist prompt to "review this code" yields vague praise. Splitting critique across orthogonal personas reliably surfaces concurrency leaks, dead abstractions, and boundary violations.',
    coreWorkflow: [
      'Persona 1 (Architecture): check dependency direction, seam leakage, and API surface growth.',
      'Persona 2 (Failure Modes & Concurrency): hunt for nil/null derefs, unclosed resources, goroutine leaks, and non-idempotent retries.',
      'Persona 3 (Minimalism / YAGNI): strip speculative abstractions, duplicate helpers, and bloated diff hunks.',
    ],
    stackTranslation: {
      angular:
        'Audit templates for arrow functions, missing `track` expressions, missing `OnPush`, and unguarded signal mutations inside `effect()`.',
      go: 'Check `context` propagation, `defer Close()`, mutex lock scope, and table-driven error-path test coverage.',
      kotlin:
        'Verify structured concurrency scopes, non-blocking dispatcher usage, and exhaustive `when` expressions.',
      python:
        'Audit subprocess sanitization, timeout cleanup, Pydantic strict validation, and async blocking calls.',
    },
    skillDraft: `---
name: adversarial-multi-persona-cl-review
description: Run three focused adversarial review personas over AI-generated diffs prior to human review.
---

# Adversarial Multi-Persona CL Review Harness

1. **Architecture Critic**: Verify seam boundaries and dependency direction.
2. **Failure/Concurrency Critic**: Hunt leaks, race conditions, timeouts, and non-idempotent retries.
3. **Minimalism Critic**: Remove unnecessary abstractions and shrink diff size.
`,
    status: 'unread',
    createdAt: '2026-12-20T04:00:00Z',
  },
];

export const SEED_KATAS: Kata[] = [
  {
    id: 'seed-kata-testing',
    cardId: 'seed-card-testing',
    title: 'Lock 4 Invariants for a Go Token-Bucket Limiter',
    durationMinutes: 15,
    sandboxMode: 'jetson_runner',
    language: 'go',
    scenario:
      'Before letting an AI optimize a rate limiter, verify your invariant test suite blocks burst overflow, backward clock skew, and concurrent data races.',
    constraints: [
      'Tokens must never exceed burst capacity.',
      'Backward clock jumps must not mint negative or bonus tokens.',
      'Use an injected fake clock instead of time.Sleep.',
    ],
    starterFiles: [
      {
        path: 'go.mod',
        content: 'module kata/limiter\n\ngo 1.23\n',
      },
      {
        path: 'limiter.go',
        content: `package limiter

import (
\t"sync"
\t"time"
)

type Limiter struct {
\tmu       sync.Mutex
\tcapacity float64
\trate     float64
\ttokens   float64
\tlast     time.Time
\tnow      func() time.Time
}

func New(capacity, rate float64, now func() time.Time) *Limiter {
\tif now == nil {
\t\tnow = time.Now
\t}
\treturn &Limiter{capacity: capacity, rate: rate, tokens: capacity, last: now(), now: now}
}

func (l *Limiter) Allow(n float64) bool {
\tl.mu.Lock()
\tdefer l.mu.Unlock()
\tcur := l.now()
\telapsed := cur.Sub(l.last).Seconds()
\tif elapsed > 0 {
\t\tl.tokens = min(l.capacity, l.tokens+elapsed*l.rate)
\t\tl.last = cur
\t}
\tif n <= 0 || n > l.tokens {
\t\treturn false
\t}
\tl.tokens -= n
\treturn true
}
`,
      },
      {
        path: 'limiter_test.go',
        content: `package limiter

import (
\t"sync"
\t"testing"
\t"time"
)

func TestLimiterInvariants(t *testing.T) {
\tcur := time.Unix(1000, 0)
\tlim := New(5, 2, func() time.Time { return cur })

\tif !lim.Allow(5) {
\t\tt.Fatalf("expected initial burst of 5 to succeed")
\t}
\tif lim.Allow(1) {
\t\tt.Fatalf("expected 6th token to be denied")
\t}

\t// Clock jumps backward: must never mint tokens
\tcur = cur.Add(-10 * time.Second)
\tif lim.Allow(1) {
\t\tt.Fatalf("backward clock skew must not allow token")
\t}

\t// Concurrent requests must stay race-free
\tcur = cur.Add(12 * time.Second)
\tvar wg sync.WaitGroup
\tfor range 20 {
\t\twg.Add(1)
\t\tgo func() {
\t\t\tdefer wg.Done()
\t\t\t_ = lim.Allow(1)
\t\t}()
\t}
\twg.Wait()
}
`,
      },
    ],
    verificationSuite: {
      test_command: 'go test -v -timeout 10s ./...',
      rubric: ['Rejects burst overflow', 'Handles backward clock skew', 'Injects fake clock'],
    },
  },
  {
    id: 'seed-kata-angular',
    cardId: 'seed-card-angular',
    title: 'Eliminate Cyclic Angular Signal Effects',
    durationMinutes: 15,
    sandboxMode: 'spec_review',
    language: 'angular',
    scenario:
      'Write a strict refactor specification & review prompt that eliminates two cascading effect() writes in a Zoneless Angular 20 dashboard component.',
    constraints: [
      'Explicitly forbid signal .set() / .update() inside effect().',
      'Model filtered rows and count as pure computed() derivations.',
      'Require OnPush and ComponentHarness assertions.',
    ],
    starterFiles: [
      {
        path: 'filter-panel.component.ts',
        content: `effect(() => {
  const rows = this.allRows().filter(r => r.tag === this.selectedTag());
  this.filteredRows.set(rows); // BAD: cascading write inside effect
});

effect(() => {
  this.totalCount.set(this.filteredRows().length); // BAD: derived state in writable signal
});`,
      },
    ],
    verificationSuite: {
      rubric: ['forbid effect', 'computed', 'ComponentHarness', 'OnPush', 'immutable'],
    },
  },
  {
    id: 'seed-kata-database',
    cardId: 'seed-card-database',
    title: 'Zero-Downtime Tier Column Migration in Postgres',
    durationMinutes: 15,
    sandboxMode: 'browser_pglite',
    language: 'sql',
    scenario:
      'Migrate accounts.plan_name (nullable text) to a constrained accounts.tier column without dropping plan_name or failing on existing NULL rows.',
    constraints: [
      'Keep legacy plan_name column intact (expand phase).',
      "Backfill NULL plan_name values cleanly to 'free'.",
      "Enforce CHECK constraint restricting tier to 'free', 'pro', or 'enterprise'.",
    ],
    starterFiles: [
      {
        path: '001_setup.sql',
        content: `CREATE TABLE accounts (
  id SERIAL PRIMARY KEY,
  email TEXT NOT NULL,
  plan_name TEXT
);
INSERT INTO accounts (email, plan_name) VALUES
  ('alice@example.com', 'pro'),
  ('bob@example.com', NULL),
  ('carol@example.com', 'enterprise');`,
      },
      {
        path: '002_migration.sql',
        content: `-- Expand phase: keep plan_name intact for rolling deploys
ALTER TABLE accounts ADD COLUMN tier TEXT;
UPDATE accounts SET tier = COALESCE(plan_name, 'free') WHERE tier IS NULL;
ALTER TABLE accounts ALTER COLUMN tier SET NOT NULL;
ALTER TABLE accounts ADD CONSTRAINT chk_accounts_tier CHECK (tier IN ('free', 'pro', 'enterprise'));`,
      },
    ],
    verificationSuite: {
      assertion_sql:
        "SELECT id, email, plan_name, tier FROM accounts ORDER BY id;",
      rubric: ['Preserves plan_name', 'Backfills NULL to free', 'Adds CHECK constraint on tier'],
    },
  },
  {
    id: 'seed-kata-backend',
    cardId: 'seed-card-backend',
    title: 'Extract a Sealed Kotlin Result Seam',
    durationMinutes: 15,
    sandboxMode: 'jetson_runner',
    language: 'kotlin',
    scenario:
      'Isolate payment charge logic behind a Kotlin sealed interface so callers handle success, decline, and retryable timeouts exhaustively without unchecked exceptions.',
    constraints: [
      'Use sealed interface ChargeResult.',
      'Return typed RetryableFailure on timeout instead of throwing.',
      'Verify exhaustive handling in JUnit 5.',
    ],
    starterFiles: [
      {
        path: 'BillingSeam.kt',
        content: `sealed interface ChargeResult {
    data class Approved(val receiptId: String) : ChargeResult
    data class Declined(val reason: String) : ChargeResult
    data class RetryableFailure(val retryAfterSeconds: Int) : ChargeResult
}

fun charge(amountCents: Int, gatewayTimeout: Boolean): ChargeResult {
    if (amountCents <= 0) return ChargeResult.Declined("invalid_amount")
    if (gatewayTimeout) return ChargeResult.RetryableFailure(retryAfterSeconds = 5)
    return ChargeResult.Approved("rcpt-$amountCents")
}
`,
      },
      {
        path: 'BillingSeamTest.kt',
        content: `import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Test

class BillingSeamTest {
    @Test
    fun returnsRetryableFailureOnTimeout() {
        val result = charge(amountCents = 1200, gatewayTimeout = true)
        assertEquals(ChargeResult.RetryableFailure(5), result)
    }

    @Test
    fun declinesNonPositiveAmount() {
        val result = charge(amountCents = 0, gatewayTimeout = false)
        assertEquals(ChargeResult.Declined("invalid_amount"), result)
    }
}
`,
      },
    ],
    verificationSuite: {
      test_command: 'kotlinc *.kt && junit-platform-console-standalone',
      rubric: ['Uses sealed interface', 'Handles timeout explicitly', 'JUnit5 assertions pass'],
    },
  },
  {
    id: 'seed-kata-design',
    cardId: 'seed-card-design',
    title: 'Author an Idempotent Webhook RFC Contract',
    durationMinutes: 15,
    sandboxMode: 'spec_review',
    language: 'python',
    scenario:
      'Turn the vague request "handle Stripe/payment webhooks reliably" into a strict Pydantic/OpenAPI spec covering idempotency, retries, and signature verification.',
    constraints: [
      'Specify an idempotency key and duplicate-event behavior.',
      'Require webhook signature verification before parsing side effects.',
      'Document timeout and retry backoff contract.',
    ],
    starterFiles: [
      {
        path: 'rfc_prompt.md',
        content: `# Incoming Brief
"Just add a POST /webhooks/billing endpoint that updates subscriptions when events arrive."`,
      },
    ],
    verificationSuite: {
      rubric: ['idempotency', 'signature', 'duplicate', 'retry', 'schema'],
    },
  },
  {
    id: 'seed-kata-standards',
    cardId: 'seed-card-standards',
    title: 'Build a 3-Persona CL Review Prompt Harness',
    durationMinutes: 15,
    sandboxMode: 'spec_review',
    language: 'go',
    scenario:
      'Write a focused multi-persona review prompt that reliably spots the goroutine leak, ignored error, and unbounded retry inside an AI-authored Go client diff.',
    constraints: [
      'Split critique into Architecture, Concurrency/Failure, and Minimalism.',
      'Flag context cancellation and unclosed response body.',
      'Demand concrete minimal patch recommendations.',
    ],
    starterFiles: [
      {
        path: 'client_diff.go',
        content: `func FetchAsync(url string) {
  go func() {
    resp, _ := http.Get(url) // BAD: ignored err, no context, unclosed body, leaked goroutine
    _ = resp.StatusCode
  }()
}`,
      },
    ],
    verificationSuite: {
      rubric: ['architecture', 'concurrency', 'context', 'close', 'minimalism'],
    },
  },
];
