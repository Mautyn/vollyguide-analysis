import { cp, readFile, writeFile, readdir, unlink } from "node:fs/promises";

// Both GitHub Pages branch sources share one set of compiled assets.
const html = await readFile("dist/index.html", "utf8");
const assets = await readdir("dist/assets");
await cp("dist", "docs", { recursive: true });
await writeFile("docs/.nojekyll", "");
await writeFile("index.html", html.replaceAll('"./assets/', '"./docs/assets/'));
for (const name of await readdir("docs/assets")) {
  if (!assets.includes(name)) await unlink("docs/assets/" + name);
}
