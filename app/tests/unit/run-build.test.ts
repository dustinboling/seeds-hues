/**
 * The shared build invoker (tests/build/run-build.ts) must report HOW the
 * child ended — exit status, kill signal, timeout kill, elapsed ms — before
 * the captured output, so a stalled build is diagnosable from the CI log in
 * one look. The old inline pattern (`npm run build failed:\n<output>`)
 * named neither the signal nor the timeout.
 */
import { describe, expect, it } from "vitest";
import { BUILD_TIMEOUT_MS, runCommandOrThrow } from "../build/run-build";

const NODE = process.execPath;

describe("runCommandOrThrow", () => {
  it("budgets the build at 480s", () => {
    expect(BUILD_TIMEOUT_MS).toBe(480_000);
  });

  it("does not throw when the child exits zero", () => {
    expect(() => runCommandOrThrow(NODE, ["-e", "process.exit(0)"], { timeoutMs: 10_000 })).not.toThrow();
  });

  it("names the timeout kill and signal when the timeout fires", () => {
    let message = "";
    try {
      runCommandOrThrow(NODE, ["-e", "setTimeout(() => {}, 30_000)"], { timeoutMs: 100, label: "sleep-past-timeout" });
    } catch (error) {
      message = (error as Error).message;
    }
    expect(message, "expected the timeout kill to throw").not.toBe("");
    expect(message).toMatch(/timeout/i);
    expect(message).toContain("SIGTERM");
    expect(message).toMatch(/elapsed \d+ms/);
  });

  it("carries the exit status before the captured output on non-zero exit", () => {
    let message = "";
    try {
      runCommandOrThrow(
        NODE,
        ["-e", "console.log('marker-out'); console.error('marker-err'); process.exit(3)"],
        { timeoutMs: 10_000, label: "exit-three" },
      );
    } catch (error) {
      message = (error as Error).message;
    }
    expect(message, "expected the non-zero exit to throw").not.toBe("");
    expect(message).toContain("exit status 3");
    expect(message).toContain("marker-out");
    expect(message).toContain("marker-err");
    expect(message).toMatch(/elapsed \d+ms/);
    // The diagnosis must come first: one look at the CI log names the cause
    // without scrolling through pages of build output.
    expect(message.indexOf("exit status 3")).toBeLessThan(message.indexOf("marker-out"));
  });
});
