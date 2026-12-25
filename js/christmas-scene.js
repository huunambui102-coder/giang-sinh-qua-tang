// 3D Christmas Gift Box, Blind-Bag Unboxing, Snowfall & 238-Photo Spiral Scene
(function () {
  class ChristmasScene {
    constructor(canvas, callbacks = {}) {
      this.canvas = canvas;
      this.cb = callbacks;

      this.stage = 0; // 0..4 = sealed/unboxing steps, 5 = fully open!
      this.maxStages = 5;
      this.snowMode = "heavy"; // 'heavy' | 'gentle' | 'off'

      this.clock = new THREE.Clock();
      this.raycaster = new THREE.Raycaster();
      this.pointer = new THREE.Vector2();

      this.boxShake = 0;
      this.boxSquash = 0;
      this.openProgress = 0; // 0 -> 1 animation after stage 5
      this.bowProgress = 0;  // 0 -> 1 after stage 1
      this.ribbonProgress = 0; // 0 -> 1 after stage 2
      this.lidCrackTarget = 0; // stage 3/4 partial lift
      this.lidCrackCurrent = 0;
      this.cameraRevealTimer = 0;

      this.hoveredCard = null;
      this.hoveredWish = null;
      this.hoveredBox = false;
      this.photoMeshes = [];
      this.wishMeshes = [];
      this.atlasTextures = [];
      this.burstParticles = [];
      this.ornamentGlows = [];
      this.treeFairyLights = [];
      this.treeMagicDust = null;
      this.starHaloSprite = null;

      // Tap / double-click tracking
      this.pointerDownPos = null;
      this.lastTapTime = 0;
      this.lastTapScreenPos = null;
      this.lastDoubleFireTime = 0;
      this.isMobileDevice =
        window.innerWidth <= 768 || (navigator.maxTouchPoints || 0) > 0;
      this.isPortrait = window.innerWidth / Math.max(window.innerHeight, 1) < 0.85;

      this.initThree();
      this.buildSkyAndGround();
      this.buildChristmasTrees();
      this.buildDecorations();
      this.buildGiantGiftBox();
      this.buildSnowSystem();
      this.buildGiftChristmasTree();
      this.bindEvents();
      this.animate();
    }

    initThree() {
      const w = window.innerWidth;
      const h = Math.max(window.innerHeight, 1);

      this.scene = new THREE.Scene();
      this.scene.background = new THREE.Color(0x071022);
      this.scene.fog = new THREE.FogExp2(0x071022, 0.021);

      this.camera = new THREE.PerspectiveCamera(44, w / h, 0.1, 160);

      this.renderer = new THREE.WebGLRenderer({
        canvas: this.canvas,
        antialias: true,
        powerPreference: "high-performance"
      });
      this.renderer.setSize(w, h);
      this.renderer.setPixelRatio(
        Math.min(window.devicePixelRatio || 1, this.isMobileDevice ? 1.75 : 2)
      );
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      this.renderer.outputEncoding = THREE.sRGBEncoding;
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.14;

      this.controls = new THREE.OrbitControls(this.camera, this.canvas);
      this.controls.enableDamping = true;
      this.controls.dampingFactor = 0.06;
      this.controls.enablePan = false;
      this.controls.minDistance = 4.6;
      this.controls.maxDistance = 28;
      this.controls.maxPolarAngle = Math.PI * 0.482;
      this.controls.autoRotate = true;
      this.controls.autoRotateSpeed = 0.42;

      this.applyResponsiveCamera(true);

      // Lighting
      const hemi = new THREE.HemisphereLight(0x9bc4ff, 0x1a263f, 0.72);
      this.scene.add(hemi);

      const mainDir = new THREE.DirectionalLight(0xfff1d2, 1.38);
      mainDir.position.set(8, 15, 10);
      mainDir.castShadow = true;
      const shadowRes = this.isMobileDevice ? 1024 : 2048;
      mainDir.shadow.mapSize.set(shadowRes, shadowRes);
      mainDir.shadow.camera.near = 2;
      mainDir.shadow.camera.far = 42;
      const d = 14;
      mainDir.shadow.camera.left = -d;
      mainDir.shadow.camera.right = d;
      mainDir.shadow.camera.top = d;
      mainDir.shadow.camera.bottom = -d;
      mainDir.shadow.bias = -0.0005;
      this.scene.add(mainDir);

      const rimLight = new THREE.DirectionalLight(0x60a5fa, 0.58);
      rimLight.position.set(-10, 8, -9);
      this.scene.add(rimLight);

      // Warm golden light inside gift box
      this.innerGlowLight = new THREE.PointLight(0xffbe4d, 0, 18, 1.6);
      this.innerGlowLight.position.set(0, 2.2, 0);
      this.scene.add(this.innerGlowLight);

      // Subtle front warm fill
      const frontWarm = new THREE.PointLight(0xffd28a, 0.65, 22);
      frontWarm.position.set(0, 4.5, 7.5);
      this.scene.add(frontWarm);
    }

    // ---------- Procedural Canvas Textures ----------
    createGiftWrapTexture() {
      const c = document.createElement("canvas");
      c.width = 512;
      c.height = 512;
      const ctx = c.getContext("2d");

      // Deep velvet crimson base gradient
      const grad = ctx.createLinearGradient(0, 0, 512, 512);
      grad.addColorStop(0, "#b91c1c");
      grad.addColorStop(0.5, "#991b1b");
      grad.addColorStop(1, "#7f111a");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 512, 512);

      // Subtle diamond gold lattice
      ctx.strokeStyle = "rgba(253, 224, 130, 0.16)";
      ctx.lineWidth = 2;
      const step = 64;
      for (let i = -512; i < 1024; i += step) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i + 512, 512);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(i, 512);
        ctx.lineTo(i + 512, 0);
        ctx.stroke();
      }

      // Delicate gold stars & snowflakes
      ctx.fillStyle = "rgba(253, 230, 138, 0.38)";
      for (let y = 32; y < 512; y += 64) {
        for (let x = 32; x < 512; x += 64) {
          this.drawStar2D(ctx, x, y, 5, 8, 3.5);
        }
      }

      const tex = new THREE.CanvasTexture(c);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(2, 2);
      tex.encoding = THREE.sRGBEncoding;
      return tex;
    }

    drawStar2D(ctx, cx, cy, spikes, outerR, innerR) {
      let rot = (Math.PI / 2) * 3;
      const step = Math.PI / spikes;
      ctx.beginPath();
      ctx.moveTo(cx, cy - outerR);
      for (let i = 0; i < spikes; i++) {
        ctx.lineTo(cx + Math.cos(rot) * outerR, cy + Math.sin(rot) * outerR);
        rot += step;
        ctx.lineTo(cx + Math.cos(rot) * innerR, cy + Math.sin(rot) * innerR);
        rot += step;
      }
      ctx.closePath();
      ctx.fill();
    }

    createRibbonTexture() {
      const c = document.createElement("canvas");
      c.width = 256;
      c.height = 256;
      const ctx = c.getContext("2d");

      const grad = ctx.createLinearGradient(0, 0, 256, 0);
      grad.addColorStop(0, "#b7791f");
      grad.addColorStop(0.14, "#fde68a");
      grad.addColorStop(0.5, "#f59e0b");
      grad.addColorStop(0.86, "#fde68a");
      grad.addColorStop(1, "#b7791f");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 256, 256);

      // Subtle silk sheen lines
      ctx.strokeStyle = "rgba(255, 255, 255, 0.28)";
      ctx.lineWidth = 3;
      ctx.strokeRect(10, 0, 236, 256);

      const tex = new THREE.CanvasTexture(c);
      tex.encoding = THREE.sRGBEncoding;
      return tex;
    }

    createSnowflakeSprite() {
      const c = document.createElement("canvas");
      c.width = 64;
      c.height = 64;
      const ctx = c.getContext("2d");
      const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
      g.addColorStop(0, "rgba(255, 255, 255, 1)");
      g.addColorStop(0.35, "rgba(225, 240, 255, 0.85)");
      g.addColorStop(1, "rgba(225, 240, 255, 0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 64, 64);
      const tex = new THREE.CanvasTexture(c);
      return tex;
    }

    createTagTexture() {
      const c = document.createElement("canvas");
      c.width = 512;
      c.height = 280;
      const ctx = c.getContext("2d");

      ctx.fillStyle = "#fcf5e5";
      ctx.fillRect(0, 0, 512, 280);
      ctx.strokeStyle = "#b88424";
      ctx.lineWidth = 10;
      ctx.strokeRect(14, 14, 484, 252);

      ctx.fillStyle = "#991b1b";
      ctx.font = "bold 40px Georgia, serif";
      ctx.textAlign = "center";
      ctx.fillText("TÚI MÙ GIÁNG SINH", 256, 98);

      ctx.fillStyle = "#4b2e1b";
      ctx.font = "600 30px sans-serif";
      ctx.fillText("238 Kỷ Niệm Bí Mật", 256, 155);

      ctx.fillStyle = "#b45309";
      ctx.font = "bold 28px sans-serif";
      ctx.fillText("★ Nhấn đúp để mở ★", 256, 214);

      const tex = new THREE.CanvasTexture(c);
      tex.encoding = THREE.sRGBEncoding;
      return tex;
    }

    createPineNeedleTexture() {
      const c = document.createElement("canvas");
      c.width = 512;
      c.height = 512;
      const ctx = c.getContext("2d");

      const grad = ctx.createLinearGradient(0, 0, 0, 512);
      grad.addColorStop(0, "#08331e");
      grad.addColorStop(0.55, "#0f5232");
      grad.addColorStop(0.88, "#166b41");
      grad.addColorStop(1, "#dbeafe");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 512, 512);

      // Feathery evergreen pine needle strokes
      for (let i = 0; i < 2400; i++) {
        const x = Math.random() * 512;
        const y = Math.random() * 485;
        const len = 10 + Math.random() * 18;
        const ang = Math.PI / 2 + (Math.random() - 0.5) * 0.85;
        const shade = Math.random();
        if (shade < 0.35) ctx.strokeStyle = "rgba(6, 40, 22, 0.72)";
        else if (shade < 0.8) ctx.strokeStyle = "rgba(25, 118, 69, 0.65)";
        else ctx.strokeStyle = "rgba(74, 168, 110, 0.45)";
        ctx.lineWidth = 1.2 + Math.random() * 1.4;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
        ctx.stroke();
      }

      // Delicate frosted snow highlights along branch tips (bottom edge of UV)
      for (let i = 0; i < 380; i++) {
        const x = Math.random() * 512;
        const y = 445 + Math.random() * 65;
        const r = 1.5 + Math.random() * 5;
        ctx.fillStyle = `rgba(241, 247, 255, ${0.25 + Math.random() * 0.55})`;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }

      const tex = new THREE.CanvasTexture(c);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
      tex.repeat.set(3, 1);
      tex.encoding = THREE.sRGBEncoding;
      return tex;
    }

    createStarburstTexture() {
      const c = document.createElement("canvas");
      c.width = 128;
      c.height = 128;
      const ctx = c.getContext("2d");
      const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
      g.addColorStop(0, "rgba(255, 251, 220, 1)");
      g.addColorStop(0.22, "rgba(253, 224, 100, 0.85)");
      g.addColorStop(0.55, "rgba(245, 158, 11, 0.28)");
      g.addColorStop(1, "rgba(245, 158, 11, 0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 128, 128);
      return new THREE.CanvasTexture(c);
    }

    createFlutedPineTierGeo(radius, height, lobes = 10, phase = 0) {
      const geo = new THREE.ConeGeometry(radius, height, 40, 5, false);
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const y = pos.getY(i);
        const z = pos.getZ(i);
        const vNorm = Math.max(0, Math.min(1, (height * 0.5 - y) / height));
        if (vNorm > 0.05) {
          const theta = Math.atan2(z, x);
          const scalloped =
            1 +
            0.13 * Math.cos(theta * lobes + phase) +
            0.05 * Math.sin(theta * (lobes * 2) - phase * 1.3);
          const radialScale = 1 + vNorm * (scalloped - 1);
          pos.setX(i, x * radialScale);
          pos.setZ(i, z * radialScale);
          const droop = vNorm * vNorm * 0.19 * (0.5 + 0.5 * Math.cos(theta * lobes + phase));
          pos.setY(i, y - droop);
        }
      }
      geo.computeVertexNormals();
      return geo;
    }

    createWishPaperTexture(text, index) {
      const c = document.createElement("canvas");
      c.width = 512;
      c.height = 340;
      const ctx = c.getContext("2d");

      const grad = ctx.createLinearGradient(0, 0, 512, 340);
      grad.addColorStop(0, "#fffcf2");
      grad.addColorStop(1, "#f6e5bf");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 512, 340);

      // Gold double border
      ctx.strokeStyle = "#b88424";
      ctx.lineWidth = 8;
      ctx.strokeRect(12, 12, 488, 316);
      ctx.strokeStyle = "rgba(184, 132, 36, 0.45)";
      ctx.lineWidth = 2;
      ctx.strokeRect(22, 22, 468, 296);

      // Top hanging wax dot / ribbon pin
      ctx.fillStyle = "#c81e2b";
      ctx.beginPath();
      ctx.arc(256, 42, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#fde68a";
      ctx.beginPath();
      ctx.arc(256, 42, 5, 0, Math.PI * 2);
      ctx.fill();

      // Corner snow accents
      ctx.fillStyle = "rgba(185, 28, 28, 0.45)";
      ctx.font = "22px sans-serif";
      ctx.textAlign = "left";
      ctx.fillText("❄", 34, 52);
      ctx.textAlign = "right";
      ctx.fillText("❄", 478, 52);

      // Auto-wrap Vietnamese wish text neatly centered
      ctx.fillStyle = "#7f111a";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const fontSize = text.length > 34 ? 32 : text.length > 22 ? 36 : 42;
      ctx.font = `italic bold ${fontSize}px Georgia, serif`;

      const words = text.split(/\s+/);
      const lines = [];
      let line = "";
      const maxWidth = 424;
      for (const word of words) {
        const test = line ? `${line} ${word}` : word;
        if (ctx.measureText(test).width > maxWidth && line) {
          lines.push(line);
          line = word;
        } else {
          line = test;
        }
      }
      if (line) lines.push(line);

      const lineHeight = fontSize * 1.28;
      const startY = 176 - ((lines.length - 1) * lineHeight) / 2;
      lines.forEach((l, i) => {
        ctx.fillText(l, 256, startY + i * lineHeight);
      });

      // Tiny footer hint
      ctx.fillStyle = "#9a5b25";
      ctx.font = "600 18px sans-serif";
      ctx.fillText(`Lời chúc #${index + 1} • Chạm để xem`, 256, 294);

      const tex = new THREE.CanvasTexture(c);
      tex.encoding = THREE.sRGBEncoding;
      return tex;
    }

    createCandyCaneTexture() {
      const c = document.createElement("canvas");
      c.width = 128;
      c.height = 128;
      const ctx = c.getContext("2d");
      ctx.fillStyle = "#f8fafc";
      ctx.fillRect(0, 0, 128, 128);
      ctx.fillStyle = "#dc2626";
      for (let i = -128; i < 256; i += 32) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i + 16, 0);
        ctx.lineTo(i + 144, 128);
        ctx.lineTo(i + 128, 128);
        ctx.closePath();
        ctx.fill();
      }
      const tex = new THREE.CanvasTexture(c);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(1, 6);
      tex.encoding = THREE.sRGBEncoding;
      return tex;
    }

    // ---------- Sky, Stars & Snowy Terrain ----------
    buildSkyAndGround() {
      // Starfield dome
      const starGeo = new THREE.BufferGeometry();
      const starCount = 900;
      const starPos = new Float32Array(starCount * 3);
      for (let i = 0; i < starCount; i++) {
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(Math.random() * 0.85 + 0.1);
        const r = 55 + Math.random() * 35;
        starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
        starPos[i * 3 + 1] = r * Math.cos(phi);
        starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
      }
      starGeo.setAttribute("position", new THREE.BufferAttribute(starPos, 3));
      const starMat = new THREE.PointsMaterial({
        color: 0xfff8dc,
        size: 0.32,
        map: this.createSnowflakeSprite(),
        transparent: true,
        opacity: 0.88,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      });
      this.stars = new THREE.Points(starGeo, starMat);
      this.scene.add(this.stars);

      // Moon glow sphere high in sky
      const moonGeo = new THREE.SphereGeometry(2.3, 24, 24);
      const moonMat = new THREE.MeshBasicMaterial({ color: 0xfef3c7 });
      const moon = new THREE.Mesh(moonGeo, moonMat);
      moon.position.set(-18, 22, -38);
      this.scene.add(moon);

      // Snowy ground with gentle undulating drifts
      const groundGeo = new THREE.PlaneGeometry(96, 96, 72, 72);
      groundGeo.rotateX(-Math.PI / 2);
      const pos = groundGeo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const z = pos.getZ(i);
        const dist = Math.hypot(x, z);
        if (dist > 4.8) {
          const hill =
            Math.sin(x * 0.22) * Math.cos(z * 0.22) * 0.35 +
            Math.max(0, (dist - 10) * 0.06) * (0.6 + 0.4 * Math.sin(x * 0.3 + z * 0.2));
          pos.setY(i, hill);
        }
      }
      groundGeo.computeVertexNormals();

      const groundMat = new THREE.MeshStandardMaterial({
        color: 0xe6f0fa,
        roughness: 0.82,
        metalness: 0.04
      });
      const ground = new THREE.Mesh(groundGeo, groundMat);
      ground.receiveShadow = true;
      this.scene.add(ground);

      // Festive Circular Carpet / Pedestal under the Giant Gift Box
      const rugGeo = new THREE.CylinderGeometry(3.7, 3.9, 0.14, 48);
      const rugMat = new THREE.MeshStandardMaterial({
        color: 0x164e34,
        roughness: 0.78,
        metalness: 0.08
      });
      const rug = new THREE.Mesh(rugGeo, rugMat);
      rug.position.y = 0.07;
      rug.receiveShadow = true;
      this.scene.add(rug);

      const goldRingGeo = new THREE.TorusGeometry(3.72, 0.075, 16, 64);
      goldRingGeo.rotateX(Math.PI / 2);
      const goldRingMat = new THREE.MeshStandardMaterial({
        color: 0xf4c752,
        roughness: 0.25,
        metalness: 0.85,
        emissive: 0x452b03,
        emissiveIntensity: 0.35
      });
      const goldRing = new THREE.Mesh(goldRingGeo, goldRingMat);
      goldRing.position.y = 0.14;
      this.scene.add(goldRing);
    }

    // ---------- Distant Background Christmas Trees ----------
    buildChristmasTrees() {
      const treeSpecs = [
        { x: -11.5, z: -9.8, s: 1.15 },
        { x: -6.8, z: -13.2, s: 0.95 },
        { x: 0.6, z: -14.5, s: 1.25 },
        { x: 7.4, z: -12.6, s: 1.0 },
        { x: 11.6, z: -9.2, s: 1.2 },
        { x: -13.8, z: -1.5, s: 0.85 },
        { x: 13.6, z: -1.0, s: 0.9 }
      ];

      const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.9 });
      const pineMat = new THREE.MeshStandardMaterial({ color: 0x14532d, roughness: 0.78 });
      const snowCapMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.7 });
      const starMat = new THREE.MeshStandardMaterial({
        color: 0xfde047,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.9,
        roughness: 0.2,
        metalness: 0.7
      });

      const baubleColors = [0xef4444, 0xfbbf24, 0x38bdf8, 0xf472b6];

      treeSpecs.forEach((spec, tIdx) => {
        const tree = new THREE.Group();
        tree.position.set(spec.x, 0, spec.z);
        tree.scale.setScalar(spec.s);

        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 1.1, 10), trunkMat);
        trunk.position.y = 0.55;
        trunk.castShadow = true;
        tree.add(trunk);

        const tiers = [
          { r: 1.75, h: 2.1, y: 1.85 },
          { r: 1.38, h: 1.8, y: 3.05 },
          { r: 0.96, h: 1.5, y: 4.15 }
        ];

        tiers.forEach((tier, i) => {
          const cone = new THREE.Mesh(new THREE.ConeGeometry(tier.r, tier.h, 14), pineMat);
          cone.position.y = tier.y;
          cone.castShadow = true;
          cone.receiveShadow = true;
          tree.add(cone);

          // Subtle snow rim on each tier
          const snow = new THREE.Mesh(
            new THREE.ConeGeometry(tier.r * 0.68, tier.h * 0.38, 14),
            snowCapMat
          );
          snow.position.y = tier.y + tier.h * 0.32;
          tree.add(snow);

          // Hanging ornaments & warm fairy bulbs
          const count = 6 - i;
          for (let b = 0; b < count; b++) {
            const ang = (b / count) * Math.PI * 2 + i * 0.7 + tIdx;
            const col = baubleColors[(b + i + tIdx) % baubleColors.length];
            const bMat = new THREE.MeshStandardMaterial({
              color: col,
              emissive: col,
              emissiveIntensity: 0.45,
              roughness: 0.25,
              metalness: 0.55
            });
            const bauble = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), bMat);
            bauble.position.set(
              Math.cos(ang) * (tier.r * 0.86),
              tier.y - tier.h * 0.34,
              Math.sin(ang) * (tier.r * 0.86)
            );
            tree.add(bauble);
            this.ornamentGlows.push({ mat: bMat, phase: ang + tIdx });
          }
        });

        // Top star
        const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), starMat);
        star.position.y = 5.12;
        tree.add(star);

        this.scene.add(tree);
      });
    }

    // ---------- Candy Canes, Lanterns & Mini Baubles ----------
    buildDecorations() {
      const caneTex = this.createCandyCaneTexture();
      const caneMat = new THREE.MeshStandardMaterial({ map: caneTex, roughness: 0.35 });

      const caneCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(0, 1.35, 0),
        new THREE.Vector3(0.15, 1.72, 0),
        new THREE.Vector3(0.42, 1.74, 0),
        new THREE.Vector3(0.54, 1.45, 0)
      ]);
      const caneGeo = new THREE.TubeGeometry(caneCurve, 24, 0.085, 10, false);

      [
        { x: -4.2, z: 2.3, ry: 0.5, rz: 0.14 },
        { x: 4.3, z: 2.1, ry: -2.4, rz: -0.12 }
      ].forEach((c) => {
        const cane = new THREE.Mesh(caneGeo, caneMat);
        cane.position.set(c.x, 0.02, c.z);
        cane.rotation.y = c.ry;
        cane.rotation.z = c.rz;
        cane.castShadow = true;
        this.scene.add(cane);
      });

      // Warm cozy lanterns around pedestal
      const lanternPos = [
        { x: -4.5, z: -2.2 },
        { x: 4.6, z: -2.0 },
        { x: -3.8, z: 3.4 },
        { x: 3.9, z: 3.3 }
      ];
      const frameMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.7, roughness: 0.35 });
      const glowMat = new THREE.MeshStandardMaterial({
        color: 0xffedd5,
        emissive: 0xf59e0b,
        emissiveIntensity: 1.5
      });

      lanternPos.forEach((p, idx) => {
        const grp = new THREE.Group();
        grp.position.set(p.x, 0, p.z);

        const base = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.12, 0.46), frameMat);
        base.position.y = 0.06;
        grp.add(base);

        const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.48, 8), glowMat);
        glass.position.y = 0.36;
        grp.add(glass);

        const cap = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.24, 4), frameMat);
        cap.rotation.y = Math.PI / 4;
        cap.position.y = 0.72;
        grp.add(cap);

        if (idx < 2) {
          const pl = new THREE.PointLight(0xffaa44, 0.75, 8);
          pl.position.set(0, 0.45, 0);
          grp.add(pl);
        }
        this.scene.add(grp);
      });
    }

    // ---------- The Giant 3D Gift Box ----------
    buildGiantGiftBox() {
      this.giftRoot = new THREE.Group();
      this.giftRoot.position.set(0, 0.14, 0);
      this.scene.add(this.giftRoot);

      this.giftBodyAnchor = new THREE.Group();
      this.giftRoot.add(this.giftBodyAnchor);

      const wrapTex = this.createGiftWrapTexture();
      const ribbonTex = this.createRibbonTexture();

      const outerPaperMat = new THREE.MeshStandardMaterial({
        map: wrapTex,
        roughness: 0.42,
        metalness: 0.08
      });
      const innerVelvetMat = new THREE.MeshStandardMaterial({
        color: 0x450a0a,
        roughness: 0.9,
        metalness: 0.02
      });
      const goldTrimMat = new THREE.MeshStandardMaterial({
        color: 0xf4c752,
        roughness: 0.24,
        metalness: 0.85,
        emissive: 0x4a2c02,
        emissiveIntensity: 0.25
      });
      const ribbonMat = new THREE.MeshStandardMaterial({
        map: ribbonTex,
        roughness: 0.28,
        metalness: 0.55,
        emissive: 0x422006,
        emissiveIntensity: 0.22
      });

      // Box Dimensions
      const W = 3.2;
      const H = 2.75;
      const D = 3.2;
      const T = 0.16; // wall thickness

      // Base Floor
      const floor = new THREE.Mesh(new THREE.BoxGeometry(W, T, D), outerPaperMat);
      floor.position.y = T / 2;
      floor.castShadow = true;
      floor.receiveShadow = true;
      this.giftBodyAnchor.add(floor);

      // Hollow 4 Walls (outer + inner lining feel)
      const wallSpecs = [
        { size: [W, H, T], pos: [0, H / 2, D / 2 - T / 2] },
        { size: [W, H, T], pos: [0, H / 2, -D / 2 + T / 2] },
        { size: [T, H, D - T * 2], pos: [W / 2 - T / 2, H / 2, 0] },
        { size: [T, H, D - T * 2], pos: [-W / 2 + T / 2, H / 2, 0] }
      ];
      wallSpecs.forEach((ws) => {
        const wall = new THREE.Mesh(new THREE.BoxGeometry(...ws.size), outerPaperMat);
        wall.position.set(...ws.pos);
        wall.castShadow = true;
        wall.receiveShadow = true;
        this.giftBodyAnchor.add(wall);
      });

      // Inner dark velvet floor & lining panels
      const innerFloor = new THREE.Mesh(new THREE.BoxGeometry(W - T * 2.1, 0.08, D - T * 2.1), innerVelvetMat);
      innerFloor.position.y = T + 0.04;
      this.giftBodyAnchor.add(innerFloor);

      // Crinkled golden tissue paper puffs inside the box
      const tissueMat = new THREE.MeshStandardMaterial({
        color: 0xfef3c7,
        roughness: 0.72,
        emissive: 0x78350f,
        emissiveIntensity: 0.15
      });
      for (let i = 0; i < 14; i++) {
        const ang = (i / 14) * Math.PI * 2;
        const rad = 0.75 + (i % 3) * 0.25;
        const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(0.42, 1), tissueMat);
        puff.position.set(Math.cos(ang) * rad, 0.55 + (i % 2) * 0.18, Math.sin(ang) * rad);
        puff.scale.set(1.2, 0.65, 1.1);
        puff.rotation.set(i, i * 0.7, 0);
        this.giftBodyAnchor.add(puff);
      }

      // Gold Corner Pillars & Plinth Trim
      const cornerCoords = [
        [-W / 2, -D / 2],
        [W / 2, -D / 2],
        [-W / 2, D / 2],
        [W / 2, D / 2]
      ];
      cornerCoords.forEach(([cx, cz]) => {
        const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.14, H + 0.02, 0.14), goldTrimMat);
        pillar.position.set(cx, H / 2, cz);
        pillar.castShadow = true;
        this.giftBodyAnchor.add(pillar);
      });

      const plinth = new THREE.Mesh(new THREE.BoxGeometry(W + 0.16, 0.16, D + 0.16), goldTrimMat);
      plinth.position.y = 0.08;
      this.giftBodyAnchor.add(plinth);

      // Side Ribbons (peel away at Stage 2)
      this.sideRibbons = [];
      const sideRibSpecs = [
        { size: [0.58, H, 0.05], pos: [0, H / 2, D / 2 + 0.028], dir: [0, 0, 1] },
        { size: [0.58, H, 0.05], pos: [0, H / 2, -D / 2 - 0.028], dir: [0, 0, -1] },
        { size: [0.05, H, 0.58], pos: [W / 2 + 0.028, H / 2, 0], dir: [1, 0, 0] },
        { size: [0.05, H, 0.58], pos: [-W / 2 - 0.028, H / 2, 0], dir: [-1, 0, 0] }
      ];
      sideRibSpecs.forEach((sr) => {
        const m = new THREE.Mesh(new THREE.BoxGeometry(...sr.size), ribbonMat);
        m.position.set(...sr.pos);
        m.userData.basePos = m.position.clone();
        m.userData.peelDir = new THREE.Vector3(...sr.dir);
        this.giftBodyAnchor.add(m);
        this.sideRibbons.push(m);
      });

      // -------- Lid Group --------
      this.lidPivot = new THREE.Group();
      this.lidPivot.position.set(0, H, -D / 2); // pivot along back edge for hinged open, plus lift
      this.giftBodyAnchor.add(this.lidPivot);

      this.lidGroup = new THREE.Group();
      this.lidGroup.position.set(0, 0, D / 2); // offset back to center
      this.lidPivot.add(this.lidGroup);

      const lidW = W + 0.28;
      const lidH = 0.62;
      const lidD = D + 0.28;

      const lidTop = new THREE.Mesh(new THREE.BoxGeometry(lidW, lidH, lidD), outerPaperMat);
      lidTop.position.y = lidH / 2 - 0.14;
      lidTop.castShadow = true;
      lidTop.receiveShadow = true;
      this.lidGroup.add(lidTop);

      // Gold rim around lid bottom
      const lidRim = new THREE.Mesh(new THREE.BoxGeometry(lidW + 0.08, 0.1, lidD + 0.08), goldTrimMat);
      lidRim.position.y = -0.14;
      this.lidGroup.add(lidRim);

      // Cross ribbons on lid
      const lidRibX = new THREE.Mesh(new THREE.BoxGeometry(lidW + 0.04, lidH + 0.04, 0.58), ribbonMat);
      lidRibX.position.y = lidH / 2 - 0.14;
      this.lidGroup.add(lidRibX);

      const lidRibZ = new THREE.Mesh(new THREE.BoxGeometry(0.58, lidH + 0.04, lidD + 0.04), ribbonMat);
      lidRibZ.position.y = lidH / 2 - 0.14;
      this.lidGroup.add(lidRibZ);

      // Hanging Mystery Tag on front-right of lid
      const tagGrp = new THREE.Group();
      tagGrp.position.set(1.15, -0.1, lidD / 2 + 0.08);
      tagGrp.rotation.z = -0.16;
      const tagMat = new THREE.MeshStandardMaterial({
        map: this.createTagTexture(),
        roughness: 0.45
      });
      const tagCard = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.64, 0.04), tagMat);
      tagCard.position.y = -0.35;
      tagGrp.add(tagCard);
      const tagString = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.25, 6), goldTrimMat);
      tagString.position.y = -0.05;
      tagGrp.add(tagString);
      this.lidGroup.add(tagGrp);
      this.tagGroup = tagGrp;

      // -------- Sculpted 3D Bow on Lid Top --------
      this.bowGroup = new THREE.Group();
      this.bowGroup.position.set(0, lidH - 0.12, 0);
      this.lidGroup.add(this.bowGroup);

      const knot = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 16), ribbonMat);
      knot.scale.set(1.2, 0.85, 1.2);
      knot.position.y = 0.14;
      this.bowGroup.add(knot);

      // 4 plump satin bow loops
      for (let i = 0; i < 4; i++) {
        const ang = (i * Math.PI) / 2 + Math.PI / 4;
        const loopHolder = new THREE.Group();
        loopHolder.rotation.y = ang;

        const loopGeo = new THREE.TorusGeometry(0.42, 0.14, 14, 28);
        const loop = new THREE.Mesh(loopGeo, ribbonMat);
        loop.scale.set(1.35, 0.72, 0.9);
        loop.position.set(0.46, 0.28, 0);
        loop.rotation.z = 0.36;
        loop.castShadow = true;
        loopHolder.add(loop);

        this.bowGroup.add(loopHolder);
      }

      // 2 flowing curved bow tails
      [-1, 1].forEach((side) => {
        const tailCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(0, 0.12, 0),
          new THREE.Vector3(side * 0.45, 0.18, 0.42),
          new THREE.Vector3(side * 0.95, 0.04, 0.78),
          new THREE.Vector3(side * 1.25, -0.02, 1.05)
        ]);
        const tail = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 18, 0.09, 8, false), ribbonMat);
        tail.scale.set(1, 0.35, 1);
        this.bowGroup.add(tail);
      });

      // Invisible slightly padded hitbox around gift box so rapid double-clicks/taps never miss
      const hitSize = this.isMobileDevice ? 4.3 : 3.85;
      const hitProxy = new THREE.Mesh(
        new THREE.BoxGeometry(hitSize, hitSize, hitSize),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hitProxy.position.set(0, 1.85, 0);
      this.giftBodyAnchor.add(hitProxy);

      this.giftHitTargets = [floor, lidTop, hitProxy, tagCard];
    }

    applyResponsiveCamera(resetPose = false) {
      const w = window.innerWidth;
      const h = Math.max(window.innerHeight, 1);
      const aspect = w / h;
      this.isPortrait = aspect < 0.85;

      const targetFov = aspect < 0.56 ? 56 : aspect < 0.85 ? 50 : 44;
      this.camera.fov = targetFov;
      this.camera.aspect = aspect;
      this.camera.updateProjectionMatrix();

      if (this.controls) {
        this.controls.maxDistance = this.isPortrait ? 30 : 24;
      }

      if (resetPose) {
        if (this.isPortrait) {
          const z = aspect < 0.56 ? 15.2 : 13.4;
          this.camera.position.set(0, 5.0, z);
          this.controls.target.set(0, 1.55, 0);
        } else {
          this.camera.position.set(0, 4.6, 11.6);
          this.controls.target.set(0, 2.0, 0);
        }
        this.controls.update();
      }
    }

    // ---------- 3D Snowfall Particles ----------
    buildSnowSystem() {
      const count = this.isMobileDevice ? 900 : 1800;
      const positions = new Float32Array(count * 3);
      const speeds = new Float32Array(count);
      const phases = new Float32Array(count);

      for (let i = 0; i < count; i++) {
        positions[i * 3] = (Math.random() - 0.5) * 36;
        positions[i * 3 + 1] = Math.random() * 22;
        positions[i * 3 + 2] = (Math.random() - 0.5) * 36;
        speeds[i] = 1.1 + Math.random() * 1.9;
        phases[i] = Math.random() * Math.PI * 2;
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
      this.snowSpeeds = speeds;
      this.snowPhases = phases;

      const mat = new THREE.PointsMaterial({
        color: 0xffffff,
        size: 0.24,
        map: this.createSnowflakeSprite(),
        transparent: true,
        opacity: 0.88,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      });

      this.snowPoints = new THREE.Points(geo, mat);
      this.scene.add(this.snowPoints);
    }

    // ---------- Emerging 3D Christmas Tree With 238 Photos & Paper Wishes ----------
    buildGiftChristmasTree() {
      this.centerTreeGroup = new THREE.Group();
      this.centerTreeGroup.visible = false;
      this.centerTreeGroup.scale.setScalar(0.01);
      this.scene.add(this.centerTreeGroup);

      // Trunk rooted inside the opened gift box + lush snowy collar around box opening
      const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.9 });
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.42, 3.3, 14), trunkMat);
      trunk.position.y = 1.7;
      trunk.castShadow = true;
      this.centerTreeGroup.add(trunk);

      const collarMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.72 });
      const collar = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.28, 10, 24), collarMat);
      collar.rotation.x = Math.PI / 2;
      collar.position.y = 2.68;
      this.centerTreeGroup.add(collar);

      // Lush textured & fluted evergreen bough tiers (8 full overlapping tiers)
      const pineTex = this.createPineNeedleTexture();
      const pineMatA = new THREE.MeshStandardMaterial({
        map: pineTex,
        color: 0xffffff,
        roughness: 0.76,
        metalness: 0.04
      });
      const pineMatB = new THREE.MeshStandardMaterial({
        map: pineTex,
        color: 0xdff7e8,
        roughness: 0.72,
        metalness: 0.04
      });

      const tiers = [
        { r: 4.1, h: 1.75, y: 3.65, lobes: 13, phase: 0.1 },
        { r: 3.62, h: 1.65, y: 4.42, lobes: 12, phase: 0.7 },
        { r: 3.15, h: 1.55, y: 5.18, lobes: 11, phase: 1.3 },
        { r: 2.68, h: 1.48, y: 5.92, lobes: 10, phase: 1.9 },
        { r: 2.22, h: 1.4, y: 6.64, lobes: 9, phase: 2.5 },
        { r: 1.76, h: 1.3, y: 7.34, lobes: 8, phase: 0.4 },
        { r: 1.32, h: 1.22, y: 8.02, lobes: 7, phase: 1.1 },
        { r: 0.88, h: 1.35, y: 8.75, lobes: 6, phase: 1.7 }
      ];

      tiers.forEach((tier, idx) => {
        const geo = this.createFlutedPineTierGeo(tier.r, tier.h, tier.lobes, tier.phase);
        const cone = new THREE.Mesh(geo, idx % 2 === 0 ? pineMatA : pineMatB);
        cone.position.y = tier.y;
        cone.castShadow = true;
        cone.receiveShadow = true;
        this.centerTreeGroup.add(cone);
      });

      // Outer envelope matching sculpted pine tiers (y in [2.85, 9.35])
      const coneRadiusAt = (y) => {
        const u = Math.max(0.06, 1 - (y - 2.8) / 6.55);
        return 4.12 * u;
      };

      // Garland 1: Champagne-gold metallic ribbon spiral
      const garlandPts = [];
      const garlandSteps = 120;
      for (let i = 0; i <= garlandSteps; i++) {
        const gt = i / garlandSteps;
        const gy = 2.95 + gt * 6.05;
        const gr = coneRadiusAt(gy) + 0.14;
        const ga = gt * Math.PI * 2 * 6.0;
        garlandPts.push(new THREE.Vector3(Math.cos(ga) * gr, gy, Math.sin(ga) * gr));
      }
      const garlandCurve = new THREE.CatmullRomCurve3(garlandPts);
      const garlandMat = new THREE.MeshStandardMaterial({
        color: 0xfde047,
        emissive: 0x92400e,
        emissiveIntensity: 0.42,
        roughness: 0.22,
        metalness: 0.88
      });
      const garland = new THREE.Mesh(
        new THREE.TubeGeometry(garlandCurve, 130, 0.048, 8, false),
        garlandMat
      );
      this.centerTreeGroup.add(garland);

      // Garland 2: Festive ruby & gold pearl bead garland offset by half turn
      const pearlGeo = new THREE.SphereGeometry(0.075, 10, 10);
      const rubyMat = new THREE.MeshStandardMaterial({
        color: 0xe11d48,
        emissive: 0x881337,
        emissiveIntensity: 0.35,
        roughness: 0.18,
        metalness: 0.72
      });
      const goldPearlMat = new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: 0x854d0e,
        emissiveIntensity: 0.35,
        roughness: 0.16,
        metalness: 0.88
      });
      const beadCount = this.isMobileDevice ? 46 : 64;
      for (let i = 0; i < beadCount; i++) {
        const bt = i / (beadCount - 1);
        const by = 3.02 + bt * 5.9;
        const br = coneRadiusAt(by) + 0.16;
        const ba = bt * Math.PI * 2 * 6.0 + Math.PI;
        const bead = new THREE.Mesh(pearlGeo, i % 2 === 0 ? rubyMat : goldPearlMat);
        bead.position.set(Math.cos(ba) * br, by, Math.sin(ba) * br);
        this.centerTreeGroup.add(bead);
      }

      // Shiny metallic baubles hanging around branch tips
      const baubleGeo = new THREE.SphereGeometry(0.145, 14, 14);
      const baublePalette = [
        new THREE.MeshStandardMaterial({ color: 0xef4444, metalness: 0.85, roughness: 0.15, emissive: 0x7f1d1d, emissiveIntensity: 0.25 }),
        new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.9, roughness: 0.14, emissive: 0x78350f, emissiveIntensity: 0.25 }),
        new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.82, roughness: 0.16, emissive: 0x0c4a6e, emissiveIntensity: 0.25 }),
        new THREE.MeshStandardMaterial({ color: 0xf472b6, metalness: 0.82, roughness: 0.16, emissive: 0x831843, emissiveIntensity: 0.25 })
      ];
      const baubleCount = this.isMobileDevice ? 24 : 34;
      for (let i = 0; i < baubleCount; i++) {
        const bt = i / (baubleCount - 1);
        const bu = Math.sqrt(1 - bt * 0.86);
        const by = 3.12 + (1 - bu) * 5.65;
        const br = coneRadiusAt(by) + 0.22;
        const ba = i * 2.39996 + 1.15;
        const bauble = new THREE.Mesh(baubleGeo, baublePalette[i % baublePalette.length]);
        bauble.position.set(Math.cos(ba) * br, by, Math.sin(ba) * br);
        this.centerTreeGroup.add(bauble);
      }

      // Multi-layered 3D Glowing Bethlehem Star Topper + Additive Starburst Halo
      const starShape = new THREE.Shape();
      const spikes = 5;
      for (let i = 0; i < spikes * 2; i++) {
        const r = i % 2 === 0 ? 0.62 : 0.26;
        const a = (i / (spikes * 2)) * Math.PI * 2 - Math.PI / 2;
        const sx = Math.cos(a) * r;
        const sy = Math.sin(a) * r;
        if (i === 0) starShape.moveTo(sx, sy);
        else starShape.lineTo(sx, sy);
      }
      starShape.closePath();
      const starGeo = new THREE.ExtrudeGeometry(starShape, {
        depth: 0.12,
        bevelEnabled: true,
        bevelThickness: 0.05,
        bevelSize: 0.04,
        bevelSegments: 2
      });
      starGeo.center();
      const starTopMat = new THREE.MeshStandardMaterial({
        color: 0xfef9c3,
        emissive: 0xf59e0b,
        emissiveIntensity: 1.5,
        roughness: 0.15,
        metalness: 0.8
      });
      this.treeStar = new THREE.Group();
      this.treeStar.position.y = 9.72;
      const starA = new THREE.Mesh(starGeo, starTopMat);
      const starB = new THREE.Mesh(starGeo, starTopMat);
      starB.rotation.y = Math.PI / 2;
      const starCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), starTopMat);
      this.treeStar.add(starA, starB, starCore);

      const starburstTex = this.createStarburstTexture();
      const haloMat = new THREE.SpriteMaterial({
        map: starburstTex,
        color: 0xfde68a,
        transparent: true,
        opacity: 0.92,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      this.starHaloSprite = new THREE.Sprite(haloMat);
      this.starHaloSprite.scale.set(2.8, 2.8, 1);
      this.treeStar.add(this.starHaloSprite);
      this.centerTreeGroup.add(this.treeStar);

      const starLight = new THREE.PointLight(0xffd166, 2.4, 16);
      starLight.position.set(0, 9.75, 0);
      this.centerTreeGroup.add(starLight);

      // Warm Twinkling Fairy Lights + Soft Additive Glow Halos
      const lightColors = [0xfef08a, 0xffd166, 0xff6b6b, 0x7dd3fc, 0xf9a8d4];
      const bulbGeo = new THREE.SphereGeometry(0.062, 8, 8);
      const lightCount = this.isMobileDevice ? 80 : 124;
      const haloPositions = new Float32Array(lightCount * 3);
      const haloColors = new Float32Array(lightCount * 3);

      for (let i = 0; i < lightCount; i++) {
        const lt = i / (lightCount - 1);
        const lu = Math.sqrt(1 - lt * 0.9);
        const ly = 2.98 + (1 - lu) * 6.08;
        const lr = coneRadiusAt(ly) + 0.18;
        const la = i * 2.39996 + 0.8;
        const colHex = lightColors[i % lightColors.length];
        const lMat = new THREE.MeshStandardMaterial({
          color: colHex,
          emissive: colHex,
          emissiveIntensity: 1.0,
          roughness: 0.2
        });
        const bulb = new THREE.Mesh(bulbGeo, lMat);
        const bx = Math.cos(la) * lr;
        const bz = Math.sin(la) * lr;
        bulb.position.set(bx, ly, bz);
        this.centerTreeGroup.add(bulb);
        this.treeFairyLights.push({ mat: lMat, phase: i * 0.55 });

        haloPositions[i * 3] = bx;
        haloPositions[i * 3 + 1] = ly;
        haloPositions[i * 3 + 2] = bz;
        const cObj = new THREE.Color(colHex);
        haloColors[i * 3] = cObj.r;
        haloColors[i * 3 + 1] = cObj.g;
        haloColors[i * 3 + 2] = cObj.b;
      }

      const fairyHaloGeo = new THREE.BufferGeometry();
      fairyHaloGeo.setAttribute("position", new THREE.BufferAttribute(haloPositions, 3));
      fairyHaloGeo.setAttribute("color", new THREE.BufferAttribute(haloColors, 3));
      const fairyHaloMat = new THREE.PointsMaterial({
        size: 0.52,
        map: starburstTex,
        vertexColors: true,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      this.centerTreeGroup.add(new THREE.Points(fairyHaloGeo, fairyHaloMat));

      // Rising Golden Magic Stardust Aura around the tree
      const dustCount = this.isMobileDevice ? 70 : 120;
      const dustPos = new Float32Array(dustCount * 3);
      const dustSpeeds = new Float32Array(dustCount);
      for (let i = 0; i < dustCount; i++) {
        const dy = 2.6 + Math.random() * 7.4;
        const dr = coneRadiusAt(dy) + 0.4 + Math.random() * 1.1;
        const da = Math.random() * Math.PI * 2;
        dustPos[i * 3] = Math.cos(da) * dr;
        dustPos[i * 3 + 1] = dy;
        dustPos[i * 3 + 2] = Math.sin(da) * dr;
        dustSpeeds[i] = 0.35 + Math.random() * 0.65;
      }
      const dustGeo = new THREE.BufferGeometry();
      dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
      this.treeMagicDust = new THREE.Points(
        dustGeo,
        new THREE.PointsMaterial({
          color: 0xfde68a,
          size: 0.24,
          map: starburstTex,
          transparent: true,
          opacity: 0.8,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        })
      );
      this.treeMagicDust.userData.speeds = dustSpeeds;
      this.centerTreeGroup.add(this.treeMagicDust);

      // -------- Attach ALL 238 Real Photos Onto the Christmas Tree --------
      const photos = window.CHRISTMAS_PHOTOS || [];
      const atlasCount = window.CHRISTMAS_ATLAS_COUNT || 4;
      const grid = window.CHRISTMAS_ATLAS_GRID || 8;

      const loader = new THREE.TextureLoader();
      this.atlasMaterials = [];
      for (let a = 0; a < atlasCount; a++) {
        const tex = loader.load(`./assets/atlas_${a}.jpg`);
        tex.encoding = THREE.sRGBEncoding;
        tex.anisotropy = 4;
        this.atlasTextures.push(tex);
        this.atlasMaterials.push(
          new THREE.MeshBasicMaterial({
            map: tex,
            side: THREE.DoubleSide
          })
        );
      }

      const backMat = new THREE.MeshStandardMaterial({ color: 0xf6eedb, roughness: 0.55 });
      const pinMat = new THREE.MeshStandardMaterial({
        color: 0xf4c752,
        metalness: 0.85,
        roughness: 0.25
      });
      const cardFrameGeo = new THREE.BoxGeometry(0.47, 0.5, 0.018);
      const pinGeo = new THREE.SphereGeometry(0.035, 8, 8);
      const totalPhotos = photos.length;
      this.photoPickables = [];

      photos.forEach((p, idx) => {
        const card = new THREE.Group();

        const frame = new THREE.Mesh(cardFrameGeo, backMat);
        card.add(frame);

        const pin = new THREE.Mesh(pinGeo, pinMat);
        pin.position.set(0, 0.24, 0.012);
        card.add(pin);

        const planeGeo = new THREE.PlaneGeometry(0.42, 0.42);
        const u0 = p.col / grid;
        const u1 = (p.col + 1) / grid;
        const v1 = 1 - p.row / grid;
        const v0 = 1 - (p.row + 1) / grid;

        const uv = planeGeo.attributes.uv;
        uv.setXY(0, u0, v1);
        uv.setXY(1, u1, v1);
        uv.setXY(2, u0, v0);
        uv.setXY(3, u1, v0);
        uv.needsUpdate = true;

        const photoQuad = new THREE.Mesh(planeGeo, this.atlasMaterials[p.atlas]);
        photoQuad.position.z = 0.011;
        photoQuad.userData.photoIndex = idx;
        card.add(photoQuad);

        const photoBack = new THREE.Mesh(planeGeo, this.atlasMaterials[p.atlas]);
        photoBack.position.z = -0.011;
        photoBack.rotation.y = Math.PI;
        photoBack.userData.photoIndex = idx;
        card.add(photoBack);

        // Area-uniform Fibonacci conical spiral aligned with scalloped tree surface
        const t = idx / Math.max(totalPhotos - 1, 1);
        const u = Math.sqrt(1 - t * 0.87);
        const py = 3.05 + (1 - u) * 6.0;
        const pr = coneRadiusAt(py) + 0.26;
        const angle = idx * 2.3999632;

        card.position.set(Math.cos(angle) * pr, py, Math.sin(angle) * pr);
        card.lookAt(Math.cos(angle) * (pr + 4), py + 2.1, Math.sin(angle) * (pr + 4));

        card.userData = { photoIndex: idx, baseScale: 1 };
        this.centerTreeGroup.add(card);
        this.photoMeshes.push(card);
        this.photoPickables.push(photoQuad, photoBack);
      });

      // -------- Hang Paper Wish Notes Onto the Christmas Tree --------
      const wishes = window.CHRISTMAS_WISHES || ["Anh yêu em"];
      const wishFrameGeo = new THREE.BoxGeometry(0.94, 0.63, 0.024);
      const wishFaceGeo = new THREE.PlaneGeometry(0.9, 0.59);
      const stringGeo = new THREE.CylinderGeometry(0.011, 0.011, 0.22, 6);
      const wishBackMat = new THREE.MeshStandardMaterial({ color: 0xf6e5bf, roughness: 0.65 });
      this.wishPickables = [];

      wishes.forEach((wishText, idx) => {
        const noteGrp = new THREE.Group();
        const tex = this.createWishPaperTexture(wishText, idx);
        const faceMat = new THREE.MeshStandardMaterial({
          map: tex,
          roughness: 0.4,
          emissive: 0x5c3a12,
          emissiveIntensity: 0.22
        });

        const backing = new THREE.Mesh(wishFrameGeo, wishBackMat);
        noteGrp.add(backing);

        const front = new THREE.Mesh(wishFaceGeo, faceMat);
        front.position.z = 0.014;
        front.userData.wishIndex = idx;
        noteGrp.add(front);

        const back = new THREE.Mesh(wishFaceGeo, faceMat);
        back.position.z = -0.014;
        back.rotation.y = Math.PI;
        back.userData.wishIndex = idx;
        noteGrp.add(back);

        const hanger = new THREE.Mesh(stringGeo, garlandMat);
        hanger.position.y = 0.37;
        noteGrp.add(hanger);

        const wt = idx / Math.max(wishes.length - 1, 1);
        const wu = Math.sqrt(1 - wt * 0.78);
        const wy = idx === 0 ? 5.3 : 3.35 + (1 - wu) * 4.95;
        const wr = coneRadiusAt(wy) + 0.52;
        const wAngle = idx === 0 ? Math.PI / 2 : Math.PI / 2 + idx * 2.3999632 + 0.45;

        noteGrp.position.set(Math.cos(wAngle) * wr, wy, Math.sin(wAngle) * wr);
        noteGrp.lookAt(Math.cos(wAngle) * (wr + 5), wy + 1.35, Math.sin(wAngle) * (wr + 5));

        noteGrp.userData = {
          wishIndex: idx,
          baseRotZ: noteGrp.rotation.z,
          phase: idx * 0.85
        };

        this.centerTreeGroup.add(noteGrp);
        this.wishMeshes.push(noteGrp);
        this.wishPickables.push(front, back);
      });
    }

    // ---------- Confetti / Magic Sparkle Bursts ----------
    spawnBurst(origin, count, colors, speedScale = 1) {
      const actualCount = this.isMobileDevice ? Math.max(24, Math.round(count * 0.65)) : count;
      const geo = new THREE.PlaneGeometry(0.16, 0.16);
      for (let i = 0; i < actualCount; i++) {
        const col = colors[i % colors.length];
        const mat = new THREE.MeshBasicMaterial({
          color: col,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 1
        });
        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.copy(origin);
        const theta = Math.random() * Math.PI * 2;
        const spd = (2.4 + Math.random() * 5.2) * speedScale;
        const vy = (3.0 + Math.random() * 6.5) * speedScale;

        mesh.userData = {
          vel: new THREE.Vector3(Math.cos(theta) * spd, vy, Math.sin(theta) * spd),
          rotVel: new THREE.Vector3(
            (Math.random() - 0.5) * 10,
            (Math.random() - 0.5) * 10,
            (Math.random() - 0.5) * 10
          ),
          life: 0,
          maxLife: 1.4 + Math.random() * 1.4
        };
        this.scene.add(mesh);
        this.burstParticles.push(mesh);
      }
    }

    // ---------- Blind-Bag Stage Logic ----------
    advanceStage() {
      if (this.stage >= this.maxStages) return false;
      this.stage += 1;

      if (this.stage === 1) {
        // Untie bow
        this.boxShake = 0.65;
        this.boxSquash = 0.25;
        this.spawnBurst(new THREE.Vector3(0, 3.3, 0), 45, [0xfde047, 0xf59e0b, 0xffffff], 0.75);
      } else if (this.stage === 2) {
        // Peel side ribbons
        this.boxShake = 0.85;
        this.boxSquash = 0.32;
        this.spawnBurst(new THREE.Vector3(0, 2.2, 0), 65, [0xfde047, 0xef4444, 0xffffff], 0.85);
      } else if (this.stage === 3) {
        // Crack lid ajar
        this.boxShake = 1.0;
        this.boxSquash = 0.38;
        this.lidCrackTarget = 0.16;
        this.spawnBurst(new THREE.Vector3(0, 2.9, 0), 80, [0xfef08a, 0xf59e0b, 0x38bdf8], 0.95);
      } else if (this.stage === 4) {
        // Heavy rattle right before explosion
        this.boxShake = 1.35;
        this.boxSquash = 0.45;
        this.lidCrackTarget = 0.34;
        this.spawnBurst(new THREE.Vector3(0, 3.0, 0), 110, [0xfde047, 0xef4444, 0x22c55e, 0xffffff], 1.1);
      } else if (this.stage === 5) {
        // GRAND BLIND-BAG UNBOXING -> CHRISTMAS TREE RISES WITH PHOTOS & WISHES!
        this.boxShake = 0.9;
        this.boxSquash = 0.55;
        this.openProgress = 0.001;
        this.cameraRevealTimer = 1.8;
        if (this.centerTreeGroup) {
          this.centerTreeGroup.visible = true;
          this.centerTreeGroup.scale.setScalar(0.02);
        }
        this.spawnBurst(
          new THREE.Vector3(0, 3.0, 0),
          280,
          [0xfde047, 0xef4444, 0x22c55e, 0xf472b6, 0x38bdf8, 0xffffff],
          1.45
        );
      }

      if (this.cb.onStageChange) {
        this.cb.onStageChange(this.stage, this.maxStages);
      }
      return true;
    }

    resetBox() {
      this.stage = 0;
      this.openProgress = 0;
      this.bowProgress = 0;
      this.ribbonProgress = 0;
      this.lidCrackTarget = 0;
      this.lidCrackCurrent = 0;
      this.cameraRevealTimer = 0;
      this.boxShake = 0.3;
      this.boxSquash = 0.15;

      this.bowGroup.visible = true;
      this.bowGroup.position.set(0, 0.5, 0);
      this.bowGroup.rotation.set(0, 0, 0);
      this.bowGroup.scale.setScalar(1);

      this.sideRibbons.forEach((r) => {
        r.visible = true;
        r.position.copy(r.userData.basePos);
        r.rotation.set(0, 0, 0);
        r.scale.setScalar(1);
      });

      this.lidPivot.rotation.set(0, 0, 0);
      this.lidPivot.position.set(0, 2.75, -1.6);

      if (this.centerTreeGroup) {
        this.centerTreeGroup.visible = false;
        this.centerTreeGroup.scale.setScalar(0.01);
        this.centerTreeGroup.position.y = -0.8;
        this.centerTreeGroup.rotation.y = 0;
      }

      this.applyResponsiveCamera(true);

      if (this.cb.onStageChange) {
        this.cb.onStageChange(this.stage, this.maxStages);
      }
    }

    setSnowMode(mode) {
      this.snowMode = mode;
      if (this.snowPoints) {
        this.snowPoints.visible = mode !== "off";
        this.snowPoints.material.opacity = mode === "heavy" ? 0.9 : 0.45;
      }
    }

    // ---------- Input & Raycasting (Double-Click / Tap / Hover) ----------
    updatePointerFromEvent(e) {
      const rect = this.canvas.getBoundingClientRect();
      this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    }

    raycastBox() {
      this.raycaster.setFromCamera(this.pointer, this.camera);
      return this.raycaster.intersectObjects(this.giftHitTargets, true).length > 0;
    }

    raycastOpenedItems() {
      this.raycaster.setFromCamera(this.pointer, this.camera);
      // 1. Check hanging paper wish notes on the Christmas tree first
      if (this.wishPickables && this.wishPickables.length > 0) {
        const wishHits = this.raycaster.intersectObjects(this.wishPickables, false);
        if (wishHits.length > 0) {
          return { type: "wish", index: wishHits[0].object.userData.wishIndex };
        }
      }
      // 2. Check the 238 photos attached on the Christmas tree
      if (this.photoPickables && this.photoPickables.length > 0) {
        const photoHits = this.raycaster.intersectObjects(this.photoPickables, false);
        if (photoHits.length > 0) {
          return { type: "photo", index: photoHits[0].object.userData.photoIndex };
        }
      }
      return null;
    }

    handleDoubleInteraction(e) {
      const now = performance.now();
      if (now - this.lastDoubleFireTime < 150) return; // deduplicate native dblclick + custom double-tap
      this.updatePointerFromEvent(e);

      if (this.stage < this.maxStages) {
        if (this.raycastBox()) {
          this.lastDoubleFireTime = now;
          this.lastTapTime = 0;
          this.advanceStage();
        }
      }
    }

    bindEvents() {
      this.canvas.addEventListener("pointerdown", (e) => {
        this.pointerDownPos = { x: e.clientX, y: e.clientY, time: performance.now() };
      });

      this.canvas.addEventListener("pointermove", (e) => {
        if (e.pointerType === "touch") return;
        this.updatePointerFromEvent(e);
        this.raycaster.setFromCamera(this.pointer, this.camera);

        if (this.stage < this.maxStages) {
          this.hoveredBox = this.raycastBox();
          this.hoveredCard = null;
          this.hoveredWish = null;
          this.canvas.classList.toggle("hovering-interactive", this.hoveredBox);
        } else {
          const hit = this.raycastOpenedItems();
          this.hoveredWish = hit && hit.type === "wish" ? this.wishMeshes[hit.index] : null;
          this.hoveredCard = hit && hit.type === "photo" ? this.photoMeshes[hit.index] : null;
          this.canvas.classList.toggle("hovering-interactive", Boolean(hit));
        }
      });

      this.canvas.addEventListener("pointerup", (e) => {
        if (!this.pointerDownPos) return;
        const dist = Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y);
        const elapsed = performance.now() - this.pointerDownPos.time;
        this.pointerDownPos = null;
        const isTouch = e.pointerType === "touch";
        const maxDrift = isTouch ? 24 : 10;
        const maxElapsed = isTouch ? 550 : 400;
        if (dist > maxDrift || elapsed > maxElapsed) return; // was an orbit drag

        this.updatePointerFromEvent(e);

        if (this.stage < this.maxStages) {
          if (this.raycastBox()) {
            const now = performance.now();
            const doubleWindow = isTouch ? 540 : 440;
            const nearPrevTap =
              !this.lastTapScreenPos ||
              Math.hypot(e.clientX - this.lastTapScreenPos.x, e.clientY - this.lastTapScreenPos.y) < 75;
            if (now - this.lastTapTime <= doubleWindow && nearPrevTap && now - this.lastDoubleFireTime > 150) {
              // Fast double-tap / double-click completed!
              this.lastDoubleFireTime = now;
              this.lastTapTime = 0;
              this.lastTapScreenPos = null;
              this.advanceStage();
            } else {
              // First tap pulse hint
              this.lastTapTime = now;
              this.lastTapScreenPos = { x: e.clientX, y: e.clientY };
              this.boxSquash = Math.max(this.boxSquash, 0.16);
              this.boxShake = Math.max(this.boxShake, 0.2);
              if (this.cb.onFirstTapBox) this.cb.onFirstTapBox(this.stage);
            }
          }
        } else {
          // Box already open -> check clicks on hanging wish papers or 238 photos on the tree
          const hit = this.raycastOpenedItems();
          if (hit) {
            if (hit.type === "wish" && this.cb.onWishClick) {
              this.cb.onWishClick(hit.index);
            } else if (hit.type === "photo" && this.cb.onPhotoClick) {
              this.cb.onPhotoClick(hit.index);
            }
          }
        }
      });

      // Native dblclick fallback (guarantees standard mouse double-click always works)
      this.canvas.addEventListener("dblclick", (e) => {
        this.handleDoubleInteraction(e);
      });

      window.addEventListener("resize", () => {
        const w = window.innerWidth;
        const h = Math.max(window.innerHeight, 1);
        this.applyResponsiveCamera(false);
        this.renderer.setSize(w, h);
        this.renderer.setPixelRatio(
          Math.min(window.devicePixelRatio || 1, this.isMobileDevice ? 1.75 : 2)
        );
      });
    }

    // ---------- Main Animation Loop ----------
    animate() {
      requestAnimationFrame(() => this.animate());

      const dt = Math.min(this.clock.getDelta(), 0.05);
      const t = this.clock.elapsedTime;

      this.controls.update();

      // 1. Twinkling tree ornaments & starfield
      if (this.stars) {
        this.stars.rotation.y = t * 0.008;
      }
      for (let i = 0; i < this.ornamentGlows.length; i++) {
        const o = this.ornamentGlows[i];
        o.mat.emissiveIntensity = 0.35 + 0.45 * Math.sin(t * 2.6 + o.phase);
      }

      // 2. Falling 3D Snowflakes
      if (this.snowPoints && this.snowMode !== "off") {
        const pos = this.snowPoints.geometry.attributes.position;
        const speedMul = this.snowMode === "heavy" ? 1.0 : 0.65;
        for (let i = 0; i < pos.count; i++) {
          let y = pos.getY(i) - this.snowSpeeds[i] * speedMul * dt;
          let x = pos.getX(i) + Math.sin(t * 0.9 + this.snowPhases[i]) * 0.45 * dt;
          let z = pos.getZ(i) + Math.cos(t * 0.7 + this.snowPhases[i]) * 0.35 * dt;
          if (y < 0.05) {
            y = 21 + Math.random() * 2;
            x = (Math.random() - 0.5) * 36;
            z = (Math.random() - 0.5) * 36;
          }
          pos.setXYZ(i, x, y, z);
        }
        pos.needsUpdate = true;
      }

      // 3. Gift Box Shake, Squash, Bow & Ribbon Animations
      if (this.boxShake > 0.001) {
        this.giftBodyAnchor.rotation.z = Math.sin(t * 48) * 0.09 * this.boxShake;
        this.giftBodyAnchor.rotation.x = Math.cos(t * 42) * 0.07 * this.boxShake;
        this.boxShake = Math.max(0, this.boxShake - dt * 1.9);
      } else if (this.stage < this.maxStages) {
        // Gentle anticipation wobble as stages climb
        const idleAmp = this.stage === 0 ? 0.012 : 0.015 * this.stage;
        this.giftBodyAnchor.rotation.z = Math.sin(t * (2.5 + this.stage * 1.5)) * idleAmp;
        this.giftBodyAnchor.rotation.x = 0;
      } else {
        this.giftBodyAnchor.rotation.set(0, 0, 0);
      }

      if (this.boxSquash > 0.001) {
        const s = 1 + Math.sin(t * 28) * 0.08 * this.boxSquash;
        const sy = 1 - Math.sin(t * 28) * 0.1 * this.boxSquash;
        this.giftBodyAnchor.scale.set(s, sy, s);
        this.boxSquash = Math.max(0, this.boxSquash - dt * 2.2);
      } else {
        const hoverScale = this.hoveredBox && this.stage < this.maxStages ? 1.03 : 1.0;
        this.giftBodyAnchor.scale.lerp(new THREE.Vector3(hoverScale, hoverScale, hoverScale), 0.12);
      }

      // Bow fly-off after Stage 1
      if (this.stage >= 1 && this.bowProgress < 1) {
        this.bowProgress = Math.min(1, this.bowProgress + dt * 1.45);
        const p = this.bowProgress;
        this.bowGroup.position.y = 0.5 + p * 3.2;
        this.bowGroup.rotation.y = p * 6.5;
        this.bowGroup.rotation.z = p * 0.9;
        this.bowGroup.scale.setScalar(Math.max(0.001, 1 - p));
        if (p >= 1) this.bowGroup.visible = false;
      }

      // Side ribbons peel away after Stage 2
      if (this.stage >= 2 && this.ribbonProgress < 1) {
        this.ribbonProgress = Math.min(1, this.ribbonProgress + dt * 1.6);
        const p = this.ribbonProgress;
        this.sideRibbons.forEach((r) => {
          r.position.copy(r.userData.basePos).addScaledVector(r.userData.peelDir, p * 1.8);
          r.position.y -= p * 0.9;
          r.scale.setScalar(Math.max(0.001, 1 - p));
          if (p >= 1) r.visible = false;
        });
      }

      // Lid opening / cracking progression
      if (this.stage < 5) {
        this.lidCrackCurrent += (this.lidCrackTarget - this.lidCrackCurrent) * 0.14;
        const rattle = this.stage >= 3 ? Math.abs(Math.sin(t * 14)) * 0.06 * (this.stage - 2) : 0;
        this.lidPivot.rotation.x = -(this.lidCrackCurrent + rattle);
        this.lidPivot.position.y = 2.75 + this.lidCrackCurrent * 0.55;
      } else {
        // Stage 5: Lid swings wide open behind box!
        this.openProgress = Math.min(1, this.openProgress + dt * 1.35);
        const ease = 1 - Math.pow(1 - this.openProgress, 3);
        this.lidPivot.rotation.x = -ease * 2.05;
        this.lidPivot.position.y = 2.75 + Math.sin(ease * Math.PI) * 0.65;
      }

      // Inner Golden Glow Light intensity
      const targetGlow = [0, 0.7, 1.8, 3.8, 6.2, 4.6][this.stage] || 0;
      this.innerGlowLight.intensity += (targetGlow - this.innerGlowLight.intensity) * 0.1;

      // 4. Emerging 3D Christmas Tree, 238 Attached Photos & Hanging Wish Papers
      if (this.stage === 5 && this.centerTreeGroup) {
        const treeEase = 1 - Math.pow(1 - this.openProgress, 3);
        const s = Math.max(0.01, treeEase);
        this.centerTreeGroup.scale.setScalar(s);
        this.centerTreeGroup.position.y = (1 - treeEase) * -0.8;
        this.centerTreeGroup.rotation.y += dt * 0.1;

        if (this.treeStar) {
          this.treeStar.rotation.y = t * 0.9;
        }
        if (this.starHaloSprite) {
          const haloScale = 2.6 + 0.45 * Math.sin(t * 2.8);
          this.starHaloSprite.scale.set(haloScale, haloScale, 1);
        }

        if (this.treeMagicDust) {
          const dp = this.treeMagicDust.geometry.attributes.position;
          const ds = this.treeMagicDust.userData.speeds;
          for (let i = 0; i < dp.count; i++) {
            let y = dp.getY(i) + ds[i] * dt;
            if (y > 10.1) y = 2.7;
            dp.setY(i, y);
          }
          dp.needsUpdate = true;
        }

        for (let i = 0; i < this.treeFairyLights.length; i++) {
          const fl = this.treeFairyLights[i];
          fl.mat.emissiveIntensity = 0.55 + 0.75 * Math.sin(t * 3.4 + fl.phase);
        }

        for (let i = 0; i < this.photoMeshes.length; i++) {
          const card = this.photoMeshes[i];
          const targetS = this.hoveredCard === card ? 1.32 : 1.0;
          card.scale.lerp(new THREE.Vector3(targetS, targetS, targetS), 0.18);
        }

        for (let i = 0; i < this.wishMeshes.length; i++) {
          const note = this.wishMeshes[i];
          const ud = note.userData;
          note.rotation.z = ud.baseRotZ + Math.sin(t * 2.1 + ud.phase) * 0.055;
          const targetS = this.hoveredWish === note ? 1.26 : 1.0;
          note.scale.lerp(new THREE.Vector3(targetS, targetS, targetS), 0.18);
        }

        // Smooth one-shot camera framing pullback so the full Christmas tree & box fit nicely
        if (this.cameraRevealTimer > 0) {
          this.cameraRevealTimer = Math.max(0, this.cameraRevealTimer - dt);
          const targetY = this.isPortrait ? 4.3 : 4.7;
          const idealDist = this.isPortrait ? 23.8 : 18.2;
          this.controls.target.lerp(new THREE.Vector3(0, targetY, 0), dt * 2.2);
          const curDist = this.camera.position.distanceTo(this.controls.target);
          if (curDist < idealDist) {
            const dir = this.camera.position.clone().sub(this.controls.target).normalize();
            this.camera.position.addScaledVector(dir, dt * (this.isPortrait ? 5.6 : 4.5));
          }
        }
      }

      // 6. Update Confetti / Sparkle Burst Particles
      for (let i = this.burstParticles.length - 1; i >= 0; i--) {
        const p = this.burstParticles[i];
        const ud = p.userData;
        ud.life += dt;
        if (ud.life >= ud.maxLife) {
          this.scene.remove(p);
          p.material.dispose();
          this.burstParticles.splice(i, 1);
          continue;
        }
        ud.vel.y -= 7.2 * dt; // gravity
        ud.vel.multiplyScalar(0.985); // air drag
        p.position.addScaledVector(ud.vel, dt);
        p.rotation.x += ud.rotVel.x * dt;
        p.rotation.y += ud.rotVel.y * dt;
        p.rotation.z += ud.rotVel.z * dt;
        p.material.opacity = Math.max(0, 1 - ud.life / ud.maxLife);
      }

      this.renderer.render(this.scene, this.camera);
    }
  }

  window.ChristmasScene = ChristmasScene;
})();
