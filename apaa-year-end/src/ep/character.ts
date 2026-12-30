import * as THREE from "three";
import { G, mesh, glow } from "./toon";
import { Face, FaceParams, defaultFace, surf, RX, RY, RZ } from "./face";
import { Spring, clamp, solveTwoBone } from "./math";

export interface Design {
  name: string;
  scale: number;
  skin: number;
  lips: number;
  hair: number;
  iris: number;
  top: number;
  topDark: number;
  pants: number;
  shoes: number;
  sole: number;
  wide: number;
  belly: number;
  hairStyle: "swoop" | "curly";
  beanie?: number;
  roundGlasses?: number;
  sunglasses?: boolean;
  chain?: boolean;
}

export const TH = 0.45,
  SH = 0.43,
  ANK = 0.08,
  HIPX = 0.09,
  HIPY = -0.03,
  UA = 0.28,
  FA = 0.26;
export const STAND_Y = 0.962;

export interface HandTarget {
  p: THREE.Vector3; // chest frame
  q: THREE.Quaternion; // chest frame orientation
  f: number[]; // thumb,index,middle,ring,pinky curl 0..1
  pole: THREE.Vector3;
}
export interface FootTarget {
  p: THREE.Vector3; // world
  yaw: number;
  pitch: number;
  roll: number;
}
export const newHand = (s: number): HandTarget => ({
  p: new THREE.Vector3(s * 0.24, -0.26, 0.02),
  q: new THREE.Quaternion(),
  f: [0.3, 0.3, 0.3, 0.3, 0.3],
  pole: new THREE.Vector3(s * 0.5, -0.7, -0.5),
});
export const newFoot = (): FootTarget => ({ p: new THREE.Vector3(), yaw: 0, pitch: 0, roll: 0 });
export const copyHand = (a: HandTarget, b: HandTarget) => {
  a.p.copy(b.p);
  a.q.copy(b.q);
  a.pole.copy(b.pole);
  for (let i = 0; i < 5; i++) a.f[i] = b.f[i];
  return a;
};
export const lerpHand = (a: HandTarget, b: HandTarget, w: number) => {
  if (w <= 0) return a;
  a.p.lerp(b.p, w);
  a.q.slerp(b.q, w);
  a.pole.lerp(b.pole, w);
  for (let i = 0; i < 5; i++) a.f[i] += (b.f[i] - a.f[i]) * w;
  return a;
};

interface Fingers {
  thumb: [THREE.Group, THREE.Group];
  fingers: [THREE.Group, THREE.Group][];
}

const V = THREE.Vector3;
type V = THREE.Vector3;
const Q = THREE.Quaternion;
type Q = THREE.Quaternion;
const qx = new Q(),
  qa = new Q(),
  qb = new Q(),
  qc = new Q();
const AX = new V(1, 0, 0),
  AY = new V(0, 1, 0);

export class Character {
  root = new THREE.Group();
  pelvis = new THREE.Group();
  spineG = new THREE.Group();
  chest = new THREE.Group();
  neck = new THREE.Group();
  head = new THREE.Group();
  face: Face;
  thigh: THREE.Group[] = [];
  shin: THREE.Group[] = [];
  foot: THREE.Group[] = [];
  shoulder: THREE.Group[] = [];
  upper: THREE.Group[] = [];
  fore: THREE.Group[] = [];
  hand: THREE.Group[] = [];
  grip: THREE.Object3D[] = [];
  fing: Fingers[] = [];
  glasses?: THREE.Group;
  chainG?: THREE.Group;
  b: number;

  /* ---- per-frame inputs ---- */
  rootPos = new V();
  rootYaw = 0;
  pelvisY: number | null = null;
  pelvisUp = 0;
  pelvisOff = new V();
  pelvisRot = new V(); // pitch(x), yaw(y), roll(z)
  spineRot = new V();
  chestRot = new V();
  neckRot = new V();
  headRot = new V();
  chestScale = 1;
  shrug = [0, 0];
  feet: FootTarget[] = [newFoot(), newFoot()];
  hands: HandTarget[] = [newHand(1), newHand(-1)];
  faceP: FaceParams = defaultFace();
  gazeTarget: V | null = null;
  lookW = 0.6;
  /** resulting pelvis y (for choreography) */
  outPelvisY = STAND_Y;

  /* secondary motion */
  private locks: { piv: THREE.Group; sx: Spring; sz: Spring; rx: number; rz: number; amp: number }[] = [];
  private hood?: THREE.Mesh;
  private hoodSp = new Spring(60, 7);
  private chainSp = new Spring(50, 4);
  private headPrev = new V();
  private headVel = new V();
  private velSm = new V();
  private seeded = false;
  private tmpHead = new V();

  constructor(public d: Design) {
    const b = (this.b = d.wide);
    this.root.scale.setScalar(d.scale);
    this.root.add(this.pelvis);
    this.pelvis.add(mesh(G.sphere(0.155 * b, 0.115, 0.118, 22), d.pants, { outline: 1 }));
    // spine / chest
    this.spineG.position.set(0, 0.04, 0);
    this.pelvis.add(this.spineG);
    const abd = mesh(G.sphere(0.165 * b, 0.145, 0.118 * d.belly, 22), d.top);
    abd.position.set(0, 0.1, 0.0);
    this.spineG.add(abd);
    const pocket = mesh(G.box(0.17 * b, 0.07, 0.03, 0.014), d.topDark, { outline: 0.5 });
    pocket.position.set(0, 0.05, 0.113 * d.belly);
    pocket.rotation.x = -0.12;
    this.spineG.add(pocket);
    this.chest.position.set(0, 0.2, 0);
    this.spineG.add(this.chest);
    const rib = mesh(G.sphere(0.2 * b, 0.19, 0.128, 24), d.top);
    rib.position.set(0, 0.12, 0);
    this.chest.add(rib);
    const hood = mesh(G.sphere(0.115 * b, 0.085, 0.07, 16), d.topDark, { outline: 0.8 });
    hood.position.set(0, 0.3, -0.1);
    this.chest.add(hood);
    this.hood = hood;
    const collar = mesh(G.torus(0.07, 0.028, Math.PI * 2, 20), d.topDark, { outline: 0.7 });
    collar.rotation.x = Math.PI / 2 - 0.25;
    collar.position.set(0, 0.325, 0.012);
    this.chest.add(collar);
    for (const s of [1, -1]) {
      const str = mesh(G.limb(0.007, 0.007, 0.12, 6), 0xf2eee6, { outline: 0.4, cast: false });
      str.position.set(s * 0.035, 0.29, 0.1);
      str.rotation.x = -0.1;
      this.chest.add(str);
      const tip = mesh(G.sphere(0.01, 0.014, 0.01, 8), d.topDark, { outline: 0.4, cast: false });
      tip.position.set(s * 0.035, 0.168, 0.104);
      this.chest.add(tip);
    }
    // neck + head
    this.neck.position.set(0, 0.35, 0);
    this.chest.add(this.neck);
    const nk = mesh(G.limb(0.05, 0.054, 0.075, 12), d.skin, { outline: 0.8 });
    nk.position.set(0, 0.075, 0);
    this.neck.add(nk);
    this.head.position.set(0, 0.07, 0);
    this.neck.add(this.head);
    this.face = new Face({ skin: d.skin, lips: d.lips, brow: d.hair, iris: d.iris });
    this.face.group.position.set(0, 0.175, 0.012);
    this.head.add(this.face.group);
    this.buildHair();
    this.buildAccessories();
    // arms
    for (const s of [1, -1]) {
      const sh = new THREE.Group();
      sh.position.set(s * 0.2 * b, 0.27, 0);
      this.chest.add(sh);
      this.shoulder.push(sh);
      const ball = mesh(G.sphere(0.066, 0.066, 0.066, 14), d.top, { outline: 0.9 });
      sh.add(ball);
      const up = new THREE.Group();
      sh.add(up);
      up.add(mesh(G.limb(0.057, 0.05, UA, 14), d.top, { outline: 1 }));
      const fo = new THREE.Group();
      fo.position.set(0, -UA, 0);
      up.add(fo);
      fo.add(mesh(G.limb(0.05, 0.041, FA - 0.02, 14), d.top, { outline: 1 }));
      const cuff = mesh(G.cyl(0.044, 0.047, 0.05, 14), d.topDark, { outline: 0.7 });
      cuff.position.set(0, -FA + 0.03, 0);
      fo.add(cuff);
      const hd = new THREE.Group();
      hd.position.set(0, -FA, 0);
      fo.add(hd);
      this.upper.push(up);
      this.fore.push(fo);
      this.hand.push(hd);
      this.fing.push(this.buildHand(hd, s));
      const grip = new THREE.Object3D();
      grip.position.set(-s * 0.012, -0.05, 0.0);
      hd.add(grip);
      this.grip.push(grip);
    }
    // legs
    for (const s of [1, -1]) {
      const th = new THREE.Group();
      th.position.set(s * HIPX * b, HIPY, 0);
      this.pelvis.add(th);
      th.add(mesh(G.limb(0.085, 0.066, TH, 16), d.pants, { outline: 1 }));
      const sn = new THREE.Group();
      sn.position.set(0, -TH, 0);
      th.add(sn);
      sn.add(mesh(G.limb(0.066, 0.05, SH - 0.02, 16), d.pants, { outline: 1 }));
      const ft = new THREE.Group();
      ft.position.set(0, -SH, 0);
      sn.add(ft);
      const shoe = mesh(G.box(0.104, 0.075, 0.27, 0.034), d.shoes, { outline: 1 });
      shoe.position.set(0, -0.042, 0.062);
      ft.add(shoe);
      const sole = mesh(G.box(0.11, 0.026, 0.29, 0.012), d.sole, { outline: 0.8 });
      sole.position.set(0, -0.067, 0.062);
      ft.add(sole);
      const lace = mesh(G.box(0.07, 0.012, 0.07, 0.005), 0xffffff, { outline: 0.3, cast: false });
      lace.position.set(0, -0.003, 0.05);
      lace.rotation.x = -0.35;
      ft.add(lace);
      this.thigh.push(th);
      this.shin.push(sn);
      this.foot.push(ft);
    }
    this.root.traverse((o) => {
      if (o instanceof THREE.Mesh) o.frustumCulled = false;
    });
  }

  /* ------------------------------------------------------------------ */
  private buildHand(hd: THREE.Group, s: number): Fingers {
    const skin = this.d.skin;
    const palm = mesh(G.box(0.036, 0.072, 0.07, 0.014), skin, { outline: 0.9 });
    palm.position.set(0, -0.042, 0);
    hd.add(palm);
    const zs = [0.026, 0.0085, -0.0085, -0.0255];
    const len = [0.034, 0.039, 0.035, 0.028];
    const fingers: [THREE.Group, THREE.Group][] = [];
    for (let i = 0; i < 4; i++) {
      const g1 = new THREE.Group();
      g1.position.set(0, -0.08, zs[i]);
      hd.add(g1);
      g1.add(mesh(G.limb(0.0088, 0.0079, len[i], 8), skin, { outline: 0.6, cast: false }));
      const g2 = new THREE.Group();
      g2.position.set(0, -len[i], 0);
      g1.add(g2);
      g2.add(mesh(G.limb(0.0079, 0.0068, len[i] * 0.82, 8), skin, { outline: 0.6, cast: false }));
      fingers.push([g1, g2]);
    }
    const t1 = new THREE.Group();
    t1.position.set(-s * 0.004, -0.024, 0.032);
    t1.rotation.order = "YXZ";
    hd.add(t1);
    t1.add(mesh(G.limb(0.0115, 0.0098, 0.03, 8), skin, { outline: 0.6, cast: false }));
    const t2 = new THREE.Group();
    t2.position.set(0, -0.03, 0);
    t1.add(t2);
    t2.add(mesh(G.limb(0.0098, 0.0086, 0.025, 8), skin, { outline: 0.6, cast: false }));
    return { thumb: [t1, t2], fingers };
  }

  private setFingers(i: number, s: number, f: number[]) {
    const F = this.fing[i];
    const th = F.thumb;
    th[0].rotation.set(-1.0 - f[0] * 0.25, -s * (-0.45 + f[0] * 1.15), 0);
    th[1].rotation.z = -s * f[0] * 0.65;
    th[1].rotation.x = -f[0] * 0.25;
    for (let k = 0; k < 4; k++) {
      const c = f[k + 1];
      F.fingers[k][0].rotation.z = -s * (c * 1.4 - 0.05 * k * (1 - c));
      F.fingers[k][1].rotation.z = -s * c * 1.45;
      F.fingers[k][0].rotation.x = (k - 1.5) * 0.03 * (1 - c);
    }
  }

  private buildHair() {
    const d = this.d;
    const fg = this.face.group;
    if (d.hairStyle === "swoop") {
      const capG = new THREE.SphereGeometry(1, 28, 16, 0, Math.PI * 2, 0, 1.42).scale(RX * 1.075, RY * 1.09, RZ * 1.09);
      const cap = mesh(capG, d.hair, { outline: 1 });
      cap.position.set(0, 0.014, -0.006);
      cap.rotation.x = -0.62;
      fg.add(cap);
      const back = mesh(G.sphere(RX * 1.02, RY * 0.86, RZ * 0.95, 20), d.hair, { outline: false });
      back.position.set(0, 0.03, -0.035);
      fg.add(back);
      const sizes = [0.075, 0.095, 0.105, 0.1, 0.085, 0.07];
      for (let i = 0; i < 6; i++) {
        const x = (i - 2.5) * 0.04;
        const piv = new THREE.Group();
        piv.position.set(x, 0.122 - Math.abs(x) * 0.3, surf(x, 0.122) - 0.012);
        const rz = -x * 3.2;
        piv.rotation.set(Math.PI + 0.62, 0, rz);
        piv.add(mesh(G.limb(0.03, 0.009, sizes[i], 10), d.hair, { outline: 0.9, cast: false }));
        fg.add(piv);
        this.locks.push({ piv, sx: new Spring(70, 6), sz: new Spring(70, 6), rx: Math.PI + 0.62, rz, amp: 1 });
      }
      for (const s of [1, -1]) {
        const sb = mesh(G.sphere(0.02, 0.042, 0.03, 10), d.hair, { outline: 0.6, cast: false });
        sb.position.set(s * 0.146, -0.005, 0.03);
        fg.add(sb);
      }
    } else {
      // curly hair + beanie
      const bc = d.beanie ?? 0xf2c230;
      const capG = new THREE.SphereGeometry(1, 26, 14, 0, Math.PI * 2, 0, 1.38).scale(RX * 1.1, RY * 1.12, RZ * 1.1);
      const cap = mesh(capG, bc, { outline: 1 });
      cap.position.set(0, 0.018, -0.004);
      cap.rotation.x = -0.34;
      fg.add(cap);
      const band = mesh(G.torus(0.158, 0.02, Math.PI * 2, 30), 0xe3a91d, { outline: 0.8 });
      band.rotation.x = Math.PI / 2 - 0.34;
      band.position.set(0, 0.085, 0.0);
      band.scale.set(1, 1.0, 1.0);
      fg.add(band);
      const pom = mesh(G.sphere(0.04, 0.04, 0.04, 12), 0xf7f0e2, { outline: 0.9 });
      pom.position.set(0, 0.205, -0.045);
      const pivP = new THREE.Group();
      pivP.add(pom);
      fg.add(pivP);
      this.locks.push({ piv: pivP, sx: new Spring(40, 4), sz: new Spring(40, 4), rx: 0, rz: 0, amp: 0.6 });
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2;
        const c = mesh(G.sphere(0.036, 0.036, 0.036, 8), d.hair, { outline: 0.8, cast: false });
        c.position.set(Math.cos(a) * 0.145, 0.0 - (i % 2) * 0.02, Math.sin(a) * 0.13 - 0.02);
        if (Math.sin(a) > 0.55) c.position.set(Math.cos(a) * 0.12, 0.095, Math.sin(a) * 0.12 + 0.02);
        fg.add(c);
      }
    }
  }

  private buildAccessories() {
    const d = this.d;
    const fg = this.face.group;
    if (d.roundGlasses) {
      const g = new THREE.Group();
      for (const s of [1, -1]) {
        const rim = mesh(G.torus(0.044, 0.0055, Math.PI * 2, 28), d.roundGlasses, { outline: 0.5, cast: false });
        rim.position.set(s * 0.062, 0.012, 0.176);
        g.add(rim);
        const lens = glow(new THREE.CircleGeometry(0.043, 24), 0xcfeaff, 0.16);
        lens.position.set(s * 0.062, 0.012, 0.177);
        g.add(lens);
        const tmp = mesh(G.capsule(0.004, 0.11, 6), d.roundGlasses, { outline: 0.4, cast: false });
        tmp.rotation.x = Math.PI / 2;
        tmp.position.set(s * 0.108, 0.02, 0.11);
        g.add(tmp);
      }
      const br = mesh(G.capsule(0.004, 0.026, 6), d.roundGlasses, { outline: 0.4, cast: false });
      br.rotation.z = Math.PI / 2;
      br.position.set(0, 0.02, 0.178);
      g.add(br);
      fg.add(g);
    }
    if (d.sunglasses) {
      const g = new THREE.Group();
      for (const s of [1, -1]) {
        const lens = mesh(G.box(0.071, 0.046, 0.016, 0.017), 0x0b090f, { outline: 0.7, cast: false });
        lens.position.set(s * 0.064, 0.008, 0.186);
        lens.rotation.z = s * 0.06;
        g.add(lens);
        const st = glow(new THREE.PlaneGeometry(0.008, 0.034), 0xffffff, 0.55);
        st.position.set(s * 0.064 + 0.014, 0.012, 0.1946);
        st.rotation.z = 0.5;
        g.add(st);
        const tm = mesh(G.capsule(0.0055, 0.1, 6), 0x0b090f, { outline: 0.5, cast: false });
        tm.rotation.x = Math.PI / 2;
        tm.position.set(s * 0.124, 0.014, 0.115);
        g.add(tm);
      }
      const br = mesh(G.capsule(0.0055, 0.03, 6), 0x0b090f, { outline: 0.5, cast: false });
      br.rotation.z = Math.PI / 2;
      br.position.set(0, 0.018, 0.188);
      g.add(br);
      g.visible = false;
      fg.add(g);
      this.glasses = g;
    }
    if (d.chain) {
      const g = new THREE.Group();
      const arc = mesh(G.torus(0.105, 0.0075, Math.PI, 24), 0xf2c230, { outline: 0.5, cast: false, matKey: "gold" });
      arc.rotation.z = Math.PI;
      g.add(arc);
      const pend = mesh(G.sphere(0.028, 0.028, 0.012, 12), 0xf7d95a, { outline: 0.7, cast: false });
      pend.position.set(0, -0.112, 0.004);
      g.add(pend);
      g.position.set(0, 0.292, 0.085);
      g.rotation.x = -0.42;
      g.visible = false;
      this.chest.add(g);
      this.chainG = g;
    }
  }

  /* ------------------------------------------------------------------ */
  private _rp = new V();
  private _hip = new V();
  private _t = new V();
  private _pole = new V();
  private _q1 = new Q();
  private _q2 = new Q();
  private _q3 = new Q();
  private _e = new THREE.Euler();

  /** world -> root-local (unscaled model units) */
  private toLocal(w: V, out: V) {
    out.copy(w).sub(this.rootPos);
    const c = Math.cos(-this.rootYaw),
      s = Math.sin(-this.rootYaw);
    const x = out.x * c + out.z * s;
    const z = -out.x * s + out.z * c;
    out.set(x / this.d.scale, out.y / this.d.scale, z / this.d.scale);
    return out;
  }

  solve(dt: number, time: number) {
    const d = this.d,
      b = this.b;
    this.root.position.copy(this.rootPos);
    this.root.rotation.y = this.rootYaw;
    /* feet in root-local */
    const fl = [new V(), new V()];
    for (let i = 0; i < 2; i++) this.toLocal(this.feet[i].p, fl[i]);
    /* pelvis height */
    const sides = [1, -1];
    let py: number;
    if (this.pelvisY === null) {
      py = STAND_Y + this.pelvisUp;
      const R = (TH + SH) * 0.985;
      for (let i = 0; i < 2; i++) {
        const hx = sides[i] * HIPX * b + this.pelvisOff.x;
        const dx = fl[i].x - hx,
          dz = fl[i].z - this.pelvisOff.z;
        const reach = Math.sqrt(Math.max(0.01, R * R - dx * dx - dz * dz));
        py = Math.min(py, fl[i].y + ANK + reach - HIPY);
      }
    } else py = this.pelvisY;
    this.outPelvisY = py;
    this.pelvis.position.set(this.pelvisOff.x, py, this.pelvisOff.z);
    this.pelvis.rotation.order = "YXZ";
    this.pelvis.rotation.set(this.pelvisRot.x, this.pelvisRot.y, this.pelvisRot.z);
    this.pelvis.updateMatrix();
    const pq = this.pelvis.quaternion;
    const pqInv = this._q3.copy(pq).invert();
    /* legs */
    for (let i = 0; i < 2; i++) {
      const s = sides[i];
      const hip = this._hip.set(s * HIPX * b, HIPY, 0);
      // ankle (foot group origin) target in pelvis frame
      const a = this._t.set(fl[i].x, fl[i].y + ANK, fl[i].z).sub(this.pelvis.position).applyQuaternion(pqInv).sub(hip);
      const pole = this._pole.set(s * 0.12, 0, 1);
      const th = solveTwoBone(TH, SH, a, pole, this._q1);
      this.thigh[i].quaternion.copy(this._q1);
      this.shin[i].rotation.set(th, 0, 0);
      // foot orientation
      const ft = this.feet[i];
      this._e.set(ft.pitch, ft.yaw - this.rootYaw, ft.roll, "YXZ");
      const qf = this._q2.setFromEuler(this._e);
      qa.copy(pq).multiply(this._q1);
      qx.setFromAxisAngle(AX, th);
      qa.multiply(qx).invert();
      this.foot[i].quaternion.copy(qa.multiply(qf));
    }
    /* spine chain */
    this.spineG.rotation.set(this.spineRot.x, this.spineRot.y, this.spineRot.z);
    this.chest.rotation.set(this.chestRot.x, this.chestRot.y, this.chestRot.z);
    this.chest.scale.set(this.chestScale, this.chestScale, this.chestScale * 0.98 + 0.02);
    this.neck.rotation.set(this.neckRot.x, this.neckRot.y, this.neckRot.z);
    this.head.rotation.set(this.headRot.x, this.headRot.y, this.headRot.z);
    this.root.updateMatrixWorld(true);

    /* look-at: head follows partially, eyes the rest */
    if (this.gazeTarget) {
      const inv = new THREE.Matrix4().copy(this.chest.matrixWorld).invert();
      const tl = this._t.copy(this.gazeTarget).applyMatrix4(inv);
      const hp = this.face.group.getWorldPosition(this.tmpHead);
      const hl = hp.applyMatrix4(inv);
      tl.sub(hl);
      const yaw = Math.atan2(tl.x, tl.z);
      const pitch = Math.atan2(tl.y, Math.hypot(tl.x, tl.z));
      const w = this.lookW;
      this.neck.rotation.y += clamp(yaw, -1.1, 1.1) * 0.28 * w;
      this.head.rotation.y += clamp(yaw, -1.1, 1.1) * 0.42 * w;
      this.head.rotation.x += -clamp(pitch, -0.6, 0.6) * 0.5 * w;
      this.root.updateMatrixWorld(true);
      const il = new THREE.Matrix4().copy(this.face.group.matrixWorld).invert();
      const eh = this.gazeTarget.clone().applyMatrix4(il);
      const ey = Math.atan2(eh.x, eh.z);
      const ep = Math.atan2(eh.y, Math.hypot(eh.x, eh.z));
      this.faceP.gazeX += clamp(ey, -0.55, 0.55);
      this.faceP.gazeY += clamp(ep, -0.4, 0.4);
    }
    /* arms (targets in chest frame) */
    for (let i = 0; i < 2; i++) {
      const s = sides[i];
      const sh = this.shoulder[i];
      sh.position.y = 0.27 + this.shrug[i];
      const ht = this.hands[i];
      const dd = this._t.copy(ht.p).sub(sh.position);
      const th = solveTwoBone(UA, FA, dd, ht.pole, this._q1);
      this.upper[i].quaternion.copy(this._q1);
      this.fore[i].rotation.set(th, 0, 0);
      qa.copy(this._q1);
      qx.setFromAxisAngle(AX, th);
      qa.multiply(qx).invert();
      this.hand[i].quaternion.copy(qa.multiply(ht.q));
      this.setFingers(i, s, ht.f);
    }
    /* secondary motion (springs) */
    this.secondary(dt, time);
    this.face.update(this.faceP, time);
    void d;
  }

  private secondary(dt: number, time: number) {
    const hp = this.tmpHead.setFromMatrixPosition(this.head.matrixWorld);
    if (!this.seeded || dt <= 0) {
      this.headPrev.copy(hp);
      this.seeded = true;
    }
    if (dt > 0) {
      this.headVel.copy(hp).sub(this.headPrev).multiplyScalar(1 / dt);
      this.headPrev.copy(hp);
      this.velSm.lerp(this.headVel, 0.35);
    }
    const v = this.velSm;
    const vy = clamp(v.y, -3, 3),
      vh = clamp(Math.hypot(v.x, v.z), 0, 4);
    for (let i = 0; i < this.locks.length; i++) {
      const L = this.locks[i];
      const n1 = Math.sin(time * 1.3 + i * 1.9) * 0.05;
      const tx = (vy * 0.06 + vh * 0.05 + n1) * L.amp;
      const tz = Math.sin(time * 1.7 + i) * 0.04 * L.amp;
      L.piv.rotation.x = L.rx + L.sx.step(tx, dt);
      L.piv.rotation.z = L.rz + L.sz.step(tz, dt);
    }
    if (this.hood) this.hood.rotation.x = this.hoodSp.step(clamp(vy * 0.08 + vh * 0.04, -0.5, 0.5), dt);
    if (this.chainG) this.chainG.rotation.x = -0.42 + this.chainSp.step(clamp(-vh * 0.06 + vy * 0.04, -0.4, 0.4), dt);
  }
}
