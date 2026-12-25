export type Quadrant =
  | 'design_specs'
  | 'frontend_angular'
  | 'backend_services'
  | 'database_sql'
  | 'testing_evals'
  | 'standards_harness';

export type CardStatus = 'unread' | 'practiced' | 'adopted' | 'archived';

export type SandboxMode = 'spec_review' | 'browser_pglite' | 'jetson_runner';

export type KataLanguage = 'angular' | 'go' | 'kotlin' | 'python' | 'sql';

export type RunnerLanguage = 'go' | 'kotlin' | 'python';

export type StackKey = 'angular' | 'go' | 'kotlin' | 'python';

export interface StackTranslation {
  angular: string;
  go: string;
  kotlin: string;
  python: string;
}

export interface WorkflowCard {
  id: string;
  quadrant: Quadrant;
  slug: string;
  title: string;
  summary: string;
  sourceUrl: string;
  sourceName: string;
  enterpriseScore: number;
  whyEnterprise: string;
  coreWorkflow: string[];
  stackTranslation: StackTranslation;
  skillDraft: string;
  status: CardStatus;
  createdAt: string;
}

export interface KataFile {
  path: string;
  content: string;
}

export interface VerificationSuite {
  rubric?: string[];
  test_command?: string;
  assertion_sql?: string;
}

export interface Kata {
  id: string;
  cardId: string;
  title: string;
  durationMinutes: number;
  sandboxMode: SandboxMode;
  language: KataLanguage;
  scenario: string;
  constraints: string[];
  starterFiles: KataFile[];
  verificationSuite: VerificationSuite;
}

export interface SandboxJob {
  id: string;
  kataId: string | null;
  language: RunnerLanguage;
  files: KataFile[];
  status: 'queued' | 'running' | 'passed' | 'failed' | 'timeout' | 'error';
  stdout: string;
  stderr: string;
  exitCode: number | null;
  durationMs: number | null;
  createdAt: string;
  completedAt: string | null;
}

export interface HubSettings {
  supabaseUrl: string;
  supabaseAnonKey: string;
  githubToken: string;
  githubRepo: string;
  githubBranch: string;
  geminiApiKey: string;
}

export interface QuadrantMeta {
  id: Quadrant;
  label: string;
  shortLabel: string;
  folder: string;
  accent: string;
}

export interface RubricCheckResult {
  criterion: string;
  passed: boolean;
  note: string;
}

export interface PostgresCheckResult {
  engine: 'pglite' | 'offline-fallback';
  passed: boolean;
  summary: string;
  details: string[];
  rows: Record<string, unknown>[];
}

export interface GithubCommitResult {
  commitSha: string;
  htmlUrl: string;
  gitPath: string;
}

export const QUADRANT_LIST: QuadrantMeta[] = [
  {
    id: 'design_specs',
    label: 'Design & Specs',
    shortLabel: 'Design',
    folder: 'design-specs',
    accent: '#a78bfa',
  },
  {
    id: 'frontend_angular',
    label: 'Frontend (Angular)',
    shortLabel: 'Angular',
    folder: 'frontend-angular',
    accent: '#f472b6',
  },
  {
    id: 'backend_services',
    label: 'Backend Services',
    shortLabel: 'Backend',
    folder: 'backend-services',
    accent: '#38bdf8',
  },
  {
    id: 'database_sql',
    label: 'Database & SQL',
    shortLabel: 'Postgres',
    folder: 'database-sql',
    accent: '#34d399',
  },
  {
    id: 'testing_evals',
    label: 'Testing & Evals',
    shortLabel: 'Testing',
    folder: 'testing-evals',
    accent: '#fbbf24',
  },
  {
    id: 'standards_harness',
    label: 'Standards & Harness',
    shortLabel: 'Harness',
    folder: 'standards-harness',
    accent: '#fb7185',
  },
];

export const QUADRANT_MAP: Record<Quadrant, QuadrantMeta> = Object.fromEntries(
  QUADRANT_LIST.map((q) => [q.id, q]),
) as Record<Quadrant, QuadrantMeta>;
