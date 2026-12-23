import { mkdtemp, readFile, rm, stat, utimes, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { acquireLock, isRunning } from "./single-instance";

let dir: string;
let lock: string;
const releases: (() => Promise<void>)[] = [];

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), "bgs-lock-"));
  lock = join(dir, "watch.lock");
});

afterEach(async () => {
  await Promise.all(releases.splice(0).map((release) => release()));
  await rm(dir, { recursive: true, force: true });
});

async function take(pid: number, running: boolean, heartbeatMs?: number) {
  const outcome = await acquireLock(lock, {
    pid,
    running: () => running,
    ...(heartbeatMs === undefined ? {} : { heartbeatMs }),
  });
  if (outcome.acquired) {
    releases.push(outcome.release);
  }
  return outcome;
}

async function age(path: string, ms: number): Promise<void> {
  const past = new Date(Date.now() - ms);
  await utimes(path, past, past);
}

describe("acquireLock", () => {
  it("lets one watcher in and refuses a second while the first runs", async () => {
    expect((await take(100, true)).acquired).toBe(true);
    expect(await take(200, true)).toEqual({ acquired: false, holder: 100 });
  });

  it("takes over the lock of a watcher that died", async () => {
    await writeFile(lock, "100");
    expect((await take(200, false)).acquired).toBe(true);
    expect(await readFile(lock, "utf8")).toBe("200");
  });

  it("takes over a lock no longer refreshed, even if its process id is reused", async () => {
    // The 23/11/2026 outage: after a reboot the id belonged to an unrelated program.
    await writeFile(lock, "4084");
    await age(lock, 60 * 60_000);
    expect((await take(200, true)).acquired).toBe(true);
    expect(await readFile(lock, "utf8")).toBe("200");
  });

  it("keeps the lock fresh while it is held, and stops on release", async () => {
    const first = await take(100, false, 10);
    if (!first.acquired) {
      throw new Error("expected the lock");
    }
    await age(lock, 60 * 60_000);
    await new Promise((resolve) => setTimeout(resolve, 80));
    expect(Date.now() - (await stat(lock)).mtimeMs).toBeLessThan(60_000);
    expect(await take(200, true)).toEqual({ acquired: false, holder: 100 });
    await first.release();
    await writeFile(lock, "300");
    await age(lock, 60 * 60_000);
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(Date.now() - (await stat(lock)).mtimeMs).toBeGreaterThan(59 * 60_000);
  });

  it("frees the lock on stop, only if it still holds it", async () => {
    const first = await take(100, false);
    if (!first.acquired) {
      throw new Error("expected the lock");
    }
    await writeFile(lock, "300");
    await first.release();
    expect(await readFile(lock, "utf8")).toBe("300");
    await writeFile(lock, "100");
    await first.release();
    await expect(readFile(lock, "utf8")).rejects.toThrow();
  });

  it("knows this very process is running", () => {
    expect(isRunning(process.pid)).toBe(true);
  });
});
