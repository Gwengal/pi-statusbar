import { visibleWidth } from "@earendil-works/pi-tui";
import { describe, expect, it } from "vitest";
import { cleanStatus, composeLine, joinStatuses } from "./layout.js";

describe("composeLine", () => {
  it("right-aligns to the exact width", () => {
    const line = composeLine("left", "right", 20);
    expect(line).toBe("left" + " ".repeat(11) + "right");
    expect(visibleWidth(line)).toBe(20);
  });

  it("truncates the left part first and keeps the right part", () => {
    const line = composeLine("a very long left part", "right", 16);
    expect(line.endsWith("  right")).toBe(true);
    expect(line).toContain("…");
    expect(visibleWidth(line)).toBe(16);
  });

  it("does not count ANSI codes and never exceeds the width", () => {
    const left = "\x1b[2mleft side is long\x1b[0m";
    const right = "\x1b[31mred\x1b[0m";
    for (let width = 1; width < 30; width++) {
      expect(visibleWidth(composeLine(left, right, width))).toBeLessThanOrEqual(width);
    }
    expect(visibleWidth(composeLine(left, right, 30))).toBe(30);
  });

  it("falls back to the right part alone when the left has no room", () => {
    expect(composeLine("left", "right", 6)).toBe("right");
  });

  it("handles an empty right part", () => {
    expect(composeLine("left", "", 10)).toBe("left");
    expect(visibleWidth(composeLine("a long left part", "", 8))).toBe(8);
  });
});

describe("cleanStatus", () => {
  it("strips pi-limits right-alignment padding", () => {
    expect(cleanStatus("\x1b[0m    5h 9%")).toBe("5h 9%");
    expect(cleanStatus("\x1b[0m    5h 9%")).toBe("5h 9%");
  });

  it("trims NBSP and collapses control whitespace", () => {
    expect(cleanStatus(" a\n\tb  ")).toBe("a b");
  });
});

describe("joinStatuses", () => {
  it("sorts by key and joins with two spaces, skipping empty ones", () => {
    const map = new Map([
      ["z", "last"],
      ["a", "\x1b[0m  first"],
      ["m", "  "],
    ]);
    expect(joinStatuses(map)).toBe("first  last");
  });
});
