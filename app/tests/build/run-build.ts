/**
 * ONE way for the build tests to shell out to the real production build.
 *
 * Two requirements live here: the timeout budget (Verify's 30-minute job
 * cap minus the observed worst-case suite times leaves room for 480s), and
 * the failure format — the thrown error names HOW the child ended (exit
 * status, kill signal, timeout kill, elapsed ms) BEFORE the captured
 * output, so a future stall is diagnosable from the CI log in one look.
 * execFileSync already reports the cause on the thrown error (status /
 * signal / ETIMEDOUT); the old inline pattern just dropped it.
 */
import { execFileSync } from "node:child_process";

/** Timeout budget for `npm run build` in the build tests. */
export const BUILD_TIMEOUT_MS = 480_000;

export interface RunCommandOptions {
  cwd?: string;
  timeoutMs?: number;
  env?: NodeJS.ProcessEnv;
  /** Label used in the thrown error (e.g. "npm run build"). */
  label?: string;
}

interface FailedChild {
  stdout?: Buffer | string;
  stderr?: Buffer | string;
  /** Exit status when the child ran to completion; null when killed. */
  status?: number | null;
  /** Kill signal (e.g. "SIGTERM") when the child did not exit itself. */
  signal?: string | null;
  /** "ETIMEDOUT" when Node killed the child for breaching `timeout`. */
  code?: unknown;
}

const textOf = (part: Buffer | string | undefined): string =>
  part === undefined ? "" : typeof part === "string" ? part : part.toString();

/**
 * Runs `file args` synchronously. On ANY failure throws an Error whose
 * first line names how the child ended; the captured stdout/stderr follow.
 */
export function runCommandOrThrow(file: string, args: string[], options: RunCommandOptions = {}): void {
  const { cwd, timeoutMs = BUILD_TIMEOUT_MS, env, label = `${file} ${args.join(" ")}` } = options;
  const started = Date.now();
  try {
    execFileSync(file, args, { cwd, stdio: "pipe", timeout: timeoutMs, env });
  } catch (error) {
    const elapsedMs = Date.now() - started;
    const failed = error as FailedChild;
    const timedOut = failed.code === "ETIMEDOUT";
    let cause: string;
    if (timedOut) {
      cause = `timeout kill after ${timeoutMs}ms budget (signal ${failed.signal ?? "SIGTERM"}, elapsed ${elapsedMs}ms)`;
    } else if (failed.signal) {
      cause = `killed by signal ${failed.signal} (elapsed ${elapsedMs}ms)`;
    } else if (failed.status !== undefined && failed.status !== null) {
      cause = `exit status ${failed.status} (elapsed ${elapsedMs}ms)`;
    } else {
      cause = `failed to start (elapsed ${elapsedMs}ms): ${error instanceof Error ? error.message : String(error)}`;
    }
    const stdout = textOf(failed.stdout);
    const stderr = textOf(failed.stderr);
    const output =
      stdout || stderr
        ? `--- stdout ---\n${stdout}${stderr ? `--- stderr ---\n${stderr}` : ""}`
        : (error instanceof Error ? error.message : String(error));
    throw new Error(`${label} failed: ${cause}\n${output}`);
  }
}

export interface RunBuildOptions {
  /** App root to run the build in. */
  appRoot: string;
  /** npm script; default "build". */
  script?: string;
  timeoutMs?: number;
}

/**
 * Runs the real production build the way CI does (NODE_ENV=production —
 * Vitest sets NODE_ENV=test and Vite would otherwise build a non-prod
 * shell). Shared by slice2-surface and pwa-build.
 */
export function runProductionBuild(options: RunBuildOptions): void {
  const { appRoot, script = "build", timeoutMs = BUILD_TIMEOUT_MS } = options;
  runCommandOrThrow("npm", ["run", script], {
    cwd: appRoot,
    timeoutMs,
    env: { ...process.env, NODE_ENV: "production", FORCE_COLOR: "0" },
    label: `npm run ${script}`,
  });
}
