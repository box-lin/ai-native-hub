import { ChangeDetectionStrategy, Component, inject, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HubSettings } from '../models/hub.models';
import { SettingsService } from '../services/settings.service';

@Component({
  selector: 'app-settings-modal',
  imports: [FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="modal-backdrop" (click)="close.emit()">
      <div class="modal-panel" role="dialog" aria-modal="true" aria-labelledby="settings-title" (click)="$event.stopPropagation()">
        <div class="modal-header">
          <div>
            <h2 id="settings-title">Connections &amp; Settings</h2>
            <p class="muted-sm">Stored locally in this browser only. Never committed to Git.</p>
          </div>
          <button type="button" class="icon-btn" (click)="close.emit()" aria-label="Close settings">&times;</button>
        </div>

        <form class="modal-body" (ngSubmit)="save()">
          <fieldset class="settings-group">
            <legend>Supabase Free Tier (\$0/mo)</legend>
            <label class="field">
              <span>Project URL</span>
              <input type="url" name="supabaseUrl" [(ngModel)]="draft().supabaseUrl" placeholder="https://xxxx.supabase.co" />
            </label>
            <label class="field">
              <span>Anon Key</span>
              <input type="password" name="supabaseAnonKey" [(ngModel)]="draft().supabaseAnonKey" placeholder="eyJhbGciOi..." />
            </label>
          </fieldset>

          <fieldset class="settings-group">
            <legend>GitHub Arsenal Auto-Commit</legend>
            <p class="helper-text">
              Create a <strong>Fine-grained PAT</strong> scoped only to <code>{{ draft().githubRepo || 'box-lin/ai-native-hub' }}</code> with <code>Contents: Read and write</code>.
            </p>
            <div class="field-row">
              <label class="field">
                <span>Repository</span>
                <input type="text" name="githubRepo" [(ngModel)]="draft().githubRepo" placeholder="box-lin/ai-native-hub" />
              </label>
              <label class="field field-sm">
                <span>Branch</span>
                <input type="text" name="githubBranch" [(ngModel)]="draft().githubBranch" placeholder="main" />
              </label>
            </div>
            <label class="field">
              <span>Fine-Grained PAT</span>
              <input type="password" name="githubToken" [(ngModel)]="draft().githubToken" placeholder="github_pat_..." />
            </label>
          </fieldset>

          <fieldset class="settings-group">
            <legend>Optional Gemini Spec Evaluator</legend>
            <label class="field">
              <span>Gemini API Key (optional)</span>
              <input type="password" name="geminiApiKey" [(ngModel)]="draft().geminiApiKey" placeholder="AIza..." />
            </label>
          </fieldset>

          <div class="modal-footer">
            <button type="button" class="btn btn-ghost" (click)="reset()">Reset to Seed Mode</button>
            <div class="footer-right">
              <button type="button" class="btn btn-secondary" (click)="close.emit()">Cancel</button>
              <button type="submit" class="btn btn-primary">Save Settings</button>
            </div>
          </div>
        </form>
      </div>
    </div>
  `,
})
export class SettingsModalComponent {
  private readonly settingsService = inject(SettingsService);
  readonly close = output<void>();
  readonly draft = signal<HubSettings>({ ...this.settingsService.settings() });

  save(): void {
    this.settingsService.update(this.draft());
    this.close.emit();
  }

  reset(): void {
    this.settingsService.clear();
    this.draft.set({ ...this.settingsService.settings() });
    this.close.emit();
  }
}
