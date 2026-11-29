import * as THREE from 'three';
import { mergeGeometries, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';

function smoothBevels(geo, angleDeg = 48) {
  const smoothed = toCreasedNormals(geo, THREE.MathUtils.degToRad(angleDeg));
  if (smoothed !== geo) geo.dispose();
  return smoothed;
}

// ============================================================
// Static Geometry Batcher: Merges meshes sharing a material into 1 draw call!
// Reduces Endurance from ~145 WebGL draw calls to 8 draw calls (0% quality loss!)
// ============================================================
function createMaterialBatcher() {
  const buckets = new Map();
  const tmpMat = new THREE.Matrix4();

  function add(geo, material, matrixWorld) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    // Normalize attribute set so mergeGeometries never fails across primitives & extrusions
    if (!g.attributes.normal) g.computeVertexNormals();
    if (!g.attributes.uv) {
      const count = g.attributes.position.count;
      g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
    }
    for (const key of Object.keys(g.attributes)) {
      if (key !== 'position' && key !== 'normal' && key !== 'uv') g.deleteAttribute(key);
    }
    if (matrixWorld) g.applyMatrix4(matrixWorld);
    let list = buckets.get(material);
    if (!list) { list = []; buckets.set(material, list); }
    list.push(g);
  }

  function addObject(geo, material, pos, rot, scale, parentMatrix) {
    const o = new THREE.Object3D();
    if (pos) o.position.set(pos[0], pos[1], pos[2]);
    if (rot) o.rotation.set(rot[0], rot[1], rot[2]);
    if (scale) o.scale.set(scale[0], scale[1], scale[2]);
    o.updateMatrix();
    if (parentMatrix) {
      tmpMat.multiplyMatrices(parentMatrix, o.matrix);
      add(geo, material, tmpMat);
    } else {
      add(geo, material, o.matrix);
    }
  }

  function flushInto(targetGroup) {
    for (const [material, geos] of buckets.entries()) {
      const merged = mergeGeometries(geos, false);
      for (const g of geos) g.dispose();
      if (merged) {
        const mesh = new THREE.Mesh(merged, material);
        targetGroup.add(mesh);
      }
    }
    buckets.clear();
  }

  return { add, addObject, flushInto };
}

// ============================================================
// Movie-Accurate Interstellar "ENDURANCE" Ring Spacecraft
// True 65m Ring Scale (ringRadius=1.18 scaled 1.40x -> 3.30 diameter, ~7x wider than Ranger!)
// Batched into 8 static draw calls (~18x fewer draw calls, 100% identical detail!)
// ============================================================
export function createEnduranceMesh(ringRadius = 1.65) {
  const root = new THREE.Group();
  const spinGroup = new THREE.Group();
  root.add(spinGroup);

  // Author proportions cleanly at canonical R = 1.18, then scale root proportionally to exact target ringRadius!
  const R = 1.18;
  const rootScale = ringRadius / R;

  const hullWhite = new THREE.MeshStandardMaterial({ color: 0xe6ecf2, metalness: 0.34, roughness: 0.36, dithering: true });
  const hullCeramic = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.42, roughness: 0.42, dithering: true });
  const hullDark = new THREE.MeshStandardMaterial({ color: 0x1b212d, metalness: 0.78, roughness: 0.38, dithering: true });
  const goldFoil = new THREE.MeshStandardMaterial({ color: 0xc9963b, metalness: 0.88, roughness: 0.28, dithering: true });
  const solarBlue = new THREE.MeshStandardMaterial({
    color: 0x14223a, metalness: 0.85, roughness: 0.18, emissive: 0x0b1d3a, emissiveIntensity: 0.45, dithering: true,
  });
  const cabinLitMat = new THREE.MeshStandardMaterial({
    color: 0xfff4d6, emissive: 0xffd27d, emissiveIntensity: 0.65, roughness: 0.25, dithering: true,
  });
  const innerRimLightMat = new THREE.MeshStandardMaterial({
    color: 0x93c5fd, emissive: 0x60a5fa, emissiveIntensity: 0.72, roughness: 0.2, dithering: true,
  });
  const breachGlow = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 0.45, 0.12) });
  const mainPlumeMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(0.5, 0.88, 1.85),
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const batch = createMaterialBatcher();
  const plumeBatch = createMaterialBatcher();

  // Outer & Inner Structural Ring Truss Girders
  const gTorusM = new THREE.TorusGeometry(R, 0.022, 20, 120);
  const gTorusI = new THREE.TorusGeometry(R - 0.105, 0.014, 16, 120);
  const gTorusO = new THREE.TorusGeometry(R + 0.105, 0.012, 16, 120);
  batch.add(gTorusM, hullDark);
  batch.add(gTorusI, hullCeramic);
  batch.add(gTorusO, hullDark);
  gTorusM.dispose(); gTorusI.dispose(); gTorusO.dispose();

  // Shared extruded beveled trapezoidal module cross-section (smooth creased bevel normals!)
  const podShape = new THREE.Shape();
  podShape.moveTo(-0.145, -0.095);
  podShape.lineTo(0.145, -0.095);
  podShape.lineTo(0.185, 0.015);
  podShape.lineTo(0.135, 0.105);
  podShape.lineTo(-0.135, 0.105);
  podShape.lineTo(-0.185, 0.015);
  podShape.closePath();

  const podGeo = smoothBevels(new THREE.ExtrudeGeometry(podShape, {
    depth: 0.22,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.016,
    bevelSegments: 5,
  }));
  podGeo.center();

  const tunnelGeo = new THREE.CylinderGeometry(0.056, 0.056, 0.26, 24);
  tunnelGeo.rotateZ(Math.PI * 0.5);
  const bellowRingGeo = new THREE.TorusGeometry(0.062, 0.011, 16, 28);
  bellowRingGeo.rotateY(Math.PI * 0.5);

  const beltGeo = new THREE.BoxGeometry(0.36, 0.042, 0.255);
  const rimStripGeo = new THREE.BoxGeometry(0.16, 0.022, 0.14);
  const engHousingGeo = new THREE.BoxGeometry(0.26, 0.14, 0.12);
  const collarGeo = new THREE.CylinderGeometry(0.046, 0.052, 0.04, 24);
  collarGeo.rotateX(Math.PI * 0.5);
  const bellGeo = new THREE.CylinderGeometry(0.036, 0.055, 0.085, 24);
  bellGeo.rotateX(Math.PI * 0.5);
  const plumeGeo = new THREE.ConeGeometry(0.06, 1.35, 24, 1, true);
  plumeGeo.rotateX(-Math.PI * 0.5);
  const winFrameGeo = new THREE.BoxGeometry(0.22, 0.052, 0.265);
  const winStripGeo = new THREE.BoxGeometry(0.18, 0.022, 0.272);
  const solarWingGeo = new THREE.BoxGeometry(0.28, 0.016, 0.34);
  const foilBandGeo = new THREE.BoxGeometry(0.18, 0.02, 0.255);
  const tornGeo = new THREE.BoxGeometry(0.24, 0.13, 0.17);
  const girderGeo = new THREE.BoxGeometry(0.32, 0.03, 0.04);

  const breachLocalPos = new THREE.Vector3();
  const helper = new THREE.Object3D();

  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    helper.position.set(Math.cos(a) * R, Math.sin(a) * R, 0);
    helper.rotation.set(0, 0, a + Math.PI * 0.5);
    helper.scale.set(1, 1, 1);
    helper.updateMatrix();
    const modM = helper.matrix.clone();

    // 1. Inter-module pressurized connector tunnel
    const nextA = ((i + 1) / 12) * Math.PI * 2;
    const midA = (a + nextA) * 0.5;
    helper.position.set(Math.cos(midA) * R, Math.sin(midA) * R, 0);
    helper.rotation.set(0, 0, midA + Math.PI * 0.5);
    helper.updateMatrix();
    const connM = helper.matrix.clone();
    batch.add(tunnelGeo, hullCeramic, connM);
    batch.addObject(bellowRingGeo, hullDark, [-0.06, 0, 0], null, null, connM);
    batch.addObject(bellowRingGeo, hullDark, [0.06, 0, 0], null, null, connM);

    if (i === 4) {
      breachLocalPos.set(Math.cos(a) * R, Math.sin(a) * R, 0);
      batch.add(tornGeo, hullDark, modM);
      batch.addObject(girderGeo, hullCeramic, [0, 0, 0], [0, 0, 0.22], null, modM);
      const ember = new THREE.Mesh(new THREE.SphereGeometry(0.065, 20, 20), breachGlow);
      ember.position.set(0, -0.03, 0.04);
      ember.applyMatrix4(modM);
      spinGroup.add(ember);
    } else {
      batch.add(podGeo, hullWhite, modM);
      batch.addObject(beltGeo, hullDark, [0, 0.042, 0], null, null, modM);
      batch.addObject(rimStripGeo, innerRimLightMat, [0, -0.105, 0.02], null, null, modM);

      if (i === 0 || i === 3 || i === 6 || i === 9) {
        batch.addObject(engHousingGeo, hullDark, [0, 0.02, -0.14], null, null, modM);
        for (const ox of [-0.065, 0.065]) {
          batch.addObject(collarGeo, goldFoil, [ox, 0.02, -0.20], null, null, modM);
          batch.addObject(bellGeo, hullDark, [ox, 0.02, -0.25], null, null, modM);
          plumeBatch.addObject(plumeGeo, mainPlumeMat, [ox, 0.02, -0.94], null, null, modM);
        }
      } else if (i % 2 === 1) {
        batch.addObject(winFrameGeo, hullDark, [0, -0.02, 0], null, null, modM);
        batch.addObject(winStripGeo, cabinLitMat, [0, -0.02, 0], null, null, modM);
      } else {
        batch.addObject(solarWingGeo, solarBlue, [0, 0.125, 0], null, null, modM);
        batch.addObject(foilBandGeo, goldFoil, [0, -0.04, 0], null, null, modM);
      }
    }
  }

  // Central Docking Hub + Pressurized Radial Crew Arm + Outboard Lander Pylon
  const hubCoreGeo = new THREE.CylinderGeometry(0.19, 0.21, 0.42, 40);
  hubCoreGeo.rotateX(Math.PI * 0.5);
  batch.add(hubCoreGeo, hullWhite);

  const hubCollarGeo = new THREE.TorusGeometry(0.195, 0.024, 20, 48);
  batch.addObject(hubCollarGeo, hullDark, [0, 0, 0.19]);
  batch.addObject(hubCollarGeo, hullDark, [0, 0, -0.19]);

  const hubPortGeo = new THREE.CylinderGeometry(0.13, 0.13, 0.46, 32);
  hubPortGeo.rotateX(Math.PI * 0.5);
  batch.add(hubPortGeo, hullDark);

  const mainArmGeo = new THREE.CylinderGeometry(0.068, 0.074, R - 0.18, 28);
  mainArmGeo.rotateZ(Math.PI * 0.5);
  batch.addObject(mainArmGeo, hullWhite, [(R - 0.18) * 0.5 + 0.09, 0, 0]);

  const ribGeo = new THREE.TorusGeometry(0.078, 0.014, 16, 28);
  ribGeo.rotateY(Math.PI * 0.5);
  for (let k = 1; k <= 4; k++) {
    batch.addObject(ribGeo, hullDark, [0.18 + k * ((R - 0.34) / 4.5), 0, 0]);
  }

  const counterGeo = new THREE.CylinderGeometry(0.028, 0.028, R - 0.20, 20);
  counterGeo.rotateZ(Math.PI * 0.5);
  batch.addObject(counterGeo, hullDark, [-((R - 0.20) * 0.5 + 0.10), 0, 0]);

  // External Outboard Docking Pylon extending cleanly OUTSIDE Module 9 -> ZERO overlap with Lander 1!
  const pylonGeo = new THREE.CylinderGeometry(0.042, 0.052, 0.30, 24);
  batch.addObject(pylonGeo, hullDark, [0, -(R + 0.22), 0]);
  const pylonCollarGeo = new THREE.TorusGeometry(0.072, 0.014, 18, 32);
  pylonCollarGeo.rotateX(Math.PI * 0.5);
  batch.addObject(pylonCollarGeo, hullCeramic, [0, -(R + 0.36), 0]);

  // Flush all ~145 sub-parts into just 8 merged GPU draw calls!
  batch.flushInto(spinGroup);
  plumeBatch.flushInto(spinGroup);

  // Dispose temporary source geometries
  [
    podGeo, tunnelGeo, bellowRingGeo, beltGeo, rimStripGeo, engHousingGeo, collarGeo, bellGeo,
    plumeGeo, winFrameGeo, winStripGeo, solarWingGeo, foilBandGeo, tornGeo, girderGeo,
    hubCoreGeo, hubCollarGeo, hubPortGeo, mainArmGeo, ribGeo, counterGeo, pylonGeo, pylonCollarGeo,
  ].forEach((g) => g.dispose());

  // Exact Outboard Attachment Nodes (flush mating at rootScale=1.40 -> 0% overlap ever!)
  const landerDockMount = new THREE.Object3D();
  landerDockMount.position.set(0, -(R + 0.435), 0.0);
  landerDockMount.rotation.y = Math.PI;
  spinGroup.add(landerDockMount);

  const rangerDockMount = new THREE.Object3D();
  rangerDockMount.position.set(0, 0, -0.39);
  rangerDockMount.rotation.y = Math.PI;
  root.add(rangerDockMount);

  // Smooth Anti-Aliased Soft Ambient Halo (NaN-free x*x falloff!)
  const softHaloMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec2 vUv;
      void main() {
        float d = length(vUv - 0.5) * 2.0;
        float dd = (d - 0.68) * 5.2;
        float ring = exp(-(dd * dd));
        vec3 col = mix(vec3(0.45, 0.72, 1.0), vec3(1.0, 0.88, 0.65), 0.35);
        gl_FragColor = vec4(col, ring * 0.16);
      }
    `,
  });
  const softHalo = new THREE.Mesh(new THREE.PlaneGeometry(R * 3.1, R * 3.1), softHaloMat);
  spinGroup.add(softHalo);

  // Docking alignment guide ring (visible only in Mission 2 Phase 1)
  const dockTargetMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(0.35, 1.25, 1.45),
    transparent: true,
    opacity: 0.85,
  });
  const dockTargetRing = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.022, 20, 56), dockTargetMat);
  dockTargetRing.position.z = 0.24;
  spinGroup.add(dockTargetRing);

  const distressLight = new THREE.PointLight(0xff3b2f, 0, 8.5);
  distressLight.position.copy(breachLocalPos);
  spinGroup.add(distressLight);

  root.scale.setScalar(rootScale);

  return {
    root,
    spinGroup,
    rootScale,
    breachLocalPos,
    breachGlow,
    mainPlumeMat,
    dockTargetRing,
    dockTargetMat,
    distressLight,
    landerDockMount,
    rangerDockMount,
  };
}
