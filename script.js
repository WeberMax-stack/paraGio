
    const ANTONIO_HEIGHT_CM = 180;
    const ANTONIO_COLOR = 0x3b5bdb;
    const JULYA_COLOR = 0xe05780;

    let julyaHeightCm = 162;
    let targetJulyaScale = julyaHeightCm / ANTONIO_HEIGHT_CM;
    let currentJulyaScale = targetJulyaScale;

    // Máquina de estados da sequência de abraço:
    // 'idle' -> só Julya centralizada
    // 'enter' -> Antônio entra pela esquerda até ficar lado a lado
    // 'turn' -> os dois se viram um para o outro
    // 'hug' -> aproximam e levantam os braços articulados em abraço contínuo
    let sceneState = 'idle';
    let stateTime = 0;
    let latestMessage = '';

    /* =====================================================================
       FUNÇÕES UTILITÁRIAS
       ===================================================================== */
    function formatMeters(cm) {
      return `${(cm / 100).toFixed(2).replace('.', ',')} m`;
    }

    let toastTimer = null;
    function showToast(text) {
      const toast = document.getElementById('toast');
      toast.textContent = text;
      toast.classList.remove('opacity-0', 'translate-y-3');
      toast.classList.add('opacity-100', 'translate-y-0');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => {
        toast.classList.remove('opacity-100', 'translate-y-0');
        toast.classList.add('opacity-0', 'translate-y-3');
      }, 2400);
    }

    function copyToClipboard(text) {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      try {
        document.execCommand('copy');
        showToast('Mensagem copiada! Só mandar pra Giovanna 💌');
      } catch (e) {
        showToast('Não foi possível copiar automaticamente.');
      }
      document.body.removeChild(ta);
    }

    function lerp(a, b, t) {
      return a + (b - a) * t;
    }

    function easeOutCubic(t) {
      return 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3);
    }

    function buildFlirtData(jCm) {
      const diff = ANTONIO_HEIGHT_CM - jCm;
      const absDiff = Math.abs(diff);

      if (absDiff <= 3) {
        return {
          diffTitle: absDiff === 0 ? 'Exatamente a mesma altura!' : `${absDiff} cm de diferença`,
          badge: 'Olhos nos olhos',
          refText: `Com apenas <strong>${absDiff} cm</strong> de diferença, <strong>Giovanna</strong> (${formatMeters(jCm)}) e eu (1,80 m) ficamos literalmente olhos nos olhos!`,
          message: `Giovanna,  fiz a simulação em 3D e deu ${absDiff} cm de diferença. A gente fica olhos nos olhos.`
        };
      }

      if (diff > 0) {
        if (absDiff <= 10) {
          return {
            diffTitle: `${absDiff} cm de diferença`,
            badge: 'Altura dos olhos',
            refText: `Com <strong>${absDiff} cm</strong> de diferença, o topo da cabeça da <strong>Giovanna</strong> (${formatMeters(jCm)}) fica bem na altura dos meus olhos (1,80 m).`,
            message: `Giovanna, Fiz as contas em 3D: são só ${absDiff} cm de diferença! A altura exata pra um abraço.`
          };
        }
        if (absDiff <= 18) {
          return {
            diffTitle: `${absDiff} cm de diferença`,
            badge: 'Altura do queixo',
            refText: `A cabeça da <strong>Giovanna</strong> (${formatMeters(jCm)}) fica aproximadamente na altura do queixo de <strong>Max</strong> (1,80 m) e é dorama é?`,
            message: `Giovanna, deu ${absDiff} cm de diferença entre você e eu: a altura perfeita pra encaixar no meu queixo durante esse abraço.`
          };
        }
        if (absDiff <= 28) {
          return {
            diffTitle: `${absDiff} cm de diferença`,
            badge: 'Altura do ombro',
            refText: `Com <strong>${absDiff} cm</strong> de diferença, a <strong>Giovanna</strong> (${formatMeters(jCm)}) apoia a cabeça exatamente no meu ombro (1,80 m).`,
            message: `Giovanna, ${absDiff} cm de diferença é a medida oficial pra você apoiar a cabeça no meu ombro.`
          };
        }
        return {
          diffTitle: `${absDiff} cm de diferença`,
          badge: 'Um pouco mais baixa',
          refText: `Com <strong>${absDiff} cm</strong> de diferença, a <strong>Giovanna</strong> (${formatMeters(jCm)}) fica perto do peito de <strong>Max</strong> (1,80 m) — abraço quentinho!`,
          message: `Giovanna, ${absDiff} cm de diferença! A altura perfeita pra um abraço protetor.`
        };
      } else {
        if (absDiff <= 12) {
          return {
            diffTitle: `${absDiff} cm de diferença`,
            badge: 'Você é um pouco mais alta',
            refText: `<strong>Giovanna</strong> (${formatMeters(jCm)}) é <strong>${absDiff} cm</strong> mais alta que <strong>eu</strong> (1,80 m) — perdi par`,
            message: `Giovanna, você ficou ${absDiff} cm mais alta que eu na simulação 3D — Sou eu quem vai ter que olhar para cima.`
          };
        }
        return {
          diffTitle: `${absDiff} cm de diferença`,
          badge: 'Bem mais alta',
          refText: `<strong>Giovanna</strong> (${formatMeters(jCm)}) é <strong>${absDiff} cm</strong> mais alta que <strong>eu</strong> (1,80 m).`,
          message: `Giovanna,  deu ${absDiff} cm de diferença. Devo estar abraçando uma russa`
        };
      }
    }

    /* =====================================================================
       CENA THREE.JS + ORBITCONTROLS (CÉU ROSA PASTEL)
       ===================================================================== */
    const container = document.getElementById('canvas-container');
    const scene = new THREE.Scene();
    scene.fog = new THREE.Fog(0xffeaf2, 7.5, 16);

    const camera = new THREE.PerspectiveCamera(
      38,
      container.clientWidth / Math.max(container.clientHeight, 1),
      0.1,
      50
    );
   // Afasta a câmera e sobe um pouco a altura da visão
   camera.position.set(0, 8.1, 4.8);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.enablePan = false;
    controls.minDistance = 1.9;
    controls.maxDistance = 6.2;
    controls.minPolarAngle = 0.3;
    controls.maxPolarAngle = Math.PI / 2 - 0.04;
    // Iluminação suave: ambiente + hemisférica + direcional quente + rim light rosada
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.35);
    scene.add(ambientLight);

    const hemiLight = new THREE.HemisphereLight(0xfff4f8, 0xf3c6d9, 0.85);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff7ed, 0.95);
    keyLight.position.set(2.8, 5.4, 3.6);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 14;
    keyLight.shadow.camera.left = -2.8;
    keyLight.shadow.camera.right = 2.8;
    keyLight.shadow.camera.top = 3.2;
    keyLight.shadow.camera.bottom = -2.0;
    keyLight.shadow.radius = 4;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xffb3cf, 0.65);
    rimLight.position.set(-2.6, 2.8, -3.2);
    scene.add(rimLight);

    // Chão circular suave com sombras
    const floorGeo = new THREE.CylinderGeometry(1.95, 2.02, 0.14, 64);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.72,
      metalness: 0.04
    });
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.position.y = -0.07;
    floorMesh.receiveShadow = true;
    scene.add(floorMesh);

    const ringGeo = new THREE.RingGeometry(1.93, 2.0, 64);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xf4a8c5,
      side: THREE.DoubleSide
    });
    const ringMesh = new THREE.Mesh(ringGeo, ringMat);
    ringMesh.rotation.x = -Math.PI / 2;
    ringMesh.position.y = 0.002;
    scene.add(ringMesh);

    /* =====================================================================
       RÉGUA VERTICAL EM ESCALA REAL (0 m até 2,00 m)
       ===================================================================== */
    function createRulerTexture() {
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 1024;
      const ctx = c.getContext('2d');

      ctx.fillStyle = 'rgba(255, 255, 255, 0.76)';
      ctx.fillRect(0, 0, c.width, c.height);

      ctx.strokeStyle = 'rgba(224, 87, 128, 0.38)';
      ctx.lineWidth = 4;
      ctx.strokeRect(2, 2, c.width - 4, c.height - 4);

      const maxCm = 200;
      for (let cm = 0; cm <= maxCm; cm += 5) {
        const y = c.height - (cm / maxCm) * c.height;
        const isMajor = cm % 20 === 0;
        const isMid = cm % 10 === 0;

        ctx.strokeStyle = isMajor ? '#c93f6a' : 'rgba(134, 82, 105, 0.45)';
        ctx.lineWidth = isMajor ? 4 : 2;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(isMajor ? 72 : isMid ? 46 : 26, y);
        ctx.stroke();

        if (isMajor && cm > 0 && cm < 200) {
          ctx.fillStyle = '#4a2335';
          ctx.font = 'bold 34px Inter, sans-serif';
          ctx.textBaseline = 'middle';
          ctx.fillText(`${(cm / 100).toFixed(1).replace('.', ',')}m`, 86, y);
        }
      }

      ctx.fillStyle = '#4a2335';
      ctx.font = 'bold 32px Inter, sans-serif';
      ctx.textBaseline = 'top';
      ctx.fillText('2,0m', 86, 10);

      return new THREE.CanvasTexture(c);
    }

    const rulerMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(0.46, 2.0),
      new THREE.MeshBasicMaterial({
        map: createRulerTexture(),
        transparent: true,
        side: THREE.DoubleSide
      })
    );
    rulerMesh.position.set(0.88, 1.0, -0.58);
    scene.add(rulerMesh);

    /* =====================================================================
       PARTÍCULAS DE CORAÇÕES 3D (ATIVADAS DURANTE O ABRAÇO)
       ===================================================================== */
    const heartShape = new THREE.Shape();
    heartShape.moveTo(0, 0.25);
    heartShape.bezierCurveTo(0, 0.5, -0.35, 0.5, -0.35, 0.2);
    heartShape.bezierCurveTo(-0.35, -0.05, 0, -0.22, 0, -0.35);
    heartShape.bezierCurveTo(0, -0.22, 0.35, -0.05, 0.35, 0.2);
    heartShape.bezierCurveTo(0.35, 0.5, 0, 0.5, 0, 0.25);

    const heartGeo = new THREE.ExtrudeGeometry(heartShape, {
      depth: 0.08,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.02,
      bevelSegments: 2
    });
    heartGeo.center();

    const hugHearts = [];
    const heartColors = [0xe05780, 0xf472b6, 0xfb7185, 0xff8fab];
    for (let i = 0; i < 14; i++) {
      const mat = new THREE.MeshStandardMaterial({
        color: heartColors[i % heartColors.length],
        roughness: 0.35,
        transparent: true,
        opacity: 0
      });
      const mesh = new THREE.Mesh(heartGeo, mat);
      mesh.visible = false;
      scene.add(mesh);
      hugHearts.push({
        mesh,
        mat,
        life: Math.random(),
        speed: 0.26 + Math.random() * 0.22,
        angle: Math.random() * Math.PI * 2,
        radius: 0.22 + Math.random() * 0.42,
        scale: 0.1 + Math.random() * 0.11
      });
    }

    function updateHearts(dt, active) {
      hugHearts.forEach((h) => {
        if (!active) {
          h.mat.opacity = Math.max(0, h.mat.opacity - dt * 2.2);
          if (h.mat.opacity <= 0.01) h.mesh.visible = false;
          return;
        }
        h.mesh.visible = true;
        h.life += dt * h.speed;
        if (h.life > 1) {
          h.life = 0;
          h.angle = Math.random() * Math.PI * 2;
          h.radius = 0.2 + Math.random() * 0.44;
        }
        const y = 0.9 + h.life * 1.6;
        const x = Math.cos(h.angle + h.life * 1.6) * h.radius;
        const z = Math.sin(h.angle + h.life * 1.6) * h.radius * 0.7;
        h.mesh.position.set(x, y, z);
        h.mesh.rotation.y += dt * 1.4;
        const s = h.scale * Math.sin(h.life * Math.PI);
        h.mesh.scale.setScalar(Math.max(0.001, s));
        h.mat.opacity = Math.sin(h.life * Math.PI) * 0.92;
      });
    }

    /* =====================================================================
       MODELAGEM DOS BONECOS 3D COM BRAÇOS ARTICULADOS NOS OMBROS
       ===================================================================== */
    const skinMat = new THREE.MeshStandardMaterial({
      color: 0xffd5bd,
      roughness: 0.62,
      metalness: 0.02
    });
    const eyeMat = new THREE.MeshStandardMaterial({ color: 0x2b1d24, roughness: 0.2 });
    const blushMat = new THREE.MeshBasicMaterial({
      color: 0xff9eb5,
      transparent: true,
      opacity: 0.58
    });
    const smileMat = new THREE.MeshBasicMaterial({ color: 0x9c4658 });

    // Textura de alta resolução para tatuagem fine-line (borboleta + ramos florais)
    function createButterflyTattooTexture() {
      const c = document.createElement('canvas');
      c.width = 512;
      c.height = 512;
      const ctx = c.getContext('2d');

      // Fundo no tom exato da pele para integrar perfeitamente no braço
      ctx.fillStyle = '#ffd5bd';
      ctx.fillRect(0, 0, c.width, c.height);

      ctx.save();
      ctx.translate(256, 250);
      ctx.strokeStyle = 'rgba(28, 22, 26, 0.9)';
      ctx.fillStyle = 'rgba(28, 22, 26, 0.85)';
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      // Ramo floral delicado atrás da borboleta
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(-10, 145);
      ctx.bezierCurveTo(-35, 65, 30, -35, -8, -145);
      ctx.stroke();

      // Folhas finas no ramo
      const leaves = [
        { x: -16, y: 80, angle: -0.75, scale: 0.9 },
        { x: 10, y: 38, angle: 0.8, scale: 0.85 },
        { x: -2, y: -78, angle: -0.65, scale: 0.8 },
        { x: 2, y: -112, angle: 0.72, scale: 0.65 }
      ];
      leaves.forEach((l) => {
        ctx.save();
        ctx.translate(l.x, l.y);
        ctx.rotate(l.angle);
        ctx.scale(l.scale, l.scale);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(18, -18, 0, -40);
        ctx.quadraticCurveTo(-18, -18, 0, 0);
        ctx.stroke();
        ctx.restore();
      });

      // Borboleta fine-line central
      ctx.save();
      ctx.rotate(-0.12);
      ctx.fillStyle = 'rgba(28, 22, 26, 0.14)';

      // Asas superiores
      [-1, 1].forEach((side) => {
        ctx.beginPath();
        ctx.moveTo(0, -6);
        ctx.bezierCurveTo(side * 42, -74, side * 124, -56, side * 98, 2);
        ctx.bezierCurveTo(side * 82, 28, side * 36, 18, 0, 8);
        ctx.fill();
        ctx.lineWidth = 5;
        ctx.stroke();

        // Detalhe interno delicado da asa superior
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(side * 10, -6);
        ctx.quadraticCurveTo(side * 55, -36, side * 78, -12);
        ctx.stroke();

        // Asas inferiores
        ctx.beginPath();
        ctx.moveTo(0, 10);
        ctx.bezierCurveTo(side * 46, 16, side * 76, 56, side * 42, 82);
        ctx.bezierCurveTo(side * 22, 92, side * 6, 54, 0, 26);
        ctx.fill();
        ctx.lineWidth = 4.5;
        ctx.stroke();

        // Antenas
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(side * 2, -24);
        ctx.quadraticCurveTo(side * 18, -56, side * 30, -62);
        ctx.stroke();
      });

      // Corpinho da borboleta
      ctx.fillStyle = 'rgba(28, 22, 26, 0.9)';
      ctx.beginPath();
      ctx.ellipse(0, 6, 5.5, 28, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Pontinhos sutis (estética fine-line)
      [
        [-84, -90], [82, -76], [-72, 102], [74, 96]
      ].forEach(([px, py]) => {
        ctx.beginPath();
        ctx.arc(px, py, 3.2, 0, Math.PI * 2);
        ctx.fill();
      });

      ctx.restore();

      const tex = new THREE.CanvasTexture(c);
      tex.anisotropy = 4;
      return tex;
    }

    // Textura secundária para tatuagem delicada no outro braço (coração + ramo fino)
    function createFloralHeartTattooTexture() {
      const c = document.createElement('canvas');
      c.width = 512;
      c.height = 512;
      const ctx = c.getContext('2d');

      ctx.fillStyle = '#ffd5bd';
      ctx.fillRect(0, 0, c.width, c.height);

      ctx.save();
      ctx.translate(256, 256);
      ctx.strokeStyle = 'rgba(28, 22, 26, 0.88)';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      // Ramo em arco suave
      ctx.beginPath();
      ctx.moveTo(-4, 98);
      ctx.quadraticCurveTo(-24, 18, 6, -78);
      ctx.stroke();

      // Pequeno coração vazado no topo
      ctx.save();
      ctx.translate(6, -98);
      ctx.scale(0.85, 0.85);
      ctx.beginPath();
      ctx.moveTo(0, 14);
      ctx.bezierCurveTo(-30, -10, -48, -38, -22, -52);
      ctx.bezierCurveTo(-6, -60, 0, -40, 0, -34);
      ctx.bezierCurveTo(0, -40, 6, -60, 22, -52);
      ctx.bezierCurveTo(48, -38, 30, -10, 0, 14);
      ctx.stroke();
      ctx.restore();

      // Mini folhinhas
      [
        { x: -12, y: 40, a: -0.75 },
        { x: -2, y: -12, a: 0.78 }
      ].forEach((lf) => {
        ctx.save();
        ctx.translate(lf.x, lf.y);
        ctx.rotate(lf.a);
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(16, -14, 0, -34);
        ctx.quadraticCurveTo(-16, -14, 0, 0);
        ctx.stroke();
        ctx.restore();
      });

      ctx.restore();

      const tex = new THREE.CanvasTexture(c);
      tex.anisotropy = 4;
      return tex;
    }

    // Olhos verde-esmeralda expressivos com brilho e sobrancelhas para a Julya
    function addJulyaGreenEyes(group, headY, headZ) {
      const scleraMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
      const irisOuterMat = new THREE.MeshBasicMaterial({ color: 0x1e6f3a }); // anel externo escuro
      const irisMat = new THREE.MeshBasicMaterial({ color: 0x2ea44f });      // íris verde-esmeralda
      const irisLightMat = new THREE.MeshBasicMaterial({ color: 0x4fd175 }); // reflexo esmeralda claro
      const pupilMat = new THREE.MeshBasicMaterial({ color: 0x111111 });
      const highlightMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
      const browMat = new THREE.MeshBasicMaterial({ color: 0x3b231e });

      [-0.058, 0.058].forEach((x) => {
        const eyeGroup = new THREE.Group();
        eyeGroup.position.set(x, headY + 0.012, headZ);
        eyeGroup.rotation.y = x > 0 ? 0.16 : -0.16;

        // Parte branca (esclera)
        const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.032, 16, 16), scleraMat);
        sclera.scale.set(1, 1.05, 0.45);
        eyeGroup.add(sclera);

        // Anel escuro da íris
        const irisRing = new THREE.Mesh(new THREE.CircleGeometry(0.023, 20), irisOuterMat);
        irisRing.position.z = 0.0145;
        eyeGroup.add(irisRing);

        // Íris verde-esmeralda vibrante
        const iris = new THREE.Mesh(new THREE.CircleGeometry(0.0195, 20), irisMat);
        iris.position.z = 0.015;
        eyeGroup.add(iris);

        // Crescente luminosa verde clara na parte inferior da íris
        const irisGlow = new THREE.Mesh(new THREE.CircleGeometry(0.011, 16), irisLightMat);
        irisGlow.position.set(0, -0.0055, 0.0154);
        eyeGroup.add(irisGlow);

        // Pupila preta central
        const pupil = new THREE.Mesh(new THREE.CircleGeometry(0.01, 16), pupilMat);
        pupil.position.z = 0.016;
        eyeGroup.add(pupil);

        // Brilho especular branco
        const sparkle = new THREE.Mesh(new THREE.CircleGeometry(0.0046, 12), highlightMat);
        sparkle.position.set(0.006, 0.007, 0.017);
        eyeGroup.add(sparkle);

        const miniSparkle = new THREE.Mesh(new THREE.CircleGeometry(0.0022, 10), highlightMat);
        miniSparkle.position.set(-0.005, -0.005, 0.017);
        eyeGroup.add(miniSparkle);

        group.add(eyeGroup);

        // Sobrancelha delicada
        const brow = new THREE.Mesh(
          new THREE.BoxGeometry(0.044, 0.0075, 0.008),
          browMat
        );
        brow.position.set(x * 1.02, headY + 0.056, headZ + 0.005);
        brow.rotation.z = x > 0 ? -0.1 : 0.1;
        group.add(brow);

        // Bochecha rosada suave
        const blush = new THREE.Mesh(new THREE.CircleGeometry(0.025, 16), blushMat);
        blush.position.set(x * 1.48, headY - 0.036, headZ - 0.004);
        blush.rotation.y = x > 0 ? 0.35 : -0.35;
        group.add(blush);
      });

      // Sorriso delicado
      const smile = new THREE.Mesh(
        new THREE.TorusGeometry(0.028, 0.0055, 8, 16, Math.PI),
        smileMat
      );
      smile.position.set(0, headY - 0.038, headZ + 0.006);
      smile.rotation.z = Math.PI;
      group.add(smile);
    }

    function addCuteFace(group, headY, headZ) {
      [-0.056, 0.056].forEach((x) => {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.017, 12, 12), eyeMat);
        eye.position.set(x, headY + 0.01, headZ);
        group.add(eye);

        const blush = new THREE.Mesh(new THREE.CircleGeometry(0.025, 16), blushMat);
        blush.position.set(x * 1.45, headY - 0.032, headZ - 0.006);
        blush.rotation.y = x > 0 ? 0.35 : -0.35;
        group.add(blush);
      });

      // Sorriso simples
      const smile = new THREE.Mesh(
        new THREE.TorusGeometry(0.028, 0.0055, 8, 16, Math.PI),
        smileMat
      );
      smile.position.set(0, headY - 0.034, headZ + 0.004);
      smile.rotation.z = Math.PI;
      group.add(smile);
    }

    function createJulyaAvatar() {
      const root = new THREE.Group();
      const dressMat = new THREE.MeshStandardMaterial({ color: JULYA_COLOR, roughness: 0.48 });
      const shoeMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.45 });
      const hairDarkMat = new THREE.MeshStandardMaterial({
        color: 0x3b231e,
        roughness: 0.46,
        metalness: 0.08
      });
      const hairWarmMat = new THREE.MeshStandardMaterial({
        color: 0x523228,
        roughness: 0.42,
        metalness: 0.1
      });

      // Vestido
      const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.27, 0.48, 28), dressMat);
      skirt.position.set(0, 0.86, 0);
      skirt.castShadow = true;
      root.add(skirt);

      const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.125, 0.34, 24), dressMat);
      torso.position.set(0, 1.21, 0);
      torso.castShadow = true;
      root.add(torso);

      const shoulders = new THREE.Mesh(new THREE.SphereGeometry(0.15, 24, 16), dressMat);
      shoulders.scale.set(1.1, 0.5, 0.72);
      shoulders.position.set(0, 1.35, 0);
      shoulders.castShadow = true;
      root.add(shoulders);

      // Braços articulados com pivô exato nos ombros
      const leftArmPivot = new THREE.Group();
      leftArmPivot.position.set(-0.185, 1.34, 0);
      const rightArmPivot = new THREE.Group();
      rightArmPivot.position.set(0.185, 1.34, 0);

      // Materiais de pele com tatuagens fine-line mapeadas nos braços da Julya
      const leftArmTattooMat = new THREE.MeshStandardMaterial({
        map: createButterflyTattooTexture(),
        roughness: 0.62,
        metalness: 0.02
      });
      const rightArmTattooMat = new THREE.MeshStandardMaterial({
        map: createFloralHeartTattooTexture(),
        roughness: 0.62,
        metalness: 0.02
      });

      function buildFemaleArm(pivot, armMaterial, rotationY) {
        const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.044, 0.13, 14), dressMat);
        sleeve.position.set(0, -0.055, 0);
        sleeve.castShadow = true;
        pivot.add(sleeve);

        const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.035, 0.33, 24), armMaterial);
        arm.position.set(0, -0.27, 0);
        arm.rotation.y = rotationY; // Gira a textura para a tatuagem ficar voltada para fora/frente
        arm.castShadow = true;
        pivot.add(arm);

        const hand = new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 12), skinMat);
        hand.position.set(0, -0.45, 0);
        hand.castShadow = true;
        pivot.add(hand);
      }

      buildFemaleArm(leftArmPivot, leftArmTattooMat, -Math.PI * 0.45);
      buildFemaleArm(rightArmPivot, rightArmTattooMat, Math.PI * 0.45);
      leftArmPivot.rotation.z = -0.14;
      rightArmPivot.rotation.z = 0.14;
      root.add(leftArmPivot);
      root.add(rightArmPivot);

      // Pescoço e cabeça
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.055, 0.1, 16), skinMat);
      neck.position.set(0, 1.44, 0);
      neck.castShadow = true;
      root.add(neck);

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 28, 24), skinMat);
      head.position.set(0, 1.585, 0);
      head.castShadow = true;
      root.add(head);

      addJulyaGreenEyes(root, 1.585, 0.146);

      // Cabelo ondulado em 3D (volume no topo + mechas curvas em camadas + franja lateral)
      const hairCrown = new THREE.Group();
      root.add(hairCrown);

      const hairCap = new THREE.Mesh(
        new THREE.SphereGeometry(0.172, 28, 20, 0, Math.PI * 2, 0, Math.PI * 0.62),
        hairDarkMat
      );
      hairCap.position.set(0, 1.605, -0.015);
      hairCap.castShadow = true;
      hairCrown.add(hairCap);

      // Grupo traseiro com pivô no topo da cabeça para balanço sutil
      const backHairPivot = new THREE.Group();
      backHairPivot.position.set(0, 1.62, -0.04);
      root.add(backHairPivot);

      // Função auxiliar para criar cada mecha ondulada com TubeGeometry
      function addWavyStrand(points, radius, mat, targetGroup) {
        const curve = new THREE.CatmullRomCurve3(
          points.map(([x, y, z]) => new THREE.Vector3(x, y, z))
        );
        const geo = new THREE.TubeGeometry(curve, 26, radius, 10, false);
        const mesh = new THREE.Mesh(geo, mat);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        targetGroup.add(mesh);
      }

      // Franja lateral ondulada emoldurando o rosto (sem cobrir os olhos verdes)
      addWavyStrand(
        [
          [-0.02, 1.74, 0.09],
          [-0.085, 1.71, 0.14],
          [-0.145, 1.63, 0.125],
          [-0.175, 1.53, 0.085],
          [-0.165, 1.44, 0.04]
        ],
        0.028,
        hairWarmMat,
        hairCrown
      );

      addWavyStrand(
        [
          [0.01, 1.745, 0.095],
          [0.075, 1.72, 0.145],
          [0.14, 1.645, 0.13],
          [0.175, 1.545, 0.09],
          [0.17, 1.45, 0.045]
        ],
        0.026,
        hairDarkMat,
        hairCrown
      );

      // Mechas laterais externas caindo suavemente perto dos ombros
      [-1, 1].forEach((side) => {
        const matA = side === -1 ? hairDarkMat : hairWarmMat;
        const matB = side === -1 ? hairWarmMat : hairDarkMat;

        addWavyStrand(
          [
            [side * 0.12, 1.69, 0.04],
            [side * 0.178, 1.6, 0.03],
            [side * 0.205, 1.49, 0.02],
            [side * 0.18, 1.38, 0.055],
            [side * 0.195, 1.28, 0.07]
          ],
          0.032,
          matA,
          hairCrown
        );

        addWavyStrand(
          [
            [side * 0.14, 1.67, -0.02],
            [side * 0.198, 1.56, -0.045],
            [side * 0.222, 1.45, -0.03],
            [side * 0.205, 1.34, -0.07],
            [side * 0.225, 1.24, -0.055]
          ],
          0.034,
          matB,
          hairCrown
        );
      });

      // Camada traseira cheia de ondas caindo pelas costas (em coordenadas locais do backHairPivot)
      const backOffsets = [-0.14, -0.095, -0.048, 0, 0.048, 0.095, 0.14];
      backOffsets.forEach((xBase, idx) => {
        const phase = idx % 2 === 0 ? 1 : -1;
        const mat = idx % 2 === 0 ? hairDarkMat : hairWarmMat;
        const extraLen = Math.abs(xBase) < 0.06 ? -0.06 : 0;
        const radius = 0.036 + (idx % 3 === 1 ? 0.006 : 0);

        addWavyStrand(
          [
            [xBase * 0.85, 0.01, -0.06],
            [xBase * 1.12, -0.1, -0.115],
            [xBase * 1.25 + phase * 0.026, -0.22, -0.14],
            [xBase * 1.18 - phase * 0.024, -0.34, -0.11],
            [xBase * 1.24 + phase * 0.028, -0.46 + extraLen, -0.135],
            [xBase * 1.15, -0.56 + extraLen, -0.11]
          ],
          radius,
          mat,
          backHairPivot
        );
      });

      // Camada superior traseira para dar volume e movimento natural
      [-0.08, -0.025, 0.03, 0.085].forEach((xBase, idx) => {
        const phase = idx % 2 === 0 ? -1 : 1;
        addWavyStrand(
          [
            [xBase * 0.9, 0.03, -0.05],
            [xBase * 1.15, -0.08, -0.145],
            [xBase * 1.2 + phase * 0.022, -0.2, -0.165],
            [xBase * 1.12 - phase * 0.02, -0.32, -0.135],
            [xBase * 1.16, -0.41, -0.155]
          ],
          0.032,
          idx % 2 === 0 ? hairWarmMat : hairDarkMat,
          backHairPivot
        );
      });

      return { root, leftArmPivot, rightArmPivot, backHairPivot };
    }

    function createAntonioAvatar() {
      const root = new THREE.Group();
      const shirtMat = new THREE.MeshStandardMaterial({ color: ANTONIO_COLOR, roughness: 0.52 });
      const pantsMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.72 });
      const shoeMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 });
      const hairMat = new THREE.MeshStandardMaterial({ color: 0x2c221e, roughness: 0.75 });

      // Pernas e tênis apoiados em y = 0
      [-0.085, 0.085].forEach((x) => {
        const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.07, 0.19), shoeMat);
        shoe.position.set(x, 0.035, 0.035);
        shoe.castShadow = true;
        shoe.receiveShadow = true;
        root.add(shoe);

        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.056, 0.72, 18), pantsMat);
        leg.position.set(x, 0.43, 0);
        leg.castShadow = true;
        root.add(leg);
      });

      const hip = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.155, 0.14, 22), pantsMat);
      hip.position.set(0, 0.82, 0);
      hip.castShadow = true;
      root.add(hip);

      const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.185, 0.155, 0.48, 24), shirtMat);
      torso.position.set(0, 1.12, 0);
      torso.castShadow = true;
      root.add(torso);

      const shoulders = new THREE.Mesh(new THREE.SphereGeometry(0.18, 24, 16), shirtMat);
      shoulders.scale.set(1.12, 0.52, 0.72);
      shoulders.position.set(0, 1.33, 0);
      shoulders.castShadow = true;
      root.add(shoulders);

      // Braços articulados com pivô nos ombros
      const leftArmPivot = new THREE.Group();
      leftArmPivot.position.set(-0.215, 1.32, 0);
      const rightArmPivot = new THREE.Group();
      rightArmPivot.position.set(0.215, 1.32, 0);

      function buildMaleArm(pivot) {
        const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.044, 0.44, 16), shirtMat);
        arm.position.set(0, -0.22, 0);
        arm.castShadow = true;
        pivot.add(arm);

        const hand = new THREE.Mesh(new THREE.SphereGeometry(0.048, 14, 14), skinMat);
        hand.position.set(0, -0.46, 0);
        hand.castShadow = true;
        pivot.add(hand);
      }

      buildMaleArm(leftArmPivot);
      buildMaleArm(rightArmPivot);
      leftArmPivot.rotation.z = -0.1;
      rightArmPivot.rotation.z = 0.1;
      root.add(leftArmPivot);
      root.add(rightArmPivot);

      // Pescoço e cabeça
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.064, 0.1, 16), skinMat);
      neck.position.set(0, 1.43, 0);
      neck.castShadow = true;
      root.add(neck);

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.165, 28, 24), skinMat);
      head.position.set(0, 1.58, 0);
      head.castShadow = true;
      root.add(head);

      addCuteFace(root, 1.58, 0.15);

      // Cabelo curto estilizado
      const hairCap = new THREE.Mesh(
        new THREE.SphereGeometry(0.172, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.58),
        hairMat
      );
      hairCap.position.set(0, 1.605, -0.01);
      hairCap.rotation.x = -0.18;
      hairCap.castShadow = true;
      root.add(hairCap);

      const hairTuft = new THREE.Mesh(new THREE.SphereGeometry(0.068, 16, 14), hairMat);
      hairTuft.scale.set(1.5, 0.72, 0.9);
      hairTuft.position.set(0.02, 1.72, 0.09);
      hairTuft.castShadow = true;
      root.add(hairTuft);

      return { root, leftArmPivot, rightArmPivot };
    }

    // Julya começa visível e CENTRALIZADA
    const julya = createJulyaAvatar();
    julya.root.position.set(0, 0, 0);
    julya.root.scale.setScalar(currentJulyaScale);
    scene.add(julya.root);

    // Antônio começa COMPLETAMENTE OCULTO
    const antonio = createAntonioAvatar();
    antonio.root.visible = false;
    antonio.root.position.set(-1.55, 0, 0);
    scene.add(antonio.root);

    /* =====================================================================
       PROJEÇÃO 3D -> 2D DOS RÓTULOS FLUTUANTES SOBRE AS CABEÇAS
       ===================================================================== */
    const labelJulyaEl = document.getElementById('label-julya');
    const labelAntonioEl = document.getElementById('label-antonio');
    const projVec = new THREE.Vector3();

    function projectLabel(el, worldX, worldY, worldZ, visible) {
      if (!visible) {
        el.style.opacity = '0';
        return;
      }
      projVec.set(worldX, worldY, worldZ);
      projVec.project(camera);
      const halfW = container.clientWidth / 2;
      const halfH = container.clientHeight / 2;
      const screenX = projVec.x * halfW + halfW;
      const screenY = -projVec.y * halfH + halfH;
      el.style.left = `${screenX}px`;
      el.style.top = `${screenY}px`;
      el.style.opacity = projVec.z < 1 ? '1' : '0';
    }

    /* =====================================================================
       SELEÇÃO DE ELEMENTOS E CONTROLES DA INTERFACE
       ===================================================================== */
    const slider = document.getElementById('julya-height-slider');
    const numInput = document.getElementById('julya-height-input');
    const metersLabel = document.getElementById('julya-meters-label');
    const labelJulyaText = document.getElementById('label-julya-text');
    const controlPanel = document.getElementById('control-panel');
    const resultCard = document.getElementById('result-card');
    const headerSubtitle = document.getElementById('header-subtitle');
    const btnCompare = document.getElementById('btn-compare');
    const btnReplayHug = document.getElementById('btn-replay-hug');
    const btnReset = document.getElementById('btn-reset');
    const btnCopy = document.getElementById('btn-copy');

    function updateJulyaHeight(cm) {
      const clamped = Math.min(200, Math.max(135, Math.round(cm)));
      julyaHeightCm = clamped;
      slider.value = clamped;
      numInput.value = clamped;

      const formatted = formatMeters(clamped);
      metersLabel.textContent = formatted;
      labelJulyaText.textContent = `Giovanna • ${formatted}`;
      targetJulyaScale = clamped / ANTONIO_HEIGHT_CM;
    }

    function populateResultCard() {
      const data = buildFlirtData(julyaHeightCm);
      document.getElementById('card-julya-m').textContent = formatMeters(julyaHeightCm);
      document.getElementById('result-diff-title').textContent = data.diffTitle;
      document.getElementById('result-ref-badge').textContent = data.badge;
      document.getElementById('result-ref-text').innerHTML = data.refText;
      document.getElementById('flirt-message').textContent = `“${data.message}”`;
      latestMessage = data.message;
    }

    function startHugSequence() {
      sceneState = 'enter';
      stateTime = 0;

      // Garante que Antônio comece fora pela esquerda e apareça entrando
      antonio.root.visible = true;
      antonio.root.position.set(-1.55, 0, 0);
      antonio.root.rotation.set(0, 0, 0);
      julya.root.position.set(0, 0, 0);
      julya.root.rotation.set(0, 0, 0);

      // Reseta braços
      antonio.leftArmPivot.rotation.set(0, 0, -0.1);
      antonio.rightArmPivot.rotation.set(0, 0, 0.1);
      julya.leftArmPivot.rotation.set(0, 0, -0.14);
      julya.rightArmPivot.rotation.set(0, 0, 0.14);

      headerSubtitle.textContent = 'Olha eu chegando para o abraço... 💕';
      controlPanel.classList.add('hidden');

      populateResultCard();
      resultCard.classList.remove('hidden');
      resultCard.classList.remove('reveal-card');
      void resultCard.offsetWidth;
      resultCard.classList.add('reveal-card');
    }

    function resetToInitial() {
      sceneState = 'idle';
      stateTime = 0;
      antonio.root.visible = false;
      julya.root.position.set(0, 0, 0);
      julya.root.rotation.set(0, 0, 0);
      julya.leftArmPivot.rotation.set(0, 0, -0.14);
      julya.rightArmPivot.rotation.set(0, 0, 0.14);

      headerSubtitle.textContent = 'Ajuste a altura da Giovanna e clique em comparar 💕';
      resultCard.classList.add('hidden');
      controlPanel.classList.remove('hidden');
    }

    slider.addEventListener('input', (e) => updateJulyaHeight(Number(e.target.value)));
    numInput.addEventListener('input', (e) => {
      const val = Number(e.target.value);
      if (val >= 135 && val <= 200) updateJulyaHeight(val);
    });
    numInput.addEventListener('blur', (e) => updateJulyaHeight(Number(e.target.value) || 162));

    btnCompare.addEventListener('click', startHugSequence);
    btnReplayHug.addEventListener('click', startHugSequence);
    btnReset.addEventListener('click', resetToInitial);
    btnCopy.addEventListener('click', () => copyToClipboard(latestMessage));

    /* =====================================================================
       LOOP PRINCIPAL DE ANIMAÇÃO 3D
       ===================================================================== */
    const clock = new THREE.Clock();

    function animate() {
      requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();

      // Escala suave da Julya
      currentJulyaScale = lerp(currentJulyaScale, targetJulyaScale, 0.14);
      julya.root.scale.setScalar(currentJulyaScale);

      // Balanço sutil e contínuo nas ondas de trás do cabelo da Julya
      if (julya.backHairPivot) {
        julya.backHairPivot.rotation.x = Math.sin(elapsed * 1.6) * 0.03;
        julya.backHairPivot.rotation.z = Math.cos(elapsed * 1.2) * 0.022;
      }

      // Cálculo proporcional do ângulo dos braços do Antônio conforme a altura da Julya
      const heightRatio = Math.max(0.75, Math.min(1.15, currentJulyaScale));
      const antonioArmPitchX = lerp(-1.28, -1.62, (heightRatio - 0.75) / 0.4);
      const hugCloseDist = lerp(0.185, 0.215, (heightRatio - 0.75) / 0.4);

      if (sceneState === 'idle') {
        julya.root.position.x = lerp(julya.root.position.x, 0, 0.12);
        julya.root.rotation.y = lerp(julya.root.rotation.y, 0, 0.12);
        julya.root.rotation.z = lerp(julya.root.rotation.z, 0, 0.12);
        updateHearts(dt, false);
      } else if (sceneState === 'enter') {
        stateTime += dt;
        const p = easeOutCubic(stateTime / 1.15);
        antonio.root.position.x = lerp(-1.55, -0.34, p);
        julya.root.position.x = lerp(0, 0.34, p);
        updateHearts(dt, false);
        if (stateTime >= 1.15) {
          sceneState = 'turn';
          stateTime = 0;
        }
      } else if (sceneState === 'turn') {
        stateTime += dt;
        const p = easeOutCubic(stateTime / 0.7);
        antonio.root.rotation.y = lerp(0, Math.PI * 0.44, p);
        julya.root.rotation.y = lerp(0, -Math.PI * 0.44, p);
        updateHearts(dt, false);
        if (stateTime >= 0.7) {
          sceneState = 'hug';
          stateTime = 0;
          headerSubtitle.textContent = 'Giovanna e Max — abraço concluído!';
        }
      } else if (sceneState === 'hug') {
        stateTime += dt;
        const p = easeOutCubic(stateTime / 0.8);
        const sway = Math.sin(elapsed * 2.2) * 0.032;

        // Aproxima bem sem atravessar a cabeça
        antonio.root.position.x = lerp(-0.34, -hugCloseDist, p);
        julya.root.position.x = lerp(0.34, hugCloseDist, p);

        // Balanço carinhoso contínuo
        antonio.root.rotation.z = sway;
        julya.root.rotation.z = sway;

        // Braços articulados do Antônio envolvem a Julya
        antonio.leftArmPivot.rotation.x = lerp(0, antonioArmPitchX, p);
        antonio.rightArmPivot.rotation.x = lerp(0, antonioArmPitchX, p);
        antonio.leftArmPivot.rotation.z = lerp(-0.1, 0.32, p);
        antonio.rightArmPivot.rotation.z = lerp(0.1, -0.32, p);

        // Braços articulados da Julya envolvem o Antônio
        julya.leftArmPivot.rotation.x = lerp(0, -1.48, p);
        julya.rightArmPivot.rotation.x = lerp(0, -1.48, p);
        julya.leftArmPivot.rotation.z = lerp(-0.14, 0.34, p);
        julya.rightArmPivot.rotation.z = lerp(0.14, -0.34, p);

        updateHearts(dt, true);
      }

      // Atualiza rótulos flutuantes exatamente acima das cabeças em 3D
      const julyaHeadTopY = 1.88 * currentJulyaScale;
      projectLabel(labelJulyaEl, julya.root.position.x, julyaHeadTopY, julya.root.position.z, true);
      projectLabel(labelAntonioEl, antonio.root.position.x, 1.88, antonio.root.position.z, antonio.root.visible);

      controls.update();
      renderer.render(scene, camera);
    }

    function handleResize() {
      const w = container.clientWidth;
      const h = Math.max(container.clientHeight, 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    }
    window.addEventListener('resize', handleResize);

    window.onload = function () {
      handleResize();
      animate();
    };