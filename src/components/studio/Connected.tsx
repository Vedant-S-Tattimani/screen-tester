"use client";
import { useState, useEffect, useRef } from "react";
import { QRCodeSVG } from "qrcode.react";
import { zlibSync, unzlibSync, strToU8, strFromU8 } from "fflate";
import { useCopy } from "@/lib/studioCopy";
import { Grid, Stage } from "./Studio";

const colors = [
  "#000000",
  "#ffffff",
  "#ff0000",
  "#00ff00",
  "#0000ff",
  "#808080",
  "grid",
];
function pack(s: string) {
  return btoa(String.fromCharCode(...zlibSync(strToU8(s))));
}
function unpack(s: string) {
  if (s.length > 12000) throw Error();
  const b = Uint8Array.from(atob(s.trim()), (c) => c.charCodeAt(0));
  const data = strFromU8(unzlibSync(b, { out: new Uint8Array(32000) }));
  if (
    data.length >= 32000 ||
    !data.startsWith("v=0") ||
    /m=(audio|video)/.test(data)
  )
    throw Error();
  return data;
}
export default function Connected({ id }: { id: string }) {
  const remote = id === "phone-remote",
    t = useCopy();
  const [index, set] = useState(5),
    [role, choose] = useState(""),
    [code, show] = useState(""),
    [input, type] = useState(""),
    [status, say] = useState(""),
    [online, ready] = useState(false),
    [busy, wait] = useState(false);
  const peer = useRef<RTCPeerConnection | null>(null),
    channel = useRef<RTCDataChannel | null>(null),
    bus = useRef<BroadcastChannel | null>(null),
    current = useRef(5);
  function receive(n: number) {
    if (Number.isInteger(n) && n >= 0 && n < colors.length) {
      current.current = n;
      set(n);
    }
  }
  function send(n: number) {
    receive(n);
    bus.current?.postMessage(n);
    if (channel.current?.readyState === "open") channel.current.send(String(n));
  }
  function close() {
    peer.current?.close();
    peer.current = null;
    channel.current = null;
    ready(false);
    choose("");
    show("");
    type("");
    say("");
  }
  useEffect(() => {
    if (remote)
      return () => {
        peer.current?.close();
      };
    if (!window.BroadcastChannel) {
      say("This browser does not support pairing.");
      return;
    }
    const b = new BroadcastChannel("screen-tester-sync");
    bus.current = b;
    b.onmessage = ({ data }) => {
      if (data === "hello") {
        b.postMessage(current.current);
        ready(true);
      } else {
        receive(data);
        ready(true);
      }
    };
    b.postMessage("hello");
    return () => b.close();
  }, [remote]);
  function connect(c: RTCDataChannel) {
    channel.current = c;
    c.onopen = () => {
      if (channel.current !== c) return;
      show("");
      type("");
      ready(true);
      say("");
      if (role !== "phone" && c.label === "screen")
        c.send(String(current.current));
    };
    c.onmessage = (e) => receive(Number(e.data));
    c.onclose = () => {
      if (channel.current !== c) return;
      ready(false);
      say("Disconnected. Reset to pair again.");
    };
  }
  async function pair(mode: string) {
    wait(true);
    say("");
    try {
      if (mode === "finish") {
        await peer.current!.setRemoteDescription({
          type: "answer",
          sdp: unpack(input),
        });
        say("Connecting…");
        return;
      }
      const phone = mode === "phone",
        sdp = phone ? unpack(input) : "";
      peer.current?.close();
      const pc = new RTCPeerConnection({ iceServers: [] });
      peer.current = pc;
      pc.onconnectionstatechange = () => {
        if (peer.current !== pc) return;
        if (
          pc.connectionState === "failed" ||
          pc.connectionState === "disconnected"
        ) {
          ready(false);
          say("Disconnected. Reset to pair again.");
        }
      };
      if (phone) {
        pc.ondatachannel = (e) => connect(e.channel);
        await pc.setRemoteDescription({ type: "offer", sdp });
      } else connect(pc.createDataChannel("screen"));
      await pc.setLocalDescription(
        phone ? await pc.createAnswer() : await pc.createOffer(),
      );
      if (pc.iceGatheringState !== "complete")
        await new Promise<void>((done) => {
          const timeout = setTimeout(done, 5000);
          pc.onicegatheringstatechange = () => {
            if (pc.iceGatheringState === "complete") {
              clearTimeout(timeout);
              done();
            }
          };
        });
      show(pack(pc.localDescription!.sdp));
      type("");
      choose(mode);
    } catch {
      say(
        "Pairing failed. Check browser support and the code, then reset and retry.",
      );
    } finally {
      wait(false);
    }
  }
  async function scan(f: File) {
    try {
      const { default: read } = await import("jsqr");
      const img = await createImageBitmap(f);
      const c = document.createElement("canvas"),
        r = Math.min(1, 1800 / Math.max(img.width, img.height));
      c.width = img.width * r;
      c.height = img.height * r;
      const ctx = c.getContext("2d")!;
      ctx.drawImage(img, 0, 0, c.width, c.height);
      img.close();
      const result = read(
        ctx.getImageData(0, 0, c.width, c.height).data,
        c.width,
        c.height,
      );
      if (!result) throw Error();
      unpack(result.data);
      type(result.data);
      say("");
    } catch {
      say("Cannot read the code. Try a closer photo or paste the code.");
    }
  }
  return (
    <>
      {role !== "phone" && (
        <Stage>
          {index === 6 ? (
            <Grid />
          ) : (
            <div className="h-full" style={{ background: colors[index] }} />
          )}
        </Stage>
      )}
      <div className="choices">
        {colors.map((c, i) => (
          <button
            key={c}
            aria-pressed={i === index}
            onClick={() => send(i)}
            aria-label={c}
          >
            {i === 6 ? (
              "⊞"
            ) : (
              <span
                style={{
                  display: "block",
                  width: 24,
                  height: 24,
                  background: c,
                  border: "1px solid #888",
                }}
              />
            )}
          </button>
        ))}
      </div>
      {!remote ? (
        <a target="_blank" rel="noopener" href="?screen=2">
          {t("Open second display")} ↗
        </a>
      ) : (
        !online && (
          <>
            <p>
              {t(
                "Open this tool on both devices on the same Wi-Fi. Pair only your own devices. Codes contain local connection details. Some networks block direct connections.",
              )}
            </p>
            {!role && (
              <div className="choices">
                <button disabled={busy} onClick={() => pair("display")}>
                  {t("Use as display")}
                </button>
                <button disabled={busy} onClick={() => choose("phone")}>
                  {t("Use as remote")}
                </button>
              </div>
            )}
            {code && (
              <>
                <p>
                  {role === "phone"
                    ? t("Return this answer to the display.")
                    : t("Enter this offer on the remote.")}
                </p>
                {code.length < 2100 && (
                  <QRCodeSVG
                    value={code}
                    size={360}
                    className="mx-auto h-auto max-w-full"
                    marginSize={4}
                  />
                )}
                <textarea
                  aria-label={t("Pairing code")}
                  readOnly
                  onFocus={(e) => e.target.select()}
                  value={code}
                />
              </>
            )}
            {role && !(role === "phone" && code) && (
              <>
                <label>
                  {role === "phone"
                    ? t("Offer from display")
                    : t("Answer from remote")}
                  <textarea
                    value={input}
                    maxLength={12000}
                    onChange={(e) => type(e.target.value)}
                  />
                </label>
                <label>
                  {t("Scan a QR photo")}
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void scan(f);
                      e.target.value = "";
                    }}
                  />
                </label>
                <button
                  disabled={busy || !input.trim()}
                  onClick={() => pair(role === "phone" ? "phone" : "finish")}
                >
                  {role === "phone" ? t("Create answer") : t("Connect")}
                </button>
              </>
            )}
          </>
        )
      )}
      <p role="status">
        {online
          ? t("Connected")
          : busy
            ? t("Connecting…")
            : status
              ? t(status)
              : ""}
      </p>
      {remote && role && (
        <button disabled={busy} onClick={close}>
          {t("Reset")}
        </button>
      )}
    </>
  );
}
