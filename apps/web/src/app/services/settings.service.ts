import { Injectable, computed, signal } from '@angular/core';
import { HubSettings } from '../models/hub.models';

const STORAGE_KEY = 'ai_native_hub_settings';

const DEFAULT_SETTINGS: HubSettings = {
  supabaseUrl: '',
  supabaseAnonKey: '',
  githubToken: '',
  githubRepo: 'box-lin/ai-native-hub',
  githubBranch: 'main',
  geminiApiKey: '',
};

@Injectable({ providedIn: 'root' })
export class SettingsService {
  readonly settings = signal<HubSettings>(this.loadInitial());

  readonly isSupabaseConfigured = computed(() => {
    const s = this.settings();
    return Boolean(s.supabaseUrl.trim() && s.supabaseAnonKey.trim());
  });

  readonly isGithubConfigured = computed(() => {
    const s = this.settings();
    return Boolean(s.githubToken.trim() && s.githubRepo.trim() && s.githubBranch.trim());
  });

  readonly isGeminiConfigured = computed(() => Boolean(this.settings().geminiApiKey.trim()));

  update(next: HubSettings): void {
    const sanitized: HubSettings = {
      supabaseUrl: next.supabaseUrl.trim(),
      supabaseAnonKey: next.supabaseAnonKey.trim(),
      githubToken: next.githubToken.trim(),
      githubRepo: next.githubRepo.trim() || DEFAULT_SETTINGS.githubRepo,
      githubBranch: next.githubBranch.trim() || DEFAULT_SETTINGS.githubBranch,
      geminiApiKey: next.geminiApiKey.trim(),
    };
    this.settings.set(sanitized);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(sanitized));
    } catch {
      // Ignore storage quota / privacy mode failures
    }
  }

  clear(): void {
    this.settings.set({ ...DEFAULT_SETTINGS });
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  }

  private loadInitial(): HubSettings {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return { ...DEFAULT_SETTINGS };
      }
      const parsed = JSON.parse(raw) as Partial<HubSettings>;
      return {
        supabaseUrl: String(parsed.supabaseUrl ?? ''),
        supabaseAnonKey: String(parsed.supabaseAnonKey ?? ''),
        githubToken: String(parsed.githubToken ?? ''),
        githubRepo: String(parsed.githubRepo ?? DEFAULT_SETTINGS.githubRepo),
        githubBranch: String(parsed.githubBranch ?? DEFAULT_SETTINGS.githubBranch),
        geminiApiKey: String(parsed.geminiApiKey ?? ''),
      };
    } catch {
      return { ...DEFAULT_SETTINGS };
    }
  }
}
