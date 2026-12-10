import { createHash } from "node:crypto";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import esbuild from "esbuild";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const srcNames = readdirSync(path.join(root, "src"))
  .filter((name) => name.endsWith(".js") && name !== "stamp.js")
  .sort();
const slokaMd = path.join(root, "src", "slokas.md");
const files = [
  ...srcNames.map((name) => path.join(root, "src", name)),
  slokaMd,
  path.join(root, "css", "app.css"),
  path.join(root, "index.html"),
  path.join(root, "sw.js")
];
const hash = createHash("sha256");
for (const file of files) hash.update(readFileSync(file));
const id = hash.digest("hex").slice(0, 16);

writeFileSync(path.join(root, "build.txt"), `${id}\n`);
await esbuild.build({
  absWorkingDir: root,
  entryPoints: ["src/app.js"],
  bundle: true,
  format: "iife",
  outfile: "app.js",
  platform: "browser",
  define: {
    BUILD_ID: JSON.stringify(id),
    SLOKA_MARKDOWN: JSON.stringify(readFileSync(slokaMd, "utf8"))
  }
});
