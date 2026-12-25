-- AI-Native Hub Initial Schema (Postgres + pgvector + RLS + Realtime)
-- Designed for Supabase Free Tier ($0/month)

create extension if not exists "pgcrypto";
create extension if not exists "vector";

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table if not exists raw_items (
    id uuid primary key default gen_random_uuid(),
    url text unique not null,
    title text not null,
    source_name text not null,
    source_type text not null,
    content_hash text not null,
    triage_score int check (triage_score between 0 and 10),
    triage_reason text,
    embedding vector(768),
    fetched_at timestamptz not null default now()
);

create table if not exists workflow_cards (
    id uuid primary key default gen_random_uuid(),
    raw_item_id uuid references raw_items(id) on delete set null,
    quadrant text not null check (
        quadrant in (
            'design_specs',
            'frontend_angular',
            'backend_services',
            'database_sql',
            'testing_evals',
            'standards_harness'
        )
    ),
    slug text unique not null,
    title text not null,
    summary text not null,
    source_url text not null,
    source_name text not null,
    enterprise_score int not null check (enterprise_score between 1 and 5),
    why_enterprise text not null,
    core_workflow jsonb not null default '[]'::jsonb,
    stack_translation jsonb not null default '{}'::jsonb,
    skill_draft text not null,
    status text not null default 'unread' check (
        status in ('unread', 'practiced', 'adopted', 'archived')
    ),
    created_at timestamptz not null default now()
);

create table if not exists katas (
    id uuid primary key default gen_random_uuid(),
    card_id uuid not null references workflow_cards(id) on delete cascade,
    title text not null,
    duration_minutes int not null default 15 check (duration_minutes > 0),
    sandbox_mode text not null check (
        sandbox_mode in ('spec_review', 'browser_pglite', 'jetson_runner')
    ),
    language text not null check (
        language in ('angular', 'go', 'kotlin', 'python', 'sql')
    ),
    scenario text not null,
    constraints jsonb not null default '[]'::jsonb,
    starter_files jsonb not null default '[]'::jsonb,
    verification_suite jsonb not null default '{}'::jsonb,
    created_at timestamptz not null default now()
);

create table if not exists kata_attempts (
    id uuid primary key default gen_random_uuid(),
    kata_id uuid not null references katas(id) on delete cascade,
    user_input text not null,
    submitted_files jsonb not null default '[]'::jsonb,
    passed boolean not null,
    score int not null check (score between 0 and 100),
    feedback jsonb not null default '[]'::jsonb,
    created_at timestamptz not null default now()
);

create table if not exists sandbox_jobs (
    id uuid primary key default gen_random_uuid(),
    kata_id uuid references katas(id) on delete set null,
    language text not null check (language in ('go', 'kotlin', 'python')),
    files jsonb not null,
    status text not null default 'queued' check (
        status in ('queued', 'running', 'passed', 'failed', 'timeout', 'error')
    ),
    stdout text not null default '',
    stderr text not null default '',
    exit_code int,
    duration_ms int,
    created_at timestamptz not null default now(),
    completed_at timestamptz
);

create table if not exists arsenal_skills (
    id uuid primary key default gen_random_uuid(),
    card_id uuid references workflow_cards(id) on delete set null,
    quadrant text not null check (
        quadrant in (
            'design_specs',
            'frontend_angular',
            'backend_services',
            'database_sql',
            'testing_evals',
            'standards_harness'
        )
    ),
    slug text unique not null,
    git_path text not null,
    skill_markdown text not null,
    git_commit_sha text,
    adopted_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Indexes
-- ---------------------------------------------------------------------------

create index if not exists idx_workflow_cards_quadrant_status_created
    on workflow_cards (quadrant, status, created_at desc);

create index if not exists idx_sandbox_jobs_status_created
    on sandbox_jobs (status, created_at asc);

create index if not exists idx_katas_card_id
    on katas (card_id);

-- ---------------------------------------------------------------------------
-- Semantic Deduplication RPC
-- ---------------------------------------------------------------------------

create or replace function match_raw_items(
    query_embedding vector(768),
    match_threshold float default 0.88,
    match_count int default 5
)
returns table (
    id uuid,
    url text,
    title text,
    similarity float
)
language sql
stable
as $$
    select
        raw_items.id,
        raw_items.url,
        raw_items.title,
        1 - (raw_items.embedding <=> query_embedding) as similarity
    from raw_items
    where raw_items.embedding is not null
      and 1 - (raw_items.embedding <=> query_embedding) >= match_threshold
    order by raw_items.embedding <=> query_embedding asc
    limit match_count;
$$;

-- ---------------------------------------------------------------------------
-- Row Level Security (RLS)
-- ---------------------------------------------------------------------------

alter table raw_items enable row level security;
alter table workflow_cards enable row level security;
alter table katas enable row level security;
alter table kata_attempts enable row level security;
alter table sandbox_jobs enable row level security;
alter table arsenal_skills enable row level security;

-- Authenticated single-owner full CRUD (service_role bypasses RLS for Jetson)
create policy "authenticated_all_raw_items" on raw_items
    for all to authenticated using (true) with check (true);

create policy "authenticated_all_workflow_cards" on workflow_cards
    for all to authenticated using (true) with check (true);

create policy "authenticated_all_katas" on katas
    for all to authenticated using (true) with check (true);

create policy "authenticated_all_kata_attempts" on kata_attempts
    for all to authenticated using (true) with check (true);

create policy "authenticated_all_sandbox_jobs" on sandbox_jobs
    for all to authenticated using (true) with check (true);

create policy "authenticated_all_arsenal_skills" on arsenal_skills
    for all to authenticated using (true) with check (true);

-- Read-only anon access for personal dashboard before sign-in
create policy "anon_select_workflow_cards" on workflow_cards
    for select to anon using (true);

create policy "anon_select_katas" on katas
    for select to anon using (true);

-- ---------------------------------------------------------------------------
-- Realtime Publication for sandbox_jobs
-- ---------------------------------------------------------------------------

do $$
begin
    if not exists (
        select 1
        from pg_publication_tables
        where pubname = 'supabase_realtime'
          and tablename = 'sandbox_jobs'
    ) then
        alter publication supabase_realtime add table sandbox_jobs;
    end if;
end $$;
