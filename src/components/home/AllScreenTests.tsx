"use client";

import { useLibrary } from "@/lib/personalLibrary";
import { Star, History } from "lucide-react";
import { useState, useMemo, useEffect } from "react";
import { Link } from "@/i18n/routing";
import {
  Search,
  Crosshair,
  Zap,
  SunMedium,
  Palette,
  Compass,
  CheckCircle2,
  Sliders,
  Sun,
  Moon,
  Maximize2,
  TrendingUp,
  AlignJustify,
  Grid,
  Lightbulb,
  Focus,
  Clock,
  Eye,
  Activity,
  Wind,
  Scissors,
  EyeOff,
  Type,
  Square,
  Layers,
  Droplet,
  Sparkles,
  Hand,
  ArrowRight,
  Monitor,
  Fingerprint,
  Smartphone,
  RotateCcw,
  Vibrate,
  Webcam,
  Volume2,
  Mic,
  Cpu,
  BatteryMedium,
  Wifi,
  EyeOff as EyeOffIcon,
  Video,
  Timer,
  SunDim,
  Calculator,
  MousePointer,
  Flame,
  Award,
  ZoomIn,
} from "lucide-react";

export interface ScreenTestItem {
  id: string;
  href: string;
  title: string;
  description: string;
  category: string;
}

export interface ScreenTestCategory {
  id: string;
  title: string;
  tests: ScreenTestItem[];
}

interface AllScreenTestsProps {
  categories: ScreenTestCategory[];
  sectionTitle: string;
  sectionSubtitle: string;
  searchPlaceholder?: string;
  filterAllText: string;
  noResultsText?: string;
}

function getTestIcon(id: string) {
  switch (id) {
    case "dead-pixel-test":
      return <Crosshair className="w-3.5 h-3.5 stroke-[1.8]" />;
    case "stuck-pixel-test":
      return <Zap className="w-3.5 h-3.5 stroke-[1.8]" />;
    case "bright-pixel-test":
      return <SunMedium className="w-3.5 h-3.5 stroke-[1.8]" />;
    case "color-test":
      return <Palette className="w-3.5 h-3.5 stroke-[1.8]" />;
    case "color-gamut-test":
      return <Compass className="w-3.5 h-3.5 stroke-[1.8]" />;
    case "color-accuracy-test":
      return <CheckCircle2 className="w-3.5 h-3.5 stroke-[1.8]" />;
    case "contrast-test":
      return <Sliders className="w-3.5 h-3.5 stroke-[1.8]" />;
    case "brightness-test":
      return <Sun className="w-3.5 h-3.5 stroke-[1.8]" />;
    case "black-level-test":
      return <Moon className="w-3.5 h-3.5 stroke-[1.8]" />;
    case "white-level-test":
      return <Maximize2 className="w-3.5 h-3.5 stroke-[1.8]" />;
    case "gamma-test":
      return <TrendingUp className="w-3.5 h-3.5 stroke-[1.8]" />;
    case "color-banding-test":
      return <AlignJustify className="w-3.5 h-3.5 stroke-[1.8]" />;
    case "uniformity-test":
      return <Grid className="w-3.5 h-3.5 stroke-[1.8]" />;
    case "backlight-bleed-test":
      return <Lightbulb className="w-3.5 h-3.5 stroke-[1.8]" />;
    case "blooming-test":
      return <Focus className="w-3.5 h-3.5 stroke-[1.8]" />;
    case "burn-in-test":
      return <Clock className="w-3.5 h-3.5 stroke-[1.8]" />;
    case "viewing-angle-test":
      return <Eye className="w-3.5 h-3.5 stroke-[1.8]" />;
    case "refresh-rate-test":
      return <Activity className="w-3.5 h-3.5 stroke-[1.8]" />;
    case "ghosting-test":
      return (
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="17" cy="4" r="2" />
          <path d="m15 8-5 3-4-2" />
          <path d="m13 13 3 5 4-1" />
          <path d="M10 11v6l-4 3" />
        </svg>
      );
    case "motion-blur-test":
      return <Wind className="w-3.5 h-3.5 stroke-[1.8]" />;
    case "screen-tearing-test":
      return <Scissors className="w-3.5 h-3.5 stroke-[1.8]" />;
    case "screen-flicker-test":
      return <EyeOff className="w-3.5 h-3.5 stroke-[1.8]" />;
    case "sharpness-test":
      return <Type className="w-3.5 h-3.5 stroke-[1.8]" />;
    case "solid-color-test":
      return <Square className="w-3.5 h-3.5 stroke-[1.8]" />;
    case "grayscale-test":
      return <Layers className="w-3.5 h-3.5 stroke-[1.8]" />;
    case "saturation-test":
      return <Droplet className="w-3.5 h-3.5 stroke-[1.8]" />;
    case "hdr-capability-test":
      return <Cpu className="w-3.5 h-3.5 stroke-[1.8]" />;
    case "hdr-test":
      return <SunMedium className="w-3.5 h-3.5 stroke-[1.8]" />;
    case "touch-screen-test":
      return <Hand className="w-3.5 h-3.5 stroke-[1.8]" />;
    case "multi-touch-test":
      return <Fingerprint className="w-3.5 h-3.5 stroke-[1.8]" />;
    case "accelerometer-test":
      return <Smartphone className="w-3.5 h-3.5 stroke-[1.8]" />;
    case "gyroscope-test":
      return <RotateCcw className="w-3.5 h-3.5 stroke-[1.8]" />;
    case "vibration-test":
      return <Vibrate className="w-3.5 h-3.5 stroke-[1.8]" />;
    case "webcam-test":
      return <Webcam className="w-3.5 h-3.5 stroke-[1.8]" />;
    case "speaker-test":
      return <Volume2 className="w-3.5 h-3.5 stroke-[1.8]" />;
    case "microphone-test":
      return <Mic className="w-3.5 h-3.5 stroke-[1.8]" />;
    case "battery-test":
      return <BatteryMedium className="w-3.5 h-3.5 stroke-[1.8]" />;
    case "network-speed-test":
      return <Wifi className="w-3.5 h-3.5 stroke-[1.8]" />;
    case "color-blindness-test":
      return <Eye className="w-3.5 h-3.5 stroke-[1.8]" />;
    case "screen-recorder":
      return <Video className="w-3.5 h-3.5 stroke-[1.8]" />;
    case "dark-mode-test":
      return <Moon className="w-3.5 h-3.5 stroke-[1.8]" />;
    case "input-lag-test":
      return <Timer className="w-3.5 h-3.5 stroke-[1.8]" />;
    case "ambient-light-test":
      return <SunDim className="w-3.5 h-3.5 stroke-[1.8]" />;
    case "dpi-calculator":
      return <Calculator className="w-3.5 h-3.5 stroke-[1.8]" />;
    case "subpixel-layout-test":
      return <ZoomIn className="w-3.5 h-3.5 stroke-[1.8]" />;
    case "pwm-flicker-test":
      return <EyeOff className="w-3.5 h-3.5 stroke-[1.8]" />;
    case "dead-pixel-mapper":
      return <Crosshair className="w-3.5 h-3.5 stroke-[1.8]" />;
    case "gtg-response-time-test":
      return <Activity className="w-3.5 h-3.5 stroke-[1.8]" />;
    case "oled-burn-in-calculator":
      return <Flame className="w-3.5 h-3.5 stroke-[1.8]" />;
    case "mouse-polling-test":
      return <MousePointer className="w-3.5 h-3.5 stroke-[1.8]" />;
    case "gpu-benchmark-test":
      return <Cpu className="w-3.5 h-3.5 stroke-[1.8]" />;
    case "display-certificate":
      return <Award className="w-3.5 h-3.5 stroke-[1.8]" />;
    case "osd-calibration-guide":
      return <Sliders className="w-3.5 h-3.5 stroke-[1.8]" />;
    default:
      return <Monitor className="w-3.5 h-3.5 stroke-[1.8]" />;
  }
}

import {useCopy} from "@/lib/studioCopy";
export function AllScreenTests({
  categories,
  searchPlaceholder,
  sectionTitle,
  sectionSubtitle,
  filterAllText,
  noResultsText = "No tests found",
}: AllScreenTestsProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>("all");

  const totalTestsCount = useMemo(() => {
    return categories.reduce((sum, cat) => sum + cat.tests.length, 0);
  }, [categories]);

  const copy=useCopy();
  const { favorites, recent, toggle, clear } = useLibrary();
  const [view, setView] = useState("all");
  useEffect(() => {
    const sync = () => {
      const selected = new URLSearchParams(window.location.search).get(
        "library",
      );
      setView(
        selected === "recent" || selected === "favorites" ? selected : "all",
      );
    };
    sync();
    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
  }, []);
  function selectView(next: string) {
    setView(next);
    setSelectedCategory("all");
    setQuery("");
    const url = new URL(window.location.href);
    if (next === "all") url.searchParams.delete("library");
    else url.searchParams.set("library", next);
    window.history.replaceState(window.history.state, "", url);
  }
  const [query, setQuery] = useState("");
  const filteredCategories = useMemo(() => {
    const matches = categories
      .map((category) => {
        if (selectedCategory !== "all" && category.id !== selectedCategory) {
          return { ...category, tests: [] };
        }
        const terms = query.trim().toLowerCase().split(/\s+/);
        return {
          ...category,
          tests: category.tests.filter((test) => {
            if (view === "favorites" && !favorites.includes(test.href))
              return false;
            if (view === "recent" && !recent.includes(test.href)) return false;
            const text = [
              test.title,
              test.description,
              test.id.replaceAll("-", " "),
              test.id,
            ]
              .join(" ")
              .toLowerCase();
            return terms.every((term) => text.includes(term));
          }),
        };
      })
      .filter((category) => category.tests.length > 0);
    if (view === "recent" && matches.length) {
      const tests = matches
        .flatMap((c) => c.tests)
        .sort((a, b) => recent.indexOf(a.href) - recent.indexOf(b.href));
      return [{ id: "recent", title: copy("Recently used"), tests }];
    }
    return matches;
  }, [categories, selectedCategory, query, view, recent, favorites]);

  return (
    <section
      className="scroll-mt-20 pt-6 pb-12 sm:pb-16 max-w-[1360px] mx-auto px-6 sm:px-8 lg:px-12"
      id="all-screen-tests"
    >
      {/* Section Header */}
      <div className="mb-6 sm:mb-8 border-b border-gray-100 pb-5">
        <div className="flex items-center gap-2 mb-1">
          <span className="text-[11px] font-mono font-bold uppercase tracking-[0.2em] text-gray-400 select-none">
            {filterAllText} · {totalTestsCount}
          </span>
        </div>
        <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-gray-950 uppercase">
          {sectionTitle}
        </h2>
        <p className="text-xs sm:text-[13.5px] text-gray-500 mt-1 max-w-xl">
          {sectionSubtitle}
        </p>
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-1 border-b border-gray-200 text-sm font-semibold">
        {[
          ["all", filterAllText],
          ["favorites", copy("Favorites")],
          ["recent", copy("Recent")],
        ].map(([key, label]) => (
          <button
            key={key}
            aria-pressed={view === key}
            onClick={() => selectView(key)}
            className={`inline-flex min-h-11 items-center gap-1.5 border-b-2 px-2 sm:px-4 ${view === key ? "border-blue-600 text-blue-700" : "border-transparent text-gray-600 hover:text-gray-950"}`}
          >
            {key === "favorites" ? (
              <Star size={16} />
            ) : key === "recent" ? (
              <History size={16} />
            ) : null}
            {label}
          </button>
        ))}
        {view === "recent" && recent.length > 0 && (
          <button
            className="ml-auto py-3 font-normal text-blue-700"
            onClick={clear}
          >
            {copy("Clear recent")}
          </button>
        )}
      </div>
      <div className="mb-5 flex items-center gap-3 rounded-xl border border-slate-300 bg-white px-4 shadow-sm focus-within:border-blue-600 focus-within:ring-2 focus-within:ring-blue-100">
        <Search aria-hidden className="size-5 shrink-0 text-blue-700" />
        <input
          type="search"
          aria-label={searchPlaceholder}
          placeholder={searchPlaceholder}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="min-w-0 flex-1 py-4 text-base outline-none"
        />
        <output className="font-mono text-sm text-slate-600">
          {filteredCategories.reduce((n, c) => n + c.tests.length, 0)} /{" "}
          {totalTestsCount}
        </output>
      </div>
      {/* Category Filter Pills (Wrap to prevent any text clipping on smaller screens) */}
      <select
        aria-label={sectionTitle}
        value={selectedCategory}
        onChange={(event) => setSelectedCategory(event.target.value)}
        className="mb-6 w-full rounded-xl border border-gray-300 bg-white px-3 py-3 text-base sm:hidden"
      >
        <option value="all">
          {filterAllText} ({totalTestsCount})
        </option>
        {categories.map((c) => (
          <option key={c.id} value={c.id}>
            {c.title} ({c.tests.length})
          </option>
        ))}
      </select>
      <div className="hidden sm:flex flex-wrap items-center gap-2 sm:gap-2.5 mb-6 sm:mb-8 select-none">
        <button
          aria-pressed={selectedCategory === "all"}
          onClick={() => setSelectedCategory("all")}
          className={`inline-flex items-center justify-center shrink-0 min-h-11 px-3.5 sm:px-4 rounded-xl text-xs sm:text-[13px] font-medium transition-all duration-150 max-w-full cursor-pointer border ${
            selectedCategory === "all"
              ? "bg-gray-950 border-gray-950 text-white shadow-xs"
              : "bg-gray-100/90 hover:bg-gray-200/80 border-gray-300 hover:border-gray-400 text-gray-700 hover:text-gray-950"
          }`}
        >
          {filterAllText} ({totalTestsCount})
        </button>

        {categories.map((cat) => (
          <button
            key={cat.id}
            aria-pressed={selectedCategory === cat.id}
            onClick={() => setSelectedCategory(cat.id)}
            className={`inline-flex items-center justify-center shrink-0 min-h-11 px-3.5 sm:px-4 rounded-xl text-xs sm:text-[13px] font-medium transition-all duration-150 max-w-full cursor-pointer border ${
              selectedCategory === cat.id
                ? "bg-gray-950 border-gray-950 text-white shadow-xs"
                : "bg-gray-100/90 hover:bg-gray-200/80 border-gray-300 hover:border-gray-400 text-gray-700 hover:text-gray-950"
            }`}
          >
            {cat.title} ({cat.tests.length})
          </button>
        ))}
      </div>

      {/* Test Categories and Grid */}
      {filteredCategories.length > 0 ? (
        <div className="space-y-8 sm:space-y-10">
          {filteredCategories.map((category) => (
            <div key={category.id} className="space-y-3">
              {/* Category Header */}
              <div className="flex items-center gap-3">
                <h3 className="text-xs font-mono font-bold uppercase tracking-[0.16em] text-gray-900 max-w-full">
                  {category.title}
                </h3>
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-gray-100 text-gray-500 font-semibold select-none">
                  {category.tests.length}
                </span>
                <div className="h-px flex-1 bg-gray-200/80" />
              </div>

              {/* Grid of Compact Test Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-3">
                {category.tests.map((test) => (
                  <div key={test.id} className="relative min-w-0">
                    <Link
                      href={test.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group h-full bg-white hover:bg-gray-50/90 border border-gray-300 hover:border-gray-400 rounded-xl p-3 sm:p-3.5 transition-all flex items-start gap-3 shadow-2xs hover:shadow-xs min-h-[76px] focus-visible:ring-2 focus-visible:ring-gray-900"
                    >
                      {/* Icon Small Box */}
                      <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center shrink-0 group-hover:bg-gray-950 group-hover:text-white group-hover:border-gray-950 transition-all mt-0.5">
                        {test.category === "lab" ? (
                          <Calculator className="size-4" />
                        ) : (
                          getTestIcon(test.id)
                        )}
                      </div>

                      {/* Content */}
                      <div className="flex-1 min-w-0 pr-7">
                        <div className="flex items-center justify-between gap-1">
                          <h4 className="font-semibold text-sm text-gray-950 group-hover:text-blue-700 leading-snug">
                            {test.title}
                          </h4>
                          <ArrowRight className="w-3.5 h-3.5 text-gray-300 group-hover:text-gray-950 group-hover:translate-x-0.5 transition-all shrink-0 opacity-0 group-hover:opacity-100" />
                        </div>
                        <p className="text-[13px] text-gray-600 leading-snug line-clamp-2 mt-0.5">
                          {test.description}
                        </p>
                      </div>
                    </Link>
                    <button
                      type="button"
                      aria-label={`${copy("Favorite")} ${test.title}`}
                      aria-pressed={favorites.includes(test.href)}
                      onClick={() => toggle(test.href)}
                      className="absolute right-0 top-0 grid size-11 place-items-center rounded-xl text-gray-500 hover:bg-blue-50 hover:text-blue-700 aria-pressed:text-blue-700"
                    >
                      <Star
                        size={17}
                        fill={
                          favorites.includes(test.href)
                            ? "currentColor"
                            : "none"
                        }
                      />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="py-16 text-center bg-gray-50/50 border border-dashed border-gray-200 rounded-2xl">
          <p className="text-xs sm:text-sm text-gray-500">
            {view === "favorites" && !favorites.length
              ? copy("Select a star to save a test on this device.")
              : view === "recent" && !recent.length
                ? copy("Open a test to see it here.")
                : noResultsText}
          </p>
          <button
            onClick={() => selectView("all")}
            className="mt-3 text-xs font-semibold text-gray-900 hover:underline cursor-pointer"
          >
            {filterAllText}
          </button>
        </div>
      )}
    </section>
  );
}
