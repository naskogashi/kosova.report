// A page opened before a deploy still asks for that build's files, which the new build has
// removed. Loading the page again fetches the new build; the report draft is on the device.
const KEY = "kr-stale-reload";
const PAUSE_MS = 60_000;

export function isStaleBuildError(error) {
  if (!error) return false;
  return (
    error.name === "ChunkLoadError" ||
    /loading (css )?chunk|failed to load chunk|dynamically imported module|importing a module script failed/i.test(
      String(error.message || ""),
    )
  );
}

// Reloads at most once a minute, so a file that is really missing can't cause a reload loop.
// Returns false when it didn't reload: the normal error page is shown instead.
export function reloadOnce({
  storage = () => window.sessionStorage,
  online = () => navigator.onLine,
  reload = () => window.location.reload(),
  now = Date.now(),
} = {}) {
  try {
    if (!online()) return false;
    const store = storage();
    if (now - Number(store.getItem(KEY) || 0) < PAUSE_MS) return false;
    store.setItem(KEY, String(now));
  } catch {
    return false;
  }
  reload();
  return true;
}
