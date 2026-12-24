import { Ctx } from "./types";
import { buildTrack, TalkTrack } from "./lipsync";
import { clamp } from "./util";

export interface Segment {
  id: string;
  who: string;
  t0: number;
  t1: number;
  text: string;
  pitch: number;
}
export interface SfxEv { t: number; n: string; v?: number }
export interface MusicSec { t0: number; t1: number; kind: "drama" | "drone" | "groove" | "sad" }
export interface Program {
  id: string;
  title: string;
  duration: number;
  segments: Segment[];
  sfx: SfxEv[];
  music: MusicSec[];
  render: (c: Ctx, S: number, t: number) => void;
}
const strip = (s: string) => s.replace(/\*/g, "");
export function activeSeg(segs: Segment[], t: number) {
  return segs.find(s => t >= s.t0 && t <= s.t1);
}
export function at(seg: Segment, word: string) {
  const text = strip(seg.text);
  const clean = word.replace(/\*/g, "");
  const idx = Math.max(0, text.indexOf(clean));
  const chars = Math.max(1, Array.from(text).length);
  return seg.t0 + (seg.t1 - seg.t0) * clamp(idx / chars);
}
export function talkOf(segs: Segment[], who: string, exclude: string[] = []): TalkTrack[] {
  const skip = new Set(exclude);
  return segs.filter(s => s.who === who && !skip.has(s.id)).map(s => buildTrack(strip(s.text), s.t0, s.t1, s.id));
}
export function mv(t0: number, t1: number, x0: number, x1: number, a = 0.2, b = 0.2) {
  return [
    { t: t0, v: { x: x0, lean: a } },
    { t: t1, e: "lin" as const, v: { x: x1, lean: b } },
  ];
}
export function pulse(t: number, at: number, dur: number) {
  if (t < at || t > at + dur || dur <= 0) return 0;
  const u = clamp((t - at) / dur);
  return (1-u) * (1-u);
}