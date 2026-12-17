"use client";
import { useEffect, useRef, useState } from "react";
import { usePathname, Link } from "@/i18n/routing";
import { useLocale } from "next-intl";
import { SlidersHorizontal, X } from "lucide-react";
import { useCopy } from "@/lib/studioCopy";
import {
  getActiveInspectionSession,
  archiveCurrentInspection,
  recordTestObservation,
} from "@/lib/inspectionStorage";
import { studio } from "@/data/lab";
const key = "screen-tester:settings";
const defaults = {
  accent: "#245ad0",
  contrast: false,
  reduce: false,
  block: false,
  expert: false,
  visited: false,
};
function read() {
  try {
    return {
      ...defaults,
      reduce: window.matchMedia?.("(prefers-reduced-motion: reduce)").matches,
      ...JSON.parse(localStorage.getItem(key) || "{}"),
    } as typeof defaults;
  } catch {
    return defaults;
  }
}
export function MotionGuard({
  id,
  children,
}: {
  id: string;
  children: React.ReactNode;
}) {
  const t = useCopy(),
    [allowed, allow] = useState(false);
  const risk =
    /flicker|strobe|pixel-inversion|stuck-pixel-fixer|temporal-dithering|frame-skipping|screen-tearing|vrr-test/.test(
      id,
    );
  useEffect(() => {
    const sync = () => {
      const s = read();
      allow(!s.reduce && !(risk && s.block));
    };
    sync();
    window.addEventListener("studio-settings", sync);
    return () => window.removeEventListener("studio-settings", sync);
  }, [risk, id]);
  return allowed ? (
    <>{children}</>
  ) : (
    <div className="studio absolute inset-0 z-40 grid place-content-center overflow-auto bg-white p-6 text-center text-gray-950">
      <p>
        {risk
          ? t(
              "This test may flash. Skip it if you are sensitive to flashing light.",
            )
          : t("Motion is paused by your preferences.")}
      </p>
      <button onClick={() => allow(true)}>{t("Run this test once")}</button>
    </div>
  );
}
export function QueueStep({ id }: { id: string }) {
  const t = useCopy(),
    locale = useLocale(),
    [queue, set] = useState<string[]>([]);
  useEffect(() => set(getActiveInspectionSession()?.queue || []), [id]);
  const i = queue.indexOf("/tools/" + id);
  if (i < 0) return null;
  function next(result: "PASS" | "ISSUE" | "UNSURE") {
    recordTestObservation(id, result);
    if (i + 1 === queue.length) archiveCurrentInspection();
    location.assign(
      "/" + locale + (queue[i + 1] || "/monitor-inspection/summary"),
    );
  }
  return (
    <div className="studio my-4">
      <div className="choices">
        {i + 1} / {queue.length}
        <button onClick={() => next("PASS")}>{t("Passed")}</button>
        <button onClick={() => next("ISSUE")}>{t("Issue")}</button>
        <button onClick={() => next("UNSURE")}>{t("Unsure")}</button>
      </div>
    </div>
  );
}
export default function Quick() {
  const t = useCopy(),
    path = usePathname(),
    locale = useLocale(),
    [s, set] = useState(defaults),
    [step, tour] = useState(-1),
    [hint, prompt] = useState(false),
    [msg, say] = useState(""),
    dialog = useRef<HTMLDialogElement>(null);
  const steps = [
    t(
      "Choose a test from the library. Start with solid colors and look for dots that stay in one place.",
    ),
    t(
      "Use fullscreen to check the corners. Open quick tools for voice instructions or motion controls.",
    ),
    t(
      "Record what you see in an inspection. Save the results to compare displays or repeat uncertain checks.",
    ),
  ];
  function apply(settings: typeof defaults) {
    set(settings);
    const h = document.documentElement;
    h.dataset.contrast = String(settings.contrast);
    h.dataset.reduce = String(settings.reduce);
    h.dataset.expert = String(settings.expert);
    h.style.setProperty(
      "--studio-accent",
      /^#[a-f0-9]{6}$/i.test(settings.accent)
        ? settings.accent
        : defaults.accent,
    );
  }
  function update(values: Partial<typeof defaults>) {
    const next = { ...s, ...values, visited: true };
    apply(next);
    prompt(false);
    try {
      localStorage.setItem(key, JSON.stringify(next));
      window.dispatchEvent(new Event("studio-settings"));
    } catch {
      say(t("Settings cannot be saved."));
    }
  }
  useEffect(() => {
    const v = read();
    apply(v);
    prompt(!v.visited && path === "/");
    dialog.current?.close();
    tour(-1);
    say("");
    return () => window.speechSynthesis?.cancel();
  }, [path]);
  function speak() {
    const voice = window.speechSynthesis
      ?.getVoices()
      .find((v) => v.localService && v.lang.split("-")[0] === locale);
    if (!voice) {
      say(
        t(
          "No local voice for this language. Check installed voices and try again.",
        ),
      );
      return;
    }
    const text =
      step >= 0
        ? steps[step]
        : Array.from(
            document.querySelectorAll(
              "main h1,main h1 + p,main section p,main li",
            ),
          )
            .slice(0, 7)
            .map((x) => x.textContent)
            .join(". ")
            .slice(0, 1200);
    const u = new SpeechSynthesisUtterance(text || steps[0]);
    u.voice = voice;
    u.lang = voice.lang;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(u);
    say("");
  }
  function open(n: number) {
    update({});
    tour(n);
    dialog.current?.showModal();
    window.speechSynthesis?.getVoices();
  }
  return (
    <>
      <div className="quickDock print:hidden">
        {hint && (
          <div className="flex items-center rounded-full bg-white shadow-lg border border-gray-200 text-gray-950">
            <button className="px-4 py-3 text-sm" onClick={() => open(0)}>
              {t("Take a tour")}
            </button>
            <button
              className="p-3"
              aria-label={t("Dismiss")}
              onClick={() => update({})}
            >
              <X size={16} />
            </button>
          </div>
        )}
        <button
          aria-label={t("Quick tools")}
          title={t("Quick tools")}
          onClick={() => open(-1)}
        >
          <SlidersHorizontal size={20} />
        </button>
      </div>
      <dialog
        ref={dialog}
        className="studio quickPanel"
        aria-label={t("Quick tools")}
        onClose={() => window.speechSynthesis?.cancel()}
      >
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold">{t("Quick tools")}</h2>
          <button
            aria-label={t("Close")}
            onClick={() => dialog.current?.close()}
          >
            ×
          </button>
        </div>
        {step >= 0 ? (
          <>
            <b>
              {step + 1} / {steps.length}
            </b>
            <p>{steps[step]}</p>
            <button onClick={() => tour(step === 2 ? -1 : step + 1)}>
              {step === 2 ? t("Done") : t("Next")}
            </button>
          </>
        ) : (
          <>
            <div className="choices">
              <button onClick={() => tour(0)}>{t("Take a tour")}</button>
              <button
                onClick={() => {
                  dialog.current?.close();
                  document
                    .querySelector<HTMLButtonElement>(
                      '[aria-controls="device-preferences-panel"]',
                    )
                    ?.click();
                }}
              >
                {t("Preferences")}
              </button>
            </div>
            <div className="choices">
              <button
                aria-pressed={!s.expert}
                onClick={() => update({ expert: false })}
              >
                {t("Beginner")}
              </button>
              <button
                aria-pressed={s.expert}
                onClick={() => update({ expert: true })}
              >
                {t("Expert")}
              </button>
            </div>
            <p>
              {s.expert
                ? t("Compact view with direct access to advanced patterns.")
                : t(
                    "Guided view with explanations. Start with a monitor inspection.",
                  )}
            </p>
            <Link
              href={s.expert ? "/tools" : "/monitor-inspection"}
              onClick={() => dialog.current?.close()}
            >
              {s.expert ? t("All tools") : t("Start inspection")} →
            </Link>
            <div className="choices">
              {["#245ad0", "#087965", "#a22e58", "#7646b2"].map((c) => (
                <button
                  key={c}
                  style={{ background: c, color: "white" }}
                  aria-label={t("Accent color") + " " + c}
                  onClick={() => update({ accent: c })}
                >
                  {c === s.accent ? "✓" : "○"}
                </button>
              ))}
            </div>
            {(["contrast", "reduce", "block"] as const).map((k, i) => (
              <label className="choices" key={k}>
                <input
                  type="checkbox"
                  checked={s[k]}
                  onChange={() => update({ [k]: !s[k] })}
                />
                {
                  [
                    t("High contrast"),
                    t("Reduce motion"),
                    t("Pause flashing tests"),
                  ][i]
                }
              </label>
            ))}
          </>
        )}
        <div className="choices">
          <button onClick={speak}>{t("Read instructions aloud")}</button>
          <button onClick={() => window.speechSynthesis?.cancel()}>
            {t("Stop")}
          </button>
        </div>
        <output>{msg}</output>
        {step < 0 && (
          <div className="grid grid-cols-2 gap-2">
            {[...studio].reverse().map((tool) => (
              <Link
                key={tool.id}
                href={"/tools/" + tool.id}
                onClick={() => dialog.current?.close()}
              >
                {t(tool.title)}
              </Link>
            ))}
          </div>
        )}
      </dialog>
    </>
  );
}
