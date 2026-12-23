import { readFile, rm, stat, utimes, writeFile } from "node:fs/promises";

/** Whether a process with this id is still running (signal 0 only checks). */
export function isRunning(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    // EPERM: it exists but belongs to someone else — still running.
    return (error as NodeJS.ErrnoException).code === "EPERM";
  }
}

export type LockOutcome =
  { acquired: true; release: () => Promise<void> } | { acquired: false; holder: number };

export interface LockOptions {
  pid?: number;
  running?: (pid: number) => boolean;
  now?: () => number;
  /** How often the holder refreshes the lock's date. */
  heartbeatMs?: number;
  /** A lock not refreshed for this long is abandoned, whatever process id it names. */
  staleAfterMs?: number;
}

const HEARTBEAT_MS = 60_000;
const STALE_AFTER_MS = 15 * 60_000;

async function refreshedWithin(path: string, ms: number, now: number): Promise<boolean> {
  const info = await stat(path).catch(() => undefined);
  return info !== undefined && now - info.mtimeMs < ms;
}

/**
 * One writer at a time on the data files (the store is single-writer): a lock file
 * holding the process id, whose date the holder refreshes every minute. A lock left by a
 * process that died is taken over, and so is one no longer refreshed: after a reboot its
 * process id can belong to an unrelated program (ERREURS.md, 23/12/2026).
 */
export async function acquireLock(path: string, options: LockOptions = {}): Promise<LockOutcome> {
  const {
    pid = process.pid,
    running = isRunning,
    now = Date.now,
    heartbeatMs = HEARTBEAT_MS,
    staleAfterMs = STALE_AFTER_MS,
  } = options;
  const holder = Number.parseInt(await readFile(path, "utf8").catch(() => ""), 10);
  if (
    Number.isInteger(holder) &&
    holder !== pid &&
    (await refreshedWithin(path, staleAfterMs, now())) &&
    running(holder)
  ) {
    return { acquired: false, holder };
  }
  await writeFile(path, String(pid));
  const holds = async () => (await readFile(path, "utf8").catch(() => "")) === String(pid);
  const heartbeat = setInterval(() => {
    void holds()
      .then(async (held) => {
        if (held) {
          const date = new Date(now());
          await utimes(path, date, date);
        }
      })
      .catch((error: unknown) => {
        process.stderr.write(`Lock heartbeat failed: ${String(error)}\n`);
      });
  }, heartbeatMs);
  heartbeat.unref();
  return {
    acquired: true,
    release: async () => {
      clearInterval(heartbeat);
      if (await holds()) {
        await rm(path, { force: true });
      }
    },
  };
}
