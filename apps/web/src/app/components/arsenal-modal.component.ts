import { ChangeDetectionStrategy, Component, computed, effect, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { GithubCommitResult, WorkflowCard } from '../models/hub.models';
import { GithubArsenalService } from '../services/github-arsenal.service';
import { HubDataService } from '../services/hub-data.service';
import { SettingsService } from '../services/settings.service';

@Component({
  selector: 'app-arsenal-modal',
  imports: [FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="modal-backdrop" (click)="close.emit()">
      <div class="modal-panel modal-wide" role="dialog" aria-modal="true" aria-labelledby="arsenal-title" (click)="$event.stopPropagation()">
        <div class="modal-header">
          <div>
            <h2 id="arsenal-title">Adopt to Arsenal</h2>
            <p class="muted-sm">Target path: <code>{{ gitPath() }}</code></p>
          </div>
          <button type="button" class="icon-btn" (click)="close.emit()" aria-label="Close modal">&times;</button>
        </div>

        <div class="modal-body">
          <label class="field">
            <span>SKILL.md Markdown (editable before commit)</span>
            <textarea
              class="code-textarea"
              rows="14"
              [ngModel]="markdown()"
              (ngModelChange)="markdown.set($event)"
            ></textarea>
          </label>

          @if (commitResult(); as res) {
            <div class="callout callout-success">
              Committed <code>{{ res.commitSha.slice(0, 7) }}</code> to <code>{{ res.gitPath }}</code>.
              <a [href]="res.htmlUrl" target="_blank" rel="noopener noreferrer">View on GitHub &rarr;</a>
            </div>
          }

          @if (errorMsg()) {
            <div class="callout callout-error">{{ errorMsg() }}</div>
          }

          @if (copied()) {
            <div class="callout callout-success">Copied SKILL.md to clipboard.</div>
          }

          <div class="modal-footer">
            <div class="footer-left">
              <button type="button" class="btn btn-secondary" (click)="copyMarkdown()">Copy SKILL.md</button>
              <button type="button" class="btn btn-secondary" (click)="downloadMarkdown()">Download</button>
            </div>
            <div class="footer-right">
              @if (isGithubReady()) {
                <button type="button" class="btn btn-primary" [disabled]="committing()" (click)="commitToGithub()">
                  @if (committing()) {
                    Committing...
                  } @else {
                    Commit to GitHub ({{ githubRepo() }})
                  }
                </button>
              } @else {
                <button type="button" class="btn btn-primary" (click)="openSettings.emit()">
                  Configure GitHub PAT to Commit
                </button>
              }
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class ArsenalModalComponent {
  private readonly github = inject(GithubArsenalService);
  private readonly hubData = inject(HubDataService);
  private readonly settingsService = inject(SettingsService);

  readonly card = input.required<WorkflowCard>();
  readonly close = output<void>();
  readonly openSettings = output<void>();

  readonly markdown = signal<string>('');
  readonly committing = signal<boolean>(false);
  readonly errorMsg = signal<string>('');
  readonly copied = signal<boolean>(false);
  readonly commitResult = signal<GithubCommitResult | null>(null);

  readonly isGithubReady = this.settingsService.isGithubConfigured;
  readonly githubRepo = computed(() => this.settingsService.settings().githubRepo);
  readonly gitPath = computed(() => {
    const c = this.card();
    return this.github.buildGitPath(c.quadrant, c.slug);
  });

  constructor() {
    effect(() => {
      this.markdown.set(this.card().skillDraft);
      this.commitResult.set(null);
      this.errorMsg.set('');
      this.copied.set(false);
    });
  }

  async commitToGithub(): Promise<void> {
    const c = this.card();
    this.committing.set(true);
    this.errorMsg.set('');
    try {
      const result = await this.github.commitSkill(c.quadrant, c.slug, this.markdown());
      this.commitResult.set(result);
      await this.hubData.recordAdoptedSkill(c, result.gitPath, this.markdown(), result.commitSha);
    } catch (err) {
      this.errorMsg.set(err instanceof Error ? err.message : String(err));
    } finally {
      this.committing.set(false);
    }
  }

  async copyMarkdown(): Promise<void> {
    try {
      await navigator.clipboard.writeText(this.markdown());
      this.copied.set(true);
    } catch {
      this.errorMsg.set('Clipboard access blocked in this browser.');
    }
  }

  downloadMarkdown(): void {
    const blob = new Blob([this.markdown()], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'SKILL.md';
    a.click();
    URL.revokeObjectURL(url);
  }
}
