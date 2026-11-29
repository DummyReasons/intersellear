import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { InterstellarAudio } from './audio.js';
import { createNoiseTexture, createGeodesicAtlas, BACKDROP_VERT, BACKDROP_FRAG, MILLER_VERT, MILLER_FRAG, MILLER_CLOUDS_VERT, MILLER_CLOUDS_FRAG } from './shaders.js';
import { createRangerMesh, createLanderMesh } from './ranger.js';
import { createEnduranceMesh } from './endurance.js';
import { createTesseractWorld, drawWatchFace } from './tesseract.js';

// ============================================================
// TRUE MONUMENTAL INTERSTELLAR COSMIC SCALE (Matches Reference Stills!):
// Gargantua Horizon: 42.0  (Lensed Shadow: 81.4, Swirling Disk: 600 wide!!)
// Miller's Planet:   radius 9.5  (diam 19.0 = 5.8x Endurance!) at orbit r = 225.0
// Endurance Station: radius 1.65 (diam 3.30 = 7.2x Ranger!)    at orbit r = 305.0
// Ranger Mk II:      length 0.46 (tiny craft dwarfed by Endurance, Miller & Gargantua!)
// ============================================================
const SCALE = {
  HORIZON: 42.0,
  SHADOW_R: 81.4,
  MILLER_R: 9.5,
  MILLER_ORBIT: 225.0,
  ENDURANCE_RING: 1.65,
  ENDURANCE_ORBIT: 305.0,
  ORBIT_INCL: 0.24,
  MAX_BOUNDS: 680.0,
};

const ACT_META = [
  { act: 'ACT I',   name: 'GARGANTUA ORBIT' },
  { act: 'ACT II',  name: 'NO TIME FOR CAUTION' },
  { act: 'ACT III', name: 'GARGANTUA SLINGSHOT' },
  { act: 'ACT IV',  name: 'THE 5D TESSERACT' },
];

// ============================================================
// DOM References
// ============================================================
const root = document.getElementById('scene-root');
const cinemaBars = document.getElementById('cinema-bars');
const transActEl = document.getElementById('trans-act');
const transNameEl = document.getElementById('trans-name');

const splashScreen = document.getElementById('splash-screen');
const btnLaunchAudio = document.getElementById('btn-launch-audio');
const btnLaunchMuted = document.getElementById('btn-launch-muted');

const cockpitOverlay = document.getElementById('cockpit-overlay');
const cockpitInner = document.getElementById('cockpit-inner');
const cockpitHorizon = document.getElementById('cockpit-horizon');
const throttleHandle = document.getElementById('throttle-handle');
const stickGrip = document.getElementById('stick-grip');

const mfdRadarCanvas = document.getElementById('mfd-radar');
const mfdRadarCtx = mfdRadarCanvas.getContext('2d');
const mfdAdiCanvas = document.getElementById('mfd-adi');
const mfdAdiCtx = mfdAdiCanvas.getContext('2d');
const mfdHullCanvas = document.getElementById('mfd-hull');
const mfdHullCtx = mfdHullCanvas.getContext('2d');

const mfdAlt = document.getElementById('mfd-alt');
const mfdVel = document.getElementById('mfd-vel');
const mfdDil = document.getElementById('mfd-dil');
const mfdModeTag = document.getElementById('mfd-mode-tag');
const mfdShearBar = document.getElementById('mfd-shear-bar');
const mfdShearVal = document.getElementById('mfd-shear-val');
const mfdBoostBar = document.getElementById('mfd-boost-bar');
const mfdBoostVal = document.getElementById('mfd-boost-val');
const mfdHullTag = document.getElementById('mfd-hull-tag');
const mfdTemp = document.getElementById('mfd-temp');
const mfdStretch = document.getElementById('mfd-stretch');

const ledEng = document.getElementById('led-eng');
const ledBoost = document.getElementById('led-boost');
const ledGrav = document.getElementById('led-grav');
const ledHeat = document.getElementById('led-heat');

const gforceVignette = document.getElementById('gforce-vignette');
const thermalVignette = document.getElementById('thermal-vignette');
const flashOverlay = document.getElementById('flash-overlay');
const lockCrosshair = document.getElementById('lock-crosshair');
const dockGuideOverlay = document.getElementById('dock-guide-overlay');
const dockTargetDot = document.getElementById('dock-target-dot');
const dockRingCircle = document.getElementById('dock-ring-circle');

const millerZoomHud = document.getElementById('miller-zoom-hud');
const scopeMagEl = document.getElementById('scope-mag');
const slMillerZoom = document.getElementById('sl-miller-zoom');
const btnMillerSlingshot = document.getElementById('btn-miller-slingshot');
const btnExitMiller = document.getElementById('btn-exit-miller');

const interactPrompt = document.getElementById('interact-prompt');
const interactLabel = document.getElementById('interact-label');
const sideTelemetry = document.getElementById('side-telemetry');

const wpEndurance = document.getElementById('wp-endurance');
const wpEnduranceDist = document.getElementById('wp-endurance-dist');
const wpMiller = document.getElementById('wp-miller');
const wpMillerDist = document.getElementById('wp-miller-dist');
const wpHorizon = document.getElementById('wp-horizon');
const wpEdmunds = document.getElementById('wp-edmunds');

const tarsBox = document.getElementById('tars-comms');
const tarsSpeaker = document.getElementById('tars-speaker');
const tarsText = document.getElementById('tars-text');
const missionTitle = document.getElementById('mission-title');
const missionObj = document.getElementById('mission-objective');
const dockHud = document.getElementById('dock-hud');
const dockPhaseTitle = document.getElementById('dock-phase-title');
const dockGaugesPhase1 = document.getElementById('dock-gauges-phase1');
const dockPhase2Stab = document.getElementById('dock-phase2-stab');
const barStab = document.getElementById('bar-stab');
const lblStabRpm = document.getElementById('lbl-stab-rpm');

const slingshotHud = document.getElementById('slingshot-hud');
const tesseractHud = document.getElementById('tesseract-hud');
const plungeHud = document.getElementById('plunge-hud');
const plungeStageLbl = document.getElementById('plunge-stage-lbl');
const barPlunge = document.getElementById('bar-plunge');

const successModal = document.getElementById('success-banner');
const successTitle = document.getElementById('success-title');
const successDesc = document.getElementById('success-desc');
const btnNextMission = document.getElementById('btn-next-mission');

const valDil = document.getElementById('val-dilation');
const valAlt = document.getElementById('val-alt');
const valVel = document.getElementById('val-vel');
const valHeat = document.getElementById('val-heat');
const barBoost = document.getElementById('bar-boost');
const fpsBadge = document.getElementById('fps-badge');

const barRpm = document.getElementById('bar-rpm');
const barAlign = document.getElementById('bar-align');
const barDist = document.getElementById('bar-dist');
const lblRpm = document.getElementById('lbl-rpm');
const lblAlign = document.getElementById('lbl-align');
const lblDist = document.getElementById('lbl-dist');
const dockPrompt = document.getElementById('dock-prompt');
const btnTarsSync = document.getElementById('btn-tars-sync');

const barPeri = document.getElementById('bar-peri');
const lblPeri = document.getElementById('lbl-peri');
const lblSlingStage = document.getElementById('lbl-sling-stage');
const btnDetach = document.getElementById('btn-detach');

const barQuantum = document.getElementById('bar-quantum');
const lblQuantum = document.getElementById('lbl-quantum');
const lblTessEra = document.getElementById('lbl-tess-era');
const lblMorse = document.getElementById('lbl-morse');
const watchCanvas = document.getElementById('watch-canvas');
const watchCtx = watchCanvas.getContext('2d');
const btnQuantumPulse = document.getElementById('btn-quantum-pulse');
const btnFocusWatch = document.getElementById('btn-focus-watch');

// ============================================================
// Global State
// ============================================================
const audio = new InterstellarAudio();

const state = {
  started: false,
  mission: 0,           // 0 Free Flight, 1 Docking, 2 2-Stage Slingshot, 3 Tesseract
  cockpit: false,
  hd: true,
  simTime: 0,
  keys: Object.create(null),

  // Smooth Cinematic Mission Transition Director (Zero Sudden Cuts!)
  transitioning: false,
  transTimer: 0,
  transDuration: 1.85,
  transTargetMission: 0,
  transSwitched: false,
  transCamStartPos: new THREE.Vector3(),
  transCamStartQuat: new THREE.Quaternion(),

  // Miller's Planet Optical Telescope Zoom Mode!
  millerInspect: false,
  millerZoom: 0.58,     // 0.15..1.0 -> FOV 42° down to 9° (up to 10x zoom on waves!)
  millerYaw: 0.45,
  millerPitch: 0.14,

  pointerLocked: false,
  mouseDragging: false,
  lastMouseX: 0,
  lastMouseY: 0,
  freeLookYaw: 0,
  freeLookPitch: 0,

  // Free 3rd-Person Orbit Camera for Mission 3 Stage 1 & 2 (restores prior POV right after Stage 2!)
  slingCamYaw: 0.58,
  slingCamPitch: 0.24,
  slingCamDist: 4.8,
  savedCockpitBeforeSlingshot: false,

  boostFuel: 1.0,
  targetFov: 48,
  bhStress: 0,
  activeInteract: null,

  // Realistic 9-second 3-Stage Relativistic Event Horizon Plunge
  plungeProgress: 0,
  tesseractMix: 0,
  plunging: false,
  plungeTimer: 0,
  plungeStageNotified: 0,

  dataPulse: 0,
  quantumSteps: 0,
  tessCollapseDone: false,

  // Mission 2: Vertical-Locked Docking + Phase 2B Opposite-Spin Stabilization!
  enduranceRpm: 42.0,
  playerRpm: 0,
  tarsAutoSync: false,
  dockHoldTime: 0,
  dockStage: 0,         // 0 = Approach & Lock, 1 = Locked -> Hold [Q] to Counter-Spin & Stabilize!, 2 = Stabilized!

  // Mission 3: Authentic 2-Stage Slingshot + Free 3rd-Person Orbit Camera!
  slingStage: 0,
  slingProgress: 0,
  slingEscapeTimer: 0,
  landerDetached: false,
  landerPos: new THREE.Vector3(),
  landerVel: new THREE.Vector3(),
  enduranceEscapePos: new THREE.Vector3(),
  enduranceEscapeVel: new THREE.Vector3(),

  enduranceAngle: 2.38,
  enduranceSpinZ: 0,

  commsTimer: 0,
  commsQueue: [],
  visitedMiller: false,
  visitedEndurance: false,
  hudThrottle: 0,
};

// ============================================================
// Zero-Allocation Scratch Objects
// ============================================================
const _origin = new THREE.Vector3(0, 0, 0);
const _upY = new THREE.Vector3(0, 1, 0);
const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _v3 = new THREE.Vector3();
const _endPos = new THREE.Vector3();
const _endVel = new THREE.Vector3();
const _dockAxis = new THREE.Vector3();
const _dockRight = new THREE.Vector3();
const _dockUp = new THREE.Vector3();
const _portPos = new THREE.Vector3();
const _camRight = new THREE.Vector3();
const _camUp = new THREE.Vector3();
const _camForward = new THREE.Vector3();
const _tmpForward = new THREE.Vector3();
const _tmpRight = new THREE.Vector3();
const _tmpUp = new THREE.Vector3();
const _desiredCam = new THREE.Vector3();
const _aimPoint = new THREE.Vector3();
const _projVec = new THREE.Vector3();
const _drawSize = new THREE.Vector2();
const _q1 = new THREE.Quaternion();
const _e1 = new THREE.Euler(0, 0, 0, 'YXZ');
const _m1 = new THREE.Matrix4();
const _zNeg = new THREE.Vector3(0, 0, -1);
const _tumbleAxis = new THREE.Vector3(0.42, 0.78, 0.25).normalize();
const _edmundsDir = new THREE.Vector3(165, 52, -95);

// ============================================================
// Three.js Renderer + Half-Res Filmic Bloom Composer
// ============================================================
// Disable unused MSAA/depth/stencil on the default canvas backbuffer!
// All 3D rendering uses our dedicated 4x MSAA msaaTarget -> 100% identical edge quality, zero wasted swapchain resolve!
const renderer = new THREE.WebGLRenderer({
  antialias: false,
  depth: false,
  stencil: false,
  powerPreference: 'high-performance',
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.35));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
root.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(48, window.innerWidth / window.innerHeight, 0.06, 2800);

// Pre-baked 256x256 hardware 3D noise + 4-octave FBM LUT
const sharedNoiseTex = createNoiseTexture();
// Static 48-Slice Pre-Baked Geodesic Atlas (0.00 ms CPU/frame, ZERO mid-frame GPU uploads, ZERO stutter!)
const hasFloatLinear = renderer.extensions.has('OES_texture_float_linear');
const geodesicAtlas = createGeodesicAtlas(hasFloatLinear);

// 4x MSAA HalfFloat RenderTarget -> smooth specular edges & crisp silhouettes!
const maxMsaa = Math.min(4, renderer.capabilities.maxSamples || 0);
const msaaTarget = new THREE.WebGLRenderTarget(
  window.innerWidth,
  window.innerHeight,
  {
    type: THREE.HalfFloatType,
    samples: maxMsaa,
  }
);
const composer = new EffectComposer(renderer, msaaTarget);
composer.addPass(new RenderPass(scene, camera));

// Full-resolution radiant Interstellar bloom: silky golden halo with zero blocky mip artifacts!
const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  0.46,
  0.62,
  0.84
);
// Zero-extra-pass NaN/Inf guard injected directly inside Bloom High-Pass Filter!
if (bloomPass.materialHighPassFilter?.fragmentShader) {
  bloomPass.materialHighPassFilter.fragmentShader = bloomPass.materialHighPassFilter.fragmentShader.replace(
    /vec4\s+texel\s*=\s*texture2D\s*\(\s*tDiffuse\s*,\s*vUv\s*\)\s*;/,
    `vec4 texel = texture2D( tDiffuse, vUv );
    texel.r = (texel.r >= 0.0 && texel.r <= 32.0) ? texel.r : (texel.r > 32.0 ? 32.0 : 0.0);
    texel.g = (texel.g >= 0.0 && texel.g <= 32.0) ? texel.g : (texel.g > 32.0 ? 32.0 : 0.0);
    texel.b = (texel.b >= 0.0 && texel.b <= 32.0) ? texel.b : (texel.b > 32.0 ? 32.0 : 0.0);`
  );
  bloomPass.materialHighPassFilter.needsUpdate = true;
}
composer.addPass(bloomPass);
composer.addPass(new OutputPass());

// ============================================================
// 1. Zero-Loop Geodesic Gargantua + Relativistic Plunge + 5D Tesseract
// ============================================================
const backdropUniforms = {
  uRes: { value: new THREE.Vector2(window.innerWidth, window.innerHeight) },
  uTime: { value: 0 },
  uCamPos: { value: new THREE.Vector3() },
  uCamRight: { value: new THREE.Vector3(1, 0, 0) },
  uCamUp: { value: new THREE.Vector3(0, 1, 0) },
  uCamForward: { value: new THREE.Vector3(0, 0, -1) },
  uTanHalfFov: { value: Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5)) },
  uGlow: { value: 1.18 },
  uPlunge: { value: 0 },
  uTesseract: { value: 0 },
  uDataPulse: { value: 0 },
  uCollapse: { value: 0 },
  uNoiseTex: { value: sharedNoiseTex },
  uGeoSummary: { value: geodesicAtlas.summaryTex },
  uGeoCurve: { value: geodesicAtlas.curveTex },
};

const backdropMesh = new THREE.Mesh(
  new THREE.PlaneGeometry(2, 2),
  new THREE.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: backdropUniforms,
    vertexShader: BACKDROP_VERT,
    fragmentShader: BACKDROP_FRAG,
  })
);
backdropMesh.frustumCulled = false;
backdropMesh.matrixAutoUpdate = false;
backdropMesh.renderOrder = -100;
scene.add(backdropMesh);

const horizonOccluder = new THREE.Mesh(
  new THREE.SphereGeometry(69.0, 48, 48),
  new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: true })
);
horizonOccluder.matrixAutoUpdate = false;
horizonOccluder.renderOrder = -50;
scene.add(horizonOccluder);

// Procedural Gargantua Space IBL Environment Map (baked once at startup via PMREMGenerator!)
// Gives all metallic & ceramic PBR hulls silky-smooth wrap reflections instead of harsh dark-to-blown-out clipping!
function createSpaceEnvironment(glRenderer) {
  const pmrem = new THREE.PMREMGenerator(glRenderer);
  pmrem.compileEquirectangularShader();
  const envScene = new THREE.Scene();

  const envDome = new THREE.Mesh(
    new THREE.SphereGeometry(20, 48, 32),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      vertexShader: `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        varying vec3 vDir;
        void main() {
          vec3 d = normalize(vDir);
          // Deep indigo-navy cosmos poles
          vec3 zenith = vec3(0.06, 0.11, 0.22);
          vec3 nadir  = vec3(0.05, 0.04, 0.07);
          vec3 col = mix(nadir, zenith, smoothstep(-0.6, 0.6, d.y));

          // Soft equatorial accretion-disk amber glow band
          float band = exp(-abs(d.y) * 4.2);
          col += vec3(0.55, 0.34, 0.15) * band * 0.72;

          // Broad warm key lobe toward Gargantua + cool azure starlight bounce opposite
          float warmLobe = pow(max(dot(d, normalize(vec3(0.75, 0.28, -0.58))), 0.0), 3.0);
          float coolLobe = pow(max(dot(d, normalize(vec3(-0.72, 0.32, 0.62))), 0.0), 3.5);
          col += vec3(1.15, 0.84, 0.48) * warmLobe * 0.85;
          col += vec3(0.32, 0.58, 0.98) * coolLobe * 0.48;

          gl_FragColor = vec4(col, 1.0);
        }
      `,
    })
  );
  envScene.add(envDome);

  const envRT = pmrem.fromScene(envScene, 0.04);
  envDome.geometry.dispose();
  envDome.material.dispose();
  pmrem.dispose();
  return envRT.texture;
}

scene.environment = createSpaceEnvironment(renderer);
scene.environmentIntensity = 0.72;

// Physically balanced lighting (no HDR blowout or flat dark clipping across Gargantua's 600-unit orbital disk!)
const gargantuaLight = new THREE.PointLight(0xffcb80, 56, 1450, 0.48);
scene.add(gargantuaLight);
const rimLight = new THREE.DirectionalLight(0xffe7bc, 1.45);
rimLight.position.set(18, 10, -8);
scene.add(rimLight);
const coolRim = new THREE.DirectionalLight(0x6ea8fe, 0.78);
coolRim.position.set(-15, 6, 12);
scene.add(coolRim);
const hemiLight = new THREE.HemisphereLight(0x88b4e8, 0x3b2615, 0.58);
scene.add(hemiLight);
scene.add(new THREE.AmbientLight(0x1e2a42, 0.22));

// ============================================================
// 2. Monumental Space World: 3D Mega-Wave Miller's Planet + Atmosphere!
// ============================================================
const spaceWorld = new THREE.Group();
scene.add(spaceWorld);

const millerGroup = new THREE.Group();
spaceWorld.add(millerGroup);

const millerUniforms = { uTime: { value: 0 }, uNoiseTex: { value: sharedNoiseTex } };
// Layer 1: Dense 128x128 asymmetric trochoidal mega-tsunami ocean sphere!
const millerPlanet = new THREE.Mesh(
  new THREE.SphereGeometry(SCALE.MILLER_R, 128, 128),
  new THREE.ShaderMaterial({
    uniforms: millerUniforms,
    vertexShader: MILLER_VERT,
    fragmentShader: MILLER_FRAG,
  })
);
millerGroup.add(millerPlanet);

// Layer 2: Separate Floating 3D Parallax Cyclone Cloud Deck (drifts visibly ABOVE the towering mega-waves!)
const millerClouds = new THREE.Mesh(
  new THREE.SphereGeometry(SCALE.MILLER_R * 1.105, 72, 72),
  new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: millerUniforms,
    vertexShader: MILLER_CLOUDS_VERT,
    fragmentShader: MILLER_CLOUDS_FRAG,
  })
);
millerGroup.add(millerClouds);

// Layer 3: Dual-Scatter Cyan-to-Gold Rayleigh/Mie Atmospheric Limb Shell
const millerAtmo = new THREE.Mesh(
  new THREE.SphereGeometry(SCALE.MILLER_R * 1.18, 56, 56),
  new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.BackSide,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      varying vec3 vN;
      varying vec3 vP;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vP = wp.xyz;
        vN = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      varying vec3 vN;
      varying vec3 vP;
      void main() {
        vec3 n = normalize(vN);
        vec3 v = normalize(cameraPosition - vP);
        vec3 l = normalize(-vP);
        float rimDot = clamp(1.0 + dot(n, v), 0.0, 1.0);
        float rim = pow(max(rimDot, 0.0001), 3.6) * smoothstep(0.0, 0.05, rimDot);
        float sunDot = dot(-n, l);
        float day = smoothstep(-0.28, 0.65, sunDot);
        float tArg = (sunDot - 0.02) * 3.8;
        float sunset = exp(-(tArg * tArg));
        vec3 rayleigh = vec3(0.18, 0.72, 1.0);
        vec3 mieGold  = vec3(1.0, 0.68, 0.28);
        vec3 col = mix(rayleigh, mieGold, sunset * 0.75 + day * 0.22);
        gl_FragColor = vec4(col * 1.55, clamp(rim * (0.22 + day * 0.78 + sunset * 0.35), 0.0, 1.0));
      }
    `,
  })
);
millerGroup.add(millerAtmo);

// ============================================================
// 3. Movie-Accurate 12-Module "ENDURANCE" Ring Spacecraft!
// ============================================================
const endurance = createEnduranceMesh(SCALE.ENDURANCE_RING);
const enduranceRoot = endurance.root;
const enduranceSpinGroup = endurance.spinGroup;
const breachLocalPos = endurance.breachLocalPos;
const breachGlow = endurance.breachGlow;
const enduranceMainPlumeMat = endurance.mainPlumeMat;
const dockTargetRing = endurance.dockTargetRing;
const dockTargetMat = endurance.dockTargetMat;
const distressLight = endurance.distressLight;
spaceWorld.add(enduranceRoot);

// Smooth circular glowing ember sprite for breach sparks (eliminates blocky square points!)
function createSparkSprite() {
  const c = document.createElement('canvas');
  c.width = 32; c.height = 32;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(16, 16, 1, 16, 16, 15);
  g.addColorStop(0, 'rgba(255, 250, 220, 1)');
  g.addColorStop(0.35, 'rgba(255, 175, 75, 0.9)');
  g.addColorStop(1, 'rgba(255, 110, 20, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 32, 32);
  return new THREE.CanvasTexture(c);
}

const SPARK_COUNT = 120;
const sparkPositions = new Float32Array(SPARK_COUNT * 3);
const sparkData = [];
for (let i = 0; i < SPARK_COUNT; i++) {
  sparkData.push({ pos: new THREE.Vector3(), vel: new THREE.Vector3(), life: Math.random() });
}
const sparkGeo = new THREE.BufferGeometry();
sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPositions, 3));
const breachSparks = new THREE.Points(
  sparkGeo,
  new THREE.PointsMaterial({
    color: 0xffb35c,
    map: createSparkSprite(),
    size: 0.085,
    transparent: true,
    opacity: 0.95,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })
);
breachSparks.visible = false;
enduranceSpinGroup.add(breachSparks);

function updateBreachSparks(dt, active) {
  breachSparks.visible = active;
  distressLight.intensity = active ? (3.5 + Math.sin(state.simTime * 14) * 3.0) : 0;
  if (!active) return;
  for (let i = 0; i < SPARK_COUNT; i++) {
    const s = sparkData[i];
    s.life -= dt * 1.1;
    if (s.life <= 0) {
      s.life = 0.35 + Math.random() * 0.75;
      s.pos.copy(breachLocalPos);
      s.vel.set((Math.random() - 0.5) * 1.9, (Math.random() - 0.5) * 1.9, (Math.random() - 0.2) * 1.6);
    }
    s.pos.addScaledVector(s.vel, dt);
    sparkPositions[i * 3] = s.pos.x;
    sparkPositions[i * 3 + 1] = s.pos.y;
    sparkPositions[i * 3 + 2] = s.pos.z;
  }
  sparkGeo.attributes.position.needsUpdate = true;
}

const orbitPts = [];
for (let i = 0; i <= 140; i++) {
  const a = (i / 140) * Math.PI * 2;
  orbitPts.push(new THREE.Vector3(Math.cos(a), Math.sin(a) * Math.sin(SCALE.ORBIT_INCL), Math.sin(a) * Math.cos(SCALE.ORBIT_INCL)));
}
const orbitGuide = new THREE.Line(
  new THREE.BufferGeometry().setFromPoints(orbitPts),
  new THREE.LineBasicMaterial({ color: 0xffe0aa, transparent: true, opacity: 0.10 })
);
orbitGuide.scale.setScalar(SCALE.ENDURANCE_ORBIT);
spaceWorld.add(orbitGuide);

const escapeArcGeo = new THREE.BufferGeometry();
const escapeArcPts = new Float32Array(24 * 3);
escapeArcGeo.setAttribute('position', new THREE.BufferAttribute(escapeArcPts, 3));
const escapeArcLine = new THREE.Line(
  escapeArcGeo,
  new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending })
);
escapeArcLine.frustumCulled = false;
spaceWorld.add(escapeArcLine);

// ============================================================
// 4. Pilot Ranger Mk II + Lander 1 + Contrails + Starstreaks
// ============================================================
const ranger = createRangerMesh();
const rangerGroup = ranger.group;
scene.add(rangerGroup);

const lander = createLanderMesh();
const landerGroup = lander.group;
landerGroup.visible = false;
spaceWorld.add(landerGroup);

// ============================================================
// 4B. Real 3D Interstellar 5D Tesseract Cathedral, Murph's Bedroom & Watch!
// ============================================================
const tesseractWorld = createTesseractWorld();
scene.add(tesseractWorld.group);

const ship = {
  pos: new THREE.Vector3(-264.0, 48.0, 194.0),
  vel: new THREE.Vector3(0, 0, 0),
  quat: new THREE.Quaternion(),
  angVel: new THREE.Vector3(0, 0, 0),
  thrustVisual: 0,
};

const TRAIL_LEN = 36;
function createContrail(offsetX) {
  const pts = new Float32Array(TRAIL_LEN * 3);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pts, 3));
  const mat = new THREE.LineBasicMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const line = new THREE.Line(geo, mat);
  line.frustumCulled = false;
  scene.add(line);
  return { line, geo, pts, mat, offset: new THREE.Vector3(offsetX, 0.008, 0.23) };
}
const contrailL = createContrail(-0.085);
const contrailR = createContrail(0.085);

function resetContrails() {
  for (const c of [contrailL, contrailR]) {
    _v1.copy(c.offset).applyQuaternion(ship.quat).add(ship.pos);
    for (let i = 0; i < TRAIL_LEN; i++) {
      c.pts[i * 3] = _v1.x;
      c.pts[i * 3 + 1] = _v1.y;
      c.pts[i * 3 + 2] = _v1.z;
    }
    c.geo.attributes.position.needsUpdate = true;
  }
}

function updateContrails(visible, boost, stress) {
  const show = visible && !state.cockpit && !state.millerInspect && state.mission !== 3 && ship.vel.lengthSq() > 0.35;
  for (const c of [contrailL, contrailR]) {
    c.line.visible = show;
    if (!show) continue;
    for (let i = TRAIL_LEN - 1; i > 0; i--) {
      c.pts[i * 3] = c.pts[(i - 1) * 3];
      c.pts[i * 3 + 1] = c.pts[(i - 1) * 3 + 1];
      c.pts[i * 3 + 2] = c.pts[(i - 1) * 3 + 2];
    }
    _v1.copy(c.offset).applyQuaternion(ship.quat).add(ship.pos);
    c.pts[0] = _v1.x;
    c.pts[1] = _v1.y;
    c.pts[2] = _v1.z;
    c.geo.attributes.position.needsUpdate = true;
    c.mat.color.setRGB(0.49 + stress * 0.51, 0.83 * (1 - stress * 0.6), 0.98 * (1 - stress * 0.9));
    c.mat.opacity = boost || stress > 0.25 ? 0.72 : 0.35;
  }
}

const STREAK_COUNT = 160;
const streakPos = new Float32Array(STREAK_COUNT * 6);
const streakOrigins = [];
for (let i = 0; i < STREAK_COUNT; i++) {
  streakOrigins.push(new THREE.Vector3((Math.random() - 0.5) * 34, (Math.random() - 0.5) * 34, (Math.random() - 0.5) * 34));
}
const streakGeo = new THREE.BufferGeometry();
streakGeo.setAttribute('position', new THREE.BufferAttribute(streakPos, 3));
const streakMat = new THREE.LineBasicMaterial({
  color: 0xdbeafe,
  transparent: true,
  opacity: 0.0,
  blending: THREE.AdditiveBlending,
  depthWrite: false,
});
const speedStreaks = new THREE.LineSegments(streakGeo, streakMat);
speedStreaks.frustumCulled = false;
scene.add(speedStreaks);

function updateSpeedStreaks() {
  const spd = ship.vel.length();
  const show = state.started && !state.millerInspect && (spd > 2.2 || state.plunging);
  speedStreaks.visible = show;
  if (!show) return;

  streakMat.opacity = state.plunging ? 0.55 : Math.min(0.65, (spd - 2.2) * 0.065);
  const tailScale = state.plunging ? 0.14 : Math.min(0.18, spd * 0.012);

  for (let i = 0; i < STREAK_COUNT; i++) {
    const p = streakOrigins[i];
    if (p.x - ship.pos.x > 17) p.x -= 34; else if (p.x - ship.pos.x < -17) p.x += 34;
    if (p.y - ship.pos.y > 17) p.y -= 34; else if (p.y - ship.pos.y < -17) p.y += 34;
    if (p.z - ship.pos.z > 17) p.z -= 34; else if (p.z - ship.pos.z < -17) p.z += 34;

    streakPos[i * 6] = p.x;
    streakPos[i * 6 + 1] = p.y;
    streakPos[i * 6 + 2] = p.z;
    streakPos[i * 6 + 3] = p.x - ship.vel.x * tailScale;
    streakPos[i * 6 + 4] = p.y - ship.vel.y * tailScale;
    streakPos[i * 6 + 5] = p.z - ship.vel.z * tailScale;
  }
  streakGeo.attributes.position.needsUpdate = true;
}

// Optimized glowing relativistic accretion dust ring (2800 rich particles spanning full 600-unit Gargantua disk!)
const DUST_COUNT = 2800;
const dustPos = new Float32Array(DUST_COUNT * 3);
const dustRand = new Float32Array(DUST_COUNT * 4);
for (let i = 0; i < DUST_COUNT; i++) {
  const r = 64.0 + Math.pow(Math.random(), 1.5) * 236.0;
  const a = Math.random() * Math.PI * 2;
  dustPos[i * 3] = Math.cos(a) * r;
  dustPos[i * 3 + 1] = (Math.random() - 0.5) * (3.2 + r * 0.048);
  dustPos[i * 3 + 2] = Math.sin(a) * r;
  dustRand[i * 4] = r;
  dustRand[i * 4 + 1] = a;
  dustRand[i * 4 + 2] = (3.4 + Math.random() * 2.8) / Math.pow(r, 0.72);
  dustRand[i * 4 + 3] = Math.random();
}
const dustGeo = new THREE.BufferGeometry();
dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
dustGeo.setAttribute('aRand', new THREE.BufferAttribute(dustRand, 4));
const dustUniforms = { uTime: { value: 0 }, uTesseract: { value: 0 }, uPixelRatio: { value: renderer.getPixelRatio() } };

const dustPoints = new THREE.Points(
  dustGeo,
  new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: dustUniforms,
    vertexShader: `
      attribute vec4 aRand;
      uniform float uTime;
      uniform float uTesseract;
      uniform float uPixelRatio;
      varying float vTemp;
      void main() {
        float r = aRand.x;
        float a = aRand.y + uTime * aRand.z;
        vec3 spacePos = vec3(cos(a) * r, position.y, sin(a) * r);
        vec3 tessPos = vec3(sin(a * 2.0 + uTime * 0.15) * 14.0, (aRand.w - 0.5) * 18.0, cos(a * 1.7 + uTime * 0.18) * 14.0);
        vec3 pos = mix(spacePos, tessPos, uTesseract);
        vTemp = clamp(1.25 - (r - 60.0) * 0.006, 0.0, 1.0);
        vec4 mv = modelViewMatrix * vec4(pos, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = clamp((88.0 + aRand.w * 115.0) * uPixelRatio / max(-mv.z, 3.0), 1.2, 10.5);
      }
    `,
    fragmentShader: `
      varying float vTemp;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        if (d > 0.5) discard;
        float s = smoothstep(0.5, 0.05, d);
        float alpha = s * s;
        vec3 col = mix(vec3(0.88, 0.42, 0.12), vec3(1.0, 0.96, 0.85), vTemp);
        gl_FragColor = vec4(col * 1.3, alpha * 0.44);
      }
    `,
  })
);
scene.add(dustPoints);

// ============================================================
// 5. AAA Cockpit Interior Live MFDs (Radar + ADI Horizon + Thermal Hull!)
// ============================================================
function drawCockpitInstruments(rollRad, pitchVal, stress) {
  if (!state.cockpit || !state.started) return;

  // 1) LEFT MFD: Sweeping Orbital Tactical Radar
  {
    const w = mfdRadarCanvas.width, h = mfdRadarCanvas.height;
    const cx = w * 0.5, cy = h * 0.52;
    const scale = 0.135;
    mfdRadarCtx.clearRect(0, 0, w, h);

    // Sweeping radar wedge
    const sweep = state.simTime * 1.8;
    const sg = mfdRadarCtx.createRadialGradient(cx, cy, 4, cx, cy, 52);
    sg.addColorStop(0, 'rgba(56, 189, 248, 0.28)');
    sg.addColorStop(1, 'rgba(56, 189, 248, 0)');
    mfdRadarCtx.fillStyle = sg;
    mfdRadarCtx.beginPath();
    mfdRadarCtx.moveTo(cx, cy);
    mfdRadarCtx.arc(cx, cy, 52, sweep - 0.55, sweep);
    mfdRadarCtx.closePath();
    mfdRadarCtx.fill();

    mfdRadarCtx.strokeStyle = 'rgba(56, 189, 248, 0.2)';
    mfdRadarCtx.lineWidth = 1;
    [16, 32, 48].forEach((rad) => {
      mfdRadarCtx.beginPath(); mfdRadarCtx.arc(cx, cy, rad, 0, Math.PI * 2); mfdRadarCtx.stroke();
    });

    // Gargantua Horizon center
    mfdRadarCtx.fillStyle = '#000';
    mfdRadarCtx.strokeStyle = '#fbbf24';
    mfdRadarCtx.lineWidth = 1.4;
    mfdRadarCtx.beginPath(); mfdRadarCtx.arc(cx, cy, SCALE.SHADOW_R * scale, 0, Math.PI * 2); mfdRadarCtx.fill(); mfdRadarCtx.stroke();

    if (state.mission !== 3) {
      const mx = cx + millerGroup.position.x * scale, my = cy + millerGroup.position.z * scale;
      mfdRadarCtx.fillStyle = '#38bdf8';
      mfdRadarCtx.beginPath(); mfdRadarCtx.arc(mx, my, 3.2, 0, Math.PI * 2); mfdRadarCtx.fill();

      const ex = cx + enduranceRoot.position.x * scale, ey = cy + enduranceRoot.position.z * scale;
      mfdRadarCtx.strokeStyle = '#fde047'; mfdRadarCtx.lineWidth = 1.4;
      mfdRadarCtx.beginPath(); mfdRadarCtx.arc(ex, ey, 3.4, 0, Math.PI * 2); mfdRadarCtx.stroke();

      const sx = cx + ship.pos.x * scale, sy = cy + ship.pos.z * scale;
      mfdRadarCtx.fillStyle = '#34d399';
      mfdRadarCtx.beginPath(); mfdRadarCtx.arc(sx, sy, 3.0, 0, Math.PI * 2); mfdRadarCtx.fill();
      mfdRadarCtx.strokeStyle = 'rgba(52,211,153,0.8)';
      mfdRadarCtx.beginPath(); mfdRadarCtx.moveTo(sx, sy); mfdRadarCtx.lineTo(sx + _tmpForward.x * 12, sy + _tmpForward.z * 12); mfdRadarCtx.stroke();
    }
  }

  // 2) CENTER MFD: Live Attitude Director Indicator (ADI Horizon Ball!)
  {
    const w = mfdAdiCanvas.width, h = mfdAdiCanvas.height;
    const cx = w * 0.5, cy = h * 0.5;
    mfdAdiCtx.clearRect(0, 0, w, h);

    mfdAdiCtx.save();
    mfdAdiCtx.beginPath();
    mfdAdiCtx.arc(cx, cy, 42, 0, Math.PI * 2);
    mfdAdiCtx.clip();

    mfdAdiCtx.translate(cx, cy);
    mfdAdiCtx.rotate(rollRad);
    const pOff = pitchVal * 32;

    // Deep cosmic upper hemisphere + warm amber lower hemisphere
    mfdAdiCtx.fillStyle = '#0c2440';
    mfdAdiCtx.fillRect(-60, -60 + pOff, 120, 60);
    mfdAdiCtx.fillStyle = '#291a0d';
    mfdAdiCtx.fillRect(-60, pOff, 120, 60);

    // Horizon line & pitch ladder ticks
    mfdAdiCtx.strokeStyle = '#38bdf8';
    mfdAdiCtx.lineWidth = 1.5;
    mfdAdiCtx.beginPath(); mfdAdiCtx.moveTo(-48, pOff); mfdAdiCtx.lineTo(48, pOff); mfdAdiCtx.stroke();

    mfdAdiCtx.strokeStyle = 'rgba(186,230,253,0.5)';
    mfdAdiCtx.lineWidth = 1;
    [-22, -11, 11, 22].forEach((dy) => {
      const len = Math.abs(dy) === 22 ? 18 : 11;
      mfdAdiCtx.beginPath(); mfdAdiCtx.moveTo(-len, pOff + dy); mfdAdiCtx.lineTo(len, pOff + dy); mfdAdiCtx.stroke();
    });
    mfdAdiCtx.restore();

    // Fixed center aircraft datum & outer bezel ring
    mfdAdiCtx.strokeStyle = 'rgba(56,189,248,0.45)';
    mfdAdiCtx.lineWidth = 1.4;
    mfdAdiCtx.beginPath(); mfdAdiCtx.arc(cx, cy, 42, 0, Math.PI * 2); mfdAdiCtx.stroke();

    mfdAdiCtx.strokeStyle = '#fde047';
    mfdAdiCtx.lineWidth = 2;
    mfdAdiCtx.beginPath();
    mfdAdiCtx.moveTo(cx - 16, cy); mfdAdiCtx.lineTo(cx - 5, cy);
    mfdAdiCtx.moveTo(cx + 5, cy); mfdAdiCtx.lineTo(cx + 16, cy);
    mfdAdiCtx.stroke();
    mfdAdiCtx.fillStyle = '#fde047';
    mfdAdiCtx.beginPath(); mfdAdiCtx.arc(cx, cy, 2, 0, Math.PI * 2); mfdAdiCtx.fill();
  }

  // 3) RIGHT MFD: Live Ranger Hull Thermal Wireframe Schematic!
  {
    const w = mfdHullCanvas.width, h = mfdHullCanvas.height;
    const cx = w * 0.5, cy = h * 0.52;
    mfdHullCtx.clearRect(0, 0, w, h);

    const stretch = 1 + Math.pow(stress, 1.7) * 0.45;
    const sq = 1 / Math.sqrt(stretch);
    const cr = Math.floor(56 + stress * 199);
    const cg = Math.floor(189 * (1 - stress * 0.72));
    const cb = Math.floor(248 * (1 - stress * 0.92));

    mfdHullCtx.save();
    mfdHullCtx.translate(cx, cy);
    mfdHullCtx.scale(sq, stretch);
    mfdHullCtx.strokeStyle = `rgb(${cr},${cg},${cb})`;
    mfdHullCtx.fillStyle = `rgba(${cr},${cg},${cb},0.16)`;
    mfdHullCtx.lineWidth = 1.5;

    // Delta-wedge Ranger wireframe outline
    mfdHullCtx.beginPath();
    mfdHullCtx.moveTo(0, -32);
    mfdHullCtx.lineTo(14, -10);
    mfdHullCtx.lineTo(28, 22);
    mfdHullCtx.lineTo(18, 28);
    mfdHullCtx.lineTo(-18, 28);
    mfdHullCtx.lineTo(-28, 22);
    mfdHullCtx.lineTo(-14, -10);
    mfdHullCtx.closePath();
    mfdHullCtx.fill();
    mfdHullCtx.stroke();

    // Canopy diamond + spinal rib
    mfdHullCtx.beginPath();
    mfdHullCtx.moveTo(0, -20); mfdHullCtx.lineTo(6, -6); mfdHullCtx.lineTo(0, 12); mfdHullCtx.lineTo(-6, -6);
    mfdHullCtx.closePath();
    mfdHullCtx.stroke();
    mfdHullCtx.restore();
  }
}

// ============================================================
// 6. Smooth Cinematic Mission Transitions (Zero Sudden Snaps!)
// ============================================================
function beginMissionTransition(targetIdx) {
  if (state.transitioning) return;
  if (state.millerInspect) exitMillerInspect();

  const meta = ACT_META[targetIdx] || ACT_META[0];
  transActEl.textContent = meta.act;
  transNameEl.textContent = meta.name;

  state.transitioning = true;
  state.transTimer = 0;
  state.transTargetMission = targetIdx;
  state.transSwitched = false;
  state.transCamStartPos.copy(camera.position);
  state.transCamStartQuat.copy(camera.quaternion);
  setContextualInteract(null);
  successModal.classList.add('hidden');
  document.body.classList.add('in-transition');
  cinemaBars.classList.add('active');
}

function enterMillerInspect() {
  state.millerInspect = true;
  state.millerZoom = 0.58;
  slMillerZoom.value = 58;
  setContextualInteract(null);
  millerZoomHud.classList.remove('hidden');
  if (document.pointerLockElement === renderer.domElement) document.exitPointerLock?.();
  pushComm('COOPER', 'Wait a second... those aren\'t mountains — THEY\'RE WAVES! Use Scroll or Zoom slider to inspect!', 5.2, true);
  syncUI();
}

function exitMillerInspect() {
  state.millerInspect = false;
  millerZoomHud.classList.add('hidden');
  syncUI();
}

// ============================================================
// 7. Waypoints, Contextual [E] Interact & TARS Comms
// ============================================================
function updateWaypoint(el, distEl, worldPos, show, labelOverride) {
  if (!show || !state.started || state.mission === 3 || state.plunging || state.millerInspect || state.transitioning) {
    el.classList.add('hidden');
    return;
  }
  el.classList.remove('hidden');
  _projVec.copy(worldPos).project(camera);

  const behind = _projVec.z > 1.0;
  let sx = (_projVec.x * 0.5 + 0.5) * window.innerWidth;
  let sy = (0.5 - _projVec.y * 0.5) * window.innerHeight;
  if (behind) { sx = window.innerWidth - sx; sy = window.innerHeight - sy; }

  const pad = 44;
  const offScreen = behind || sx < pad || sx > window.innerWidth - pad || sy < 86 || sy > window.innerHeight - 66;
  sx = Math.max(pad, Math.min(window.innerWidth - pad, sx));
  sy = Math.max(86, Math.min(window.innerHeight - 66, sy));

  el.style.transform = `translate(${sx | 0}px, ${sy | 0}px) translate(-50%, -50%)`;
  el.classList.toggle('offscreen', offScreen);

  if (distEl) {
    const km = ship.pos.distanceTo(worldPos) * 14000;
    distEl.textContent = labelOverride || (km > 100000 ? `${(km / 1000).toFixed(0)}k km` : `${km.toFixed(0)} km`);
  }
}

function setContextualInteract(actionObj) {
  state.activeInteract = actionObj;
  if (actionObj && !state.transitioning && !state.millerInspect) {
    interactLabel.textContent = actionObj.label;
    interactPrompt.classList.remove('hidden');
  } else {
    interactPrompt.classList.add('hidden');
  }
}

function triggerContextualInteract() {
  if (!state.activeInteract) return false;
  const fn = state.activeInteract.action;
  setContextualInteract(null);
  fn();
  return true;
}
interactPrompt.addEventListener('click', triggerContextualInteract);

function pushComm(speaker, text, duration = 4.2, clearFirst = false) {
  if (clearFirst) { state.commsQueue.length = 0; state.commsTimer = 0; }
  state.commsQueue.push({ speaker, text, duration });
}

function updateComms(dt) {
  if (state.commsTimer > 0) {
    state.commsTimer -= dt;
    if (state.commsTimer <= 0) tarsBox.classList.remove('visible');
  } else if (state.commsQueue.length > 0) {
    const next = state.commsQueue.shift();
    tarsSpeaker.textContent = next.speaker;
    tarsText.textContent = next.text;
    tarsBox.classList.add('visible');
    state.commsTimer = next.duration;
  }
}

function showSuccess(title, desc, nextLabel, nextFn) {
  successTitle.textContent = title;
  successDesc.textContent = desc;
  btnNextMission.textContent = nextLabel;
  btnNextMission.onclick = () => {
    successModal.classList.add('hidden');
    nextFn();
  };
  successModal.classList.remove('hidden');
}

function fireQuantumDataPulse() {
  if (state.mission !== 3 || state.quantumSteps >= 3) return;
  state.dataPulse = 1.0;
  state.quantumSteps = Math.min(3, state.quantumSteps + 1);
  audio.playQuantumPulse(state.quantumSteps);
  tesseractWorld.triggerGravityPulse(state.quantumSteps);

  flashOverlay.style.opacity = '0.32';
  setTimeout(() => { flashOverlay.style.opacity = '0'; }, 180);

  barQuantum.style.width = `${Math.round((state.quantumSteps / 3) * 100)}%`;
  barQuantum.classList.toggle('locked', state.quantumSteps >= 3);

  if (state.quantumSteps === 1) {
    lblQuantum.textContent = '1 / 3 · BOOKS TOPPLED · "S · T · A · Y" ENCODED';
    lblMorse.textContent = '· · ·   —   · —   — · — —   [BOOKS FALLING INTO MURPH\'S BEDROOM]';
    pushComm('COOPER', 'Look at the shelves — books are falling into her bedroom! Encoding gravity Morse into Murph\'s watch!', 4.4, true);
  } else if (state.quantumSteps === 2) {
    lblQuantum.textContent = '2 / 3 · SINGULARITY DATA STREAMING INTO WATCH...';
    lblMorse.textContent = '— · — ·   — — —   · —   — ·   —   ·· —   — —   [QUANTUM GRAVITY STREAM]';
    pushComm('TARS', 'Singularity quantum telemetry locked onto the second hand! One more gravity pluck to finish!', 4.4, true);
  } else {
    lblQuantum.textContent = '3 / 3 · EUREKA! — TESSERACT CLOSING IN 4D...';
    lblMorse.textContent = '·   ·· —   · — ·   ·   — · —   · —   [E U R E K A !  ·  5D BULK FOLDING]';
    btnQuantumPulse.classList.remove('pulse-ready');
    btnQuantumPulse.textContent = 'TESSERACT CLOSING...';
    tesseractWorld.startCollapse();
    audio.playTesseractCollapse();
    pushComm('MURPH', '"Eureka!" — Cooper, she solved it! They\'re closing the Tesseract — hold on!', 5.2, true);
  }
}

function setupMissionImmediate(idx) {
  state.mission = idx;
  state.plunging = false;
  state.plungeTimer = 0;
  state.plungeProgress = 0;
  state.plungeStageNotified = 0;
  state.bhStress = 0;
  state.freeLookYaw = 0;
  state.freeLookPitch = 0;
  setContextualInteract(null);

  successModal.classList.add('hidden');
  dockHud.classList.add('hidden');
  dockGuideOverlay.classList.add('hidden');
  slingshotHud.classList.add('hidden');
  tesseractHud.classList.add('hidden');
  plungeHud.classList.add('hidden');

  const inTess = idx === 3;
  state.tesseractMix = inTess ? 1.0 : 0.0;
  spaceWorld.visible = !inTess;
  horizonOccluder.visible = !inTess;
  tesseractWorld.group.visible = inTess;
  gargantuaLight.visible = !inTess;
  rimLight.intensity = inTess ? 0.35 : 1.45;
  coolRim.intensity = inTess ? 0.25 : 0.78;
  hemiLight.intensity = inTess ? 0.42 : 0.58;
  scene.environmentIntensity = inTess ? 0.45 : 0.72;
  backdropUniforms.uCollapse.value = 0.0;
  state.tessCollapseDone = false;
  landerGroup.visible = false;
  enduranceMainPlumeMat.opacity = 0;
  escapeArcLine.material.opacity = 0;
  audio.setTesseractMode(inTess);

  ship.vel.set(0, 0, 0);
  ship.angVel.set(0, 0, 0);

  if (idx === 0) {
    missionTitle.textContent = '01 · GARGANTUA FREE FLIGHT';
    missionObj.textContent = 'True Cosmic Scale · Cruise (W) or Shift-Boost across vast space · Press [E] at Endurance or Miller\'s Planet!';
    state.enduranceAngle = 2.52;
    updateEnduranceOrbit(0);
    ship.pos.set(-264.0, 48.0, 194.0);
    _m1.lookAt(ship.pos, _v1.set(-36.0, 2.0, 0.0), _upY);
    ship.quat.setFromRotationMatrix(_m1);
    resetContrails();
    if (state.started) pushComm('TARS', 'Outer orbit above Gargantua. Endurance is dead ahead, Miller\'s Planet just beyond — hold Shift to boost and press [E] on approach!', 5.4, true);
  } else if (idx === 1) {
    missionTitle.textContent = '02 · NO TIME FOR CAUTION';
    missionObj.textContent = 'Phase 1: Match spin [E] & dock [A/D + W] · Phase 2: Hold [Q] to counter-rotate & stabilize BOTH ships!';
    dockHud.classList.remove('hidden');
    dockGuideOverlay.classList.remove('hidden');
    dockGaugesPhase1.classList.remove('hidden');
    dockPhase2Stab.classList.add('hidden');
    dockPhaseTitle.textContent = 'PHASE 1 / 2 · LOCK AIRLOCK (VERTICAL AXIS FIXED)';
    btnTarsSync.classList.remove('hidden');

    state.enduranceRpm = 42.0;
    state.playerRpm = 0;
    state.tarsAutoSync = false;
    state.dockHoldTime = 0;
    state.dockStage = 0;
    state.enduranceAngle = 2.48;

    updateEnduranceOrbit(0);
    _dockAxis.set(0, 0, 1).applyQuaternion(enduranceRoot.quaternion).normalize();
    _dockRight.set(1, 0, 0).applyQuaternion(enduranceRoot.quaternion).normalize();
    ship.pos.copy(enduranceRoot.position).addScaledVector(_dockAxis, 5.0).addScaledVector(_dockRight, 0.72);
    _m1.lookAt(ship.pos, enduranceRoot.position, _upY);
    ship.quat.setFromRotationMatrix(_m1);
    resetContrails();

    pushComm('TARS', 'Vertical plane locked! Match spin with E (or T for TARS Sync), center with A/D, and thrust W to dock.', 4.8, true);
  } else if (idx === 2) {
    // Remember user's previous Cockpit/Chase POV so we restore it right after Stage 2 detach!
    state.savedCockpitBeforeSlingshot = state.cockpit;
    state.cockpit = false;
    missionTitle.textContent = '03 · GARGANTUA 2-STAGE SLINGSHOT';
    missionObj.textContent = 'Free 3rd-Person Camera during Stage 1 & 2 (move/drag mouse to orbit) · Restores flight POV after Stage 2!';
    slingshotHud.classList.remove('hidden');
    state.slingStage = 0;
    state.slingProgress = 0.0;
    state.slingEscapeTimer = 0;
    state.landerDetached = false;
    state.enduranceAngle = 2.75;
    state.slingCamYaw = 0.62;
    state.slingCamPitch = 0.22;
    state.slingCamDist = 6.8;
    landerGroup.visible = true;
    lander.thrusterMat.opacity = 0;
    lblSlingStage.textContent = 'STAGE 1 / 2 · LANDER 1 (TARS) · DRAG OR MOVE MOUSE TO ORBIT CAMERA';
    btnDetach.textContent = 'DETACH LANDER 1 (SPACE)';
    resetContrails();

    pushComm('TARS', '3rd-person orbit camera unlocked — move/drag mouse to watch Lander 1 detach beneath Endurance, then hit SPACE!', 5.0, true);
  } else if (idx === 3) {
    missionTitle.textContent = '04 · THE 5D TESSERACT CATHEDRAL';
    missionObj.textContent = 'Fly inside Murph\'s infinite bookshelf cathedral (WASD) to scrub time · Press SPACE to push books & encode Morse into Murph\'s watch!';
    tesseractHud.classList.remove('hidden');
    tesseractWorld.reset();
    state.quantumSteps = 0;
    state.tessCollapseDone = false;
    state.dataPulse = 0.45;
    barQuantum.style.width = '0%';
    barQuantum.classList.remove('locked');
    btnQuantumPulse.classList.add('pulse-ready');
    btnQuantumPulse.textContent = 'PLUCK GRAVITY (SPACE)';
    lblQuantum.textContent = '0 / 3 · PRESS SPACE TO PLUCK GRAVITY STRINGS';
    lblMorse.textContent = '· · ·  —  · —  — · — —   [FLY TO SCRUB TIME · SPACE TO PUSH BOOKS & ENCODE]';
    lblTessEra.textContent = '2067 · COOPER LEAVES';
    ship.pos.set(0.0, 0.25, 3.2);
    _m1.lookAt(ship.pos, _v1.set(0.0, 0.2, -7.8), _upY);
    ship.quat.setFromRotationMatrix(_m1);
    camera.position.copy(ship.pos);
    camera.quaternion.copy(ship.quat);
    pushComm('TARS', 'You\'re behind Murph\'s bookcase in 5D bulk space! Fly through the glowing harp strings to scrub time, and press SPACE to push books & encode Morse into her watch!', 5.8, true);
  }

  syncUI();
}

function triggerHorizonPlunge() {
  if (state.plunging || state.mission === 3) return;
  if (state.millerInspect) exitMillerInspect();
  state.plunging = true;
  state.plungeTimer = 0;
  state.plungeProgress = 0;
  state.plungeStageNotified = 1;
  setContextualInteract(null);
  slingshotHud.classList.add('hidden');
  dockHud.classList.add('hidden');
  dockGuideOverlay.classList.add('hidden');
  plungeHud.classList.remove('hidden');
  plungeStageLbl.textContent = 'CROSSING PHOTON SPHERE (1.5 Rs) · LIGHT BENDING INWARD';
  audio.playHorizonPlunge();
  pushComm('TARS', 'Crossing the Photon Sphere — gravitational lensing wrapping past 180 degrees!', 3.4, true);
}

// ============================================================
// Endurance Orbit Helper
// ============================================================
function updateEnduranceOrbit(dt) {
  const sinI = Math.sin(SCALE.ORBIT_INCL), cosI = Math.cos(SCALE.ORBIT_INCL);
  const r = state.mission === 1 ? 245.0 : SCALE.ENDURANCE_ORBIT;
  const angSpd = state.mission === 1 ? 0.0 : 0.008;
  state.enduranceAngle -= dt * angSpd;

  _endPos.set(
    Math.cos(state.enduranceAngle) * r,
    Math.sin(state.enduranceAngle) * sinI * r,
    Math.sin(state.enduranceAngle) * cosI * r
  );
  _endVel.set(
    Math.sin(state.enduranceAngle),
    -Math.cos(state.enduranceAngle) * sinI,
    -Math.cos(state.enduranceAngle) * cosI
  ).normalize();

  enduranceRoot.position.copy(_endPos);
  if (state.mission === 1) {
    _v1.copy(_endPos).add(_v2.set(-0.35, 0.0, 1.0));
    enduranceRoot.lookAt(_v1);
  } else {
    _v1.copy(_endPos).add(_endVel);
    enduranceRoot.lookAt(_v1);
    enduranceRoot.rotateX(0.32);
  }

  const rpm = state.mission === 1 ? state.enduranceRpm : 8.5;
  state.enduranceSpinZ += dt * (rpm / 60) * Math.PI * 2;
  enduranceSpinGroup.rotation.z = state.enduranceSpinZ;

  const breachActive = state.mission === 1 && state.dockStage < 2;
  breachGlow.color.setRGB(
    breachActive ? 1.5 + Math.random() * 0.9 : 0.15,
    breachActive ? 0.4 + Math.random() * 0.35 : 0.06,
    0.05
  );
  dockTargetRing.visible = state.mission === 1 && state.dockStage === 0;
  updateBreachSparks(dt, breachActive);
}

// ============================================================
// UI Controls, Fullscreen, Miller Zoom & Input Handling
// ============================================================
const missionBtns = Array.from(document.querySelectorAll('#mission-tabs button'));
const btnView = document.getElementById('btn-view');
const btnMouseLock = document.getElementById('btn-mouselock');
const btnAudio = document.getElementById('btn-audio');
const btnSfx = document.getElementById('btn-sfx');
const btnFs = document.getElementById('btn-fs');
const btnHd = document.getElementById('btn-hd');
const btnZen = document.getElementById('btn-zen');
const btnRestore = document.getElementById('btn-restore');
const btnReturnGarg = document.getElementById('btn-return-gargantua');

function toggleFullscreen() {
  if (!document.fullscreenElement) document.documentElement.requestFullscreen?.();
  else document.exitFullscreen?.();
}
document.addEventListener('fullscreenchange', syncUI);

function launchExperience(withMusic) {
  state.started = true;
  splashScreen.classList.add('fade-out');
  setTimeout(() => splashScreen.classList.add('hidden'), 550);
  // Always enable ship/docking/Tesseract SFX on launch; music toggles independently!
  audio.start(withMusic, true);
  pushComm(
    'TARS',
    withMusic
      ? 'Music & SFX active (press [M] anytime to mute music while keeping SFX). Hold Shift to boost and press [E] at Miller\'s or Endurance!'
      : 'SFX active (Music off — press [M] anytime to toggle music). Hold Shift to boost and press [E] at Miller\'s or Endurance!',
    5.4,
    true
  );
  syncUI();
}
btnLaunchAudio.addEventListener('click', () => launchExperience(true));
btnLaunchMuted.addEventListener('click', () => launchExperience(false));

function togglePointerLock() {
  if (document.pointerLockElement === renderer.domElement) document.exitPointerLock?.();
  else renderer.domElement.requestPointerLock?.();
}

document.addEventListener('pointerlockchange', () => {
  state.pointerLocked = document.pointerLockElement === renderer.domElement;
  if (!state.pointerLocked) {
    state.freeLookYaw *= 0.2;
    state.freeLookPitch *= 0.2;
  }
  syncUI();
});

function syncUI() {
  const inSlingOrbit = state.mission === 2 && state.slingStage < 2;
  missionBtns.forEach((b) => b.classList.toggle('active', Number(b.dataset.mission) === state.mission));
  btnView.textContent = state.cockpit ? 'View: Cockpit' : 'View: Chase';
  btnView.classList.toggle('active', state.cockpit);
  cockpitOverlay.classList.toggle('hidden', !state.cockpit || !state.started || state.millerInspect || inSlingOrbit || state.mission === 3);
  sideTelemetry.classList.toggle('hidden', state.cockpit || state.millerInspect);
  rangerGroup.visible = (!state.cockpit || inSlingOrbit) && state.mission !== 3 && !(state.plunging && state.plungeProgress > 0.78);

  btnMouseLock.textContent = state.pointerLocked ? 'Mouse Lock: ON (Esc)' : 'Mouse Lock (L)';
  btnMouseLock.classList.toggle('active', state.pointerLocked);
  lockCrosshair.classList.toggle('hidden', !state.pointerLocked || state.cockpit || state.millerInspect || inSlingOrbit);

  btnFs.textContent = document.fullscreenElement ? 'Exit Full (F)' : 'Full (F)';
  btnFs.classList.toggle('active', !!document.fullscreenElement);

  btnAudio.textContent = audio.musicEnabled ? 'Music: On' : 'Music: Off';
  btnAudio.classList.toggle('active', audio.musicEnabled);
  btnSfx.textContent = audio.sfxEnabled ? 'SFX: On' : 'SFX: Off';
  btnSfx.classList.toggle('active', audio.sfxEnabled);
  btnHd.textContent = state.hd ? 'HD' : '1x';
  btnTarsSync.classList.toggle('active', state.tarsAutoSync);
  btnTarsSync.textContent = state.tarsAutoSync ? 'TARS Sync: ON' : 'TARS Spin Sync (T)';
}

missionBtns.forEach((b) => b.addEventListener('click', () => {
  if (!state.started) launchExperience(false);
  beginMissionTransition(Number(b.dataset.mission));
}));
btnView.addEventListener('click', () => {
  if (state.mission === 2 && state.slingStage < 2) return;
  state.cockpit = !state.cockpit;
  syncUI();
});
btnMouseLock.addEventListener('click', togglePointerLock);
btnFs.addEventListener('click', toggleFullscreen);
btnAudio.addEventListener('click', () => { audio.toggleMusic(); syncUI(); });
btnSfx.addEventListener('click', () => { audio.toggleSfx(); syncUI(); });
btnHd.addEventListener('click', () => { state.hd = !state.hd; handleResize(); syncUI(); });
btnReturnGarg.addEventListener('click', () => beginMissionTransition(0));
btnDetach.addEventListener('click', () => executeSlingshotDetach());
btnQuantumPulse.addEventListener('click', () => fireQuantumDataPulse());
btnFocusWatch.addEventListener('click', () => {
  if (state.mission !== 3) return;
  ship.pos.set(0.0, 0.35, -3.5);
  ship.vel.set(0, 0, 0);
  ship.angVel.set(0, 0, 0);
  _m1.lookAt(ship.pos, _v1.set(0.0, 0.35, -7.8), _upY);
  ship.quat.setFromRotationMatrix(_m1);
});
btnExitMiller.addEventListener('click', exitMillerInspect);
btnMillerSlingshot.addEventListener('click', () => beginMissionTransition(2));
slMillerZoom.addEventListener('input', () => { state.millerZoom = Number(slMillerZoom.value) / 100; });

btnTarsSync.addEventListener('click', () => {
  state.tarsAutoSync = !state.tarsAutoSync;
  if (state.tarsAutoSync) pushComm('TARS', 'Spin-match assist engaged. Center left/right with A/D and glide in with W.', 3.4, true);
  syncUI();
});

function toggleZen() {
  const z = document.body.classList.toggle('zen');
  btnRestore.classList.toggle('hidden', !z);
}
btnZen.addEventListener('click', toggleZen);
btnRestore.addEventListener('click', toggleZen);

window.addEventListener('keydown', (e) => {
  if (!state.started && (e.code === 'Enter' || e.code === 'Space')) {
    e.preventDefault();
    launchExperience(true);
    return;
  }
  const code = e.code;
  state.keys[code] = true;

  if (state.millerInspect && (code === 'Escape' || code === 'KeyE')) {
    e.preventDefault();
    exitMillerInspect();
    return;
  }

  if (code === 'KeyE' && !e.repeat && state.mission !== 1 && state.activeInteract) {
    e.preventDefault();
    triggerContextualInteract();
    return;
  }

  if (code === 'Space') {
    e.preventDefault();
    if (state.mission === 2) executeSlingshotDetach();
    else if (state.mission === 3) fireQuantumDataPulse();
  }
  if (code === 'KeyF') toggleFullscreen();
  if (code === 'KeyL') togglePointerLock();
  if (code === 'KeyV' && !(state.mission === 2 && state.slingStage < 2)) { state.cockpit = !state.cockpit; syncUI(); }
  if (code === 'KeyH') toggleZen();
  if (code === 'KeyT' && state.mission === 1 && state.dockStage === 0) btnTarsSync.click();
  if (code === 'Backspace') beginMissionTransition(state.mission);
  if (code === 'Digit1') beginMissionTransition(0);
  if (code === 'Digit2') beginMissionTransition(1);
  if (code === 'Digit3') beginMissionTransition(2);
  if (code === 'Digit4') beginMissionTransition(3);
  if (code === 'KeyM') { audio.toggleMusic(); syncUI(); }
  if (code === 'KeyN') { audio.toggleSfx(); syncUI(); }
  if ((code === 'KeyQ' || code === 'KeyE') && !e.repeat) audio.playRcsPuff();
});
window.addEventListener('keyup', (e) => { state.keys[e.code] = false; });

renderer.domElement.addEventListener('pointerdown', (e) => {
  if (!state.started) return;
  if (!state.pointerLocked) {
    state.mouseDragging = true;
    state.lastMouseX = e.clientX;
    state.lastMouseY = e.clientY;
  }
});
window.addEventListener('pointerup', () => { state.mouseDragging = false; });

window.addEventListener('wheel', (e) => {
  if (!state.started) return;
  if (state.millerInspect) {
    e.preventDefault();
    state.millerZoom = Math.max(0.15, Math.min(1.0, state.millerZoom - e.deltaY * 0.0007));
    slMillerZoom.value = Math.round(state.millerZoom * 100);
  } else if (state.mission === 2) {
    e.preventDefault();
    state.slingCamDist = Math.max(3.2, Math.min(20.0, state.slingCamDist + e.deltaY * 0.007));
  }
}, { passive: false });

window.addEventListener('mousemove', (e) => {
  if (!state.started || state.transitioning) return;
  let dx = 0, dy = 0;
  if (state.pointerLocked) {
    dx = e.movementX || 0;
    dy = e.movementY || 0;
  } else if (state.mouseDragging) {
    dx = e.clientX - state.lastMouseX;
    dy = e.clientY - state.lastMouseY;
    state.lastMouseX = e.clientX;
    state.lastMouseY = e.clientY;
  } else {
    return;
  }

  const sens = state.pointerLocked ? 0.0032 : 0.0052;

  if (state.millerInspect) {
    // Freely orbit the optical telescope around Miller's mega-wave ocean globe!
    state.millerYaw -= dx * sens * 1.1;
    state.millerPitch = Math.max(-0.95, Math.min(0.95, state.millerPitch + dy * sens * 1.1));
    return;
  }

  if (state.mission === 2 && state.slingStage < 2) {
    // Mission 3 Slingshot (Stage 1 & 2): Free 3rd-person orbit camera!
    state.slingCamYaw -= dx * sens * 1.35;
    state.slingCamPitch = Math.max(-1.1, Math.min(1.1, state.slingCamPitch + dy * sens * 1.25));
    return;
  }

  const freeLookMode = !!(state.keys.AltLeft || state.keys.AltRight || e.buttons === 2);
  if (freeLookMode && !state.cockpit) {
    state.freeLookYaw = Math.max(-2.6, Math.min(2.6, state.freeLookYaw - dx * sens * 1.45));
    state.freeLookPitch = Math.max(-1.0, Math.min(1.1, state.freeLookPitch + dy * sens * 1.45));
  } else if (state.mission === 1 && state.dockStage === 0) {
    ship.angVel.y -= dx * sens * 0.9; // Horizontal nudge only (Y-axis locked!)
  } else {
    ship.angVel.y -= dx * sens * 1.65;
    ship.angVel.x -= dy * sens * 1.65;
  }
});
renderer.domElement.addEventListener('contextmenu', (e) => e.preventDefault());

// ============================================================
// 2-Stage Authentic Interstellar Slingshot Detach Logic
// ============================================================
function executeSlingshotDetach() {
  if (state.mission !== 2 || state.transitioning) return;

  if (state.slingStage === 0) {
    state.slingStage = 1;
    state.landerDetached = true;
    state.landerPos.copy(landerGroup.position);
    // Clean outboard + aft + Gargantua-inward separation vector so Lander 1 never clips Endurance at any spin angle!
    _v1.copy(landerGroup.position).sub(enduranceRoot.position).normalize();
    _v2.set(0, 0, -1).applyQuaternion(enduranceRoot.quaternion).normalize();
    _v3.copy(enduranceRoot.position).normalize();
    state.landerVel.copy(_v1).multiplyScalar(2.6).addScaledVector(_v2, 3.8).addScaledVector(_v3, -2.4);
    lander.thrusterMat.opacity = 0.95;

    audio.playDetachBoom();
    flashOverlay.style.opacity = '0.55';
    setTimeout(() => { flashOverlay.style.opacity = '0'; }, 220);

    lblSlingStage.textContent = 'STAGE 2 / 2 · RANGER 2 (COOPER) · MOVE MOUSE TO ORBIT CAMERA';
    btnDetach.textContent = 'DETACH RANGER 2 — SLINGSHOT ENDURANCE! (SPACE)';
    pushComm('TARS', 'Lander 1 detached! Orbit your camera to watch it tumble toward Gargantua — prepare Stage 2 detach!', 4.6, true);
  } else if (state.slingStage === 1) {
    state.slingStage = 2;
    state.slingEscapeTimer = 0;
    state.enduranceEscapePos.copy(enduranceRoot.position);
    _v1.set(
      Math.sin(state.enduranceAngle),
      -Math.cos(state.enduranceAngle) * Math.sin(SCALE.ORBIT_INCL),
      -Math.cos(state.enduranceAngle) * Math.cos(SCALE.ORBIT_INCL)
    ).normalize();
    _v2.copy(enduranceRoot.position).normalize();
    state.enduranceEscapeVel.copy(_v1).multiplyScalar(22.0).addScaledVector(_v2, 10.5).add(_v3.set(0, 3.6, 0));

    ship.vel.copy(_v1).multiplyScalar(4.0).addScaledVector(_v2, -3.6);

    enduranceMainPlumeMat.opacity = 0.95;
    escapeArcLine.material.opacity = 0.65;

    audio.playDetachBoom();
    flashOverlay.style.opacity = '0.82';
    setTimeout(() => { flashOverlay.style.opacity = '0'; }, 300);

    slingshotHud.classList.add('hidden');
    // Point 2: Restore player's previous POV (Cockpit or original close Chase FOV) right after Stage 2 detach!
    state.cockpit = state.savedCockpitBeforeSlingshot;
    syncUI();
    pushComm('COOPER', 'DETACH! Endurance is breaking free toward Edmunds\' Planet — Ranger 2 falling toward Gargantua!', 5.6, true);
  }
}

// ============================================================
// Resize & Main Zero-GC Render Loop
// ============================================================
function handleResize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  // Exact 1080p physical pixel budget (2.07M px): crisp native HD without melting 4K HiDPI laptops!
  const nativeDpr = window.devicePixelRatio || 1;
  const budgetDpr = Math.sqrt(2073600 / Math.max(1, w * h));
  const dpr = state.hd ? Math.min(nativeDpr, Math.max(1.0, Math.min(1.5, budgetDpr))) : 0.8;
  renderer.setPixelRatio(dpr);
  renderer.setSize(w, h);
  composer.setPixelRatio(dpr);
  composer.setSize(w, h);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  dustUniforms.uPixelRatio.value = dpr;
  renderer.getDrawingBufferSize(_drawSize);
  backdropUniforms.uRes.value.copy(_drawSize);
}
// Pre-warm ALL GPU shaders & buffers at startup (eliminates Mission 3 & 4 transition stutter completely!)
landerGroup.visible = true;
breachSparks.visible = true;
tesseractWorld.group.visible = true;
renderer.compile(scene, camera);
landerGroup.visible = false;
breachSparks.visible = false;
tesseractWorld.group.visible = false;

window.addEventListener('resize', handleResize);
handleResize();
setupMissionImmediate(0);

let prevTime = performance.now();
let fpsFrames = 0;
let fpsAccum = 0;

function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min((now - prevTime) * 0.001, 0.05);
  prevTime = now;
  state.simTime += dt;

  millerUniforms.uTime.value = state.simTime;
  if (state.dataPulse > 0) state.dataPulse = Math.max(0, state.dataPulse - dt * 0.52);

  updateComms(dt);

  // Smooth Cinema Transition Update (Zero Sudden Jumps!)
  if (state.transitioning) {
    state.transTimer += dt;
    const p = Math.min(1, state.transTimer / state.transDuration);
    // Switch mission scene cleanly right at mid-transition peak while cinema letterbox & act title frame the shot!
    if (p >= 0.42 && !state.transSwitched) {
      state.transSwitched = true;
      setupMissionImmediate(state.transTargetMission);
    }
    if (p >= 1.0) {
      state.transitioning = false;
      cinemaBars.classList.remove('active');
      document.body.classList.remove('in-transition');
    }
  }

  const k = state.keys;
  const activeCtrl = state.started && !state.transitioning && !state.millerInspect;
  const fwdInput = activeCtrl ? ((k.KeyW ? 1 : 0) - (k.KeyS ? 1 : 0)) : 0;
  const yawInput = activeCtrl ? ((k.KeyA || k.ArrowLeft ? 1 : 0) - (k.KeyD || k.ArrowRight ? 1 : 0)) : 0;
  const pitchInput = activeCtrl ? ((k.KeyR || k.ArrowUp ? 1 : 0) - (k.KeyC || k.ArrowDown ? 1 : 0)) : 0;
  const rollInput = activeCtrl ? ((k.KeyQ ? 1 : 0) - (k.KeyE ? 1 : 0)) : 0;
  const boostWant = activeCtrl && !!(k.ShiftLeft || k.ShiftRight) && fwdInput > 0;
  const boost = boostWant && state.boostFuel > 0.04;
  const altHeld = !!(k.AltLeft || k.AltRight);

  if (boost) state.boostFuel = Math.max(0, state.boostFuel - dt * 0.16); // Generous fast-boost reserve!
  else state.boostFuel = Math.min(1, state.boostFuel + dt * 0.22);

  // Dynamic FOV (Optical Zoom 9°-42° in Miller Scope, 60° in Shift Boost, 48° normal!)
  if (state.millerInspect) {
    state.targetFov = 42 - state.millerZoom * 33; // 42° down to tight 9° telescope close-up of the mega-waves!
    scopeMagEl.textContent = `${(48 / state.targetFov).toFixed(1)}x`;
  } else if (state.plunging) {
    state.targetFov = 48 + Math.sin(state.plungeProgress * Math.PI) * 20;
  } else {
    state.targetFov = boost ? 60 : (state.mission === 3 ? 54 : 48);
  }
  if (Math.abs(camera.fov - state.targetFov) > 0.04) {
    camera.fov += (state.targetFov - camera.fov) * Math.min(1, dt * 6.5);
    camera.updateProjectionMatrix();
    backdropUniforms.uTanHalfFov.value = Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5));
  }

  if (!altHeld && !state.mouseDragging) {
    state.freeLookYaw *= Math.exp(-dt * 4.5);
    state.freeLookPitch *= Math.exp(-dt * 4.5);
  }

  let organIntensity = 0.22;
  let gForceShake = 0;
  let thrustLevel = Math.abs(fwdInput);

  // Miller's Planet true planetary orbit (r = 225 right beside Gargantua's blazing disk like the film still!)
  const mAng = 2.66 - state.simTime * 0.003;
  millerGroup.position.set(
    Math.cos(mAng) * SCALE.MILLER_ORBIT,
    Math.sin(mAng) * 24.0,
    Math.sin(mAng) * SCALE.MILLER_ORBIT * 0.98
  );
  millerPlanet.rotation.y += dt * 0.028;
  millerClouds.rotation.y += dt * 0.044; // Independent floating parallax cloud drift!

  // ==========================================================
  // REALISTIC 9-SECOND 3-STAGE GR EVENT HORIZON PLUNGE
  // ==========================================================
  if (state.plunging) {
    state.plungeTimer += dt;
    const p = Math.min(1.0, state.plungeTimer / 9.0);
    state.plungeProgress = p;
    state.bhStress = Math.min(1.0, 0.65 + p * 0.45);
    barPlunge.style.width = `${Math.round(p * 100)}%`;

    _v1.copy(ship.pos).normalize();
    ship.vel.copy(_v1).multiplyScalar(-(14.0 + p * 30.0));
    ship.pos.addScaledVector(ship.vel, dt * 0.25);
    if (ship.pos.length() < SCALE.HORIZON + 2.5) ship.pos.setLength(SCALE.HORIZON + 2.5);

    _q1.setFromAxisAngle(_tumbleAxis, dt * (0.25 + p * 0.95));
    ship.quat.multiply(_q1).normalize();
    rangerGroup.position.copy(ship.pos);
    rangerGroup.quaternion.copy(ship.quat);

    organIntensity = 0.65 + Math.sin(p * Math.PI) * 0.35;
    gForceShake = 0.018 + Math.sin(p * Math.PI) * 0.085;

    if (p > 0.34 && state.plungeStageNotified < 2) {
      state.plungeStageNotified = 2;
      plungeStageLbl.textContent = 'INSIDE EVENT HORIZON (1.0 Rs) · EXTERNAL SKY COMPRESSING';
      pushComm('TARS', 'Past the Event Horizon! External universe compressing into a blueshifted aperture!', 3.6, true);
    } else if (p > 0.68 && state.plungeStageNotified < 3) {
      state.plungeStageNotified = 3;
      plungeStageLbl.textContent = 'TIDAL SPAGHETTIFICATION CRITICAL · EJECTING INTO 5D BULK';
      pushComm('TARS', 'Hull collapsing under tidal shear — EJECT! EJECT! Cooper, EJECT!', 3.2, true);
    }

    if (p > 0.76) {
      state.tesseractMix = Math.min(1.0, (p - 0.76) / 0.22);
      if (state.tesseractMix > 0.55) {
        spaceWorld.visible = false;
        horizonOccluder.visible = false;
        rangerGroup.visible = false;
      }
    }

    if (p >= 1.0) {
      state.plunging = false;
      state.plungeProgress = 0;
      plungeHud.classList.add('hidden');
      setupMissionImmediate(3);
    }
  }

  // ==========================================================
  // MISSION 0 (VAST FREE FLIGHT: SLOW CRUISE vs FAST SHIFT BOOST!) & MISSION 3
  // ==========================================================
  else if (state.mission === 0 || state.mission === 3) {
    if (state.mission === 0) updateEnduranceOrbit(dt);

    ship.angVel.y += yawInput * dt * 2.4;
    ship.angVel.x += pitchInput * dt * 2.2;
    ship.angVel.z += rollInput * dt * 2.8;
    ship.angVel.multiplyScalar(Math.exp(-dt * 5.2));

    _e1.set(ship.angVel.x * dt, ship.angVel.y * dt, ship.angVel.z * dt, 'YXZ');
    _q1.setFromEuler(_e1);
    ship.quat.multiply(_q1).normalize();

    _tmpForward.set(0, 0, -1).applyQuaternion(ship.quat);
    // True-scale flight feel: serene majestic cruise (W), thrilling fast Shift-Boost across the 600-unit cosmos!
    const thrustAccel = state.mission === 3
      ? (boost ? 6.5 : 3.0)
      : (boost ? 24.5 : 7.8);
    ship.vel.addScaledVector(_tmpForward, thrustAccel * fwdInput * dt);

    if (state.mission === 0 && state.started) {
      const r = ship.pos.length();
      const gravPull = r < 205.0 ? Math.min(8.5, 42000.0 / Math.max(r * r, 6000.0)) : 0.24;
      _v1.copy(ship.pos).normalize();
      ship.vel.addScaledVector(_v1, -gravPull * dt);

      state.bhStress = Math.max(0, Math.min(1, (195.0 - r) / (195.0 - SCALE.SHADOW_R)));
      if (state.bhStress > 0.25) {
        ship.angVel.z += Math.sin(state.simTime * 7.5) * state.bhStress * 0.45 * dt;
      }

      if (r < SCALE.SHADOW_R + 2.0) triggerHorizonPlunge();

      // Contextual [E] Proximity Objectives scaled cleanly to true monumental planet/station sizes!
      const dEnd = ship.pos.distanceTo(enduranceRoot.position);
      const dMil = ship.pos.distanceTo(millerGroup.position);
      if (dEnd < 24.0) {
        if (!state.visitedEndurance) {
          state.visitedEndurance = true;
          audio.playDiscoveryChime();
          pushComm('TARS', 'Endurance reached — press [E] to launch "No Time for Caution" Docking!', 4.6, true);
        }
        setContextualInteract({ label: 'DOCK WITH ENDURANCE — NO TIME FOR CAUTION', action: () => beginMissionTransition(1) });
      } else if (dMil < 38.0) {
        if (!state.visitedMiller) {
          state.visitedMiller = true;
          audio.playDiscoveryChime();
          pushComm('TARS', 'Miller\'s Planet in optical range! Press [E] to zoom in on the mile-high ocean waves!', 5.0, true);
        }
        setContextualInteract({ label: 'INSPECT MILLER\'S MEGA-WAVES (OPTICAL ZOOM)', action: () => enterMillerInspect() });
      } else if (r < 145.0) {
        setContextualInteract({ label: 'COMMIT TO EVENT HORIZON DESCENT', action: () => triggerHorizonPlunge() });
      } else {
        setContextualInteract(null);
      }

      organIntensity = Math.min(1, Math.max(0.22, state.bhStress * 0.85));
      gForceShake = state.bhStress * state.bhStress * 0.032 + (boost ? 0.008 : 0);
    } else if (state.mission === 3) {
      state.bhStress = 0;
      const tessOut = tesseractWorld.update(dt, state.simTime, ship.pos, state.dataPulse, (xPos) => {
        audio.playHarpPluck(xPos);
      });
      backdropUniforms.uCollapse.value = tessOut.collapse;
      drawWatchFace(watchCtx, 54, tessOut.secAngle, tessOut.morseActive, tessOut.era);

      const year = Math.round(2067 + tessOut.era * 25);
      const eraName = tessOut.era < 0.35 ? 'COOPER LEAVES' : (tessOut.era < 0.72 ? 'MURPH\'S RESEARCH' : 'ADULT MURPH RETURNS');
      lblTessEra.textContent = `${year} · ${eraName}`;

      if (tessOut.collapsing) {
        // Phase 3: Dramatic 4D Collapse — float gently upward toward the blinding golden wormhole shaft!
        ship.vel.multiplyScalar(Math.exp(-dt * 3.0));
        ship.pos.x += (0 - ship.pos.x) * Math.min(1, dt * 1.5);
        ship.pos.y += (0.8 + tessOut.collapse * 1.8 - ship.pos.y) * Math.min(1, dt * 1.2);
        ship.pos.z += (2.5 + tessOut.collapse * 4.5 - ship.pos.z) * Math.min(1, dt * 1.0);
        gForceShake = tessOut.collapse * 0.025;
        organIntensity = 0.75 + tessOut.collapse * 0.25;

        if (tessOut.collapse >= 0.94 && !state.tessCollapseDone) {
          state.tessCollapseDone = true;
          flashOverlay.style.opacity = '0.92';
          setTimeout(() => { flashOverlay.style.opacity = '0'; }, 650);
          setContextualInteract({ label: 'EJECT BACK TO GARGANTUA ORBIT', action: () => beginMissionTransition(0) });
          showSuccess(
            'QUANTUM GRAVITY SOLVED — TESSERACT CLOSED',
            'Murph decoded the singularity Morse code on her watch ("Eureka!"), and the 5D bulk folded into golden starlight!',
            'Return to Gargantua Orbit →',
            () => beginMissionTransition(0)
          );
        }
      } else {
        organIntensity = 0.42 + state.dataPulse * 0.45;
      }
    }

    ship.vel.multiplyScalar(Math.exp(-dt * 1.05));
    ship.pos.addScaledVector(ship.vel, dt);

    if (state.mission === 3) {
      // Keep player floating freely inside the grand 3D bookshelf cathedral hall!
      ship.pos.x = Math.max(-4.1, Math.min(4.1, ship.pos.x));
      ship.pos.y = Math.max(-3.1, Math.min(3.1, ship.pos.y));
      ship.pos.z = Math.max(-4.5, Math.min(9.5, ship.pos.z));
    } else if (state.mission === 0 && ship.pos.length() > SCALE.MAX_BOUNDS) {
      ship.pos.setLength(SCALE.MAX_BOUNDS);
      ship.vel.multiplyScalar(0.5);
    }

    rangerGroup.position.copy(ship.pos);
    rangerGroup.quaternion.copy(ship.quat);
  }

  // ==========================================================
  // MISSION 1: PHASE 1 (LOCK AIRLOCK) + PHASE 2 (HOLD [Q] OPPOSITE SPIN TO STABILIZE BOTH!)
  // ==========================================================
  else if (state.mission === 1) {
    updateEnduranceOrbit(dt);
    state.bhStress = 0.08;

    _dockAxis.set(0, 0, 1).applyQuaternion(enduranceRoot.quaternion).normalize();
    _dockRight.set(1, 0, 0).applyQuaternion(enduranceRoot.quaternion).normalize();
    _dockUp.set(0, 1, 0).applyQuaternion(enduranceRoot.quaternion).normalize();
    _portPos.copy(enduranceRoot.position).addScaledVector(_dockAxis, 0.30);

    if (state.dockStage === 0) {
      // PHASE 1: Match spin [E] + Align Left/Right [A/D] (Vertical Y locked!) + Glide in [W]
      const spinCmd = (k.KeyE ? 1 : 0) - (k.KeyQ ? 1 : 0);
      if (state.tarsAutoSync && spinCmd === 0) {
        state.playerRpm += (state.enduranceRpm - state.playerRpm) * Math.min(1, dt * 4.2);
      } else {
        state.playerRpm = Math.max(-10, Math.min(60, state.playerRpm + spinCmd * 54 * dt));
        if (Math.abs(state.playerRpm - state.enduranceRpm) < 12.0 && spinCmd === 0) {
          state.playerRpm += (state.enduranceRpm - state.playerRpm) * Math.min(1, dt * 4.8);
        }
      }

      _v1.copy(ship.pos).sub(_portPos);
      let dForward = _v1.dot(_dockAxis);
      let dRight = _v1.dot(_dockRight);

      const moveSpd = boost ? 3.8 : 2.3;
      dForward = Math.max(0.42, Math.min(8.0, dForward - fwdInput * moveSpd * dt));
      dRight = Math.max(-2.8, Math.min(2.8, dRight + (-yawInput * 1.75 + ship.angVel.y * 0.95) * dt));
      ship.angVel.y *= Math.exp(-dt * 8);
      if (Math.abs(dRight) < 0.95 && fwdInput > 0) dRight *= Math.exp(-dt * 2.2);

      ship.pos.copy(_portPos)
        .addScaledVector(_dockAxis, dForward)
        .addScaledVector(_dockRight, dRight);

      _m1.lookAt(ship.pos, enduranceRoot.position, _dockUp);
      ship.quat.setFromRotationMatrix(_m1);
      ship.angVel.z += (state.playerRpm / 60) * Math.PI * 2 * dt;
      _q1.setFromAxisAngle(_zNeg, ship.angVel.z);
      ship.quat.multiply(_q1);

      rangerGroup.position.copy(ship.pos);
      rangerGroup.quaternion.copy(ship.quat);

      const rpmDiff = Math.abs(state.playerRpm - state.enduranceRpm);
      const alignErr = Math.abs(dRight);
      const rpmOk = rpmDiff < 9.5;
      const alignOk = alignErr < 0.65;
      const distOk = dForward < 1.65;

      dockTargetDot.style.transform = `translate(${Math.max(-62, Math.min(62, -dRight * 52))}px, 0px)`;
      dockRingCircle.classList.toggle('aligned', alignOk && rpmOk);

      const dispPlayerRpm = (state.playerRpm / state.enduranceRpm) * 67.5;
      barRpm.style.width = `${Math.round(Math.max(0, 1 - rpmDiff / state.enduranceRpm) * 100)}%`;
      barAlign.style.width = `${Math.round(Math.max(0, 1 - alignErr / 1.4) * 100)}%`;
      barDist.style.width = `${Math.round(Math.max(0, 1 - (dForward - 0.5) / 3.4) * 100)}%`;
      lblRpm.textContent = `${dispPlayerRpm.toFixed(1)} / 67.5 RPM`;
      lblAlign.textContent = alignOk ? 'CENTERED' : `${(alignErr * 10).toFixed(1)} m`;
      lblDist.textContent = distOk ? 'IN RANGE' : `${(dForward * 10).toFixed(1)} m`;

      barRpm.classList.toggle('locked', rpmOk);
      barAlign.classList.toggle('locked', alignOk);
      barDist.classList.toggle('locked', distOk);
      dockTargetMat.color.setRGB(rpmOk && alignOk ? 0.25 : 0.45, rpmOk && alignOk ? 1.7 : 1.1, rpmOk && alignOk ? 0.65 : 1.5);

      organIntensity = 0.42 + (1 - rpmDiff / state.enduranceRpm) * 0.45;
      gForceShake = (state.playerRpm / state.enduranceRpm) * 0.011;

      if (rpmOk && alignOk && distOk) {
        state.dockHoldTime += dt;
        dockPrompt.textContent = `MAGNETIC LOCK ENGAGING... ${Math.min(100, Math.round(state.dockHoldTime * 210))}%`;
        dockPrompt.style.color = '#34d399';
        if (state.dockHoldTime >= 0.48) {
          // TRANSITION INTO PHASE 2B: COUNTER-ROTATE OPPOSITE SIDE [Q] TO STABILIZE BOTH SHIPS!
          state.dockStage = 1;
          dockGuideOverlay.classList.add('hidden');
          dockGaugesPhase1.classList.add('hidden');
          dockPhase2Stab.classList.remove('hidden');
          btnTarsSync.classList.add('hidden');
          dockPhaseTitle.textContent = 'PHASE 2 / 2 · LOCKED TOGETHER — COUNTER-ROTATE TO STABILIZE!';
          dockPrompt.textContent = 'HOLD [Q] (OPPOSITE ROTATION) TO STOP THE SPIN!';
          dockPrompt.style.color = '#38bdf8';
          audio.playDockLock();
          pushComm('TARS', 'AIRLOCK LOCKED! We\'re spinning together at 67.5 RPM — HOLD [Q] to fire opposite retro thrusters and stabilize both ships!', 5.2, true);
        }
      } else {
        state.dockHoldTime = Math.max(0, state.dockHoldTime - dt * 0.8);
        if (!rpmOk) dockPrompt.textContent = 'Hold [E] to match spin (or press [T] for TARS Sync)';
        else if (!alignOk) dockPrompt.textContent = 'Spin locked! Slide Left / Right with [A / D]';
        else dockPrompt.textContent = 'Centered! Hold [W] to glide straight into the airlock!';
        dockPrompt.style.color = '#fcd34d';
      }
    } else if (state.dockStage === 1) {
      // PHASE 2B: RIGIDLY DOCKED — HOLD [Q] TO COUNTER-ROTATE BOTH ENDURANCE & RANGER TO 0 RPM!
      const counterHeld = !!k.KeyQ;
      if (counterHeld) {
        state.enduranceRpm = Math.max(0.0, state.enduranceRpm - dt * 16.5);
        thrustLevel = 0.85;
      }
      state.playerRpm = state.enduranceRpm;

      // Keep Ranger rigidly locked to Endurance's central collar, rotating together!
      ship.pos.copy(_portPos).addScaledVector(_dockAxis, 0.32);
      _m1.lookAt(ship.pos, enduranceRoot.position, _dockUp);
      ship.quat.setFromRotationMatrix(_m1);
      _q1.setFromAxisAngle(_zNeg, -state.enduranceSpinZ);
      ship.quat.multiply(_q1);
      rangerGroup.position.copy(ship.pos);
      rangerGroup.quaternion.copy(ship.quat);

      const stabPct = Math.max(0, 1 - state.enduranceRpm / 42.0);
      const dispRpm = (state.enduranceRpm / 42.0) * 67.5;
      barStab.style.width = `${Math.round(stabPct * 100)}%`;
      barStab.classList.toggle('locked', stabPct > 0.88);
      lblStabRpm.textContent = `${dispRpm.toFixed(1)} RPM`;
      dockPrompt.textContent = counterHeld
        ? `FIRING OPPOSITE RETRO JETS — ARRESTING SPIN (${Math.round(stabPct * 100)}%)`
        : 'HOLD [Q] TO COUNTER-ROTATE OPPOSITE SIDE & STABILIZE BOTH SHIPS!';
      dockPrompt.style.color = counterHeld ? '#34d399' : '#38bdf8';

      organIntensity = 0.55 + (1 - stabPct) * 0.45;
      gForceShake = (1 - stabPct) * 0.022;

      if (state.enduranceRpm <= 1.2) {
        state.dockStage = 2;
        state.enduranceRpm = 0;
        barStab.style.width = '100%';
        lblStabRpm.textContent = '0.0 RPM · STABLE';
        audio.playDockLock();
        pushComm('COOPER', 'Spin arrested! Endurance is stable — preparing Gargantua Slingshot trajectory!', 4.6, true);
        showSuccess(
          'BOTH SHIPS STABILIZED — 0.0 RPM',
          'You locked onto Endurance and arrested the 67.5 RPM spin with opposite retro thrusters!',
          'Proceed Smoothly to Mission 3: Slingshot →',
          () => beginMissionTransition(2)
        );
      }
    } else {
      // Stabilized idle at 0 RPM
      ship.pos.copy(_portPos).addScaledVector(_dockAxis, 0.32);
      _m1.lookAt(ship.pos, enduranceRoot.position, _dockUp);
      ship.quat.setFromRotationMatrix(_m1);
      rangerGroup.position.copy(ship.pos);
      rangerGroup.quaternion.copy(ship.quat);
    }
  }

  // ==========================================================
  // MISSION 2: 2-STAGE SLINGSHOT WITH FULL FREE-ORBIT 3RD-PERSON CAMERA!
  // ==========================================================
  else if (state.mission === 2) {
    const sinI = Math.sin(SCALE.ORBIT_INCL), cosI = Math.cos(SCALE.ORBIT_INCL);

    if (state.slingStage < 2) {
      state.slingProgress = Math.min(1.0, state.slingProgress + dt * 0.044);
      const periDip = Math.sin(state.slingProgress * Math.PI);
      const r = 250.0 - periDip * 102.0;
      state.enduranceAngle -= dt * (0.045 + periDip * 0.085);

      enduranceRoot.position.set(
        Math.cos(state.enduranceAngle) * r,
        Math.sin(state.enduranceAngle) * sinI * r,
        Math.sin(state.enduranceAngle) * cosI * r
      );
      _endVel.set(
        Math.sin(state.enduranceAngle),
        -Math.cos(state.enduranceAngle) * sinI,
        -Math.cos(state.enduranceAngle) * cosI
      ).normalize();
      _v1.copy(enduranceRoot.position).add(_endVel);
      enduranceRoot.lookAt(_v1);
      enduranceSpinGroup.rotation.z += dt * 1.1;

      // Ranger 2 docked cleanly on Endurance's aft central hub hardpoint (ZERO overlap!)
      enduranceRoot.updateMatrixWorld(true);
      endurance.rangerDockMount.getWorldPosition(ship.pos);
      endurance.rangerDockMount.getWorldQuaternion(ship.quat);
      rangerGroup.position.copy(ship.pos);
      rangerGroup.quaternion.copy(ship.quat);

      if (!state.landerDetached) {
        // Lander 1 attached cleanly outboard of Module 9 pylon (rotates WITH Endurance, ZERO overlap!)
        endurance.landerDockMount.getWorldPosition(landerGroup.position);
        endurance.landerDockMount.getWorldQuaternion(landerGroup.quaternion);
      } else {
        _v2.copy(state.landerPos).normalize();
        state.landerVel.addScaledVector(_v2, -8.5 * dt);
        state.landerPos.addScaledVector(state.landerVel, dt);
        landerGroup.position.copy(state.landerPos);
        landerGroup.rotation.x += dt * 1.5;
        landerGroup.rotation.z += dt * 1.1;
        lander.thrusterMat.opacity = Math.max(0, lander.thrusterMat.opacity - dt * 0.4);
      }

      state.bhStress = Math.max(0, Math.min(0.65, (215.0 - r) / 110.0));

      const inWin1 = state.slingStage === 0 && state.slingProgress > 0.16 && state.slingProgress < 0.56;
      const inWin2 = state.slingStage === 1 && state.slingProgress > 0.42 && state.slingProgress < 0.86;
      const windowReady = inWin1 || inWin2;

      barPeri.style.width = `${Math.round(state.slingProgress * 100)}%`;
      barPeri.classList.toggle('locked', windowReady);
      btnDetach.classList.toggle('pulse-ready', windowReady);
      lblPeri.textContent = state.slingStage === 0
        ? (inWin1 ? 'BURN WINDOW 1 OPEN — DETACH LANDER 1 (SPACE)!' : 'DIVING TOWARD PERIAPSIS...')
        : (inWin2 ? 'PERIAPSIS PEAK — DETACH RANGER 2 & SLING ENDURANCE (SPACE)!' : 'BUILDING SLINGSHOT VELOCITY...');
      lblPeri.style.color = windowReady ? '#34d399' : '#fcd34d';

      organIntensity = 0.48 + periDip * 0.52;
      gForceShake = periDip * 0.024;
      thrustLevel = windowReady ? 1.0 : 0.6;

      if (state.slingProgress >= 0.96) triggerHorizonPlunge();
    } else {
      state.slingEscapeTimer += dt;

      _v2.copy(state.enduranceEscapePos).normalize();
      state.enduranceEscapeVel.addScaledVector(_v2, 4.6 * dt);
      state.enduranceEscapePos.addScaledVector(state.enduranceEscapeVel, dt);
      enduranceRoot.position.copy(state.enduranceEscapePos);
      _v1.copy(state.enduranceEscapePos).add(state.enduranceEscapeVel);
      enduranceRoot.lookAt(_v1);
      enduranceSpinGroup.rotation.z += dt * 1.4;

      for (let i = 0; i < 24; i++) {
        const f = i / 23;
        escapeArcPts[i * 3] = state.enduranceEscapePos.x - state.enduranceEscapeVel.x * f * 0.65;
        escapeArcPts[i * 3 + 1] = state.enduranceEscapePos.y - state.enduranceEscapeVel.y * f * 0.65;
        escapeArcPts[i * 3 + 2] = state.enduranceEscapePos.z - state.enduranceEscapeVel.z * f * 0.65;
      }
      escapeArcGeo.attributes.position.needsUpdate = true;

      _v2.copy(state.landerPos).normalize();
      state.landerVel.addScaledVector(_v2, -5.2 * dt);
      state.landerPos.addScaledVector(state.landerVel, dt);
      landerGroup.position.copy(state.landerPos);
      landerGroup.rotation.x += dt * 1.6;

      const curDist = ship.pos.length();
      _v2.copy(ship.pos).normalize();
      ship.vel.addScaledVector(_v2, -4.2 * dt);
      ship.vel.multiplyScalar(Math.exp(-dt * 0.35));
      ship.pos.addScaledVector(ship.vel, dt);

      _q1.setFromAxisAngle(_tumbleAxis, dt * (0.28 + state.bhStress * 0.35));
      ship.quat.multiply(_q1).normalize();
      rangerGroup.position.copy(ship.pos);
      rangerGroup.quaternion.copy(ship.quat);

      state.bhStress = Math.max(0.25, Math.min(1.0, (190.0 - curDist) / (190.0 - SCALE.SHADOW_R)));
      organIntensity = 0.92;
      gForceShake = 0.014 + state.bhStress * 0.028;
      thrustLevel = 0.25;

      if (state.slingEscapeTimer > 10.5 || curDist < SCALE.SHADOW_R + 2.0) {
        triggerHorizonPlunge();
      }
    }
  }

  // ==========================================================
  // Ranger Effects, Camera Rig (Including Miller Telescope & Free Slingshot Orbit!)
  // ==========================================================
  ship.thrustVisual += ((boost ? 1.0 : Math.max(0.18, thrustLevel)) - ship.thrustVisual) * Math.min(1, dt * 10);
  const visualRollJet = (state.mission === 1 && state.dockStage === 1 && k.KeyQ) ? 1.0 : rollInput;
  ranger.updateEffects(ship.thrustVisual, visualRollJet, boost, state.bhStress, dt, state.simTime);
  updateContrails(state.started && !state.plunging, boost, state.bhStress);
  updateSpeedStreaks();

  _tmpForward.set(0, 0, -1).applyQuaternion(ship.quat);
  _tmpUp.set(0, 1, 0).applyQuaternion(ship.quat);
  _tmpRight.set(1, 0, 0).applyQuaternion(ship.quat);

  if (!state.started) {
    // Iconic Interstellar Hero Framing: tiny Endurance + ominous Miller's Planet beside colossal sky-filling Gargantua!
    const sway = Math.sin(state.simTime * 0.16) * 2.2;
    camera.position.set(-258.0 + sway, 46.0, 188.0);
    camera.up.set(0.32, 0.94, 0);
    camera.lookAt(-68.0, 6.0, 12.0);
  } else if (state.millerInspect) {
    // OPTICAL TELESCOPE ORBIT AROUND MILLER'S 3-LAYER MEGA-WAVE OCEAN WORLD!
    const dist = 25.5;
    _desiredCam.set(
      millerGroup.position.x + Math.cos(state.millerPitch) * Math.sin(state.millerYaw) * dist,
      millerGroup.position.y + Math.sin(state.millerPitch) * dist,
      millerGroup.position.z + Math.cos(state.millerPitch) * Math.cos(state.millerYaw) * dist
    );
    camera.position.lerp(_desiredCam, 1 - Math.exp(-dt * 5.5));
    camera.up.lerp(_upY, 1 - Math.exp(-dt * 5.5)).normalize();
    camera.lookAt(millerGroup.position);
  } else if (state.mission === 2 && state.slingStage < 2 && !state.plunging) {
    // Stage 1 & 2 Slingshot: FULL FREE-ORBIT 3RD-PERSON CAMERA around Endurance & Lander 1!
    const focus = enduranceRoot.position;
    const d = state.slingCamDist;
    _desiredCam.set(
      focus.x + Math.cos(state.slingCamPitch) * Math.sin(state.slingCamYaw) * d,
      focus.y + Math.sin(state.slingCamPitch) * d,
      focus.z + Math.cos(state.slingCamPitch) * Math.cos(state.slingCamYaw) * d
    );
    camera.position.lerp(_desiredCam, 1 - Math.exp(-dt * 8.0));
    camera.up.lerp(_upY, 1 - Math.exp(-dt * 6.0)).normalize();
    camera.lookAt(focus);
  } else if (state.mission === 2 && state.slingStage === 2 && !state.plunging) {
    // Post-Stage 2 Detach: RESTORED ORIGINAL FLIGHT POV (Cockpit if previously in Cockpit, else classic Ranger Chase!)
    if (state.cockpit) {
      camera.position.copy(ship.pos).addScaledVector(_tmpUp, 0.055).addScaledVector(_tmpForward, 0.08);
      camera.quaternion.copy(ship.quat);
      const rollRad = Math.atan2(_tmpRight.y, _tmpUp.y);
      cockpitHorizon.style.transform = `rotate(${(rollRad * 180 / Math.PI).toFixed(1)}deg)`;
      const px = Math.max(-14, Math.min(14, (Math.random() - 0.5) * gForceShake * 160));
      const py = Math.max(-10, Math.min(10, (Math.random() - 0.5) * gForceShake * 160));
      cockpitInner.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0)`;
    } else if (state.slingEscapeTimer < 5.0) {
      _v1.copy(enduranceRoot.position).sub(ship.pos).normalize();
      _desiredCam.copy(ship.pos).addScaledVector(_v1, -1.55).add(_v2.set(0, 0.38, 0));
      camera.position.lerp(_desiredCam, 1 - Math.exp(-dt * 4.5));
      camera.up.lerp(_upY, 1 - Math.exp(-dt * 4.0)).normalize();
      camera.lookAt(enduranceRoot.position);
    } else {
      _v1.copy(_origin).sub(ship.pos).normalize();
      _desiredCam.copy(ship.pos).addScaledVector(_v1, -1.35).add(_v2.set(0, 0.30, 0));
      camera.position.lerp(_desiredCam, 1 - Math.exp(-dt * 3.0));
      camera.up.lerp(_upY, 1 - Math.exp(-dt * 3.0)).normalize();
      camera.lookAt(_origin);
    }
  } else if (state.plunging) {
    if (state.cockpit) {
      camera.position.copy(ship.pos).addScaledVector(_tmpUp, 0.05).addScaledVector(_tmpForward, 0.08);
      camera.quaternion.copy(ship.quat);
    } else {
      _desiredCam.copy(ship.pos).addScaledVector(_tmpForward, -1.05).addScaledVector(_tmpUp, 0.22);
      camera.position.lerp(_desiredCam, 1 - Math.exp(-dt * 6.0));
      camera.up.lerp(_tmpUp, 1 - Math.exp(-dt * 4.0)).normalize();
      camera.lookAt(_origin);
    }
  } else if (state.cockpit) {
    camera.position.copy(ship.pos).addScaledVector(_tmpUp, 0.055).addScaledVector(_tmpForward, 0.08);
    camera.quaternion.copy(ship.quat);
    const rollRad = Math.atan2(_tmpRight.y, _tmpUp.y);
    cockpitHorizon.style.transform = `rotate(${(rollRad * 180 / Math.PI).toFixed(1)}deg)`;
    const px = Math.max(-14, Math.min(14, -ship.angVel.y * 8 + (Math.random() - 0.5) * gForceShake * 160));
    const py = Math.max(-10, Math.min(10, ship.angVel.x * 7 + (Math.random() - 0.5) * gForceShake * 160));
    cockpitInner.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0)`;

    // Animate physical left throttle handle & right flight stick inside cockpit!
    const thrBottom = 14 + (boost ? 44 : Math.max(0, fwdInput) * 28);
    throttleHandle.style.bottom = `${thrBottom}px`;
    const stickTiltX = Math.max(-18, Math.min(18, -yawInput * 16 - ship.angVel.y * 8));
    const stickTiltY = Math.max(-14, Math.min(14, pitchInput * 12 + ship.angVel.x * 8));
    stickGrip.style.transform = `rotate(${stickTiltX.toFixed(1)}deg) translateY(${stickTiltY.toFixed(1)}px)`;
  } else if (state.mission === 1 && state.dockStage < 2) {
    _desiredCam.copy(ship.pos).addScaledVector(_tmpForward, -1.02).addScaledVector(_tmpUp, 0.22);
    camera.position.lerp(_desiredCam, 1 - Math.exp(-dt * 9.0));
    camera.up.copy(_tmpUp);
    camera.lookAt(enduranceRoot.position);
  } else {
    const chaseDist = state.mission === 3 ? 0.01 : 0.78;
    _v1.set(
      Math.sin(state.freeLookYaw) * Math.cos(state.freeLookPitch) * chaseDist,
      0.18 + Math.sin(state.freeLookPitch) * chaseDist * 0.85,
      Math.cos(state.freeLookYaw) * Math.cos(state.freeLookPitch) * chaseDist
    ).applyQuaternion(ship.quat);

    _desiredCam.copy(ship.pos).add(_v1);
    camera.position.lerp(_desiredCam, 1 - Math.exp(-dt * 8.5));
    camera.up.lerp(_tmpUp, 1 - Math.exp(-dt * 6.5));
    if (camera.up.lengthSq() < 1e-4) camera.up.copy(_tmpUp);
    else camera.up.normalize();
    if (state.mission === 3 && state.quantumSteps >= 3) {
      // During 4D Collapse Finale, hold iconic framing straight onto Murph's collapsing sunlit bookcase!
      _aimPoint.set(0.0, 0.2, -7.8);
    } else if (Math.abs(state.freeLookYaw) > 0.05) {
      _aimPoint.copy(ship.pos);
    } else {
      _aimPoint.copy(ship.pos).addScaledVector(_tmpForward, 5.0);
    }
    camera.lookAt(_aimPoint);
  }

  // Smooth zero-stutter camera blend during Mission Act transitions (no feedback loop!)
  if (state.transitioning && state.transSwitched) {
    // Snap cleanly to the new mission's target camera on the switch frame, then glide in smoothly!
    const blend = Math.min(1, (state.transTimer - state.transDuration * 0.42) / (state.transDuration * 0.58));
    const ease = 1 - Math.pow(1 - blend, 3);
    _v3.copy(camera.position).add(_v2.set(0, 0.8 * (1 - ease), 1.6 * (1 - ease)));
    camera.position.copy(_v3);
  }

  if (gForceShake > 0.001) {
    camera.position.x += (Math.random() - 0.5) * gForceShake;
    camera.position.y += (Math.random() - 0.5) * gForceShake;
  }
  gforceVignette.style.opacity = String(Math.min(0.85, gForceShake * 13));
  thermalVignette.style.opacity = String(Math.min(0.85, Math.max(0, state.bhStress - 0.15) * 1.05));

  audio.update(organIntensity, thrustLevel, boost, state.plungeProgress);

  // Throttled DOM & Cockpit MFD Updates (~15 Hz)
  state.hudThrottle += dt;
  const r = ship.pos.length();
  if (state.hudThrottle >= 0.066) {
    state.hudThrottle = 0;
    const boostPct = Math.round(state.boostFuel * 100);
    barBoost.style.width = `${boostPct}%`;

    const kelvin = Math.round(285 + Math.pow(state.bhStress, 1.5) * 3400);
    const stretchVal = (1.0 + Math.pow(state.bhStress, 1.7) * 1.35).toFixed(2);
    const shearG = (0.1 + Math.pow(state.bhStress, 2.0) * 18.5).toFixed(1);

    let dilStr, altStr, velStr;
    if (state.mission === 3) {
      dilStr = '∞'; altStr = '0.00'; velStr = '5D';
    } else if (state.plunging) {
      dilStr = state.plungeProgress > 0.65 ? '∞' : (51 + Math.pow(state.plungeProgress * 12, 3.2)).toFixed(0);
      altStr = Math.max(0.05, 1.5 - state.plungeProgress * 1.45).toFixed(2);
      velStr = (0.85 + state.plungeProgress * 0.14).toFixed(2);
    } else {
      const rRatio = r / SCALE.HORIZON;
      dilStr = Math.min(99.9, Math.max(0.4, 12.2 / Math.sqrt(Math.max(0.018, rRatio - 1.85)))).toFixed(1);
      altStr = rRatio.toFixed(2);
      velStr = Math.min(0.92, 0.24 + ship.vel.length() * 0.036 + (state.mission === 2 ? 0.35 : 0)).toFixed(2);
    }

    valDil.textContent = dilStr;
    valAlt.textContent = altStr;
    valVel.textContent = velStr;
    valHeat.textContent = `${kelvin} K`;
    valHeat.style.color = kelvin > 1600 ? '#f87171' : (kelvin > 750 ? '#fbbf24' : '#f8fafc');

    if (state.cockpit && !state.millerInspect && !(state.mission === 2 && state.slingStage < 2)) {
      mfdAlt.textContent = `${altStr} Rs`;
      mfdVel.textContent = `${velStr} c`;
      mfdDil.textContent = `${dilStr} Y/H`;
      mfdTemp.textContent = `${kelvin} K`;
      mfdTemp.style.color = kelvin > 1600 ? '#f87171' : (kelvin > 750 ? '#fbbf24' : '#e2e8f0');
      mfdStretch.textContent = `${stretchVal}x`;
      mfdShearBar.style.width = `${Math.min(100, Math.round(state.bhStress * 100))}%`;
      mfdShearVal.textContent = `${shearG} G`;
      mfdBoostBar.style.width = `${boostPct}%`;
      mfdBoostVal.textContent = `${boostPct}%`;
      mfdModeTag.textContent = state.plunging ? 'HORIZON FALL' : (boost ? 'BOOST' : 'CRUISE');
      mfdHullTag.textContent = state.bhStress > 0.65 ? 'CRITICAL' : (state.bhStress > 0.25 ? 'HEATING' : 'NOMINAL');
      mfdHullTag.className = state.bhStress > 0.65 ? 'mfd-tag crit' : (state.bhStress > 0.25 ? 'mfd-tag gold' : 'mfd-tag');

      ledEng.classList.toggle('on', thrustLevel > 0.05);
      ledBoost.classList.toggle('on', boost);
      ledGrav.classList.toggle('on', state.bhStress > 0.18 || state.plunging);
      ledHeat.classList.toggle('on', state.bhStress > 0.45 || state.plunging);

      const rollRad = Math.atan2(_tmpRight.y, _tmpUp.y);
      drawCockpitInstruments(rollRad, _tmpForward.y, state.bhStress);
    }
  }

  camera.updateMatrixWorld();
  if (state.mission === 1 && state.dockStage === 0) {
    // Lock the 2D Docking Alignment Circle pixel-perfectly onto Endurance's 3D central docking ring!
    enduranceRoot.updateMatrixWorld(true);
    dockTargetRing.getWorldPosition(_projVec);
    _projVec.project(camera);
    const dx = (_projVec.x * 0.5 + 0.5) * window.innerWidth;
    const dy = (0.5 - _projVec.y * 0.5) * window.innerHeight;
    dockGuideOverlay.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px) translate(-50%, -50%)`;
  }
  updateWaypoint(wpEndurance, wpEnduranceDist, enduranceRoot.position, state.mission === 0 || (state.mission === 2 && state.slingStage === 2), state.mission === 2 ? 'ESCAPING!' : null);
  updateWaypoint(wpMiller, wpMillerDist, millerGroup.position, state.mission === 0);
  updateWaypoint(wpHorizon, null, _origin, state.mission === 0 && r < 165.0);
  updateWaypoint(wpEdmunds, null, _edmundsDir, state.mission === 2 && state.slingStage === 2);

  _camRight.setFromMatrixColumn(camera.matrixWorld, 0).normalize();
  _camUp.setFromMatrixColumn(camera.matrixWorld, 1).normalize();
  _camForward.setFromMatrixColumn(camera.matrixWorld, 2).negate().normalize();

  backdropUniforms.uTime.value = state.simTime;
  backdropUniforms.uCamPos.value.copy(camera.position);
  backdropUniforms.uCamRight.value.copy(_camRight);
  backdropUniforms.uCamUp.value.copy(_camUp);
  backdropUniforms.uCamForward.value.copy(_camForward);
  backdropUniforms.uPlunge.value = state.plungeProgress;
  backdropUniforms.uTesseract.value = state.tesseractMix;
  backdropUniforms.uDataPulse.value = state.dataPulse;

  dustUniforms.uTime.value = state.simTime;
  dustUniforms.uTesseract.value = state.tesseractMix;

  composer.render();

  fpsFrames++;
  fpsAccum += dt;
  if (fpsAccum >= 0.45) {
    fpsBadge.textContent = `${Math.round(fpsFrames / fpsAccum)} FPS`;
    fpsFrames = 0;
    fpsAccum = 0;
  }
}

requestAnimationFrame(animate);
