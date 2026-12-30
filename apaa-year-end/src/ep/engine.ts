import * as THREE from "three";
import { Character, Design, STAND_Y } from "./character";
import { World } from "./world";
import { OL, makeLights, setMood, Rig, G, mesh } from "./toon";
import { Director } from "./episode";
import { total as videoTotal, toVideo } from "./timeline";
import { AudioEngine } from "./audio";
import { drawOverlay } from "./overlay";
import {
  EXPR, VIS, CirclePath, GESTURES, RUN, SADWALK, WALK, Walker, applyDance, applyJump, applySit, applyWalk, baseHands, breathing, evalExpr,
  gestureTarget, idleAlive, resetPose, restFeet, blinkAt, blinkTimes, ExprKey,
} from "./motion";
import { defaultFace } from "./face";

export const HERO: Design = {
  name: "শুভ (Shuvo)", scale: 0.9, skin: 0xc58a5b, lips: 0xa5524d, hair: 0x17131c, iris: 0x2e1b12, top: 0x1f7a80, topDark: 0x14575c,
  pants: 0x2f3e6e, shoes: 0xf4f1ea, sole: 0xd8cfc0, wide: 1, belly: 1, hairStyle: "swoop", sunglasses: true, chain: true,
};
export const FRIEND: Design = {
  name: "তুহিন (Tuhin)", scale: 0.86, skin: 0xe2a577, lips: 0xb85c58, hair: 0x3a2418, iris: 0x3b2616, top: 0xe8772e, topDark: 0xb85a1c,
  pants: 0x8a7a5a, shoes: 0x2b2b44, sole: 0xf0ebdd, wide: 1.1, belly: 1.12, hairStyle: "curly", beanie: 0xf2c230, roundGlasses: 0xc23b3b,
};

export type Mode = "sheet" | "test" | "episode";
export const FACE_STATES = ["neutral", "guilty", "teary", "sigh", "shock", "deadpan", "smirk", "savage", "laugh", "smile", "worry", "confused", "cringe", "holdLaugh", "proud"];
export const VISEMES = ["AA", "AO", "O", "OO", "EE", "E", "MBP", "SS", "TT"];
export const ACTIONS = ["idle", "walk", "sadwalk", "run", "jump", "dance", "sit", "gestures"];

export class Engine {
  gl: THREE.WebGLRenderer;
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(32, 9 / 16, 0.1, 80);
  rig: Rig;
  world: World;
  hero: Character;
  friend: Character;
  director: Director;
  audio = new AudioEngine();
  stage = new THREE.Group();
  ctx2d: CanvasRenderingContext2D;
  W = 720;
  H = 1280;
  mode: Mode = "episode";
  playing = false;
  t = 0;
  private wall = 0;
  private startT = 0;
  private last = 0;
  private raf = 0;
  private clock = 0;
  sheet = { who: "hero" as "hero" | "friend", view: "front", face: "neutral", gangster: false, yaw: 0 };
  test = { action: "walk" };
  onTime?: (t: number) => void;
  onEnd?: () => void;
  recording = false;
  private mr: MediaRecorder | null = null;
  private chunks: Blob[] = [];
  private onRecDone?: (b: Blob) => void;
  private testWalkers: Record<string, Walker>;
  private blinks = blinkTimes(11);
  private exprKeys: ExprKey[] = [{ t: 0, e: "neutral", k: 0 }];
  err = "";

  constructor(public out: HTMLCanvasElement) {
    this.gl = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: "high-performance" });
    this.gl.setPixelRatio(1);
    this.gl.shadowMap.enabled = true;
    this.gl.shadowMap.type = THREE.PCFShadowMap;
    this.gl.toneMapping = THREE.NoToneMapping;
    this.ctx2d = out.getContext("2d")!;
    this.rig = makeLights(this.scene);
    this.world = new World(this.scene);
    this.hero = new Character(HERO);
    this.friend = new Character(FRIEND);
    this.scene.add(this.hero.root, this.friend.root);
    this.director = new Director(this.hero, this.friend, this.world, this.rig, this.camera);
    // stage for sheet/test
    const floor = mesh(G.cyl(3.2, 3.2, 0.05, 64), 0xe8e2f4, { outline: 0.6, cast: false });
    floor.position.y = -0.025;
    const ring = mesh(G.cyl(1.5, 1.5, 0.052, 64), 0xd5cdee, { outline: false, cast: false });
    ring.position.y = -0.024;
    const back = new THREE.Mesh(new THREE.PlaneGeometry(30, 18), new THREE.MeshBasicMaterial({ color: 0xb9c6e8 }));
    back.position.set(0, 5, -9);
    this.stage.add(floor, ring, back);
    this.scene.add(this.stage);
    this.testWalkers = {
      walk: new Walker(new CirclePath(1.6), { ...WALK, closing: false }),
      sadwalk: new Walker(new CirclePath(1.6), { ...SADWALK, closing: false }),
      run: new Walker(new CirclePath(1.9), { ...RUN, closing: false }),
    };
    this.setSize(720, 1280);
    this.setMode("episode");
  }

  setSize(w: number, h: number) {
    this.W = w;
    this.H = h;
    this.gl.setSize(w, h, false);
    this.out.width = w;
    this.out.height = h;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  setMode(m: Mode) {
    this.mode = m;
    const ep = m === "episode";
    this.world.g.visible = ep;
    this.world.cup.visible = ep;
    this.world.paper.visible = false;
    this.stage.visible = !ep;
    this.scene.background = ep ? this.world.bg : new THREE.Color(0xb9c6e8);
    if (!ep) {
      this.stopPlayback();
      setMood(this.rig, 0xfff1de, 0.42, 0xaab4da, 0.6);
      this.hero.root.visible = this.sheet.who === "hero" || m === "test";
      this.friend.root.visible = m === "sheet" && this.sheet.who === "friend";
      this.camera.fov = 30;
      this.camera.updateProjectionMatrix();
    } else {
      this.hero.root.visible = true;
      this.friend.root.visible = true;
      this.hero.rootYaw = 0;
      this.render1(0);
    }
  }

  /* ---------------- transport ---------------- */
  play(from = this.t) {
    if (this.mode !== "episode") return;
    if (from >= videoTotal() - 0.05) from = 0;
    this.t = from;
    this.playing = true;
    this.wall = performance.now();
    this.startT = from;
    this.audio.ensure();
    this.audio.play(from, this.director.sfx);
  }
  pause() {
    this.playing = false;
    this.audio.stop();
  }
  stopPlayback() {
    this.playing = false;
    this.audio.stop();
  }
  seek(t: number) {
    this.t = Math.max(0, Math.min(videoTotal(), t));
    if (this.playing) this.play(this.t);
    else this.render1(0);
  }

  start() {
    const loop = (now: number) => {
      this.raf = requestAnimationFrame(loop);
      try {
        this.frame(now);
      } catch (e) {
        this.err = String((e as Error).stack || e);
        console.error(e);
        cancelAnimationFrame(this.raf);
      }
    };
    this.raf = requestAnimationFrame(loop);
  }
  dispose() {
    cancelAnimationFrame(this.raf);
    this.audio.stop();
    this.gl.dispose();
  }

  private frame(now: number) {
    const dt = Math.min(0.05, Math.max(0, (now - (this.last || now)) / 1000));
    this.last = now;
    this.clock += dt;
    if (this.mode === "episode") {
      let sdt = 0;
      if (this.playing) {
        const nt = this.startT + (performance.now() - this.wall) / 1000;
        sdt = Math.max(0, nt - this.t);
        this.t = nt;
        this.director.level = this.audio.ctx ? 0.25 + Math.min(1, this.audio.level() * 7) * 0.95 : 1;
        if (this.t >= videoTotal()) {
          this.t = videoTotal();
          this.playing = false;
          this.audio.stop();
          this.onEnd?.();
        }
        this.onTime?.(this.t);
      }
      this.render1(Math.min(0.05, sdt));
    } else if (this.mode === "sheet") this.updateSheet(dt);
    else this.updateTest(dt);
    this.present();
  }

  private render1(dt: number) {
    this.director.update(this.t, dt);
    this.present();
  }

  private present() {
    OL.tan.value = 2 * Math.tan((this.camera.fov * Math.PI) / 360);
    this.gl.render(this.scene, this.camera);
    const c = this.ctx2d;
    c.drawImage(this.gl.domElement, 0, 0, this.W, this.H);
    if (this.mode === "episode") drawOverlay(c, this.W, this.H, this.director.ts, this.director.overlay);
  }

  /* ---------------- character sheet ---------------- */
  private updateSheet(dt: number) {
    const s = this.sheet;
    const ch = s.who === "hero" ? this.hero : this.friend;
    const other = s.who === "hero" ? this.friend : this.hero;
    other.root.visible = false;
    ch.root.visible = true;
    const t = this.clock;
    resetPose(ch);
    ch.rootPos.set(0, 0, 0);
    ch.rootYaw = 0;
    restFeet(ch, 0, 0.1);
    baseHands(ch, t);
    idleAlive(ch, t, 2);
    for (let i = 0; i < 2; i++) {
      ch.hands[i].p.x += (i ? -1 : 1) * 0.02;
    }
    // face state
    const f = ch.faceP;
    if (s.face.startsWith("v:")) {
      const v = VIS[s.face.slice(2)];
      Object.assign(f, defaultFace());
      f.open = v.open;
      f.mouthW = v.w;
      f.pucker = v.pu;
      f.teeth = v.te;
      f.tongue = v.to;
      f.press = v.press;
      f.upLip = v.up;
    } else {
      this.exprKeys = [{ t: 0, e: s.face, k: 1, b: 0.01 }];
      evalExpr(this.exprKeys, 1, f);
    }
    f.blink = blinkAt(this.blinks, t);
    f.gazeX = 0;
    f.gazeY = 0;
    if (s.face === "teary") f.cry = 0.9;
    if (ch.glasses) ch.glasses.visible = s.gangster;
    if (ch.chainG) ch.chainG.visible = s.gangster;
    if (s.gangster && ch.glasses) ch.glasses.position.y = 0;
    ch.gazeTarget = this.camera.position.clone();
    ch.lookW = 0.7;
    // camera/view
    const cam = this.camera;
    let yaw = 0;
    const R = 4.6;
    if (s.view === "front") yaw = 0;
    else if (s.view === "side") yaw = Math.PI / 2;
    else if (s.view === "back") yaw = Math.PI;
    else if (s.view === "turn") yaw = t * 0.7;
    else if (s.view === "face34") yaw = 0.5;
    const face = s.view === "face" || s.view === "face34";
    const r = face ? 1.5 : R;
    cam.position.set(Math.sin(yaw) * r, face ? 1.58 : 1.0, Math.cos(yaw) * r);
    cam.lookAt(0, face ? 1.56 : 0.92, 0);
    cam.fov = face ? 26 : 30;
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld(true);
    ch.gazeTarget = s.view === "front" || face ? cam.position.clone() : new THREE.Vector3(0, 1.5, 4);
    ch.solve(dt, t);
    if (this.hero.root.visible) this.hero.root.visible = s.who === "hero";
  }

  /* ---------------- movement test ---------------- */
  private updateTest(dt: number) {
    const ch = this.hero;
    this.friend.root.visible = false;
    ch.root.visible = true;
    const t = this.clock;
    const a = this.test.action;
    resetPose(ch);
    ch.rootPos.set(0, 0, 0);
    ch.rootYaw = 0;
    const cam = this.camera;
    let sad = false;
    const f = ch.faceP;
    let ex = "smile";
    if (a === "walk" || a === "sadwalk" || a === "run") {
      const wk = this.testWalkers[a];
      const v = a === "walk" ? 1.25 : a === "sadwalk" ? 0.85 : 3.0;
      sad = a === "sadwalk";
      applyWalk(ch, wk, v * t, t, sad ? 1 : 0);
      ex = sad ? "guilty" : a === "run" ? "smile" : "neutral";
      const cx = ch.rootPos.x * 0.8;
      cam.position.set(cx, 1.35, 6.6 + ch.rootPos.z * 0.35);
      cam.lookAt(cx, 0.95, ch.rootPos.z * 0.5);
      cam.fov = a === "run" ? 40 : 34;
    } else {
      restFeet(ch, 0, 0.1);
      baseHands(ch, t);
      idleAlive(ch, t, 1);
      cam.position.set(0, 1.2, 5.0);
      cam.lookAt(0, 0.95, 0);
      cam.fov = 30;
      if (a === "jump") {
        applyJump(ch, t);
        ex = "laugh";
      } else if (a === "dance") {
        applyDance(ch, t);
        ex = "laugh";
        breathing(ch, t, 1);
      } else if (a === "sit") {
        ch.rootPos.set(0, 0.0, 0);
        applySit(ch, t, 0.46, 0.42);
        const seat = mesh(G.box(0.8, 0.46, 0.6, 0.05), 0xa63d4a, { outline: 0.7 });
        seat.position.set(0, 0.23 - 0.0, -0.1);
        seat.name = "seat";
        if (!this.stage.getObjectByName("seat")) this.stage.add(seat);
        ex = "neutral";
        cam.position.set(2.2, 1.1, 3.6);
        cam.lookAt(0, 0.8, 0);
      } else if (a === "gestures") {
        const names = ["chest", "wipe", "point", "finger1", "write", "glasses", "thumbBack", "wave", "palmUp", "shoo", "fist", "mouth"];
        const idx = Math.floor(t / 2.2) % names.length;
        const u = t % 2.2;
        const w = Math.min(1, u / 0.35) * Math.min(1, (2.2 - u) / 0.35);
        for (let i = 0; i < 2; i++) {
          const side = i === 0 ? 1 : -1;
          const tmp = ch.hands[i];
          const keep = { p: tmp.p.clone(), q: tmp.q.clone(), f: tmp.f.slice(), pole: tmp.pole.clone() };
          gestureTarget(names[idx], u, 2.2, side, tmp);
          tmp.p.lerpVectors(keep.p, tmp.p, w);
          tmp.q.slerpQuaternions(keep.q, tmp.q, w);
          for (let k = 0; k < 5; k++) tmp.f[k] = keep.f[k] + (tmp.f[k] - keep.f[k]) * w;
          tmp.pole.lerpVectors(keep.pole, tmp.pole, w);
        }
        (this as unknown as { gname: string }).gname = names[idx];
        cam.position.set(0, 1.4, 3.0);
        cam.lookAt(0, 1.25, 0);
        cam.fov = 30;
        ex = "smirk";
      }
    }
    if (!this.stage.visible || a !== "sit") {
      const s = this.stage.getObjectByName("seat");
      if (s) this.stage.remove(s);
    }
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld(true);
    this.exprKeys = [{ t: 0, e: ex, k: 1, b: 0.01 }];
    evalExpr(this.exprKeys, 1, f);
    f.blink = blinkAt(this.blinks, t);
    ch.gazeTarget = cam.position.clone();
    ch.lookW = 0.6;
    if (ch.glasses) ch.glasses.visible = false;
    if (ch.chainG) ch.chainG.visible = false;
    ch.solve(dt, t);
    void EXPR;
    void GESTURES;
    void STAND_Y;
  }

  toV(ts: number) {
    return toVideo(ts);
  }

  get duration() {
    return videoTotal();
  }

  get gestureName() {
    return (this as unknown as { gname?: string }).gname ?? "";
  }

  /* ---------------- recording ---------------- */
  async record(onDone: (b: Blob) => void) {
    const ctx = this.audio.ensure();
    if (ctx.state === "suspended") await ctx.resume();
    const vs = (this.out as HTMLCanvasElement).captureStream(60);
    const as = this.audio.dest.stream;
    const stream = new MediaStream([...vs.getVideoTracks(), ...as.getAudioTracks()]);
    const types = ["video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm"];
    const mime = types.find((t) => MediaRecorder.isTypeSupported(t)) ?? "";
    const bps = this.W >= 2000 ? 45_000_000 : this.W >= 1000 ? 18_000_000 : 8_000_000;
    this.mr = new MediaRecorder(stream, { mimeType: mime || undefined, videoBitsPerSecond: bps, audioBitsPerSecond: 192000 });
    this.chunks = [];
    this.mr.ondataavailable = (e) => e.data.size && this.chunks.push(e.data);
    this.mr.onstop = () => {
      this.recording = false;
      onDone(new Blob(this.chunks, { type: this.mr?.mimeType || "video/webm" }));
    };
    this.onRecDone = onDone;
    this.recording = true;
    this.mr.start(250);
    const prevEnd = this.onEnd;
    this.onEnd = () => {
      setTimeout(() => {
        this.mr?.stop();
        this.onEnd = prevEnd;
        prevEnd?.();
      }, 400);
    };
    this.t = 0;
    this.play(0);
  }
  cancelRecord() {
    if (this.mr && this.mr.state !== "inactive") this.mr.stop();
    this.recording = false;
    void this.onRecDone;
  }
}
