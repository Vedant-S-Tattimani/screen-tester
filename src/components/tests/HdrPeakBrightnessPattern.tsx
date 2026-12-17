"use client";

import { useState, useEffect, useRef } from "react";
import { Maximize2, Minimize2, CheckCircle2, AlertTriangle } from "lucide-react";

const TIERS = [128, 160, 192, 208, 224, 232, 240, 248, 252];

export function HdrPeakBrightnessPattern({
testId }: { testId: string }) {

  const [selectedTier, setSelectedTier] = useState<number>(5);
  const [isHdrSupported, setIsHdrSupported] = useState<boolean | null>(null);
  const [innerPatchDelta, setInnerPatchDelta] = useState<number>(4); // % difference
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [bgMode, setBgMode] = useState<"black" | "darkGray">("black");

  const containerRef = useRef<HTMLDivElement>(null);

  // Check hardware HDR capability
  useEffect(() => {
    if (typeof window !== "undefined") {
      const match = window.matchMedia("(dynamic-range: high)");
      setIsHdrSupported(match.matches);

      const handler = (e: MediaQueryListEvent) => setIsHdrSupported(e.matches);
      match.addEventListener("change", handler);
      return () => match.removeEventListener("change", handler);
    }
  }, []);

  useEffect(() => {
    const sync = () => setIsFullscreen(document.fullscreenElement === containerRef.current);
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, []);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      containerRef.current?.requestFullscreen?.().catch(() => setIsFullscreen(false));

    } else {
      document.exitFullscreen?.().catch(() => {});

    }
  };



  // Base white values
  const baseWhite = TIERS[selectedTier];
  const baseColor = `rgb(${baseWhite}, ${baseWhite}, ${baseWhite})`;

  // Inner patch has slight contrast step to test clipping
  const innerWhite = Math.min(255, baseWhite + innerPatchDelta);
  const innerColor = `rgb(${innerWhite}, ${innerWhite}, ${innerWhite})`;

  return (
    <div 
      ref={containerRef}
      className={`relative w-full ${isFullscreen ? "h-full rounded-none border-none" : "min-h-[650px] rounded-2xl border border-neutral-800"} overflow-auto flex flex-col select-none shadow-2xl ${
        bgMode === "black" ? "bg-black" : "bg-[#111116]"
      } text-white transition-colors duration-300`}
    >
      {/* Top Header */}
      <div className="z-20 bg-neutral-900/90 backdrop-blur-xl border-b border-neutral-800 px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 overflow-x-auto">
          <span className="text-xs font-mono text-neutral-400 uppercase tracking-wider">
            RGB
          </span>
          {TIERS.map((tier, idx) => (
            <button
              key={tier}
              disabled={tier + innerPatchDelta > 255}
              onClick={() => setSelectedTier(idx)}
              className={`disabled:opacity-40 px-2.5 py-1 rounded-lg text-xs font-mono font-medium transition-all whitespace-nowrap ${
                selectedTier === idx
                  ? "bg-amber-500 text-black font-bold shadow-lg shadow-amber-500/30"
                  : "bg-neutral-800 text-neutral-300 hover:bg-neutral-700"
              }`}
            >
              {tier}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 disabled:opacity-40 px-2.5 py-1 rounded-lg bg-neutral-800 border border-neutral-700 text-xs font-mono">
            {isHdrSupported ? (
              <span className="flex items-center gap-1 text-emerald-400">
                <CheckCircle2 className="w-3.5 h-3.5" /> HDR reported
              </span>
            ) : (
              <span className="flex items-center gap-1 text-amber-400">
                <AlertTriangle className="w-3.5 h-3.5" /> HDR unconfirmed
              </span>
            )}
          </div>

          <button
            onClick={toggleFullscreen}
            className="p-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-300 border border-neutral-700"
            title="Toggle Fullscreen"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Main Visual Clipping Area */}
      <div className="relative flex-1 flex flex-col items-center justify-center p-6">
        {/* The Peak Luminance Target Box */}
        <div 
          className="w-full max-w-96 aspect-square rounded-2xl flex items-center justify-center relative shadow-2xl transition-colors duration-300"
          style={{ backgroundColor: baseColor }}
        >
          {/* Nested Inner Highlight Patch */}
          <div 
            className="w-2/5 aspect-square rounded-xl flex items-center justify-center text-center p-2 transition-colors duration-300 "
            style={{ backgroundColor: innerColor }}
          >

          </div>
        </div>

        {/* Floating Technical Card */}
        <div className="mt-6 bg-neutral-900/90 backdrop-blur-md px-5 py-3 rounded-xl border border-neutral-800 text-center max-w-md shadow-xl">
          <div className="font-mono text-sm font-bold text-amber-400">Outer {baseWhite} · Inner {innerWhite}</div>
          <p className="text-xs text-neutral-300 mt-0.5">8-bit RGB · Equal red, green and blue channels</p>
          <p className="text-[11px] text-neutral-400 mt-2">
            Look for a brighter inner square. This checks visible separation in the browser and cannot measure peak brightness in nits.
          </p>
        </div>
      </div>

      {/* Bottom Controls */}
      <div className="z-20 bg-neutral-900/95 backdrop-blur-xl border-t border-neutral-800 px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-3">
          <span className="font-mono text-neutral-400">Step</span>
          <button
            onClick={() => setInnerPatchDelta(2)}
            className={`disabled:opacity-40 px-2.5 py-1 rounded font-mono ${innerPatchDelta === 2 ? "bg-amber-500 text-black font-bold" : "bg-neutral-800 text-neutral-400 hover:text-white"}`}
          >
            +2 (Fine)
          </button>
          <button
            disabled={baseWhite + 4 > 255} onClick={() => setInnerPatchDelta(4)}
            className={`disabled:opacity-40 px-2.5 py-1 rounded font-mono ${innerPatchDelta === 4 ? "bg-amber-500 text-black font-bold" : "bg-neutral-800 text-neutral-400 hover:text-white"}`}
          >
            +4 (Standard)
          </button>
          <button
            disabled={baseWhite + 8 > 255} onClick={() => setInnerPatchDelta(8)}
            className={`disabled:opacity-40 px-2.5 py-1 rounded font-mono ${innerPatchDelta === 8 ? "bg-amber-500 text-black font-bold" : "bg-neutral-800 text-neutral-400 hover:text-white"}`}
          >
            +8 (Coarse)
          </button>
        </div>

        <div className="flex items-center gap-2 font-mono text-neutral-400 text-[11px]">
          <span>Signal</span>
          <span className="text-emerald-400 font-bold">CSS RGB</span>
        </div>
      </div>
    </div>
  );
}
