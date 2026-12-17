"use client";
import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/routing";
import {
  getInspectionHistory,
  startNewInspectionSession,
  getActiveInspectionSession,
  archiveCurrentInspection,
  type CompletedInspection,
} from "@/lib/inspectionStorage";
import { useCopy } from "@/lib/studioCopy";
import {
  snapshot,
  readBackup,
  restore,
  paths,
  pending,
  findSpots,
} from "@/lib/studioStorage";
import { labTools } from "@/data/lab";

type Photo = { name: string; src: string; record: string };
type List = { name: string; paths: string[] };
type Usage = { name: string; date: string; hours: number };
function useList<T>(key: string) {
  const [items, set] = useState<T[]>([]),
    t = useCopy();
  useEffect(() => {
    try {
      set(JSON.parse(localStorage.getItem(key) || "[]"));
    } catch {}
  }, [key]);
  function save(next: T[]) {
    try {
      localStorage.setItem(key, JSON.stringify(next));
      set(next);
      return true;
    } catch {
      alert(
        t(
          "Storage full or unavailable. Export a backup and remove older photos.",
        ),
      );
      return false;
    }
  }
  return [items, save] as const;
}
function Backup() {
  const t = useCopy(),
    [status, set] = useState("");
  function download() {
    try {
      const data = snapshot();
      if (!Object.keys(data).length) {
        set(t("Nothing saved yet."));
        return;
      }
      const a = document.createElement("a");
      a.download = "screen-tester-backup.json";
      a.href = URL.createObjectURL(
        new Blob([JSON.stringify({ version: 1, data })], {
          type: "application/json",
        }),
      );
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    } catch {
      set(t("Backup unavailable."));
    }
  }
  async function upload(file: File) {
    try {
      if (file.size > 16000000) throw Error();
      const data = readBackup(await file.text());
      if (
        !confirm(t("Replace local data with this backup? Export a copy first."))
      )
        return;
      restore(data);
      location.reload();
    } catch {
      set(
        t(
          "Could not restore this file. Check its format and available storage.",
        ),
      );
    }
  }
  return (
    <>
      <p>
        {t(
          "Backups include private notes and images. Keep the file safe and only restore your own exports.",
        )}
      </p>
      <button onClick={download}>{t("Export backup")}</button>
      <label>
        {t("Restore backup")}
        <input
          type="file"
          accept=".json"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void upload(f);
            e.target.value = "";
          }}
        />
      </label>
      <output>{status}</output>
    </>
  );
}
function Playlists({ record }: { record?: CompletedInspection }) {
  const locale = useLocale(),
    t = useCopy(),
    titles = useTranslations("TestPages"),
    [lists, save] = useList<List>("screen-tester:playlists");
  const [name, rename] = useState(""),
    [queue, update] = useState<string[]>([]),
    [path, pick] = useState(paths[0]);
  function title(path: string) {
    const id = path.split("/").pop()!,
      key = id + ".title";
    return titles.has(key)
      ? titles(key)
      : t(labTools.find((x) => x.id === id)?.title || id.replaceAll("-", " "));
  }
  function run(items: string[], label: string) {
    if (!items.length || !items.every((p) => paths.includes(p))) return;
    const current = getActiveInspectionSession();
    if (
      current &&
      (current.generalNotes || Object.keys(current.observations).length)
    ) {
      if (!confirm(t("Archive the active inspection and start a new one?")))
        return;
      archiveCurrentInspection();
    }
    startNewInspectionSession(label, items);
    location.assign("/" + locale + items[0]);
  }
  const unresolved = record ? pending(record) : [];
  return (
    <>
      {record && (
        <button
          disabled={!unresolved.length}
          onClick={() => run(unresolved, t("Retest"))}
        >
          {t("Retest unresolved checks")} ({unresolved.length})
        </button>
      )}
      <label>
        {t("Playlist name")}
        <input
          value={name}
          maxLength={64}
          onChange={(e) => rename(e.target.value)}
        />
      </label>
      <select
        aria-label={t("Test")}
        value={path}
        onChange={(e) => pick(e.target.value)}
      >
        {paths.map((p) => (
          <option key={p} value={p}>
            {title(p)}
          </option>
        ))}
      </select>
      <button
        disabled={queue.includes(path)}
        onClick={() => update([...queue, path])}
      >
        {t("Add test")}
      </button>
      {queue.map((p, i) => (
        <div key={p} className="choices">
          <span>
            {i + 1}. {title(p)}
          </span>
          <button
            aria-label={t("Move up")}
            disabled={!i}
            onClick={() => {
              const a = [...queue];
              a.splice(i, 1);
              a.splice(i - 1, 0, p);
              update(a);
            }}
          >
            ↑
          </button>
          <button
            aria-label={t("Remove")}
            onClick={() => update(queue.filter((x) => x !== p))}
          >
            ×
          </button>
        </div>
      ))}
      <div className="choices">
        <button
          disabled={!queue.length || !name.trim()}
          onClick={() => {
            if (
              save([
                ...lists.filter((l) => l.name !== name.trim()),
                { name: name.trim(), paths: queue },
              ])
            ) {
              rename("");
              update([]);
            }
          }}
        >
          {lists.some((l) => l.name === name.trim()) ? t("Update") : t("Save")}
        </button>
        <button
          disabled={!queue.length}
          onClick={() => run(queue, name || t("Playlist"))}
        >
          {t("Start")}
        </button>
      </div>
      {lists.map((l, i) => (
        <div key={i} className="choices">
          <b>
            {l.name} ({l.paths.length})
          </b>
          <button onClick={() => run(l.paths, l.name)}>{t("Start")}</button>
          <button
            onClick={() => {
              rename(l.name);
              update(l.paths);
            }}
          >
            {t("Edit")}
          </button>
          <button onClick={() => save(lists.filter((x) => x !== l))}>
            {t("Delete")}
          </button>
        </div>
      ))}
    </>
  );
}
function Photos({ record }: { record?: CompletedInspection }) {
  const t = useCopy(),
    [photos, save] = useList<Photo>("screen-tester:photos"),
    [src, set] = useState(""),
    [name, caption] = useState(""),
    [status, say] = useState(""),
    [dots, mark] = useState<number[][]>([]);
  async function analyze(f: File) {
    set("");
    say("");
    mark([]);
    try {
      const url = URL.createObjectURL(f),
        img = new Image();
      img.src = url;
      try {
        await img.decode();
      } finally {
        URL.revokeObjectURL(url);
      }
      const c = document.createElement("canvas"),
        r = Math.min(1, 1280 / Math.max(img.width, img.height));
      c.width = img.width * r;
      c.height = img.height * r;
      const ctx = c.getContext("2d")!;
      ctx.drawImage(img, 0, 0, c.width, c.height);
      const spots = findSpots(
        ctx.getImageData(0, 0, c.width, c.height).data,
        c.width,
        c.height,
      );
      mark(spots.map(([x, y]) => [(100 * x) / c.width, (100 * y) / c.height]));
      set(c.toDataURL("image/jpeg", 0.82));
    } catch {
      say(t("Cannot open this image."));
    }
  }
  return (
    <>
      <p>
        {t(
          "Use a close-up of one solid color. Circles mark up to 50 isolated color changes in a resized image. Dust, reflections and camera noise can cause false results. Confirm on the screen.",
        )}
      </p>
      <label>
        {t("Choose photo")}
        <input
          type="file"
          accept="image/*"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void analyze(f);
            e.target.value = "";
          }}
        />
      </label>
      {src && (
        <>
          <div className="relative">
            <img src={src} alt={t("Screen photo")} className="w-full" />
            {dots.map(([x, y], i) => (
              <i
                key={i}
                className="absolute size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-red-500"
                style={{ left: x + "%", top: y + "%" }}
              />
            ))}
          </div>
          <p>
            {t("Possible spots")} · {dots.length}
            {dots.length === 50 ? "+" : ""}
          </p>
          <label>
            {t("Caption")}
            <input
              value={name}
              maxLength={120}
              onChange={(e) => caption(e.target.value)}
            />
          </label>
          <button
            onClick={() => {
              if (
                save([
                  ...photos,
                  {
                    src,
                    name: name || new Date().toLocaleString(),
                    record: record?.id || "",
                  },
                ])
              ) {
                set("");
                caption("");
                say(t("Saved on this device."));
              }
            }}
          >
            {t("Save photo without markers")}
          </button>
        </>
      )}
      <output>{status}</output>
      {photos.map((p, i) => (
        <div className="choices" key={i}>
          <img src={p.src} width={80} alt={p.name} />
          {p.name}
          <button onClick={() => save(photos.filter((x) => p !== x))}>
            {t("Delete")}
          </button>
        </div>
      ))}
      <Link href="/tools/warranty">{t("Warranty report")} →</Link>
    </>
  );
}
function Warranty({ record: r }: { record: CompletedInspection }) {
  const t = useCopy(),
    [photos] = useList<Photo>("screen-tester:photos"),
    [selected, select] = useState<Photo[]>([]),
    [contact, edit] = useState("");
  return (
    <>
      <label>
        {t("Contact and claim details")}
        <textarea value={contact} onChange={(e) => edit(e.target.value)} />
      </label>
      <Link href="/tools/photo-review">{t("Add photo evidence")} →</Link>
      {photos.map((p, i) => (
        <label className="choices" key={i}>
          <input
            type="checkbox"
            checked={selected.includes(p)}
            onChange={() =>
              select(
                selected.includes(p)
                  ? selected.filter((x) => x !== p)
                  : [...selected, p],
              )
            }
          />
          <img src={p.src} width={68} alt="" />
          {p.name} {p.record === r.id ? "✓" : ""}
        </label>
      ))}
      <article
        id="claim"
        className="space-y-3 whitespace-pre-wrap border-t pt-4"
      >
        <h2 className="text-xl font-bold">{t("Warranty report")}</h2>
        <p>{contact}</p>
        <p>
          {new Date(r.date).toLocaleString()} · {r.workflowTitle}
        </p>
        <p>
          {[
            r.monitorProfile.brand,
            r.monitorProfile.model,
            r.monitorProfile.serialNumber,
            r.monitorProfile.purchaseDate,
          ]
            .filter(Boolean)
            .join(" · ")}
        </p>
        <p>
          {t("Issues")} · {r.issueCount} / {r.completedCount}
        </p>
        {Object.entries(r.observations).map(([id, o]) => (
          <p key={id}>
            {id} · {o.result} {o.notes}
          </p>
        ))}
        <p>
          {t("Pixel markers")} · {r.pixelDefects.length}
        </p>
        <p>{r.generalNotes}</p>
        {selected.map((p, i) => (
          <figure key={i}>
            <img src={p.src} alt={p.name} />
            <figcaption>{p.name}</figcaption>
          </figure>
        ))}
        <small>
          {t(
            "User observations only. Warranty eligibility is determined by the seller or manufacturer.",
          )}
        </small>
      </article>
      <button onClick={() => window.print()}>{t("Print or save PDF")}</button>
    </>
  );
}
function Usage() {
  const t = useCopy(),
    [items, save] = useList<Usage>("screen-tester:usage"),
    [hours, set] = useState(1),
    [name, edit] = useState("");
  return (
    <>
      <label>
        {t("Display name")}
        <input value={name} onChange={(e) => edit(e.target.value)} />
      </label>
      <label>
        {t("Hours of use")}
        <input
          type="number"
          value={hours || ""}
          max="24"
          min="0.01"
          step="0.1"
          onChange={(e) => set(+e.target.value)}
        />
      </label>
      <button
        disabled={!name.trim() || hours <= 0 || hours > 24}
        onClick={() =>
          save([
            { name: name.trim(), hours, date: new Date().toISOString() },
            ...items,
          ])
        }
      >
        {t("Log hours")}
      </button>
      {[...new Set(items.map((i) => i.name))].map((n) => (
        <b key={n}>
          {n} ·{" "}
          {items
            .filter((i) => i.name === n)
            .reduce((a, i) => a + i.hours, 0)
            .toFixed(2)}{" "}
          h
        </b>
      ))}
      {items.map((i, k) => (
        <div className="choices" key={k}>
          {new Date(i.date).toLocaleDateString()} · {i.name} · {i.hours} h
          <button onClick={() => save(items.filter((x) => x !== i))}>
            {t("Delete")}
          </button>
        </div>
      ))}
    </>
  );
}
export default function Records({ id }: { id: string }) {
  const t = useCopy(),
    [history, set] = useState<CompletedInspection[]>([]),
    [index, pick] = useState(0),
    [filter, change] = useState("");
  useEffect(() => set(getInspectionHistory()), []);
  const record = history[index],
    profile = (r: CompletedInspection) =>
      [
        r.monitorProfile.brand,
        r.monitorProfile.model,
        r.monitorProfile.serialNumber,
      ]
        .filter(Boolean)
        .join(" ") || t("Unnamed display");
  if (id === "backup") return <Backup />;
  const health = id === "health-history" || id === "oled-usage";
  return (
    <>
      {id === "oled-usage" && <Usage />}
      {history.length === 0 ? (
        <Link href="/monitor-inspection">
          {t("Start an inspection to save results")} →
        </Link>
      ) : health ? (
        <>
          <label>
            {t("Display")}
            <select value={filter} onChange={(e) => change(e.target.value)}>
              <option value="">{t("All displays")}</option>
              {[...new Set(history.map(profile))].map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
          </label>
          {history
            .filter((r) => !filter || profile(r) === filter)
            .map((r) => (
              <article key={r.id} className="space-y-2 rounded-xl border p-3">
                <b>
                  {profile(r)} · {new Date(r.date).toLocaleDateString()}
                </b>
                <p>
                  {r.workflowTitle} · {r.completedCount}/{r.totalTests}
                </p>
                <div className="flex h-2 overflow-hidden rounded bg-gray-200">
                  {[r.passCount, r.issueCount, r.unsureCount].map((n, i) => (
                    <div
                      key={i}
                      style={{
                        background: ["#16816a", "#e45454", "#eab308"][i],
                        width: (100 * n) / Math.max(r.totalTests, 1) + "%",
                      }}
                    />
                  ))}
                </div>
                <p>
                  {t("Passed")} {r.passCount} · {t("Issues")} {r.issueCount} ·{" "}
                  {t("Unsure")} {r.unsureCount} · {t("Pixel markers")}{" "}
                  {r.pixelDefects.length}
                </p>
              </article>
            ))}
        </>
      ) : (
        <label>
          {t("Saved inspection")}
          <select value={index} onChange={(e) => pick(+e.target.value)}>
            {history.map((r, i) => (
              <option key={r.id} value={i}>
                {new Date(r.date).toLocaleString()} · {profile(r)} ·{" "}
                {r.workflowTitle}
              </option>
            ))}
          </select>
        </label>
      )}
      {id === "photo-review" && <Photos record={record} />}
      {id === "playlists" && <Playlists record={record} />}
      {id === "warranty" && record && (
        <Warranty key={record.id} record={record} />
      )}
      <Link href="/monitor-inspection/summary">
        {t("Reports and comparisons")} →
      </Link>
    </>
  );
}
