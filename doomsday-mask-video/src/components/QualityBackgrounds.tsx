import type { BgId, Prop } from '../lib/anim';
import { clamp, ss } from '../lib/anim';
import { BrokenShield, Flashback, Ruins, SkyIncursion, SplitPanel, Throne, Citadel, WarMaul } from './LegacyScenery';
import { PropView } from './Backgrounds';

export function QualityBackground({ id, t }: { id: BgId; t: number; uid?: string }) {
  switch (id) {
    case 'ruins': return <Ruins t={t} tone="fire" />;
    case 'battle': return <Ruins t={t} tone={t < 31.4 ? 'fire' : t < 86 ? 'dim' : 'dark'} />;
    case 'compound': return <Citadel t={t} siren />;
    case 'city': return <Citadel t={t} siren={false} />;
    case 'timeline': return <SkyIncursion t={t} p={ss((t - 14) / 6)} mask={0.2} />;
    case 'incursion': return <SkyIncursion t={t} p={ss((t - 20) / 6)} red={t > 24 ? 1 : 0} />;
    case 'rip': return <SkyIncursion t={t} p={1} red={1} />;
    case 'flash': return <Flashback t={t} />;
    case 'darkhold': return <g><Flashback t={t} dark={1} /><rect width={1080} height={1920} fill="#130818" opacity={0.42} /></g>;
    case 'throne': return <Throne t={t} />;
    case 'warm': return <SplitPanel kind="warm" t={t} />;
    case 'crimson': return <SplitPanel kind="cold" t={t} />;
    default: return <Ruins t={t} tone="dark" />;
  }
}

export function QualityProp({ p, t }: { p: Prop; t: number }) {
  if (p.k === 'hammer') return <WarMaul x={p.x} y={p.y} rot={-18} s={p.s ?? 1} />;
  if (p.k === 'shield' || p.k === 'shieldHalves') {
    if (p.t0 !== undefined && t < p.t0) return null;
    if (p.t1 !== undefined && t > p.t1) return null;
    const appear = clamp((t - (p.t0 ?? 0)) / 0.4);
    const hit = p.k === 'shield' ? ss((t - 8.1) / 0.5) : 1;
    return <g transform={`translate(${p.x} ${p.y}) scale(${p.s ?? 1})`} opacity={appear}>
      <g transform={`translate(${-p.x} ${-p.y})`}><BrokenShield x={p.x} y={p.y} /></g>
      {hit > 0.05 && <g opacity={hit}><circle cx={0} cy={0} r={150 + hit * 120} fill="none" stroke="#fff4d6" strokeWidth={18 * (1 - hit)} /></g>}
    </g>;
  }
  return <PropView p={p} t={t} />;
}