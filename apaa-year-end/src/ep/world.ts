import * as THREE from "three";
import { G, mesh, glow, gradientMap } from "./toon";
import { clamp, hash, lerp, noise, smooth, Spring } from "./math";

export interface WorldState {
  door: number; // radians
  fan: number; // rad/s
  rain: number;
  flash: number;
  beat: number; // 0..1 pulse
  party: number; // 0..1 neon mode
  clock: number; // seconds of clock time since 23:00:00
  fw: number[]; // firework start times (episode seconds)
  lamp: number;
  twist: number; // time of the twist (record scratch)
  hero: THREE.Vector3;
  gust: number;
}
export const newWorldState = (): WorldState => ({
  door: 0, fan: 3, rain: 1, flash: 0, beat: 0, party: 0, clock: 3330, fw: [], lamp: 1, twist: 1e9, hero: new THREE.Vector3(0, 1.2, 0), gust: 0,
});

const tex = (w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, srgb = true) => {
  const cv = document.createElement("canvas");
  cv.width = w;
  cv.height = h;
  draw(cv.getContext("2d")!);
  const t = new THREE.CanvasTexture(cv);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
};

let _radial: THREE.CanvasTexture | null = null;
function soft(wd: number, ht: number, color: number, opacity: number) {
  if (!_radial) {
    _radial = tex(128, 128, (c) => {
      const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
      g.addColorStop(0, "rgba(255,255,255,1)");
      g.addColorStop(0.35, "rgba(255,255,255,0.45)");
      g.addColorStop(1, "rgba(255,255,255,0)");
      c.fillStyle = g;
      c.fillRect(0, 0, 128, 128);
    });
  }
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(wd, ht),
    new THREE.MeshBasicMaterial({ map: _radial, color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }),
  );
  m.castShadow = false;
  m.receiveShadow = false;
  return m;
}

function ballistic(y0: number, vy: number, tau: number, g = 9.8, e = 0.35, fl = 0.03) {
  let y = y0,
    v = vy,
    t = tau;
  for (let i = 0; i < 4; i++) {
    const imp = Math.sqrt(Math.max(0, v * v + 2 * g * (y - fl)));
    const th = (v + imp) / g;
    if (t <= th) return y + v * t - 0.5 * g * t * t;
    t -= th;
    y = fl;
    v = imp * e;
    if (v < 0.4) return fl;
  }
  return fl;
}

export class World {
  scene: THREE.Scene;
  g = new THREE.Group();
  anims: ((t: number, dt: number, st: WorldState) => void)[] = [];
  cup = new THREE.Group();
  steam: THREE.Mesh[] = [];
  paper = new THREE.Group();
  bg = new THREE.Color(0x0b1030);
  skyMat!: THREE.MeshBasicMaterial;
  neonMat!: THREE.MeshBasicMaterial;
  glowSprites: THREE.Mesh[] = [];
  bulbs: THREE.Mesh[] = [];
  door!: THREE.Group;
  fw!: THREE.Points;
  fwPos!: Float32Array;
  rainPos!: Float32Array;
  rain!: THREE.LineSegments;
  rainMat!: THREE.LineBasicMaterial;
  cat!: THREE.Group;
  catParts: Record<string, THREE.Object3D> = {};
  popcorn: THREE.Mesh[] = [];
  bowl!: THREE.Group;
  catSpring = new Spring(80, 9);
  windowBox = { x0: -0.55, x1: 1.05, y0: 0.9, y1: 2.3 };
  cupHome = new THREE.Vector3(0.5, 0.665, 0.2);
  seat = new THREE.Vector3(0.45, 0.42, -1.78);
  hallLight!: THREE.Mesh;

  constructor(scene: THREE.Scene) {
    this.scene = scene;
    scene.add(this.g);
    scene.background = this.bg;
    this.buildShell();
    this.buildOutside();
    this.buildWindowStuff();
    this.buildFurniture();
    this.buildProps();
    this.buildCat();
    this.buildFx();
  }

  private add<T extends THREE.Object3D>(o: T, x = 0, y = 0, z = 0): T {
    o.position.set(x, y, z);
    this.g.add(o);
    return o;
  }
  private box(w: number, h: number, d: number, x: number, y: number, z: number, color: number, o: { r?: number; ol?: number | false; cast?: boolean; parent?: THREE.Object3D } = {}) {
    const m = mesh(G.box(w, h, d, o.r ?? 0.02), color, { outline: o.ol ?? 0.6, cast: o.cast ?? true });
    m.position.set(x, y, z);
    (o.parent ?? this.g).add(m);
    return m;
  }

  /* ---------------------------------------------------------------- */
  private buildShell() {
    const floorTex = tex(512, 512, (c) => {
      c.fillStyle = "#c88f5c";
      c.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 16; i++) {
        c.fillStyle = i % 2 ? "#c08654" : "#cf9763";
        c.fillRect(i * 32, 0, 32, 512);
        c.fillStyle = "#8a5a35";
        c.fillRect(i * 32, 0, 3, 512);
        for (let j = 0; j < 3; j++) c.fillRect(i * 32, ((i * 97 + j * 190) % 512), 32, 3);
      }
    });
    floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping;
    floorTex.repeat.set(1, 1);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 5.4), new THREE.MeshToonMaterial({ map: floorTex, gradientMap: gradientMap() }));
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, 0, 0.1);
    floor.receiveShadow = true;
    this.g.add(floor);
    const wall = 0x8196bd;
    const T = 0.12,
      zb = -2.5 - T / 2;
    const W = (x0: number, x1: number, y0: number, y1: number) => this.box(x1 - x0, y1 - y0, T, (x0 + x1) / 2, (y0 + y1) / 2, zb, wall, { r: 0.01, ol: 0.5 });
    W(-2.6, -2.15, 0, 2.8);
    W(-2.15, -1.25, 2.1, 2.8);
    W(-1.25, -0.55, 0, 2.8);
    W(-0.55, 1.05, 0, 0.9);
    W(-0.55, 1.05, 2.3, 2.8);
    W(1.05, 2.6, 0, 2.8);
    // base board
    this.box(5.2, 0.1, 0.03, 0, 0.05, -2.46, 0xece6d8, { ol: 0.4, cast: false });
    // side walls
    this.box(T, 2.8, 5.2, -2.66, 1.4, 0.1, wall, { cast: false, ol: false });
    this.box(T, 2.8, 5.2, 2.66, 1.4, 0.1, wall, { cast: false, ol: false });
    this.box(5.4, T, 5.4, 0, 2.86, 0.1, 0xe9e4da, { cast: false, ol: false });
    // wallpaper stripes (back wall)
    for (let i = 0; i < 6; i++) this.box(0.05, 2.7, 0.01, -2.4 + i * 0.28 + (i > 2 ? 3.1 : 0), 1.4, -2.435, 0x8aa0c8, { ol: false, cast: false });
    // door
    const fr = 0xf0ebdd;
    this.box(0.08, 2.14, 0.16, -2.19, 1.07, -2.46, fr, { ol: 0.5 });
    this.box(0.08, 2.14, 0.16, -1.21, 1.07, -2.46, fr, { ol: 0.5 });
    this.box(1.06, 0.08, 0.16, -1.7, 2.14, -2.46, fr, { ol: 0.5 });
    this.door = new THREE.Group();
    this.door.position.set(-2.15, 0, -2.42);
    this.g.add(this.door);
    this.box(0.9, 2.08, 0.05, 0.45, 1.04, 0, 0xb4673f, { parent: this.door, ol: 0.6 });
    this.box(0.7, 0.8, 0.012, 0.45, 1.5, 0.03, 0xa05a37, { parent: this.door, ol: 0.3, cast: false });
    this.box(0.7, 0.8, 0.012, 0.45, 0.55, 0.03, 0xa05a37, { parent: this.door, ol: 0.3, cast: false });
    for (const z of [0.045, -0.045]) {
      const k = mesh(G.sphere(0.028), 0xf2c230, { outline: 0.5, cast: false });
      k.position.set(0.8, 1.0, z);
      this.door.add(k);
    }
    // hallway
    const hallC = 0x40385a;
    this.box(2.4, 0.04, 2.4, -1.7, -0.02, -3.7, 0x4a4060, { ol: false });
    this.box(2.4, 2.8, 0.1, -1.7, 1.4, -4.95, hallC, { ol: false });
    this.box(0.1, 2.8, 2.5, -2.9, 1.4, -3.7, hallC, { ol: false });
    this.box(0.1, 2.8, 2.5, -0.5, 1.4, -3.7, hallC, { ol: false });
    this.hallLight = soft(2.4, 2.8, 0xffe0a8, 0.55);
    this.hallLight.position.set(-1.7, 1.2, -4.8);
    this.g.add(this.hallLight);
    // rug
    const rug = mesh(G.cyl(1.25, 1.25, 0.012, 48), 0xd96a5b, { outline: 0.5, cast: false });
    rug.position.set(0, 0.006, 0.1);
    this.g.add(rug);
    const rug2 = mesh(G.cyl(0.95, 0.95, 0.014, 48), 0xf3d9b1, { outline: false, cast: false });
    rug2.position.set(0, 0.007, 0.1);
    this.g.add(rug2);
    const rug3 = mesh(G.cyl(0.6, 0.6, 0.016, 48), 0x4a7fa8, { outline: false, cast: false });
    rug3.position.set(0, 0.008, 0.1);
    this.g.add(rug3);
    // calendar
    const cal = tex(256, 340, (c) => {
      c.fillStyle = "#fffaf0";
      c.fillRect(0, 0, 256, 340);
      c.fillStyle = "#d9433b";
      c.fillRect(0, 0, 256, 80);
      c.fillStyle = "#fff";
      c.font = "900 44px 'Noto Sans Bengali', sans-serif";
      c.textAlign = "center";
      c.fillText("২০২৬", 128, 52);
      c.fillStyle = "#222";
      c.font = "700 20px sans-serif";
      for (let i = 0; i < 30; i++) c.fillText(String(i + 1), 28 + (i % 7) * 33, 118 + Math.floor(i / 7) * 42);
      c.strokeStyle = "#d9433b";
      c.lineWidth = 4;
      c.beginPath();
      c.arc(28 + (29 % 7) * 33 - 4, 118 + Math.floor(29 / 7) * 42 - 7, 17, 0, 6.3);
      c.stroke();
    });
    const calM = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.56), new THREE.MeshBasicMaterial({ map: cal, toneMapped: false }));
    const calG = new THREE.Group();
    calG.position.set(-0.9, 1.55, -2.42);
    this.box(0.46, 0.6, 0.02, 0, 0, -0.012, 0x39314a, { parent: calG, ol: 0.5 });
    calG.add(calM);
    this.g.add(calG);
    const page = new THREE.Group();
    page.position.set(0, 0.28, 0.012);
    const pg = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.14).translate(0, -0.07, 0), new THREE.MeshBasicMaterial({ color: 0xfff3dc, side: THREE.DoubleSide }));
    page.add(pg);
    calG.add(page);
    this.anims.push((t, _d, st) => {
      page.rotation.x = -0.15 - Math.abs(Math.sin(t * 1.9)) * 0.25 * (0.4 + st.gust);
    });
    // wall clock
    const clk = new THREE.Group();
    clk.position.set(-1.7, 2.45, -2.4);
    const face = mesh(G.cyl(0.2, 0.2, 0.04, 32), 0xfff8e6, { outline: 0.8 });
    face.rotation.x = Math.PI / 2;
    clk.add(face);
    const rim = mesh(G.torus(0.2, 0.014, Math.PI * 2, 32), 0x2b2236, { outline: 0.5 });
    rim.position.z = 0.02;
    clk.add(rim);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const m = glow(new THREE.PlaneGeometry(0.012, i % 3 ? 0.025 : 0.04), 0x2b2236);
      m.position.set(Math.sin(a) * 0.165, Math.cos(a) * 0.165, 0.022);
      m.rotation.z = -a;
      clk.add(m);
    }
    const hand = (len: number, w: number, c: number) => {
      const p = new THREE.Group();
      const m = glow(new THREE.PlaneGeometry(w, len).translate(0, len / 2 - 0.01, 0), c);
      p.add(m);
      p.position.z = 0.025;
      clk.add(p);
      return p;
    };
    const hH = hand(0.1, 0.014, 0x2b2236),
      mH = hand(0.15, 0.01, 0x2b2236),
      sH = hand(0.16, 0.004, 0xd9433b);
    sH.position.z = 0.03;
    this.g.add(clk);
    this.anims.push((_t, _d, st) => {
      const s = Math.floor(st.clock) % 60;
      const sec = s + clamp((st.clock % 1) * 6, 0, 1) * 0.0;
      const m = (st.clock / 60) % 60;
      const h = (st.clock / 3600) % 12;
      sH.rotation.z = -sec * 6 * (Math.PI / 180) + Math.sin((st.clock % 1) * 18) * 0.02 * (1 - (st.clock % 1));
      mH.rotation.z = -m * 6 * (Math.PI / 180);
      hH.rotation.z = -h * 30 * (Math.PI / 180);
    });
  }

  /* ---------------------------------------------------------------- */
  private buildOutside() {
    // sky
    const skyTex = tex(512, 512, (c) => {
      const gr = c.createLinearGradient(0, 0, 0, 512);
      gr.addColorStop(0, "#080b24");
      gr.addColorStop(0.55, "#1a1f4f");
      gr.addColorStop(1, "#5b3a78");
      c.fillStyle = gr;
      c.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 70; i++) {
        c.fillStyle = `rgba(255,255,255,${0.3 + hash(i) * 0.6})`;
        c.fillRect(hash(i * 3.1) * 512, hash(i * 5.7) * 300, 2, 2);
      }
      c.fillStyle = "#f6efc8";
      c.beginPath();
      c.arc(400, 110, 26, 0, 6.3);
      c.fill();
      c.fillStyle = "#1a1f4f";
      c.beginPath();
      c.arc(412, 102, 24, 0, 6.3);
      c.fill();
    });
    this.skyMat = new THREE.MeshBasicMaterial({ map: skyTex, toneMapped: false });
    const sky = new THREE.Mesh(new THREE.PlaneGeometry(44, 26), this.skyMat);
    sky.position.set(0, 4, -18);
    this.g.add(sky);
    const city = (seed: number, hgt: number, base: string, win: string, density: number) =>
      tex(1024, 256, (c) => {
        c.clearRect(0, 0, 1024, 256);
        let x = 0;
        let i = 0;
        while (x < 1024) {
          const w = 50 + hash(seed + i) * 90;
          const h = hgt * (0.35 + hash(seed + i * 2.3) * 0.65);
          c.fillStyle = base;
          c.fillRect(x, 256 - h, w, h);
          for (let yy = 256 - h + 10; yy < 250; yy += 16)
            for (let xx = x + 8; xx < x + w - 8; xx += 14)
              if (hash(seed + xx * 0.37 + yy * 1.7) < density) {
                c.fillStyle = hash(xx + yy) < 0.7 ? win : "#9fd8ff";
                c.fillRect(xx, yy, 7, 9);
              }
          x += w + 4;
          i++;
        }
      });
    const far = new THREE.Mesh(new THREE.PlaneGeometry(34, 8.5), new THREE.MeshBasicMaterial({ map: city(1, 230, "#1c1c44", "#ffd783", 0.35), transparent: true, toneMapped: false }));
    far.position.set(0, 1.8, -14);
    this.g.add(far);
    const mid = new THREE.Mesh(new THREE.PlaneGeometry(24, 6), new THREE.MeshBasicMaterial({ map: city(9, 200, "#2a2358", "#ffcc66", 0.45), transparent: true, toneMapped: false }));
    mid.position.set(0, 1.3, -11.5);
    mid.scale.setScalar(1.25);
    this.g.add(mid);
    this.anims.push((t) => {
      far.position.x = Math.sin(t * 0.02) * 0.2;
      mid.position.x = Math.sin(t * 0.03) * 0.3;
    });
    // street + cars + umbrellas
    const street = new THREE.Mesh(new THREE.PlaneGeometry(30, 3), new THREE.MeshBasicMaterial({ color: 0x14122c }));
    street.rotation.x = -Math.PI / 2;
    street.position.set(0, 0.05, -7.7);
    this.g.add(street);
    const sw = new THREE.Mesh(new THREE.PlaneGeometry(30, 1.2), new THREE.MeshBasicMaterial({ color: 0x3a3558 }));
    sw.rotation.x = -Math.PI / 2;
    sw.position.set(0, 0.06, -5.55);
    this.g.add(sw);
    const cars: { g: THREE.Group; v: number; x0: number }[] = [];
    const cc = [0xd9433b, 0xf2c230, 0x4aa3df, 0xeeeeee, 0x7cc47a];
    for (let i = 0; i < 5; i++) {
      const c = new THREE.Group();
      const dir = i % 2 ? -1 : 1;
      const body = mesh(G.box(0.9, 0.22, 0.4, 0.06), cc[i], { outline: 0.5, cast: false });
      body.position.y = 0.2;
      const top = mesh(G.box(0.48, 0.18, 0.36, 0.06), cc[i], { outline: 0.5, cast: false });
      top.position.set(-0.05 * dir, 0.38, 0);
      c.add(body, top);
      for (const s of [-1, 1]) {
        const hl = glow(new THREE.SphereGeometry(0.035, 8, 6), dir > 0 ? 0xfff2b0 : 0xff3b3b);
        hl.position.set(0.46 * dir, 0.22, s * 0.13);
        c.add(hl);
        const gl = soft(0.8, 0.35, dir > 0 ? 0xfff2b0 : 0xff4040, 0.6);
        gl.position.set(0.7 * dir, 0.2, s * 0.13);
        gl.rotation.y = Math.PI / 2;
        c.add(gl);
      }
      c.position.set(0, 0.06, -8.1 + (i % 2 ? 0.45 : -0.1));
      cars.push({ g: c, v: dir * (1.5 + hash(i) * 1.2), x0: hash(i + 4) * 16 - 8 });
      this.g.add(c);
    }
    this.anims.push((t) => {
      for (const c of cars) {
        const span = 16;
        c.g.position.x = ((((c.x0 + c.v * t) % span) + span + span / 2) % span) - span / 2;
      }
    });
    const umb: { g: THREE.Group; v: number; x0: number }[] = [];
    const uc = [0xe8508a, 0x35b8c8, 0xf0a030];
    for (let i = 0; i < 3; i++) {
      const g = new THREE.Group();
      const body = mesh(G.capsule(0.06, 0.28, 8), 0x2b2b44, { outline: 0.6, cast: false });
      body.position.y = 0.3;
      const head = mesh(G.sphere(0.05), 0xdca47c, { outline: 0.6, cast: false });
      head.position.y = 0.56;
      const dome = mesh(new THREE.SphereGeometry(0.22, 14, 8, 0, 6.3, 0, 1.2), uc[i], { outline: 0.7, cast: false });
      dome.position.y = 0.66;
      g.add(body, head, dome);
      g.position.set(0, 0.06, -5.55);
      umb.push({ g, v: (i % 2 ? -1 : 1) * (0.5 + 0.2 * i), x0: i * 4 - 4 });
      this.g.add(g);
    }
    this.anims.push((t) => {
      for (const u of umb) {
        u.g.position.x = ((((u.x0 + u.v * t) % 12) + 18) % 12) - 6;
        u.g.position.y = 0.06 + Math.abs(Math.sin(t * 6 + u.x0)) * 0.015;
      }
    });
    // street lamp + shops
    const lamp = new THREE.Group();
    lamp.add(mesh(G.cyl(0.03, 0.04, 1.8, 8), 0x2b2b44, { outline: 0.5, cast: false }));
    lamp.children[0].position.y = 0.9;
    const bulb = glow(new THREE.SphereGeometry(0.09, 10, 8), 0xfff0b0);
    bulb.position.y = 1.85;
    lamp.add(bulb);
    const halo = soft(1.4, 1.4, 0xffe9a0, 0.6);
    halo.position.y = 1.85;
    lamp.add(halo);
    lamp.position.set(0.3, 0.06, -5.3);
    this.g.add(lamp);
    this.glowSprites.push(halo);
    for (let i = 0; i < 6; i++) {
      const s = glow(new THREE.PlaneGeometry(0.8 + hash(i) * 0.6, 0.35), [0xff5a7a, 0x4ad2ff, 0xffd34a, 0x7dff9a, 0xff9a3c, 0xc07bff][i], 0.9);
      s.position.set(-5 + i * 2 + hash(i * 3), 0.9 + hash(i * 7) * 0.9, -9.6);
      this.g.add(s);
    }
    // tree
    const tree = new THREE.Group();
    tree.add(mesh(G.cyl(0.07, 0.11, 1.6, 8), 0x3b2a2a, { outline: 0.6, cast: false }));
    tree.children[0].position.y = 0.8;
    const leaves: THREE.Mesh[] = [];
    for (let i = 0; i < 7; i++) {
      const l = mesh(G.sphere(0.34 + hash(i) * 0.18), [0x2f8f5a, 0x3aa56a, 0x267a4c][i % 3], { outline: 0.7, cast: false });
      l.position.set((hash(i * 2) - 0.5) * 0.8, 1.7 + hash(i * 3) * 0.7, (hash(i * 5) - 0.5) * 0.5);
      tree.add(l);
      leaves.push(l);
    }
    tree.position.set(1.55, 0.06, -3.6);
    this.g.add(tree);
    this.anims.push((t, _d, st) => {
      tree.rotation.z = Math.sin(t * 1.3) * 0.02 * (1 + st.gust * 2);
      leaves.forEach((l, i) => {
        l.position.x += Math.sin(t * 2.1 + i) * 0.0008;
        l.scale.setScalar(1 + Math.sin(t * 2.6 + i * 1.7) * 0.03);
      });
    });
    // rain (outside)
    const N = 900;
    this.rainPos = new Float32Array(N * 6);
    for (let i = 0; i < N; i++) {
      const x = -0.4 + hash(i) * 8,
        y = hash(i * 1.7) * 9 - 1,
        z = -2.7 - hash(i * 2.9) * 10;
      this.rainPos.set([x, y, z, x - 0.02, y - 0.35, z], i * 6);
    }
    const rg = new THREE.BufferGeometry();
    rg.setAttribute("position", new THREE.BufferAttribute(this.rainPos, 3));
    this.rainMat = new THREE.LineBasicMaterial({ color: 0xbcd6ff, transparent: true, opacity: 0.55 });
    this.rain = new THREE.LineSegments(rg, this.rainMat);
    this.rain.frustumCulled = false;
    this.g.add(this.rain);
    this.anims.push((t, dt, st) => {
      const p = this.rainPos;
      const sp = 9 * dt * (0.3 + st.rain * 0.8);
      for (let i = 0; i < N; i++) {
        const o = i * 6;
        const k = 0.6 + hash(i * 3.3) * 0.7;
        p[o + 1] -= sp * k;
        p[o + 4] = p[o + 1] - 0.3 * k;
        if (p[o + 4] < -1.2) {
          p[o + 1] += 9.4;
          p[o + 4] = p[o + 1] - 0.3 * k;
        }
      }
      (rg.attributes.position as THREE.BufferAttribute).needsUpdate = true;
      this.rainMat.opacity = 0.15 + 0.5 * st.rain;
      this.rain.visible = st.rain > 0.02;
      void t;
    });
  }

  /* ---------------------------------------------------------------- */
  private buildWindowStuff() {
    const { x0, x1, y0, y1 } = this.windowBox;
    const cx = (x0 + x1) / 2,
      cy = (y0 + y1) / 2,
      zw = -2.46;
    const f = 0xf0ebdd;
    this.box(x1 - x0 + 0.16, 0.08, 0.14, cx, y0 - 0.04, zw, f, { ol: 0.5 });
    this.box(x1 - x0 + 0.16, 0.08, 0.14, cx, y1 + 0.04, zw, f, { ol: 0.5 });
    this.box(0.08, y1 - y0, 0.14, x0 - 0.04, cy, zw, f, { ol: 0.5 });
    this.box(0.08, y1 - y0, 0.14, x1 + 0.04, cy, zw, f, { ol: 0.5 });
    this.box(0.04, y1 - y0, 0.08, cx, cy, zw, f, { ol: 0.4, cast: false });
    this.box(x1 - x0, 0.04, 0.08, cx, cy + 0.15, zw, f, { ol: 0.4, cast: false });
    this.box(x1 - x0 + 0.34, 0.05, 0.3, cx, y0 - 0.08, zw + 0.1, f, { ol: 0.5 });
    // glass (faint) + droplets sliding
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, y1 - y0), new THREE.MeshBasicMaterial({ color: 0xaed4ff, transparent: true, opacity: 0.07, depthWrite: false }));
    glass.position.set(cx, cy, zw + 0.01);
    this.g.add(glass);
    const drops: { m: THREE.Mesh; x: number; v: number; ph: number }[] = [];
    for (let i = 0; i < 16; i++) {
      const m = glow(new THREE.SphereGeometry(0.011, 8, 6).scale(0.8, 1.8, 0.5), 0xdaf0ff, 0.65);
      m.position.z = zw + 0.015;
      this.g.add(m);
      drops.push({ m, x: x0 + 0.05 + hash(i * 7) * (x1 - x0 - 0.1), v: 0.04 + hash(i) * 0.12, ph: hash(i * 3) * 10 });
    }
    this.anims.push((t, _d, st) => {
      for (const d of drops) {
        const yy = y1 - ((t * d.v * (0.4 + st.rain) + d.ph) % (y1 - y0 + 0.1));
        d.m.position.set(d.x + Math.sin(t * 2 + d.ph) * 0.004, yy, zw + 0.015);
        d.m.visible = st.rain > 0.05;
      }
    });
    // curtains
    const mkCurtain = (xa: number, xb: number, col: number, dir: number) => {
      const w = xb - xa,
        h = 2.0;
      const geo = new THREE.PlaneGeometry(w, h, 16, 20);
      const base = geo.attributes.position.array.slice() as Float32Array;
      const m = new THREE.Mesh(geo, new THREE.MeshToonMaterial({ color: col, side: THREE.DoubleSide, gradientMap: gradientMap() }));
      m.castShadow = true;
      m.receiveShadow = true;
      m.position.set((xa + xb) / 2, 2.45 - h / 2, -2.33);
      this.g.add(m);
      const rod = mesh(G.cyl(0.015, 0.015, w + 0.2, 8), 0x2b2236, { outline: 0.5, cast: false });
      rod.rotation.z = Math.PI / 2;
      rod.position.set((xa + xb) / 2, 2.47, -2.33);
      this.g.add(rod);
      this.anims.push((t, _d, st) => {
        const p = geo.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < p.count; i++) {
          const x0_ = base[i * 3],
            y0_ = base[i * 3 + 1];
          const yn = 1 - (y0_ + h / 2) / h; // 0 at top
          const fold = Math.sin(x0_ * 26 + yn * 1.2) * 0.022;
          const wind = (Math.sin(t * 1.1 + yn * 2.2 + dir) * 0.5 + 0.5) * (0.05 + st.gust * 0.12) * yn * yn;
          p.setXYZ(i, x0_ - dir * wind * 0.4, y0_, fold * (0.4 + yn) + wind + Math.sin(t * 2.3 + x0_ * 5) * 0.004 * yn);
        }
        p.needsUpdate = true;
        geo.computeVertexNormals();
      });
    };
    mkCurtain(-1.05, -0.55, 0xe6a23c, 1);
    mkCurtain(1.05, 1.55, 0xe6a23c, -1);
    // string lights
    const cols = [0xff5a7a, 0x4ad2ff, 0xffd34a, 0x7dff9a, 0xff9a3c, 0xc07bff];
    for (let i = 0; i < 13; i++) {
      const u = i / 12;
      const x = lerp(-0.9, 1.4, u);
      const y = 2.62 - Math.sin(u * Math.PI) * 0.12 - (i % 2) * 0.04;
      const b = glow(new THREE.SphereGeometry(0.022, 8, 6), cols[i % 6]);
      b.position.set(x, y, -2.4);
      this.g.add(b);
      this.bulbs.push(b);
    }
    const wire = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(-0.9, 2.62, -2.41), new THREE.Vector3(0.25, 2.47, -2.41), new THREE.Vector3(1.4, 2.62, -2.41)]), 20, 0.004, 4), new THREE.MeshBasicMaterial({ color: 0x1b1020 }));
    this.g.add(wire);
    this.anims.push((t, _d, st) => {
      this.bulbs.forEach((b, i) => {
        const base = 0.55 + 0.45 * Math.sin(t * 2 + i * 0.8);
        const partyK = 0.35 + 0.65 * Math.max(0, Math.sin(t * 8.7 + i * 0.5)) + st.beat * 0.5;
        const k = lerp(base, partyK, st.party);
        (b.material as THREE.MeshBasicMaterial).color.setHex(cols[(i + Math.floor(t * (st.party ? 4 : 0.4))) % 6]).multiplyScalar(0.35 + 0.65 * k);
        b.scale.setScalar(0.9 + k * 0.5);
      });
      this.skyMat.color.setScalar(1 + st.flash * 1.6);
    });
  }

  /* ---------------------------------------------------------------- */
  private buildFurniture() {
    // ceiling fan
    const fan = new THREE.Group();
    fan.position.set(-0.2, 2.5, -0.3);
    const rod = mesh(G.cyl(0.015, 0.015, 0.3, 8), 0x2b2236, { outline: 0.5 });
    rod.position.y = 0.2;
    fan.add(rod);
    const hub = mesh(G.cyl(0.09, 0.11, 0.1, 18), 0xd6cfc0, { outline: 0.6 });
    fan.add(hub);
    const blades = new THREE.Group();
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const bl = mesh(G.box(0.55, 0.012, 0.13, 0.01), i % 2 ? 0xa05a37 : 0xb4673f, { outline: 0.6 });
      bl.position.set(Math.cos(a) * 0.4, -0.02, Math.sin(a) * 0.4);
      bl.rotation.y = -a;
      bl.rotation.x = 0.08;
      blades.add(bl);
    }
    fan.add(blades);
    this.g.add(fan);
    let ang = 0;
    this.anims.push((_t, dt, st) => {
      ang += st.fan * dt;
      blades.rotation.y = ang;
    });
    // sofa
    const sx = 1.45,
      sz = -1.85;
    const sofa = 0xa63d4a,
      cush = 0xc4525f;
    this.box(1.9, 0.26, 0.8, sx, 0.2, sz, sofa, { r: 0.05 });
    this.box(1.9, 0.62, 0.2, sx, 0.52, sz - 0.3, sofa, { r: 0.06 });
    this.box(0.2, 0.42, 0.8, sx - 0.95, 0.4, sz, sofa, { r: 0.06 });
    this.box(0.2, 0.42, 0.8, sx + 0.95, 0.4, sz, sofa, { r: 0.06 });
    for (let i = 0; i < 3; i++) this.box(0.52, 0.12, 0.62, sx - 0.55 + i * 0.55, 0.39, sz + 0.03, cush, { r: 0.05 });
    this.box(0.3, 0.3, 0.1, sx + 0.35, 0.62, sz - 0.12, 0xf3d9b1, { r: 0.05 }).rotation.set(-0.2, 0.3, 0.2);
    for (const x of [-0.8, 0.8]) for (const z of [-0.3, 0.3]) this.box(0.06, 0.08, 0.06, sx + x, 0.04, sz + z, 0x2b2236, { ol: 0.4 });
    // side table + lamp
    const tb = mesh(G.cyl(0.24, 0.24, 0.04, 24), 0xf0ebdd, { outline: 0.7 });
    this.add(tb, 0.6, 0.6, 0.15);
    this.add(mesh(G.cyl(0.03, 0.03, 0.6, 8), 0x2b2236, { outline: 0.5 }), 0.6, 0.3, 0.15);
    this.add(mesh(G.cyl(0.16, 0.18, 0.02, 20), 0x2b2236, { outline: 0.5 }), 0.6, 0.01, 0.15);
    const lampG = new THREE.Group();
    lampG.position.set(0.72, 0.62, 0.02);
    lampG.add(mesh(G.cyl(0.05, 0.06, 0.03, 14), 0x2b2236, { outline: 0.5 }));
    const stem = mesh(G.cyl(0.012, 0.012, 0.3, 8), 0xf2c230, { outline: 0.5 });
    stem.position.y = 0.16;
    lampG.add(stem);
    const shade = new THREE.Mesh(G.cyl(0.07, 0.13, 0.16, 20), new THREE.MeshBasicMaterial({ color: 0xffd58a, toneMapped: false }));
    shade.position.y = 0.36;
    lampG.add(shade);
    const halo = soft(1.2, 1.2, 0xffb35a, 0.55);
    halo.position.set(0, 0.36, 0.1);
    lampG.add(halo);
    this.glowSprites.push(halo);
    this.g.add(lampG);
    this.anims.push((t, _d, st) => {
      const fl = st.lamp * (0.85 + 0.15 * noise(t * 9) + (hash(Math.floor(t * 14)) > 0.93 ? -0.35 : 0));
      (shade.material as THREE.MeshBasicMaterial).color.setRGB(1, 0.84 * fl, 0.54 * fl * fl).multiplyScalar(0.55 + 0.45 * fl);
      (halo.material as THREE.MeshBasicMaterial).opacity = 0.5 * fl * (1 + st.beat * 0.6);
    });
    // coffee table w/ candle
    this.box(0.9, 0.05, 0.5, 1.45, 0.36, -0.7, 0xf0ebdd, { r: 0.02 });
    for (const x of [-0.4, 0.4]) for (const z of [-0.2, 0.2]) this.box(0.05, 0.34, 0.05, 1.45 + x, 0.17, -0.7 + z, 0x2b2236, { ol: 0.4 });
    const can = mesh(G.cyl(0.032, 0.032, 0.12, 12), 0xd9433b, { outline: 0.6 });
    this.add(can, 1.25, 0.445, -0.7);
    const can2 = mesh(G.cyl(0.032, 0.032, 0.12, 12), 0x4aa3df, { outline: 0.6 });
    this.add(can2, 1.33, 0.445, -0.62);
    const cand = mesh(G.cyl(0.04, 0.04, 0.1, 12), 0xfff3dc, { outline: 0.6 });
    this.add(cand, 1.7, 0.435, -0.72);
    const flame = glow(new THREE.SphereGeometry(0.018, 8, 6).scale(0.7, 1.5, 0.7), 0xffc24a);
    flame.position.set(1.7, 0.51, -0.72);
    this.g.add(flame);
    this.anims.push((t) => {
      flame.scale.set(1 + Math.sin(t * 17) * 0.1, 1 + Math.sin(t * 23 + 1) * 0.2, 1);
      flame.position.x = 1.7 + Math.sin(t * 9) * 0.002;
    });
    // shelf + books + plant on back wall
    this.box(1.2, 0.04, 0.2, 1.8, 1.5, -2.37, 0xf0ebdd, { ol: 0.5 });
    const bc = [0xd9433b, 0x4aa3df, 0xf2c230, 0x7cc47a, 0x9b5de5];
    for (let i = 0; i < 5; i++) this.box(0.05, 0.2 + hash(i) * 0.06, 0.14, 1.35 + i * 0.06, 1.62 + hash(i) * 0.03, -2.37, bc[i], { ol: 0.4, cast: false });
    const pot = mesh(G.cyl(0.07, 0.055, 0.1, 12), 0xe8772e, { outline: 0.6 });
    this.add(pot, 2.1, 1.57, -2.37);
    const shLeaves: THREE.Mesh[] = [];
    for (let i = 0; i < 5; i++) {
      const l = mesh(G.sphere(0.03, 0.12, 0.03, 8), 0x3aa56a, { outline: 0.6, cast: false });
      l.position.set(2.1 + (i - 2) * 0.03, 1.72, -2.37);
      l.rotation.z = (i - 2) * 0.35;
      this.g.add(l);
      shLeaves.push(l);
    }
    this.anims.push((t) => shLeaves.forEach((l, i) => (l.rotation.z = (i - 2) * 0.35 + Math.sin(t * 1.5 + i) * 0.06)));
    // neon sign
    const neon = tex(512, 220, (c) => {
      c.clearRect(0, 0, 512, 220);
      c.font = "900 150px 'Noto Sans Bengali', sans-serif";
      c.textAlign = "center";
      c.shadowColor = "#ff3da4";
      c.shadowBlur = 36;
      c.fillStyle = "#ffe3f3";
      c.fillText("২০২৬", 256, 160);
      c.shadowBlur = 0;
      c.strokeStyle = "#ff4db0";
      c.lineWidth = 6;
      c.strokeText("২০২৬", 256, 160);
    });
    this.neonMat = new THREE.MeshBasicMaterial({ map: neon, transparent: true, toneMapped: false, depthWrite: false });
    const nm = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 0.45), this.neonMat);
    nm.position.set(1.6, 1.98, -2.42);
    this.g.add(nm);
    this.anims.push((t, _d, st) => {
      this.neonMat.opacity = (0.8 + 0.2 * Math.sin(t * 3)) * (hash(Math.floor(t * 20)) > 0.96 ? 0.5 : 1) + st.beat * 0.2;
    });
    // foreground plant
    const fp = new THREE.Group();
    fp.position.set(-1.05, 0, 1.55);
    const pot2 = mesh(G.cyl(0.17, 0.12, 0.3, 16), 0xf0ebdd, { outline: 0.8 });
    pot2.position.y = 0.15;
    fp.add(pot2);
    const fl: THREE.Mesh[] = [];
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      const l = new THREE.Group();
      l.position.set(0, 0.3, 0);
      l.rotation.y = a;
      const leaf = mesh(G.sphere(0.05, 0.3, 0.12, 10), [0x2f8f5a, 0x3aa56a][i % 2], { outline: 0.9 });
      leaf.position.set(0, 0.26, 0.06);
      l.add(leaf);
      l.rotation.x = 0.35 + (i % 3) * 0.12;
      l.rotation.order = "YXZ";
      fp.add(l);
      fl.push(leaf);
    }
    this.g.add(fp);
    this.anims.push((t, _d, st) => fp.children.forEach((c, i) => {
      if (i > 0) c.rotation.x = 0.35 + ((i - 1) % 3) * 0.12 + Math.sin(t * 1.6 + i) * 0.04 * (1 + st.gust * 2);
    }));
    // frames on left wall
    for (let i = 0; i < 2; i++) {
      this.box(0.04, 0.5, 0.4, -2.58, 1.6, -0.8 + i * 0.7, 0x39314a, { ol: 0.5 });
      this.box(0.02, 0.4, 0.3, -2.56, 1.6, -0.8 + i * 0.7, [0xf2c230, 0x4aa3df][i], { ol: false, cast: false });
    }
  }

  /* ---------------------------------------------------------------- */
  private buildProps() {
    // cup
    const mug = mesh(G.cyl(0.04, 0.034, 0.09, 18), 0xfff8e6, { outline: 0.8 });
    this.cup.add(mug);
    const hdl = mesh(G.torus(0.027, 0.007, Math.PI, 12), 0xfff8e6, { outline: 0.6 });
    hdl.position.set(-0.04, 0, 0);
    hdl.rotation.set(0, 0, Math.PI / 2);
    this.cup.add(hdl);
    const cof = glow(new THREE.CircleGeometry(0.035, 16), 0x4a2a1a);
    cof.rotation.x = -Math.PI / 2;
    cof.position.y = 0.04;
    this.cup.add(cof);
    for (let i = 0; i < 3; i++) {
      const s = glow(new THREE.PlaneGeometry(0.03, 0.06), 0xffffff, 0.4);
      this.cup.add(s);
      this.steam.push(s);
    }
    this.cup.position.copy(this.cupHome);
    this.g.add(this.cup);
    this.anims.push((t) => {
      this.steam.forEach((s, i) => {
        const ph = (t * 0.5 + i / 3) % 1;
        s.position.set(Math.sin(t * 3 + i * 2) * 0.012, 0.05 + ph * 0.12, 0);
        s.scale.setScalar(0.6 + ph);
        (s.material as THREE.MeshBasicMaterial).opacity = 0.45 * Math.sin(ph * Math.PI);
        s.quaternion.identity();
      });
    });
    // paper
    const pp = mesh(G.box(0.2, 0.003, 0.28, 0.001), 0xffffff, { outline: 0.5, cast: false });
    this.paper.add(pp);
    for (let i = 0; i < 7; i++) {
      const ln = glow(new THREE.PlaneGeometry(0.15, 0.003), 0x3b4a7a);
      ln.rotation.x = -Math.PI / 2;
      ln.position.set(0, 0.0022, -0.1 + i * 0.03);
      this.paper.add(ln);
    }
    this.paper.visible = false;
    // popcorn
    this.bowl = new THREE.Group();
    this.bowl.add(mesh(new THREE.SphereGeometry(0.11, 16, 8, 0, 6.3, Math.PI / 2, Math.PI / 2), 0xe8508a, { outline: 0.8 }));
    for (let i = 0; i < 7; i++) {
      const k = mesh(G.sphere(0.03), 0xfff0c0, { outline: 0.7, cast: false });
      k.position.set((hash(i) - 0.5) * 0.12, -0.01 + hash(i * 3) * 0.03, (hash(i * 7) - 0.5) * 0.12);
      this.bowl.add(k);
    }
    this.g.add(this.bowl);
    for (let i = 0; i < 22; i++) {
      const k = mesh(G.sphere(0.026 + hash(i) * 0.01), 0xfff0c0, { outline: 0.7, cast: false });
      k.visible = false;
      this.g.add(k);
      this.popcorn.push(k);
    }
  }

  /* ---------------------------------------------------------------- */
  private buildCat() {
    const fur = 0xf08a3c,
      cream = 0xfbe7c6,
      dark = 0xc4601f;
    const c = new THREE.Group();
    const body = mesh(G.sphere(0.12, 0.15, 0.13, 16), fur, { outline: 0.9 });
    body.position.set(0, 0.15, 0);
    body.rotation.x = -0.35;
    c.add(body);
    const belly = mesh(G.sphere(0.07, 0.1, 0.05, 12), cream, { outline: false });
    belly.position.set(0, 0.14, 0.085);
    belly.rotation.x = -0.35;
    c.add(belly);
    const head = new THREE.Group();
    head.position.set(0, 0.34, 0.05);
    c.add(head);
    head.add(mesh(G.sphere(0.095, 0.085, 0.085, 18), fur, { outline: 1 }));
    for (const s of [1, -1]) {
      const ear = mesh(G.cone(0.04, 0.08, 4), fur, { outline: 0.8 });
      ear.position.set(s * 0.06, 0.09, 0);
      ear.rotation.z = -s * 0.3;
      head.add(ear);
      this.catParts[s > 0 ? "earL" : "earR"] = ear;
      const inner = glow(new THREE.ConeGeometry(0.022, 0.05, 4), 0xff9fb0);
      inner.position.set(0, -0.005, 0.018);
      ear.add(inner);
      const eg = new THREE.Group();
      eg.position.set(s * 0.038, 0.012, 0.073);
      head.add(eg);
      const eye = mesh(G.sphere(0.021, 0.026, 0.012, 10), 0xcfe86a, { outline: false, cast: false });
      eg.add(eye);
      const pup = glow(new THREE.SphereGeometry(0.0085, 8, 6).scale(0.6, 1.6, 0.5), 0x111111);
      pup.position.z = 0.009;
      eg.add(pup);
      const lid = mesh(G.sphere(0.024, 0.028, 0.016, 10), fur, { outline: false, cast: false });
      lid.position.z = 0.003;
      lid.scale.y = 0.01;
      eg.add(lid);
      this.catParts[s > 0 ? "lidL" : "lidR"] = lid;
      this.catParts[s > 0 ? "eyeL" : "eyeR"] = eg;
      for (let w = 0; w < 3; w++) {
        const wh = glow(new THREE.PlaneGeometry(0.07, 0.003), 0xffffff, 0.8);
        wh.position.set(s * 0.085, -0.025 - w * 0.01, 0.075);
        wh.rotation.z = s * (0.2 - w * 0.2);
        head.add(wh);
      }
    }
    const nose = glow(new THREE.SphereGeometry(0.01, 8, 6), 0xff7a95);
    nose.position.set(0, -0.012, 0.083);
    head.add(nose);
    const mz = mesh(G.sphere(0.035, 0.026, 0.02, 10), cream, { outline: false, cast: false });
    mz.position.set(0, -0.026, 0.07);
    head.add(mz);
    this.catParts.head = head;
    // front legs
    for (const s of [1, -1]) {
      const leg = mesh(G.limb(0.035, 0.03, 0.15, 8), fur, { outline: 0.8 });
      leg.position.set(s * 0.06, 0.18, 0.09);
      leg.rotation.x = 0.1;
      c.add(leg);
      const paw = mesh(G.sphere(0.034, 0.022, 0.04, 8), cream, { outline: 0.7, cast: false });
      paw.position.set(s * 0.06, 0.03, 0.1);
      c.add(paw);
      this.catParts[s > 0 ? "legL" : "legR"] = leg;
      const haunch = mesh(G.sphere(0.06, 0.07, 0.1, 10), fur, { outline: 0.8 });
      haunch.position.set(s * 0.09, 0.07, -0.03);
      c.add(haunch);
    }
    // tail: chain
    const tail = new THREE.Group();
    tail.position.set(0, 0.06, -0.12);
    c.add(tail);
    let parent: THREE.Group = tail;
    const segs: THREE.Group[] = [];
    for (let i = 0; i < 6; i++) {
      const sgm = new THREE.Group();
      sgm.position.set(0, 0, i === 0 ? 0 : -0.05);
      sgm.add(mesh(G.limb(0.02 - i * 0.002, 0.018 - i * 0.002, 0.055, 8).clone().rotateX(Math.PI / 2), i % 2 ? dark : fur, { outline: 0.7, cast: false }));
      parent.add(sgm);
      parent = sgm;
      segs.push(sgm);
    }
    this.catParts.tail = tail;
    this.cat = c;
    this.g.add(c);
    const base = new THREE.Vector3(2.02, 0.45, -1.85);
    c.position.copy(base);
    c.rotation.y = -0.25;
    this.anims.push((t, dt, st) => {
      const tw = st.twist;
      const dtj = t - tw;
      c.visible = !(dtj > 4.2);
      const hv = st.hero;
      // idle
      let puff = 1;
      let hx = 0,
        hy = 0;
      const toHero = new THREE.Vector3(hv.x - c.position.x, 0, hv.z - c.position.z);
      const yawTo = Math.atan2(toHero.x, toHero.z) - c.rotation.y;
      hx = clamp(yawTo, -0.9, 0.9);
      hy = -0.05;
      head.rotation.y += (hx * 0.8 - head.rotation.y) * Math.min(1, dt * 4);
      head.rotation.x += (hy - head.rotation.x) * Math.min(1, dt * 4);
      const earTw = hash(Math.floor(t * 0.7)) > 0.75 ? Math.sin(t * 40) * 0.25 : 0;
      (this.catParts.earL as THREE.Object3D).rotation.z = -0.3 + earTw;
      (this.catParts.earR as THREE.Object3D).rotation.z = 0.3;
      const bl = (() => {
        const ph = (t * 0.33 + 0.2) % 1;
        return ph < 0.03 ? Math.sin((ph / 0.03) * Math.PI) : 0;
      })();
      (this.catParts.lidL as THREE.Object3D).scale.y = 0.01 + bl * 0.99 + (dtj > 0 ? -0.0 : 0);
      (this.catParts.lidR as THREE.Object3D).scale.y = 0.01 + bl * 0.99;
      let tailA = Math.sin(t * 1.6) * 0.5;
      let tailUp = 0.6;
      if (dtj > 0) {
        // startled: puff, ears flat, jump & run
        const jumpT = clamp((dtj - 0.28) / 0.5);
        puff = 1 + 0.35 * Math.exp(-dtj * 1.2) * smooth(dtj / 0.1);
        (this.catParts.earL as THREE.Object3D).rotation.z = -1.1;
        (this.catParts.earR as THREE.Object3D).rotation.z = 1.1;
        tailUp = 1.6;
        tailA = Math.sin(t * 26) * 0.3;
        (this.catParts.lidL as THREE.Object3D).scale.y = 0.01;
        (this.catParts.lidR as THREE.Object3D).scale.y = 0.01;
        if (dtj < 0.28) {
          c.position.copy(base);
          c.position.y += Math.sin((dtj / 0.28) * Math.PI) * 0.03;
        } else if (dtj < 0.78) {
          c.position.x = lerp(base.x, 2.7, jumpT);
          c.position.y = base.y + Math.sin(jumpT * Math.PI) * 0.45 - (0.45 - 0.03) * smooth(jumpT) * 0.98;
          c.position.z = base.z + jumpT * 1.0;
          c.rotation.y = lerp(-0.25, Math.PI / 2 - 0.2, smooth(jumpT));
          body.rotation.x = -0.35 + jumpT * 0.9;
        } else {
          const rt = dtj - 0.78;
          c.position.x = 2.7 + rt * rt * 5.5;
          c.position.z = base.z + 1.0 + rt * 0.3;
          c.position.y = 0.0 + Math.abs(Math.sin(rt * 20)) * 0.07;
          body.rotation.x = 0.55;
        }
        const run = dtj > 0.78 ? 1 : 0;
        (this.catParts.legL as THREE.Object3D).rotation.x = 0.1 + run * Math.sin(t * 20) * 0.9;
        (this.catParts.legR as THREE.Object3D).rotation.x = 0.1 - run * Math.sin(t * 20) * 0.9;
      } else {
        c.position.copy(base);
        c.position.y = base.y + Math.sin(t * 1.9) * 0.002;
        body.rotation.x = -0.35 + Math.sin(t * 1.9) * 0.015;
        (this.catParts.legL as THREE.Object3D).rotation.x = 0.1;
        (this.catParts.legR as THREE.Object3D).rotation.x = 0.1;
      }
      c.scale.setScalar(puff);
      segs.forEach((s, i) => {
        s.rotation.x = -tailUp * (i === 0 ? 1 : 0.18) + Math.sin(t * 2.2 - i * 0.7) * 0.12;
        s.rotation.y = i === 0 ? tailA * 0.6 : Math.sin(t * 2.0 - i * 0.8) * 0.18 + tailA * 0.1;
      });
      void this.catSpring;
    });
  }

  /* ---------------------------------------------------------------- */
  private buildFx() {
    const N = 3 * 70;
    this.fwPos = new Float32Array(N * 3);
    const col = new Float32Array(N * 3);
    const cs = [new THREE.Color(0xff5a7a), new THREE.Color(0xffd34a), new THREE.Color(0x66e0ff)];
    for (let i = 0; i < N; i++) {
      const c = cs[Math.floor(i / 70)];
      col.set([c.r, c.g, c.b], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(this.fwPos, 3));
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    this.fw = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.16, vertexColors: true, transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true }));
    this.fw.frustumCulled = false;
    this.g.add(this.fw);
    const centers = [new THREE.Vector3(0.1, 2.6, -11), new THREE.Vector3(1.0, 2.3, -10), new THREE.Vector3(-0.5, 2.9, -12)];
    this.anims.push((t, _d, st) => {
      let any = false;
      for (let b = 0; b < 3; b++) {
        const t0 = st.fw[b];
        for (let i = 0; i < 70; i++) {
          const o = (b * 70 + i) * 3;
          if (t0 === undefined || t < t0 || t > t0 + 2.2) {
            this.fwPos[o + 1] = -50;
            continue;
          }
          any = true;
          const u = t - t0;
          const a = hash(i * 2.1 + b) * Math.PI * 2,
            e = Math.acos(hash(i * 3.7 + b * 5) * 2 - 1);
          const sp = 1.6 + hash(i * 5.3) * 1.1;
          const dx = Math.sin(e) * Math.cos(a) * sp * u * (1 - u * 0.12);
          const dy = Math.cos(e) * sp * u * (1 - u * 0.12) - 0.5 * 1.3 * u * u;
          const dz = Math.sin(e) * Math.sin(a) * sp * u * 0.5;
          this.fwPos[o] = centers[b].x + dx;
          this.fwPos[o + 1] = centers[b].y + dy;
          this.fwPos[o + 2] = centers[b].z + dz;
        }
      }
      (this.fw.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
      this.fw.visible = any;
      void st;
    });
    // popcorn flight + bowl
    this.anims.push((t, _d, st) => {
      const tp = st.twist + 0.05;
      const friend = new THREE.Vector3(0.45, 0.66, -1.42);
      if (t < tp) {
        this.bowl.position.copy(friend);
        this.bowl.rotation.set(0, 0, 0);
        this.popcorn.forEach((k) => (k.visible = false));
        return;
      }
      const u = t - tp;
      this.bowl.position.set(friend.x + 0.5 * u, ballistic(friend.y, 3.4, u, 9.8, 0.3, 0.1), friend.z + 0.45 * u);
      this.bowl.rotation.set(u * 5, 0, u * 3);
      if (this.bowl.position.y <= 0.11) this.bowl.rotation.set(0.5 + Math.PI, 0, 0.2);
      this.popcorn.forEach((k, i) => {
        k.visible = true;
        const vx = (hash(i * 1.7) - 0.5) * 2.6 + 0.4,
          vy = 2.6 + hash(i * 2.3) * 2.8,
          vz = (hash(i * 3.1) - 0.2) * 2.0;
        const sp = Math.min(u, 1.6 + hash(i) * 0.4);
        k.position.set(friend.x + vx * sp * 0.6, ballistic(friend.y + 0.1, vy, u, 9.8, 0.3, 0.03), friend.z + vz * sp * 0.6);
        k.rotation.set(u * 6 * hash(i), u * 5, 0);
      });
    });
  }

  update(t: number, dt: number, st: WorldState) {
    this.door.rotation.y = -st.door;
    this.hallLight.visible = st.door > 0.02;
    for (const a of this.anims) a(t, dt, st);
  }
}
