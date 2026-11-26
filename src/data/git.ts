import { execFile } from "node:child_process";
import { promisify } from "node:util";

/** Runs `git status --porcelain` in a directory and resolves with its stdout. */
export type RunGitStatus = (cwd: string) => Promise<string>;

const execFileAsync = promisify(execFile);

const defaultRun: RunGitStatus = async (cwd) =>
  (await execFileAsync("git", ["status", "--porcelain"], { cwd, timeout: 2000, windowsHide: true })).stdout;

/**
 * Cached "is the working tree dirty?" check that never blocks rendering.
 *
 * `get()` returns the last known answer immediately and, at most once per `intervalMs` per directory,
 * starts a background `git status`. `onChange` fires when a refresh finishes with a new answer.
 */
export class GitDirty {
  private readonly cache = new Map<string, { dirty: boolean | undefined; checkedAt: number }>();
  private readonly running = new Set<string>();

  constructor(
    private readonly onChange: () => void,
    private readonly run: RunGitStatus = defaultRun,
    private readonly now: () => number = Date.now,
    private readonly intervalMs = 5000,
  ) {}

  /** @returns `true` dirty, `false` clean, `undefined` unknown (not checked yet, or git failed). */
  get(cwd: string): boolean | undefined {
    const entry = this.cache.get(cwd);
    const stale = !entry || this.now() - entry.checkedAt >= this.intervalMs;
    if (stale && !this.running.has(cwd)) this.refresh(cwd);
    return entry?.dirty;
  }

  private refresh(cwd: string): void {
    this.running.add(cwd);
    this.run(cwd).then(
      (stdout) => this.finish(cwd, stdout.trim() !== ""),
      () => this.finish(cwd, undefined), // errors: omit the marker
    );
  }

  private finish(cwd: string, dirty: boolean | undefined): void {
    const changed = this.cache.get(cwd)?.dirty !== dirty;
    this.cache.set(cwd, { dirty, checkedAt: this.now() });
    this.running.delete(cwd);
    if (changed) this.onChange();
  }
}
