// Locked character designs. Same face, hair, clothes, proportions and colours in every scene.
export interface CharDef {
  id: string;
  name: string;
  bn: string;
  role: string;
  b: {
    hipH: number; // relaxed pelvis height
    thigh: number;
    shin: number;
    torso: number;
    neck: number;
    hrx: number;
    hry: number;
    shW: number;
    hipW: number;
    upper: number;
    fore: number;
    hand: number;
    foot: number;
    armR: number;
    legR: number;
    belly: number;
    chin: number; // 0.4 pointy .. 1 round
  };
  c: {
    skin: string; skinSh: string; hair: string; hairSh: string; brow: string;
    top: string; topSh: string; top2: string;
    lower: string; lowerSh: string; lower2: string;
    shoe: string; shoeSh: string; iris: string; lip: string; tooth: string;
  };
  look: {
    hair: "messy" | "cap" | "slick" | "long" | "none";
    stash: "none" | "thin" | "bushy" | "handle";
    stubble: boolean;
    top: "tee" | "vest" | "shirt" | "kurta";
    lower: "jeans" | "lungi" | "skirt";
    eye: number;
    browW: number;
    bag: boolean;
    gamcha: boolean;
    backpack: boolean;
  };
  voice: { f0: number; fs: number; tts: number; rate: number };
  habit: { over: number; lid: number; smirk: number; asym: number };
}

export const RAKIB: CharDef = {
  id: "rakib",
  name: "Rakib",
  bn: "রাকিব",
  role: "ক্রেতা (The Customer)",
  b: { hipH: 286, thigh: 150, shin: 150, torso: 190, neck: 16, hrx: 92, hry: 100, shW: 150, hipW: 118, upper: 118, fore: 112, hand: 24, foot: 74, armR: 21, legR: 28, belly: 0, chin: 0.62 },
  c: {
    skin: "#e5a86f", skinSh: "#c9804d", hair: "#1c1a26", hairSh: "#0e0d15", brow: "#1c1a26",
    top: "#ff6a3c", topSh: "#d9461f", top2: "#fff1d6",
    lower: "#2f4f93", lowerSh: "#1f3770", lower2: "#7fa1e6",
    shoe: "#f4f1ea", shoeSh: "#c9c3b6", iris: "#3a2418", lip: "#c4594f", tooth: "#fffdf5",
  },
  look: { hair: "messy", stash: "none", stubble: false, top: "tee", lower: "jeans", eye: 1.12, browW: 1.1, bag: true, gamcha: false, backpack: false },
  voice: { f0: 150, fs: 1.0, tts: 1.05, rate: 1.25 },
  habit: { over: 1.18, lid: 0, smirk: 0.0, asym: 0.12 },
};

export const RAHIM: CharDef = {
  id: "rahim",
  name: "Rahim Mama",
  bn: "রহিম মামা",
  role: "১ম দোকানদার (Shopkeeper 1)",
  b: { hipH: 224, thigh: 120, shin: 120, torso: 198, neck: 12, hrx: 110, hry: 98, shW: 172, hipW: 168, upper: 106, fore: 100, hand: 27, foot: 72, armR: 27, legR: 31, belly: 58, chin: 0.95 },
  c: {
    skin: "#dd9c63", skinSh: "#bb7640", hair: "#bdbdc4", hairSh: "#8d8d98", brow: "#8d8d98",
    top: "#f7f3e8", topSh: "#d6cfbd", top2: "#e9e1cc",
    lower: "#2fa066", lowerSh: "#1f7a4b", lower2: "#a8e8c6",
    shoe: "#6b4a34", shoeSh: "#4a3022", iris: "#2d1c12", lip: "#b8574a", tooth: "#fffdf5",
  },
  look: { hair: "cap", stash: "bushy", stubble: false, top: "vest", lower: "lungi", eye: 0.9, browW: 1.2, bag: false, gamcha: false, backpack: false },
  voice: { f0: 105, fs: 0.92, tts: 0.8, rate: 1.1 },
  habit: { over: 1.25, lid: 0, smirk: 0, asym: 0.08 },
};

export const KARIM: CharDef = {
  id: "karim",
  name: "Karim Mama",
  bn: "করিম মামা",
  role: "২য় দোকানদার (Shopkeeper 2)",
  b: { hipH: 318, thigh: 168, shin: 168, torso: 208, neck: 22, hrx: 80, hry: 112, shW: 150, hipW: 104, upper: 128, fore: 122, hand: 23, foot: 76, armR: 18, legR: 20, belly: 0, chin: 0.5 },
  c: {
    skin: "#b87a4c", skinSh: "#955a33", hair: "#14110f", hairSh: "#060505", brow: "#14110f",
    top: "#2a8086", topSh: "#1b5c62", top2: "#d83a3a",
    lower: "#8d2b3c", lowerSh: "#651b2a", lower2: "#e5a7b0",
    shoe: "#3b2a22", shoeSh: "#241812", iris: "#1c120c", lip: "#c9302d", tooth: "#d65a4a",
  },
  look: { hair: "slick", stash: "handle", stubble: true, top: "shirt", lower: "lungi", eye: 0.95, browW: 1.3, bag: false, gamcha: true, backpack: false },
  voice: { f0: 82, fs: 0.82, tts: 0.6, rate: 0.95 },
  habit: { over: 0.6, lid: 0.16, smirk: 0.2, asym: 0.05 },
};

const extra = (id: string, name: string, over: Partial<CharDef["c"]>, look: Partial<CharDef["look"]>, b: Partial<CharDef["b"]> = {}, f0 = 130): CharDef => ({
  id,
  name,
  bn: name,
  role: "extra",
  b: { ...RAKIB.b, ...b },
  c: { ...RAKIB.c, ...over },
  look: { ...RAKIB.look, bag: false, ...look },
  voice: { f0, fs: 1, tts: 1, rate: 1.2 },
  habit: { over: 1, lid: 0, smirk: 0, asym: 0.1 },
});

export const AUNT = extra("aunt", "Aunt", { skin: "#d9a070", skinSh: "#b47a4a", hair: "#241513", hairSh: "#120a09", top: "#7a3fb0", topSh: "#56287f", lower: "#d94f8b", lowerSh: "#a8336a", top2: "#ffd36b", lower2: "#ffd36b" }, { hair: "long", top: "kurta", lower: "skirt", eye: 1.15 }, { hipH: 262, thigh: 138, shin: 138, torso: 180, hrx: 84, hry: 92, shW: 128, hipW: 120, upper: 108, fore: 102, armR: 17, legR: 24, chin: 0.6 }, 210);
export const STUDENT = extra("student", "Student", { top: "#f4f6ff", topSh: "#c3c9e6", lower: "#25396b", lowerSh: "#16224a", top2: "#e84a4a", shoe: "#222", shoeSh: "#111" }, { hair: "messy", top: "shirt", lower: "jeans", backpack: true }, { hipH: 232, thigh: 120, shin: 120, torso: 160, hrx: 82, hry: 88, shW: 120, hipW: 96, upper: 92, fore: 88, armR: 17, legR: 22 }, 240);
export const UNCLE = extra("uncle", "Uncle", { skin: "#c88c58", skinSh: "#a56b3b", hair: "#f0f0f0", hairSh: "#bcbcc4", top: "#8fd0e6", topSh: "#5faac6", lower: "#f3efe4", lowerSh: "#cfc8b4", top2: "#ffffff" }, { hair: "cap", stash: "thin", top: "kurta", lower: "skirt" }, { hipH: 270, thigh: 142, shin: 142, torso: 196, hrx: 90, hry: 98, belly: 24, chin: 0.8 }, 120);
export const PULLER = extra("puller", "Rickshaw puller", { skin: "#a8683c", skinSh: "#85492a", top: "#f2c13b", topSh: "#c99a1f", lower: "#3b6b4a", lowerSh: "#254634", top2: "#d62d2d" }, { hair: "slick", stash: "thin", top: "vest", lower: "jeans", gamcha: true }, { hipH: 280, thigh: 146, shin: 146, torso: 182, armR: 19, legR: 24 }, 125);
export const WIN_MAN = extra("winman", "Window uncle", { skin: "#d19b66", skinSh: "#b07845", hair: "#cfcfd6", hairSh: "#9a9aa6", top: "#6aa0d8" }, { hair: "slick", stash: "bushy", top: "shirt" }, {}, 110);

export const MAINS = [RAKIB, RAHIM, KARIM];
export const BY_ID: Record<string, CharDef> = Object.fromEntries([RAKIB, RAHIM, KARIM, AUNT, STUDENT, UNCLE, PULLER, WIN_MAN].map((c) => [c.id, c]));
