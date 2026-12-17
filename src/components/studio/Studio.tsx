"use client";
import { useEffect, useRef, useState } from "react";
import { useCopy } from "@/lib/studioCopy";
import Records from "./Records";
import Connected from "./Connected";
import { Link } from "@/i18n/routing";

export function Stage({ children }: { children: React.ReactNode }) {
  const t = useCopy(),
    ref = useRef<HTMLDivElement>(null),
    [big, set] = useState(false);
  useEffect(() => {
    if (!big) return;
    const exit = () => {
      if (!document.fullscreenElement) set(false);
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") exit();
    };
    document.addEventListener("fullscreenchange", exit);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("fullscreenchange", exit);
      document.removeEventListener("keydown", key);
    };
  }, [big]);
  return (
    <div
      ref={ref}
      data-pattern=""
      className={
        big
          ? "fixed inset-0 z-[120] bg-black"
          : "relative h-72 overflow-hidden rounded-xl bg-black"
      }
    >
      {children}
      <button
        className="stageExit"
        onClick={() => {
          if (big) {
            if (document.fullscreenElement) void document.exitFullscreen();
            set(false);
          } else {
            set(true);
            void ref.current?.requestFullscreen?.().catch(() => {});
          }
        }}
      >
        {big ? t("Exit") : t("Fullscreen")}
      </button>
    </div>
  );
}

export function Grid() {
  return (
    <svg width="100%" height="100%" style={{ background: "#090909" }}>
      <defs>
        <pattern width="5%" height="5%" id="lines">
          <path
            d="M 0 9999 V0 H9999"
            fill="none"
            stroke="white"
            strokeWidth="2"
          />
        </pattern>
      </defs>
      <rect
        width="100%"
        height="100%"
        fill="url(#lines)"
        stroke="white"
        strokeWidth="6"
      />
      {[1, 2, 3].map((n) => (
        <circle
          key={n}
          cx="50%"
          cy="50%"
          r={n * 7 + "%"}
          fill="none"
          stroke="cyan"
          strokeWidth={2}
        />
      ))}

      {[8, 92].flatMap((x) =>
        [10, 90].map((y) => (
          <text
            key={x + "-" + y}
            x={x + "%"}
            y={y + "%"}
            textAnchor="middle"
            fill="yellow"
            fontSize="15"
          >
            Aa 08
          </text>
        )),
      )}
    </svg>
  );
}

function Visual({ id }: { id: string }) {
  const t = useCopy(),
    [rgb, setRgb] = useState([255, 0, 0]),
    [shade, setShade] = useState(115),
    [moving, play] = useState(false),
    [size, setSize] = useState(26),
    [color, setColor] = useState("#32ff90"),
    [shape, sight] = useState("+"),
    [dims, resize] = useState([1920, 1080]);
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#142343";
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.fillStyle = "#7dd3fc";
    for (let x = 0; x < c.width; x += 100) ctx.fillRect(x, 0, 1, c.height);
    for (let y = 0; y < c.height; y += 100) ctx.fillRect(0, y, c.width, 1);
    ctx.fillStyle = "white";
    ctx.font = "bold 32px sans-serif";
    ctx.fillText(dims.join(" × "), 24, 56);
    ctx.font = "16px sans-serif";
    ctx.fillText("Aa Bb 0123456789", 24, 92);
    for (let i = 0; i < 100; i += 2) ctx.fillRect(24 + i, 120, 1, 45);
  }, [dims]);
  const gray = (n: number) => "rgb(" + [n, n, n].join(",") + ")";
  const low = id === "black-crush";
  if (id === "warm-up") return <Timer />;
  return (
    <>
      <Stage>
        {id === "projector-grid" ? (
          <Grid />
        ) : id === "rgb-isolation" ? (
          <div
            className="h-full"
            style={{ background: "rgb(" + rgb.join(",") + ")" }}
          />
        ) : id === "resolution-preview" ? (
          <div className="flex h-full items-center justify-center">
            <canvas
              ref={ref}
              width={dims[0]}
              height={dims[1]}
              style={{
                maxWidth: "100%",
                maxHeight: "100%",
                objectFit: "contain",
              }}
            />
          </div>
        ) : id === "crosshair" ? (
          <div
            className="grid h-full place-items-center"
            style={{
              background:
                shade === 115
                  ? "linear-gradient(45deg,#10172a,#93a674,#d5f4fc)"
                  : gray(shade),
            }}
          >
            <svg
              width={size}
              height={size}
              viewBox="0 0 40 40"
              stroke={color}
              strokeWidth="3"
              fill="none"
            >
              {shape === "+" ? (
                <path d="M0 20h16m8 0h16M20 0v16m0 8v16" />
              ) : (
                <circle cx="20" cy="20" r={shape === "○" ? 18 : 2} />
              )}
            </svg>
          </div>
        ) : id === "dirty-screen" ? (
          <div
            className="h-full overflow-hidden"
            style={{ background: gray(shade) }}
          >
            <div
              style={{
                animation: moving
                  ? "panTarget 4s linear infinite alternate"
                  : "none",
                width: "12%",
                height: "100%",
                borderInline: "2px solid #ffffff55",
              }}
            />
          </div>
        ) : (
          <div
            className="grid h-full grid-cols-4 gap-2 p-5"
            style={{ background: gray(low ? 0 : 255) }}
          >
            {Array.from({ length: 16 }, (_, i) => {
              const v = low ? i + 1 : 254 - i;
              return (
                <div
                  key={i}
                  className="grid place-items-center"
                  style={{ background: gray(v), color: low ? "#777" : "#999" }}
                >
                  {v}
                </div>
              );
            })}
          </div>
        )}
      </Stage>
      {id === "rgb-isolation" && (
        <>
          {rgb.map((n, i) => (
            <label key={i}>
              {"RGB"[i]} · {n}
              <input
                type="range"
                max="255"
                value={n}
                onChange={(e) =>
                  setRgb(rgb.map((v, k) => (k === i ? +e.target.value : v)))
                }
              />
            </label>
          ))}
          <div className="choices">
            {["R", "G", "B"].map((s, i) => (
              <button
                key={i}
                onClick={() => setRgb(rgb.map((_, k) => (i === k ? 255 : 0)))}
              >
                {s}
              </button>
            ))}
          </div>
        </>
      )}
      {id === "resolution-preview" && (
        <>
          {dims.map((n, i) => (
            <label key={i}>
              {i ? t("Height") : t("Width")} · {n} px
              <input
                type="range"
                min={i ? 180 : 240}
                max={i ? 2160 : 3840}
                step="10"
                value={n}
                onChange={(e) =>
                  resize(dims.map((v, k) => (k === i ? +e.target.value : v)))
                }
              />
            </label>
          ))}
          <div className="choices">
            {[
              [360, 800],
              [1280, 720],
              [1920, 1080],
              [3840, 2160],
            ].map((d) => (
              <button key={d[0]} onClick={() => resize(d)}>
                {d.join(" × ")}
              </button>
            ))}
          </div>
        </>
      )}
      {["crosshair", "dirty-screen"].includes(id) && (
        <label>
          {t("Background")} · {shade}
          <input
            type="range"
            max="255"
            value={shade}
            onChange={(e) => setShade(+e.target.value)}
          />
        </label>
      )}
      {id === "dirty-screen" && (
        <button onClick={() => play(!moving)}>
          {moving ? t("Stop") : t("Start motion")}
        </button>
      )}
      {id === "crosshair" && (
        <>
          <label>
            {t("Size")} · {size} px
            <input
              type="range"
              min="6"
              max="96"
              value={size}
              onChange={(e) => setSize(+e.target.value)}
            />
          </label>
          <div className="choices">
            <input
              aria-label={t("Color")}
              type="color"
              value={color}
              onChange={(e) => setColor(e.target.value)}
            />
            {["+", "○", "•"].map((s) => (
              <button
                key={s}
                aria-pressed={s === shape}
                onClick={() => sight(s)}
              >
                {s}
              </button>
            ))}
          </div>
        </>
      )}
    </>
  );
}
function Timer() {
  const t = useCopy(),
    [minutes, set] = useState(30),
    [end, start] = useState(0),
    [left, tick] = useState(0);
  useEffect(() => {
    try {
      start(Number(localStorage.getItem("screen-tester:warm")) || 0);
    } catch {}
  }, []);
  useEffect(() => {
    if (!end) return;
    const update = () =>
      tick(Math.max(0, Math.ceil((end - Date.now()) / 1000)));
    update();
    const h = setInterval(update, 500);
    return () => clearInterval(h);
  }, [end]);
  return (
    <>
      <label>
        {t("Minutes")}
        <input
          type="number"
          min="1"
          max="180"
          disabled={!!end}
          value={minutes || ""}
          onChange={(e) => set(+e.target.value)}
        />
      </label>
      {end > 0 && (
        <output className="text-4xl font-mono">
          {left
            ? Math.floor(left / 60) + ":" + String(left % 60).padStart(2, "0")
            : t("Warm-up complete")}
        </output>
      )}
      <button
        disabled={
          !end && (!Number.isInteger(minutes) || minutes < 1 || minutes > 180)
        }
        onClick={() => {
          const n = end ? 0 : Date.now() + minutes * 60000;
          start(n);
          try {
            localStorage.setItem("screen-tester:warm", String(n));
          } catch {}
        }}
      >
        {end ? t("Reset") : t("Start")}
      </button>
    </>
  );
}

export default function Studio({ id }: { id: string }) {
  const t = useCopy();
  return (
    <div className="studio">
      {["sync-displays", "phone-remote"].includes(id) ? (
        <Connected id={id} />
      ) : [
          "photo-review",
          "oled-usage",
          "backup",
          "warranty",
          "playlists",
          "health-history",
        ].includes(id) ? (
        <Records id={id} />
      ) : (
        <Visual id={id} />
      )}
      <Link className="text-blue-700 text-sm" href="/tools">
        {t("All tools")} →
      </Link>
    </div>
  );
}
