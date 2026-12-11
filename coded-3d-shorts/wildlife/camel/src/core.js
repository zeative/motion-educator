// The toon renderer and the ink line (Wild Inside: warm desert tones, brown ink, and the X-ray).
//
// Pass 1 (colour): every mesh is drawn in flat colour, three tones per colour chosen by the way its face points.
// Pass 2 (normal + id): every inked mesh writes its view-space normal and its own id; depth comes along.
// Post: a dark line wherever id, normal or depth jumps between neighbouring pixels.
// Everything is drawn at SS times the size and shrunk in the last pass, so the lines are smooth. The 2D overlay
// (captions, tags, bubbles) is laid over in that same last pass, with the time-of-day wash and the tape glitch.
import * as THREE from "three";

export const W = 1080, H = 1920;
THREE.ColorManagement.enabled = false;

export const shared = {
  uMode: { value: 0 },
  uLight: { value: new THREE.Vector3(0.42, 0.9, 0.55).normalize() },
  // the tower bends instead of tipping: every vertex of a bending material moves sideways by bend * (height / H)^2
  uBend: { value: new THREE.Vector3(0, 0, 400) },
  // X-ray: where dot(uScan.xyz, worldPos) < uScan.w the skin turns to ghost and the glow structures show.
  uXray: { value: 0 },
  uScan: { value: new THREE.Vector4(0, 0, 1, -1e6) },
  uScanBand: { value: 0 },          // brightness of the moving scan line on the skin
  uPush: { value: 1.6 },            // how far ghost skin is pushed back (metres) so what is inside draws in front
  uFloor: { value: 0 },             // the ground under the animal: legs (below floor + 0.5 m) are not pushed
  uTime: { value: 0 },
};

// ids at or above GLOW_ID are glow structures: the wash skips them, so they stay bright inside a dark X-ray.
export const GLOW_ID = 1000;
// Ghost skin ids sit at uId + GHOST_OFF: above every glow id and still exact in a half float (below 2048).
export const GHOST_OFF = 1300;
let nextGlowId = GLOW_ID;

let nextId = 1;
export const INK_LAYER = 1;

const VERT = /* glsl */ `
varying vec3 vVN;
varying vec3 vWN;
varying vec2 vUv;
varying vec3 vCol;
varying vec3 vWP;
varying vec3 vVP;
uniform vec3 uBend;
uniform float uBendOn;
uniform float uSkin;
uniform float uXray;
uniform vec4 uScan;
uniform float uPush;
uniform float uFloor;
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
  vWP = wp.xyz;
  vec4 vp = viewMatrix * wp;
  if (uSkin > 0.5 && uXray > 0.001) {
    // ghost skin slides back along the line of sight: same place on screen, but behind what is inside it
    float scanned = step(dot(uScan.xyz, wp.xyz), uScan.w);
    float k = uXray * scanned * smoothstep(uFloor + 0.45, uFloor + 0.85, wp.y);
    float len = length(vp.xyz);
    vp.xyz *= (len + uPush * k) / max(len, 1e-4);
  }
  vVP = vp.xyz;
  gl_Position = projectionMatrix * vp;
}`;

const FRAG = /* glsl */ `
uniform vec3 uColor;
uniform float uMode;
uniform float uId;
uniform vec3 uLight;
uniform sampler2D uMap;
uniform float uUseMap;
uniform float uFlat;
uniform float uOpacity;
uniform float uLift;
uniform float uSkin;
uniform float uGlow;
uniform float uXray;
uniform vec4 uScan;
uniform float uScanBand;
uniform float uTime;
varying vec3 vVN;
varying vec3 vWN;
varying vec2 vUv;
varying vec3 vCol;
varying vec3 vWP;
varying vec3 vVP;
void main() {
  vec3 vn = normalize(vVN);
  vec3 wn = normalize(vWN);
  if (!gl_FrontFacing) { vn = -vn; wn = -wn; }
  float scanned = step(dot(uScan.xyz, vWP), uScan.w);
  float xr = uXray * scanned;
  // glow structures exist only where the scan has passed
  if (uGlow > 0.5 && xr < 0.5) discard;
  if (uMode > 0.5) {
    // scanned ghost skin moves its id up past GLOW_ID too: it keeps its own outline but the wash leaves it alone
    gl_FragColor = vec4(vn, uId + ((uSkin > 0.5 && xr > 0.5) ? ${GHOST_OFF.toFixed(1)} : 0.0));
    return;
  }
  float fres = 1.0 - abs(dot(vn, normalize(-vVP)));
  if (uGlow > 0.5) {
    vec3 g = uColor * vCol;
    g = mix(g, vec3(1.0), 0.55 * pow(fres, 2.2));
    g += uLift;
    gl_FragColor = vec4(g, 1.0);
    return;
  }
  vec3 base = uColor * vCol;
  if (uUseMap > 0.5) base *= texture2D(uMap, vUv).rgb;
  vec3 c;
  if (uFlat > 0.5) {
    c = base;
  } else {
    // three warm tones: sunlit (toward a warm white), mid, and a warm reddish shade
    float d = dot(wn, uLight);
    if (d > 0.62) c = base + (vec3(1.0, 0.97, 0.9) - base) * 0.12;
    else if (d > 0.0) c = base * 0.94;
    else c = base * vec3(0.84, 0.74, 0.68);
  }
  c += uLift;
  if (uSkin > 0.5 && uXray > 0.001) {
    // ghost skin: deep teal with a bright cyan rim, and the scan line where it is passing now
    vec3 ghost = mix(vec3(0.11, 0.31, 0.35), vec3(0.62, 0.98, 1.0), pow(fres, 2.4));
    c = mix(c, ghost, xr);
    float band = 1.0 - smoothstep(0.0, 0.06, abs(dot(uScan.xyz, vWP) - uScan.w));
    c = mix(c, vec3(0.75, 1.0, 1.0), band * uScanBand * uXray);
  }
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
      uId: { value: nextId++ },
      uMap: { value: o.map ?? null },
      uUseMap: { value: o.map ? 1 : 0 },
      uFlat: { value: o.flat ? 1 : 0 },
      uOpacity: { value: o.opacity ?? 1 },
      uLift: { value: 0 },
      uBend: shared.uBend,
      uBendOn: { value: o.bend ? 1 : 0 },
      uSkin: { value: o.skin ? 1 : 0 },
      uGlow: { value: 0 },
      uXray: shared.uXray, uScan: shared.uScan, uScanBand: shared.uScanBand, uPush: shared.uPush,
      uFloor: shared.uFloor, uTime: shared.uTime,
    },
  });
  if (o.polygonOffset) {
    m.polygonOffset = true;
    m.polygonOffsetFactor = -1;
    m.polygonOffsetUnits = -4;
  }
  return m;
}

// A glow structure: seen only inside the X-ray, flat bright colour with a white rim, its own outline, and an id
// at or above GLOW_ID so the wash leaves it alone.
export function glow(color, o = {}) {
  const m = toon(color, o);
  m.uniforms.uGlow.value = 1;
  m.uniforms.uId.value = nextGlowId++;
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
// (GLOW_ID is spliced in below, for the glow mask)
uniform sampler2D tColor;
uniform sampler2D tNorm;
uniform sampler2D tDepth;
uniform vec2 texel;
uniform float thick;
uniform vec3 ink;
uniform float cNear;
uniform float cFar;
uniform float shimmer;
uniform float shimmerZ;
uniform float time;
uniform float fogAmt;
uniform float fogDist;
uniform vec3 fogCol;
varying vec2 vUv;
float linZ(vec2 uv) {
  float d = texture2D(tDepth, uv).x;
  return (cNear * cFar) / (cFar - d * (cFar - cNear));
}
void main() {
  vec2 uv = vUv;
  // heat shimmer: far away (the horizon) the picture wobbles sideways in thin bands
  if (shimmer > 0.0) {
    float zf = linZ(vUv);
    float k = shimmer * smoothstep(shimmerZ, shimmerZ * 2.5, zf);
    uv.x += k * texel.x * 5.0 * sin(vUv.y * 520.0 + time * 7.0) * sin(vUv.y * 37.0 - time * 2.3);
  }
  vec3 c = texture2D(tColor, uv).rgb;
  vec4 n0 = texture2D(tNorm, uv);
  float z0 = linZ(uv);
  float e = 0.0;
  vec2 dirs[8];
  dirs[0] = vec2(1.0, 0.0); dirs[1] = vec2(-1.0, 0.0); dirs[2] = vec2(0.0, 1.0); dirs[3] = vec2(0.0, -1.0);
  dirs[4] = vec2(0.7, 0.7); dirs[5] = vec2(-0.7, 0.7); dirs[6] = vec2(0.7, -0.7); dirs[7] = vec2(-0.7, -0.7);
  for (int i = 0; i < 8; i++) {
    vec4 n1 = texture2D(tNorm, uv + dirs[i] * texel * thick);
    if (abs(n1.a - n0.a) > 0.5) { e = 1.0; break; }
    if (n0.a > 0.5 && dot(n0.xyz, n1.xyz) < 0.72) e = 1.0;
  }
  if (e < 1.0 && n0.a > 0.5) {
    vec2 ax = vec2(texel.x * thick, 0.0);
    vec2 ay = vec2(0.0, texel.y * thick);
    float lx = abs(linZ(uv + ax) + linZ(uv - ax) - 2.0 * z0);
    float ly = abs(linZ(uv + ay) + linZ(uv - ay) - 2.0 * z0);
    if (max(lx, ly) > 0.05 * z0) e = 1.0;
  }
  vec3 col = mix(c, ink, e);
  // blowing sand: far things fade into the storm
  if (fogAmt > 0.0) col = mix(col, fogCol, fogAmt * (1.0 - exp(-z0 / fogDist)));
  // alpha 0 marks glow structures: the wash in the last pass skips them
  float mask = n0.a > ${(GLOW_ID - 0.5).toFixed(1)} ? 0.0 : 1.0;
  gl_FragColor = vec4(col, mask);
}`;

const OUT_FRAG = /* glsl */ `
uniform sampler2D tInk;
uniform sampler2D tOver;
uniform vec3 tintMul;
uniform vec3 tintAdd;
uniform float tintAmt;
uniform vec3 tint2Mul;
uniform vec3 tint2Add;
uniform float washY;
uniform float glitch;
uniform float seed;
uniform float useOver;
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
  vec4 src = texture2D(tInk, uv);
  vec3 col = src.rgb;
  if (glitch > 0.0) {
    col.r = texture2D(tInk, uv + vec2(0.006 * glitch, 0.0)).r;
    col.b = texture2D(tInk, uv - vec2(0.006 * glitch, 0.0)).b;
  }
  // below washY (a line across the frame) a second wash: the X-ray as the scan bar sweeps it in
  if (vUv.y < washY) col = mix(col, col * tint2Mul + tint2Add, src.a);
  else col = mix(col, col * tintMul + tintAdd, tintAmt * src.a);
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
  gl_FragColor = vec4(col, 1.0);
}`;

export function createCore(canvas, { ss = 2, clear = 0xbfe3d4 } = {}) {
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
      texel: { value: new THREE.Vector2(1 / RW, 1 / RH) }, thick: { value: 1.1 * ss },
      ink: { value: new THREE.Color(0x3a2a1f) }, cNear: { value: 1 }, cFar: { value: 100 },
      shimmer: { value: 0 }, shimmerZ: { value: 60 }, time: { value: 0 },
      fogAmt: { value: 0 }, fogDist: { value: 30 }, fogCol: { value: new THREE.Color(0xd9b27c) },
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
      tint2Mul: { value: new THREE.Color(1, 1, 1) }, tint2Add: { value: new THREE.Color(0, 0, 0) }, washY: { value: -1 },
      glitch: { value: 0 }, seed: { value: 0 }, useOver: { value: 1 },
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
    const eu = edgeMat.uniforms;
    eu.cNear.value = camera.near;
    eu.cFar.value = camera.far;
    eu.shimmer.value = post.shimmer ?? 0;
    eu.shimmerZ.value = post.shimmerZ ?? 60;
    eu.time.value = post.time ?? 0;
    eu.fogAmt.value = post.fogAmt ?? 0;
    eu.fogDist.value = post.fogDist ?? 30;
    eu.fogCol.value.setHex(post.fogCol ?? 0xd9b27c);
    quad.material = edgeMat;
    renderer.setRenderTarget(inkRT);
    renderer.render(fsScene, fsCam);
    // 4. shrink, overlay, wash, glitch
    overTex.needsUpdate = true;
    const u = outMat.uniforms;
    u.tintMul.value.setRGB(...(post.tintMul ?? [1, 1, 1]));
    u.tintAdd.value.setRGB(...(post.tintAdd ?? [0, 0, 0]));
    u.tintAmt.value = post.tintAmt ?? 0;
    u.tint2Mul.value.setRGB(...(post.tint2Mul ?? [1, 1, 1]));
    u.tint2Add.value.setRGB(...(post.tint2Add ?? [0, 0, 0]));
    u.washY.value = post.washY ?? -1;
    u.glitch.value = post.glitch ?? 0;
    u.seed.value = post.seed ?? 0;
    u.useOver.value = post.useOver ?? 1;
    quad.material = outMat;
    renderer.setRenderTarget(null);
    renderer.render(fsScene, fsCam);
  }

  return { renderer, render, overlay, ctx: overlay.getContext("2d"), RW, RH };
}

// How many ids are in use (toon ids must stay below GLOW_ID, glow ids below GLOW_ID + GHOST_OFF).
export const idCounts = () => ({ toon: nextId, glow: nextGlowId });
