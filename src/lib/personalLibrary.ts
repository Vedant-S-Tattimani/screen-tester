import { useSyncExternalStore } from "react";

const key = "screen-tester:library";
const empty = { favorites: [] as string[], recent: [] as string[] };
let fallback = "";
function snapshot() {
  try {
    return localStorage.getItem(key) || "";
  } catch {
    return fallback;
  }
}
function read(value: string) {
  try {
    const json = JSON.parse(value);
    const clean = (list: unknown): string[] =>
      Array.isArray(list)
        ? list.filter(
            (item) =>
              typeof item === "string" &&
              /^\/(tests|tools)\/[a-z0-9-]+$/.test(item),
          )
        : [];
    return { favorites: clean(json.favorites), recent: clean(json.recent) };
  } catch {
    return empty;
  }
}
function write(data: typeof empty) {
  fallback = JSON.stringify(data);
  try {
    localStorage.setItem(key, fallback);
  } catch {}
  window.dispatchEvent(new Event(key));
}
function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(key, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(key, callback);
  };
}
export function rememberVisit(path: string) {
  const data = read(snapshot());
  write({
    ...data,
    recent: [path, ...data.recent.filter((p) => p !== path)].slice(0, 20),
  });
}
export function useLibrary() {
  const value = useSyncExternalStore(subscribe, snapshot, () => "");
  return {
    ...read(value),
    toggle: (path: string) => {
      const data = read(snapshot());
      const list = data.favorites;
      write({
        ...data,
        favorites: list.includes(path)
          ? list.filter((p) => p !== path)
          : [path, ...list],
      });
    },
    clear: () => write({ ...read(snapshot()), recent: [] }),
  };
}
