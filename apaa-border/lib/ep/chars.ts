// Locked character designs (same face, hair, clothes, proportions, colours in every scene).
import type { CharDef } from "./rig";
import { hash } from "./util";

export const HOST: CharDef = {
  id: "host", name: "ভাইরাল ভাই (Host)",
  skin: "#d49a62", skinSh: "#b07442", hair: "#1b1420", hairSh: "#0c0810",
  top: "#1fa8a2", topSh: "#13716f", trim: "#f2c14e", under: "#f6f4ee",
  bottom: "#2f3a5c", bottomSh: "#1d2540", shoe: "#ececf2",
  scale: 1, headS: 1.1, hairStyle: "quiff", outfit: "jacket", glasses: "shades", stubble: true,
  sleeve: "long", sw: 31, ww: 25, hw: 17, legR: 11, armR: 8.5, seed: 1, smirkSide: 1, browAsym: 0.45,
};

export const AAPA: CharDef = {
  id: "aapa", name: "আপা (Leader)",
  skin: "#e6b890", skinSh: "#c4906a", hair: "#2a2030", hairSh: "#150f1c",
  top: "#7c3fa6", topSh: "#552b78", trim: "#f0c040", under: "#d9485a",
  bottom: "#8a4cb4", bottomSh: "#5f3386", shoe: "#6b3b2a",
  scale: 0.96, headS: 1.05, hairStyle: "bob", outfit: "saree", glasses: "round", lash: true,
  sleeve: "short", sw: 27, ww: 23, hw: 20, legR: 10, armR: 7.6, seed: 2, smirkSide: -1, browAsym: 0,
};

export const WORKER: CharDef = {
  id: "worker", name: "কর্মী কালু (Party worker)",
  skin: "#bb7a4c", skinSh: "#965a34", hair: "#17111b", hairSh: "#08050b",
  top: "#8fd0e8", topSh: "#5ea6c4", trim: "#ffffff", under: "#ffffff",
  bottom: "#f4f1e8", bottomSh: "#cdc7b6", shoe: "#5a3f2a",
  scale: 0.98, headS: 1.06, hairStyle: "spiky", outfit: "panjabi", headband: "#e23d3d",
  sleeve: "long", sw: 28, ww: 24, hw: 17, legR: 10, armR: 7.8, seed: 3, smirkSide: -1, browAsym: 0.3,
};

const SKINS: Array<[string, string]> = [
  ["#d49a62", "#b07442"], ["#b9774a", "#965a34"], ["#e0ac7c", "#bc8658"], ["#a8683e", "#85502c"], ["#c98c58", "#a56d40"],
];
const SHIRTS: Array<[string, string]> = [
  ["#e8a33d", "#b9791e"], ["#5aa469", "#3a7a48"], ["#c8c4d8", "#9a96b2"], ["#d96a4e", "#a84a33"], ["#7a8fd6", "#5568a8"], ["#e8d36a", "#b8a23e"],
];
const LOWER: Array<[string, string]> = [
  ["#3b4663", "#262e45"], ["#6b4a35", "#4a3223"], ["#2f6a8c", "#1f4a64"], ["#4d4d55", "#33333a"],
];

/** background people: varied height, clothes, hair/headwear and expression habits */
export function extra(i: number, opts: Partial<CharDef> = {}): CharDef {
  const h = (k: number) => hash(i * 7.31 + k);
  const sk = SKINS[Math.floor(h(1) * SKINS.length)];
  const sh = SHIRTS[Math.floor(h(2) * SHIRTS.length)];
  const lo = LOWER[Math.floor(h(3) * LOWER.length)];
  const styles: CharDef["hairStyle"][] = ["cap", "bald", "wrap", "quiff", "spiky", "cap"];
  const style = styles[Math.floor(h(4) * styles.length)];
  const lungi = h(5) > 0.55;
  return {
    id: "extra" + i, name: "জনগণ #" + i,
    skin: sk[0], skinSh: sk[1], hair: "#1a141c", hairSh: "#0b080d",
    top: sh[0], topSh: sh[1], trim: "#f3efe4", under: "#f3efe4",
    bottom: lungi ? ["#3a6ea5", "#a5483a", "#4a8a5a", "#7a5aa8"][Math.floor(h(6) * 4)] : lo[0],
    bottomSh: lungi ? "#27456a" : lo[1], shoe: "#3b2b22",
    scale: 0.92 + h(7) * 0.2, headS: 1.02 + h(8) * 0.1, hairStyle: style,
    capColor: ["#2f6fb5", "#c44b3a", "#e0c34a", "#4a9a6a", "#f0f0f0"][Math.floor(h(9) * 5)],
    outfit: lungi ? "lungi" : "shirt", stache: h(10) > 0.5, sleeve: h(11) > 0.5 ? "long" : "short",
    sw: 27 + h(12) * 5, ww: 23 + h(13) * 4, hw: 16 + h(14) * 3, legR: 10 + h(15) * 1.5, armR: 7.6, seed: 10 + i,
    smirkSide: h(16) > 0.5 ? 1 : -1, browAsym: (h(17) - 0.5) * 0.8, ...opts,
  };
}

export const NURSE: CharDef = {
  ...extra(41),
  id: "nurse", name: "নার্স",
  top: "#eaf5f8", topSh: "#b9d3dc", trim: "#2aa5b0", under: "#eaf5f8", bottom: "#eaf5f8", bottomSh: "#b9d3dc",
  hairStyle: "bun", stache: false, lash: true, outfit: "gown", sleeve: "short", scale: 0.95, skin: "#dca77a", skinSh: "#b98456",
};

export const CHAI: CharDef = {
  ...extra(52),
  id: "chai", name: "চা-ওয়ালা", hairStyle: "wrap", capColor: "#f0f0f0", stache: true, outfit: "lungi", bottom: "#4a8a5a", bottomSh: "#2f5c3a",
  top: "#d96a4e", topSh: "#a84a33", sleeve: "short", scale: 1,
};

export function patient(i: number): CharDef {
  const colors: Array<[string, string]> = [["#f2b85a", "#c98a2a"], ["#a8d08d", "#74a054"], ["#f08aa0", "#bd5a73"]];
  const c = colors[i % 3];
  const styles: CharDef["hairStyle"][] = ["spiky", "quiff", "cap"];
  return {
    ...WORKER, id: "patient" + i, top: c[0], topSh: c[1], hairStyle: styles[i % 3], headband: i === 0 ? "#e23d3d" : undefined,
    skin: SKINS[(i + 1) % 5][0], skinSh: SKINS[(i + 1) % 5][1], seed: 20 + i, capColor: "#e23d3d", scale: 0.95 + i * 0.02,
    browAsym: (i - 1) * 0.3,
  };
}

export const SHEET_CHARS: CharDef[] = [HOST, AAPA, WORKER, extra(3, { name: "জনগণ (Crowd)", id: "crowd" })];
