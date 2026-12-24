export type Ctx = CanvasRenderingContext2D;
export type Ease = "lin" | "in" | "out" | "io" | "snap";
export type Key = [number, number, Ease?];
export type GaitMode = "walk" | "run" | "sneak" | "strut" | "sad" | "angry";
export type HandKind = "relax" | "open" | "palm" | "fist" | "point" | "pointcam" | "grip" | "claw" | "thumb";
export type PropKind = "none" | "brush" | "tray" | "wallet" | "spoon" | "cup" | "bill" | "phone" | "chili" | "plate" | "fork";
export interface V2 { x: number; y: number }
export interface Look {
  lx: number; ly: number; tint: string; tintAmt: number;
  shade: string; shadeAmt: number; ink: string;
  shadowCol: string; shadowK: number; contact: string;
}
export interface Viseme { open: number; wide: number; round: number; teeth: number; closed: number }
export interface Pose {
  x: number; y: number; air: number; face: number; yaw: number; back: number; hyaw: number;
  hipDrop: number; hipShift: number; lean: number; twist: number; headTilt: number; nod: number;
  squash: number; idle: number; fnx: number; fny: number; fnr: number; ffx: number; ffy: number; ffr: number;
  nA: number; nE: number; fA: number; fE: number;
  nhx: number; nhy: number; nhw: number; fhx: number; fhy: number; fhw: number;
  nhr: number; fhr: number; nhs: number; fhs: number; gw: number; gphase: number; gmode: GaitMode;
  nhk: HandKind; fhk: HandKind; nprop: PropKind; fprop: PropKind; seated: number; size: number;
}
export interface Design {
  id: string; name: string; bn: string; skin: string; hair: string; hairStyle: string;
  top: string; topColor: string; topAccent: string; bottom: string; bottomColor: string;
  shoe: string; eye: string; jaw: number; belly: number; scale: number; shoulder: number;
  asym: number; habit: string; female?: boolean; mustache?: boolean; glasses?: boolean;
  sandal?: boolean; chain?: boolean;
}