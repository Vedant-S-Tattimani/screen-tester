import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";

const assets = readdirSync("out/_next/static", { recursive: true })
  .filter((name) => /\.(js|css|woff2?|png|webp|svg)$/.test(name))
  .map((name) => "/_next/static/" + name.replaceAll("\\", "/"));
assets.push(
  "/manifest.json",
  "/icon-192.png",
  "/icon.png",
  "/logo.png",
  "/hero-fluid.webp",
  "/en",
);
const worker = readFileSync("public/sw.js", "utf8");
const build = createHash("sha256")
  .update(worker)
  .update(JSON.stringify(assets))
  .update(readFileSync("out/en.html"))
  .digest("hex")
  .slice(0, 16);
writeFileSync(
  "out/sw.js",
  worker
    .replace('"development"', JSON.stringify(build))
    .replace("/* ASSETS */", JSON.stringify(assets).slice(1, -1)),
);
console.log("Offline shell", build, assets.length, "files");
