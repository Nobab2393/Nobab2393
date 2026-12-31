import { Ctx, PI, clamp, lerp, sstep, hash, env, LIGHT } from './gfx';
import { drawChar, CharDef } from './rig';
import { Frame, LAY, Line, SfxEv } from './director';
import { drawRoom, drawChair, drawDesk, drawStool, drawItems, drawForeground } from './world';

export const W = 1080;
export const H = 1920;
const FONT = '"Hind Siliguri","Noto Sans Bengali","Nirmala UI","Vrinda",sans-serif';

export class Renderer {
  layer: HTMLCanvasElement;
  sil: HTMLCanvasElement;
  lctx: Ctx;
  sctx: Ctx;
  grain: HTMLCanvasElement | null = null;
  grainPat: CanvasPattern | null = null;
  prev: Record<string, { N: boolean; F: boolean; x: number }> = {};
  lastT = -1;
  constructor() {
    this.layer = env.makeCanvas(W, H);
    this.sil = env.makeCanvas(W, H);
    this.lctx = this.layer.getContext('2d') as Ctx;
    this.sctx = this.sil.getContext('2d') as Ctx;
    const g = env.makeCanvas(256, 256);
    const gc = g.getContext('2d') as Ctx;
    const id = gc.createImageData(256, 256);
    for (let i = 0; i < 256 * 256; i++) {
      const v = hash(i * 0.37) * 255;
      id.data[i * 4] = v; id.data[i * 4 + 1] = v; id.data[i * 4 + 2] = v; id.data[i * 4 + 3] = 255;
    }
    gc.putImageData(id, 0, 0);
    this.grain = g;
  }

  private camTransform(ctx: Ctx, f: Frame) {
    const c = f.cam;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.translate(W / 2 + c.sx, H / 2 + c.sy);
    ctx.scale(c.z, c.z);
    ctx.translate(-c.x, -c.y);
  }

  private castShadows(ctx: Ctx, f: Frame) {
    for (const ch of f.chars) {
      const st = ch.st, sk = ch.sk;
      const gy = st.y;
      const air = clamp(st.pose.dy / 200, 0, 1);
      // floor cast shadow: long strip falling away from the window (key light camera-left, high)
      ctx.save();
      ctx.fillStyle = `rgba(78,44,120,${0.26 * (1 - air * 0.7)})`;
      ctx.beginPath();
      for (const p of sk.shadow) {
        const a = sk.toWorld(p.a), b = sk.toWorld(p.b);
        const ha = Math.max(0, gy - a[1]), hb = Math.max(0, gy - b[1]);
        for (let i = 0; i <= 6; i++) {
          const u = i / 6;
          const h = lerp(ha, hb, u), x = lerp(a[0], b[0], u) + h * 0.62;
          const r = p.r * st.s;
          ctx.moveTo(x + r * 0.8, gy + 10 + h * 0.07);
          ctx.ellipse(x, gy + 10 + h * 0.07, r * 0.8, Math.max(4, r * 0.24), 0, 0, PI * 2);
        }
      }
      ctx.fill();
      ctx.restore();
      // soft wall shadow (clipped to the wall) when near the wall
      const dwall = gy - LAY.floorY;
      if (dwall < 190) {
        ctx.save();
        ctx.beginPath(); ctx.rect(-500, -400, 2400, LAY.floorY + 400 - 4); ctx.clip();
        ctx.fillStyle = 'rgba(110,70,140,0.12)';
        ctx.beginPath();
        for (const p of sk.shadow) {
          const a = sk.toWorld(p.a), b = sk.toWorld(p.b);
          const ox = 34 + dwall * 0.55, oy = 14 + dwall * 0.3;
          const r = p.r * st.s;
          for (let i = 0; i <= 5; i++) { const u = i / 5; const x = lerp(a[0], b[0], u) + ox, y = lerp(a[1], b[1], u) + oy; ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, PI * 2); }
        }
        ctx.fill();
        ctx.restore();
      }
      // contact shadows under each foot (darker when planted, fades when lifted)
      for (const side of ['N', 'F'] as const) {
        const a = sk.toWorld(sk.leg[side].a);
        const lift = Math.max(0, gy - (a[1] + 24 * st.s));
        const al = 0.42 * clamp(1 - lift / 46, 0, 1) * (1 - air);
        ctx.fillStyle = `rgba(50,24,86,${al})`;
        ctx.beginPath();
        ctx.ellipse(a[0] + 8 * st.dir * st.s, gy + 6, Math.max(2, 46 * st.s * (1 - lift / 160)), 9 * st.s, 0, 0, PI * 2);
        ctx.fill();
      }
    }
  }

  private charLayer(f: Frame, ch: Frame['chars'][number], main: Ctx) {
    const lc = this.lctx;
    lc.setTransform(1, 0, 0, 1, 0, 0);
    lc.clearRect(0, 0, W, H);
    this.camTransform(lc, f);
    drawChar(lc, ch.def, ch.st, ch.sk);
    // held items belong to the layer (same lighting)
    for (const it of f.items) {
      if (it.holder === ch.def.id) {
        const arm = ch.sk.arm[it.hand ?? 'N'];
        const w = ch.sk.toWorld(arm.w);
        const ang = (ch.st.dir > 0 ? 1 : -1) * (Math.PI / 2 - arm.a2) * (ch.st.dir > 0 ? 1 : -1);
        const hand = ch.sk.toWorld([arm.w[0] + Math.sin(arm.a2) * 26, arm.w[1] + Math.cos(arm.a2) * 26]);
        void w; void ang;
        drawItems(lc, it.kind, hand[0], hand[1] - 6, it.kind === 'paper' ? -0.2 * ch.st.dir : 0.2);
      }
    }
    // per-position lighting: nearer the window = brighter, sun band = warm, far corner / doorway = cool shadow, door backlight rim
    lc.save();
    lc.globalCompositeOperation = 'source-atop';
    const cx = ch.st.x;
    const g = lc.createLinearGradient(120, 0, 1180, 0);
    g.addColorStop(0, 'rgba(255,226,170,0.10)');
    g.addColorStop(0.5, 'rgba(120,90,170,0.06)');
    g.addColorStop(1, 'rgba(90,70,160,0.20)');
    lc.fillStyle = g;
    lc.fillRect(-600, -400, 2600, 2600);
    const sx = f.t * 0.6;
    if (cx > 440 + sx && cx < 820 + sx) {
      lc.fillStyle = 'rgba(255,230,160,0.14)';
      lc.fillRect(440 + sx, 0, 380, 2400);
    }
    const open = clamp(Math.sin((f.world.door * PI) / 180), 0, 1);
    if (cx > 980 && open > 0.1) {
      const rg = lc.createLinearGradient(1330, 0, 1000, 0);
      rg.addColorStop(0, `rgba(255,244,210,${0.34 * open})`);
      rg.addColorStop(1, 'rgba(255,244,210,0)');
      lc.fillStyle = rg;
      lc.fillRect(900, 0, 500, 2400);
    }
    lc.restore();
    // silhouette outline (thick on the outside, thin inside) — dark tinted, never pure black
    const sc = this.sctx;
    sc.setTransform(1, 0, 0, 1, 0, 0);
    sc.globalCompositeOperation = 'source-over';
    sc.clearRect(0, 0, W, H);
    sc.drawImage(this.layer, 0, 0);
    sc.globalCompositeOperation = 'source-in';
    sc.fillStyle = '#2a1238';
    sc.fillRect(0, 0, W, H);
    sc.globalCompositeOperation = 'source-over';
    main.save();
    main.setTransform(1, 0, 0, 1, 0, 0);
    const r = 3.4;
    for (let i = 0; i < 6; i++) {
      const a = (i * PI) / 3 + 0.3;
      main.drawImage(this.sil, Math.cos(a) * r, Math.sin(a) * r);
    }
    main.drawImage(this.layer, 0, 0);
    main.restore();
  }

  render(ctx: Ctx, f: Frame, o: { subs?: boolean; sheet?: boolean } = {}): SfxEv[] {
    const t = f.t;
    const ws = f.world;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#2a1a3a';
    ctx.fillRect(0, 0, W, H);
    this.camTransform(ctx, f);
    drawRoom(ctx, ws, t, f.cam.x);
    this.castShadows(ctx, f);
    drawChair(ctx, ws, t);
    drawDesk(ctx, ws, t);
    // book resting / flying
    for (const it of f.items) if (it.kind === 'book' && !it.holder) drawItems(ctx, 'book', it.x!, it.y!, it.rot!);
    const D = f.chars.find((c) => c.def.id === 'D');
    const P = f.chars.find((c) => c.def.id === 'P');
    if (D) this.charLayer(f, D, ctx);
    this.camTransform(ctx, f);
    drawStool(ctx, ws);
    if (P) this.charLayer(f, P, ctx);
    this.camTransform(ctx, f);
    // dust + speed lines for runners
    for (const ch of f.chars) this.motionFx(ctx, f, ch);
    // desk-hit impact burst
    if (Math.abs(ws.deskShake) > 0.55 || ws.boom > 0.3) {
      const hx = ws.boom > 0.3 ? 1210 : 520, hy = ws.boom > 0.3 ? 1100 : LAY.deskTop - 40;
      const k = ws.boom > 0.3 ? ws.boom : Math.abs(ws.deskShake);
      ctx.strokeStyle = `rgba(255,250,200,${clamp(k, 0, 1)})`;
      ctx.lineWidth = 7; ctx.lineCap = 'round';
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * PI * 2 + 0.2;
        ctx.beginPath(); ctx.moveTo(hx + Math.cos(a) * 46, hy + Math.sin(a) * 46); ctx.lineTo(hx + Math.cos(a) * (96 + 40 * k), hy + Math.sin(a) * (96 + 40 * k)); ctx.stroke();
      }
    }
    drawForeground(ctx, ws, t, f.cam.x);
    this.postFx(ctx, f);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (o.subs !== false) this.overlay(ctx, f);
    return this.stepEvents(f);
  }

  private motionFx(ctx: Ctx, f: Frame, ch: Frame['chars'][number]) {
    const k = f.t;
    const key = ch.def.id;
    const pv = this.prev[key];
    const vx = pv && this.lastT >= 0 && k > this.lastT ? Math.abs(ch.st.x - pv.x) / Math.max(1e-3, k - this.lastT) : 0;
    if (vx > 260 && ch.st.pose.dy < 30) {
      for (let i = 0; i < 6; i++) {
        const age = (k * 4.2 + i / 6) % 1;
        const x = ch.st.x - ch.st.dir * (age * 120 + 30), y = ch.st.y - age * 34;
        ctx.fillStyle = `rgba(226,205,170,${0.5 * (1 - age)})`;
        ctx.beginPath(); ctx.arc(x, y, 8 + age * 20, 0, PI * 2); ctx.fill();
      }
      ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 4; ctx.lineCap = 'round';
      for (let i = 0; i < 7; i++) {
        const yy = ch.st.y - 100 - i * 80 - ((k * 900 + i * 133) % 60), xx = ch.st.x - ch.st.dir * (160 + ((i * 71 + k * 1400) % 220));
        ctx.beginPath(); ctx.moveTo(xx, yy); ctx.lineTo(xx - ch.st.dir * 130, yy); ctx.stroke();
      }
    }
    if (ch.st.pose.sq > 0.07 && ch.st.pose.dy < 6) {
      for (let s = -1; s <= 1; s += 2) { ctx.fillStyle = 'rgba(226,205,170,0.5)'; ctx.beginPath(); ctx.ellipse(ch.st.x + s * 70, ch.st.y - 6, 40, 12, 0, 0, PI * 2); ctx.fill(); }
    }
  }

  private postFx(ctx: Ctx, f: Frame) {
    const t = f.t;
    // volumetric sun shafts + dust motes (same key light)
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const a = 0.05 + 0.02 * Math.sin(t * 0.9);
    ctx.fillStyle = `rgba(255,236,170,${a})`;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      const x0 = 120 + i * 90, x1 = 460 + i * 150;
      ctx.moveTo(x0, 600); ctx.lineTo(x0 + 70, 600); ctx.lineTo(x1 + 360, 1700); ctx.lineTo(x1 + 200, 1700); ctx.fill();
    }
    for (let i = 0; i < 38; i++) {
      const bx = 160 + hash(i * 1.7) * 700, by = 640 + hash(i * 3.3) * 900;
      const x = bx + Math.sin(t * 0.4 + i) * 22 + t * 4 % 40, y = by + Math.cos(t * 0.33 + i * 1.3) * 18 - ((t * 6 + i * 20) % 80);
      ctx.fillStyle = `rgba(255,246,210,${0.25 + 0.3 * hash(i * 9.1)})`;
      ctx.beginPath(); ctx.arc(x, y, 1.6 + hash(i) * 2, 0, PI * 2); ctx.fill();
    }
    // bloom around the window
    const g = ctx.createRadialGradient(235, 820, 20, 235, 820, 520);
    g.addColorStop(0, 'rgba(255,240,190,0.26)'); g.addColorStop(1, 'rgba(255,240,190,0)');
    ctx.fillStyle = g; ctx.fillRect(-400, 200, 1400, 1400);
    const open = clamp(Math.sin((f.world.door * PI) / 180), 0, 1);
    if (open > 0.05) {
      const g2 = ctx.createRadialGradient(1215, 1000, 20, 1215, 1000, 420);
      g2.addColorStop(0, `rgba(255,244,210,${0.22 * open})`); g2.addColorStop(1, 'rgba(255,244,210,0)');
      ctx.fillStyle = g2; ctx.fillRect(800, 500, 800, 1200);
    }
    ctx.restore();
    // screen-space finish: warm grade, vignette, grain, slam flash
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const v = ctx.createRadialGradient(W / 2, H / 2, 420, W / 2, H / 2, 1250);
    v.addColorStop(0, 'rgba(60,24,80,0)'); v.addColorStop(1, 'rgba(60,24,80,0.34)');
    ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
    if (this.grain) {
      ctx.save();
      ctx.globalAlpha = 0.045;
      ctx.globalCompositeOperation = 'overlay';
      const ox = Math.floor(hash(Math.floor(t * 24) * 1.3) * 256), oy = Math.floor(hash(Math.floor(t * 24) * 2.9) * 256);
      if (!this.grainPat) this.grainPat = ctx.createPattern(this.grain, 'repeat');
      if (this.grainPat) { ctx.translate(ox, oy); ctx.fillStyle = this.grainPat; ctx.fillRect(-256, -256, W + 256, H + 256); }
      ctx.restore();
    }
    if (f.world.boom > 0.05) { ctx.fillStyle = `rgba(255,255,255,${0.22 * f.world.boom})`; ctx.fillRect(0, 0, W, H); }
    void LIGHT;
  }

  private stepEvents(f: Frame): SfxEv[] {
    const ev: SfxEv[] = [];
    const back = f.t < this.lastT - 0.01 || this.lastT < 0 || f.t - this.lastT > 0.5;
    for (const ch of f.chars) {
      const key = ch.def.id;
      const pv = this.prev[key];
      const sk = ch.sk;
      const moving = pv && !back ? Math.abs(ch.st.x - pv.x) > 0.7 || false : false;
      if (pv && !back && moving) {
        if (!pv.N && sk.planted.N) ev.push({ t: f.t, name: 'step', vol: 0.5 });
        if (!pv.F && sk.planted.F) ev.push({ t: f.t, name: 'step', vol: 0.45 });
      }
      this.prev[key] = { N: sk.planted.N, F: sk.planted.F, x: ch.st.x };
    }
    this.lastT = f.t;
    return ev;
  }

  // ───────── subtitles + cards ─────────
  private overlay(ctx: Ctx, f: Frame) {
    const t = f.t;
    // title card
    const sc = f.scenario;
    const tin = clamp((2.8 - t) / 0.7, 0, 1) * clamp(t / 0.4, 0, 1);
    if (tin > 0) {
      ctx.save();
      ctx.globalAlpha = tin;
      ctx.font = `700 46px ${FONT}`;
      ctx.textAlign = 'center';
      this.stroked(ctx, sc.name, W / 2, 190, '#fff6d8', 9);
      ctx.restore();
    }
    const l = f.line;
    if (l) this.subtitle(ctx, l, t);
    if (f.world.endCard > 0) {
      ctx.save();
      ctx.fillStyle = `rgba(30,12,44,${0.62 * f.world.endCard})`;
      ctx.fillRect(0, 0, W, H);
      ctx.globalAlpha = f.world.endCard;
      ctx.font = `700 120px ${FONT}`;
      ctx.textAlign = 'center';
      this.stroked(ctx, 'সমাপ্ত', W / 2, 860, '#ffd83a', 16);
      ctx.font = `700 40px ${FONT}`;
      this.stroked(ctx, 'শুধু সাহেব ডাক্তার — বাকি সবই ভুলে যাওয়ার রোগ!', W / 2, 960, '#fff6d8', 8);
      ctx.restore();
    }
  }
  private stroked(ctx: Ctx, s: string, x: number, y: number, fill: string, lw: number) {
    ctx.lineJoin = 'round';
    ctx.lineWidth = lw;
    ctx.strokeStyle = '#1a0c24';
    ctx.strokeText(s, x, y);
    ctx.fillStyle = fill;
    ctx.fillText(s, x, y);
  }
  private subtitle(ctx: Ctx, l: Line, t: number) {
    const fade = clamp((t - l.t0) / 0.08, 0, 1) * clamp((l.t1 + 0.05 - t) / 0.12, 0, 1);
    ctx.save();
    ctx.globalAlpha = fade;
    const size = 58;
    ctx.font = `700 ${size}px ${FONT}`;
    ctx.textAlign = 'left';
    const maxW = 940;
    const words = l.text.split(/\s+/);
    // yellow key words
    const mark = new Array(l.text.length).fill(false);
    for (const k of l.key ?? []) {
      const i = l.text.indexOf(k);
      if (i >= 0) for (let j = i; j < i + k.length; j++) mark[j] = true;
    }
    const lines: { w: string; key: boolean }[][] = [[]];
    let cur = 0, pos = 0;
    const sp = ctx.measureText(' ').width;
    for (const w of words) {
      const idx = l.text.indexOf(w, pos);
      pos = idx + w.length;
      let m = 0;
      for (let j = idx; j < idx + w.length; j++) if (mark[j]) m++;
      const ww = ctx.measureText(w).width;
      if (cur + ww > maxW && lines[lines.length - 1].length) { lines.push([]); cur = 0; }
      lines[lines.length - 1].push({ w, key: m > w.length * 0.5 });
      cur += ww + sp;
    }
    const lh = size * 1.28;
    const baseY = 1690 - (lines.length - 1) * lh * 0.5;
    // speaker tag
    const tag = l.kind === 'vo' ? 'ন্যারেটর (VO)' : l.kind === 'off' ? 'বাইরে থেকে' : l.who === 'D' ? 'ডাক্তার' : 'রোগী';
    const tagC = l.kind === 'vo' ? '#9be7ff' : l.kind === 'off' ? '#c8c8d8' : l.who === 'D' ? '#8fd0ff' : '#ffb86b';
    ctx.font = `700 34px ${FONT}`;
    const tw = ctx.measureText(tag).width + 36;
    ctx.fillStyle = 'rgba(26,12,36,0.78)';
    const ty = baseY - size - 30;
    ctx.beginPath(); ctx.roundRect?.(W / 2 - tw / 2, ty - 30, tw, 46, 23); if (!ctx.roundRect) ctx.rect(W / 2 - tw / 2, ty - 30, tw, 46); ctx.fill();
    ctx.fillStyle = tagC; ctx.textAlign = 'center'; ctx.fillText(tag, W / 2, ty + 5);
    ctx.font = `700 ${size}px ${FONT}`;
    ctx.textAlign = 'left';
    lines.forEach((ln, li) => {
      const widths = ln.map((x) => ctx.measureText(x.w).width);
      const total = widths.reduce((a, b) => a + b, 0) + sp * (ln.length - 1);
      let x = W / 2 - total / 2;
      const y = baseY + li * lh;
      ln.forEach((wd, i) => {
        ctx.lineJoin = 'round'; ctx.lineWidth = 12; ctx.strokeStyle = '#1a0c24';
        ctx.strokeText(wd.w, x, y);
        ctx.fillStyle = wd.key ? '#ffd83a' : '#ffffff';
        ctx.fillText(wd.w, x, y);
        x += widths[i] + sp;
      });
    });
    ctx.restore();
  }
}
export type { CharDef };
void sstep;
