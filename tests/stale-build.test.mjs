import assert from "node:assert/strict";
import test from "node:test";
import { isStaleBuildError, reloadOnce } from "../src/lib/stale-build.js";

function setup({ online = true, last } = {}) {
  const data = new Map(
    last === undefined ? [] : [["kr-stale-reload", String(last)]],
  );
  const calls = { reloads: 0 };
  return {
    calls,
    options: {
      storage: () => ({
        getItem: (k) => data.get(k) ?? null,
        setItem: (k, v) => data.set(k, v),
      }),
      online: () => online,
      reload: () => calls.reloads++,
    },
  };
}

test("recognises missing build files, not other errors", () => {
  assert.ok(
    isStaleBuildError(
      Object.assign(new Error("x"), { name: "ChunkLoadError" }),
    ),
  );
  assert.ok(
    isStaleBuildError(
      new Error("Failed to load chunk /_next/static/chunks/a.js from module 1"),
    ),
  );
  assert.ok(
    isStaleBuildError(
      new TypeError("Failed to fetch dynamically imported module: /a.js"),
    ),
  );
  assert.equal(isStaleBuildError(new TypeError("Failed to fetch")), false);
  assert.equal(isStaleBuildError(undefined), false);
});

test("reloads once, then shows the error page for a minute", () => {
  const { calls, options } = setup();
  assert.equal(reloadOnce({ ...options, now: 1_000_000 }), true);
  assert.equal(reloadOnce({ ...options, now: 1_030_000 }), false);
  assert.equal(calls.reloads, 1);
  assert.equal(reloadOnce({ ...options, now: 1_061_000 }), true);
});

test("never reloads offline or without storage", () => {
  const offline = setup({ online: false });
  assert.equal(reloadOnce({ ...offline.options, now: 1_000_000 }), false);
  const blocked = setup();
  const storage = () => {
    throw new Error("SecurityError");
  };
  assert.equal(
    reloadOnce({ ...blocked.options, storage, now: 1_000_000 }),
    false,
  );
  assert.equal(offline.calls.reloads + blocked.calls.reloads, 0);
});
