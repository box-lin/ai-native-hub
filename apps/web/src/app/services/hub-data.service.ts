import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { SupabaseClient, createClient } from '@supabase/supabase-js';
import { SEED_CARDS, SEED_KATAS } from '../data/seed-deck';
import {
  CardStatus,
  Kata,
  KataFile,
  Quadrant,
  RunnerLanguage,
  SandboxJob,
  StackTranslation,
  WorkflowCard,
} from '../models/hub.models';
import { SettingsService } from './settings.service';

interface SupabaseCardRow {
  id: string;
  quadrant: Quadrant;
  slug: string;
  title: string;
  summary: string;
  source_url: string;
  source_name: string;
  enterprise_score: number;
  why_enterprise: string;
  core_workflow: string[];
  stack_translation: StackTranslation;
  skill_draft: string;
  status: CardStatus;
  created_at: string;
}

interface SupabaseKataRow {
  id: string;
  card_id: string;
  title: string;
  duration_minutes: number;
  sandbox_mode: Kata['sandboxMode'];
  language: Kata['language'];
  scenario: string;
  constraints: string[];
  starter_files: KataFile[];
  verification_suite: Kata['verificationSuite'];
}

interface SupabaseJobRow {
  id: string;
  kata_id: string | null;
  language: RunnerLanguage;
  files: KataFile[];
  status: SandboxJob['status'];
  stdout: string;
  stderr: string;
  exit_code: number | null;
  duration_ms: number | null;
  created_at: string;
  completed_at: string | null;
}

@Injectable({ providedIn: 'root' })
export class HubDataService {
  private readonly settingsService = inject(SettingsService);
  private supabase: SupabaseClient | null = null;
  private lastConfigSignature = '';

  readonly cards = signal<WorkflowCard[]>([...SEED_CARDS]);
  readonly katasByCardId = signal<Record<string, Kata>>(this.indexKatas(SEED_KATAS));
  readonly selectedQuadrant = signal<Quadrant | 'all'>('all');
  readonly statusFilter = signal<CardStatus | 'all'>('all');
  readonly searchQuery = signal<string>('');
  readonly connectionMode = signal<'seed' | 'supabase'>('seed');
  readonly loading = signal<boolean>(false);
  readonly notice = signal<string>('');

  readonly filteredCards = computed(() => {
    const q = this.selectedQuadrant();
    const st = this.statusFilter();
    const needle = this.searchQuery().trim().toLowerCase();

    return this.cards().filter((card) => {
      if (q !== 'all' && card.quadrant !== q) {
        return false;
      }
      if (st !== 'all' && card.status !== st) {
        return false;
      }
      if (!needle) {
        return true;
      }
      return (
        card.title.toLowerCase().includes(needle) ||
        card.summary.toLowerCase().includes(needle) ||
        card.sourceName.toLowerCase().includes(needle)
      );
    });
  });

  readonly quadrantCounts = computed(() => {
    const counts: Record<string, number> = { all: this.cards().length };
    for (const card of this.cards()) {
      counts[card.quadrant] = (counts[card.quadrant] ?? 0) + 1;
    }
    return counts;
  });

  readonly adoptedCount = computed(
    () => this.cards().filter((card) => card.status === 'adopted').length,
  );

  constructor() {
    effect(() => {
      const s = this.settingsService.settings();
      const sig = `${s.supabaseUrl}|${s.supabaseAnonKey}`;
      if (sig === this.lastConfigSignature) {
        return;
      }
      this.lastConfigSignature = sig;
      if (s.supabaseUrl && s.supabaseAnonKey) {
        this.supabase = createClient(s.supabaseUrl, s.supabaseAnonKey);
        void this.loadFromSupabase();
      } else {
        this.supabase = null;
        this.connectionMode.set('seed');
        this.cards.set([...SEED_CARDS]);
        this.katasByCardId.set(this.indexKatas(SEED_KATAS));
        this.notice.set('');
      }
    });
  }

  async refresh(): Promise<void> {
    if (this.supabase) {
      await this.loadFromSupabase();
    }
  }

  async loadFromSupabase(): Promise<void> {
    if (!this.supabase) {
      return;
    }
    this.loading.set(true);
    this.notice.set('');
    try {
      const [cardsResp, katasResp] = await Promise.all([
        this.supabase
          .from('workflow_cards')
          .select('*')
          .order('created_at', { ascending: false }),
        this.supabase.from('katas').select('*'),
      ]);

      if (cardsResp.error) {
        throw cardsResp.error;
      }
      if (katasResp.error) {
        throw katasResp.error;
      }

      const cardRows = (cardsResp.data ?? []) as SupabaseCardRow[];
      if (cardRows.length === 0) {
        this.connectionMode.set('seed');
        this.cards.set([...SEED_CARDS]);
        this.katasByCardId.set(this.indexKatas(SEED_KATAS));
        this.notice.set(
          'Connected to Supabase, but workflow_cards is empty — showing starter Seed Deck.',
        );
        return;
      }

      const mappedCards = cardRows.map((row) => this.mapCard(row));
      const mappedKatas = ((katasResp.data ?? []) as SupabaseKataRow[]).map((row) =>
        this.mapKata(row),
      );
      this.cards.set(mappedCards);
      this.katasByCardId.set(this.indexKatas(mappedKatas));
      this.connectionMode.set('supabase');
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      this.connectionMode.set('seed');
      this.cards.set([...SEED_CARDS]);
      this.katasByCardId.set(this.indexKatas(SEED_KATAS));
      this.notice.set(`Supabase unreachable (${msg}); running in offline Seed Deck mode.`);
    } finally {
      this.loading.set(false);
    }
  }

  async updateCardStatus(cardId: string, status: CardStatus): Promise<void> {
    this.cards.update((list) =>
      list.map((c) => (c.id === cardId ? { ...c, status } : c)),
    );
    if (this.supabase && this.connectionMode() === 'supabase') {
      await this.supabase.from('workflow_cards').update({ status }).eq('id', cardId);
    }
  }

  async recordAdoptedSkill(
    card: WorkflowCard,
    gitPath: string,
    skillMarkdown: string,
    commitSha: string,
  ): Promise<void> {
    await this.updateCardStatus(card.id, 'adopted');
    if (this.supabase && this.connectionMode() === 'supabase') {
      await this.supabase.from('arsenal_skills').upsert(
        {
          card_id: card.id,
          quadrant: card.quadrant,
          slug: card.slug,
          git_path: gitPath,
          skill_markdown: skillMarkdown,
          git_commit_sha: commitSha,
        },
        { onConflict: 'slug' },
      );
    }
  }

  async dispatchSandboxJob(
    kataId: string,
    language: RunnerLanguage,
    files: KataFile[],
    onUpdate: (job: SandboxJob) => void,
  ): Promise<void> {
    if (!this.supabase || this.connectionMode() !== 'supabase') {
      // Seed preview simulation when Jetson / Supabase is not connected
      onUpdate({
        id: `sim-${Date.now()}`,
        kataId,
        language,
        files,
        status: 'running',
        stdout: `[seed-preview] Queuing kata-${language}:arm64 (--network=none --memory=1.5g --read-only)...\n`,
        stderr: '',
        exitCode: null,
        durationMs: null,
        createdAt: new Date().toISOString(),
        completedAt: null,
      });
      await new Promise((resolve) => setTimeout(resolve, 650));
      const output =
        language === 'go'
          ? '=== RUN   TestLimiterInvariants\n--- PASS: TestLimiterInvariants (0.00s)\nPASS\nok      kata/limiter    0.012s\n'
          : language === 'kotlin'
            ? 'Test run finished after 1482 ms\n[         2 tests successful      ]\n[         0 tests failed          ]\n'
            : 'pytest 8.3.4 -- collected 2 items\n2 passed in 0.14s\n';
      onUpdate({
        id: `sim-${Date.now()}`,
        kataId,
        language,
        files,
        status: 'passed',
        stdout: `${output}\n(Simulated in Seed Mode — connect Supabase + Jetson runner for real Docker execution.)`,
        stderr: '',
        exitCode: 0,
        durationMs: 650,
        createdAt: new Date().toISOString(),
        completedAt: new Date().toISOString(),
      });
      return;
    }

    const { data, error } = await this.supabase
      .from('sandbox_jobs')
      .insert({ kata_id: kataId, language, files, status: 'queued' })
      .select()
      .single();

    if (error || !data) {
      throw error ?? new Error('Failed to enqueue sandbox job.');
    }

    const initialJob = this.mapJob(data as SupabaseJobRow);
    onUpdate(initialJob);

    const channel = this.supabase
      .channel(`sandbox_job_${initialJob.id}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'sandbox_jobs',
          filter: `id=eq.${initialJob.id}`,
        },
        (payload) => {
          const updated = this.mapJob(payload.new as SupabaseJobRow);
          onUpdate(updated);
          if (['passed', 'failed', 'timeout', 'error'].includes(updated.status)) {
            void this.supabase?.removeChannel(channel);
          }
        },
      )
      .subscribe();
  }

  private indexKatas(katas: Kata[]): Record<string, Kata> {
    const map: Record<string, Kata> = {};
    for (const k of katas) {
      map[k.cardId] = k;
    }
    return map;
  }

  private mapCard(row: SupabaseCardRow): WorkflowCard {
    return {
      id: row.id,
      quadrant: row.quadrant,
      slug: row.slug,
      title: row.title,
      summary: row.summary,
      sourceUrl: row.source_url,
      sourceName: row.source_name,
      enterpriseScore: row.enterprise_score,
      whyEnterprise: row.why_enterprise,
      coreWorkflow: row.core_workflow ?? [],
      stackTranslation: row.stack_translation,
      skillDraft: row.skill_draft,
      status: row.status,
      createdAt: row.created_at,
    };
  }

  private mapKata(row: SupabaseKataRow): Kata {
    return {
      id: row.id,
      cardId: row.card_id,
      title: row.title,
      durationMinutes: row.duration_minutes,
      sandboxMode: row.sandbox_mode,
      language: row.language,
      scenario: row.scenario,
      constraints: row.constraints ?? [],
      starterFiles: row.starter_files ?? [],
      verificationSuite: row.verification_suite ?? {},
    };
  }

  private mapJob(row: SupabaseJobRow): SandboxJob {
    return {
      id: row.id,
      kataId: row.kata_id,
      language: row.language,
      files: row.files ?? [],
      status: row.status,
      stdout: row.stdout ?? '',
      stderr: row.stderr ?? '',
      exitCode: row.exit_code,
      durationMs: row.duration_ms,
      createdAt: row.created_at,
      completedAt: row.completed_at,
    };
  }
}
