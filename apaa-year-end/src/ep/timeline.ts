/**
 * Script-time  <->  video-time warp.
 * The choreography is authored in "script time". Real Bangla voice clips are longer or
 * shorter than their authored slots, so each cue slot is stretched/squeezed to the actual
 * voice length and everything after it shifts. Pure piecewise-linear map.
 */
let anchors: [number, number][] = [[0, 0]];
let tail = 0;
let scriptTotal = 40;

export interface Slot {
  id: string;
  start: number;
  end: number;
}

export function rebuild(cues: Slot[], dur: Record<string, number>, total: number) {
  anchors = [[0, 0]];
  let off = 0;
  for (const c of cues) {
    const slot = c.end - c.start;
    const d = dur[c.id] ?? slot;
    anchors.push([c.start, c.start + off]);
    anchors.push([c.end, c.start + off + d]);
    off += d - slot;
  }
  tail = off;
  scriptTotal = total;
}

export function toVideo(ts: number) {
  if (ts <= 0) return ts;
  for (let i = 1; i < anchors.length; i++) {
    const [s1, v1] = anchors[i];
    if (ts <= s1) {
      const [s0, v0] = anchors[i - 1];
      if (s1 - s0 < 1e-6) return v1;
      return v0 + ((ts - s0) / (s1 - s0)) * (v1 - v0);
    }
  }
  return ts + tail;
}

export function toScript(tv: number) {
  if (tv <= 0) return tv;
  for (let i = 1; i < anchors.length; i++) {
    const [s1, v1] = anchors[i];
    if (tv <= v1) {
      const [s0, v0] = anchors[i - 1];
      if (v1 - v0 < 1e-6) return s1;
      return s0 + ((tv - v0) / (v1 - v0)) * (s1 - s0);
    }
  }
  return tv - tail;
}

export const total = () => scriptTotal + tail;
