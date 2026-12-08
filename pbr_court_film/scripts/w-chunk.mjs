// render one frame range of the film, silent: node scripts/w-chunk.mjs out/part1.mp4 0 449 0.75 3
import path from "node:path";
import { bundle } from "./lib/bundle.mjs";
import { renderMedia, selectComposition } from "@remotion/renderer";
import { browserExecutable, chromiumOptions } from "./lib/chrome.mjs";
const [out, a, b, scale = "0.75", conc = "1"] = process.argv.slice(2);
const inputProps = { noAudio: true };
const serveUrl = await bundle({ entryPoint: path.resolve("src/sandboxes/weinsberg/index.tsx"), publicDir: path.resolve("public") });
const composition = await selectComposition({ serveUrl, id: "Weinsberg", browserExecutable, chromiumOptions, inputProps, timeoutInMilliseconds: 180000 });
let last = -1;
await renderMedia({ composition, serveUrl, codec: "h264", crf: 18, outputLocation: out, scale: Number(scale), concurrency: Number(conc),
  frameRange: [Number(a), Number(b)], inputProps, muted: true, browserExecutable, chromiumOptions, timeoutInMilliseconds: 600000,
  onProgress: ({ progress }) => { const p = Math.floor(progress * 10); if (p !== last) { last = p; console.log(`${out} ${(progress * 100).toFixed(0)}%`); } } });
console.log("done", out);
