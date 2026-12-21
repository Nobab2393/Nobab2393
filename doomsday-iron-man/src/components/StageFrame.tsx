import type { Line, Panel, Project } from "@/lib/anim";
import { clamp, lerp, smooth } from "@/lib/anim";
import Character from "./Character";
import { Bg, Prop } from "./Backgrounds";
import { actorState } from "@/lib/pose";
import { flashAt, hitEnergy, Motes, shakeAt, SpeedLines } from "@/lib/fx";
import { unwarp } from "@/lib/timeline";

const W = 1080, H = 1920;

export function lineAt(project: Project, t: number): Line | null {
  for (const l of project.lines) if (t >= l.t0 - 0.05 && t <= l.t1) return l;
  return null;
}

export function shotIndex(project: Project, t: number) {
  for (let i = 0; i < project.shots.length; i++) {
    const s = project.shots[i];
    if (t >= s.t0 - 1e-6 && t < s.t1) return i;
  }
  return project.shots.length - 1;
}

type Cam = { fx: number; fy: number; z: number };

function camParams(panel: Panel, t: number, shotT0: number, shotT1: number): Cam {
  const p = shotT1 > shotT0 ? clamp((t - shotT0) / (shotT1 - shotT0)) : 0;
  const e = smooth(p);
  const c = panel.cam;
  let fx = 540, fy = 960, z = 1;
  if (c) {
    fx = lerp(c.from.fx, c.to.fx, e);
    fy = lerp(c.from.fy, c.to.fy, e);
    z = lerp(c.from.z, c.to.z, e);
  }
  const f = c?.to.follow;
  if (f) {
    const a = panel.cast.find((x) => x.id === f.id);
    if (a) {
      const tx = a.x + f.lx * a.s;
      const ty = a.y + f.ly * a.s;
      const wgt = smooth(clamp((p - 0.1) / 0.9));
      fx = lerp(fx, tx, wgt);
      fy = lerp(fy, ty, wgt);
    }
  }
  return { fx, fy, z };
}

/**
 * ডেপথ-লেয়ার ট্রান্সফর্ম। d=1 → ক্যামেরার নিজের প্লেন, d<1 → দূরের (কম নড়ে),
 * d>1 → সামনের (বেশি নড়ে) — এতে পুশ/প্যানে প্যারালাক্স তৈরি হয়।
 */
function layerXform(panel: Panel, cam: Cam, d: number) {
  const r = panel.rect ?? { x: 0, y: 0, w: W, h: H };
  const cx = r.x + r.w / 2, cy = r.y + r.h / 2;
  const s = d < 1 ? Math.max(1.045, 1 + (cam.z - 1) * d) : 1 + (cam.z - 1) * d;
  const tx = cx + (cam.fx - cx) * d;
  const ty = cy + (cam.fy - cy) * d;
  return `translate(${cx} ${cy}) scale(${s}) translate(${-tx} ${-ty})`;
}

export default function StageFrame({ project, t: tRaw }: { project: Project; t: number }) {
  // ভিডিও-ঘড়ি → স্ক্রিপ্ট-ঘড়ি (VO-র জন্য টানা টাইমলাইন)
  const t = unwarp(tRaw);
  const si = shotIndex(project, t);
  const shot = project.shots[si];
  const line = lineAt(project, t);
  const sk = shakeAt(t);
  const fl = flashAt(t);
  const hit = hitEnergy(t);
  const speed = clamp((t - 87.9) / 1.6) * (t < 89.6 ? 1 : 0.4);

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="block h-full w-full" preserveAspectRatio="xMidYMid slice">
      <defs>
        <radialGradient id="vig" cx="50%" cy="46%" r="72%">
          <stop offset="55%" stopColor="#000" stopOpacity="0" />
          <stop offset="100%" stopColor="#000" stopOpacity="0.75" />
        </radialGradient>
        <linearGradient id="botFade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#05060a" stopOpacity="0" />
          <stop offset="100%" stopColor="#05060a" stopOpacity="0.92" />
        </linearGradient>
        {shot.panels.map((p, i) =>
          p.rect ? (
            <clipPath key={i} id={`clip${i}`}>
              <rect x={p.rect.x} y={p.rect.y} width={p.rect.w} height={p.rect.h} />
            </clipPath>
          ) : null
        )}
      </defs>

      <rect width={W} height={H} fill="#05060a" />

      <g transform={`translate(${540 + sk.x} ${960 + sk.y}) rotate(${sk.r}) scale(${1.035 + hit * 0.012}) translate(-540 -960)`}>
      {shot.panels.map((panel, i) => {
        const cam = camParams(panel, t, shot.t0, shot.t1);
        const xBg = layerXform(panel, cam, 0.34);
        const xMote = layerXform(panel, cam, 0.55);
        const xBack = layerXform(panel, cam, 0.78);
        const xCast = layerXform(panel, cam, 1);
        const xFront = layerXform(panel, cam, 1.13);
        return (
        <g key={i} clipPath={panel.rect ? `url(#clip${i})` : undefined}>
          <g transform={xBg}>
            <Bg kind={panel.bg} t={t} />
          </g>
          <g transform={xMote}>
            <Motes t={t} />
          </g>
          <g transform={xBack}>
            {(panel.props ?? []).filter((pr) => !pr.front).map((pr, j) => {
              const on = (pr.t0 === undefined || t >= pr.t0) && (pr.t1 === undefined || t <= pr.t1);
              if (!on) return null;
              const fade = clamp(Math.min(
                pr.t0 === undefined ? 1 : (t - pr.t0) / 0.35,
                pr.t1 === undefined ? 1 : (pr.t1 - t) / 0.35
              ));
              return (
                <g key={j} transform={`translate(${pr.x} ${pr.y}) scale(${pr.s})`} opacity={fade}>
                  <Prop k={pr.k} t={t} rot={pr.rot ?? 0} />
                </g>
              );
            })}
          </g>
          <g transform={xCast}>
            {panel.cast
              .slice()
              .sort((a, b) => a.s - b.s)
              .map((a) => {
                const st = actorState(project, a.id, t, line);
                const stPast = actorState(project, a.id, Math.max(0, t - 0.09), line);
                const sq = 1 + hit * 0.02;
                return (
                  <g key={a.id} transform={`translate(${a.x + st.dx} ${a.y}) scale(${a.s})`}>
                    <g transform={`scale(${sq} ${2 - sq})`}>
                      <Character kind={a.id} st={st} stPast={stPast} t={t} kneel={a.kneel} />
                    </g>
                  </g>
                );
              })}
          </g>
          <g transform={xFront}>
            {(panel.props ?? []).filter((pr) => pr.front).map((pr, j) => {
              const on = (pr.t0 === undefined || t >= pr.t0) && (pr.t1 === undefined || t <= pr.t1);
              if (!on) return null;
              const fade = clamp(Math.min(
                pr.t0 === undefined ? 1 : (t - pr.t0) / 0.35,
                pr.t1 === undefined ? 1 : (pr.t1 - t) / 0.35
              ));
              return (
                <g key={"f" + j} transform={`translate(${pr.x} ${pr.y}) scale(${pr.s})`} opacity={fade}>
                  <Prop k={pr.k} t={t} rot={pr.rot ?? 0} />
                </g>
              );
            })}
          </g>
        </g>
        );
      })}
      </g>

      {/* স্প্লিট-স্ক্রিনের মাঝের রেখা */}
      {shot.panels.length > 1 && <rect x={0} y={958} width={W} height={5} fill="#05060a" />}

      {speed > 0.02 && <SpeedLines t={t} cx={850} cy={1080} amt={speed} />}

      <rect width={W} height={H} fill="url(#vig)" pointerEvents="none" />
      <rect width={W} height={H} fill="#ffffff" opacity={fl} pointerEvents="none" />
      <rect x={0} y={H - 620} width={W} height={620} fill="url(#botFade)" opacity={0.55} pointerEvents="none" />
    </svg>
  );
}
