import * as THREE from "three";
import { G, mesh, glow, toonMat } from "./toon";
import { clamp, lerp } from "./math";

export const RX = 0.155,
  RY = 0.172,
  RZ = 0.16;
export const surf = (x: number, y: number) => RZ * Math.sqrt(Math.max(0.0001, 1 - (x / RX) ** 2 - (y / RY) ** 2));

export interface FaceDesign {
  skin: number;
  lips: number;
  brow: number;
  iris: number;
}

export interface FaceParams {
  eyeL: number; // 0 closed .. 1 open .. 1.3 wide  (L = +X side)
  eyeR: number;
  lidTilt: number; // -1 sad .. +1 angry
  lowerLid: number; // squint / smile raise
  browL: [number, number, number]; // inner, mid, outer  (-1..1)
  browR: [number, number, number];
  furrow: number;
  mouthW: number;
  open: number;
  upLip: number;
  cornerL: number;
  cornerR: number;
  pucker: number;
  press: number;
  teeth: number;
  tongue: number;
  mouthX: number;
  cheek: number;
  nose: number;
  teary: number;
  cry: number;
  gazeX: number;
  gazeY: number;
  blink: number;
}

export const defaultFace = (): FaceParams => ({
  eyeL: 1,
  eyeR: 1,
  lidTilt: 0,
  lowerLid: 0,
  browL: [0, 0, 0],
  browR: [0, 0, 0],
  furrow: 0,
  mouthW: 1,
  open: 0,
  upLip: 0,
  cornerL: 0,
  cornerR: 0,
  pucker: 0,
  press: 0,
  teeth: 0,
  tongue: 0,
  mouthX: 0,
  cheek: 0,
  nose: 0,
  teary: 0,
  cry: 0,
  gazeX: 0,
  gazeY: 0,
  blink: 0,
});

/* dynamic geometry helper ------------------------------------------- */
class Dyn {
  geo = new THREE.BufferGeometry();
  pos: Float32Array;
  nor: Float32Array;
  mesh: THREE.Mesh;
  constructor(
    public nv: number,
    index: number[],
    mat: THREE.Material,
  ) {
    this.pos = new Float32Array(nv * 3);
    this.nor = new Float32Array(nv * 3);
    const pa = new THREE.BufferAttribute(this.pos, 3);
    const na = new THREE.BufferAttribute(this.nor, 3);
    pa.setUsage(THREE.DynamicDrawUsage);
    na.setUsage(THREE.DynamicDrawUsage);
    this.geo.setAttribute("position", pa);
    this.geo.setAttribute("normal", na);
    this.geo.setIndex(index);
    this.mesh = new THREE.Mesh(this.geo, mat);
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = false;
    this.mesh.receiveShadow = true;
  }
  put(i: number, x: number, y: number, layer: number) {
    const z = surf(x, y) + layer;
    const o = i * 3;
    this.pos[o] = x;
    this.pos[o + 1] = y;
    this.pos[o + 2] = z;
    const nx = x / (RX * RX),
      ny = y / (RY * RY),
      nz = z / (RZ * RZ);
    const l = Math.hypot(nx, ny, nz) || 1;
    this.nor[o] = nx / l;
    this.nor[o + 1] = ny / l;
    this.nor[o + 2] = nz / l;
  }
  commit() {
    (this.geo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    (this.geo.attributes.normal as THREE.BufferAttribute).needsUpdate = true;
  }
}

const stripIndex = (n: number) => {
  const idx: number[] = [];
  for (let i = 0; i < n - 1; i++) {
    const a = i * 2,
      b = i * 2 + 1,
      c = i * 2 + 2,
      d = i * 2 + 3;
    idx.push(a, b, c, b, d, c);
  }
  return idx;
};
const ringIndex = (m: number) => {
  const idx: number[] = [];
  for (let i = 0; i < m; i++) {
    const j = (i + 1) % m;
    const a = i * 2,
      b = i * 2 + 1,
      c = j * 2,
      d = j * 2 + 1;
    idx.push(a, b, c, b, d, c);
  }
  return idx;
};

const dm = (color: number) => toonMat(color, { side: THREE.DoubleSide }, "ds");

export class Face {
  group = new THREE.Group(); // head-centre frame
  private N = 12;
  private eyes: {
    root: THREE.Group;
    gaze: THREE.Group;
    upPivot: THREE.Group;
    up: THREE.Mesh;
    loPivot: THREE.Group;
    lo: THREE.Mesh;
    tear: THREE.Mesh;
    shine: THREE.Mesh;
    shine2: THREE.Mesh;
    drop: THREE.Mesh;
    cheek: THREE.Mesh;
    s: number;
  }[] = [];
  private brows: { a: THREE.Mesh; b: THREE.Mesh; s: number }[] = [];
  private nose: THREE.Mesh;
  private dInt: Dyn;
  private dTU: Dyn;
  private dTD: Dyn;
  private dTg: Dyn;
  private dLip: Dyn;
  private dOut: Dyn;
  private dLine: Dyn;
  private tmpA = new THREE.Vector3();
  private tmpB = new THREE.Vector3();
  private Y = new THREE.Vector3(0, 1, 0);

  constructor(public d: FaceDesign) {
    const skin = d.skin;
    const head = mesh(G.sphere(RX, RY, RZ, 32), skin, { outline: 1 });
    this.group.add(head);
    const chin = mesh(G.sphere(0.068, 0.06, 0.066, 20), skin, { outline: false, cast: false });
    chin.position.set(0, -0.108, 0.06);
    this.group.add(chin);
    for (const s of [1, -1]) {
      const ear = mesh(G.sphere(0.014, 0.03, 0.022, 14), skin, { outline: 0.7 });
      ear.position.set(s * 0.151, -0.004, -0.004);
      this.group.add(ear);
    }
    this.nose = mesh(G.sphere(0.0165, 0.02, 0.02, 14), skin, { outline: 0.55 });
    this.nose.position.set(0, -0.03, surf(0, -0.03) + 0.006);
    this.group.add(this.nose);

    const lidUp = new THREE.SphereGeometry(0.0385, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2);
    const lidLo = new THREE.SphereGeometry(0.0385, 24, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);
    const lashG = new THREE.TorusGeometry(0.0388, 0.0026, 6, 24, Math.PI).rotateX(Math.PI / 2);
    const lashLoG = new THREE.TorusGeometry(0.0388, 0.0016, 6, 24, Math.PI).rotateX(Math.PI / 2);
    const ballG = new THREE.SphereGeometry(0.036, 24, 16);
    const irisG = new THREE.SphereGeometry(0.0366, 20, 10, 0, Math.PI * 2, 0, 0.64).rotateX(Math.PI / 2);
    const pupG = new THREE.SphereGeometry(0.0371, 16, 8, 0, Math.PI * 2, 0, 0.31).rotateX(Math.PI / 2);
    const tearG = new THREE.SphereGeometry(0.0374, 14, 2, Math.PI / 2 - 1.05, 2.1, 2.05, 0.2);

    for (const s of [1, -1]) {
      const root = new THREE.Group();
      const ex = s * 0.062,
        ey = 0.012;
      root.position.set(ex, ey, surf(ex, ey) - 0.016);
      const ball = mesh(ballG, 0xfdfaf6, { outline: false, cast: false });
      root.add(ball);
      const gaze = new THREE.Group();
      const iris = mesh(irisG, d.iris, { outline: false, cast: false });
      const pup = mesh(pupG, 0x0b0709, { outline: false, cast: false });
      const shine = glow(new THREE.SphereGeometry(0.0078, 10, 8), 0xffffff);
      shine.position.set(0.0105, 0.0125, 0.0338);
      const shine2 = glow(new THREE.SphereGeometry(0.0046, 8, 6), 0xffffff);
      shine2.position.set(-0.0095, -0.0105, 0.034);
      gaze.add(iris, pup, shine, shine2);
      root.add(gaze);
      const tear = glow(tearG, 0xbfeaff, 0.85);
      root.add(tear);
      const upPivot = new THREE.Group();
      const up = mesh(lidUp, skin, { outline: false, cast: false });
      up.add(mesh(lashG, 0x1b1020, { outline: false, cast: false }));
      upPivot.add(up);
      const loPivot = new THREE.Group();
      const lo = mesh(lidLo, skin, { outline: false, cast: false });
      lo.add(mesh(lashLoG, 0x3a2430, { outline: false, cast: false }));
      loPivot.add(lo);
      root.add(upPivot, loPivot);
      const cheek = mesh(G.sphere(0.038, 0.03, 0.03, 14), skin, { outline: false, cast: false });
      cheek.position.set(s * 0.078, -0.04, surf(0.078, -0.04) - 0.012);
      const drop = glow(new THREE.SphereGeometry(0.0075, 10, 8).scale(1, 1.5, 1), 0xa8e4ff, 0.95);
      this.group.add(root, cheek, drop);
      this.eyes.push({ root, gaze, upPivot, up, loPivot, lo, tear, shine, shine2, drop, cheek, s });
      // brows
      const bm = d.brow;
      const a = mesh(G.capsule(0.0078, 0.03, 8), bm, { outline: 0.5, cast: false });
      const b = mesh(G.capsule(0.0078, 0.03, 8), bm, { outline: 0.5, cast: false });
      this.group.add(a, b);
      this.brows.push({ a, b, s });
    }

    /* mouth ----------------------------------------------------------- */
    const N = this.N;
    const M = 2 * N;
    const fanIdx: number[] = [];
    for (let j = 0; j < M; j++) fanIdx.push(0, 1 + j, 1 + ((j + 1) % M));
    this.dInt = new Dyn(1 + M, fanIdx, dm(0x2a0b14));
    this.dTg = new Dyn(2 * (N + 1), stripIndex(N + 1), dm(0xe2677d));
    this.dTU = new Dyn(2 * (N + 1), stripIndex(N + 1), dm(0xfffaf0));
    this.dTD = new Dyn(2 * (N + 1), stripIndex(N + 1), dm(0xfffaf0));
    this.dLip = new Dyn(2 * M, ringIndex(M), dm(d.lips));
    this.dOut = new Dyn(2 * M, ringIndex(M), dm(0x1b1020));
    this.dLine = new Dyn(2 * M, ringIndex(M), dm(0x1b1020));
    for (const dd of [this.dInt, this.dTg, this.dTU, this.dTD, this.dLip, this.dOut, this.dLine]) this.group.add(dd.mesh);
  }

  /* ------------------------------------------------------------------ */
  update(p: FaceParams, t: number) {
    const blink = clamp(p.blink);
    /* eyes */
    for (const e of this.eyes) {
      const open = clamp((e.s > 0 ? p.eyeL : p.eyeR) * (1 - blink), 0, 1.4);
      const gy = p.gazeY;
      const aUp = 0.05 - 0.92 * open - gy * 0.22;
      const bLo = lerp(-0.06, 0.98, clamp(open, 0, 1.15)) - p.lowerLid * 0.75 - gy * 0.2;
      e.upPivot.rotation.z = e.s * p.lidTilt * 0.42;
      e.loPivot.rotation.z = -e.s * p.lidTilt * 0.12;
      e.up.rotation.x = aUp;
      e.lo.rotation.x = Math.min(bLo, 0.98);
      e.shine.visible = e.shine2.visible = open > 0.32;
      e.gaze.rotation.y = p.gazeX;
      e.gaze.rotation.x = -p.gazeY;
      e.tear.visible = p.teary > 0.04;
      e.tear.scale.setScalar(1 + p.teary * 0.02);
      (e.tear.material as THREE.MeshBasicMaterial).opacity = clamp(p.teary * 1.2, 0, 0.9);
      e.shine2.scale.setScalar(1 + p.teary * 1.1);
      // cheek bulge
      const ch = clamp(p.cheek);
      e.cheek.position.y = -0.04 + ch * 0.012;
      e.cheek.position.z = surf(0.078, -0.04) - 0.014 + ch * 0.016;
      e.cheek.scale.set(1 + ch * 0.15, 1 + ch * 0.3, 1 + ch * 0.25);
      // tear drop
      if (p.cry > 0.15) {
        const ph = (t * 0.55 + (e.s > 0 ? 0 : 0.37)) % 1;
        const sc = Math.min(1, ph * 6) * (1 - Math.max(0, (ph - 0.85) / 0.15));
        const y = -0.04 - ph * ph * 0.085;
        const x = e.s * (0.066 + ph * 0.006);
        e.drop.visible = true;
        e.drop.position.set(x, y, surf(x, y) + 0.004);
        e.drop.scale.setScalar(Math.max(0.01, sc) * clamp(p.cry * 1.4));
      } else e.drop.visible = false;
    }
    /* brows */
    for (const br of this.brows) {
      const s = br.s;
      const v = s > 0 ? p.browL : p.browR;
      const f = p.furrow;
      const xi = s * (0.026 - f * 0.011),
        xm = s * (0.062 - f * 0.004),
        xo = s * 0.098;
      const yi = 0.073 + v[0] * 0.016 - f * 0.002,
        ym = 0.083 + v[1] * 0.016,
        yo = 0.069 + v[2] * 0.016;
      this.seg(br.a, xi, yi, xm, ym);
      this.seg(br.b, xm, ym, xo, yo);
    }
    this.nose.scale.set(1 + p.nose * 0.12, 1 - p.nose * 0.18, 1);
    this.updateMouth(p);
  }

  private seg(m: THREE.Mesh, x1: number, y1: number, x2: number, y2: number) {
    const a = this.tmpA.set(x1, y1, surf(x1, y1) + 0.0075);
    const b = this.tmpB.set(x2, y2, surf(x2, y2) + 0.0075);
    m.position.copy(a).add(b).multiplyScalar(0.5);
    const dir = b.sub(a);
    const len = dir.length();
    m.quaternion.setFromUnitVectors(this.Y, dir.normalize());
    m.scale.set(1, (len + 0.012) / 0.0456, 1);
  }

  private updateMouth(p: FaceParams) {
    const N = this.N,
      M = 2 * N;
    const pk = clamp(p.pucker);
    const press = clamp(p.press);
    const hw = 0.034 * p.mouthW * (1 - 0.42 * pk);
    const h = 0.056 * clamp(p.open, 0, 1.5) * (1 - 0.9 * press);
    const up = h * 0.33,
      dn = h * 0.67;
    const y0 = -0.082 - h * 0.1;
    const ex = lerp(0.85, 0.5, pk);
    const px = new Float32Array(M),
      py = new Float32Array(M),
      pr = new Float32Array(M);
    const uy = new Float32Array(N + 1),
      dy = new Float32Array(N + 1),
      xs = new Float32Array(N + 1),
      pf = new Float32Array(N + 1);
    for (let i = 0; i <= N; i++) {
      const xn = (i / N) * 2 - 1;
      const ax = Math.abs(xn);
      const prof = Math.pow(Math.max(0, 1 - xn * xn), ex);
      const c = xn > 0 ? p.cornerL : p.cornerR;
      const cy = c * 0.0135 * ax * ax + 0.0016 * ax * ax;
      const x = xn * hw + p.mouthX * 0.007;
      const eps = 0.00025 * prof;
      xs[i] = x;
      pf[i] = prof;
      uy[i] = y0 + cy + up * prof + p.upLip * 0.0065 * prof + eps;
      dy[i] = y0 + cy - dn * prof - eps;
    }
    for (let j = 0; j < M; j++) {
      const i = j <= N ? j : 2 * N - j;
      px[j] = xs[i];
      py[j] = j <= N ? uy[i] : dy[i];
      pr[j] = pf[i];
    }
    const lz = pk * 0.006;
    // interior
    let cx = 0,
      cy2 = 0;
    for (let j = 0; j < M; j++) {
      cx += px[j];
      cy2 += py[j];
    }
    cx /= M;
    cy2 /= M;
    this.dInt.put(0, cx, cy2, 0.0004);
    for (let j = 0; j < M; j++) this.dInt.put(1 + j, px[j], py[j], 0.0004);
    this.dInt.commit();
    this.dInt.mesh.visible = h > 0.0015;
    // tongue + teeth
    const th = h > 0.003 ? Math.min(h * 0.6, 0.0125) : 0;
    const tdh = clamp(p.teeth) * Math.min(h * 0.5, 0.0075);
    const tg = clamp(p.tongue) * Math.min(h * 0.75, 0.016);
    for (let i = 0; i <= N; i++) {
      const prof = pf[i];
      const topY = uy[i];
      const botY = dy[i];
      const room = topY - botY;
      this.dTU.put(i * 2, xs[i], topY - 0.0003, 0.0011);
      this.dTU.put(i * 2 + 1, xs[i], topY - Math.min(th * (0.55 + 0.45 * prof), room * 0.85), 0.0011);
      this.dTD.put(i * 2, xs[i], botY + 0.0003, 0.0011);
      this.dTD.put(i * 2 + 1, xs[i], botY + Math.min(tdh * (0.5 + 0.5 * prof), room * 0.5), 0.0011);
      this.dTg.put(i * 2, xs[i], botY + 0.0003, 0.0007);
      this.dTg.put(i * 2 + 1, xs[i], botY + Math.min(tg * Math.pow(prof, 1.4) + 0.0005, room * 0.9), 0.0007);
    }
    this.dTU.commit();
    this.dTD.commit();
    this.dTg.commit();
    this.dTU.mesh.visible = th > 0.0008;
    this.dTD.mesh.visible = tdh > 0.0008;
    this.dTg.mesh.visible = tg > 0.001;
    // lips / outlines
    const base = 0.0072 * (1 + 0.3 * pk) * (1 - 0.3 * press);
    const ow = 0.0021;
    const lw = 0.0017 + 0.0006 * press;
    for (let j = 0; j < M; j++) {
      const a = (j + M - 1) % M,
        b = (j + 1) % M;
      let tx = px[b] - px[a],
        ty = py[b] - py[a];
      let l = Math.hypot(tx, ty);
      if (l < 1e-6) {
        tx = j < N ? 0 : 0;
        ty = j === 0 ? 1 : j === N ? -1 : 0;
        l = 1;
      }
      tx /= l;
      ty /= l;
      const nx = -ty,
        ny = tx;
      const lower = j > N ? 1.25 : 1;
      const th2 = base * lower * (0.35 + 0.65 * Math.sqrt(pr[j]));
      const x = px[j],
        y = py[j];
      this.dLip.put(j * 2, x, y, 0.0022 + lz);
      this.dLip.put(j * 2 + 1, x + nx * th2, y + ny * th2, 0.0022 + lz);
      this.dOut.put(j * 2, x + nx * th2, y + ny * th2, 0.0019 + lz);
      this.dOut.put(j * 2 + 1, x + nx * (th2 + ow), y + ny * (th2 + ow), 0.0019 + lz);
      this.dLine.put(j * 2, x - nx * lw, y - ny * lw, 0.003 + lz);
      this.dLine.put(j * 2 + 1, x + nx * lw, y + ny * lw, 0.003 + lz);
    }
    this.dLip.commit();
    this.dOut.commit();
    this.dLine.commit();
  }
}
