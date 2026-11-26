/** Token and cost counters; a structural subset of pi-ai's `Usage`. */
export interface UsageLike {
  input: number;
  output: number;
  cacheRead: number;
  cacheWrite: number;
  cost: { total: number };
}

/** The parts of a session entry we read. Pi's entry union is wider; we only look at these fields. */
export interface EntryLike {
  type: string;
  usage?: UsageLike;
  message?: { role: string; usage?: UsageLike };
}

/** Totals over a whole session. */
export interface SessionStats {
  input: number;
  output: number;
  cacheRead: number;
  cacheWrite: number;
  cost: number;
  /** Cache hit rate (0-100) of the latest assistant message, if it had any prompt tokens. */
  cacheHitRate: number | undefined;
}

/** Providers that bill by subscription although they authenticate with an API key (as Pi's footer does). */
const SUBSCRIPTION_PROVIDERS = new Set(["kimi-coding"]);

/**
 * Compact token count: `842`, `1.2k`, `12k`, `1.5M`, `1M`.
 *
 * @param count - Number of tokens.
 */
export function formatTokens(count: number): string {
  const short = (value: number, unit: string): string => `${value.toFixed(1).replace(/\.0$/, "")}${unit}`;
  if (count < 1000) return String(Math.round(count));
  if (count < 10_000) return short(count / 1000, "k");
  if (count < 1_000_000) return `${Math.round(count / 1000)}k`;
  if (count < 10_000_000) return short(count / 1_000_000, "M");
  return `${Math.round(count / 1_000_000)}M`;
}

/**
 * Share of the prompt that was served from cache, in percent.
 *
 * @returns `undefined` when the prompt had no tokens.
 */
export function cacheHitRate(usage: UsageLike): number | undefined {
  const prompt = usage.input + usage.cacheRead + usage.cacheWrite;
  return prompt > 0 ? (usage.cacheRead / prompt) * 100 : undefined;
}

/**
 * Sums usage over all session entries, like Pi's built-in footer: assistant messages, tool results,
 * and standalone usage / compaction / branch-summary entries all count.
 */
export function computeStats(entries: Iterable<EntryLike>): SessionStats {
  const stats: SessionStats = {
    input: 0,
    output: 0,
    cacheRead: 0,
    cacheWrite: 0,
    cost: 0,
    cacheHitRate: undefined,
  };
  for (const entry of entries) {
    const usage = entry.type === "message" ? entry.message?.usage : entry.usage;
    if (!usage) continue;
    stats.input += usage.input;
    stats.output += usage.output;
    stats.cacheRead += usage.cacheRead;
    stats.cacheWrite += usage.cacheWrite;
    stats.cost += usage.cost.total;
    if (entry.type === "message" && entry.message?.role === "assistant") {
      stats.cacheHitRate = cacheHitRate(usage);
    }
  }
  return stats;
}

/** True when the provider bills by subscription, so a dollar amount would be misleading. */
export function isSubscription(provider: string, usesOAuth: boolean): boolean {
  return usesOAuth || SUBSCRIPTION_PROVIDERS.has(provider);
}

/** The cost is shown only when something was spent and the user does not pay per token. */
export function shouldShowCost(cost: number, subscription: boolean): boolean {
  return cost > 0 && !subscription;
}
