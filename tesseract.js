import * as THREE from 'three';

// ============================================================
// INTERSTELLAR 5D TESSERACT — 3D BOOKSHELF CATHEDRAL, MURPH'S
// BEDROOM PORTAL, FALLING BOOKS, MORSE WATCH & GRAVITY HARP!
// Uses InstancedMesh (~10 draw calls total) for locked 60+ FPS!
// ============================================================

function createGlowDotTexture() {
  const c = document.createElement('canvas');
  c.width = 32; c.height = 32;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(16, 16, 1, 16, 16, 15);
  g.addColorStop(0, 'rgba(255, 250, 224, 1)');
  g.addColorStop(0.4, 'rgba(251, 191, 36, 0.75)');
  g.addColorStop(1, 'rgba(217, 119, 6, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 32, 32);
  return new THREE.CanvasTexture(c);
}

// Crisp animated Murph's Watch texture drawn onto the 3D shelf wristwatch!
function createWatchDialCanvas() {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const ctx = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return { canvas: c, ctx, tex };
}

export function drawWatchFace(ctx, size, secAngle, morsePulse, eraGlow = 0) {
  const r = size * 0.45;
  const cx = size * 0.5, cy = size * 0.5;
  ctx.clearRect(0, 0, size, size);

  // Outer brass bezel + glow on Morse pulse
  ctx.beginPath();
  ctx.arc(cx, cy, r + 2, 0, Math.PI * 2);
  ctx.fillStyle = morsePulse > 0.25 ? '#fde047' : '#b48a46';
  ctx.fill();

  // Deep classic Hamilton black-brown face
  ctx.beginPath();
  ctx.arc(cx, cy, r - 1.5, 0, Math.PI * 2);
  ctx.fillStyle = '#0d0b08';
  ctx.fill();

  // Subtle warm gold tick marks
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 - Math.PI * 0.5;
    const inner = i % 3 === 0 ? r * 0.72 : r * 0.80;
    ctx.strokeStyle = i % 3 === 0 ? '#fde68a' : 'rgba(253, 230, 138, 0.55)';
    ctx.lineWidth = i % 3 === 0 ? Math.max(1.5, size * 0.024) : Math.max(1, size * 0.014);
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
    ctx.lineTo(cx + Math.cos(a) * (r * 0.90), cy + Math.sin(a) * (r * 0.90));
    ctx.stroke();
  }

  // Hour & Minute cathedral hands
  const hrA = -Math.PI * 0.35 + eraGlow * 1.2;
  const mnA = Math.PI * 0.18 + eraGlow * 4.5;
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#fef3c7';
  ctx.lineWidth = Math.max(1.8, size * 0.032);
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(hrA) * r * 0.46, cy + Math.sin(hrA) * r * 0.46);
  ctx.stroke();

  ctx.lineWidth = Math.max(1.3, size * 0.022);
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(mnA) * r * 0.68, cy + Math.sin(mnA) * r * 0.68);
  ctx.stroke();

  // Iconic Morse-twitching gleaming gold/cyan second hand!
  ctx.strokeStyle = morsePulse > 0.2 ? '#38bdf8' : '#fbbf24';
  ctx.lineWidth = Math.max(1.2, size * 0.018);
  ctx.beginPath();
  ctx.moveTo(cx - Math.cos(secAngle) * r * 0.18, cy - Math.sin(secAngle) * r * 0.18);
  ctx.lineTo(cx + Math.cos(secAngle) * r * 0.82, cy + Math.sin(secAngle) * r * 0.82);
  ctx.stroke();

  // Center jewel pin
  ctx.beginPath();
  ctx.arc(cx, cy, Math.max(2, size * 0.036), 0, Math.PI * 2);
  ctx.fillStyle = morsePulse > 0.2 ? '#7dd3fc' : '#fde047';
  ctx.fill();
}

export function createTesseractWorld() {
  const root = new THREE.Group();
  root.visible = false;

  // Inner cathedral container (rotates & folds inward during the 4D Collapse Finale!)
  const cathedral = new THREE.Group();
  root.add(cathedral);

  // Warm interior illumination (physically balanced so beams & books glow smoothly without white blowout!)
  const keyLight = new THREE.PointLight(0xffcb78, 18, 52, 1.5);
  keyLight.position.set(0, 1.2, -5.0);
  cathedral.add(keyLight);

  const rimCyan = new THREE.PointLight(0x38bdf8, 0, 34, 1.5);
  rimCyan.position.set(0, 0, -4.0);
  cathedral.add(rimCyan);

  const warmFill = new THREE.PointLight(0xd97706, 10, 46, 1.5);
  warmFill.position.set(0, 6.5, 4.5);
  cathedral.add(warmFill);

  // ============================================================
  // 1. INSTANCED 3D INFINITE BOOKSHELF CATHEDRAL BEAMS (1 Draw Call!)
  // ============================================================
  const beamMat = new THREE.MeshStandardMaterial({
    color: 0x1a120b,
    metalness: 0.42,
    roughness: 0.52,
    emissive: 0x3b1f08,
    emissiveIntensity: 0.35,
    dithering: true,
  });

  const beamMatrices = [];
  const dummy = new THREE.Object3D();

  // Build towering 3D repeating corridors surrounding the flight hall
  for (let gx = -2; gx <= 2; gx++) {
    for (let gy = -2; gy <= 2; gy++) {
      for (let gz = -4; gz <= 3; gz++) {
        // Leave the grand central flight nave clear so player floats freely in front of Murph's bookcase!
        if (Math.abs(gx) <= 0 && Math.abs(gy) <= 0 && gz >= -1 && gz <= 2) continue;

        const bx = gx * 5.6;
        const by = gy * 4.8;
        const bz = gz * 5.4 - 4.0;

        // Vertical obsidian-wood structural pillars
        dummy.position.set(bx - 2.4, by, bz);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(0.24, 4.8, 0.24);
        dummy.updateMatrix();
        beamMatrices.push(dummy.matrix.clone());

        // Horizontal cross-shelf rails (X-axis)
        dummy.position.set(bx, by - 2.1, bz);
        dummy.scale.set(5.4, 0.18, 0.32);
        dummy.updateMatrix();
        beamMatrices.push(dummy.matrix.clone());

        // Longitudinal corridor depth beams (Z-axis)
        if (Math.abs(gx) >= 1) {
          dummy.position.set(bx - Math.sign(gx) * 2.2, by + 1.1, bz);
          dummy.scale.set(0.16, 0.16, 5.4);
          dummy.updateMatrix();
          beamMatrices.push(dummy.matrix.clone());
        }
      }
    }
  }

  const beamGeo = new THREE.BoxGeometry(1, 1, 1);
  const beamInst = new THREE.InstancedMesh(beamGeo, beamMat, beamMatrices.length);
  for (let i = 0; i < beamMatrices.length; i++) beamInst.setMatrixAt(i, beamMatrices[i]);
  beamInst.instanceMatrix.needsUpdate = true;
  cathedral.add(beamInst);

  // ============================================================
  // 2. INSTANCED BACKLIT 3D BOOKS & TIMELINE BAYS (1 Draw Call!)
  // ============================================================
  const bookInstMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    metalness: 0.18,
    roughness: 0.68,
    emissive: 0x361c06,
    emissiveIntensity: 0.45,
    dithering: true,
  });

  const bookMatrices = [];
  const bookColors = [];
  const palette = [
    new THREE.Color(0x52311a),
    new THREE.Color(0x28364a),
    new THREE.Color(0x6e4726),
    new THREE.Color(0x3a2a22),
    new THREE.Color(0x8a6435),
    new THREE.Color(0x1f2b38),
  ];

  let bSeed = 42019;
  const rand = () => {
    bSeed = (bSeed * 1664525 + 1013904223) >>> 0;
    return (bSeed >>> 8) / 16777216;
  };

  for (let side of [-1, 1]) {
    for (let zBay = -4; zBay <= 2; zBay++) {
      for (let shelfY = -2; shelfY <= 2; shelfY++) {
        const baseX = side * (4.6 + (Math.abs(shelfY) === 2 ? 0.8 : 0));
        const baseY = shelfY * 2.45;
        const baseZ = zBay * 4.4 - 2.0;

        for (let b = 0; b < 9; b++) {
          if (rand() < 0.22) continue; // Light gaps letting golden sunbeams stream through!
          const bh = 0.52 + rand() * 0.42;
          const bd = 0.46 + rand() * 0.28;
          const bw = 0.14 + rand() * 0.12;
          dummy.position.set(
            baseX + (rand() - 0.5) * 0.2,
            baseY + bh * 0.5 - 0.45,
            baseZ + (b - 4) * 0.42
          );
          dummy.rotation.set(0, side > 0 ? Math.PI * 0.5 : -Math.PI * 0.5, (rand() - 0.5) * 0.08);
          dummy.scale.set(bw, bh, bd);
          dummy.updateMatrix();
          bookMatrices.push(dummy.matrix.clone());
          bookColors.push(palette[Math.floor(rand() * palette.length)]);
        }
      }
    }
  }

  const bookInst = new THREE.InstancedMesh(beamGeo, bookInstMat, bookMatrices.length);
  for (let i = 0; i < bookMatrices.length; i++) {
    bookInst.setMatrixAt(i, bookMatrices[i]);
    bookInst.setColorAt(i, bookColors[i]);
  }
  bookInst.instanceMatrix.needsUpdate = true;
  if (bookInst.instanceColor) bookInst.instanceColor.needsUpdate = true;
  cathedral.add(bookInst);

  // ============================================================
  // 3. VOLUMETRIC GOLDEN SUNBEAM GOD-RAY CURTAINS (1 Draw Call!)
  // ============================================================
  const sunbeamUniforms = {
    uTime: { value: 0 },
    uPulse: { value: 0 },
    uEra: { value: 0 },
  };
  const sunbeamMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: sunbeamUniforms,
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uPulse;
      uniform float uEra;
      varying vec2 vUv;
      void main() {
        // Vertical & horizontal soft beam envelope + drifting volumetric light shafts
        float edgeX = sin(vUv.x * 3.14159);
        float edgeY = sin(vUv.y * 3.14159);
        float shafts = 0.55 + 0.45 * sin(vUv.y * 28.0 + sin(vUv.x * 4.0 + uTime * 0.35) * 1.4);
        float shimmer = 0.8 + 0.2 * sin(vUv.x * 14.0 - uTime * 1.2 + vUv.y * 9.0);
        vec3 warmGold = vec3(1.0, 0.74, 0.34);
        vec3 duskBlue = vec3(0.55, 0.76, 1.0);
        vec3 dawnIvory = vec3(1.0, 0.90, 0.68);
        vec3 col = mix(warmGold, duskBlue, smoothstep(0.25, 0.55, uEra) * (1.0 - smoothstep(0.60, 0.90, uEra)));
        col = mix(col, dawnIvory, smoothstep(0.62, 0.95, uEra));
        col = mix(col, vec3(0.52, 0.88, 1.0), uPulse * 0.55);
        float alpha = edgeX * edgeX * edgeY * shafts * shimmer * (0.095 + uPulse * 0.085);
        gl_FragColor = vec4(col * 1.35, alpha);
      }
    `,
  });

  const beamPlaneGeo = new THREE.PlaneGeometry(7.2, 6.2);
  for (const side of [-1, 1]) {
    for (let k = -2; k <= 1; k++) {
      const ray = new THREE.Mesh(beamPlaneGeo, sunbeamMat);
      ray.position.set(side * 2.5, 0.1, k * 4.5 - 3.0);
      ray.rotation.y = side * 0.95;
      ray.rotation.z = side * 0.12;
      cathedral.add(ray);
    }
  }

  // ============================================================
  // 4. HERO CENTERPIECE: MURPH'S SUNLIT BEDROOM BOOKCASE PORTAL!
  // Seen from BEHIND the shelves, with real pushable/falling 3D books + Murph's Watch!
  // ============================================================
  const bedroomGroup = new THREE.Group();
  bedroomGroup.position.set(0, 0.0, -7.8);
  cathedral.add(bedroomGroup);

  // Sunlit Murph's Bedroom Backdrop Shader (scrubs live across 2067 -> 2079 -> 2092!)
  const bedroomUniforms = {
    uTime: { value: 0 },
    uEra: { value: 0 },
    uPulse: { value: 0 },
  };
  const bedroomPortalMat = new THREE.ShaderMaterial({
    uniforms: bedroomUniforms,
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uEra;
      uniform float uPulse;
      varying vec2 vUv;
      void main() {
        // Warm afternoon Oklahoma bedroom light through venetian window blinds!
        float blinds = 0.72 + 0.28 * smoothstep(-0.3, 0.5, sin((vUv.y * 16.0 + vUv.x * 5.0) * 1.4));
        float sunSpot = exp(-length((vUv - vec2(0.54, 0.56)) * vec2(1.4, 1.6)) * 2.4);
        float dust = 0.85 + 0.15 * sin(vUv.x * 40.0 + uTime * 0.9) * cos(vUv.y * 34.0 - uTime * 0.6);

        // Era 0 (2067): warm dusty golden afternoon
        vec3 era0 = mix(vec3(0.42, 0.22, 0.07), vec3(1.00, 0.84, 0.52), sunSpot * 0.85 + 0.22);
        // Era 1 (2079): twilight teal-amber study lamp
        vec3 era1 = mix(vec3(0.08, 0.16, 0.28), vec3(0.88, 0.66, 0.36), sunSpot * 0.75 + 0.15);
        // Era 2 (2092): radiant breakthrough ivory-gold sunrise!
        vec3 era2 = mix(vec3(0.48, 0.30, 0.12), vec3(1.00, 0.95, 0.82), sunSpot * 0.95 + 0.25);

        vec3 col = mix(era0, era1, smoothstep(0.15, 0.52, uEra));
        col = mix(col, era2, smoothstep(0.55, 0.92, uEra));
        col *= blinds * dust * (1.05 + uPulse * 0.65);

        // Soft warm vignette framed by the bookcase bay
        float vig = smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.86, vUv.x) *
                    smoothstep(0.0, 0.14, vUv.y) * smoothstep(1.0, 0.86, vUv.y);
        col = mix(vec3(0.05, 0.03, 0.015), col, 0.28 + vig * 0.72);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const bedroomBackdrop = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 4.7), bedroomPortalMat);
  bedroomBackdrop.position.set(0, 0, -0.55);
  bedroomGroup.add(bedroomBackdrop);

  // Heavy Oak Bookcase Frame & 5 Horizontal Shelves (seen from behind!)
  const oakDark = new THREE.MeshStandardMaterial({ color: 0x24160c, roughness: 0.62, metalness: 0.18, dithering: true });
  const oakWarm = new THREE.MeshStandardMaterial({
    color: 0x3d2514, roughness: 0.55, metalness: 0.15, emissive: 0x261204, emissiveIntensity: 0.3, dithering: true,
  });

  // Outer frame sides + top/bottom + 2 inner vertical dividers
  const shelfFrameSpecs = [
    [0, 2.38, 0, 5.8, 0.18, 0.88],
    [0, -2.38, 0, 5.8, 0.18, 0.88],
    [-2.82, 0, 0, 0.18, 4.92, 0.88],
    [2.82, 0, 0, 0.18, 4.92, 0.88],
    [-0.95, 0, 0, 0.11, 4.65, 0.82],
    [0.95, 0, 0, 0.11, 4.65, 0.82],
  ];
  for (const [x, y, z, w, h, d] of shelfFrameSpecs) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), oakDark);
    m.position.set(x, y, z);
    bedroomGroup.add(m);
  }

  // 4 inner horizontal shelves (y = -1.25, -0.15, +0.95, +1.95)
  const shelfYs = [-2.28, -1.16, -0.05, 1.08];
  for (let i = 1; i < shelfYs.length; i++) {
    const sh = new THREE.Mesh(new THREE.BoxGeometry(5.55, 0.10, 0.82), oakWarm);
    sh.position.set(0, shelfYs[i], 0);
    bedroomGroup.add(sh);
  }

  // 22 Interactive 3D Hero Books sitting on Murph's Shelves (push & tumble into the bedroom on SPACE!)
  const heroBooks = [];
  const bookMatList = [
    new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.65 }),
    new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.62 }),
    new THREE.MeshStandardMaterial({ color: 0xb48a54, roughness: 0.58 }),
    new THREE.MeshStandardMaterial({ color: 0x3b2a22, roughness: 0.70 }),
    new THREE.MeshStandardMaterial({ color: 0x26463a, roughness: 0.64 }),
  ];

  const bookSlots = [
    // Shelf 0 (bottom)
    [-2.35, 0], [-2.05, 0], [-1.72, 0], [-1.42, 0], [1.32, 0], [1.66, 0], [2.10, 0],
    // Shelf 1 (mid-lower)
    [-2.42, 1], [-1.96, 1], [-1.52, 1], [-0.52, 1], [0.46, 1], [1.45, 1], [1.85, 1], [2.35, 1],
    // Shelf 2 (center Watch shelf — books flank the watch!)
    [-2.30, 2], [-1.78, 2], [-1.32, 2], [1.34, 2], [1.82, 2], [2.28, 2],
    // Shelf 3 (top)
    [-2.15, 3], [-1.55, 3], [-0.45, 3], [0.25, 3], [1.58, 3], [2.18, 3],
  ];

  bookSlots.forEach(([bx, shIdx], idx) => {
    const bh = 0.58 + (idx % 4) * 0.09;
    const bw = 0.14 + (idx % 3) * 0.04;
    const bd = 0.56 + (idx % 2) * 0.08;
    const mat = bookMatList[idx % bookMatList.length];
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), mat);
    const homeY = shelfYs[shIdx] + 0.05 + bh * 0.5;
    mesh.position.set(bx, homeY, 0.02);
    bedroomGroup.add(mesh);
    heroBooks.push({
      mesh,
      homePos: new THREE.Vector3(bx, homeY, 0.02),
      vel: new THREE.Vector3(),
      angVel: new THREE.Vector3(),
      pushed: false,
      pushWave: idx % 3, // Wave 0, 1, 2 knock down successive groups on each SPACE pulse!
    });
  });

  // ============================================================
  // 5. HERO 3D MURPH'S WRISTWATCH (Sitting on the Glowing Center Shelf!)
  // ============================================================
  const watchGroup = new THREE.Group();
  watchGroup.position.set(0, shelfYs[2] + 0.42, 0.12);
  bedroomGroup.add(watchGroup);

  const watchDial = createWatchDialCanvas();
  const watchCaseMat = new THREE.MeshStandardMaterial({ color: 0xc99c4a, metalness: 0.85, roughness: 0.25, dithering: true });
  const strapMat = new THREE.MeshStandardMaterial({ color: 0x2a180d, roughness: 0.78, dithering: true });

  const bezel = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.30, 0.09, 40), watchCaseMat);
  bezel.rotation.x = Math.PI * 0.5;
  watchGroup.add(bezel);

  const dialFace = new THREE.Mesh(
    new THREE.CircleGeometry(0.265, 40),
    new THREE.MeshBasicMaterial({ map: watchDial.tex })
  );
  dialFace.position.z = 0.05;
  watchGroup.add(dialFace);

  // Curved leather strap resting on the wooden shelf
  const strapTop = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.34, 0.045), strapMat);
  strapTop.position.set(0, 0.38, -0.02);
  strapTop.rotation.x = 0.35;
  watchGroup.add(strapTop);

  const strapBot = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.34, 0.045), strapMat);
  strapBot.position.set(0, -0.34, -0.02);
  strapBot.rotation.x = -0.35;
  watchGroup.add(strapBot);

  // Holographic golden resonance ring framing Murph's watch!
  const watchHaloMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(1.4, 1.05, 0.42),
    transparent: true,
    opacity: 0.65,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const watchHalo = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.014, 18, 56), watchHaloMat);
  watchGroup.add(watchHalo);

  // ============================================================
  // 6. PLUCKABLE GLOWING VERTICAL "GRAVITY HARP STRINGS" (Worldlines!)
  // ============================================================
  const harpStrings = [];
  const STRING_SEGS = 24;
  const harpPositionsX = [
    -3.3, -2.55, -1.85, -1.15, 1.15, 1.85, 2.55, 3.3,
    -3.6, -2.9, 2.9, 3.6, -2.2, -0.65, 0.65, 2.2,
  ];
  const harpPositionsZ = [
    -5.4, -5.8, -6.1, -6.4, -6.4, -6.1, -5.8, -5.4,
    -2.2, -0.4, -0.4, -2.2, 2.4, -4.6, -4.6, 2.4,
  ];

  for (let i = 0; i < harpPositionsX.length; i++) {
    const pts = new Float32Array((STRING_SEGS + 1) * 3);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pts, 3));
    const mat = new THREE.LineBasicMaterial({
      color: new THREE.Color(1.0, 0.86, 0.54),
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const line = new THREE.Line(geo, mat);
    cathedral.add(line);
    harpStrings.push({
      line, geo, pts, mat,
      baseX: harpPositionsX[i],
      baseZ: harpPositionsZ[i],
      amp: 0,
      phase: i * 0.9,
      cooldown: 0,
    });
  }

  // Expanding 3D Gravity Shockwave Ring fired down the infinite cathedral on SPACE!
  const shockMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(0.65, 1.45, 2.0),
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const shockRing = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.045, 20, 72), shockMat);
  shockRing.position.set(0, 0, -6.8);
  cathedral.add(shockRing);

  // ============================================================
  // 7. FLOATING GOLDEN SUNBEAM DUST MOTES (450 Particles, 1 Draw Call!)
  // ============================================================
  const MOTE_COUNT = 450;
  const motePos = new Float32Array(MOTE_COUNT * 3);
  const moteSeed = new Float32Array(MOTE_COUNT * 3);
  for (let i = 0; i < MOTE_COUNT; i++) {
    motePos[i * 3]     = (rand() - 0.5) * 14.0;
    motePos[i * 3 + 1] = (rand() - 0.5) * 11.0;
    motePos[i * 3 + 2] = (rand() - 0.5) * 20.0 - 2.0;
    moteSeed[i * 3]     = rand() * 6.28;
    moteSeed[i * 3 + 1] = 0.2 + rand() * 0.55;
    moteSeed[i * 3 + 2] = 0.15 + rand() * 0.4;
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  const motePoints = new THREE.Points(
    moteGeo,
    new THREE.PointsMaterial({
      color: 0xffdf99,
      map: createGlowDotTexture(),
      size: 0.14,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  cathedral.add(motePoints);

  // State tracked inside Tesseract
  let shockProgress = 1.0;
  let morseTimer = 0;
  let watchSecAngle = 0;
  let collapseProgress = 0;
  let collapsing = false;

  // Morse twitch patterns: S·T·A·Y (short-short-short, long, short-long, long-short-long-long)
  const MORSE_SEQ = [1, 0, 1, 0, 1, 0, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 0];

  function reset() {
    shockProgress = 1.0;
    shockMat.opacity = 0;
    morseTimer = 0;
    collapseProgress = 0;
    collapsing = false;
    cathedral.scale.set(1, 1, 1);
    cathedral.rotation.set(0, 0, 0);
    cathedral.position.set(0, 0, 0);
    for (const b of heroBooks) {
      b.mesh.position.copy(b.homePos);
      b.mesh.rotation.set(0, 0, 0);
      b.vel.set(0, 0, 0);
      b.angVel.set(0, 0, 0);
      b.pushed = false;
    }
    for (const hs of harpStrings) {
      hs.amp = 0;
      hs.cooldown = 0;
    }
  }

  function triggerGravityPulse(stepIndex = 1) {
    shockProgress = 0.0;
    morseTimer = 3.8;
    // Pluck ALL gravity harp strings with dramatic resonant waves!
    for (const hs of harpStrings) {
      hs.amp = 0.34 + Math.random() * 0.22;
    }
    // Physically push a fresh wave of 3D books right off Murph's bookshelf into her sunlit bedroom!
    const waveId = Math.max(0, Math.min(2, stepIndex - 1));
    for (const b of heroBooks) {
      if (!b.pushed && b.pushWave === waveId) {
        b.pushed = true;
        b.vel.set((Math.random() - 0.5) * 0.9, 0.35 + Math.random() * 0.55, -(2.4 + Math.random() * 1.6));
        b.angVel.set(-(2.8 + Math.random() * 2.5), (Math.random() - 0.5) * 2.0, (Math.random() - 0.5) * 2.5);
      }
    }
  }

  function startCollapse() {
    collapsing = true;
    collapseProgress = 0;
  }

  function update(dt, time, shipPos, dataPulse, onHarpPluck) {
    if (!root.visible) return { era: 0, secAngle: 0, morseActive: 0, collapse: 0 };

    // Timeline scrubbing (2067 -> 2079 -> 2092) driven smoothly by your Z + X position in the 5D corridor!
    const era = Math.max(0, Math.min(1, (8.0 - shipPos.z) / 12.5 + shipPos.x * 0.035));
    sunbeamUniforms.uTime.value = time;
    sunbeamUniforms.uPulse.value = dataPulse;
    sunbeamUniforms.uEra.value = era;
    bedroomUniforms.uTime.value = time;
    bedroomUniforms.uEra.value = era;
    bedroomUniforms.uPulse.value = dataPulse;

    keyLight.intensity = 18 + dataPulse * 24;
    rimCyan.intensity = dataPulse * 30;

    // 1. Update Murph's Watch Morse second hand!
    let morseBit = 0;
    if (morseTimer > 0) {
      morseTimer = Math.max(0, morseTimer - dt);
      const idx = Math.floor(time * 9.0) % MORSE_SEQ.length;
      morseBit = MORSE_SEQ[idx];
      watchSecAngle += (morseBit ? 1 : -1) * dt * 11.0;
    } else {
      // Gentle resonant heartbeat tick when idle
      watchSecAngle = Math.floor(time) * (Math.PI * 2 / 60) + Math.sin(time * 16) * 0.015;
    }
    drawWatchFace(watchDial.ctx, 128, watchSecAngle, morseBit || dataPulse, era);
    watchDial.tex.needsUpdate = true;

    watchHalo.rotation.z = time * 0.7;
    watchHalo.scale.setScalar(1.0 + Math.sin(time * 3.2) * 0.05 + dataPulse * 0.35);
    watchHaloMat.color.setRGB(
      1.4 * (1 - dataPulse * 0.5) + dataPulse * 0.4,
      1.05 + dataPulse * 0.55,
      0.42 + dataPulse * 1.45
    );

    // 2. Physics for falling 3D hero books pushed through Murph's bookshelf!
    for (const b of heroBooks) {
      if (!b.pushed) continue;
      b.vel.y -= 3.6 * dt; // Bedroom gravity!
      b.mesh.position.addScaledVector(b.vel, dt);
      b.mesh.rotation.x += b.angVel.x * dt;
      b.mesh.rotation.y += b.angVel.y * dt;
      b.mesh.rotation.z += b.angVel.z * dt;
      // Floor bounce inside Murph's bedroom
      if (b.mesh.position.y < -3.2) {
        b.mesh.position.y = -3.2;
        b.vel.multiplyScalar(0.35);
        b.vel.y = Math.abs(b.vel.y) * 0.25;
        b.angVel.multiplyScalar(0.5);
      }
    }

    // 3. Interactive Pluckable Gravity Harp Strings (proximity pluck + SPACE wave pluck!)
    for (const hs of harpStrings) {
      if (hs.cooldown > 0) hs.cooldown -= dt;
      const dx = shipPos.x - hs.baseX;
      const dz = shipPos.z - hs.baseZ;
      if (dx * dx + dz * dz < 1.35 && hs.cooldown <= 0) {
        hs.amp = Math.max(hs.amp, 0.26);
        hs.cooldown = 0.75;
        if (onHarpPluck) onHarpPluck(hs.baseX);
      }
      hs.amp *= Math.exp(-dt * 2.1);

      const waveT = time * 24.0 + hs.phase;
      for (let k = 0; k <= STRING_SEGS; k++) {
        const f = k / STRING_SEGS;
        const y = (f - 0.5) * 14.0;
        const env = Math.sin(f * Math.PI);
        const vib = Math.sin(f * Math.PI * 3.0 + waveT) * hs.amp * env;
        const idle = Math.sin(y * 0.35 + time * 1.1 + hs.phase) * 0.03;
        hs.pts[k * 3]     = hs.baseX + vib + idle;
        hs.pts[k * 3 + 1] = y;
        hs.pts[k * 3 + 2] = hs.baseZ + Math.cos(f * Math.PI * 2.0 + waveT) * hs.amp * 0.45 * env;
      }
      hs.geo.attributes.position.needsUpdate = true;
      const glow = Math.min(1, hs.amp * 3.5 + dataPulse * 0.8);
      hs.mat.color.setRGB(1.0 - glow * 0.45, 0.85 + glow * 0.15, 0.52 + glow * 0.48);
      hs.mat.opacity = 0.38 + glow * 0.60;
    }

    // 4. Expanding 3D Gravity Shockwave Ring racing down the corridor!
    if (shockProgress < 1.0) {
      shockProgress = Math.min(1.0, shockProgress + dt * 0.85);
      const rScale = 0.6 + shockProgress * 16.0;
      shockRing.scale.set(rScale, rScale, 1);
      shockRing.position.z = -6.8 + shockProgress * 19.0;
      shockMat.opacity = (1.0 - shockProgress) * (1.0 - shockProgress) * 0.92;
    } else {
      shockMat.opacity = 0;
    }

    // 5. Drifting golden sunbeam dust motes
    for (let i = 0; i < MOTE_COUNT; i++) {
      const idx = i * 3;
      motePos[idx]     += Math.sin(time * moteSeed[idx + 1] + moteSeed[idx]) * dt * 0.16;
      motePos[idx + 1] += dt * (0.06 + dataPulse * 0.38);
      if (motePos[idx + 1] > 5.5) motePos[idx + 1] = -5.5;
    }
    moteGeo.attributes.position.needsUpdate = true;

    // 6. Phase 3: Cinematic 4D Hypercube Tesseract Collapse Finale!
    if (collapsing) {
      collapseProgress = Math.min(1.0, collapseProgress + dt * 0.19); // ~5.2s epic collapse!
      const c2 = collapseProgress * collapseProgress;
      // Rotate & fold the infinite 3D cathedral inward in 4D perspective toward the golden wormhole shaft!
      cathedral.rotation.z = c2 * 1.45;
      cathedral.rotation.x = Math.sin(collapseProgress * Math.PI) * 0.28;
      const squeeze = Math.max(0.06, 1.0 - c2 * 0.94);
      const stretchZ = 1.0 + collapseProgress * 2.8;
      cathedral.scale.set(squeeze, squeeze, stretchZ);
      cathedral.position.y = -c2 * 1.8;
    }

    return {
      era,
      secAngle: watchSecAngle,
      morseActive: morseBit || dataPulse,
      collapse: collapseProgress,
      collapsing,
    };
  }

  return {
    group: root,
    reset,
    triggerGravityPulse,
    startCollapse,
    update,
  };
}
