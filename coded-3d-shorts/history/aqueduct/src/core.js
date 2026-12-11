// The toon renderer and the ink line.
//
// Pass 1 (colour): every mesh is drawn in flat colour, three tones per colour chosen by the way its face points.
// Pass 2 (normal + id): every inked mesh writes its view-space normal and its own id; depth comes along.
// Post: a dark line wherever id, normal or depth jumps between neighbouring pixels.
// Everything is drawn at SS times the size and shrunk in the last pass, so the lines are smooth. The 2D overlay
// (captions, tags, stamps) is laid over in that same last pass, with the wash, then the paper: a fixed grain and a
// warm vignette, so every frame reads like a page of an illustrated chronicle (Before Engines).
import * as THREE from "three";

export const W = 1080, H = 1920;
THREE.ColorManagement.enabled = false;

export const shared = {
  uMode: { value: 0 },
  uLight: { value: new THREE.Vector3(0.42, 0.9, 0.55).normalize() },
  // the shade tone: warm sepia instead of Load Bearing's cool blue-grey
  uShade: { value: new THREE.Vector3(0.80, 0.72, 0.62) },
  // the tower bends instead of tipping: every vertex of a bending material moves sideways by bend * (height / H)^2
  uBend: { value: new THREE.Vector3(0, 0, 400) },
};

let nextId = 1;
export const INK_LAYER = 1;

const VERT = /* glsl */ `
varying vec3 vVN;
varying vec3 vWN;
varying vec2 vUv;
varying vec3 vCol;
uniform vec3 uBend;
uniform float uBendOn;
void main() {
  vUv = uv;
  #ifdef USE_COLOR
    vCol = color;
  #else
    vCol = vec3(1.0);
  #endif
  vec3 vn = normalize(normalMatrix * normal);
  vVN = vn;
  vWN = normalize((vec4(vn, 0.0) * viewMatrix).xyz);
  vec4 wp = modelMatrix * vec4(position, 1.0);
  if (uBendOn > 0.5) {
    float h = max(wp.y, 0.0) / uBend.z;
    wp.x += uBend.x * h * h;
    wp.z += uBend.y * h * h;
  }
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;

const FRAG = /* glsl */ `
uniform vec3 uColor;
uniform float uMode;
uniform float uId;
uniform vec3 uLight;
uniform vec3 uShade;
uniform sampler2D uMap;
uniform float uUseMap;
uniform float uFlat;
uniform float uOpacity;
uniform float uLift;
varying vec3 vVN;
varying vec3 vWN;
varying vec2 vUv;
varying vec3 vCol;
void main() {
  vec3 vn = normalize(vVN);
  vec3 wn = normalize(vWN);
  if (!gl_FrontFacing) { vn = -vn; wn = -wn; }
  if (uMode > 0.5) {
    gl_FragColor = vec4(vn, uId);
    return;
  }
  vec3 base = uColor * vCol;
  if (uUseMap > 0.5) base *= texture2D(uMap, vUv).rgb;
  vec3 c;
  if (uFlat > 0.5) {
    c = base;
  } else {
    float d = dot(wn, uLight);
    if (d > 0.62) c = base + (1.0 - base) * 0.10;
    else if (d > 0.0) c = base * 0.93;
    else c = base * uShade;
  }
  c += uLift;
  gl_FragColor = vec4(c, uOpacity);
}`;

// A toon material. Each call makes a new id: meshes that share a material share an id, so no line is drawn
// between them (one object); meshes with their own material are outlined against each other.
export function toon(color, o = {}) {
  const m = new THREE.ShaderMaterial({
    vertexShader: VERT,
    fragmentShader: FRAG,
    vertexColors: !!o.vertexColors,
    transparent: (o.opacity ?? 1) < 1 || !!o.transparent,
    depthWrite: o.depthWrite ?? ((o.opacity ?? 1) >= 1),
    side: o.side ?? THREE.FrontSide,
    uniforms: {
      uColor: { value: new THREE.Color(color) },
      uMode: shared.uMode,
      uLight: shared.uLight,
      uShade: shared.uShade,
      uId: { value: nextId++ },
      uMap: { value: o.map ?? null },
      uUseMap: { value: o.map ? 1 : 0 },
      uFlat: { value: o.flat ? 1 : 0 },
      uOpacity: { value: o.opacity ?? 1 },
      uLift: { value: 0 },
      uBend: shared.uBend,
      uBendOn: { value: o.bend ? 1 : 0 },
    },
  });
  if (o.polygonOffset) {
    m.polygonOffset = true;
    m.polygonOffsetFactor = -1;
    m.polygonOffsetUnits = -4;
  }
  return m;
}

// A mesh in the ink pass (outlined) unless { ink: false }.
export function mesh(geom, mat, o = {}) {
  const m = new THREE.Mesh(geom, mat);
  if (o.ink !== false && mat.uniforms?.uOpacity?.value >= 1) m.layers.enable(INK_LAYER);
  if (o.name) m.name = o.name;
  m.frustumCulled = false;
  return m;
}

// A soft dark blob: the only shadow. Lift it a few mm above what it lies on, or it flickers.
let blobTex = null;
export function blob(rx, rz, strength = 0.28) {
  if (!blobTex) {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const g = c.getContext("2d");
    const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    grd.addColorStop(0, "rgba(0,0,0,1)");
    grd.addColorStop(0.55, "rgba(0,0,0,0.75)");
    grd.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = grd;
    g.fillRect(0, 0, 128, 128);
    blobTex = new THREE.CanvasTexture(c);
  }
  const mat = new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, opacity: strength, depthWrite: false, color: 0x1a1410 });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(rx * 2, rz * 2), mat);
  m.rotation.x = -Math.PI / 2;
  m.renderOrder = 2;
  m.frustumCulled = false;
  return m;
}

const FS_VERT = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

const EDGE_FRAG = /* glsl */ `
uniform sampler2D tColor;
uniform sampler2D tNorm;
uniform sampler2D tDepth;
uniform vec2 texel;
uniform float thick;
uniform vec3 ink;
uniform float cNear;
uniform float cFar;
varying vec2 vUv;
float linZ(vec2 uv) {
  float d = texture2D(tDepth, uv).x;
  return (cNear * cFar) / (cFar - d * (cFar - cNear));
}
void main() {
  vec3 c = texture2D(tColor, vUv).rgb;
  vec4 n0 = texture2D(tNorm, vUv);
  float z0 = linZ(vUv);
  float e = 0.0;
  vec2 dirs[8];
  dirs[0] = vec2(1.0, 0.0); dirs[1] = vec2(-1.0, 0.0); dirs[2] = vec2(0.0, 1.0); dirs[3] = vec2(0.0, -1.0);
  dirs[4] = vec2(0.7, 0.7); dirs[5] = vec2(-0.7, 0.7); dirs[6] = vec2(0.7, -0.7); dirs[7] = vec2(-0.7, -0.7);
  for (int i = 0; i < 8; i++) {
    vec4 n1 = texture2D(tNorm, vUv + dirs[i] * texel * thick);
    if (abs(n1.a - n0.a) > 0.5) { e = 1.0; break; }
    if (n0.a > 0.5 && dot(n0.xyz, n1.xyz) < 0.72) e = 1.0;
  }
  if (e < 1.0 && n0.a > 0.5) {
    vec2 ax = vec2(texel.x * thick, 0.0);
    vec2 ay = vec2(0.0, texel.y * thick);
    float lx = abs(linZ(vUv + ax) + linZ(vUv - ax) - 2.0 * z0);
    float ly = abs(linZ(vUv + ay) + linZ(vUv - ay) - 2.0 * z0);
    if (max(lx, ly) > 0.05 * z0) e = 1.0;
  }
  gl_FragColor = vec4(mix(c, ink, e), 1.0);
}`;

const OUT_FRAG = /* glsl */ `
uniform sampler2D tInk;
uniform sampler2D tOver;
uniform vec3 tintMul;
uniform vec3 tintAdd;
uniform float tintAmt;
uniform float glitch;
uniform float seed;
uniform float useOver;
uniform float grain;
uniform float vignette;
uniform vec3 paper;
varying vec2 vUv;
float hash(float n) { return fract(sin(n * 127.1 + seed * 311.7) * 43758.5453); }
float hash2(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233)) + seed * 17.0) * 43758.5453); }
void main() {
  vec2 uv = vUv;
  if (glitch > 0.0) {
    float band = floor(uv.y * 36.0);
    float h = hash(band);
    if (h > 0.62) uv.x += (hash(band * 1.73 + 4.0) - 0.5) * 0.09 * glitch;
    float roll = fract(seed * 0.37);
    if (abs(uv.y - roll) < 0.02 * glitch) uv.x += 0.03 * glitch;
  }
  vec3 col = texture2D(tInk, uv).rgb;
  if (glitch > 0.0) {
    col.r = texture2D(tInk, uv + vec2(0.006 * glitch, 0.0)).r;
    col.b = texture2D(tInk, uv - vec2(0.006 * glitch, 0.0)).b;
  }
  col = mix(col, col * tintMul + tintAdd, tintAmt);
  if (useOver > 0.5) {
    vec4 ov = texture2D(tOver, uv);
    col = mix(col, ov.rgb, ov.a);
  }
  if (glitch > 0.0) {
    float n = hash2(floor(vUv * vec2(270.0, 480.0)));
    col = mix(col, vec3(n), 0.16 * glitch);
    float line = step(0.985, hash(floor(vUv.y * 240.0) + 9.0));
    col = mix(col, vec3(0.95), line * 0.6 * glitch);
  }
  // paper: fine fixed grain, a few long fibres, and a warm burnt edge
  if (grain > 0.0) {
    vec2 px = floor(vUv * vec2(1080.0, 1920.0));
    float g = fract(sin(dot(px, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
    float f = fract(sin(dot(floor(vec2(vUv.x * 90.0 + vUv.y * 6.0, vUv.y * 700.0)), vec2(41.3, 289.1))) * 15731.743) - 0.5;
    col *= 1.0 + grain * (g * 0.07 + f * 0.035);
  }
  if (vignette > 0.0) {
    vec2 q = (vUv - 0.5) * vec2(1.0, 0.82);
    float v = smoothstep(0.30, 0.78, length(q) * 1.25);
    col = mix(col, col * paper, v * vignette);
  }
  gl_FragColor = vec4(col, 1.0);
}`;

export function createCore(canvas, { ss = 2, clear = 0xbfe3d4, ink = 0x1d1e22, thick = 1.35 } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true, alpha: false, powerPreference: "high-performance" });
  renderer.setPixelRatio(1);
  renderer.setSize(W, H, false);
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  renderer.sortObjects = true;
  const RW = Math.round(W * ss), RH = Math.round(H * ss);

  const colorRT = new THREE.WebGLRenderTarget(RW, RH, { depthBuffer: true, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
  const depthTex = new THREE.DepthTexture(RW, RH);
  depthTex.type = THREE.UnsignedIntType;
  const normRT = new THREE.WebGLRenderTarget(RW, RH, { type: THREE.HalfFloatType, depthBuffer: true, depthTexture: depthTex, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  const inkRT = new THREE.WebGLRenderTarget(RW, RH, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false });

  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
  quad.frustumCulled = false;
  const fsScene = new THREE.Scene();
  fsScene.add(quad);
  const fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  const edgeMat = new THREE.ShaderMaterial({
    vertexShader: FS_VERT, fragmentShader: EDGE_FRAG, depthTest: false, depthWrite: false,
    uniforms: {
      tColor: { value: colorRT.texture }, tNorm: { value: normRT.texture }, tDepth: { value: depthTex },
      texel: { value: new THREE.Vector2(1 / RW, 1 / RH) }, thick: { value: thick * ss },
      ink: { value: new THREE.Color(ink) }, cNear: { value: 1 }, cFar: { value: 100 },
    },
  });

  const overlay = document.createElement("canvas");
  overlay.width = W;
  overlay.height = H;
  const overTex = new THREE.CanvasTexture(overlay);
  overTex.minFilter = THREE.LinearFilter;
  overTex.generateMipmaps = false;

  const outMat = new THREE.ShaderMaterial({
    vertexShader: FS_VERT, fragmentShader: OUT_FRAG, depthTest: false, depthWrite: false,
    uniforms: {
      tInk: { value: inkRT.texture }, tOver: { value: overTex },
      tintMul: { value: new THREE.Color(1, 1, 1) }, tintAdd: { value: new THREE.Color(0, 0, 0) }, tintAmt: { value: 0 },
      glitch: { value: 0 }, seed: { value: 0 }, useOver: { value: 1 },
      grain: { value: 1 }, vignette: { value: 0.55 }, paper: { value: new THREE.Color(0.72, 0.58, 0.42) },
    },
  });

  function render(scene, camera, post = {}) {
    // 1. colour
    shared.uMode.value = 0;
    camera.layers.set(0);
    renderer.setRenderTarget(colorRT);
    renderer.setClearColor(clear, 1);
    renderer.clear();
    renderer.render(scene, camera);
    // 2. normal + id + depth, inked meshes only
    shared.uMode.value = 1;
    camera.layers.set(INK_LAYER);
    renderer.setRenderTarget(normRT);
    renderer.setClearColor(0x000000, 0);
    renderer.clear();
    renderer.render(scene, camera);
    camera.layers.set(0);
    shared.uMode.value = 0;
    // 3. ink
    edgeMat.uniforms.cNear.value = camera.near;
    edgeMat.uniforms.cFar.value = camera.far;
    quad.material = edgeMat;
    renderer.setRenderTarget(inkRT);
    renderer.render(fsScene, fsCam);
    // 4. shrink, overlay, wash, glitch
    overTex.needsUpdate = true;
    const u = outMat.uniforms;
    u.tintMul.value.setRGB(...(post.tintMul ?? [1, 1, 1]));
    u.tintAdd.value.setRGB(...(post.tintAdd ?? [0, 0, 0]));
    u.tintAmt.value = post.tintAmt ?? 0;
    u.glitch.value = post.glitch ?? 0;
    u.seed.value = post.seed ?? 0;
    u.useOver.value = post.useOver ?? 1;
    u.grain.value = post.grain ?? 1;
    u.vignette.value = post.vignette ?? 0.55;
    quad.material = outMat;
    renderer.setRenderTarget(null);
    renderer.render(fsScene, fsCam);
  }

  return { renderer, render, overlay, ctx: overlay.getContext("2d"), RW, RH };
}
