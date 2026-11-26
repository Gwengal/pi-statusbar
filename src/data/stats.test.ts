import { describe, expect, it } from "vitest";
import {
  cacheHitRate,
  computeStats,
  formatTokens,
  isSubscription,
  shouldShowCost,
  type UsageLike,
} from "./stats.js";

const usage = (input: number, output: number, cacheRead = 0, cacheWrite = 0, cost = 0): UsageLike => ({
  input,
  output,
  cacheRead,
  cacheWrite,
  cost: { total: cost },
});

describe("formatTokens", () => {
  it.each([
    [0, "0"],
    [842, "842"],
    [1200, "1.2k"],
    [2000, "2k"],
    [12_345, "12k"],
    [1_000_000, "1M"],
    [1_500_000, "1.5M"],
    [25_000_000, "25M"],
  ])("%d -> %s", (count, expected) => {
    expect(formatTokens(count)).toBe(expected);
  });
});

describe("cacheHitRate", () => {
  it("is cacheRead over the whole prompt", () => {
    expect(cacheHitRate(usage(10, 5, 90, 0))).toBe(90);
    expect(cacheHitRate(usage(10, 5, 80, 10))).toBe(80);
  });

  it("is undefined without prompt tokens", () => {
    expect(cacheHitRate(usage(0, 5))).toBeUndefined();
  });
});

describe("computeStats", () => {
  it("sums every usage-bearing entry kind and takes the cache rate of the last assistant message", () => {
    const stats = computeStats([
      { type: "message", message: { role: "user" } },
      { type: "message", message: { role: "assistant", usage: usage(10, 1, 0, 0, 0.1) } },
      { type: "message", message: { role: "toolResult", usage: usage(1, 1, 0, 0, 0.01) } },
      { type: "compaction", usage: usage(5, 5, 0, 0, 0.02) },
      { type: "usage", usage: usage(1, 1) },
      { type: "message", message: { role: "assistant", usage: usage(10, 2, 90, 0, 0.1) } },
      { type: "label" },
    ]);
    expect(stats).toMatchObject({ input: 27, output: 10, cacheRead: 90, cacheWrite: 0 });
    expect(stats.cost).toBeCloseTo(0.23);
    expect(stats.cacheHitRate).toBe(90);
  });
});

describe("cost visibility", () => {
  it("shows only when spent and not on a subscription", () => {
    expect(shouldShowCost(0.42, false)).toBe(true);
    expect(shouldShowCost(0, false)).toBe(false);
    expect(shouldShowCost(0.42, true)).toBe(false);
  });

  it("treats OAuth and kimi-coding as subscriptions", () => {
    expect(isSubscription("anthropic", true)).toBe(true);
    expect(isSubscription("kimi-coding", false)).toBe(true);
    expect(isSubscription("anthropic", false)).toBe(false);
  });
});
