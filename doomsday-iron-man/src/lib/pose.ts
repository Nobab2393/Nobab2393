import type { ActorState } from "@/components/Character";
import type { Cue, Kind, Line, Project } from "./anim";
import { clamp } from "./anim";

const DEF: ActorState = {
  emo: "none",
  look: "cam",
  head: "none",
  g: "none",
  gAmt: 0,
  side: "R",
  maskOn: true,
  maskAmt: 1,
  blink: 0,
  talk: 0,
  dx: 0,
  tornMask: false,
} as ActorState;

export function cueAt(cues: Cue[], kind: Kind, t: number): Cue[] {
  return cues.filter((c) => c.c === kind && c.t0 <= t);
}

export function actorState(
  project: Project, kind: Kind, t: number, speaking: Line | null,
): ActorState {
  const st: ActorState = { ...DEF };
  const mine = project.cues.filter((c) => c.c === kind && c.t0 <= t + 1e-6);

  // emo / look / side / dx: শেষ cue জেতে
  for (const c of mine) {
    if (c.emo) st.emo = c.emo;
    if (c.look) st.look = c.look;
    if (c.side) st.side = c.side;
    if (c.dx !== undefined) st.dx = c.dx;
  }
  // head: রেঞ্জ থাকলে ভেতরে, নাহলে পরের head-cue পর্যন্ত
  const heads = mine.filter((c) => c.head);
  if (heads.length) {
    const last = heads[heads.length - 1];
    const inside = last.t1 !== undefined
      ? t >= last.t0 - 1e-6 && t <= last.t1
      : t >= last.t0;
    if (inside) st.head = last.head!;
  }
  // gesture: ভেতরে থাকলে ramp-in / ramp-out
  const gs = mine.filter((c) => c.g && c.g !== "none" && (c.t1 === undefined || t <= c.t1));
  if (gs.length) {
    const g = gs[gs.length - 1];
    const lin = clamp((t - g.t0) / 0.28);
    // easeOutBack — অ্যান্টিসিপেশন + ওভারশুট snap
    const back = 1 + 1.9 * Math.pow(lin - 1, 3) + 0.9 * Math.pow(lin - 1, 2);
    const tout = g.t1 ? 1 - clamp((t - (g.t1 - 0.3)) / 0.3) : 1;
    st.g = g.g!;
    st.gAmt = Math.min(back, tout);
  }
  // blink: cue-র ০.১৪ s + মাঝে মাঝে নিজে থেকে
  let blink = 0;
  for (const c of mine) {
    if (c.blink) blink = Math.max(blink, 1 - Math.abs(t - (c.t0 + 0.07)) / 0.09);
  }
  const auto = Math.sin(t * 0.7 + (kind.length % 5)) > 0.985 ? 0.8 : 0;
  st.blink = clamp(Math.max(blink, auto));

  // doom mask
  if (kind === "doom") {
    const m = project.maskOffAt;
    st.maskAmt = t < m ? 1 : t > m + 1.2 ? 0 : 1 - (t - m) / 1.2;
    st.maskOn = st.maskAmt > 0.5;
  } else {
    st.maskAmt = 0;
    st.maskOn = false;
  }
  st.tornMask = kind === "peter" && t > 22 && t < 30.5;

  if (speaking && speaking.who === kind) st.talk = 1;
  return st;
}

export function camAt(project: Project, t: number, shotIdx: number) {
  const shot = project.shots[shotIdx];
  const p = shot.t1 > shot.t0 ? clamp((t - shot.t0) / (shot.t1 - shot.t0)) : 0;
  return p;
}
