import { describe, expect, it } from "vitest";
import { renderBar, severity } from "./bar.js";

describe("severity", () => {
  it("switches at 70 and 90 percent, exclusive", () => {
    expect(severity(69)).toBe("normal");
    expect(severity(70)).toBe("normal");
    expect(severity(71)).toBe("warning");
    expect(severity(90)).toBe("warning");
    expect(severity(91)).toBe("error");
  });
});

describe("renderBar", () => {
  it("fills proportionally", () => {
    expect(renderBar(0)).toBe("────────");
    expect(renderBar(18)).toBe("━━──────");
    expect(renderBar(100)).toBe("━━━━━━━━");
  });

  it("clamps and survives NaN", () => {
    expect(renderBar(250)).toBe("━━━━━━━━");
    expect(renderBar(-5)).toBe("────────");
    expect(renderBar(NaN)).toBe("────────");
  });
});
