// Serve the exported site locally with clean URLs, including Next's static payloads.
import { createServer } from "node:http";
import { resolve, sep, extname } from "node:path";
import { existsSync, statSync, createReadStream } from "node:fs";

const root = resolve("out");
const types = {
  ".ico": "image/x-icon",
  ".webp": "image/webp",
  ".jpg": "image/jpeg",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".woff2": "font/woff2",
  ".css": "text/css",
  ".json": "application/json",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml",
};
const server = createServer((request, response) => {
  try {
    const url = new URL(request.url, "http://localhost");
    if (url.pathname === "/") {
      response.writeHead(302, { Location: "/en" });
      response.end();
      return;
    }
    const name = resolve(
      root,
      "." + decodeURIComponent(url.pathname).replace(/\/$/, ""),
    );
    if (!name.startsWith(root + sep)) throw Error();
    const file = [name, name + ".html"].find(
      (f) => existsSync(f) && statSync(f).isFile(),
    );
    if (!file) throw Error();
    response.writeHead(200, {
      "Content-Type": types[extname(file)] || "application/octet-stream",
      "Cache-Control": "no-cache",
    });
    createReadStream(file).pipe(response);
  } catch {
    response.writeHead(404);
    response.end("Page unavailable");
  }
});
server.listen(4173, "127.0.0.1", () =>
  console.log("Preview http://127.0.0.1:4173/en"),
);
