"use client";
import { useCopy } from "@/lib/studioCopy";

import { useState } from "react";
import type { CompletedInspection } from "@/lib/inspectionStorage";
import type { InspectionReportData } from "./types";
import { Columns2, Share2 } from "lucide-react";

export function reportSummary(report: InspectionReportData) {
  const { statusCounts: s, pixelDefectsCount } = report.overview;
  const rows = report.testResults.filter(
    (test) => test.observation !== "NOT_TESTED",
  );
  return [
    "Screen Tester · Visual inspection",
    report.timestamp,
    `Normal: ${s.normal} · Attention: ${s.attention} · Unsure: ${s.unsure} · Untested: ${s.notTested}`,
    `Pixel markers: ${pixelDefectsCount}`,
    "",
    ...rows.map((test) => test.name + " — " + test.observationLabel),
    "",
    "These are browser checks and personal observations.",
  ].join("\n");
}

function value(item: CompletedInspection, id: string) {
  const result = item.observations?.[id]?.result;
  return result === "PASS" || result === "LOOKS_NORMAL"
    ? "Normal"
    : result === "ISSUE" || result === "NEEDS_ATTENTION"
      ? "Attention"
      : result === "UNSURE"
        ? "Unsure"
        : "—";
}

function Compare({ records }: { records: CompletedInspection[] }) {
  const copy = useCopy();

  const [first, setFirst] = useState(records[0].id);
  const [second, setSecond] = useState(records[1].id);
  const a = records.find((r) => r.id === first) || records[0];
  const b = records.find((r) => r.id === second) || records[1];
  const tests = Array.from(
    new Set([
      ...Object.keys(a.observations || {}),
      ...Object.keys(b.observations || {}),
    ]),
  );
  const metrics = [
    ["Completed", a.completedCount, b.completedCount],
    ["Passed", a.passCount, b.passCount],
    ["Issues", a.issueCount, b.issueCount],
    ["Unsure", a.unsureCount, b.unsureCount],
    ["Pixel markers", a.pixelDefects?.length || 0, b.pixelDefects?.length || 0],
    ...tests.map((id) => [id.replaceAll("-", " "), value(a, id), value(b, id)]),
  ];
  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        {[a, b].map((record, i) => (
          <label key={i} className="min-w-0 text-sm font-semibold">
            {copy("Inspection")}
            {i ? "B" : "A"}
            <select
              className="mt-1 block w-full rounded-lg border bg-white p-3"
              value={record.id}
              onChange={(e) => (i ? setSecond : setFirst)(e.target.value)}
            >
              {records.map((r, index) => (
                <option key={r.id} value={r.id}>
                  #{index + 1} · {new Date(r.date).toLocaleString()} ·{" "}
                  {r.monitorProfile?.model || r.workflowTitle}
                </option>
              ))}
            </select>
          </label>
        ))}
      </div>
      {a.id === b.id ? (
        <p>{copy("Pick two different inspections.")}</p>
      ) : (
        <table className="w-full table-fixed text-left text-sm">
          <thead>
            <tr>
              <th className="w-[44%] p-2">{copy("Result")}</th>
              <th>A</th>
              <th>B</th>
            </tr>
          </thead>
          <tbody>
            {metrics.map(([label, left, right], i) => (
              <tr
                key={i}
                className={left !== right ? "bg-blue-50" : "border-t"}
              >
                <th className="break-words p-2 font-medium">{label}</th>
                <td>{left}</td>
                <td>{right}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <p className="text-xs text-gray-600">
        {copy(
          "Highlighted rows differ. A dash means there was no recorded observation.",
        )}
      </p>
    </div>
  );
}

export function ReportActions({
  report,
  records,
}: {
  report: InspectionReportData | null;
  records: CompletedInspection[];
}) {
  const copy = useCopy();

  const [compare, setCompare] = useState(false);
  const [preview, setPreview] = useState(false);
  const [notice, setNotice] = useState("");
  const text = report ? reportSummary(report) : "";
  async function share() {
    try {
      if (navigator.share) {
        await navigator.share({ title: "Screen Tester inspection", text });
        setNotice("Share dialog closed.");
      } else {
        await navigator.clipboard.writeText(text);
        setNotice("Summary copied.");
      }
    } catch (e) {
      setNotice(
        e instanceof Error && e.name === "AbortError"
          ? copy("Sharing cancelled.")
          : copy("Select the text below to copy it manually."),
      );
    }
  }
  function download() {
    const url = URL.createObjectURL(
      new Blob([text], { type: "text/plain;charset=utf-8" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "inspection-summary.txt";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return (
    <section
      lang="en"
      className="space-y-4 rounded-2xl border border-gray-200 bg-white p-4 text-gray-950 print:hidden"
    >
      <div className="flex flex-wrap items-center gap-3">
        <button
          className="inline-flex min-h-11 items-center gap-2 rounded-xl border px-4 text-sm font-semibold"
          aria-expanded={compare}
          onClick={() => setCompare(!compare)}
        >
          <Columns2 size={17} />
          {copy("Compare inspections")}
        </button>
        {report && (
          <button
            className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-blue-700 px-4 text-sm font-semibold text-white"
            aria-expanded={preview}
            onClick={() => {
              setPreview(!preview);
              setNotice("");
            }}
          >
            <Share2 size={17} />
            {copy("Share summary")}
          </button>
        )}
      </div>
      {compare &&
        (records.length > 1 ? (
          <Compare records={records} />
        ) : (
          <p className="text-sm">
            {copy(
              "Save or import two reports in History to compare them side by side.",
            )}
          </p>
        ))}
      {preview && report && (
        <div className="space-y-3">
          <p className="text-sm">
            {copy(
              "Review before sharing. Notes, monitor profile and device identifiers are excluded.",
            )}
          </p>
          <textarea
            className="h-48 w-full rounded-xl border p-3 text-sm"
            aria-label={copy("Summary to share")}
            readOnly
            value={text}
            onFocus={(event) => event.target.select()}
          />
          <div className="flex flex-wrap gap-3">
            <button
              className="rounded-xl bg-blue-700 px-4 py-3 text-sm text-white"
              onClick={share}
            >
              {copy("Share or copy")}
            </button>
            <button
              className="rounded-xl border px-4 py-3 text-sm"
              onClick={download}
            >
              {copy("Download text")}
            </button>
          </div>
          <p role="status">{notice}</p>
        </div>
      )}
    </section>
  );
}
