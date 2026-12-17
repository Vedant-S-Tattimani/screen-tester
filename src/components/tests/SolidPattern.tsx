"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { ChevronLeft, ChevronRight, Play, Pause } from "lucide-react";
import { useTestContext } from "../test-runner/TestContext";
import { TestControlBar } from "../test-runner/TestControlBar";
import { useTranslations } from "next-intl";

export interface SolidColorItem {
  hex: string;
  name: string;
  desc?: string;
}

export const STANDARD_SOLID_COLORS: SolidColorItem[] = [
  { hex: "#000000", name: "BLACK", desc: "Pure Black (0%) - Reveals stuck or glowing subpixels" },
  { hex: "#FFFFFF", name: "WHITE", desc: "Pure White (100%) - Reveals dead, dark subpixels" },
  { hex: "#FF0000", name: "RED", desc: "Pure Red - Inspect for dead red subpixels" },
  { hex: "#00FF00", name: "GREEN", desc: "Pure Green - Inspect for dead green subpixels" },
  { hex: "#0000FF", name: "BLUE", desc: "Pure Blue - Inspect for dead blue subpixels" },
  { hex: "#00FFFF", name: "CYAN", desc: "Cyan - Inspect for green/blue subpixel issues" },
  { hex: "#FF00FF", name: "MAGENTA", desc: "Magenta - Inspect for red/blue subpixel issues" },
  { hex: "#FFFF00", name: "YELLOW", desc: "Yellow - Inspect for red/green subpixel issues" },
];

interface SolidPatternProps {
  colors?: string[];
  autoCycleInterval?: number;
  testId?: string;
}

export function SolidPattern({ colors, autoCycleInterval, testId }: SolidPatternProps) {
    const t = useTranslations("Tests.SolidPattern");
  const { 
    isRunning, 
    isPaused, 
    setIsPaused, 
    registerNavigation,
    isAutoTest,
    isAutoTestPaused,
    setActiveColorName,
    goNextInWorkflow,
    observation,
    setObservation,
    isPixelToolActive
  } = useTestContext();

  // Normalize color list to ensure 8 standard colors are primary
  const colorList: SolidColorItem[] = colors && colors.length > 0
    ? colors.map((c, i) => {
        const match = STANDARD_SOLID_COLORS.find(sc => sc.hex.toLowerCase() === c.toLowerCase());
        return match || { hex: c, name: `Color ${i + 1}`, desc: c };
      })
    : STANDARD_SOLID_COLORS;

  const [currentIndex, setCurrentIndex] = useState(0);

  // Sync active color name to context
  useEffect(() => {
    const current = colorList[currentIndex];
    if (current && setActiveColorName) {
      setActiveColorName(current.name);
    }
  }, [currentIndex, colorList, setActiveColorName]);

  // Initialize pause state based on whether autoCycle is defined
  useEffect(() => {
    if (isRunning && autoCycleInterval) {
      setIsPaused(false);
    }
  }, [isRunning, autoCycleInterval, setIsPaused]);

  const nextColor = useCallback(() => setCurrentIndex((i) => (i + 1) % colorList.length), [colorList.length]);
  const prevColor = useCallback(() => setCurrentIndex((i) => (i - 1 + colorList.length) % colorList.length), [colorList.length]);

  useEffect(() => {
    registerNavigation({
      next: () => {
        if (!autoCycleInterval || isPaused) nextColor();
      },
      prev: () => {
        if (!autoCycleInterval || isPaused) prevColor();
      },
      reset: () => setCurrentIndex(0),
    });
  }, [registerNavigation, nextColor, prevColor, autoCycleInterval, isPaused]);

  // Standard Stuck Pixel Fixer auto-cycle
  useEffect(() => {
    if (!isRunning || isPaused || !autoCycleInterval) return;
    
    let animationId: number;
    let lastTime = performance.now();

    const loop = (time: number) => {
      if (time - lastTime >= autoCycleInterval) {
        lastTime = time;
        setCurrentIndex((i) => (i + 1) % colorList.length);
      }
      animationId = requestAnimationFrame(loop);
    };

    animationId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animationId);
  }, [isRunning, isPaused, autoCycleInterval, colorList.length]);

  // Guided Auto Test cycling across the 8 inspection colors (2.5 seconds per color)
  const currentIndexRef = useRef(currentIndex);
  useEffect(() => {
    currentIndexRef.current = currentIndex;
  }, [currentIndex]);

  useEffect(() => {
    if (!isAutoTest || isAutoTestPaused || autoCycleInterval) return;

    const timer = setInterval(() => {
      if (currentIndexRef.current >= colorList.length - 1) {
        // Finished all solid inspection colors -> default to PASS if no defect reported, then go next
        if (!observation) {
          setObservation("PASS");
        }
        goNextInWorkflow();
      } else {
        setCurrentIndex((prev) => prev + 1);
      }
    }, 2500);

    return () => clearInterval(timer);
  }, [isAutoTest, isAutoTestPaused, autoCycleInterval, observation, setObservation, goNextInWorkflow, colorList.length]);

  const currentColor = colorList[currentIndex];

  const handleCanvasClick = () => {
    if (isPixelToolActive) return;
    if (autoCycleInterval) {
      setIsPaused(!isPaused);
    } else {
      nextColor();
    }
  };

  return (
    <>
      <div 
        className="absolute inset-0 transition-colors duration-0 select-none cursor-pointer"
        style={{ backgroundColor: currentColor.hex }}
        onClick={handleCanvasClick}
        title={t("clickAnywhereToCycleTitle")}
      />

      {/* Floating Guidance Banner when User Reports Pixel Issue */}
      {observation === "ISSUE" && (
        <div className="fixed top-6 left-1/2 -translate-x-1/2 z-50 bg-black/90 text-white px-5 py-3 rounded-2xl border border-red-500/80 shadow-2xl backdrop-blur-md max-w-md text-center pointer-events-auto">
          <div className="flex items-center justify-center gap-1.5 text-red-400 font-mono text-xs font-bold uppercase">
            <span>{t("possiblePixelIssueReported")}</span>
          </div>
          <div className="text-[12px] text-slate-200 mt-1 font-sans">
            {t("recordedDuring")}<strong>{currentColor.name}</strong> {t("testPattern")}<br />
            <span className="text-amber-300 font-medium">{t("optional")}</span> {t("tapTheScreenTo")}<strong>{t("continue")}</strong> {t("toProceed")}</div>
        </div>
      )}
      
      <TestControlBar 
        testId={testId} 
        title={testId === "color-test" ? "Color Test" : testId === "bright-pixel-test" ? "Bright Pixel Test" : testId === "stuck-pixel-test" ? "Stuck Pixel Test" : "Dead Pixel Test"}
      >
        <div className="flex max-w-full flex-wrap items-center justify-center gap-1 sm:gap-2">
          <button 
            type="button"
            onClick={prevColor}
            aria-label={t("previousColorTitle")}
            title={t("previousColorLeftArrowTitle")}
            className="w-10 h-10 flex items-center justify-center hover:bg-white/20 rounded-lg transition-colors text-amber-300 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-amber-400 cursor-pointer shrink-0"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          {autoCycleInterval && (
            <button 
              type="button"
              onClick={() => setIsPaused(!isPaused)}
              className="w-10 h-10 flex items-center justify-center hover:bg-white/20 rounded-lg transition-colors mx-0.5 text-amber-300 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-amber-400 cursor-pointer shrink-0"
              aria-label={!isPaused ? "Pause auto-cycle" : "Play auto-cycle"}
            >
              {!isPaused ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            </button>
          )}

          {/* Color Indicator Badge - Fixed width prevents horizontal shifting when cycling colors */}
          <div className="flex items-center justify-between gap-1 sm:gap-2 px-2 sm:px-3 py-1 w-[134px] sm:w-[172px] rounded-xl bg-black/70 text-white border border-white/25 text-[11px] sm:text-xs font-mono shrink-0 shadow-sm select-none">
            <span 
              className="w-3 h-3 sm:w-3.5 sm:h-3.5 rounded-full border border-white/60 inline-block shrink-0 shadow-xs" 
              style={{ backgroundColor: currentColor.hex }}
            />
            <span className="font-extrabold tracking-wider text-amber-300 w-[58px] sm:w-[74px] text-center inline-block truncate">
              {currentColor.name}
            </span>
            <span className="text-cyan-200 text-[10px] sm:text-xs font-semibold shrink-0 text-right w-[32px] sm:w-[38px] tabular-nums">
              ({currentIndex + 1}/{colorList.length})
            </span>
          </div>

          {/* Wrap the swatches separately from the cycling controls */}
          <div className="order-last flex flex-wrap justify-center gap-1.5 items-center w-full lg:w-auto py-1">
            {colorList.map((c, i) => (
              <button
                type="button"
                key={`${c.hex}-${i}`}
                onClick={() => setCurrentIndex(i)}
                aria-label={`Switch to test color ${c.name}`}
                title={`Switch to ${c.name} (${c.hex})`}
                className={`size-6 rounded-full transition-all border border-gray-400 cursor-pointer focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-amber-400 shrink-0 ${
                  i === currentIndex ? "ring-2 ring-amber-400 opacity-100 shadow-md" : "opacity-50 hover:opacity-100 hover:scale-110"
                }`}
                aria-pressed={i === currentIndex}
                style={{ backgroundColor: c.hex }}
              />
            ))}
          </div>

          <button 
            type="button"
            onClick={nextColor}
            className="w-10 h-10 flex items-center justify-center hover:bg-white/20 rounded-lg transition-colors text-amber-300 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-amber-400 cursor-pointer shrink-0"
            aria-label={t("nextColorTitle")}
            title={t("nextColorRightArrowTitle")}
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </TestControlBar>
    </>
  );
}
