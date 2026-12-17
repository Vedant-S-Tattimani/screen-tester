// Run with Node 22.18+ after npm run build.
import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { calculators, labTools } from "../src/data/lab.ts";
import { testPath } from "../src/data/testPath.ts";

const examples = {
  "frame-budget": [[100, 8], [10, 2]],
  "pixel-throughput": [[1000, 1000, 120], [1, 120]],
  "render-scale": [[1920, 1080, 50], [960, 540, 25]],
  "framebuffer-memory": [[1024, 1024, 32, 3], [4, 12]],
  "recording-size": [[8, 10], [0.6, 60]],
  "display-energy": [[100, 10, 0.2], [365, 73]],
  "field-of-view": [[100, 100, 50], [90, 90]],
  "video-fit": [[1920, 1080, 1920, 810], [135, 0, 75]],
  "motion-distance": [[960, 120, 1920], [8, 2]],
  "video-wall": [[1920, 1080, 2, 3], [3840, 3240, 6]],
};

for (const tool of calculators) {
  const [inputs, expected] = examples[tool.id];
  const actual = Object.values(tool.calculate(...inputs));
  assert.equal(actual.length, expected.length);
  actual.forEach((value, i) => assert.ok(Math.abs(value - expected[i]) < 1e-8, tool.id));
}

const sitemap = readFileSync("out/sitemap.xml", "utf8");
const count = 83 + labTools.length;
const locales = readdirSync("messages").filter(name => name.endsWith(".json"));
for (const file of locales) {
  const locale = file.slice(0, -5);
  const home = readFileSync(`out/${locale}.html`, "utf8");
  const library = home.split('id="all-screen-tests"')[1]?.split("</section>")[0];
  assert.ok(library, locale);
  const paths = [...library.matchAll(/<a\b[^>]* href="([^"]+)"/g)].map(m => m[1]);
  assert.equal(paths.length, count, locale);
  assert.equal(new Set(paths).size, count, locale);
  for (const path of paths) {
    const slug = path.split("/").at(-1);
    const route = labTools.find(tool => tool.id === slug)?.href ?? testPath(slug);
    assert.equal(path, `/${locale}${route}`);
    assert.ok(existsSync(`out${path}.html`), path);
    assert.ok(sitemap.includes(path + "</loc>"), path);
  }
  assert.doesNotMatch(library, /(?:TestPages|Tests|Tools|TestLibrary)\./);
}
console.log(`Passed ${calculators.length} calculator examples and ${locales.length * count} localized library links.`);
