#!/usr/bin/env node
/**
 * Static build for GitHub Pages.
 *
 * Nitro's github-pages preset prerenders `.output/public`, then Vite 8 throws
 * while packaging a server worker Pages never runs. The site files are already
 * written at that point, so that specific error is not a failed site.
 */
import { spawn } from "node:child_process";
import { copyFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { delimiter, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const KNOWN_TRAILING_ERROR =
  "rolldownOptions.input should not be an html file when building for SSR";
const root = dirname(dirname(fileURLToPath(import.meta.url)));
const outDir = join(root, ".output", "public");
const indexPath = join(outDir, "index.html");

const child = spawn("node", ["scripts/with-app-env.mjs", "vite", "build"], {
  cwd: root,
  env: {
    ...process.env,
    NITRO_PRESET: "github-pages",
    PATH: `${join(root, "node_modules", ".bin")}${delimiter}${process.env.PATH ?? ""}`,
  },
  stdio: ["ignore", "pipe", "pipe"],
});

const chunks = [];
const capture = (stream, chunk) => {
  stream.write(chunk);
  chunks.push(chunk);
};
child.stdout.on("data", (chunk) => capture(process.stdout, chunk));
child.stderr.on("data", (chunk) => capture(process.stderr, chunk));

const code = await new Promise((resolve, reject) => {
  child.on("error", reject);
  child.on("close", resolve);
});

const log = Buffer.concat(chunks).toString("utf8");
const known = log.includes(KNOWN_TRAILING_ERROR);
if (code !== 0 && !known) process.exit(code ?? 1);
if (!existsSync(indexPath)) {
  console.error("[pages] missing .output/public/index.html");
  process.exit(code || 1);
}

let html = readFileSync(indexPath, "utf8");
// Vite emits `/./assets/...` for a relative base. Browsers treat that as
// domain-root `/assets`, which 404s on https://user.github.io/<repo>/.
html = html.replaceAll("/./", "./");
if (!html.includes("TAKTWERK") || !html.includes("./assets/")) {
  console.error("[pages] index.html is not the built app");
  process.exit(1);
}

writeFileSync(indexPath, html);
copyFileSync(indexPath, `${outDir}/404.html`);
writeFileSync(`${outDir}/.nojekyll`, "");

if (code !== 0) {
  console.log(
    "[pages] static site is in .output/public. Ignored the known Nitro worker error after prerender.",
  );
}
