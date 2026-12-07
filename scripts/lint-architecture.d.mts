export interface ArchitectureLintViolation {
  readonly rule: string;
  readonly file: string;
  readonly message: string;
}

export interface ArchitectureLintResult {
  readonly ok: boolean;
  readonly violations: readonly ArchitectureLintViolation[];
}

export function runArchitectureLint(repoRoot: string): ArchitectureLintResult;
