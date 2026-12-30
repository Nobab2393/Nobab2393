import { shadeOf } from "./math";

export interface Design {
  id: string;
  name: string;
  sc: number; // overall scale
  fat: number; // torso width multiplier
  skin: string;
  skinS: string;
  hair: string;
  hairS: string;
  brow: string;
  hairStyle: "quiff" | "bob" | "short" | "topi" | "bald" | "bun" | "cap" | "side";
  hairAccent?: string;
  top: string;
  topS: string;
  inner?: string;
  trim?: string;
  bottom: string;
  bottomS: string;
  shoe: string;
  outfit: "jacket" | "tee" | "saree" | "panjabi" | "shirt" | "coat";
  sleeve: "long" | "short";
  glasses?: "aviator" | "round" | null;
  beard?: "stubble" | "mustache" | null;
  lashes?: boolean;
  scarf?: string;
  capColor?: string;
}

export interface Mods {
  headBandage?: boolean;
  cast?: boolean; // near arm in plaster
  sling?: boolean;
  bandAid?: boolean;
  blackEye?: boolean;
  legCast?: boolean;
  bandageWrap?: number; // 0..1 host wrapping bandage round own head
}

function mk(o: Partial<Design> & { id: string; name: string; skin: string; hair: string; top: string; bottom: string }): Design {
  return {
    sc: 1,
    fat: 1,
    skinS: shadeOf(o.skin, 0.22),
    hairS: shadeOf(o.hair, 0.3),
    brow: o.hair,
    hairStyle: "short",
    topS: shadeOf(o.top, 0.3),
    bottomS: shadeOf(o.bottom, 0.3),
    shoe: "#2a2433",
    outfit: "tee",
    sleeve: "short",
    ...o,
  } as Design;
}

export const HOST = mk({
  id: "host",
  name: "রাজু • হোস্ট",
  skin: "#f1b48c",
  hair: "#1d1426",
  hairStyle: "quiff",
  top: "#c9283e",
  inner: "#f5f1e8",
  trim: "#f5f1e8",
  bottom: "#2d3452",
  shoe: "#f4f4f4",
  outfit: "jacket",
  sleeve: "long",
  glasses: "aviator",
  beard: "stubble",
});

export const APA = mk({
  id: "apa",
  name: "আপা • নেত্রী (ফিকশনাল)",
  skin: "#eab38f",
  hair: "#2c2432",
  hairStyle: "bob",
  hairAccent: "#e6e1ea",
  top: "#f4eedc",
  trim: "#2b6cb0",
  inner: "#f4eedc",
  bottom: "#f4eedc",
  shoe: "#7a4b32",
  outfit: "saree",
  sleeve: "short",
  glasses: "round",
  lashes: true,
  fat: 1.06,
});

export const WORKER = mk({
  id: "worker",
  name: "কর্মী • ভক্ত",
  skin: "#c98f63",
  hair: "#17110f",
  hairStyle: "short",
  top: "#4aa3cf",
  inner: "#f0eadb",
  trim: "#f0eadb",
  bottom: "#efe8d8",
  shoe: "#5a3a24",
  outfit: "panjabi",
  sleeve: "long",
  beard: "mustache",
  scarf: "#f08a24",
});

export const NURSE = mk({
  id: "nurse",
  name: "নার্স",
  skin: "#d9a07a",
  hair: "#241a2a",
  hairStyle: "bun",
  top: "#8fd3d0",
  bottom: "#8fd3d0",
  shoe: "#ffffff",
  outfit: "tee",
  lashes: true,
  fat: 0.96,
});

export const WARDBOY = mk({
  id: "wardboy",
  name: "ওয়ার্ডবয়",
  skin: "#b9805a",
  hair: "#16100d",
  hairStyle: "short",
  top: "#f4f6f8",
  inner: "#6aa7d8",
  bottom: "#3d5a80",
  outfit: "coat",
  sleeve: "long",
  beard: "mustache",
});

export const VENDOR = mk({
  id: "vendor",
  name: "মাছওয়ালা",
  skin: "#b57a52",
  hair: "#241912",
  hairStyle: "topi",
  capColor: "#f1ead6",
  top: "#e6e0cf",
  bottom: "#2f6b8f",
  outfit: "shirt",
  sleeve: "short",
  beard: "mustache",
  fat: 1.15,
});

export const CHAIWALA = mk({
  id: "chaiwala",
  name: "চাওয়ালা",
  skin: "#c28a5e",
  hair: "#1b1410",
  hairStyle: "short",
  top: "#d7a63a",
  bottom: "#3b3b52",
  outfit: "shirt",
  sleeve: "short",
  beard: "mustache",
});

export const PULLER = mk({
  id: "puller",
  name: "রিকশাওয়ালা",
  skin: "#b07650",
  hair: "#18120e",
  hairStyle: "cap",
  capColor: "#e8e2cf",
  top: "#6d9f5b",
  bottom: "#344a6b",
  outfit: "tee",
});

const crowdSkins = ["#f0b48e", "#c98f63", "#a8714b", "#dba578", "#8d5d3f"];
const crowdTops = ["#c0392b", "#2e86ab", "#e0a526", "#6a994e", "#7b5ea7", "#d9822b", "#3a7d7c", "#b5486a"];
const crowdBottoms = ["#34405e", "#4a3b2a", "#2b2b3a", "#ece5d3", "#3d5a40"];
const hairs = ["#17110f", "#241a14", "#2a2018", "#3a3a3a", "#111"];
const styles: Design["hairStyle"][] = ["short", "topi", "cap", "bald", "side", "short", "bun", "short"];

export function extra(i: number, opts?: Partial<Design>): Design {
  const female = i % 4 === 3;
  return mk({
    id: "extra" + i,
    name: "জনতা " + (i + 1),
    skin: crowdSkins[i % crowdSkins.length],
    hair: hairs[(i * 3) % hairs.length],
    hairStyle: female ? "bun" : styles[i % styles.length],
    capColor: ["#f1ead6", "#2e5a88", "#a33", "#e0b030"][i % 4],
    top: crowdTops[(i * 5) % crowdTops.length],
    bottom: crowdBottoms[(i * 2) % crowdBottoms.length],
    outfit: female ? "tee" : i % 3 === 0 ? "panjabi" : "shirt",
    sleeve: i % 2 ? "short" : "long",
    beard: !female && i % 3 !== 1 ? "mustache" : null,
    lashes: female,
    fat: 0.92 + (i % 4) * 0.07,
    sc: 0.94 + ((i * 7) % 5) * 0.03,
    ...opts,
  });
}

export const DESIGNS: Design[] = [HOST, APA, WORKER];
