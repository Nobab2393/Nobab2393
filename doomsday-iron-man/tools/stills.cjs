const b = require("./_bundle.cjs");
const t = parseFloat(process.argv[2] || "0");
b.framePNG(t).then((buf) => process.stdout.write(buf));
