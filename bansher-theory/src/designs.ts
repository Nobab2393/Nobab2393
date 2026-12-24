// Locked character designs. These never change between scenes or episodes.

export type HairStyle = "spiky" | "slick" | "long" | "bun" | "cap";
export type TopStyle = "hoodie" | "suit" | "kurti" | "tee";

export interface Design {
  id: string;
  name: string;
  bnName: string;
  skin: string;
  skinShade: string;
  hair: string;
  hairShade: string;
  hairStyle: HairStyle;
  top: TopStyle;
  topColor: string;
  topShade: string;
  accent: string; // tie / scarf / pocket / lapel
  sleeve: "long" | "short";
  pants: string;
  pantsShade: string;
  shoes: string;
  shoeShade: string;
  glasses?: boolean;
  scarf?: string;
  outline: string;
  height: number; // overall scale multiplier (design locked)
  seed: number;
}

const OUT = "#1c1424";

export const BABLU: Design = {
  id: "bablu",
  name: "Bablu",
  bnName: "বাবলু (\"তুমি\")",
  skin: "#f2b98d",
  skinShade: "#d98f68",
  hair: "#2a2330",
  hairShade: "#14101a",
  hairStyle: "spiky",
  top: "hoodie",
  topColor: "#e5483f",
  topShade: "#b72f2f",
  accent: "#fff4e0",
  sleeve: "long",
  pants: "#3b6fd0",
  pantsShade: "#2a4f9e",
  shoes: "#ffffff",
  shoeShade: "#c9c9d6",
  outline: OUT,
  height: 1,
  seed: 3,
};

export const HOST: Design = {
  id: "host",
  name: "Sir (Host)",
  bnName: "ডকুমেন্টারি স্যার",
  skin: "#e9a97c",
  skinShade: "#cc8660",
  hair: "#3a2a22",
  hairShade: "#1f1511",
  hairStyle: "slick",
  top: "suit",
  topColor: "#2b3b6b",
  topShade: "#1d2a4f",
  accent: "#d92b3a",
  sleeve: "long",
  pants: "#4a4f5e",
  pantsShade: "#363a47",
  shoes: "#6a3f25",
  shoeShade: "#4a2a17",
  glasses: true,
  outline: OUT,
  height: 1.04,
  seed: 11,
};

export const MITU: Design = {
  id: "mitu",
  name: "Mitu (Ex)",
  bnName: "মিতু (এক্স)",
  skin: "#f5c19b",
  skinShade: "#dd9a76",
  hair: "#1d1520",
  hairShade: "#0c070f",
  hairStyle: "long",
  top: "kurti",
  topColor: "#f2b705",
  topShade: "#c78d00",
  accent: "#e8548a",
  sleeve: "short",
  pants: "#7a3d8c",
  pantsShade: "#582a68",
  shoes: "#e8548a",
  shoeShade: "#b83a69",
  scarf: "#e8548a",
  outline: OUT,
  height: 0.97,
  seed: 21,
};

// Background crowd – same rig, different colours (they are extras, not leads)
const crowd = (
  id: string,
  hairStyle: HairStyle,
  top: TopStyle,
  topColor: string,
  topShade: string,
  hair: string,
  skin: string,
  skinShade: string,
  pants: string,
  seed: number,
  height = 1,
): Design => ({
  id,
  name: id,
  bnName: id,
  skin,
  skinShade,
  hair,
  hairShade: "#150f12",
  hairStyle,
  top,
  topColor,
  topShade,
  accent: "#ffffff",
  sleeve: "short",
  pants,
  pantsShade: "#2b2b3a",
  shoes: "#2f2f3a",
  shoeShade: "#1a1a22",
  outline: OUT,
  height,
  seed,
});

export const CROWD: Design[] = [
  crowd("c1", "bun", "tee", "#2fb5a3", "#1f8576", "#4a2b1b", "#d99a72", "#b87752", "#444a66", 31, 0.95),
  crowd("c2", "cap", "tee", "#f28c28", "#c46a12", "#222222", "#c98a62", "#a76a46", "#2d3447", 37, 1.02),
  crowd("c3", "long", "kurti", "#7d5cd6", "#5a3fa8", "#2b1a14", "#f0b48a", "#cf8f66", "#3a3a4a", 41, 0.92),
  crowd("c4", "spiky", "hoodie", "#4aa564", "#2f7c44", "#5b3a1f", "#e8a97d", "#c8845b", "#5a4a3a", 47, 1.06),
];

export const LEADS = [BABLU, HOST, MITU];
