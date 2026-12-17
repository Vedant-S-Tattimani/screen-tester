"use client";
import {useCopy} from "@/lib/studioCopy";
import {FrameSkipping,FineDetail,ReadingMotion} from "@/components/tools/DisplayPatterns";

import { useEffect, useRef, useState } from "react";
import { calculators } from "@/data/lab";

const action =
  "mt-5 rounded-xl bg-blue-700 hover:bg-blue-800 px-5 py-3 text-white font-semibold disabled:opacity-50";
const pad =
  "grid min-h-60 place-items-center rounded-xl bg-slate-950 p-6 text-center text-white focus-visible:ring-4 ring-blue-400";

function Results({ values }: { values: Record<string, number> }) {
  return (
    <dl
      aria-live="polite"
      className="mt-5 divide-y divide-slate-700 rounded-xl bg-slate-950 px-5 text-white"
    >
      {Object.entries(values).map(([label, value]) => (
        <div key={label} className="flex flex-wrap justify-between gap-2 py-4">
          <dt>{label}</dt>
          <dd className="font-mono text-sky-300">
            {value.toLocaleString("en-US", { maximumFractionDigits: 4 })}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function Calculator({ tool }: { tool: (typeof calculators)[number] }) {
 const copy=useCopy();

  const defaults = tool.fields.map(([, value]) => String(value));
  const [inputs, set] = useState(defaults);
  const numbers = inputs.map(Number);
  const valid = numbers.every((n, i) => {
    const label = tool.fields[i][0];
    if (!Number.isFinite(n) || n <= 0 || n > 1e9) return false;
    if (label === "Hours per day") return n <= 24;
    return (
      !/\(px\)|Columns|Rows|Buffer count|Bits per pixel/.test(label) ||
      Number.isInteger(n)
    );
  });
  const output = valid ? tool.calculate(...numbers) : {};
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        {tool.fields.map(([label], i) => (
          <label key={label} className="text-sm font-medium">
            {label}
            <input
              type="number"
              step="any"
              value={inputs[i]}
              onChange={(e) =>
                set(inputs.map((v, j) => (i === j ? e.target.value : v)))
              }
              className="mt-1 block w-full rounded-lg border border-slate-300 bg-white p-3 text-base"
            />
          </label>
        ))}
      </div>
      {valid && Object.values(output).every(Number.isFinite) ? (
        <Results values={output} />
      ) : (
        <p role="alert" className="mt-4 text-red-700">{copy("Enter positive values up to a billion. Use whole pixel and item counts and at most 24 hours per day.")}</p>
      )}
      <button className={action} onClick={() => set(defaults)}>{copy("Reset values")}</button>
    </>
  );
}

function Keyboard() {
 const copy=useCopy();

  const [keys, set] = useState<string[]>([]);
  const [peak, record] = useState(0);
  return (
    <div
      tabIndex={0}
      className={pad}
      onBlur={() => set([])}
      onKeyDown={(e) => {
        if (e.key === "Tab") return;
        e.preventDefault();
        const next = Array.from(new Set([...keys, e.code || e.key]));
        set(next);
        record(Math.max(peak, next.length));
      }}
      onKeyUp={(e) => set(keys.filter((k) => k !== (e.code || e.key)))}
    >
      <p>{copy("Click here to focus · Tab to exit")}</p>
      <strong className="break-all font-mono text-2xl text-sky-300">
        {keys.join(" + ") || "—"}
      </strong>
      <p>
        {keys.length} {copy("held · Peak")} {peak}
      </p>
    </div>
  );
}

function PointerPad({ id }: { id: string }) {
 const copy=useCopy();

  const [counts, set] = useState<Record<string, number>>({});
  const [message, show] = useState("Ready");
  const area = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = area.current;
    if (!el || id !== "wheel-test") return;
    function wheel(e: WheelEvent) {
      if (e.ctrlKey) return;
      e.preventDefault();
      show(
        `X ${e.deltaX} · Y ${e.deltaY} ${["pixels", "lines", "pages"][e.deltaMode]}`,
      );
      set((c) => ({ Events: (c.Events || 0) + 1 }));
    }
    el.addEventListener("wheel", wheel, { passive: false });
    return () => el.removeEventListener("wheel", wheel);
  }, [id]);
  return (
    <>
      <div
        ref={area}
        className={pad + " touch-none select-none"}
        onContextMenu={(e) => e.preventDefault()}
        onMouseDown={(e) => {
          if (id !== "mouse-buttons") return;
          e.preventDefault();
          const name =
            ["Primary", "Middle", "Secondary", "Back", "Forward"][e.button] ||
            "Button " + e.button;
          show(name);
          set((c) => ({ ...c, [name]: (c[name] || 0) + 1 }));
        }}
        onPointerMove={(e) => {
          if (id !== "pen-pressure") return;
          if (e.pointerType !== "pen")
            return show("Use a pen. Mouse and touch pressure are excluded.");
          const pressure = e.pressure;
          show(
            `Pressure ${pressure.toFixed(3)} · Tilt X ${e.tiltX}° · Y ${e.tiltY}°`,
          );
          set((c) => ({
            "Peak pressure": Math.max(c["Peak pressure"] || 0, pressure),
          }));
        }}
      >
        {message}
      </div>
      <Results values={counts} />
      <button
        className={action}
        onClick={() => {
          set({});
          show("Ready");
        }}
      >{copy("Reset")}</button>
    </>
  );
}

function Viewport() {
  const [sizes, set] = useState<Record<string, number>>({});
  useEffect(() => {
    const v = window.visualViewport;
    const update = () =>
      set({
        "Layout width (CSS px)": document.documentElement.clientWidth,
        "Layout height (CSS px)": document.documentElement.clientHeight,
        ...(v && {
          "Visible width (CSS px)": v.width,
          "Visible height (CSS px)": v.height,
          "Visual scale": v.scale,
        }),
      });
    update();
    window.addEventListener("resize", update);
    v?.addEventListener("resize", update);
    return () => {
      window.removeEventListener("resize", update);
      v?.removeEventListener("resize", update);
    };
  }, []);
  return <Results values={sizes} />;
}

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function Contrast() {
 const copy=useCopy();

  const [colors, set] = useState(["#172554", "#ffffff"]);
  const [a, b] = colors.map(luminance);
  return (
    <>
      <div className="flex flex-wrap gap-6">
        {colors.map((color, i) => (
          <label key={i}>
            {i ? copy("Background") : copy("Text")} · {color}
            <input
              type="color"
              value={color}
              className="block h-14 w-full"
              onChange={(e) =>
                set(colors.map((c, j) => (i === j ? e.target.value : c)))
              }
            />
          </label>
        ))}
      </div>
      <p
        className="my-5 rounded-xl p-8 text-center text-xl"
        style={{ color: colors[0], background: colors[1] }}
      >{copy("The quick brown fox jumps over the lazy dog.")}</p>
      <strong aria-live="polite">{copy("Contrast")}{" "}
        {((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)).toFixed(2)} : 1
      </strong>
    </>
  );
}

function Pacing() {
 const copy=useCopy();

  const [running, start] = useState(false);
  const [samples, set] = useState<number[]>([]);
  useEffect(() => {
    if (!running) return;
    const times: number[] = [];
    let last: number | undefined;
    let frame: number;
    function tick(now: number) {
      if (last !== undefined) times.push(now - last);
      last = now;
      if (times.length === 120) {
        set(times);
        start(false);
      } else frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [running]);
  const max = Math.max(1, ...samples);
  return (
    <>
      <div className="flex h-44 items-end gap-px rounded-xl bg-slate-950 p-3">
        {samples.map((t, i) => (
          <div
            key={i}
            title={t.toFixed(2) + " ms"}
            className="flex-1 bg-sky-400"
            style={{ height: (t / max) * 100 + "%" }}
          />
        ))}
      </div>
      {samples.length > 0 && (
        <Results
          values={{
            "Mean (ms)": samples.reduce((a, b) => a + b) / samples.length,
            "Longest (ms)": max,
            "Shortest (ms)": Math.min(...samples),
          }}
        />
      )}
      <button
        className={action}
        disabled={running}
        onClick={() => {
          set([]);
          start(true);
        }}
      >
        {running ? copy("Recording…") : copy("Record 120 intervals")}
      </button>
    </>
  );
}

import Studio from "@/components/studio/Studio"
import {studio} from "@/data/lab"
import {MotionGuard} from "@/components/studio/Quick"
export default function Instrument({ id }: { id: string }) {
  if(studio.some(item=>item.id===id)) return <Studio id={id}/>;
  const calculator = calculators.find((c) => c.id === id);
  if (calculator) return <Calculator tool={calculator} />;
  switch (id) {
    case "frame-skipping": return <div className="relative min-h-64"><MotionGuard id={id}><FrameSkipping/></MotionGuard></div>;
    case "chroma-subsampling":
    case "line-pairs": return <FineDetail mode={id}/>;
    case "reading-motion": return <ReadingMotion/>;
    case "viewport":
      return <Viewport />;
    case "frame-pacing":
      return <Pacing />;
    case "key-rollover":
      return <Keyboard />;
    case "contrast-ratio":
      return <Contrast />;
    default:
      return <PointerPad id={id} />;
  }
}
