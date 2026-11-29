/**
 * Hero Depth 3D Parallax & Spatial Displacement Engine — William Guindon
 * Rendu stéréoscopique natif haute définition en WebGL pur avec carte de profondeur (Depth Map).
 * Image 3D simple (non-sphérique) : netteté native 1:1, zéro pixelisation, relief spatial fluide.
 */
(() => {
  'use strict';

  // Respecter la préférence de réduction de mouvement
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return;
  }

  function initHero3D() {
    const curtainsContainer = document.getElementById('hero-curtains-canvas') || document.querySelector('.hero-curtains-container');
    if (!curtainsContainer) {
      return;
    }

    // Le parent doit être la section immersive réelle englobant le canvas (et non un <header>)
    const heroSection = curtainsContainer.closest('.hero-immersive') ||
                        curtainsContainer.closest('#section-404') ||
                        document.querySelector('section.hero-immersive') ||
                        document.querySelector('.hero-immersive') ||
                        document.querySelector('.hero-3d-wrap') ||
                        curtainsContainer.parentElement;

    if (!heroSection) {
      return;
    }

    // Empêcher l'initialisation multiple
    if (heroSection.dataset.webgl3dInit === 'true') {
      return;
    }
    heroSection.dataset.webgl3dInit = 'true';

    // Créer le canvas WebGL dédié pour le relief 3D stéréoscopique
    const canvas = document.createElement('canvas');
    canvas.id = 'hero-webgl-3d-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    canvas.style.position = 'absolute';
    canvas.style.top = '0';
    canvas.style.left = '0';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.pointerEvents = 'none';
    canvas.style.display = 'block';

    curtainsContainer.innerHTML = '';
    curtainsContainer.appendChild(canvas);
    const overlay = document.createElement('div');
    overlay.className = 'hero-curtains-overlay';
    curtainsContainer.appendChild(overlay);

    const glOptions = {
      alpha: true,
      antialias: true,
      depth: false,
      stencil: false,
      premultipliedAlpha: false,
      preserveDrawingBuffer: false,
      powerPreference: 'high-performance'
    };

    let gl = canvas.getContext('webgl2', glOptions) ||
             canvas.getContext('webgl', glOptions) ||
             canvas.getContext('experimental-webgl', glOptions);

    if (!gl) {
      console.warn('[Hero 3D] WebGL non supporté sur cet appareil.');
      return;
    }

    // Vertex Shader : Quad plein écran
    const vsSource = `
      attribute vec2 aPosition;
      varying vec2 vUv;
      void main() {
        vUv = aPosition * 0.5 + 0.5;
        gl_Position = vec4(aPosition, 0.0, 1.0);
      }
    `;

      // Fragment Shader : Parallaxe stéréoscopique fluide sans déformation ni cisaillement
      const fsSource = `
      #ifdef GL_FRAGMENT_PRECISION_HIGH
        precision highp float;
      #else
        precision mediump float;
      #endif

      varying vec2 vUv;

      uniform sampler2D uPhoto;
      uniform sampler2D uDepth;

      uniform vec2 uMouse;
      uniform vec2 uResolution;
      uniform vec2 uImageResolution;

      // Ajustement de ratio en mode 'cover' préservant 100% de la netteté et des proportions
      vec2 getCoverUv(vec2 uv, vec2 screenRes, vec2 imgRes) {
        float screenAspect = screenRes.x / screenRes.y;
        float imgAspect = imgRes.x / imgRes.y;
        vec2 newUv = uv;
        if (screenAspect > imgAspect) {
          float scale = imgAspect / screenAspect;
          newUv.y = (uv.y - 0.5) * scale + 0.5;
        } else {
          float scale = screenAspect / imgAspect;
          newUv.x = (uv.x - 0.5) * scale + 0.5;
        }
        return newUv;
      }

      // Échantillonnage adouci de la carte de profondeur (élimine les aspérités et gels de pixels)
      float getSmoothDepth(sampler2D depthTex, vec2 uv) {
        vec2 dStep = vec2(0.0018, 0.0018);
        float d0 = texture2D(depthTex, uv).r;
        float d1 = texture2D(depthTex, uv + vec2(dStep.x, 0.0)).r;
        float d2 = texture2D(depthTex, uv - vec2(dStep.x, 0.0)).r;
        float d3 = texture2D(depthTex, uv + vec2(0.0, dStep.y)).r;
        float d4 = texture2D(depthTex, uv - vec2(0.0, dStep.y)).r;
        return (d0 * 2.0 + d1 + d2 + d3 + d4) / 6.0;
      }

      void main() {
        vec2 coverUv = getCoverUv(vUv, uResolution, uImageResolution);
        coverUv = clamp(coverUv, 0.002, 0.998);

        // Amortissement doux aux bordures pour éviter tout étirement sur les côtés
        vec2 edgeDist = min(coverUv, 1.0 - coverUv);
        float edgeFade = smoothstep(0.0, 0.05, min(edgeDist.x, edgeDist.y));

        // Étape 1 : Lecture douce de la profondeur
        float depth1 = getSmoothDepth(uDepth, coverUv);
        float depthFactor1 = depth1 - 0.40;

        // Déplacement parallaxe calibré (zéro déchirure / zéro distorsion)
        vec2 maxOffset = vec2(0.016, 0.010) * edgeFade;
        vec2 offset1 = -uMouse * maxOffset * depthFactor1;

        // Étape 2 : Raffinement stéréoscopique à 2 passes
        vec2 refinedUv = clamp(coverUv + offset1 * 0.5, 0.002, 0.998);
        float depth2 = getSmoothDepth(uDepth, refinedUv);
        float depthFactor2 = mix(depthFactor1, depth2 - 0.40, 0.5);

        vec2 finalOffset = -uMouse * maxOffset * depthFactor2;
        vec2 finalUv = clamp(coverUv + finalOffset, 0.001, 0.999);

        // Rendu net et naturel de l'image haute définition
        gl_FragColor = texture2D(uPhoto, finalUv);
      }
    `;

    function createShader(glCtx, type, source) {
      const shader = glCtx.createShader(type);
      glCtx.shaderSource(shader, source);
      glCtx.compileShader(shader);
      if (!glCtx.getShaderParameter(shader, glCtx.COMPILE_STATUS)) {
        console.error('Shader compile error:', glCtx.getShaderInfoLog(shader));
        glCtx.deleteShader(shader);
        return null;
      }
      return shader;
    }

    const vertexShader = createShader(gl, gl.VERTEX_SHADER, vsSource);
    const fragmentShader = createShader(gl, gl.FRAGMENT_SHADER, fsSource);
    if (!vertexShader || !fragmentShader) return;

    const program = gl.createProgram();
    gl.attachShader(program, vertexShader);
    gl.attachShader(program, fragmentShader);
    gl.linkProgram(program);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.error('Program link error:', gl.getProgramInfoLog(program));
      return;
    }

    gl.useProgram(program);

    // Quad couvrant [-1, 1]
    const positionBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([
        -1, -1,
         1, -1,
        -1,  1,
        -1,  1,
         1, -1,
         1,  1
      ]),
      gl.STATIC_DRAW
    );

    const aPosition = gl.getAttribLocation(program, 'aPosition');
    gl.enableVertexAttribArray(aPosition);
    gl.vertexAttribPointer(aPosition, 2, gl.FLOAT, false, 0, 0);

    const uPhotoLoc = gl.getUniformLocation(program, 'uPhoto');
    const uDepthLoc = gl.getUniformLocation(program, 'uDepth');
    const uMouseLoc = gl.getUniformLocation(program, 'uMouse');
    const uResolutionLoc = gl.getUniformLocation(program, 'uResolution');
    const uImageResolutionLoc = gl.getUniformLocation(program, 'uImageResolution');

    gl.uniform1i(uPhotoLoc, 0);
    gl.uniform1i(uDepthLoc, 1);

    function createTexture(glCtx, unit) {
      const tex = glCtx.createTexture();
      glCtx.activeTexture(glCtx.TEXTURE0 + unit);
      glCtx.bindTexture(glCtx.TEXTURE_2D, tex);
      glCtx.texParameteri(glCtx.TEXTURE_2D, glCtx.TEXTURE_WRAP_S, glCtx.CLAMP_TO_EDGE);
      glCtx.texParameteri(glCtx.TEXTURE_2D, glCtx.TEXTURE_WRAP_T, glCtx.CLAMP_TO_EDGE);
      glCtx.texParameteri(glCtx.TEXTURE_2D, glCtx.TEXTURE_MIN_FILTER, glCtx.LINEAR);
      glCtx.texParameteri(glCtx.TEXTURE_2D, glCtx.TEXTURE_MAG_FILTER, glCtx.LINEAR);
      glCtx.texImage2D(glCtx.TEXTURE_2D, 0, glCtx.RGBA, 1, 1, 0, glCtx.RGBA, glCtx.UNSIGNED_BYTE, new Uint8Array([11, 15, 20, 255]));
      return tex;
    }

    const photoTexture = createTexture(gl, 0);
    const depthTexture = createTexture(gl, 1);

    let imgWidth = 2048;
    let imgHeight = 1152;
    let imagesLoaded = 0;

    function uploadImageTexture(img, unit, tex) {
      try {
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);

        try {
          gl.generateMipmap(gl.TEXTURE_2D);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
          const extAniso = gl.getExtension('EXT_texture_filter_anisotropic') ||
                           gl.getExtension('WEBKIT_EXT_texture_filter_anisotropic') ||
                           gl.getExtension('MOZ_EXT_texture_filter_anisotropic');
          if (extAniso) {
            const maxAniso = gl.getParameter(extAniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT) || 4;
            gl.texParameterf(gl.TEXTURE_2D, extAniso.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(maxAniso, 16));
          }
        } catch (_) {
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        }

        imagesLoaded++;
        if (imagesLoaded >= 2) {
          heroSection.classList.add('has-webgl-3d');
          resizeCanvas();
        }
      } catch (err) {
        console.warn('[Hero 3D] Erreur upload texture:', err);
      }
    }

    const CACHE_KEY = 'v=20261009-v13-aerial3d';

    // Détection de la saison : bascule automatique au 1er novembre ou forçage preview
    const isWinterSeason = (() => {
      try {
        const urlParams = new URLSearchParams(window.location.search);
        if (urlParams.get('mode') === 'hiver' || localStorage.getItem('wg_season_mode') === 'hiver') return true;
        if (urlParams.get('mode') === 'automne' || localStorage.getItem('wg_season_mode') === 'automne') return false;
        const montrealStr = new Date().toLocaleString("en-US", { timeZone: "America/Montreal" });
        return new Date(montrealStr) >= new Date("2026-11-01T00:00:00-04:00");
      } catch (e) {
        return false;
      }
    })();

    if (isWinterSeason) {
      document.documentElement.classList.add('season-winter');
      const heroEl = document.getElementById('accueil') || document.querySelector('.hero-immersive');
      if (heroEl) heroEl.classList.add('season-winter');
      if (curtainsContainer) curtainsContainer.classList.add('season-winter');
    }

    const heroPhotoBase = isWinterSeason ? 'tourbiere-hero-3d-hiver' : 'tourbiere-hero-3d';
    const heroDepthBase = isWinterSeason ? 'tourbiere-hero-depth-hiver' : 'tourbiere-hero-depth';

    const imgPhoto = new Image();
    imgPhoto.crossOrigin = 'anonymous';
    imgPhoto.onload = () => {
      imgWidth = imgPhoto.naturalWidth || 2048;
      imgHeight = imgPhoto.naturalHeight || 1152;
      uploadImageTexture(imgPhoto, 0, photoTexture);
    };
    imgPhoto.onerror = () => {
      if (imgPhoto.src.includes('.webp')) {
        imgPhoto.src = `/assets/media/${heroPhotoBase}.jpg?` + CACHE_KEY;
      }
    };
    imgPhoto.src = `/assets/media/${heroPhotoBase}.webp?` + CACHE_KEY;
    if (imgPhoto.complete && imgPhoto.naturalWidth) {
      imgPhoto.onload();
    }

    const imgDepth = new Image();
    imgDepth.crossOrigin = 'anonymous';
    imgDepth.onload = () => {
      uploadImageTexture(imgDepth, 1, depthTexture);
    };
    imgDepth.onerror = () => {
      if (imgDepth.src.includes('.webp')) {
        imgDepth.src = `/assets/media/${heroDepthBase}.png?` + CACHE_KEY;
      }
    };
    imgDepth.src = `/assets/media/${heroDepthBase}.webp?` + CACHE_KEY;
    if (imgDepth.complete && imgDepth.naturalWidth) {
      imgDepth.onload();
    }

    // Gestion de la souris et du mouvement
    const mouse = {
      targetX: 0,
      targetY: 0,
      currentX: 0,
      currentY: 0,
      lerp: 0.065
    };

    let isRendering = true;
    let animFrameId = null;
    let lastUserAction = Date.now();

    function resizeCanvas() {
      const rect = heroSection.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const displayWidth = Math.max(1, Math.round(rect.width * dpr));
      const displayHeight = Math.max(1, Math.round(rect.height * dpr));

      if (canvas.width !== displayWidth || canvas.height !== displayHeight) {
        canvas.width = displayWidth;
        canvas.height = displayHeight;
      }

      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.useProgram(program);
      gl.uniform2f(uResolutionLoc, canvas.width, canvas.height);
      gl.uniform2f(uImageResolutionLoc, imgWidth, imgHeight);
    }

    function startRendering() {
      if (!isRendering || (typeof document !== 'undefined' && document.hidden)) {
        return;
      }
      if (!animFrameId) {
        animFrameId = requestAnimationFrame(render);
      }
    }

    function stopRendering() {
      if (animFrameId) {
        cancelAnimationFrame(animFrameId);
        animFrameId = null;
      }
    }

    function render() {
      if (!isRendering || (typeof document !== 'undefined' && document.hidden)) {
        animFrameId = null;
        return;
      }

      const now = Date.now();
      // Respiration vivante douce si inactif depuis 2s
      if (now - lastUserAction > 2000) {
        const time = now * 0.0008;
        mouse.targetX = Math.sin(time) * 0.22;
        mouse.targetY = Math.cos(time * 0.7) * 0.14;
      }

      // Amortissement cinématique
      mouse.currentX += (mouse.targetX - mouse.currentX) * mouse.lerp;
      mouse.currentY += (mouse.targetY - mouse.currentY) * mouse.lerp;

      gl.useProgram(program);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, photoTexture);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, depthTexture);

      gl.uniform2f(uMouseLoc, mouse.currentX, mouse.currentY);
      gl.drawArrays(gl.TRIANGLES, 0, 6);

      animFrameId = requestAnimationFrame(render);
    }

    function onPointerMove(clientX, clientY) {
      if (!window.innerWidth || !window.innerHeight) return;
      const x = (clientX / window.innerWidth) * 2 - 1;
      const y = (clientY / window.innerHeight) * 2 - 1;
      mouse.targetX = Math.max(-1.5, Math.min(1.5, x));
      mouse.targetY = Math.max(-1.5, Math.min(1.5, -y));
      lastUserAction = Date.now();
      if (!animFrameId && isRendering && (typeof document === 'undefined' || !document.hidden)) {
        startRendering();
      }
    }

    window.addEventListener('mousemove', (e) => onPointerMove(e.clientX, e.clientY), { passive: true });
    window.addEventListener('pointermove', (e) => onPointerMove(e.clientX, e.clientY), { passive: true });

    document.addEventListener('mouseleave', () => {
      mouse.targetX = 0;
      mouse.targetY = 0;
      lastUserAction = Date.now();
    });

    // Gyroscope mobile (DeviceOrientation)
    if (window.DeviceOrientationEvent && ('ontouchstart' in window || navigator.maxTouchPoints > 0)) {
      window.addEventListener('deviceorientation', (e) => {
        if (e.gamma === null || e.beta === null) return;
        mouse.targetX = Math.max(-1.5, Math.min(1.5, e.gamma / 18));
        mouse.targetY = Math.max(-1.5, Math.min(1.5, (e.beta - 40) / 18));
        lastUserAction = Date.now();
      }, { passive: true });
    }

    // Observateur d'intersection
    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          isRendering = entry.isIntersecting;
          if (isRendering && (typeof document === 'undefined' || !document.hidden)) {
            startRendering();
          } else {
            stopRendering();
          }
        });
      }, { threshold: 0.05 });
      observer.observe(heroSection);
    }

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (!document.hidden && isRendering && !(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)) {
          startRendering();
        } else {
          stopRendering();
        }
      });
    }

    if (window.matchMedia) {
      const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
      const onMotionChange = (ev) => {
        if (ev.matches) stopRendering();
        else if (isRendering && (typeof document === 'undefined' || !document.hidden)) startRendering();
      };
      if (typeof motionQuery.addEventListener === 'function') motionQuery.addEventListener('change', onMotionChange);
    }

    window.addEventListener('resize', resizeCanvas, { passive: true });

    resizeCanvas();
    startRendering();
  }

  function scheduleInit() {
    if ('requestIdleCallback' in window) {
      requestIdleCallback(() => initHero3D(), { timeout: 2000 });
    } else {
      setTimeout(initHero3D, 150);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', scheduleInit);
  } else {
    scheduleInit();
  }
})();
