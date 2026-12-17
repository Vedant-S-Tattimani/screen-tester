"use client";
import { useCopy } from "@/lib/studioCopy";
import { useEffect, useRef, useState } from "react";
import { Maximize, Minimize } from "lucide-react";

const action =
  "rounded-xl bg-blue-700 px-4 py-3 text-sm font-semibold text-white";

function TestArea({ children }: { children: React.ReactNode }) {
  const copy = useCopy();

  const [large, setLarge] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!large) return;
    const old = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const exit = () => {
      if (!document.fullscreenElement) setLarge(false);
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !document.fullscreenElement) exit();
    };
    document.addEventListener("fullscreenchange", exit);
    document.addEventListener("keydown", key);
    return () => {
      document.body.style.overflow = old;
      document.removeEventListener("fullscreenchange", exit);
      document.removeEventListener("keydown", key);
    };
  }, [large]);
  function toggle() {
    if (large) {
      if (document.fullscreenElement)
        void document.exitFullscreen().catch(() => {});
    } else void ref.current?.requestFullscreen?.().catch(() => {});
    setLarge(!large);
  }
  return (
    <div
      ref={ref}
      data-pattern={large ? "" : undefined}
      className={
        large
          ? "fixed inset-0 z-[100] flex h-dvh flex-col overflow-auto bg-white p-3 text-gray-950"
          : "space-y-4"
      }
    >
      <div className="mb-3 flex justify-end">
        <button
          className="inline-flex items-center gap-2 rounded-lg border bg-white px-3 py-2 text-sm text-slate-950"
          onClick={toggle}
        >
          {large ? <Minimize size={16} /> : <Maximize size={16} />}
          {large ? copy("Exit") : copy("Fullscreen")}
        </button>
      </div>
      {children}
    </div>
  );
}

export function FrameSkipping() {
  const copy = useCopy();

  const [running, set] = useState(false);
  const [rate, show] = useState(0);
  const cells = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!running) return;
    let index = -1,
      start = 0,
      count = 0,
      handle = 0;
    const stop = () => {
      if (document.hidden) set(false);
    };
    const items = cells.current!.children;
    function tick(t: number) {
      if (index >= 0) (items[index] as HTMLElement).style.background = "";
      index = (index + 1) % items.length;
      (items[index] as HTMLElement).style.background = "#eeeeee";
      if (!start) start = t;
      else count++;
      if (t - start >= 1000) {
        show(Math.round((count * 1000) / (t - start)));
        start = t;
        count = 0;
      }
      handle = requestAnimationFrame(tick);
    }
    handle = requestAnimationFrame(tick);
    document.addEventListener("visibilitychange", stop);
    return () => {
      cancelAnimationFrame(handle);
      document.removeEventListener("visibilitychange", stop);
    };
  }, [running]);
  return (
    <>
      <p className="mb-4 text-sm">
        {copy(
          "Start the moving light, then photograph the grid with a slow shutter, around 1/10 second. Look for gaps in the sequence, reading left to right and wrapping to the next row. A camera or browser can introduce gaps too. Avoid this test if sensitive to moving lights.",
        )}
      </p>
      <TestArea>
        <div className="grid min-h-40 flex-1 place-items-center rounded-xl bg-black p-3">
          <div
            ref={cells}
            className="grid w-full max-w-5xl grid-cols-12 gap-1"
            aria-label={copy("72 positions, one per animation frame")}
          >
            {Array.from({ length: 72 }, (_, i) => (
              <div key={i} className="aspect-square bg-neutral-900" />
            ))}
          </div>
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <button
            className={action}
            onClick={() => {
              if (!running) show(0);
              set(!running);
            }}
          >
            {running ? copy("Stop") : copy("Start pattern")}
          </button>
          <span className="font-mono text-sm">
            {rate || "—"} {copy("browser frames/s")}
          </span>
        </div>
      </TestArea>
    </>
  );
}

function draw(
  canvas: HTMLCanvasElement,
  mode: string,
  step: number,
  axis: string,
) {
  const dpr = window.devicePixelRatio || 1;
  const w = (canvas.width = Math.max(1, Math.round(canvas.clientWidth * dpr)));
  const h = (canvas.height = Math.max(
    1,
    Math.round(canvas.clientHeight * dpr),
  ));
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const tile = document.createElement("canvas");
  tile.width = tile.height = 2 * step;
  const brush = tile.getContext("2d")!;
  const stripes = (a: string, b: string, top: number, height: number) => {
    brush.fillStyle = a;
    brush.fillRect(0, 0, 2 * step, 2 * step);
    brush.fillStyle = b;
    if (axis === "Vertical") brush.fillRect(0, 0, step, step * 2);
    else if (axis === "Horizontal") brush.fillRect(0, 0, step * 2, step);
    else {
      brush.fillRect(0, 0, step, step);
      brush.fillRect(step, step, step, step);
    }
    ctx.fillStyle = ctx.createPattern(tile, "repeat")!;
    ctx.fillRect(0, top, w, height);
  };
  if (mode === "line-pairs") {
    stripes("#111", "#eee", 0, h);
    return;
  }
  const half = Math.floor(h / 2);
  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, w, h);
  for (const i of [0, 1]) {
    const top = i * half;
    const a = i ? "#080808" : "#ff0000",
      b = i ? "#fafafa" : "#0045ff";
    stripes(a, b, top, Math.round(half * 0.48));
    ctx.fillStyle = b;
    ctx.fillRect(0, top + Math.round(half * 0.48), w, Math.ceil(half * 0.52));
    ctx.fillStyle = a;
    for (let j = 0; j < 3; j++) {
      const size = Math.min(
        Math.round(half * 0.13),
        Math.round((12 + j * 4) * dpr),
      );
      ctx.font = "bold " + size + "px monospace";
      ctx.fillText(
        "4:4:4   RGB   AaBb   123456789",
        10,
        top + Math.round(half * (0.63 + j * 0.15)),
      );
    }
  }
}

export function FineDetail({ mode }: { mode: string }) {
  const copy = useCopy();

  const [step, setStep] = useState(1);
  const [axis, setAxis] = useState("Vertical");
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    const render = () => draw(canvas, mode, step, axis);
    render();
    const observer =
      typeof ResizeObserver === "undefined" ? null : new ResizeObserver(render);
    observer?.observe(canvas);
    window.addEventListener("resize", render);
    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", render);
    };
  }, [mode, step, axis]);
  return (
    <>
      <p className="mb-4 text-sm">
        {copy("Use native resolution and 100% zoom.")}{" "}
        {mode === "line-pairs"
          ? copy("Look for uneven spacing or bands in the repeated pattern.")
          : copy(
              "Compare the colored text and lines above with the grayscale reference below. Smearing limited to the colors can indicate chroma loss. This visual check cannot identify the connection format.",
            )}
      </p>
      <TestArea>
        <canvas
          ref={ref}
          className="h-80 min-h-0 w-full flex-1 [image-rendering:pixelated]"
          aria-label={copy("Fine line reference")}
        />
        <div className="mt-4 flex flex-wrap gap-3">
          <label>
            {copy("Direction")}
            <select
              className="ml-2 rounded-lg border bg-white p-2"
              value={axis}
              onChange={(e) => setAxis(e.target.value)}
            >
              {["Vertical", "Horizontal", "Checkerboard"].map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>
          <label>
            {copy("Line width")}
            <select
              className="ml-2 rounded-lg border bg-white p-2"
              value={step}
              onChange={(e) => setStep(Number(e.target.value))}
            >
              {[1, 2, 3, 4].map((n) => (
                <option key={n} value={n}>
                  {n}
                  {copy("px")}
                </option>
              ))}
            </select>
          </label>
        </div>
      </TestArea>
    </>
  );
}

export function ReadingMotion() {
  const copy = useCopy();

  const [speed, setSpeed] = useState(100);
  const [running, setRunning] = useState(false);
  const [reverse, setReverse] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!running) return;
    const el = ref.current!;
    let handle = 0,
      previous = 0,
      offset = 0;
    function move(t: number) {
      if (previous)
        offset =
          (offset + ((t - previous) * speed) / 1000) % (el.scrollHeight / 2);
      previous = t;
      el.style.transform = "translateY(-" + offset + "px)";
      handle = requestAnimationFrame(move);
    }
    handle = requestAnimationFrame(move);
    return () => cancelAnimationFrame(handle);
  }, [speed, running]);
  return (
    <>
      <p className="mb-3 text-sm">
        {copy(
          "Scroll the sample at different speeds. Pause to compare letter edges, then invert the colors to check for dark trails.",
        )}
      </p>
      <div
        data-pattern=""
        className={`h-64 overflow-hidden rounded-xl ${reverse ? "bg-black text-white" : "bg-white text-black"}`}
      >
        <div ref={ref}>
          {[0, 1].map((i) => (
            <div key={i} aria-hidden={!!i}>
              {[14, 18, 24, 32, 24, 18, 14].map((size, j) => (
                <p
                  key={j}
                  style={{ fontSize: size }}
                  className="px-4 py-2 leading-relaxed"
                >
                  {copy(
                    "The quick brown fox jumps over the lazy dog. 0123456789",
                  )}
                </p>
              ))}
            </div>
          ))}
        </div>
      </div>
      <label className="my-4 block text-sm">
        {copy("Speed ·")}
        {speed}
        {copy("CSS pixels/s")}
        <input
          type="range"
          className="block w-full"
          min={20}
          max={500}
          step={10}
          value={speed}
          onChange={(e) => setSpeed(Number(e.target.value))}
        />
      </label>
      <div className="flex flex-wrap gap-3">
        <button className={action} onClick={() => setRunning(!running)}>
          {running ? copy("Pause") : copy("Start scrolling")}
        </button>
        <button
          className="rounded-xl border px-3"
          onClick={() => setReverse(!reverse)}
        >
          {copy("Invert colors")}
        </button>
      </div>
    </>
  );
}
