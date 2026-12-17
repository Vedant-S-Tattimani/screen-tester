import { useEffect, useState } from "react";

type Mode = "dark" | "awake" | "tv";
const pref = (mode: Mode) => "screen-tester:" + mode;

function moveFocus(event: KeyboardEvent) {
  const current = document.activeElement as HTMLElement | null;
  if (
    current?.closest("textarea,[contenteditable=true]") ||
    (current?.matches("select") &&
      ["ArrowUp", "ArrowDown"].includes(event.key)) ||
    (current?.matches("[role=slider]") &&
      ["ArrowLeft", "ArrowRight"].includes(event.key)) ||
    (current?.matches("input") &&
      (event.key === "ArrowRight" || event.key === "ArrowLeft")) ||
    event.altKey ||
    event.ctrlKey ||
    event.metaKey
  )
    return;
  const modal = document.querySelector("dialog[open]");
  if (event.key === "Escape" && modal) {
    (modal as HTMLDialogElement).close();
    event.stopPropagation();
    return;
  }
  if (!["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(event.key))
    return;
  const root =
    modal ||
    document.querySelector("[data-pattern].fixed") ||
    document.querySelector("#test-viewport[data-fullscreen=true]") ||
    document;
  const targets = Array.from(
    root.querySelectorAll<HTMLElement>(
      'a[href],button,input,select,summary,textarea,[tabindex="0"]',
    ),
  ).filter((el) => {
    if (
      el.matches(":disabled") ||
      el.closest(
        "[inert],[aria-hidden=true],.opacity-0,.pointer-events-none:not(#test-fullscreen-overlay-container)",
      )
    )
      return false;
    const rect = el.getBoundingClientRect();
    return (
      rect.width > 1 &&
      rect.height > 1 &&
      getComputedStyle(el).visibility !== "hidden"
    );
  });
  if (!targets.length) return;
  event.preventDefault();
  event.stopPropagation();
  let next = targets[0];
  if (current && targets.includes(current)) {
    const rect = current.getBoundingClientRect();
    const vertical = event.key === "ArrowUp" || event.key === "ArrowDown";
    const direction =
      event.key === "ArrowUp" || event.key === "ArrowLeft" ? -1 : 1;
    let best = Infinity;
    next = current;
    for (const el of targets) {
      const box = el.getBoundingClientRect();
      const x = box.left + box.width / 2 - rect.left - rect.width / 2;
      const y = box.top + box.height / 2 - rect.top - rect.height / 2;
      const forward = direction * (vertical ? y : x);
      const side = Math.abs(vertical ? x : y);
      if (forward < 3) continue;
      const score = forward + side * 2 + (side * side) / (forward + 1);
      if (score < best) {
        best = score;
        next = el;
      }
    }
  }
  next.focus({ preventScroll: true });
  next.scrollIntoView({ block: "nearest", inline: "nearest" });
}

export function useDeviceModes(path: string) {
  const [modes, setModes] = useState({ dark: false, tv: false, awake: false });
  const [wakeStatus, setWakeStatus] = useState(
    "Applies while a test or inspection is visible.",
  );
  function change(mode: Mode, on: boolean) {
    try {
      localStorage.setItem(pref(mode), String(on));
    } catch {}
    setModes((previous) => ({ ...previous, [mode]: on }));
  }
  useEffect(() => {
    function sync() {
      try {
        setModes({
          dark:
            (localStorage.getItem(pref("dark")) ??
              String(
                window.matchMedia?.("(prefers-color-scheme: dark)").matches,
              )) === "true",
          tv: localStorage.getItem(pref("tv")) === "true",
          awake: localStorage.getItem(pref("awake")) === "true",
        });
      } catch {}
    }
    sync();
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);
  useEffect(() => {
    const html = document.documentElement;
    html.dataset.theme = modes.dark ? "dark" : "light";
    html.dataset.tv = String(modes.tv);
    function key(event: KeyboardEvent) {
      if (
        path === "/tools/key-rollover" &&
        (event.target as Element)?.closest?.('[tabindex="0"]')
      )
        return;
      if (
        event.key.toLowerCase() === "t" &&
        !event.repeat &&
        !event.altKey &&
        !event.ctrlKey &&
        !event.metaKey &&
        !(event.target as Element)?.closest?.(
          "input,textarea,select,[contenteditable=true]",
        )
      ) {
        change("tv", !modes.tv);
      } else if (modes.tv) moveFocus(event);
    }
    document.addEventListener("keydown", key, true);
    return () => document.removeEventListener("keydown", key, true);
  }, [modes.dark, modes.tv, path]);
  useEffect(() => {
    if (!modes.awake || !/^\/(tests\/|tools\/|monitor-inspection)/.test(path)) {
      setWakeStatus(
        modes.awake
          ? "Ready for your next test or inspection."
          : "Applies while a test or inspection is visible.",
      );
      return;
    }
    if (!navigator.wakeLock) {
      setWakeStatus("Wake lock unavailable in this browser.");
      return;
    }
    let token: WakeLockSentinel | undefined;
    let generation = 0;
    async function sync() {
      const request = ++generation;
      if (token) {
        void token.release().catch(() => {});
        token = undefined;
      }
      if (document.visibilityState !== "visible") {
        setWakeStatus("Paused while hidden.");
        return;
      }
      try {
        const lock = await navigator.wakeLock.request("screen");
        if (request !== generation) {
          await lock.release();
          return;
        }
        token = lock;
        setWakeStatus("Active while this page is visible.");
        lock.addEventListener(
          "release",
          () => {
            if (request === generation)
              setWakeStatus("Released by the device. Toggle to retry.");
          },
          { once: true },
        );
      } catch {
        if (request === generation)
          setWakeStatus("Device denied the request. Check power settings.");
      }
    }
    void sync();
    document.addEventListener("visibilitychange", sync);
    return () => {
      generation++;
      document.removeEventListener("visibilitychange", sync);
      void token?.release().catch(() => {});
    };
  }, [path, modes.awake]);
  return { ...modes, wakeStatus, change };
}
