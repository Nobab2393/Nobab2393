import * as esbuild from "esbuild";
await esbuild.build({
  entryPoints: ["tools/entry.ts"],
  bundle: true,
  platform: "node",
  format: "cjs",
  outfile: "tools/_bundle.cjs",
  external: ["@napi-rs/canvas"],
  logLevel: "info",
});
console.log("bundle ok");
