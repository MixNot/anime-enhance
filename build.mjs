import { build } from "esbuild";
import { mkdir, copyFile, readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.dirname(fileURLToPath(import.meta.url));
const output = process.env.ANIME_ENHANCE_OUTPUT
  ? path.resolve(process.env.ANIME_ENHANCE_OUTPUT)
  : path.resolve(root, "extension");
await mkdir(output, { recursive: true });
await writeFile(
  path.join(root, "src/weights.js"),
  "export default " +
    JSON.stringify(await readFile(path.join(root, "src/artcnn.glsl"), "utf8")) +
    ";",
);
await writeFile(
  path.join(root, "src/cu-weights.js"),
  "export default " +
    JSON.stringify(await readFile(path.join(root, "src/cunny.glsl"), "utf8")) +
    ";",
);
await build({
  entryPoints: [
    path.join(root, "src/content.js"),
    path.join(root, "src/popup.js"),
  ],
  loader: { ".glsl": "text" },
  outdir: output,
  bundle: true,
  minify: true,
  format: "iife",
  target: "chrome113",
  legalComments: "eof",
  metafile: true,
}).then(async (result) =>
  writeFile(
    path.join(root, "build-meta.json"),
    JSON.stringify(result.metafile, null, 2),
  ),
);
for (const file of [
  "manifest.json",
  "popup.html",
  "popup.css",
  "README.md",
  "CHANGELOG.md",
]) {
  await copyFile(path.join(root, file), path.join(output, file));
}
await mkdir(path.join(output, "icons"), { recursive: true });
for (const size of [16, 32, 48, 128])
  await copyFile(
    path.join(root, `icons/${size}.png`),
    path.join(output, `icons/${size}.png`),
  );
const license = await readFile(
  path.join(root, "node_modules/anime4k-webgpu-async/LICENSE.md"),
  "utf8",
);
await writeFile(
  path.join(output, "THIRD-PARTY-NOTICES.txt"),
  "Anime Enhance includes anime4k-webgpu-async 3.2.0.\nhttps://github.com/daika7ana/Anime4K-WebGPU-Async\nBased on Anime4K by bloc97.\nhttps://github.com/bloc97/Anime4K\n\n" +
    license +
    "\nArtCNN C4F16 (WebGPU port) https://github.com/Artoriuz/ArtCNN\n" +
    (await readFile("src/artcnn.glsl", "utf8")).split("//!DESC")[0] +
    (await readFile("ART-LICENSE", "utf8")) +
    "\nCuNNy-fast-DS (c) 2024 funnyplanter. LGPL-3.0-or-later.\n" +
    "https://github.com/funnyplanter/CuNNy/tree/906031bb00c15dd6a6bbbaa21c0eb0b724ca8437\n" +
    "WebGPU adaptation in Anime Enhance 1.1.0, 2026-12-13. Source and rebuild instructions:\n" +
    "https://github.com/MixNot/anime-enhance (src/cunny.js and src/cunny.glsl).\n" +
    "You may replace, modify and debug the library, including reverse engineering for debugging such changes.\n" +
    (await readFile("LGPL-3.0.txt", "utf8")) +
    "\n" +
    (await readFile("GPL-3.0.txt", "utf8")),
);
console.log(output);
