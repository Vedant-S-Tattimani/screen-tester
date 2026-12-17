// Run against npm run preview. Simulate the worker lifecycle with an in-memory cache and real exported files.
const assert = require("node:assert/strict"),
  vm = require("node:vm");
const url = "http://127.0.0.1:4173";
let offline = false;
async function net(path) {
  if (offline) throw Error("offline");
  const r = await fetch(new URL(path.url || path, url));
  if (!r.ok) throw Error(r.status + " " + path);
  return r;
}
const events = {},
  data = new Map(),
  stores = new Map();
const cache = {
  async addAll(paths) {
    await Promise.all(
      paths.map(async (path) => {
        const r = await net(path);
        data.set(
          path,
          new Response(await r.arrayBuffer(), { headers: r.headers }),
        );
      }),
    );
  },
  async match(key) {
    return data.get(key)?.clone();
  },
  async put(key, r) {
    data.set(key, r);
  },
};
const caches = {
  open: async (name) => {
    stores.set(name, cache);
    return cache;
  },
  keys: async () => [...stores.keys()],
  delete: async (name) => stores.delete(name),
};
const scope = {
  self: {
    addEventListener: (type, handler) => (events[type] = handler),
    clients: { claim: async () => {} },
  },
  caches,
  location: new URL(url),
  fetch: net,
  URL,
  Response,
};
async function trigger(name, params = {}) {
  let work;
  events[name]({
    ...params,
    waitUntil: (p) => (work = p),
    respondWith: (p) => (work = p),
  });
  return work;
}
const get = (path) =>
  trigger("fetch", {
    request: { method: "GET", mode: "navigate", url: url + path },
  });
async function run() {
  vm.runInNewContext(await (await net("/sw.js")).text(), scope);
  stores.set("unrelated-cache", {});
  stores.set("screen-tester-pages-legacy", {});
  await trigger("install");
  await trigger("activate");
  assert(stores.has("unrelated-cache"));
  assert(!stores.has("screen-tester-pages-legacy"));
  console.log(
    "Cached",
    data.size,
    "files over HTTP. Stale cache cleanup passed.",
  );
  const saved = [
    "/en/tools/chroma-subsampling",
    "/en/tests/dead-pixel-test",
    "/hi/tools/line-pairs",
  ];
  for (const path of saved) {
    let result;
    await trigger("message", {
      data: { type: "SAVE", path },
      ports: [{ postMessage: (r) => (result = r) }],
    });
    assert.ok(result.ok, path);
  }
  offline = true;
  for (const path of ["/en", ...saved]) {
    const html = await (await get(path)).text();
    assert(html.includes('id="device-preferences"'));
    for (const [, file] of html.matchAll(
      /(?:src|href)="(\/_next\/static\/[^"]+)"/g,
    )) {
      const r = await trigger("fetch", {
        request: { method: "GET", mode: "cors", url: url + file },
      });
      assert.ok(r?.ok, file);
    }
  }
  assert.match(
    await (await get("/en/uncached")).text(),
    /Page unavailable offline/,
  );
  assert.equal(
    await trigger("fetch", {
      request: {
        method: "GET",
        mode: "cors",
        url: "https://speed.cloudflare.com/__down",
      },
    }),
    undefined,
  );
  console.log(
    "Offline shell, JS/CSS dependencies, saved tests, fallback and network bypass passed",
  );
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
