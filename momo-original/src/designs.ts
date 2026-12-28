// Locked character designs (same face / hair / clothes / proportions in every scene)
export type HairStyle = 'messy' | 'chef' | 'bald' | 'bandana' | 'bun' | 'slick' | 'cap' | 'none';
export interface Design {
  id: string; name: string; bn: string; scale: number;
  skin: string; hair: string; shirt: string; collar: string; pants: string; shoe: string; accent: string;
  apron?: string; scarf?: string; vest?: string;
  hairStyle: HairStyle; hat?: string;
  headR: number; torsoLen: number; torsoW: number; belly: number;
  thigh: number; shin: number; upArm: number; foreArm: number; legW: number; armW: number; neck: number;
  mustache: 0 | 1 | 2; beard: boolean; brow: number; sleeve: 'short' | 'long' | 'none'; lungi?: boolean;
  asym: number; seed: number; pitch: number; voiceRate: number; eye: string; lipCol: string;
}
const base = {
  scale: 1, headR: 64, torsoLen: 140, torsoW: 36, belly: 0, thigh: 118, shin: 118, upArm: 80, foreArm: 78,
  legW: 20, armW: 15, neck: 8, mustache: 0 as const, beard: false, brow: 1, sleeve: 'short' as const,
  asym: 0.5, seed: 1, pitch: 1, voiceRate: 1, eye: '#231820', lipCol: '#b85a50', collar: '#ffffff', accent: '#ffffff',
};
export const CUSTOMER: Design = {
  ...base, id: 'customer', name: 'Rafiq (the customer)', bn: 'খদ্দের (রফিক)',
  skin: '#c98a5b', hair: '#1d1520', shirt: '#2f87e6', collar: '#f5f7ff', pants: '#3f4358', shoe: '#f4f1ea', accent: '#ffcf33',
  hairStyle: 'messy', headR: 64, torsoLen: 138, torsoW: 36, asym: 0.9, seed: 11, pitch: 1.05, voiceRate: 1.1, brow: 1.25,
};
export const SHOPKEEPER: Design = {
  ...base, id: 'shop', name: 'Momo-wala (the shopkeeper)', bn: 'মোমোওয়ালা',
  skin: '#e2a46f', hair: '#17121a', shirt: '#f0872b', collar: '#f0872b', pants: '#3b6b4f', shoe: '#8a5a3a', accent: '#d9362b',
  apron: '#f6f1e4', hairStyle: 'chef', hat: '#fbfbf6', headR: 68, torsoLen: 134, torsoW: 44, belly: 0.9, thigh: 112, shin: 112,
  mustache: 2, asym: 0.3, seed: 23, pitch: 0.82, voiceRate: 0.95, legW: 22, armW: 16, brow: 1.3,
};
export const GOON_A: Design = {
  ...base, id: 'goonA', name: 'Tall goon', bn: 'লম্বা ভাড়াটে', scale: 1.04,
  skin: '#b9774e', hair: '#141016', shirt: '#e3c233', collar: '#e3c233', pants: '#2d2d3a', shoe: '#444', accent: '#e23b3b',
  hairStyle: 'bandana', thigh: 124, shin: 124, torsoW: 30, headR: 60, asym: 0.7, seed: 31, pitch: 0.9, legW: 18, armW: 13, brow: 1.1,
};
export const GOON_B: Design = {
  ...base, id: 'goonB', name: 'Bald goon', bn: 'টেকো ভাড়াটে', scale: 0.94,
  skin: '#d29a6a', hair: '#201a20', shirt: '#4caf6d', collar: '#4caf6d', pants: '#8b5e3c', shoe: '#222', accent: '#e8e0d0',
  scarf: '#d63a3a', hairStyle: 'bald', headR: 68, torsoW: 46, belly: 0.5, mustache: 1, thigh: 108, shin: 108, legW: 22, asym: 0.4, seed: 47, pitch: 0.78, brow: 1.2,
};
export const GOON_C: Design = {
  ...base, id: 'goonC', name: 'Bearded goon', bn: 'দাড়িওয়ালা ভাড়াটে', scale: 1.0,
  skin: '#8d5a3b', hair: '#120e12', shirt: '#d9d9d9', collar: '#d9d9d9', pants: '#2b4d3a', shoe: '#3a2a20', accent: '#222222',
  vest: '#2a2630', hairStyle: 'bun', beard: true, torsoW: 42, sleeve: 'none', asym: 0.6, seed: 59, pitch: 0.7, armW: 17, brow: 1.4,
};
export const WOMAN: Design = {
  ...base, id: 'woman', name: 'Woman', bn: 'মেয়েটি',
  skin: '#d9a07a', hair: '#120c14', shirt: '#d94f8c', collar: '#d94f8c', pants: '#5a3a7a', shoe: '#222', accent: '#ffcf33',
  hairStyle: 'none', asym: 0.6, seed: 71, pitch: 1.3, lipCol: '#c23a5a', brow: 0.9,
};
export const CAST = [CUSTOMER, SHOPKEEPER, GOON_A, GOON_B, GOON_C];

const SKINS = ['#c98a5b', '#e0a878', '#b9774e', '#d29a6a', '#8d5a3b', '#e6b48a'];
const SHIRTS = ['#e0525a', '#4aa3a2', '#8a6bd6', '#f2a33a', '#5aa05a', '#d86fa3', '#6f8fd8', '#c9c04a'];
const PANTS = ['#3c3c4c', '#5a4a3a', '#2f4a63', '#6a5a7a', '#4a5a4a'];
export function makeExtra(seed: number): Design {
  const r = (n: number) => { const x = Math.sin(seed * 12.9898 + n * 78.233) * 43758.5453; return x - Math.floor(x); };
  const pick = <T,>(a: T[], n: number) => a[Math.floor(r(n) * a.length) % a.length];
  const hs: HairStyle[] = ['messy', 'slick', 'bald', 'bun', 'cap', 'bandana'];
  const hairStyle = pick(hs, 5);
  return {
    ...base, id: 'extra' + seed, name: 'Extra ' + seed, bn: 'পথচারী', scale: 0.92 + r(1) * 0.16,
    skin: pick(SKINS, 2), hair: '#1b1519', shirt: pick(SHIRTS, 3), collar: '#f2f2f2', pants: pick(PANTS, 4), shoe: '#3a3a3a', accent: pick(SHIRTS, 6),
    hairStyle, hat: hairStyle === 'cap' ? pick(SHIRTS, 7) : undefined, headR: 58 + r(8) * 8, torsoW: 32 + r(9) * 12, belly: r(10) > 0.7 ? 0.5 : 0,
    thigh: 108 + r(11) * 14, shin: 108 + r(11) * 14, mustache: r(12) > 0.65 ? 1 : 0, beard: false, asym: r(13), seed, pitch: 0.8 + r(14) * 0.6, voiceRate: 1, brow: 1,
  } as Design;
}
