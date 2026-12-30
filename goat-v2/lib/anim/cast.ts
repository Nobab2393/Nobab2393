import type { PersonSpec } from "./person";
import { rnd } from "./math";

/** Stylised cartoon cast — no realistic likeness. Colours are locked per character. */
export const IFAT: PersonSpec = {
  name: "ইফাত", skin: "#d9965f", skinShade: "#b97545", hair: "#1c1522", hairShade: "#0e0a12", hairStyle: "quiff",
  shirt: "#2f9bff", shirtShade: "#1f72d1", sleeves: "long", pants: "#2a2d5c", pantsShade: "#1b1d42", shoes: "#f6f6f6",
  sunglasses: true, chain: true, scale: 1, build: 1, asym: 0.5, tie: undefined,
};
export const MOTIUR: PersonSpec = {
  name: "মতিউর সাহেব", skin: "#e2aa7c", skinShade: "#c2865a", hair: "#6f6e7c", hairShade: "#4f4e5c", hairStyle: "side", brow: "#4f4e5c",
  shirt: "#f2e8cc", shirtShade: "#d3c49b", sleeves: "long", pants: "#3b3b4a", pantsShade: "#262633", shoes: "#2a1d1d",
  glasses: "round", tie: "#9b1d30", moustache: "#5a5966", scale: 1.02, build: 1.22, belly: 0.5, asym: -0.4, badge: true,
};
export const SELLER: PersonSpec = {
  name: "বিক্রেতা", skin: "#b07a4f", skinShade: "#8d5d38", hair: "#1a1a1a", hairShade: "#000", hairStyle: "cap", accent: "#e8e0d0",
  shirt: "#d9453b", shirtShade: "#a82f28", sleeves: "short", pants: "#3f8d5a", pantsShade: "#2b6b42", lower: "lungi", shoes: "#6b5a3a",
  moustache: "#1a1a1a", scale: 0.98, build: 1.12, belly: 0.2, asym: 0.3,
};
export const CHACHA: PersonSpec = {
  name: "চাচা", skin: "#bf8c5e", skinShade: "#9a6c42", hair: "#e9e9e9", hairShade: "#bbb", hairStyle: "tupi", accent: "#f4f2ea", brow: "#9b9b9b",
  shirt: "#e7e0c8", shirtShade: "#c4b98f", sleeves: "long", pants: "#d9d2b8", pantsShade: "#b4ab8a", shoes: "#5a4630",
  beard: "#f0efe8", scale: 0.95, build: 1.05, asym: 0.2,
};
export const KAKU: PersonSpec = {
  name: "চা-ওয়ালা কাকু", skin: "#a2704a", skinShade: "#7f5336", hair: "#2a2a2a", hairShade: "#111", hairStyle: "bald",
  shirt: "#7ab0d6", shirtShade: "#5589ad", sleeves: "short", pants: "#3f6e8c", pantsShade: "#2b5068", lower: "lungi", shoes: "#554433",
  apron: "#c9593a", moustache: "#2a2a2a", scale: 0.97, build: 1.15, belly: 0.3, asym: -0.2,
};
export const CONDUCTOR: PersonSpec = {
  name: "কন্ডাক্টর", skin: "#a87650", skinShade: "#855837", hair: "#1a1a1a", hairShade: "#000", hairStyle: "cap", accent: "#bfa95a",
  shirt: "#c0ac62", shirtShade: "#9b8845", sleeves: "short", pants: "#4a4a52", pantsShade: "#33333a", shoes: "#2a2a2a", moustache: "#1a1a1a",
  scale: 0.96, build: 0.95, badge: true, asym: 0.1,
};
export const PASSENGER: PersonSpec = {
  name: "যাত্রী", skin: "#c58a5c", skinShade: "#a06a40", hair: "#2a1f1a", hairShade: "#150f0c", hairStyle: "short",
  shirt: "#1fb5a0", shirtShade: "#138a79", sleeves: "short", pants: "#505a78", pantsShade: "#363f58", shoes: "#e8e8e8", scale: 0.96, asym: 0.4,
};
export const COLLEAGUE_F: PersonSpec = {
  name: "সহকর্মী (নারী)", skin: "#d9a07a", skinShade: "#b97f58", hair: "#241a1a", hairShade: "#120c0c", hairStyle: "hijab", accent: "#8a5ac8",
  shirt: "#e8a2c3", shirtShade: "#c4779c", sleeves: "long", pants: "#3a3a52", pantsShade: "#25253a", shoes: "#2a2a2a", scale: 0.93, build: 0.9, asym: 0.2,
};
export const COLLEAGUE_M: PersonSpec = {
  name: "সহকর্মী (পুরুষ)", skin: "#c99468", skinShade: "#a67249", hair: "#1c1c1c", hairShade: "#000", hairStyle: "short",
  shirt: "#9fc7e8", shirtShade: "#76a1c4", sleeves: "short", pants: "#4b4b5c", pantsShade: "#32323f", shoes: "#2a2020", glasses: "rect", tie: "#456", scale: 1, asym: -0.2,
};
export const INVESTIGATOR: PersonSpec = {
  name: "তদন্ত কর্মকর্তা", skin: "#e0b08a", skinShade: "#bc8c64", hair: "#2b2b36", hairShade: "#14141c", hairStyle: "side",
  shirt: "#f6f6f6", shirtShade: "#d0d0d8", sleeves: "long", pants: "#2e3b34", pantsShade: "#1d2822", shoes: "#1e1a1a",
  glasses: "rect", tie: "#2f4b86", vest: "#3f5a4a", scale: 1, build: 0.95, asym: 0.1,
};
export const DADI: PersonSpec = {
  name: "দাদি", skin: "#caa17c", skinShade: "#a98059", hair: "#f1f1f1", hairShade: "#c8c8d0", hairStyle: "bun", brow: "#a0a0a8",
  shirt: "#c43c6b", shirtShade: "#97284d", sleeves: "long", pants: "#c43c6b", pantsShade: "#97284d", lower: "saree", shoes: "#7a5c3a", scale: 0.88, build: 0.95, asym: 0.1,
};
export const ANCHOR: PersonSpec = {
  name: "সংবাদ পাঠিকা", skin: "#dba884", skinShade: "#b98760", hair: "#1f1414", hairShade: "#0c0707", hairStyle: "long",
  shirt: "#d12f46", shirtShade: "#a11f33", sleeves: "long", pants: "#2c2c3a", pantsShade: "#1c1c28", shoes: "#111", scale: 0.97, build: 0.92, asym: 0.2,
};
export const KID_IFAT: PersonSpec = {
  name: "ছোট্ট ইফাত", skin: "#e0a06a", skinShade: "#bd7e4c", hair: "#1c1522", hairShade: "#0e0a12", hairStyle: "kid",
  shirt: "#ffcf3f", shirtShade: "#d9a51c", sleeves: "short", pants: "#3a6fd0", pantsShade: "#2a52a0", shoes: "#e9e9e9", scale: 0.5, headScale: 1.35, build: 0.9,
};
export const YOUNG_MOTIUR: PersonSpec = {
  ...MOTIUR, name: "মতিউর (পুরনো ছবি)", hair: "#222230", hairShade: "#0f0f18", brow: "#222230", moustache: "#222230", belly: 0.1, build: 1.05, scale: 1,
};

const SKINS: [string, string][] = [["#e0aa7c", "#bd855a"], ["#c58a5c", "#a06a40"], ["#a87650", "#855837"], ["#d9a07a", "#b97f58"], ["#8d5f3d", "#6c4529"]];
const SHIRTS: [string, string][] = [["#e86a5a", "#b84a3c"], ["#f2c94c", "#c79f2a"], ["#5ab3e8", "#3c8bbd"], ["#8fcf7a", "#68a655"], ["#b48ae0", "#8a62b8"], ["#f0f0f0", "#c9c9d2"], ["#ff9b54", "#cc6f2c"], ["#5f7fd8", "#4560ad"]];
const PANTS: [string, string][] = [["#35384d", "#222436"], ["#5a4a3a", "#3c3025"], ["#3f5a4a", "#2a3f33"], ["#6b6b78", "#4a4a56"], ["#2a2a2a", "#111"]];
const HAIRS: ("short" | "side" | "curly" | "tupi" | "cap" | "bald" | "hijab" | "long" | "quiff")[] = ["short", "side", "curly", "tupi", "cap", "short", "quiff", "hijab", "long", "bald"];

/** random but locked-per-seed extra / crowd member */
export function extra(seed: number): PersonSpec {
  const r = (n: number) => rnd(seed * 13.7 + n);
  const sk = SKINS[Math.floor(r(1) * SKINS.length)];
  const sh = SHIRTS[Math.floor(r(2) * SHIRTS.length)];
  const pa = PANTS[Math.floor(r(3) * PANTS.length)];
  const hs = HAIRS[Math.floor(r(4) * HAIRS.length)];
  const lungi = r(5) > 0.7;
  const hair = r(6) > 0.85 ? "#cfcfcf" : "#1d1713";
  return {
    name: "extra" + seed, skin: sk[0], skinShade: sk[1], hair, hairShade: "#0c0908", hairStyle: hs,
    accent: hs === "hijab" ? SHIRTS[Math.floor(r(7) * SHIRTS.length)][0] : hs === "tupi" ? "#f4f2ea" : hs === "cap" ? "#d7c9a6" : undefined,
    shirt: sh[0], shirtShade: sh[1], sleeves: r(8) > 0.5 ? "long" : "short", pants: pa[0], pantsShade: pa[1],
    lower: lungi ? "lungi" : "pants", shoes: "#2c2420", scale: 0.86 + r(9) * 0.2, build: 0.9 + r(10) * 0.3, belly: r(11) > 0.7 ? 0.3 : 0,
    moustache: r(12) > 0.65 && hs !== "hijab" && hs !== "long" ? "#1d1713" : undefined, asym: r(13) * 2 - 1,
    glasses: r(14) > 0.85 ? "round" : null,
  };
}
