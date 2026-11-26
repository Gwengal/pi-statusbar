import { describe, expect, it, vi } from "vitest";
import { GitDirty } from "./git.js";

const flush = () => new Promise((resolve) => setImmediate(resolve));

function setup(outputs: (string | Error)[]) {
  let time = 0;
  const run = vi.fn((_cwd: string) => {
    const next = outputs.shift() ?? "";
    return next instanceof Error ? Promise.reject(next) : Promise.resolve(next);
  });
  const onChange = vi.fn();
  const git = new GitDirty(onChange, run, () => time, 5000);
  return {
    git,
    run,
    onChange,
    advance: (ms: number) => {
      time += ms;
    },
  };
}

describe("GitDirty", () => {
  it("is unknown at first, then reports the cached answer and notifies", async () => {
    const { git, onChange } = setup([" M file.ts\n"]);
    expect(git.get("/r")).toBeUndefined();
    await flush();
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(git.get("/r")).toBe(true);
  });

  it("treats empty output as clean", async () => {
    const { git } = setup([""]);
    git.get("/r");
    await flush();
    expect(git.get("/r")).toBe(false);
  });

  it("runs at most once per interval and never twice concurrently", async () => {
    const { git, run, advance } = setup(["", "x"]);
    git.get("/r");
    git.get("/r"); // in flight
    expect(run).toHaveBeenCalledTimes(1);
    await flush();
    advance(4999);
    git.get("/r");
    expect(run).toHaveBeenCalledTimes(1);
    advance(1);
    git.get("/r");
    expect(run).toHaveBeenCalledTimes(2);
  });

  it("keeps directories apart", async () => {
    const { git, run } = setup(["", ""]);
    git.get("/a");
    git.get("/b");
    expect(run).toHaveBeenCalledTimes(2);
    await flush();
  });

  it("reports unknown on errors", async () => {
    const { git } = setup([new Error("no git")]);
    git.get("/r");
    await flush();
    expect(git.get("/r")).toBeUndefined();
  });
});
