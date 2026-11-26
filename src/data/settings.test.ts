import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { autoCompactionEnabled } from "./settings.js";

afterEach(() => vi.unstubAllEnvs());

function write(dir: string, content: unknown): void {
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "settings.json"), JSON.stringify(content));
}

describe("autoCompactionEnabled", () => {
  it("defaults to on, honours the global setting and lets the project override it", () => {
    const root = mkdtempSync(join(tmpdir(), "statusbar-"));
    vi.stubEnv("PI_CODING_AGENT_DIR", join(root, "agent"));
    const project = join(root, "project");
    expect(autoCompactionEnabled(project)).toBe(true);
    write(join(root, "agent"), { compaction: { enabled: false } });
    expect(autoCompactionEnabled(project)).toBe(false);
    write(join(project, ".pi"), { compaction: { enabled: true } });
    expect(autoCompactionEnabled(project)).toBe(true);
  });
});
