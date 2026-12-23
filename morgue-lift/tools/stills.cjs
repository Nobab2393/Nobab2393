const b = require("./_bundle.cjs");
const t = parseFloat(process.argv[2] || "0");
const subs = process.argv[3] !== "nosub";
b.framePNG(t, subs).then((buf) => process.stdout.write(buf));
