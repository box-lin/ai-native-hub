import {
  ChangeDetectionStrategy,
  Component,
  OnDestroy,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  Kata,
  KataFile,
  PostgresCheckResult,
  RubricCheckResult,
  RunnerLanguage,
  SandboxJob,
  WorkflowCard,
} from '../models/hub.models';
import { HubDataService } from '../services/hub-data.service';
import { PgliteSandboxService } from '../services/pglite-sandbox.service';
import { SettingsService } from '../services/settings.service';

@Component({
  selector: 'app-kata-workbench',
  imports: [FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="drawer-backdrop" (click)="close.emit()">
      <aside class="drawer-panel" role="dialog" aria-modal="true" aria-labelledby="kata-title" (click)="$event.stopPropagation()">
        <header class="drawer-header">
          <div>
            <div class="kata-badges">
              <span class="badge badge-mode">{{ modeLabel() }}</span>
              <span class="badge badge-lang">{{ kata().language.toUpperCase() }}</span>
              <span class="timer-pill" [class.timer-running]="timerRunning()">{{ formattedTime() }}</span>
            </div>
            <h2 id="kata-title">{{ kata().title }}</h2>
          </div>
          <div class="drawer-actions">
            <button type="button" class="btn btn-secondary btn-sm" (click)="toggleTimer()">
              {{ timerRunning() ? 'Pause' : 'Start 15m' }}
            </button>
            <button type="button" class="icon-btn" (click)="close.emit()" aria-label="Close workbench">&times;</button>
          </div>
        </header>

        <div class="drawer-body">
          <section class="kata-section">
            <h3>Scenario</h3>
            <p>{{ kata().scenario }}</p>
            <ul class="constraint-list">
              @for (item of kata().constraints; track item) {
                <li>{{ item }}</li>
              }
            </ul>
          </section>

          @switch (kata().sandboxMode) {
            @case ('spec_review') {
              <section class="kata-section">
                <h3>Starter Snippet (Read-Only Reference)</h3>
                @for (file of kata().starterFiles; track file.path) {
                  <div class="code-card">
                    <div class="code-card-head">{{ file.path }}</div>
                    <pre><code>{{ file.content }}</code></pre>
                  </div>
                }
              </section>

              <section class="kata-section">
                <h3>Your Spec / Review Prompt</h3>
                <textarea
                  class="code-textarea"
                  rows="7"
                  placeholder="Write concrete invariants, forbidden patterns, failure modes, and test assertions..."
                  [ngModel]="specResponse()"
                  (ngModelChange)="specResponse.set($event)"
                ></textarea>
                <div class="action-bar">
                  <button type="button" class="btn btn-primary" (click)="evaluateSpec()">
                    Verify Spec Against Rubric
                  </button>
                  @if (geminiReady()) {
                    <span class="muted-sm">Gemini grading key detected</span>
                  }
                </div>

                @if (rubricResults().length > 0) {
                  <div class="result-panel">
                    <div class="result-header" [class.pass]="specPassed()" [class.fail]="!specPassed()">
                      {{ specPassed() ? 'PASS — Card marked Practiced' : 'NEEDS WORK — Address missing rubric items' }}
                    </div>
                    <ul class="rubric-list">
                      @for (r of rubricResults(); track r.criterion) {
                        <li [class.ok]="r.passed" [class.miss]="!r.passed">
                          <strong>{{ r.passed ? 'PASS' : 'MISS' }}</strong> {{ r.criterion }}
                          <span class="muted-sm">— {{ r.note }}</span>
                        </li>
                      }
                    </ul>
                  </div>
                }
              </section>
            }

            @case ('browser_pglite') {
              <section class="kata-section">
                <h3>Setup Schema</h3>
                <div class="code-card">
                  <div class="code-card-head">001_setup.sql</div>
                  <pre><code>{{ setupSql() }}</code></pre>
                </div>
              </section>

              <section class="kata-section">
                <h3>Your Migration SQL</h3>
                <textarea
                  class="code-textarea"
                  rows="8"
                  [ngModel]="migrationSql()"
                  (ngModelChange)="migrationSql.set($event)"
                ></textarea>
                <div class="action-bar">
                  <button type="button" class="btn btn-primary" [disabled]="runningPg()" (click)="runPostgres()">
                    {{ runningPg() ? 'Running Postgres...' : 'Run Live Postgres Verification' }}
                  </button>
                </div>

                @if (pgResult(); as pg) {
                  <div class="result-panel">
                    <div class="result-header" [class.pass]="pg.passed" [class.fail]="!pg.passed">
                      {{ pg.summary }} ({{ pg.engine }})
                    </div>
                    <ul class="rubric-list">
                      @for (line of pg.details; track line) {
                        <li [class.ok]="line.startsWith('PASS')" [class.miss]="line.startsWith('FAIL')">{{ line }}</li>
                      }
                    </ul>
                    @if (pg.rows.length > 0) {
                      <pre class="console-output">{{ formatRows(pg.rows) }}</pre>
                    }
                  </div>
                }
              </section>
            }

            @case ('jetson_runner') {
              <section class="kata-section">
                <h3>Sandbox Files (Dispatched to Air-Gapped Docker)</h3>
                <div class="file-tabs">
                  @for (f of editableFiles(); track f.path; let idx = $index) {
                    <button
                      type="button"
                      class="tab-pill"
                      [class.active]="activeFileIndex() === idx"
                      (click)="activeFileIndex.set(idx)"
                    >
                      {{ f.path }}
                    </button>
                  }
                </div>
                @if (activeFile(); as file) {
                  <textarea
                    class="code-textarea"
                    rows="14"
                    [ngModel]="file.content"
                    (ngModelChange)="updateActiveFile($event)"
                  ></textarea>
                }
                <div class="action-bar">
                  <button type="button" class="btn btn-primary" [disabled]="dispatchingJob()" (click)="dispatchToJetson()">
                    {{ dispatchingJob() ? 'Running in Docker...' : 'Dispatch to Jetson Docker Sandbox' }}
                  </button>
                  <span class="muted-sm">
                    {{ connectionMode() === 'supabase' ? 'Live Supabase -> Jetson queue' : 'Seed preview simulation' }}
                  </span>
                </div>

                @if (sandboxJob(); as job) {
                  <div class="result-panel">
                    <div class="result-header" [class.pass]="job.status === 'passed'" [class.fail]="job.status === 'failed' || job.status === 'timeout' || job.status === 'error'">
                      Status: {{ job.status.toUpperCase() }}
                      @if (job.durationMs !== null) {
                        <span>({{ job.durationMs }} ms)</span>
                      }
                    </div>
                    @if (job.stdout) {
                      <pre class="console-output">{{ job.stdout }}</pre>
                    }
                    @if (job.stderr) {
                      <pre class="console-output stderr">{{ job.stderr }}</pre>
                    }
                  </div>
                }
              </section>
            }
          }
        </div>

        <footer class="drawer-footer">
          <button type="button" class="btn btn-secondary" (click)="markPracticed()">Mark Practiced</button>
          <button type="button" class="btn btn-primary" (click)="adopt.emit(card())">Adopt to Arsenal</button>
        </footer>
      </aside>
    </div>
  `,
})
export class KataWorkbenchComponent implements OnDestroy {
  private readonly hubData = inject(HubDataService);
  private readonly pglite = inject(PgliteSandboxService);
  private readonly settingsService = inject(SettingsService);

  readonly card = input.required<WorkflowCard>();
  readonly kata = input.required<Kata>();
  readonly close = output<void>();
  readonly adopt = output<WorkflowCard>();

  readonly connectionMode = this.hubData.connectionMode;
  readonly geminiReady = this.settingsService.isGeminiConfigured;

  // Countdown timer (15 min)
  readonly secondsLeft = signal<number>(900);
  readonly timerRunning = signal<boolean>(false);
  private intervalId: ReturnType<typeof setInterval> | null = null;

  // Spec review state
  readonly specResponse = signal<string>('');
  readonly rubricResults = signal<RubricCheckResult[]>([]);
  readonly specPassed = computed(
    () => this.rubricResults().length > 0 && this.rubricResults().every((r) => r.passed),
  );

  // Postgres PGlite state
  readonly setupSql = signal<string>('');
  readonly migrationSql = signal<string>('');
  readonly runningPg = signal<boolean>(false);
  readonly pgResult = signal<PostgresCheckResult | null>(null);

  // Jetson runner state
  readonly editableFiles = signal<KataFile[]>([]);
  readonly activeFileIndex = signal<number>(0);
  readonly dispatchingJob = signal<boolean>(false);
  readonly sandboxJob = signal<SandboxJob | null>(null);

  readonly activeFile = computed(() => this.editableFiles()[this.activeFileIndex()] ?? null);

  readonly formattedTime = computed(() => {
    const total = this.secondsLeft();
    const mins = Math.floor(total / 60)
      .toString()
      .padStart(2, '0');
    const secs = (total % 60).toString().padStart(2, '0');
    return `${mins}:${secs}`;
  });

  readonly modeLabel = computed(() => {
    const mode = this.kata().sandboxMode;
    if (mode === 'browser_pglite') return 'In-Browser Postgres (PGlite)';
    if (mode === 'jetson_runner') return 'Jetson Docker Sandbox';
    return 'Spec & Review Drill';
  });

  constructor() {
    effect(() => {
      const k = this.kata();
      this.secondsLeft.set(k.durationMinutes * 60);
      this.stopTimer();
      this.specResponse.set('');
      this.rubricResults.set([]);
      this.pgResult.set(null);
      this.sandboxJob.set(null);

      const files = k.starterFiles.map((f) => ({ ...f }));
      this.editableFiles.set(files);
      this.activeFileIndex.set(Math.max(0, files.length - 1));

      if (k.sandboxMode === 'browser_pglite') {
        this.setupSql.set(files[0]?.content ?? '');
        this.migrationSql.set(files[1]?.content ?? '');
      }
    });
  }

  ngOnDestroy(): void {
    this.stopTimer();
  }

  toggleTimer(): void {
    if (this.timerRunning()) {
      this.stopTimer();
      return;
    }
    this.timerRunning.set(true);
    this.intervalId = setInterval(() => {
      this.secondsLeft.update((prev) => {
        if (prev <= 1) {
          this.stopTimer();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  }

  private stopTimer(): void {
    this.timerRunning.set(false);
    if (this.intervalId !== null) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }

  async evaluateSpec(): Promise<void> {
    const text = this.specResponse().toLowerCase();
    const rubric = this.kata().verificationSuite.rubric ?? [];
    const results: RubricCheckResult[] = rubric.map((criterion) => {
      const tokens = criterion
        .toLowerCase()
        .split(/\s+/)
        .filter((t) => t.length > 2);
      const matched = tokens.some((token) => text.includes(token));
      return {
        criterion,
        passed: matched,
        note: matched
          ? 'Addressed in your specification.'
          : 'Mention this explicitly with a concrete constraint or assertion.',
      };
    });
    this.rubricResults.set(results);
    if (results.length > 0 && results.every((r) => r.passed)) {
      await this.hubData.updateCardStatus(this.card().id, 'practiced');
    }
  }

  async runPostgres(): Promise<void> {
    this.runningPg.set(true);
    try {
      const assertionSql =
        this.kata().verificationSuite.assertion_sql ??
        'SELECT * FROM accounts ORDER BY id;';
      const result = await this.pglite.runMigrationCheck(
        this.setupSql(),
        this.migrationSql(),
        assertionSql,
      );
      this.pgResult.set(result);
      if (result.passed) {
        await this.hubData.updateCardStatus(this.card().id, 'practiced');
      }
    } finally {
      this.runningPg.set(false);
    }
  }

  updateActiveFile(content: string): void {
    const idx = this.activeFileIndex();
    this.editableFiles.update((files) =>
      files.map((f, i) => (i === idx ? { ...f, content } : f)),
    );
  }

  async dispatchToJetson(): Promise<void> {
    const lang = this.kata().language;
    const runnerLang: RunnerLanguage =
      lang === 'kotlin' || lang === 'python' ? lang : 'go';
    this.dispatchingJob.set(true);
    try {
      await this.hubData.dispatchSandboxJob(
        this.kata().id,
        runnerLang,
        this.editableFiles(),
        (job) => {
          this.sandboxJob.set(job);
          if (job.status === 'passed') {
            void this.hubData.updateCardStatus(this.card().id, 'practiced');
          }
          if (['passed', 'failed', 'timeout', 'error'].includes(job.status)) {
            this.dispatchingJob.set(false);
          }
        },
      );
    } catch (err) {
      this.sandboxJob.set({
        id: 'err',
        kataId: this.kata().id,
        language: runnerLang,
        files: this.editableFiles(),
        status: 'error',
        stdout: '',
        stderr: err instanceof Error ? err.message : String(err),
        exitCode: null,
        durationMs: null,
        createdAt: new Date().toISOString(),
        completedAt: new Date().toISOString(),
      });
      this.dispatchingJob.set(false);
    }
  }

  async markPracticed(): Promise<void> {
    await this.hubData.updateCardStatus(this.card().id, 'practiced');
  }

  formatRows(rows: Record<string, unknown>[]): string {
    return JSON.stringify(rows, null, 2);
  }
}
