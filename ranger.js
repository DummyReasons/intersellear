import * as THREE from 'three';
import { mergeGeometries, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';

function smoothBevels(geo, angleDeg = 48) {
  const smoothed = toCreasedNormals(geo, THREE.MathUtils.degToRad(angleDeg));
  if (smoothed !== geo) geo.dispose();
  return smoothed;
}

function createSoftSparkTexture() {
  const c = document.createElement('canvas');
  c.width = 32; c.height = 32;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(16, 16, 1, 16, 16, 15);
  g.addColorStop(0, 'rgba(255, 250, 224, 1)');
  g.addColorStop(0.4, 'rgba(255, 180, 75, 0.85)');
  g.addColorStop(1, 'rgba(255, 110, 20, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 32, 32);
  return new THREE.CanvasTexture(c);
}

function createBatcher() {
  const buckets = new Map();
  const obj = new THREE.Object3D();

  function push(geo, mat, pos, rot, scale, parentMat) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    if (!g.attributes.normal) g.computeVertexNormals();
    if (!g.attributes.uv) {
      g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    }
    for (const k of Object.keys(g.attributes)) {
      if (k !== 'position' && k !== 'normal' && k !== 'uv') g.deleteAttribute(k);
    }
    obj.position.set(pos ? pos[0] : 0, pos ? pos[1] : 0, pos ? pos[2] : 0);
    obj.rotation.set(rot ? rot[0] : 0, rot ? rot[1] : 0, rot ? rot[2] : 0);
    obj.scale.set(scale ? scale[0] : 1, scale ? scale[1] : 1, scale ? scale[2] : 1);
    obj.updateMatrix();
    if (parentMat) {
      const m = new THREE.Matrix4().multiplyMatrices(parentMat, obj.matrix);
      g.applyMatrix4(m);
    } else {
      g.applyMatrix4(obj.matrix);
    }
    let list = buckets.get(mat);
    if (!list) { list = []; buckets.set(mat, list); }
    list.push(g);
  }

  function flush(target) {
    for (const [mat, list] of buckets.entries()) {
      const merged = mergeGeometries(list, false);
      for (const g of list) g.dispose();
      if (merged) target.add(new THREE.Mesh(merged, mat));
    }
    buckets.clear();
  }

  return { push, flush };
}

// ============================================================
// Procedural NASA Ceramic Thermal Tile & Weathered Panel Texture
// ============================================================
function createRangerHullTexture() {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#dde2e8';
  ctx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y += 32) {
    for (let x = 0; x < size; x += 32) {
      const shade = 220 + Math.floor(Math.random() * 10);
      ctx.fillStyle = `rgb(${shade}, ${shade + 2}, ${shade + 4})`;
      ctx.fillRect(x + 1, y + 1, 30, 30);
    }
  }

  ctx.strokeStyle = 'rgba(40, 48, 58, 0.14)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= size; i += 32) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, size); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(size, i); ctx.stroke();
  }

  ctx.strokeStyle = 'rgba(22, 27, 34, 0.24)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= size; i += 128) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, size); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(size, i); ctx.stroke();
  }

  for (let k = 0; k < 320; k++) {
    const rx = Math.random() * size;
    const ry = Math.random() * size;
    const r = 0.8 + Math.random() * 2.4;
    ctx.fillStyle = `rgba(55, 52, 48, ${0.03 + Math.random() * 0.06})`;
    ctx.fillRect(rx, ry, r * 2.0, r);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2.5, 2.5);
  return tex;
}

// ============================================================
// AUTHENTIC MOVIE-ACCURATE INTERSTELLAR "RANGER" SPACECRAFT
// True 11.5m Movie Ratio (scale 0.54 -> 0.46 length = ~1/7th Endurance diameter!)
// Batched into 7 static draw calls (~8x fewer draw calls, 0% visual loss!)
// ============================================================
export function createRangerMesh() {
  const root = new THREE.Group();
  const bodyWrap = new THREE.Group();
  root.add(bodyWrap);

  const hullTex = createRangerHullTexture();

  const ceramicWhite = new THREE.MeshStandardMaterial({
    color: 0xe6eaef, map: hullTex, metalness: 0.22, roughness: 0.46, dithering: true,
    emissive: new THREE.Color(0x000000), emissiveIntensity: 0.0,
  });
  const cowlSilver = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9, metalness: 0.36, roughness: 0.34, dithering: true,
    emissive: new THREE.Color(0x000000), emissiveIntensity: 0.0,
  });
  const panelDark = new THREE.MeshStandardMaterial({
    color: 0x161a21, metalness: 0.68, roughness: 0.48, dithering: true,
    emissive: new THREE.Color(0x000000), emissiveIntensity: 0.0,
  });
  const gunmetal = new THREE.MeshStandardMaterial({ color: 0x2c3340, metalness: 0.78, roughness: 0.34, dithering: true });
  const windowGlass = new THREE.MeshStandardMaterial({
    color: 0x060b14, metalness: 0.92, roughness: 0.14, emissive: 0x0a1c34, emissiveIntensity: 0.55, dithering: true,
  });
  const navRed = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 0.22, 0.22) });
  const navCyan = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.25, 1.35, 1.65) });

  const batch = createBatcher();

  // 1. Lower Lifting-Body Stealth Planform + Full Black Thermal Underbelly
  const baseShape = new THREE.Shape();
  baseShape.moveTo(-0.115, 0.44);
  baseShape.lineTo(0.115, 0.44);
  baseShape.lineTo(0.155, 0.20);
  baseShape.lineTo(0.315, -0.15);
  baseShape.lineTo(0.245, -0.35);
  baseShape.lineTo(0.165, -0.41);
  baseShape.lineTo(-0.165, -0.41);
  baseShape.lineTo(-0.245, -0.35);
  baseShape.lineTo(-0.315, -0.15);
  baseShape.lineTo(-0.155, 0.20);
  baseShape.closePath();

  const baseGeo = smoothBevels(new THREE.ExtrudeGeometry(baseShape, {
    depth: 0.032, bevelEnabled: true, bevelThickness: 0.014, bevelSize: 0.012, bevelSegments: 5,
  }));
  baseGeo.rotateX(-Math.PI * 0.5);
  batch.push(baseGeo, ceramicWhite, [0, -0.018, 0]);
  baseGeo.dispose();

  const bellyGeo = smoothBevels(new THREE.ExtrudeGeometry(baseShape, {
    depth: 0.018, bevelEnabled: true, bevelThickness: 0.010, bevelSize: 0.016, bevelSegments: 5,
  }));
  bellyGeo.rotateX(-Math.PI * 0.5);
  batch.push(bellyGeo, panelDark, [0, -0.042, 0], null, [1.015, 1.0, 1.01]);
  bellyGeo.dispose();

  // Carbon nose bumper + corner RCS thruster slots
  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  batch.push(unitBox, panelDark, [0, -0.005, -0.442], null, [0.245, 0.034, 0.036]);
  for (const s of [-1, 1]) {
    batch.push(unitBox, panelDark, [s * 0.118, 0.008, -0.395], [0, s * -0.14, 0], [0.038, 0.022, 0.078]);
  }

  // 2. Ceramic Foredeck + Transverse Seam Step
  batch.push(unitBox, ceramicWhite, [0, 0.024, -0.305], [0.055, 0, 0], [0.21, 0.024, 0.25]);
  batch.push(unitBox, panelDark, [0, 0.036, -0.185], null, [0.225, 0.024, 0.016]);

  // 3. Sculpted Faceted Turtle-Shell Cabin
  const cabinRoofShape = new THREE.Shape();
  cabinRoofShape.moveTo(-0.088, 0.18);
  cabinRoofShape.lineTo(0.088, 0.18);
  cabinRoofShape.lineTo(0.142, -0.14);
  cabinRoofShape.lineTo(0.132, -0.22);
  cabinRoofShape.lineTo(-0.132, -0.22);
  cabinRoofShape.lineTo(-0.142, -0.14);
  cabinRoofShape.closePath();

  const cabinGeo = smoothBevels(new THREE.ExtrudeGeometry(cabinRoofShape, {
    depth: 0.068, bevelEnabled: true, bevelThickness: 0.038, bevelSize: 0.052, bevelSegments: 5,
  }));
  cabinGeo.rotateX(-Math.PI * 0.5);
  batch.push(cabinGeo, ceramicWhite, [0, 0.028, 0.01], [0.085, 0, 0]);
  cabinGeo.dispose();

  // 4. Iconic Geometric Mosaic of Recessed Cockpit Windows
  const winAnchor = new THREE.Object3D();
  winAnchor.position.set(0, 0.028, 0.01);
  winAnchor.rotation.x = 0.085;
  winAnchor.updateMatrix();
  const winMat4 = winAnchor.matrix;

  const addWin = (x, y, z, w, h, d, rx = 0, ry = 0, rz = 0) => {
    batch.push(unitBox, windowGlass, [x, y, z], [rx, ry, rz], [w, h, d], winMat4);
  };
  addWin(-0.052, 0.106, -0.118, 0.056, 0.008, 0.058, 0.06, 0.16, 0.04);
  addWin(0.052, 0.106, -0.118, 0.056, 0.008, 0.058, 0.06, -0.16, -0.04);
  addWin(-0.012, 0.107, -0.125, 0.009, 0.008, 0.032, 0.04, 0, 0);
  addWin(0.012, 0.107, -0.125, 0.009, 0.008, 0.032, 0.04, 0, 0);
  addWin(-0.062, 0.108, -0.036, 0.064, 0.008, 0.066, 0.0, 0.10, 0.02);
  addWin(0.062, 0.108, -0.036, 0.064, 0.008, 0.066, 0.0, -0.10, -0.02);
  addWin(0.0, 0.108, -0.055, 0.032, 0.008, 0.040, 0.0, 0, 0);
  addWin(-0.068, 0.108, 0.054, 0.058, 0.008, 0.058, 0.0, 0.08, 0.02);
  addWin(0.068, 0.108, 0.054, 0.058, 0.008, 0.058, 0.0, -0.08, -0.02);

  for (const s of [-1, 1]) {
    addWin(s * 0.145, 0.072, -0.085, 0.012, 0.030, 0.056, 0, s * -0.16, s * -0.62);
    addWin(s * 0.162, 0.072, 0.005, 0.012, 0.032, 0.062, 0, s * -0.14, s * -0.62);
    addWin(s * 0.175, 0.072, 0.095, 0.012, 0.028, 0.054, 0, s * -0.10, s * -0.62);
    batch.push(unitBox, panelDark, [s * 0.215, 0.030, 0.135], [0, s * -0.18, 0], [0.016, 0.022, 0.095]);
  }

  // 5. Raised Ribbed Aft Radiator Cowl + Louvered Side Grilles + Stepped Aft Deck
  batch.push(unitBox, cowlSilver, [0, 0.082, 0.245], null, [0.305, 0.112, 0.115]);
  for (let i = -3; i <= 3; i++) {
    batch.push(unitBox, gunmetal, [0, 0.140, 0.245 + i * 0.014], null, [0.285, 0.006, 0.006]);
  }
  const strobeGeo = new THREE.SphereGeometry(0.008, 16, 16);
  for (const s of [-1, 1]) {
    batch.push(unitBox, panelDark, [s * 0.152, 0.082, 0.245], null, [0.016, 0.086, 0.092]);
    for (let r = -2; r <= 2; r++) {
      batch.push(unitBox, cowlSilver, [s * 0.154, 0.082 + r * 0.016, 0.245], null, [0.020, 0.006, 0.082]);
    }
    batch.push(strobeGeo, s < 0 ? navRed : navCyan, [s * 0.312, 0.004, 0.15]);
  }
  strobeGeo.dispose();

  batch.push(unitBox, ceramicWhite, [0, 0.026, 0.345], null, [0.32, 0.068, 0.095]);

  // 6. Linear Plasma Thruster Nozzles (batched) + Dynamic Animated Plumes
  const plumeOuterMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(0.35, 0.78, 1.85), transparent: true, opacity: 0.45,
    blending: THREE.AdditiveBlending, depthWrite: false,
  });
  const plumeCoreMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(1.2, 1.45, 2.0), transparent: true, opacity: 0.75,
    blending: THREE.AdditiveBlending, depthWrite: false,
  });

  const plumes = [];
  const thrusterOffsets = [
    { x: -0.082, y: 0.018, s: 1.05 },
    { x: 0.082, y: 0.018, s: 1.05 },
    { x: -0.155, y: 0.010, s: 0.72 },
    { x: 0.155, y: 0.010, s: 0.72 },
  ];
  const planeUnit = new THREE.PlaneGeometry(1, 1);

  for (const cfg of thrusterOffsets) {
    batch.push(unitBox, panelDark, [cfg.x, cfg.y, 0.40], null, [0.056 * cfg.s, 0.032 * cfg.s, 0.042]);
    batch.push(planeUnit, plumeCoreMat, [cfg.x, cfg.y, 0.422], null, [0.046 * cfg.s, 0.022 * cfg.s, 1]);

    const outerCone = new THREE.Mesh(new THREE.ConeGeometry(0.028 * cfg.s, 0.30 * cfg.s, 24, 1, true), plumeOuterMat);
    outerCone.rotation.x = Math.PI * 0.5;
    outerCone.position.set(cfg.x, cfg.y, 0.424 + 0.15 * cfg.s);
    bodyWrap.add(outerCone);

    const innerCone = new THREE.Mesh(new THREE.ConeGeometry(0.014 * cfg.s, 0.18 * cfg.s, 18, 1, true), plumeCoreMat);
    innerCone.rotation.x = Math.PI * 0.5;
    innerCone.position.set(cfg.x, cfg.y, 0.424 + 0.09 * cfg.s);
    bodyWrap.add(innerCone);

    plumes.push({ outerCone, innerCone, baseZ: 0.424, scale: cfg.s });
  }
  unitBox.dispose();
  planeUnit.dispose();

  // Flush all ~50 static Ranger parts into 8 merged draw calls!
  batch.flush(bodyWrap);

  // Visible RCS Roll Thrusters
  const rcsMatL = new THREE.MeshBasicMaterial({
    color: new THREE.Color(0.85, 0.95, 1.4), transparent: true, opacity: 0,
    blending: THREE.AdditiveBlending, depthWrite: false,
  });
  const rcsMatR = rcsMatL.clone();
  const rcsGeo = new THREE.ConeGeometry(0.014, 0.15, 16, 1, true);
  const rcsLU = new THREE.Mesh(rcsGeo, rcsMatL); rcsLU.position.set(-0.29, 0.08, 0.15); rcsLU.rotation.z = Math.PI; bodyWrap.add(rcsLU);
  const rcsRD = new THREE.Mesh(rcsGeo, rcsMatL); rcsRD.position.set(0.29, -0.08, 0.15); bodyWrap.add(rcsRD);
  const rcsRU = new THREE.Mesh(rcsGeo, rcsMatR); rcsRU.position.set(0.29, 0.08, 0.15); rcsRU.rotation.z = Math.PI; bodyWrap.add(rcsRU);
  const rcsLD = new THREE.Mesh(rcsGeo, rcsMatR); rcsLD.position.set(-0.29, -0.08, 0.15); bodyWrap.add(rcsLD);

  // 7. Black Hole Physical Stress Effects (Tidal Stretch, Thermal Heating, Plasma Bow-Shock, Sparks)
  const plasmaSheathMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    uniforms: { uHeat: { value: 0.0 }, uTime: { value: 0.0 } },
    vertexShader: `
      varying vec3 vN;
      varying vec3 vP;
      void main() {
        vN = normalize(normalMatrix * normal);
        vP = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uHeat;
      uniform float uTime;
      varying vec3 vN;
      varying vec3 vP;
      void main() {
        if (uHeat < 0.01) discard;
        float noseGrad = smoothstep(0.42, -0.44, vP.z);
        float flicker = 0.72 + 0.28 * sin(vP.z * 32.0 - uTime * 28.0 + vP.x * 16.0);
        float rim = pow(max(1.0 - abs(vN.z) * 0.65, 0.001), 1.8);
        vec3 col = mix(vec3(1.0, 0.34, 0.05), vec3(1.0, 0.92, 0.68), noseGrad * uHeat);
        gl_FragColor = vec4(clamp(col * 1.9, vec3(0.0), vec3(12.0)), clamp(noseGrad * rim * flicker * uHeat * 0.85, 0.0, 1.0));
      }
    `,
  });

  const sheathGeo = new THREE.SphereGeometry(0.42, 36, 24);
  sheathGeo.scale(0.84, 0.34, 1.22);
  const plasmaSheath = new THREE.Mesh(sheathGeo, plasmaSheathMat);
  plasmaSheath.position.set(0, 0.02, -0.02);
  plasmaSheath.visible = false;
  bodyWrap.add(plasmaSheath);

  const HULL_SPARKS = 64;
  const hSparkPos = new Float32Array(HULL_SPARKS * 3);
  const hSparkState = [];
  for (let i = 0; i < HULL_SPARKS; i++) hSparkState.push({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, life: Math.random() });
  const hSparkGeo = new THREE.BufferGeometry();
  hSparkGeo.setAttribute('position', new THREE.BufferAttribute(hSparkPos, 3));
  const hSparkMat = new THREE.PointsMaterial({
    color: 0xffb347, map: createSoftSparkTexture(), size: 0.032, transparent: true, opacity: 0.0,
    blending: THREE.AdditiveBlending, depthWrite: false,
  });
  const hullSparks = new THREE.Points(hSparkGeo, hSparkMat);
  hullSparks.visible = false;
  bodyWrap.add(hullSparks);

  // True Interstellar Movie Ratio: Ranger length = 0.46 (~1/7th of Endurance's 3.30 ring diameter!)
  root.scale.setScalar(0.54);

  return {
    group: root,
    updateEffects(thrust, rollCmd, boost, bhStress = 0, dt = 0.016, time = 0) {
      const rs = Math.min(1, bhStress * 1.15);
      plumeOuterMat.color.setRGB(0.35 + rs * 1.45, 0.78 * (1 - rs * 0.72), 1.85 * (1 - rs * 0.92));
      plumeCoreMat.color.setRGB(1.2 + rs * 0.8, 1.45 * (1 - rs * 0.65), 2.0 * (1 - rs * 0.92));

      const t = Math.max(0.15, thrust);
      plumeOuterMat.opacity = 0.22 + t * (boost ? 0.78 : 0.55);
      plumeCoreMat.opacity = 0.45 + t * 0.55;
      for (const p of plumes) {
        const lenScale = 0.45 + t * (boost ? 2.1 : 1.25);
        p.outerCone.scale.set(1 + (boost ? 0.25 : 0), lenScale, 1 + (boost ? 0.25 : 0));
        p.outerCone.position.z = p.baseZ + 0.15 * p.scale * lenScale;
        p.innerCone.scale.set(1, lenScale * 0.9, 1);
        p.innerCone.position.z = p.baseZ + 0.09 * p.scale * lenScale * 0.9;
      }
      rcsMatL.opacity = rollCmd > 0.1 ? 0.85 : 0;
      rcsMatR.opacity = rollCmd < -0.1 ? 0.85 : 0;

      const stretch = 1.0 + Math.pow(bhStress, 1.7) * 1.35;
      const squeeze = 1.0 / Math.sqrt(stretch);
      bodyWrap.scale.set(squeeze, squeeze, stretch);
      if (bhStress > 0.08) {
        const vib = bhStress * bhStress * 0.018;
        bodyWrap.position.set((Math.random() - 0.5) * vib, (Math.random() - 0.5) * vib, 0);
      } else {
        bodyWrap.position.set(0, 0, 0);
      }

      const heat = Math.min(1, bhStress * 1.25);
      if (heat > 0.02) {
        ceramicWhite.emissive.setRGB(heat * 0.95, heat * 0.34, heat * 0.06);
        ceramicWhite.emissiveIntensity = heat * 1.1;
        cowlSilver.emissive.setRGB(heat * 0.9, heat * 0.3, heat * 0.05);
        cowlSilver.emissiveIntensity = heat * 0.95;
        panelDark.emissive.setRGB(heat * 1.35, heat * 0.42, heat * 0.08);
        panelDark.emissiveIntensity = heat * 1.5;
      } else {
        ceramicWhite.emissiveIntensity = 0;
        cowlSilver.emissiveIntensity = 0;
        panelDark.emissiveIntensity = 0;
      }

      plasmaSheath.visible = heat > 0.08;
      plasmaSheathMat.uniforms.uHeat.value = heat;
      plasmaSheathMat.uniforms.uTime.value = time;

      hullSparks.visible = heat > 0.12;
      if (hullSparks.visible) {
        hSparkMat.opacity = Math.min(0.95, heat * 1.1);
        for (let i = 0; i < HULL_SPARKS; i++) {
          const sp = hSparkState[i];
          sp.life -= dt * (1.8 + heat * 2.2);
          if (sp.life <= 0) {
            sp.life = 0.25 + Math.random() * 0.55;
            sp.x = (Math.random() - 0.5) * 0.54;
            sp.y = (Math.random() - 0.5) * 0.10;
            sp.z = -0.40 + Math.random() * 0.55;
            sp.vx = (Math.random() - 0.5) * 0.45;
            sp.vy = (Math.random() - 0.5) * 0.35;
            sp.vz = 1.6 + Math.random() * 2.4;
          }
          sp.x += sp.vx * dt; sp.y += sp.vy * dt; sp.z += sp.vz * dt;
          hSparkPos[i * 3] = sp.x; hSparkPos[i * 3 + 1] = sp.y; hSparkPos[i * 3 + 2] = sp.z;
        }
        hSparkGeo.attributes.position.needsUpdate = true;
      }
    },
  };
}

// ============================================================
// Movie-Accurate Interstellar "LANDER 1" (Batched into 6 Draw Calls!)
// ============================================================
export function createLanderMesh() {
  const root = new THREE.Group();

  const armorWhite = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.34, roughness: 0.36, dithering: true });
  const armorGrey = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.48, roughness: 0.42, dithering: true });
  const darkFrame = new THREE.MeshStandardMaterial({ color: 0x1a202c, metalness: 0.78, roughness: 0.38, dithering: true });
  const orangeStripe = new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.28, roughness: 0.46, dithering: true });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x0b192c, metalness: 0.90, roughness: 0.14, emissive: 0x0e2c4d, emissiveIntensity: 0.55, dithering: true,
  });
  const glowMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(0.55, 0.90, 1.85), transparent: true, opacity: 0.0,
    blending: THREE.AdditiveBlending, depthWrite: false,
  });

  const batch = createBatcher();
  const unitBox = new THREE.BoxGeometry(1, 1, 1);

  const bodyShape = new THREE.Shape();
  bodyShape.moveTo(-0.14, 0.25);
  bodyShape.lineTo(0.14, 0.25);
  bodyShape.lineTo(0.22, 0.12);
  bodyShape.lineTo(0.24, -0.22);
  bodyShape.lineTo(0.16, -0.28);
  bodyShape.lineTo(-0.16, -0.28);
  bodyShape.lineTo(-0.24, -0.22);
  bodyShape.lineTo(-0.22, 0.12);
  bodyShape.closePath();

  const bodyGeo = smoothBevels(new THREE.ExtrudeGeometry(bodyShape, {
    depth: 0.11, bevelEnabled: true, bevelThickness: 0.022, bevelSize: 0.018, bevelSegments: 5,
  }));
  bodyGeo.rotateX(-Math.PI * 0.5);
  batch.push(bodyGeo, armorWhite, [0, -0.04, 0]);
  bodyGeo.dispose();

  batch.push(unitBox, darkFrame, [0, -0.068, 0], null, [0.42, 0.032, 0.48]);
  batch.push(unitBox, armorGrey, [0, 0.088, -0.04], null, [0.26, 0.065, 0.24]);
  batch.push(unitBox, glassMat, [0, 0.088, -0.155], [0.45, 0, 0], [0.21, 0.045, 0.08]);
  batch.push(unitBox, orangeStripe, [0, 0.035, 0.04], null, [0.47, 0.022, 0.10]);

  const dockCollarGeo = new THREE.TorusGeometry(0.065, 0.012, 18, 36);
  dockCollarGeo.rotateX(Math.PI * 0.5);
  batch.push(dockCollarGeo, darkFrame, [0, 0.125, 0.04]);
  dockCollarGeo.dispose();

  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      batch.push(unitBox, darkFrame, [sx * 0.26, -0.015, sz * 0.13], null, [0.11, 0.095, 0.16]);
      batch.push(unitBox, armorWhite, [sx * 0.26, 0.038, sz * 0.13], null, [0.095, 0.022, 0.14]);
    }
  }

  const nozGeo = new THREE.CylinderGeometry(0.034, 0.048, 0.065, 24);
  nozGeo.rotateX(Math.PI * 0.5);
  const blastGeo = new THREE.ConeGeometry(0.048, 0.42, 24, 1, true);
  blastGeo.rotateX(Math.PI * 0.5);
  for (const ox of [-0.09, 0.09]) {
    batch.push(nozGeo, darkFrame, [ox, 0.0, 0.30]);
    batch.push(blastGeo, glowMat, [ox, 0.0, 0.52]);
  }
  nozGeo.dispose(); blastGeo.dispose(); unitBox.dispose();

  batch.flush(root);

  root.scale.setScalar(0.78);
  return { group: root, thrusterMat: glowMat };
}
