import { Injectable, inject } from '@angular/core';
import { GithubCommitResult, QUADRANT_MAP, Quadrant } from '../models/hub.models';
import { SettingsService } from './settings.service';

@Injectable({ providedIn: 'root' })
export class GithubArsenalService {
  private readonly settingsService = inject(SettingsService);

  buildGitPath(quadrant: Quadrant, slug: string): string {
    const folder = QUADRANT_MAP[quadrant]?.folder ?? 'standards-harness';
    const cleanSlug = slug
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/^-+|-+$/g, '');
    return `arsenal/skills/${folder}/${cleanSlug || 'skill'}/SKILL.md`;
  }

  encodeUtf8Base64(content: string): string {
    const bytes = new TextEncoder().encode(content);
    const binary = Array.from(bytes, (b) => String.fromCharCode(b)).join('');
    return btoa(binary);
  }

  async commitSkill(
    quadrant: Quadrant,
    slug: string,
    markdown: string,
  ): Promise<GithubCommitResult> {
    const { githubToken, githubRepo, githubBranch } = this.settingsService.settings();
    if (!githubToken || !githubRepo) {
      throw new Error('GitHub PAT and repository must be configured in Settings.');
    }

    const gitPath = this.buildGitPath(quadrant, slug);
    const encodedPath = gitPath
      .split('/')
      .map((segment) => encodeURIComponent(segment))
      .join('/');
    const endpoint = `https://api.github.com/repos/${githubRepo}/contents/${encodedPath}`;
    const headers: Record<string, string> = {
      Authorization: `Bearer ${githubToken}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
    };

    // Fetch existing SHA for idempotent updates
    let existingSha: string | undefined;
    const getResp = await fetch(`${endpoint}?ref=${encodeURIComponent(githubBranch)}`, {
      method: 'GET',
      headers,
    });
    if (getResp.ok) {
      const existing = (await getResp.json()) as { sha?: string };
      existingSha = existing.sha;
    } else if (getResp.status !== 404) {
      const body = await getResp.text();
      throw new Error(`GitHub lookup failed (${getResp.status}): ${body.slice(0, 180)}`);
    }

    const putResp = await fetch(endpoint, {
      method: 'PUT',
      headers: {
        ...headers,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        message: `feat(arsenal): adopt skill ${slug}`,
        content: this.encodeUtf8Base64(markdown),
        branch: githubBranch,
        ...(existingSha ? { sha: existingSha } : {}),
      }),
    });

    if (!putResp.ok) {
      const body = await putResp.text();
      throw new Error(`GitHub commit failed (${putResp.status}): ${body.slice(0, 220)}`);
    }

    const result = (await putResp.json()) as {
      commit?: { sha?: string; html_url?: string };
      content?: { html_url?: string };
    };

    return {
      commitSha: result.commit?.sha ?? 'committed',
      htmlUrl:
        result.content?.html_url ??
        result.commit?.html_url ??
        `https://github.com/${githubRepo}/blob/${githubBranch}/${gitPath}`,
      gitPath,
    };
  }
}
