import * as THREE from "three";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

/* ------------------------------------------------------------------ */
/*  Shared outline uniforms (screen-constant, resolution independent)  */
/* ------------------------------------------------------------------ */
export const OL = {
  tan: { value: 2 * Math.tan((30 * Math.PI) / 360) },
  base: 0.0034,
};

let _grad: THREE.DataTexture | null = null;
/** Two-step ramp = ONE hard shadow band per surface. */
export function gradientMap(): THREE.DataTexture {
  if (_grad) return _grad;
  const n = 16;
  const data = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) {
    const v = i < 9 ? 0 : 255;
    data[i * 4] = v;
    data[i * 4 + 1] = v;
    data[i * 4 + 2] = v;
    data[i * 4 + 3] = 255;
  }
  const tex = new THREE.DataTexture(data, n, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  _grad = tex;
  return tex;
}

const matCache = new Map<string, THREE.MeshToonMaterial>();
export function toonMat(color: number, extra: Partial<THREE.MeshToonMaterialParameters> = {}, key = ""): THREE.MeshToonMaterial {
  const k = `${color}|${key}`;
  let m = matCache.get(k);
  if (!m) {
    m = new THREE.MeshToonMaterial({ color, gradientMap: gradientMap(), ...extra });
    matCache.set(k, m);
  }
  return m;
}

const olCache = new Map<string, THREE.ShaderMaterial>();
export function outlineMat(mult = 1, color = 0x1b1020): THREE.ShaderMaterial {
  const k = `${mult}|${color}`;
  let m = olCache.get(k);
  if (!m) {
    m = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      uniforms: {
        uThick: { value: OL.base * mult },
        uTan: OL.tan,
        uPush: { value: 0.012 },
        uColor: { value: new THREE.Color(color) },
      },
      vertexShader: /* glsl */ `
        uniform float uThick; uniform float uTan; uniform float uPush;
        void main(){
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vec3 vn = normalize(normalMatrix * normal);
          float dist = max(-mv.z, 0.2);
          vec2 d = vn.xy; float l = length(d);
          d = l > 0.0001 ? d / l : vec2(0.0);
          mv.xy += d * uThick * uTan * dist;
          mv.z -= uPush;
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */ `
        uniform vec3 uColor;
        void main(){
          gl_FragColor = vec4(uColor, 1.0);
          #include <colorspace_fragment>
        }`,
    });
    olCache.set(k, m);
  }
  return m;
}

const smoothCache = new WeakMap<THREE.BufferGeometry, THREE.BufferGeometry>();
function smoothGeo(g: THREE.BufferGeometry): THREE.BufferGeometry {
  let s = smoothCache.get(g);
  if (!s) {
    const c = g.clone();
    c.deleteAttribute("normal");
    c.deleteAttribute("uv");
    const m = mergeVertices(c, 1e-4);
    m.computeVertexNormals();
    smoothCache.set(g, m);
    s = m;
  }
  return s;
}

export interface MeshOpts {
  outline?: number | false;
  cast?: boolean;
  receive?: boolean;
  olColor?: number;
  matKey?: string;
  matExtra?: Partial<THREE.MeshToonMaterialParameters>;
}

export function mesh(geo: THREE.BufferGeometry, color: number, o: MeshOpts = {}): THREE.Mesh {
  const m = new THREE.Mesh(geo, toonMat(color, o.matExtra ?? {}, o.matKey ?? ""));
  m.castShadow = o.cast ?? true;
  m.receiveShadow = o.receive ?? true;
  if (o.outline !== false) {
    const h = new THREE.Mesh(smoothGeo(geo), outlineMat(o.outline ?? 1, o.olColor));
    h.castShadow = false;
    h.receiveShadow = false;
    h.frustumCulled = false;
    h.name = "outline";
    m.add(h);
  }
  return m;
}

/** Flat (unlit) emissive-looking mesh, no outline by default. */
export function glow(geo: THREE.BufferGeometry, color: number, opacity = 1, additive = false): THREE.Mesh {
  const m = new THREE.Mesh(
    geo,
    new THREE.MeshBasicMaterial({
      color,
      transparent: opacity < 1 || additive,
      opacity,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      depthWrite: !additive && opacity >= 1,
      toneMapped: false,
    }),
  );
  m.castShadow = false;
  m.receiveShadow = false;
  return m;
}

/* ------------------------------------------------------------------ */
/*  Geometry factories (scale baked in so hulls stay uniform)          */
/* ------------------------------------------------------------------ */
const gcache = new Map<string, THREE.BufferGeometry>();
function cached(key: string, make: () => THREE.BufferGeometry) {
  let g = gcache.get(key);
  if (!g) {
    g = make();
    gcache.set(key, g);
  }
  return g;
}

export const G = {
  sphere(rx: number, ry = rx, rz = rx, seg = 20) {
    return cached(`s${rx},${ry},${rz},${seg}`, () => new THREE.SphereGeometry(1, seg, Math.max(8, Math.round(seg * 0.7))).scale(rx, ry, rz));
  },
  box(w: number, h: number, d: number, r = 0.012) {
    return cached(`b${w},${h},${d},${r}`, () => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.2, h / 2.2, d / 2.2)));
  },
  cyl(rt: number, rb: number, h: number, seg = 24) {
    return cached(`c${rt},${rb},${h},${seg}`, () => new THREE.CylinderGeometry(rt, rb, h, seg));
  },
  cone(r: number, h: number, seg = 16) {
    return cached(`n${r},${h},${seg}`, () => new THREE.ConeGeometry(r, h, seg));
  },
  torus(r: number, t: number, arc = Math.PI * 2, seg = 28) {
    return cached(`t${r},${t},${arc},${seg}`, () => new THREE.TorusGeometry(r, t, 10, seg, arc));
  },
  plane(w: number, h: number, sx = 1, sy = 1) {
    return new THREE.PlaneGeometry(w, h, sx, sy);
  },
  /** tapered capsule hanging down from y=0 to y=-L (domes overlap joints) */
  limb(rTop: number, rBot: number, L: number, seg = 14) {
    return cached(`l${rTop},${rBot},${L},${seg}`, () => {
      const prof: THREE.Vector2[] = [];
      for (let i = 0; i <= 6; i++) {
        const a = (i / 6) * (Math.PI / 2);
        prof.push(new THREE.Vector2(rBot * Math.sin(a), -L - rBot * Math.cos(a)));
      }
      for (let i = 0; i <= 6; i++) {
        const a = (i / 6) * (Math.PI / 2);
        prof.push(new THREE.Vector2(rTop * Math.cos(a), rTop * Math.sin(a)));
      }
      // prof: bottom tip -> (rBot,-L) ... (rTop,0) -> top tip (0,rTop)
      return new THREE.LatheGeometry(prof, seg);
    });
  },
  /** vertical capsule centered on origin */
  capsule(r: number, len: number, seg = 10) {
    return cached(`k${r},${len},${seg}`, () => new THREE.CapsuleGeometry(r, len, 5, seg));
  },
};

/* ------------------------------------------------------------------ */
/*  Lights: ONE declared key light + tinted ambient (shadow band)      */
/* ------------------------------------------------------------------ */
export interface Rig {
  key: THREE.DirectionalLight;
  amb: THREE.AmbientLight;
}
export const KEY_DIR = new THREE.Vector3(3.2, 5.2, 4.2); // never changes between cuts

export function makeLights(scene: THREE.Scene): Rig {
  const key = new THREE.DirectionalLight(0xffffff, Math.PI * 0.4);
  key.position.copy(KEY_DIR);
  key.target.position.set(0, 0.8, -0.4);
  key.castShadow = true;
  key.shadow.mapSize.set(4096, 4096);
  const c = key.shadow.camera;
  c.left = -4.2;
  c.right = 4.2;
  c.top = 4.4;
  c.bottom = -3.6;
  c.near = 1;
  c.far = 16;
  key.shadow.bias = -0.0003;
  key.shadow.normalBias = 0.012;
  key.shadow.radius = 1;
  scene.add(key, key.target);
  const amb = new THREE.AmbientLight(0xffffff, Math.PI * 0.6);
  scene.add(amb);
  return { key, amb };
}

const _c = new THREE.Color();
export function setMood(rig: Rig, keyHex: number, keyI: number, ambHex: number, ambI: number, flash = 0) {
  _c.set(keyHex);
  rig.key.color.copy(_c);
  rig.key.intensity = Math.PI * (keyI + flash * 0.5);
  rig.amb.color.set(ambHex);
  rig.amb.intensity = Math.PI * (ambI + flash * 0.35);
}
