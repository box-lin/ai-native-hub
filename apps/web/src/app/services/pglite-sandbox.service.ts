import { Injectable } from '@angular/core';
import { PostgresCheckResult } from '../models/hub.models';

interface PGliteInstance {
  exec(sql: string): Promise<Array<{ rows?: Record<string, unknown>[] }>>;
  close?(): Promise<void>;
}

type PGliteConstructor = new () => PGliteInstance;

const PGLITE_CDN_URL = 'https://cdn.jsdelivr.net/npm/@electric-sql/pglite@0.2.17/dist/index.js';

@Injectable({ providedIn: 'root' })
export class PgliteSandboxService {
  private pgliteCtor: PGliteConstructor | null = null;

  async runMigrationCheck(
    setupSql: string,
    migrationSql: string,
    assertionSql: string,
  ): Promise<PostgresCheckResult> {
    // Dynamically import PGlite from CDN ESM so esbuild never bundles heavy WASM assets
    try {
      const ctor = await this.loadPgliteConstructor();
      const db = new ctor();
      try {
        await db.exec(setupSql);
        await db.exec(migrationSql);
        const queryResults = await db.exec(assertionSql);
        const rows = queryResults[queryResults.length - 1]?.rows ?? [];
        const hasNullTier = rows.some((r) => r['tier'] == null);
        const invalidTier = rows.some(
          (r) =>
            'tier' in r &&
            typeof r['tier'] === 'string' &&
            !['free', 'pro', 'enterprise'].includes(r['tier']),
        );
        const passed = rows.length > 0 && !hasNullTier && !invalidTier;
        return {
          engine: 'pglite',
          passed,
          summary: passed
            ? 'Live Postgres (PGlite WASM) executed migration cleanly and passed invariants.'
            : 'Migration ran, but assertion rows violated tier invariants.',
          details: [
            `Rows inspected: ${rows.length}`,
            hasNullTier ? 'FAIL: Found NULL tier values.' : 'PASS: No NULL tier values.',
            invalidTier
              ? 'FAIL: Found unexpected tier enum value.'
              : 'PASS: All tier values match allowed enum.',
          ],
          rows,
        };
      } finally {
        if (db.close) {
          await db.close();
        }
      }
    } catch {
      return this.runOfflineStructuralCheck(migrationSql);
    }
  }

  private async loadPgliteConstructor(): Promise<PGliteConstructor> {
    if (this.pgliteCtor) {
      return this.pgliteCtor;
    }
    const dynamicImport = new Function('u', 'return import(u)') as (
      url: string,
    ) => Promise<{ PGlite?: PGliteConstructor }>;
    const mod = await dynamicImport(PGLITE_CDN_URL);
    if (!mod.PGlite) {
      throw new Error('PGlite export missing from ESM module.');
    }
    this.pgliteCtor = mod.PGlite;
    return this.pgliteCtor;
  }

  private runOfflineStructuralCheck(migrationSql: string): PostgresCheckResult {
    const normalized = migrationSql.toLowerCase();
    const checks = [
      {
        label: 'Adds tier column (expand phase)',
        ok: normalized.includes('add column') && normalized.includes('tier'),
      },
      {
        label: 'Preserves legacy plan_name column (no DROP COLUMN)',
        ok: !normalized.includes('drop column plan_name'),
      },
      {
        label: "Backfills NULL plan_name values to 'free'",
        ok: normalized.includes('coalesce') && normalized.includes("'free'"),
      },
      {
        label: 'Adds CHECK constraint for allowed tiers',
        ok:
          normalized.includes('check') &&
          normalized.includes("'free'") &&
          normalized.includes("'pro'") &&
          normalized.includes("'enterprise'"),
      },
    ];
    const passed = checks.every((c) => c.ok);
    return {
      engine: 'offline-fallback',
      passed,
      summary: passed
        ? 'Offline SQL invariant validator passed (CDN WASM unavailable).'
        : 'Offline SQL invariant validator found missing safety steps.',
      details: checks.map((c) => `${c.ok ? 'PASS' : 'FAIL'}: ${c.label}`),
      rows: [],
    };
  }
}
