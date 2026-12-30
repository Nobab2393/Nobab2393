import { build } from "esbuild";
import { fileURLToPath } from "node:url";
import path from "node:path";
const here = path.dirname(fileURLToPath(import.meta.url));
await build({
  entryPoints: [path.join(here, "entry.tsx")],
  outfile: path.join(here, "_bundle.cjs"),
  bundle: true,
  platform: "node",
  format: "cjs",
  target: "node20",
  jsx: "automatic",
  external: ["react", "react-dom", "@resvg/resvg-js", "sharp"],
  logLevel: "warning",
});
console.log("bundle ok");
