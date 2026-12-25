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
      this.hoveredLetter = false;
      this.hoveredBox = false;
      this.photoMeshes = [];
      this.atlasTextures = [];
      this.burstParticles = [];
      this.ornamentGlows = [];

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
      this.buildPhotoSpiral();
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

    createLetterCardTexture() {
      const c = document.createElement("canvas");
      c.width = 512;
      c.height = 680;
      const ctx = c.getContext("2d");

      const grad = ctx.createLinearGradient(0, 0, 512, 680);
      grad.addColorStop(0, "#fffaf0");
      grad.addColorStop(1, "#f6e7c8");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 512, 680);

      ctx.strokeStyle = "#b88424";
      ctx.lineWidth = 8;
      ctx.strokeRect(20, 20, 472, 640);
      ctx.strokeStyle = "rgba(184, 132, 36, 0.4)";
      ctx.lineWidth = 2;
      ctx.strokeRect(32, 32, 448, 616);

      // Red wax seal circle
      ctx.fillStyle = "#b91c1c";
      ctx.beginPath();
      ctx.arc(256, 118, 42, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#fde68a";
      ctx.font = "40px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("🎄", 256, 132);

      ctx.fillStyle = "#991b1b";
      ctx.font = "italic bold 38px Georgia, serif";
      ctx.fillText("Chúc Em Giáng Sinh", 256, 230);
      ctx.fillText("Vui Vẻ!", 256, 282);

      ctx.strokeStyle = "#d97706";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(116, 322);
      ctx.lineTo(396, 322);
      ctx.stroke();

      ctx.fillStyle = "#991b1b";
      ctx.font = "bold 30px Georgia, serif";
      ctx.fillText("Anh yêu em ❤️", 256, 382);

      ctx.fillStyle = "#4b2e1b";
      ctx.font = "24px Georgia, serif";
      ctx.fillText("238 khoảnh khắc", 256, 434);
      ctx.fillText("đáng nhớ bên nhau", 256, 472);

      ctx.fillStyle = "#b91c1c";
      ctx.font = "bold 26px sans-serif";
      ctx.fillText("💌 Chạm để đọc thư 💌", 256, 575);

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

    // ---------- Stylized 3D Christmas Trees ----------
    buildChristmasTrees() {
      const treeSpecs = [
        { x: -7.5, z: -5.8, s: 1.25 },
        { x: -4.8, z: -8.2, s: 0.95 },
        { x: 0.4, z: -9.5, s: 1.4 },
        { x: 5.2, z: -8.0, s: 1.05 },
        { x: 7.8, z: -5.4, s: 1.3 },
        { x: -9.8, z: 0.5, s: 0.9 },
        { x: 9.6, z: 1.2, s: 0.95 }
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

      // -------- 3D Greeting Paper Inside Box --------
      this.letterGroup = new THREE.Group();
      this.letterGroup.position.set(0, 1.15, 0);
      this.letterGroup.rotation.order = "YXZ";
      this.letterGroup.rotation.x = -Math.PI / 2.4;
      this.giftBodyAnchor.add(this.letterGroup);

      const letterTex = this.createLetterCardTexture();
      const letterBackMat = new THREE.MeshStandardMaterial({ color: 0xf6e7c8, roughness: 0.65 });
      const letterFrontMat = new THREE.MeshStandardMaterial({
        map: letterTex,
        roughness: 0.45,
        emissive: 0x3f2a0d,
        emissiveIntensity: 0.15
      });

      const letterMesh = new THREE.Mesh(new THREE.BoxGeometry(1.32, 1.75, 0.045), [
        letterBackMat,
        letterBackMat,
        letterBackMat,
        letterBackMat,
        letterFrontMat,
        letterFrontMat
      ]);
      letterMesh.castShadow = true;
      this.letterGroup.add(letterMesh);
      this.letterMesh = letterMesh;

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

    // ---------- 238 Real Photos in a 3D Spiral Vortex ----------
    buildPhotoSpiral() {
      this.photoSpiralGroup = new THREE.Group();
      this.scene.add(this.photoSpiralGroup);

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

      const backMat = new THREE.MeshStandardMaterial({
        color: 0xf6eedb,
        roughness: 0.6
      });
      const cardFrameGeo = new THREE.BoxGeometry(0.92, 0.96, 0.022);
      const total = photos.length;

      photos.forEach((p, idx) => {
        const card = new THREE.Group();

        // Backing frame
        const frame = new THREE.Mesh(cardFrameGeo, backMat);
        card.add(frame);

        // Front photo quad mapped to exact UV tile in atlas
        const planeGeo = new THREE.PlaneGeometry(0.84, 0.84);
        const u0 = p.col / grid;
        const u1 = (p.col + 1) / grid;
        const v1 = 1 - p.row / grid;
        const v0 = 1 - (p.row + 1) / grid;

        const uv = planeGeo.attributes.uv;
        // PlaneGeometry vertices order: top-left, top-right, bottom-left, bottom-right
        uv.setXY(0, u0, v1);
        uv.setXY(1, u1, v1);
        uv.setXY(2, u0, v0);
        uv.setXY(3, u1, v0);
        uv.needsUpdate = true;

        const photoQuad = new THREE.Mesh(planeGeo, this.atlasMaterials[p.atlas]);
        photoQuad.position.z = 0.013;
        photoQuad.userData.photoIndex = idx;
        card.add(photoQuad);

        // Mirror photo quad on back too so orbiting behind looks great
        const photoBack = new THREE.Mesh(planeGeo, this.atlasMaterials[p.atlas]);
        photoBack.position.z = -0.013;
        photoBack.rotation.y = Math.PI;
        photoBack.userData.photoIndex = idx;
        card.add(photoBack);

        // Target spiral position emerging up & out from open box
        const t = idx / Math.max(total - 1, 1);
        const turns = 7.5;
        const angle = idx * 0.56 + turns * Math.PI * 2 * t * 0.12;
        const radius = 3.1 + Math.sin(t * Math.PI) * 4.4 + (idx % 5) * 0.42;
        const height = 1.65 + t * 7.8 + ((idx % 7) - 3) * 0.16;

        card.userData = {
          photoIndex: idx,
          targetPos: new THREE.Vector3(
            Math.cos(angle) * radius,
            height,
            Math.sin(angle) * radius
          ),
          baseAngle: angle,
          radius,
          height,
          floatPhase: idx * 0.41,
          delay: t * 0.48
        };

        card.position.set(0, 2.0, 0);
        card.scale.setScalar(0.001);
        card.visible = false;

        this.photoSpiralGroup.add(card);
        this.photoMeshes.push(card);
        this.photoPickables = this.photoPickables || [];
        this.photoPickables.push(photoQuad, photoBack);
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
        // GRAND BLIND-BAG UNBOXING!
        this.boxShake = 0.9;
        this.boxSquash = 0.55;
        this.openProgress = 0.001;
        this.cameraRevealTimer = 1.6;
        this.photoMeshes.forEach((m) => (m.visible = true));
        this.spawnBurst(
          new THREE.Vector3(0, 2.9, 0),
          260,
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

      this.letterGroup.position.set(0, 1.15, 0);
      this.letterGroup.rotation.set(-Math.PI / 2.4, 0, 0);
      this.letterGroup.scale.setScalar(1);

      this.photoMeshes.forEach((card) => {
        card.visible = false;
        card.position.set(0, 2.0, 0);
        card.scale.setScalar(0.001);
      });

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
      // 1. Check 3D Christmas letter card first
      const letterHits = this.raycaster.intersectObject(this.letterMesh, true);
      if (letterHits.length > 0) {
        return { type: "letter" };
      }
      // 2. Check floating 238 photo cards
      if (this.photoPickables) {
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
          this.hoveredLetter = false;
          this.canvas.classList.toggle("hovering-interactive", this.hoveredBox);
        } else {
          const hit = this.raycastOpenedItems();
          this.hoveredLetter = hit && hit.type === "letter";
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
          // Box already open -> check clicks on 3D letter or any of the 238 floating photos!
          const hit = this.raycastOpenedItems();
          if (hit) {
            if (hit.type === "letter" && this.cb.onLetterClick) {
              this.cb.onLetterClick();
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

      // 4. 3D Greeting Paper floats up after Stage 5
      if (this.stage === 5) {
        const ease = 1 - Math.pow(1 - this.openProgress, 3);
        const floatY = 1.15 + ease * 2.55 + Math.sin(t * 2.1) * 0.14;
        this.letterGroup.position.y = floatY;
        // Tilt upright and gently face the viewer's azimuth angle
        const camAzimuth = Math.atan2(this.camera.position.x, this.camera.position.z);
        this.letterGroup.rotation.x = -Math.PI / 2.4 + ease * (Math.PI / 2.4 - 0.1);
        this.letterGroup.rotation.y = camAzimuth * ease + Math.sin(t * 0.9) * 0.12;
        const lScale = this.hoveredLetter ? 1.12 : 1.0;
        this.letterGroup.scale.lerp(new THREE.Vector3(lScale, lScale, lScale), 0.15);

        // Smooth one-shot camera framing pullback so the full 238-photo vortex is visible
        if (this.cameraRevealTimer > 0) {
          this.cameraRevealTimer = Math.max(0, this.cameraRevealTimer - dt);
          const targetY = this.isPortrait ? 3.1 : 3.3;
          const idealDist = this.isPortrait ? 21.5 : 16.5;
          this.controls.target.lerp(new THREE.Vector3(0, targetY, 0), dt * 2.2);
          const curDist = this.camera.position.distanceTo(this.controls.target);
          if (curDist < idealDist) {
            const dir = this.camera.position.clone().sub(this.controls.target).normalize();
            this.camera.position.addScaledVector(dir, dt * (this.isPortrait ? 5.2 : 4.2));
          }
        }
      }

      // 5. 238 Photos Spiral Vortex Emergence & Orbit
      if (this.stage === 5) {
        this.photoSpiralGroup.rotation.y = t * 0.095;
        for (let i = 0; i < this.photoMeshes.length; i++) {
          const card = this.photoMeshes[i];
          const ud = card.userData;
          const localP = Math.max(0, Math.min(1, (this.openProgress - ud.delay * 0.65) / 0.55));
          const ease = 1 - Math.pow(1 - localP, 3);

          const bob = Math.sin(t * 1.4 + ud.floatPhase) * 0.14 * ease;
          card.position.set(
            ud.targetPos.x * ease,
            2.0 + (ud.targetPos.y - 2.0) * ease + bob,
            ud.targetPos.z * ease
          );

          const isHover = this.hoveredCard === card;
          const targetS = (isHover ? 1.32 : 1.0) * ease;
          card.scale.setScalar(Math.max(0.001, targetS));

          // Face outward from center with slight tilt
          card.lookAt(card.position.x * 2, card.position.y + 0.3, card.position.z * 2);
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
