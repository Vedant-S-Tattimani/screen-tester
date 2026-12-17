import { monitorTests } from "@/data/tests";
import { testPath } from "@/data/testPath";
import { labTools } from "@/data/lab";
import type { CompletedInspection } from "./inspectionStorage";

export const paths = [
  ...new Set([
    ...monitorTests.map((test) => testPath(test.id)),
    ...labTools.map((tool) => tool.href),
  ]),
];
export function pending(record: CompletedInspection) {
  return [
    ...new Set(
      Object.entries(record.observations)
        .filter(
          ([, o]) =>
            ["ISSUE", "UNSURE", "NEEDS_ATTENTION", "CHECK"].includes(
              o.result || "",
            ) || o.pixelDefects?.length,
        )
        .map(([id]) => paths.find((p) => p.endsWith("/" + id.split("/").pop())))
        .filter((p): p is string => !!p),
    ),
  ];
}
const keys = [
  "screen-tester:dark",
  "screen-tester:tv",
  "screen-tester:awake",
  "screen-tester:library",
  "screen-tester:playlists",
  "screen-tester:photos",
  "screen-tester:usage",
  "screen-tester:settings",
  "screen-tester:warm",
  "screen-tester-speedtest-history-v2",
  "monitor_tester_active_session",
  "monitor_tester_monitor_profile",
  "monitor_tester_saved_profiles",
  "monitor_tester_inspection_history",
  "monitor_tester_comparison_observations",
  "monitor-tester-observations",
];
export function snapshot() {
  return Object.fromEntries(
    keys.flatMap((k) => {
      const v = localStorage.getItem(k);
      return v === null ? [] : [[k, v]];
    }),
  ) as Record<string, string>;
}
export function readBackup(raw: string) {
  const { version, data } = JSON.parse(raw);
  if (
    version !== 1 ||
    !data ||
    typeof data !== "object" ||
    Array.isArray(data) ||
    !Object.keys(data).length
  )
    throw Error();
  for (const [key, value] of Object.entries(data)) {
    if (!keys.includes(key) || typeof value !== "string") throw Error();
    const x = JSON.parse(value);
    if (
      [
        "screen-tester:dark",
        "screen-tester:tv",
        "screen-tester:awake",
      ].includes(key)
    ) {
      if (typeof x !== "boolean") throw Error();
      continue;
    }
    if (key.endsWith(":warm")) {
      if (!Number.isFinite(x)) throw Error();
      continue;
    }
    if (!x || typeof x !== "object") throw Error();
    const list =
      /(:photos|:playlists|:usage|profiles|history|history-v2)$/.test(key);
    if (list !== Array.isArray(x)) throw Error();
    if (
      key.endsWith(":photos") &&
      x.some(
        (p: { src: string; name: string; record: string }) =>
          typeof p.name !== "string" ||
          typeof p.record !== "string" ||
          !/^data:image\/jpeg;base64,[a-zA-Z0-9+/=]+$/.test(p.src),
      )
    )
      throw Error();
    if (
      key.endsWith(":usage") &&
      x.some(
        (u: { date: string; hours: number; name: string }) =>
          typeof u.name !== "string" ||
          typeof u.date !== "string" ||
          !Number.isFinite(u.hours),
      )
    )
      throw Error();
    if (
      key.endsWith(":library") &&
      ![x.favorites, x.recent].every(
        (a) =>
          Array.isArray(a) &&
          a.every(
            (p) =>
              typeof p === "string" && /^\/(tools|tests)\/[a-z0-9-]+$/.test(p),
          ),
      )
    )
      throw Error();
    if (
      key.endsWith(":playlists") &&
      x.some(
        (l: { name: string; paths: string[] }) =>
          typeof l.name !== "string" ||
          !l.paths.length ||
          !l.paths.every((p) => paths.includes(p)),
      )
    )
      throw Error();
    if (
      key.endsWith("active_session") &&
      !x.queue.every(
        (p: string) => paths.includes(p) || p === "/monitor-inspection/summary",
      )
    )
      throw Error();
    if (
      key.endsWith("inspection_history") &&
      x.some(
        (r: CompletedInspection) =>
          !r.observations ||
          !r.monitorProfile ||
          !Array.isArray(r.pixelDefects) ||
          typeof r.id !== "string" ||
          typeof r.date !== "string",
      )
    )
      throw Error();
  }
  return data as Record<string, string>;
}
export function restore(data: Record<string, string>) {
  const old = snapshot();
  function apply(items: Record<string, string>) {
    keys.forEach((k) => localStorage.removeItem(k));
    Object.entries(items).forEach(([k, v]) => localStorage.setItem(k, v));
  }
  try {
    apply(data);
  } catch (err) {
    apply(old);
    throw err;
  }
  sessionStorage.removeItem("monitor-tester-workflow");
}
export function findSpots(p: Uint8ClampedArray, w: number, h: number) {
  const spots: number[][] = [];
  for (let y = 3; y < h - 3; y++)
    for (let x = 3; x < w - 3; x++) {
      const i = (y * w + x) * 4;
      for (let k = 0; k < 3; k++) {
        const neighbors = [
          p[i + k - 12],
          p[i + k + 12],
          p[i + k - 12 * w],
          p[i + k + 12 * w],
        ];
        if (
          Math.max(...neighbors) - Math.min(...neighbors) < 24 &&
          Math.abs(p[i + k] - neighbors.reduce((s, v) => s + v, 0) / 4) > 74
        ) {
          if (
            !spots.some(([a, b]) => Math.abs(a - x) < 6 && Math.abs(b - y) < 6)
          )
            spots.push([x, y]);
          if (spots.length === 50) return spots;
          break;
        }
      }
    }
  return spots;
}
