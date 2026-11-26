import { describe, expect, it } from "vitest";
import { formatCwd } from "./index.js";

describe("formatCwd", () => {
  it("shortens the home directory", () => {
    expect(formatCwd("/home/u", "/home/u")).toBe("~");
    expect(formatCwd("/home/u/proj", "/home/u")).toMatch(/^~[\\/]proj$/);
  });

  it("leaves other paths alone", () => {
    expect(formatCwd("/srv/proj", "/home/u")).toBe("/srv/proj");
    expect(formatCwd("/srv/proj", undefined)).toBe("/srv/proj");
  });
});
