// Run after npm run build with npm run preview running.
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { labTools } from "../src/data/lab.ts";
const locales = readdirSync("messages")
  .filter((x) => x.endsWith(".json"))
  .map((x) => x.slice(0, -5));
const base = "http://127.0.0.1:4173";
const assets = new Set(),
  queue = new Set();
const english = readFileSync("out/en.html", "utf8")
  .split('id="all-screen-tests"')[1]
  .split("</section>")[0];
const routes = [...english.matchAll(/<a\b[^>]* href="\/en([^"]+)"/g)].map(
  (m) => m[1],
);
assert.equal(routes.length, 83 + labTools.length);
for (const locale of locales) {
  const messages = JSON.parse(
    readFileSync("messages/" + locale + ".json", "utf8"),
  );
  if (locale !== "en")
    assert.equal(
      Object.keys(messages.Studio).length,
      JSON.parse(readFileSync("src/lib/studioKeys.json", "utf8")).length,
      locale,
    );
  for (const route of routes) queue.add("/" + locale + route);
}
async function pool(items, action) {
  const list = [...items];
  await Promise.all(
    Array.from({ length: 5 }, async () => {
      while (list.length) await action(list.pop());
    }),
  );
}
await pool(queue, async (path) => {
  const r = await fetch(base + path + "?library=recent");
  assert.equal(r.status, 200, path);
  const html = await r.text();
  assert.ok(html.includes('<html lang="' + path.split("/")[1] + '"'), path);
  assert.ok(
    html.includes('id="device-preferences"') &&
      !html.includes('id="__next_error__"'),
    path,
  );
  const slug = path.split("/").at(-1);
  if (labTools.some((t) => t.id === slug))
    assert.ok(html.includes('data-instrument="' + slug + '"'), path);
  for (const m of html.matchAll(
    /(?:src|href)="(\/_next\/static\/[^"]+\.(?:js|css))"/g,
  ))
    assets.add(m[1]);
});
await pool(assets, async (path) => {
  const res = await fetch(base + path);
  assert.ok(res.ok, path);
  await res.arrayBuffer();
});
console.log(
  queue.size,
  "localized pages served with matching language and",
  assets.size,
  "script and style files across",
  locales.length,
  "languages",
);
