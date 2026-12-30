import type { Design } from "./rig";

// LOCKED character designs — same face, hair, clothes and colours in every scene.
export const HOST: Design = {
  id: "host", name: "রাজু (হোস্ট)", kind: "host",
  skin: "#d49a6a", skinSh: "#b0774a", hair: "#1c1626", hairSh: "#0d0a14",
  shirt: "#d8334b", shirtSh: "#a21f35", pants: "#2e4a8c", pantsSh: "#223669", shoe: "#f5f5f5",
  accent: "#ffd23f", accent2: "#ffffff", hairStyle: "quiff", shades: true, moustache: true, belly: 3,
};
export const APA: Design = {
  id: "apa", name: "নেত্রী আপা (কাল্পনিক চরিত্র)", kind: "apa",
  skin: "#e0aa82", skinSh: "#bd855d", hair: "#2a2030", hairSh: "#150f1b",
  shirt: "#c23b6e", shirtSh: "#962a53", pants: "#1fa58a", pantsSh: "#15796a", shoe: "#7a5232",
  accent: "#f3c845", accent2: "#d9d5df", hairStyle: "bob", glasses: true, belly: 4, shW: 24,
};
export const KARMI: Design = {
  id: "karmi", name: "কর্মী কমল", kind: "karmi",
  skin: "#9a6240", skinSh: "#744528", hair: "#17111a", hairSh: "#0a070c",
  shirt: "#5aa7e0", shirtSh: "#3d7fb4", pants: "#3c3c52", pantsSh: "#2a2a3b", shoe: "#4a3226",
  accent: "#ff8a1f", accent2: "#ffffff", hairStyle: "messy", shW: 23,
};
const ex = (id: string, o: Partial<Design>): Design => ({
  id, name: "জনগণ", kind: "extra",
  skin: "#c88e63", skinSh: "#a26d44", hair: "#1a1420", hairSh: "#0b080e",
  shirt: "#6fbf73", shirtSh: "#4a9650", pants: "#4b4b66", pantsSh: "#363650", shoe: "#3a2c28",
  accent: "#2d7dd2", accent2: "#ffffff", hairStyle: "messy", ...o,
});
export const EXTRAS: Design[] = [
  ex("e1", { shirt: "#f2a33c", shirtSh: "#c57d1f", hairStyle: "cap", accent: "#2d7dd2", skin: "#b57b52", skinSh: "#8f5b38", belly: 6 }),
  ex("e2", { shirt: "#8e6bd1", shirtSh: "#6a49a6", hairStyle: "topi", pants: "#e8e4d6", pantsSh: "#bfb9a3", skin: "#c18a60", skinSh: "#9a6a43" }),
  ex("e3", { shirt: "#3fb8af", shirtSh: "#2a8a82", hairStyle: "bald", skin: "#a8704a", skinSh: "#84512f", belly: 8, shW: 28 }),
  ex("e4", { shirt: "#e8576b", shirtSh: "#b83a4c", hairStyle: "messy", skin: "#d39a70", skinSh: "#ad7650", pants: "#2f3d5c", pantsSh: "#212c45" }),
  ex("e5", { shirt: "#e9d36a", shirtSh: "#bfa842", hairStyle: "bun", skin: "#cf9468", skinSh: "#a97047", pants: "#8e3b6e", pantsSh: "#6b2a52", shW: 23 }),
  ex("e6", { shirt: "#6aa4e9", shirtSh: "#4a80c0", hairStyle: "cap", accent: "#e0452e", skin: "#9d6a46", skinSh: "#774a2d" }),
];
export const MEDIC: Design = ex("medic", { shirt: "#f4f6fa", shirtSh: "#c3ccdb", pants: "#4e8a9a", pantsSh: "#3a6a77", hairStyle: "cap", accent: "#2aa198", shoe: "#ffffff", skin: "#c58b5f", skinSh: "#9f6a41" });
export const ALL_MAIN = [HOST, APA, KARMI];
