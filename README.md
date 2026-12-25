# AI-Native Hub

A **\$0/month**, personal AI-native engineering evolution system tailored for **Angular 20**, **Go**, **Kotlin**, **Python**, and **Postgres**.

Instead of bookmarking AI news you never use, AI-Native Hub runs a continuous closed loop:
1. **Signal Radar (Jetson Orin Nano + `agy` CLI)**: Daily headless triage filters out fundraising/benchmark hype and translates high-signal workflows into your exact stack.
2. **15-Minute Kata Workbench (Angular 20 PWA)**: Practice workflows immediately in-browser via **Spec & Review rubrics**, **live in-browser Postgres (PGlite)**, or **air-gapped ARM64 Docker sandboxes** on your Jetson.
3. **Personal Git Arsenal (`arsenal/`)**: Click **Adopt to Arsenal** to commit standardized `SKILL.md` files straight into this repo via the GitHub REST API.

---

## Architecture

```text
[External Sources]
  HN / GitHub AGENTS.md / Simon Willison / Go / Kotlin / Angular / Google Testing
        │
        ▼
[Jetson Orin Nano 8GB — Scheme A Hybrid]
  ├─ systemd.timer -> uv -> sentinel.pipeline -> host `agy` CLI (flash triage + synthesis)
  └─ systemd.service -> runner.daemon -> ephemeral Docker sandboxes (kata-go / kata-python / kata-kotlin)
        │  (outbound HTTPS only — zero open ports!)
        ▼
[Supabase Free Tier ($0/mo)]
  Postgres + pgvector + RLS + Realtime `sandbox_jobs`
        │
        ▼
[Angular 20 Zoneless PWA (Cloudflare Pages / Vercel $0/mo)]
  ├─ 6-Quadrant Workflow Card Feed (Angular / Go / Kotlin / Python translation tabs)
  ├─ In-App 15-min Kata Workbench (Spec Review / PGlite SQL / Jetson Docker Runner)
  └─ One-click "Adopt to Arsenal" -> GitHub Contents API -> arsenal/skills/<quadrant>/<slug>/SKILL.md
```

---

## Monorepo Layout

| Directory | Purpose |
| :--- | :--- |
| `apps/web/` | Angular 20 (Zoneless, Standalone, Signals) Web App & Kata Workbench |
| `jetson/` | Host `uv` + `systemd` sentinel calling `agy` CLI, plus air-gapped Docker sandboxes |
| `supabase/` | Postgres + `pgvector` schema migration (`0001_init_ai_native_hub.sql`) and starter seed |
| `arsenal/` | Adopted `SKILL.md` files and master `arsenal/AGENTS.md` index |

---

## 3-Step Go-Live Checklist

### 1. Provision Supabase Free Tier (\$0/mo)
1. Create a free project at [supabase.com](https://supabase.com).
2. Open **SQL Editor** and run [`supabase/migrations/0001_init_ai_native_hub.sql`](supabase/migrations/0001_init_ai_native_hub.sql).
3. Optionally run [`supabase/seed.sql`](supabase/seed.sql) for initial starter cards.
4. Copy **Project URL** and **Anon Key** from **Project Settings -> API** (and **Service Role Key** for your Jetson only).

### 2. Deploy the Angular 20 Web App (\$0/mo)
Connect this repository to **Cloudflare Pages** or **Vercel**:
- **Root Directory**: `apps/web`
- **Build Command**: `npm run build`
- **Output Directory**: `dist/web/browser`

Open the deployed app (works immediately in **Seed Deck** mode) and click **Settings** to paste:
- Supabase URL & Anon Key (enables live feed + Jetson job dispatch)
- GitHub Repo (`box-lin/ai-native-hub`), Branch (`main`), and a **Fine-Grained PAT** scoped *only* to this repo with `Contents: Read and write`
- Optional Gemini API Key (enhances Spec & Review Kata grading)

### 3. Deploy Jetson Orin Nano Worker
```bash
git clone https://github.com/box-lin/ai-native-hub.git
cd ai-native-hub/jetson
cp .env.example .env
# Fill in SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env
make sync
make test
make build-sandboxes     # Builds kata-go:arm64, kata-python:arm64, kata-kotlin:arm64
make install-systemd     # Enables daily 04:00 sentinel timer + runner daemon
```

Verify the sentinel locally without touching Supabase or requiring `agy`:
```bash
cd jetson
uv run python -m sentinel.pipeline --dry-run --mock-agy --offline --limit 2
```

---

## Local Development

```bash
# Jetson tests
cd jetson && uv sync && uv run pytest -v

# Angular 20 Web App
cd apps/web && npm start
cd apps/web && npm run build
cd apps/web && npx ng test --watch=false --browsers=ChromeHeadless
```
