import path from "node:path";
import { bundle } from "./lib/bundle.mjs";
import { renderMedia, selectComposition } from "@remotion/renderer";
import { browserExecutable, chromiumOptions } from "./lib/chrome.mjs";
const [out = "out/court_pbr.mp4", scale = "1", conc = "1"] = process.argv.slice(2);
const serveUrl = await bundle({ entryPoint: path.resolve("src/sandboxes/weinsberg/index.tsx"), publicDir: path.resolve("public") });
const composition = await selectComposition({ serveUrl, id: "Weinsberg", browserExecutable, chromiumOptions, timeoutInMilliseconds: 180000 });
let last = -1;
await renderMedia({ composition, serveUrl, codec: "h264", crf: 18, outputLocation: out, scale: Number(scale), concurrency: Number(conc),
  browserExecutable, chromiumOptions, timeoutInMilliseconds: 600000,
  onProgress: ({ progress }) => { const p = Math.floor(progress * 20); if (p !== last) { last = p; console.log(`${(progress * 100).toFixed(0)}%`); } } });
console.log("done", out);
