"use client";
import { useCopy } from "@/lib/studioCopy";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "@/i18n/routing";
import { useLocale } from "next-intl";
import {
  Settings2,
  X,
  Sun,
  Moon,
  Tv,
  Smartphone,
  Download,
  Monitor,
  Star,
  History,
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { useLibrary, rememberVisit } from "@/lib/personalLibrary";
import { useDeviceModes } from "@/lib/deviceModes";

interface InstallEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: string }>;
}

const row =
  "flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-medium hover:bg-gray-100";
function Switch({ active }: { active: boolean }) {
  return (
    <span
      aria-hidden
      className={`ml-auto w-10 shrink-0 rounded-full p-1 ${active ? "bg-blue-600" : "bg-gray-300"}`}
    >
      <span
        className={`block size-4 rounded-full bg-white transition-transform ${active ? "translate-x-4" : ""}`}
      />
    </span>
  );
}

export default function DeviceMenu() {
  const copy = useCopy();

  const path = usePathname();
  const locale = useLocale();
  const dialog = useRef<HTMLDialogElement>(null);
  const [install, setInstall] = useState<InstallEvent | null>(null);
  const [open, setOpen] = useState(false);
  const [qr, setQr] = useState(false);
  const [origin, setOrigin] = useState("");
  const [offline, setOffline] = useState("");
  const [status, setStatus] = useState("");
  const [online, setOnline] = useState(true);
  const [saved, setSaved] = useState<string[]>([]);
  const { favorites, recent, toggle, clear } = useLibrary();
  const { dark, tv, awake, wakeStatus, change } = useDeviceModes(path);
  const isTest = /^\/(tests|tools)\/[a-z0-9-]+$/.test(path);
  const current = ("/" + locale + path).replace(/\/$/, "");
  const installed =
    typeof window !== "undefined" &&
    window.matchMedia?.("(display-mode: standalone)").matches;
  const isLocal = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(
    origin,
  );
  const valid =
    origin.length < 250 && /^https?:\/\/[a-z0-9.-]+(:\d+)?$/i.test(origin);
  useEffect(() => {
    if (isTest) rememberVisit(path);
    if (
      new URLSearchParams(window.location.search).get("preferences") === "1"
    ) {
      if (!dialog.current?.open) show();
    } else dialog.current?.close?.();
  }, [path, isTest]);
  useEffect(() => {
    const capture = (e: Event) => {
      e.preventDefault();
      setInstall(e as InstallEvent);
    };
    const done = () => setInstall(null);
    const sync = () => setOnline(navigator.onLine);
    function offlineLink(e: MouseEvent) {
      if (navigator.onLine || !(e.target instanceof Element)) return;
      const a = e.target.closest("a");
      if (
        !a ||
        a.origin !== location.origin ||
        a.hasAttribute("download") ||
        a.pathname === location.pathname
      )
        return;
      e.preventDefault();
      e.stopPropagation();
      location.assign(a.href);
    }
    document.addEventListener("click", offlineLink, true);
    sync();
    window.addEventListener("online", sync);
    window.addEventListener("offline", sync);
    window.addEventListener("beforeinstallprompt", capture);
    window.addEventListener("appinstalled", done);
    if (
      process.env.NODE_ENV === "production" &&
      "serviceWorker" in navigator &&
      window.isSecureContext
    ) {
      navigator.serviceWorker
        .register("/sw.js", { updateViaCache: "none" })
        .then(() => navigator.serviceWorker.ready)
        .then(() => {
          setOffline("ready");
        })
        .catch(() => setOffline("unsupported"));
    } else setOffline("unsupported");
    return () => {
      document.removeEventListener("click", offlineLink, true);
      window.removeEventListener("online", sync);
      window.removeEventListener("offline", sync);
      window.removeEventListener("beforeinstallprompt", capture);
      window.removeEventListener("appinstalled", done);
    };
  }, []);
  async function listSaved() {
    if (!("caches" in window)) return;
    try {
      const keys = await caches.keys();
      const pages = keys.find((k) => k.startsWith("screen-tester-pages-"));
      if (!pages) return;
      const urls = await (await caches.open(pages)).keys();
      setSaved(
        urls
          .map((r) => new URL(r.url).pathname)
          .filter((path) => /^\/[a-z]{2}(\/|$)/.test(path)),
      );
    } catch {
      setOffline("unsupported");
    }
  }
  useEffect(() => {
    if (offline !== "ready") return;
    navigator.serviceWorker.ready.then((reg) =>
      reg.active?.postMessage({
        type: "VISIT",
        path: window.location.pathname,
      }),
    );
  }, [path, offline]);
  function save() {
    setStatus("Saving…");
    const channel = new MessageChannel();
    const timer = setTimeout(() => {
      setStatus("Save timed out. Check your connection.");
      channel.port1.close();
    }, 60000);
    channel.port1.onmessage = (e) => {
      clearTimeout(timer);
      channel.port1.close();
      setStatus(
        e.data.ok
          ? copy("Offline copy ready.")
          : copy("Download incomplete. Please check storage and try again."),
      );
      void listSaved();
    };
    navigator.serviceWorker.ready.then((reg) =>
      reg.active?.postMessage(
        { type: "SAVE", path: window.location.pathname },
        [channel.port2],
      ),
    );
  }
  function show() {
    setOrigin(window.location.origin);
    setQr(false);
    setStatus("");
    setOpen(true);
    if (dialog.current?.showModal) dialog.current.showModal();
    else dialog.current?.setAttribute("open", "");
    void listSaved();
  }
  return (
    <>
      <button
        type="button"
        title={copy("Preferences and sharing")}
        aria-label={copy("Preferences and sharing")}
        aria-haspopup="dialog"
        aria-controls="device-preferences-panel"
        onClick={show}
        className="grid size-10 shrink-0 place-items-center rounded-full text-gray-700 hover:bg-gray-100"
      >
        <Settings2 size={19} />
      </button>
      {!online && (
        <span className="fixed bottom-3 left-3 rounded-lg bg-slate-900 px-3 py-1 text-xs text-white">
          {copy("Offline")}
        </span>
      )}
      <dialog
        ref={dialog}
        onClose={() => setOpen(false)}
        aria-labelledby="device-preferences"
        id="device-preferences-panel"
        className="device-menu m-auto max-h-[90dvh] w-[min(92vw,26rem)] overflow-y-auto overscroll-contain rounded-2xl bg-white p-4 text-gray-950 shadow-2xl backdrop:bg-slate-950/50"
        onClick={(e) => {
          if (e.target === dialog.current) {
            const box = e.currentTarget.getBoundingClientRect();
            if (
              e.clientX < box.left ||
              e.clientX > box.right ||
              e.clientY < box.top ||
              e.clientY > box.bottom
            )
              dialog.current.close?.();
          }
        }}
      >
        <div className="mb-3 flex items-center justify-between border-b border-gray-200 pb-2 pl-3">
          <h2 id="device-preferences" className="text-lg font-bold">
            {copy("Preferences & sharing")}
          </h2>
          <button
            className="grid size-11 place-items-center rounded-xl hover:bg-gray-100"
            aria-label={copy("Close preferences")}
            onClick={() => {
              if (dialog.current?.close) dialog.current.close?.();
              else {
                dialog.current?.removeAttribute("open");
                setOpen(false);
              }
            }}
          >
            <X size={20} />
          </button>
        </div>
        <button
          className={row}
          aria-pressed={dark}
          onClick={() => change("dark", !dark)}
        >
          {dark ? <Sun size={18} /> : <Moon size={18} />}
          {copy("Dark mode")}
          <Switch active={dark} />
        </button>
        <button
          className={row}
          aria-pressed={tv}
          onClick={() => change("tv", !tv)}
        >
          <Tv size={18} />
          {copy("TV remote navigation")}
          <Switch active={tv} />
        </button>
        {tv && (
          <p className="px-3 pb-2 text-xs text-gray-600">
            {copy(
              "Move with arrows, select with OK or Enter. Press T to toggle TV mode.",
            )}
          </p>
        )}
        <button
          className={row}
          aria-pressed={awake}
          onClick={() => change("awake", !awake)}
        >
          <Monitor size={18} />
          {copy("Keep screen awake")}
          <Switch active={awake} />
        </button>
        <p aria-live="polite" className="px-3 pb-3 text-xs text-gray-600">
          {copy(wakeStatus)}
        </p>
        <div className="border-y border-gray-200 py-2">
          {isTest && (
            <button
              className={row}
              aria-pressed={favorites.includes(path)}
              onClick={() => toggle(path)}
            >
              <Star
                size={18}
                fill={favorites.includes(path) ? "currentColor" : "none"}
              />
              {favorites.includes(path)
                ? copy("Remove favorite")
                : copy("Add favorite")}
            </button>
          )}
          <a
            className={row}
            href={`/${locale}?library=favorites#all-screen-tests`}
          >
            <Star size={18} />
            {copy("Favorites (")}
            {favorites.length})
          </a>
          <div className="flex items-center">
            <a
              className={row}
              href={`/${locale}?library=recent#all-screen-tests`}
            >
              <History size={18} />
              {copy("Recent tests (")}
              {recent.length})
            </a>
            {recent.length > 0 && (
              <button className="p-3 text-sm text-blue-700" onClick={clear}>
                {copy("Clear")}
              </button>
            )}
          </div>
          <a className={row} href={`/${locale}/monitor-inspection/summary`}>
            {copy("Reports & comparisons →")}
          </a>
          <button className={row} aria-expanded={qr} onClick={() => setQr(!qr)}>
            <Smartphone size={18} />
            {copy("Open this page on a phone")}
          </button>
          {qr && (
            <div className="space-y-3 p-3 text-sm">
              <p>
                {copy(
                  "Scan to open this page. Your notes, history and current inputs stay on this device.",
                )}
              </p>
              {valid && (
                <QRCodeSVG
                  className="mx-auto max-w-full rounded-lg"
                  marginSize={4}
                  size={208}
                  value={origin + current}
                />
              )}
              <p className="break-all font-mono text-xs">{origin + current}</p>
              {isLocal && (
                <p className="text-amber-700">
                  {copy(
                    "This address only works on this computer. Enter a phone-accessible preview address below before scanning.",
                  )}
                </p>
              )}
              <label className="block text-xs">
                {copy("Site address")}
                <input
                  className="mt-1 w-full rounded-lg border p-2 text-base"
                  type="url"
                  value={origin}
                  onChange={(e) =>
                    setOrigin(e.target.value.trim().replace(/\/$/, ""))
                  }
                />
              </label>
              {!valid && (
                <p>{copy("Enter a full site address without a page path.")}</p>
              )}
            </div>
          )}
        </div>
        {open && (
          <div className="pt-2">
            {installed ? (
              <p className="p-3 text-sm">{copy("Installed")}</p>
            ) : install ? (
              <button
                className={row}
                onClick={async () => {
                  await install.prompt();
                  await install.userChoice;
                  setInstall(null);
                }}
              >
                <Download size={18} />
                {copy("Install Screen Tester")}
              </button>
            ) : (
              <p className="p-3 text-xs text-gray-600">
                {copy(
                  "To install, choose Install app or Add to Home Screen in your browser menu if available.",
                )}
              </p>
            )}
            {offline === "ready" ? (
              <>
                <button
                  disabled={status === "Saving…" || !online}
                  className={row}
                  onClick={save}
                >
                  <Download size={18} />
                  {saved.includes(current)
                    ? copy("Refresh offline copy")
                    : copy("Save page offline")}
                </button>
                <p role="status" className="px-3 pb-2 text-xs text-gray-600">
                  {status ||
                    "Visited pages are cached when possible. Network tests require a connection."}
                </p>
                <details className="p-3 text-sm">
                  <summary className="cursor-pointer">
                    {copy("Cached pages (")}
                    {saved.length})
                  </summary>
                  {saved.map((url) => (
                    <a
                      className="block break-all py-2 text-blue-700"
                      key={url}
                      href={url}
                    >
                      {url}
                    </a>
                  ))}
                </details>
              </>
            ) : (
              <p className="px-3 text-xs text-gray-600">
                {offline
                  ? copy(
                      "Offline saving needs a production build on HTTPS or localhost.",
                    )
                  : copy("Preparing offline support…")}
              </p>
            )}
          </div>
        )}
      </dialog>
    </>
  );
}
