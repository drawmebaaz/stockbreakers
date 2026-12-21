// Run from client/. Regular builds use vite.config.js directly.
import { readFile, writeFile } from "node:fs/promises";
import { build } from "vite";
const single = process.argv.includes("--offline");
process.env.VITE_DEMO_MODE = "true";
if (single) process.env.VITE_BASE_PATH = "/";
const dir = single ? "dist-offline" : "dist";
await build({ build: { outDir: dir, assetsInlineLimit: single ? 100000 : 4096 } });
if (single) {
  let html = await readFile(dir + "/index.html", "utf8");
  const jsTag = html.match(/<script [^>]*src="([^"]+)"[^>]*><\/script>/);
  const cssTag = html.match(/<link rel="stylesheet" [^>]*href="([^"]+)"[^>]*>/);
  const js = await readFile(dir + jsTag[1], "utf8"),
    css = await readFile(dir + cssTag[1], "utf8");
  if (/url\(\s*["']?\//.test(css)) throw Error("Missing inline asset");
  const output = html
    .replace(jsTag[0], "")
    .replace(cssTag[0], () => "<style>" + css + "</style>")
    .replace(
      "</body>",
      () => '<script type="module">' + js.replace(/<\/script/gi, "<\\/script") + "</script></body>",
    );
  const licenses = await readFile("../docs/licenses/browser.txt", "utf8");
  await writeFile(
    dir + "/StockBreakers.html",
    output + "\n<!-- Bundled software notices\n" + licenses.replaceAll("--", "—") + "\n-->",
  );
}
