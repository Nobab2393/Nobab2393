import { CharDef, hash } from "./core";

export const NARRATOR: CharDef = {
  id: "rafi", name: "রাফি (ন্যারেটর)", seed: 1.3,
  skin: "#f2b98f", skinS: "#d98f66", hair: "#2a2233", hairS: "#15101c",
  top: "#1fb5a8", topS: "#118779", top2: "#f4f1e6",
  pants: "#3d5fb4", pantsS: "#2a4388", shoe: "#f4f1e6",
  hairStyle: "quiff", outfit: "hoodie", sleeves: "long", build: 1.0, browAsym: 0.6, smirkSide: 1, talkAmp: 1,
};
export const APA: CharDef = {
  id: "apa", name: "আপা (কাল্পনিক নেত্রী)", seed: 4.7,
  skin: "#eaa97f", skinS: "#c98058", hair: "#3b2a34", hairS: "#1f1519",
  top: "#2e3d96", topS: "#202b6f", top2: "#f0457a",
  pants: "#f0457a", pantsS: "#c02f5c", shoe: "#7a3b1d",
  hairStyle: "bun", outfit: "saree", sleeves: "short", lashes: true, flower: true, build: 1.04, browAsym: -0.3, smirkSide: -1, talkAmp: 0.9,
};
export const KORMI: CharDef = {
  id: "karim", name: "করিম (কর্মী)", seed: 8.2,
  skin: "#d89c6e", skinS: "#b5774d", hair: "#1c1620", hairS: "#0e0a12",
  top: "#b8322e", topS: "#8a2121", top2: "#ffd23f",
  pants: "#f1ede0", pantsS: "#cbc5ae", shoe: "#4a3226", scarf: "#ffd23f",
  hairStyle: "messy", outfit: "panjabi", sleeves: "long", moustache: true, build: 0.92, browAsym: -0.5, smirkSide: -1, talkAmp: 1.1,
};

const SHIRTS = ["#2f7fd1", "#7b4bd1", "#2fa36b", "#d1822f", "#c94b7a", "#5b6170", "#e0c13a", "#33a4b8"];
const PANTS = ["#2d3a5c", "#4a3a2e", "#5f5a50", "#33414d", "#6b2f3a", "#2f4d3a"];
const SKINS: [string, string][] = [["#e2a77c", "#bf8059"], ["#c98b62", "#a46840"], ["#f0bd96", "#d29470"], ["#b97c55", "#955d3a"]];
const HAIRS = ["#1b1620", "#2a1d1a", "#3a2a22", "#101010"];
export function mkExtra(seed: number, outfit: "shirt" | "tee" | "hoodie" = "shirt", styleOverride?: CharDef["hairStyle"]): CharDef {
  const r = (n: number) => hash(seed * 13.7 + n);
  const sk = SKINS[Math.floor(r(1) * SKINS.length)];
  const top = SHIRTS[Math.floor(r(2) * SHIRTS.length)];
  const styles: CharDef["hairStyle"][] = ["short", "bald", "cap", "turban", "messy", "short"];
  const hair = HAIRS[Math.floor(r(3) * HAIRS.length)];
  return {
    id: `x${seed}`, name: "extra", seed: seed * 1.37 + 0.5,
    skin: sk[0], skinS: sk[1], hair, hairS: "#0e0a10",
    top, topS: shadeLite(top), top2: SHIRTS[Math.floor(r(4) * SHIRTS.length)],
    pants: PANTS[Math.floor(r(5) * PANTS.length)], pantsS: "#1d2433", shoe: r(6) > 0.5 ? "#3a2b25" : "#e8e2d0",
    hairStyle: styleOverride ?? styles[Math.floor(r(7) * styles.length)], outfit, sleeves: r(8) > 0.5 ? "long" : "short",
    moustache: r(9) > 0.6, build: 0.9 + r(10) * 0.25, browAsym: r(11) - 0.5, smirkSide: r(12) > 0.5 ? 1 : -1, talkAmp: 1,
  };
}
function shadeLite(c: string) {
  const n = parseInt(c.slice(1), 16);
  const f = (v: number) => Math.round(v * 0.74).toString(16).padStart(2, "0");
  return `#${f((n >> 16) & 255)}${f((n >> 8) & 255)}${f(n & 255)}`;
}
