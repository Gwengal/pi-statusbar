import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

function readCompactionEnabled(file: string): boolean | undefined {
  try {
    const settings = JSON.parse(readFileSync(file, "utf8")) as { compaction?: { enabled?: unknown } };
    const enabled = settings.compaction?.enabled;
    return typeof enabled === "boolean" ? enabled : undefined;
  } catch {
    return undefined; // missing or unreadable file: fall through to the default
  }
}

/**
 * Whether auto-compaction is on. Extensions get no API for it, so read Pi's settings files:
 * project `.pi/settings.json` overrides the global one; the default is on.
 */
export function autoCompactionEnabled(cwd: string): boolean {
  const agentDir = process.env.PI_CODING_AGENT_DIR ?? join(homedir(), ".pi", "agent");
  return (
    readCompactionEnabled(join(cwd, ".pi", "settings.json")) ??
    readCompactionEnabled(join(agentDir, "settings.json")) ??
    true
  );
}
