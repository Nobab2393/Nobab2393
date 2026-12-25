// Market shots: hook, build-up, dialogue, upload montage, ending.
import { Ctx, W, H, Cam, OUT, blob, box, celBox, clamp, easeOut, fract, grade, kf, limb, lerp, noise, poly, ramp, rrect, shade, spring, sstep, text, motes, layer } from "./core";
import { IFAT, VENDOR, CHACHA, PASSENGER, LADY, KAKU, Held, Pose, drawHuman, extraSpec, gait, idle, toLocal } from "./human";
import { drawGoat, goatGait } from "./goat";
import { GROUND, market, extra, phone, steam, bubble, gust, cow, bgGoat, crowdFace } from "./world";
import { E, D1, VH, V2, Shot, withCam, panel, ifatFace, goatFace, goatFace as gFace, bn, bnComma } from "./common";
import { TL } from "./script";
import { makeFace } from "./face";

export const shadesAt = (g: number) => {
  const b3 = TL.b3[0];
  if (g < b3 + 0.4) return 0;
  // look over the glasses, then push them UP into the hair so the face + lip-sync stay readable, slam back on at the pose
  if (g < D1.t1 + 0.3) return kf(g, [[b3 + 0.4, 0], [b3 + 0.85, 1], [D1.t0 - 0.45, 1], [D1.t0 - 0.05, -1.2], [D1.t1, -1.2], [D1.t1 + 0.25, 0]]);
  if (g < TL.o3[0] + 1.2) return 0;
  if (g < TL.o3[1] - 0.1) return kf(g, [[TL.o3[0] + 1.2, 0], [TL.o3[0] + 2.6, 1], [TL.o3[1] - 0.2, 1.7]]);
  return 2;
};
const hairD = (g: number, k = 1): [number, number] => [(Math.sin(g * 2.1) * 2 + gust(g) * 6) * k, Math.sin(g * 3.1) * 2 * k];
export const phoneHeld = (back = true, glow = "#cfe8ff"): Held => ({
  A: (ctx, _f, _s, th) => {
    ctx.rotate(-th * 0.3);
    phone(ctx, 56, 104, glow, back);
  },
});
const hipFist = { a: [0.7, -1.6] as [number, number], hand: "fist" as const };
export const goatHeadPos = (x: number, y: number, s: number, flip: number, nod = 0, st = 0): [number, number] => [x + flip * (176 + st * 30) * s, y + (-314 + nod * 30 - st * 20) * s];

function flash(ctx: Ctx, g: number, x: number, y: number, times: number[]) {
  for (const c of times) {
    const k = 1 - (g - c) / 0.16;
    if (k > 0 && k < 1) {
      ctx.save();
      ctx.globalAlpha = k;
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        ctx.lineTo(x + Math.cos(a) * 70 * (1 - k * 0.3), y + Math.sin(a) * 70);
        ctx.lineTo(x + Math.cos(a + 0.4) * 24, y + Math.sin(a + 0.4) * 24);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }
}

// ------------------------------------------------------------------ HOOK
export const shotHook: Shot = (ctx, t, g) => {
  const cam: Cam = { x: 10 + t * 5, y: 40, z: 1 + 0.1 * sstep(t / 3.2) };
  withCam(ctx, cam, g, () =>
    market(ctx, {
      g, cam, reactAt: 600, mood: "awe:6",
      action: () => {
        // vendor in the mid layer, cupped hand shout (silent gesture)
        extra(ctx, g, { seed: 11, spec: VENDOR, x: 150, y: 1470, s: 0.85, mode: "idle", lookAt: 600, mood: "greed:3" });
        const swing = spring((tt) => noise(tt * 0.9) * 0.25, g, 2.8, 0.15);
        drawGoat(ctx, { x: 640, y: GROUND, s: 1.7, flip: -1, tag: true, turn: 0, swing, tail: 0.1 }, goatFace(g), E, g);
        const p: Pose = { x: 890, y: GROUND + 6, s: 1.22, flip: -1, ...idle(g, 3), turn: 0.25, shades: 0, hairD: hairD(g), clothD: [Math.sin(g * 2) * 4, 0], lean: -0.05 } as Pose;
        p.A = { t: toLocal(IFAT, p, 760, 1015), hand: "grip" };
        p.B = hipFist;
        drawHuman(ctx, IFAT, p, ifatFace(g), E, g, phoneHeld(true));
        flash(ctx, g, 760, 960, [1.3, 2.1]);
      },
    })
  );
};

// ------------------------------------------------------------------ B1: filming + patting
export const shotB1: Shot = (ctx, t, g) => {
  const cam: Cam = { x: -40 + t * 7, y: 20, z: 1.05 };
  const gx = 330, gs = 1.35;
  const grass = sstep((g - (VH[2].t0 - 0.2)) / 0.7);
  const hit = TL.b1[0] + 3.0;
  const sh = g > hit ? Math.sin((g - hit) * 20) * 0.28 * Math.exp(-(g - hit) * 3.2) : 0;
  withCam(ctx, cam, g, () =>
    market(ctx, {
      g, cam, reactAt: 600,
      action: () => {
        // hay in front of the goat
        blob(ctx, 560, GROUND + 10, 70, 24, "#e7c45a", OUT, 5);
        for (let i = 0; i < 6; i++) limb(ctx, 520 + i * 14, GROUND, 530 + i * 12 + Math.sin(g + i) * 2, GROUND - 24, 4, "#f3d878", 1, 2);
        const swing = spring((tt) => kf(tt, [[hit - 0.01, 0], [hit, 0.5], [hit + 0.6, -0.2]]) + noise(tt) * 0.1, g, 3.4, 0.12);
        const gp = { x: gx, y: GROUND, s: gs, flip: 1, tag: true, nod: grass * 1.5 + (g > hit ? 0.2 : 0), turn: 0, tilt: sh, swing };
        drawGoat(ctx, gp, goatFace(g), E, g);
        const hp = goatHeadPos(gx, GROUND, gs, 1, gp.nod);
        const p: Pose = { x: 800, y: GROUND + 4, s: 1.3, flip: -1, ...idle(g, 3), turn: 0.55, shades: 0, hairD: hairD(g), clothD: [Math.sin(g * 2) * 4, 0] } as Pose;
        const pat = g > TL.b1[0] + 1.6 && g < hit ? Math.sin((g - TL.b1[0]) * 8) * 16 : 0;
        const recoil = ramp(g, hit, hit + 0.25) * (1 - ramp(g, hit + 0.6, hit + 1.2));
        const tx = lerp(hp[0] + 20, 760, recoil), ty = lerp(hp[1] - 40 + pat, 1010, recoil);
        p.A = { t: toLocal(IFAT, p, 650, 1075), hand: "grip" };
        p.B = g > TL.b1[0] + 1.4 ? { t: toLocal(IFAT, p, tx, ty), hand: recoil > 0.2 ? "open" : "relax" } : hipFist;
        p.lean = recoil * -0.12;
        const f = ifatFace(g);
        drawHuman(ctx, IFAT, p, f, E, g, phoneHeld(true));
        // comments float up out of the phone (they rise: UI, not physics)
        const msgs = ["ভাই কিংবদন্তি 🔥", "ছাগলটা সুন্দর", "😂😂😂", "রাজা! 👑"];
        for (let i = 0; i < 4; i++) {
          const ph = fract((g - TL.b1[0] - 0.4) * 0.38 + i * 0.25);
          if (g < TL.b1[0] + 0.4) break;
          bubble(ctx, 690 + Math.sin(ph * 5 + i * 2) * 40 - ph * 60, 930 - ph * 400, msgs[i], 290, "#ffffff", "#1c1428", 30, Math.sin(ph * Math.PI));
        }
        flash(ctx, g, 650, 1010, [TL.b1[0] + 0.7]);
      },
    })
  );
};

// ------------------------------------------------------------------ B2: handshake + calculator gag
export const shotB2: Shot = (ctx, t, g) => {
  const cam: Cam = { x: 20 - t * 8, y: 10, z: 1.0 };
  const b2 = TL.b2[0];
  withCam(ctx, cam, g, () =>
    market(ctx, {
      g, cam, reactAt: 640, crowd: 1.2, mood: "think:4",
      action: () => {
        // whispering buyers + photographer (behind main actors)
        extra(ctx, g, { seed: 41, x: 560, y: 1470, s: 0.78, mode: "gasp", lookAt: 780, mood: "suspicion:5" });
        extra(ctx, g, { seed: 42, x: 640, y: 1470, s: 0.78, mode: "gasp", lookAt: 780, mood: "confused:5" });
        const ph = extra(ctx, g, { seed: 43, x: 500, y: 1500, s: 0.85, mode: "phone", lookAt: 790, spec: PASSENGER, mood: "awe:5" });
        flash(ctx, g, ph.x + 40, 1180, [b2 + 1.2]);
        // goat – silent judge
        drawGoat(ctx, { x: 420, y: GROUND, s: 1.25, flip: -1, tag: true, turn: 0.2, swing: spring((tt) => noise(tt) * 0.2, g, 3, 0.2) }, goatFace(g), E, g);
        // handshake between vendor and Ifat
        const hs = g > b2 + 0.7 && g < b2 + 2.1 ? Math.sin((g - b2) * 13) * 14 : 0;
        const meet: [number, number] = [775, 1150 + hs];
        const vp: Pose = { x: 650, y: GROUND + 14, s: 1.2, flip: 1, ...idle(g, 11), turn: 0.45 } as Pose;
        vp.A = { t: toLocal(VENDOR, vp, meet[0] - 6, meet[1]), hand: "grip" };
        vp.lean = 0.05;
        drawHuman(ctx, VENDOR, vp, makeVendorFace(g), E, g);
        const ip: Pose = { x: 900, y: GROUND + 14, s: 1.25, flip: -1, ...idle(g, 3), turn: 0.45, shades: 0, hairD: hairD(g), clothD: [Math.sin(g * 2) * 4, 0] } as Pose;
        ip.A = { t: toLocal(IFAT, ip, meet[0] + 6, meet[1]), hand: "grip" };
        ip.B = hipFist;
        drawHuman(ctx, IFAT, ip, ifatFace(g), E, g);
        // chacha with calculator + patched umbrella
        const c0 = 0.0, c1 = 1.9, c2 = 2.7;
        const cp: Pose = { x: 130, y: GROUND + 40, s: 1.2, flip: 1, ...idle(g, 14), turn: 0.4 } as Pose;
        const look = g < b2 + c1 ? 0 : g < b2 + c2 ? 0 : 1;
        cp.A = { a: [0.9 + Math.sin(g * 14) * 0.04, 1.8], hand: "point" };
        cp.B = { a: [0.15, 1.2], hand: "relax" };
        cp.nod = lerp(-0.3, 1, look * sstep((g - b2 - c2) / 0.4));
        cp.tilt = look * 0.12;
        const held: Held = {
          A: (c) => {
            c.translate(8, -30);
            box(c, -26, -44, 52, 70, "#33384a", 6, OUT, 4);
            box(c, -20, -38, 40, 16, "#b9e5a8", 3, OUT, 3);
            for (let i = 0; i < 9; i++) blob(c, -14 + (i % 3) * 14, -10 + Math.floor(i / 3) * 12, 4, 4, i === 8 ? "#e8453c" : "#cfd3de", null);
          },
          B: (c) => {
            c.save();
            c.rotate(0.12);
            limb(c, 0, 4, 0, 130, 10, "#2a2a38", 1, 3);
            poly(c, [[-4, 20], [-30, 130], [0, 150], [30, 130], [4, 20]], "#4a3f6a", OUT, 4);
            poly(c, [[-12, 70], [4, 60], [8, 96], [-8, 100]], "#b9564a", OUT, 2);
            c.restore();
          },
        };
        const cf = makeFace([[0, "think:6"], [b2 + 1.7, "worry:7+shock:3", 0.3], [b2 + 2.7, "sad:7+shame:3", 0.5]], { seed: 14 })(g);
        const sk = drawHuman(ctx, CHACHA, cp, cf, E, g, held);
        // calculator smoke: puffs rise, expand and fade
        if (g > b2 + 1.0 && g < b2 + 3.4) {
          for (let i = 0; i < 6; i++) {
            const ph = fract((g - b2) * 0.9 + i / 6);
            ctx.fillStyle = `rgba(90,90,100,${0.75 * (1 - ph)})`;
            blob(ctx, sk.head[0] + Math.sin(ph * 8 + i) * 26 + gust(g) * ph * 40, sk.head[1] - 100 - ph * 160, 18 + ph * 26, 16 + ph * 22, ctx.fillStyle as string, OUT, 3);
          }
        }
      },
    })
  );
};
function makeVendorFace(g: number) {
  return vendorFace(g);
}
const vendorFace = makeFace([[0, "greed:3"], [TL.b2[0] + 0.7, "joy:7+greed:3", 0.3], [TL.b2[0] + 2.4, "polite:6", 0.5]], { seed: 11, habit: { smirk: 0.1 } });

// ------------------------------------------------------------------ B3: dialogue 1 (lip sync)
export const shotB3: Shot = (ctx, t, g) => {
  const b3 = TL.b3[0];
  const push = sstep(t / 1.1);
  const cam: Cam = { x: -10, y: 120, z: 1 + 0.08 * push + 0.05 * sstep((g - D1.t0) / 3.4) };
  const king = sstep((g - D1.t1) / 0.35);
  withCam(ctx, cam, g, () =>
    market(ctx, {
      g, cam, reactAt: 540, crowd: 1,
      action: () => {
        // goat behind, slowly turns its head away on the last beat
        const away = sstep((g - D1.t1 - 0.5) / 1.0);
        drawGoat(ctx, { x: 890, y: GROUND - 40, s: 1.15, flip: -1, tag: true, turn: -away, nod: -0.2 * away, swing: spring((tt) => noise(tt * 1.3) * 0.2, g, 3, 0.2) }, goatFace(g), E, g);
        const lean = kf(g, [[b3, 0], [b3 + 0.9, 0.1], [D1.t1, 0.1], [D1.t1 + 0.35, -0.1]]);
        const p: Pose = { x: 520, y: GROUND + 230, s: 1.9 + 0.1 * push, flip: -1, ...idle(g, 3), turn: 0.12, shades: shadesAt(g), hairD: hairD(g, 1.4), clothD: [Math.sin(g * 2) * 5, 0], lean } as Pose;
        const talk = g > D1.t0 && g < D1.t1;
        const ph = (g - D1.t0) * 3.2;
        if (g < D1.t0) {
          p.A = { a: [0.3, 0.6], hand: "relax" };
          p.B = hipFist;
        } else if (talk) {
          // gestures land on the key words: point at the goat, then open palm for "twelve lakh"
          const pointing = g < D1.t0 + 1.5;
          p.A = pointing ? { a: [1.5 + Math.sin(ph * 3) * 0.08, 0.15], hand: "point" } : { a: [1.1, 1.3 + Math.sin(ph * 4) * 0.12], hand: "open" };
          p.B = g < D1.t0 + 1.6 ? hipFist : { a: [0.9 + Math.sin(ph * 3) * 0.1, 0.9], hand: "open" };
          p.nod = Math.sin(ph * 4) * 0.25;
          p.tilt = Math.sin(ph * 2) * 0.04;
        } else {
          // discount king pose: finger gun at camera, other fist on hip, chin up
          p.A = { a: [kf(g, [[D1.t1, 1.1], [D1.t1 + 0.4, 1.55]]), 0.15], hand: "point" };
          p.B = hipFist;
          p.tilt = -0.1 * king;
          p.hipDrop = 4 + 6 * king;
        }
        drawHuman(ctx, IFAT, p, ifatFace(g), E, g);
      },
    })
  );
};

// ------------------------------------------------------------------ B4: upload, likes, reaction panels, goat sigh
export const shotB4: Shot = (ctx, t, g) => {
  const b4 = TL.b4[0];
  const T0 = V2[0].t0 - 0.1;
  // backdrop: warm market blur band
  ctx.fillStyle = "#ffcf7a";
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "#ffbd57";
  ctx.fillRect(0, H * 0.5, W, H * 0.5);
  const upEnd = T0 + 4.4;
  if (g < upEnd) {
    // big phone: Ifat uploads
    const wob = Math.sin(g * 1.6) * 0.012;
    ctx.save();
    ctx.translate(W / 2, 980);
    ctx.rotate(wob);
    box(ctx, -300, -640, 600, 1180, "#1d1b2a", 70, OUT, 10);
    rrect(ctx, -270, -600, 540, 1100, 40);
    ctx.fillStyle = "#f6f7ff";
    ctx.fill();
    const prog = clamp((g - T0 - 0.3) / 1.8);
    text(ctx, "ভিডিও পোস্ট করুন", 0, -500, 44, "#1c1428", { stroke: "", weight: 800 });
    // video thumbnail
    box(ctx, -230, -430, 460, 330, "#ffd37a", 24, OUT, 5);
    drawGoat(ctx, { x: 40, y: -140, s: 0.52, flip: -1, tag: true, turn: 0, noShadow: true }, goatFace(g), E, g);
    box(ctx, -230, -60, 460, 26, "#d9dcee", 13, OUT, 3);
    box(ctx, -230, -60, 460 * prog, 26, "#35c46a", 13, OUT, 3);
    text(ctx, prog < 1 ? `আপলোড হচ্ছে… ${bn(Math.round(prog * 100))}%` : "পোস্ট হয়েছে ✓", 0, -10, 34, "#1c1428", { stroke: "", weight: 700 });
    // likes climb
    const likes = Math.floor(Math.pow(Math.max(0, g - T0 - 2.0), 2.2) * 900);
    if (g > T0 + 2.0) {
      text(ctx, `❤ ${bnComma(likes)}`, -110, 100, 56, "#e8453c", { stroke: "" });
      text(ctx, `💬 ${bnComma(likes / 7)}`, 140, 100, 50, "#2d6cdf", { stroke: "" });
      for (let i = 0; i < 4; i++) {
        const ph = fract((g - T0) * 0.8 + i * 0.25);
        text(ctx, "❤", -200 + i * 130 + Math.sin(ph * 9) * 20, 60 - ph * 220, 44, "#ff5b7a", { stroke: "" });
      }
    }
    // Ifat's thumb taps "post" at the start
    const tap = sstep((g - T0) / 0.3) * (1 - sstep((g - T0 - 0.55) / 0.25));
    blob(ctx, 120, 360 + (1 - tap) * 160, 54, 70, "#e2a46f", OUT, 6);
    ctx.restore();
  } else {
    const pa = clamp((g - upEnd) / 0.5);
    const sub = V2;
    const tt = g;
    const ph = 460;
    const reactions: { seed: number; mood: string; bg: string; spec: typeof PASSENGER; mode: "idle" | "laugh" | "calc"; label: string }[] = [
      { seed: 51, mood: "awe:8+joy:3", bg: "#7fd0ff", spec: PASSENGER, mode: "idle", label: "বাহ!" },
      { seed: 52, mood: "joy:9", bg: "#ffb3c8", spec: LADY, mode: "laugh", label: "হা হা হা" },
      { seed: 53, mood: "suspicion:8+think:4", bg: "#b6e3a0", spec: CHACHA, mode: "calc", label: "হিসাব মেলে না…" },
    ];
    const calcP = reactions[2];
    void calcP;
    const gR = Math.max(0, goatShot(g));
    reactions.forEach((r, i) => {
      const y = 80 + i * ph;
      const off = (1 - easeOut((g - upEnd - i * 0.22) / 0.5)) * W;
      if (g > goatStart() ) return;
      ctx.save();
      ctx.translate(i % 2 ? off : -off, 0);
      panel(ctx, 40, y, W - 80, ph - 30, () => {
        ctx.fillStyle = r.bg;
        ctx.fillRect(0, 0, W, 700);
        ctx.fillStyle = "rgba(255,255,255,0.35)";
        ctx.fillRect(0, 300, W, 200);
        const sp = r.spec;
        const sc = 1.05;
        const rootY = 205 + 406 * sc * sp.H;
        const face = crowdFaceMood(r.seed, r.mood)(tt);
        const pose: Pose = { x: 500, y: rootY, s: sc, flip: i === 1 ? -1 : 1, ...idle(tt, r.seed), turn: 0.15 } as Pose;
        if (r.mode === "laugh") {
          pose.lean = -0.1 + Math.sin(tt * 13) * 0.05;
          pose.hipDrop = 10 + Math.abs(Math.sin(tt * 13)) * 10;
          pose.A = { a: [0.9, 1.7], hand: "flat" };
          pose.B = { a: [0.6, 1.4], hand: "open" };
          pose.nod = Math.sin(tt * 13) * 0.4;
        } else if (r.mode === "calc") {
          // counting on fingers: fingers tick up
          pose.A = { a: [1.0 + Math.sin(tt * 6) * 0.05, 1.6], hand: "open" };
          pose.B = { a: [0.8, 1.5], hand: "point" };
          pose.tilt = 0.08;
        } else {
          pose.A = { a: [2.4 + Math.sin(tt * 7) * 0.2, 0.6], hand: "open" };
          pose.nod = Math.sin(tt * 5) * 0.2;
        }
        drawHuman(ctx, sp, pose, face, E, tt, undefined);
        bubble(ctx, 500 + (i % 2 ? -160 : 160), 70, r.label, 300, "#ffffff", "#1c1428", 40);
      });
      ctx.restore();
    });
    // goat sigh reaction on the last line
    const gs = goatStart();
    if (g >= gs) {
      const z = 1 + 0.12 * ramp(g, gs, TL.b4[1]);
      ctx.save();
      ctx.fillStyle = "#ffd98a";
      ctx.fillRect(0, 0, W, H);
      ctx.translate(W / 2, H / 2);
      ctx.scale(z, z);
      ctx.translate(-W / 2, -H / 2);
      ctx.fillStyle = "#f2b866";
      ctx.fillRect(0, 1250, W, 700);
      drawGoat(ctx, { x: 640, y: 1500, s: 2.2, flip: -1, tag: true, turn: 0, nod: sstep((g - gs - 0.6) / 0.5) * 0.15, swing: spring((tt) => Math.sin(tt * 1.5) * 0.1, g, 3, 0.2) }, goatFace(g), E, g);
      // sigh puff
      const sg = fract((g - gs) * 0.7);
      ctx.fillStyle = `rgba(255,255,255,${0.7 * (1 - sg)})`;
      blob(ctx, 440 - sg * 140, 1080 + sg * 20, 30 + sg * 40, 22 + sg * 24, ctx.fillStyle as string, null);
      ctx.restore();
    }
    void sub;
    void gR;
    void pa;
  }
  void b4;
};
const goatStart = () => V2[4].t1 - 0.1;
const goatShot = (g: number) => g - goatStart();
const mcache = new Map<string, (t: number) => ReturnType<typeof ifatFace>>();
function crowdFaceMood(seed: number, mood: string) {
  const k = seed + mood;
  let f = mcache.get(k);
  if (!f) {
    f = makeFace([[0, "polite:2"], [V2[2].t0, mood, 0.4]], { seed });
    mcache.set(k, f);
  }
  return f;
}

// ------------------------------------------------------------------ ENDING (loop trap)
export const shotEnd: Shot = (ctx, t, g) => {
  const e0 = TL.e1[0];
  const zoom = sstep((g - TL.e1[1]) / (TL.e2[1] - TL.e1[1]));
  const cam: Cam = { x: lerp(10, -160, zoom), y: lerp(40, 20, zoom), z: lerp(1.1, 1.0, 0) + zoom * 0.95 };
  const shades = sstep((g - (TL.e1[1] + 0.7)) / 0.5);
  withCam(ctx, cam, g, () =>
    market(ctx, {
      g, cam, crowd: 1.2, reactAt: 640, mood: "polite:3",
      action: () => {
        const cuffSwing = spring((tt) => Math.sin(tt * 2.2) * 0.1 + (tt > TL.e1[1] + 1.2 ? 0 : 0) + (Math.abs(tt - TL.e1[1] - 0.7) < 0.1 ? 0.5 : 0), g, 3.2, 0.1, 1.2);
        drawGoat(ctx, { x: 640, y: GROUND, s: 1.7, flip: -1, tag: false, cuffs: true, turn: 0, shades, swing: cuffSwing, tail: 0.1 }, goatFace(g), E, g);
      },
    })
  );
  void e0;
};
export { VENDOR, CHACHA, KAKU, extraSpec, gait, goatGait, bgGoat, cow, crowdFace, shade, celBox, grade, poly, motes, layer, steam, H, lerp };
