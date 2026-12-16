import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, X } from 'lucide-react';

const EASE = [0.22, 1, 0.36, 1];

const VERTEX_SHADER_SRC = `
  precision mediump float;
  attribute vec2 aPos;
  uniform float uOffset;
  uniform float uPanelW;
  uniform float uPanelH;
  uniform float uStep;
  uniform float uAspect;
  uniform float uCurveStrength;
  uniform float uWaveAmp;
  uniform float uEntrance;
  uniform float uIsShadow;

  varying vec2 vUv;
  varying float vSide;
  varying float vDist;
  varying float vFocus;

  void main() {
    vUv = vec2(aPos.x + 0.5, 0.5 - aPos.y);

    float dist = abs(uOffset);
    float focus = exp(-dist * dist * 2.8);
    vDist = dist;
    vFocus = focus;

    // Dramatic center-dominant scaling:
    // Center: ~1.20 mesh scale + +0.21 forward Z perspective (~1.35x total visual scale)
    // Near side (dist ~1): ~0.84 mesh scale (~0.80x visual)
    // Farther edges (dist ~2+): ~0.66 mesh scale (~0.60x visual)
    float baseScale = mix(0.84, 0.66, smoothstep(0.85, 2.2, dist));
    float panelScale = baseScale + 0.36 * focus;
    float shadowExpand = uIsShadow > 0.5 ? 1.045 : 1.0;

    // Smooth C-infinity clearance so the dramatically larger center panel always has a crisp gallery gap on both sides
    float pushOut = (uOffset / (1.0 + dist * 0.95)) * (uPanelW * 0.30);

    // Unwarped horizontal & vertical ribbon position (preserving exact 1917:935 aspect ratio)
    float localW = uPanelW * panelScale * shadowExpand;
    float localH = uPanelH * panelScale * shadowExpand;
    float rx = uOffset * uStep + pushOut + aPos.x * localW;
    float ry = aPos.y * localH + 0.01 - (uIsShadow > 0.5 ? 0.028 * focus : 0.0);

    // Widen flat front-facing zone dynamically so 100% of the enlarged center hero stays flat at 0 deg
    float flatHalf = uPanelW * (0.43 + 0.19 * focus);
    float d = max(0.0, abs(rx) - flatHalf);
    float sideSpan = max(1.14 - flatHalf, 0.42);
    float s = d / sideSpan;
    vSide = s;

    float dir = rx < 0.0 ? -1.0 : 1.0;

    // Smooth panoramic exhibition arc monotonically in front of the perspective horizon
    float u = s * uCurveStrength;
    float uMax = 0.64;
    float radius = sideSpan / max(uCurveStrength, 0.4);

    float arcX;
    float arcZ;
    if (u <= uMax) {
      arcX = radius * sin(u);
      arcZ = -radius * (1.0 - cos(u));
    } else {
      float extra = (u - uMax) * radius;
      arcX = radius * sin(uMax) + extra * cos(uMax);
      arcZ = -radius * (1.0 - cos(uMax)) - extra * sin(uMax) * 0.55;
    }

    // Center project moves boldly forward (+0.21 Z), non-focused panels recede uniformly (-0.08 Z) + smoothly along arcZ
    float panelBaseZ = 0.21 * focus - (1.0 - focus) * 0.08 - (uIsShadow > 0.5 ? 0.04 : 0.0);
    float curvedZ = abs(rx) <= flatHalf ? 0.0 : arcZ * 0.96;
    float worldX = abs(rx) <= flatHalf ? rx : dir * (flatHalf + arcX);
    float worldZ = curvedZ + panelBaseZ;

    // Smooth S-wave panoramic curvature: right bends UP, left bends DOWN, C1-flat at center seam
    float wave = (s * s) / (1.0 + 0.92 * s);
    float waveY = dir * wave * uWaveAmp;

    // Subtle entrance settle
    float entranceY = (1.0 - uEntrance) * -0.05;

    // Genuine 3D perspective projection
    float focal = 1.95;
    float persp = focal / max(focal - worldZ, 0.35);

    float clipX = worldX * persp;
    float clipY = (ry + waveY + entranceY) * uAspect * persp;

    gl_Position = vec4(clipX, clipY, clamp(-worldZ * 0.15, -0.95, 0.95), 1.0);
  }
`;

const FRAGMENT_SHADER_SRC = `
  precision mediump float;
  uniform sampler2D uTex;
  uniform float uEntrance;
  uniform float uIsShadow;
  varying vec2 vUv;
  varying float vSide;
  varying float vDist;
  varying float vFocus;

  void main() {
    if (uIsShadow > 0.5) {
      // Soft feathered depth shadow behind focused center project (no harsh box or glow)
      float edgeX = smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.86, vUv.x);
      float edgeY = smoothstep(0.0, 0.2, vUv.y) * smoothstep(1.0, 0.8, vUv.y);
      float shadowAlpha = edgeX * edgeY * 0.145 * vFocus * uEntrance;
      gl_FragColor = vec4(0.04, 0.04, 0.04, shadowAlpha);
      return;
    }

    vec4 tex = texture2D(uTex, vUv);

    // Continuous distance-based opacity: center = 1.0, nearby (~1) = 0.80, farther (~2) = 0.54
    float alphaNear = mix(1.0, 0.80, smoothstep(0.0, 1.0, vDist));
    float panelOpacity = mix(alphaNear, 0.54, smoothstep(1.0, 2.1, vDist));

    // Subtle gallery tone softening on non-focused side panels so the center project commands focus
    vec3 paperTone = vec3(0.957, 0.953, 0.937);
    float sideVeil = (1.0 - vFocus) * 0.08 + smoothstep(0.6, 1.85, vSide) * 0.14;
    vec3 color = mix(tex.rgb, paperTone, clamp(sideVeil, 0.0, 0.26));

    gl_FragColor = vec4(color, tex.a * panelOpacity * uEntrance);
  }
`;

function compileShader(gl, type, source) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function createRibbonMesh(cols = 80, rows = 22) {
  const positions = [];
  const indices = [];

  for (let r = 0; r <= rows; r += 1) {
    const y = r / rows - 0.5;
    for (let c = 0; c <= cols; c += 1) {
      const x = c / cols - 0.5;
      positions.push(x, y);
    }
  }

  const stride = cols + 1;
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const tl = r * stride + c;
      const tr = tl + 1;
      const bl = tl + stride;
      const br = bl + 1;
      indices.push(tl, bl, tr, tr, bl, br);
    }
  }

  return {
    positions: new Float32Array(positions),
    indices: new Uint16Array(indices),
  };
}

/**
 * Resample NPOT screenshot onto a 2048x1024 Power-Of-Two canvas so WebGL1 can
 * generate trilinear mipmaps + anisotropic filtering (eliminating shimmer on 3D angled panels).
 */
function toPowerOfTwoCanvas(img) {
  const potCanvas = document.createElement('canvas');
  potCanvas.width = 2048;
  potCanvas.height = 1024;
  const ctx = potCanvas.getContext('2d');
  if (!ctx) return img;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, potCanvas.width, potCanvas.height);
  return potCanvas;
}

function buildGallerySlides(items) {
  const slides = [];
  items.forEach((project) => {
    if (project.images?.dark) {
      slides.push({
        slideId: `${project.id}-dark`,
        project,
        image: project.images.dark,
        title: project.title,
        subtitle: project.tagline,
      });
    }
    if (project.images?.light) {
      slides.push({
        slideId: `${project.id}-light`,
        project,
        image: project.images.light,
        title: project.title,
        subtitle:
          project.id === 'duetbooth'
            ? 'Collaborative Online Photobooth — Daylight Interface'
            : 'Geolocation-Based Disaster Reporting & Emergency Assistance',
      });
    }
  });

  // Interleave [DuetBooth Dark, GeoSafe Dark, DuetBooth Light, GeoSafe Light]
  if (slides.length === 4) {
    return [slides[0], slides[2], slides[1], slides[3]];
  }
  return slides;
}

/**
 * Scroll-driven CSS 3D fallback (`perspective` + `preserve-3d` + `rotateY` + `translateZ` + `translateX`)
 * if WebGL is unavailable, ensuring genuine dynamic 3D gallery motion everywhere.
 */
function Css3DCurvedFallback({ slides, activeIndex, progressRef, onSelectSlide, onInspect }) {
  const stripRef = useRef(null);
  const cardRefs = useRef([]);

  useEffect(() => {
    let raf = 0;
    const update = () => {
      const p = progressRef.current;
      const count = slides.length;
      cardRefs.current.forEach((el, idx) => {
        if (!el) return;
        const offset = idx - p;
        const abs = Math.abs(offset);
        const focus = Math.exp(-abs * abs * 2.8);
        const rotateY = Math.max(-52, Math.min(52, offset * 34 * (1 - 0.72 * focus)));
        const translateZ = 125 * focus - Math.min(380, abs * 195);
        const translateX = offset * 102;
        const translateY = offset * -15 * Math.min(abs, 1.4);
        const baseScale = abs <= 1 ? 0.86 : Math.max(0.64, 0.86 - (abs - 1) * 0.16);
        const scale = baseScale + 0.46 * focus;
        const opacity = abs <= 1 ? 1 - abs * 0.22 : Math.max(0.5, 0.78 - (abs - 1) * 0.26);

        el.style.transform = `translate3d(${translateX}%, ${translateY}%, ${translateZ}px) rotateY(${rotateY}deg) scale(${scale})`;
        el.style.opacity = String(opacity);
        el.style.boxShadow = `0 ${Math.round(30 * focus)}px ${Math.round(60 * focus)}px rgba(10, 10, 10, ${(0.18 * focus).toFixed(3)})`;
        el.style.zIndex = String(Math.round(20 - abs * 5));
      });
      raf = window.requestAnimationFrame(update);
    };
    raf = window.requestAnimationFrame(update);
    return () => window.cancelAnimationFrame(raf);
  }, [progressRef, slides.length]);

  return (
    <div ref={stripRef} className="proj-css3d-stage">
      {slides.map((slide, idx) => (
        <button
          key={slide.slideId}
          ref={(el) => {
            cardRefs.current[idx] = el;
          }}
          type="button"
          className="proj-css3d-panel"
          onClick={() => {
            if (idx === activeIndex) {
              onInspect({ project: slide.project, image: slide.image });
            } else {
              onSelectSlide(idx);
            }
          }}
          aria-label={`Inspect ${slide.title}`}
        >
          <img src={slide.image} alt={`${slide.title} screenshot`} draggable={false} />
        </button>
      ))}
    </div>
  );
}

export function Projects({ projects }) {
  const items = projects.items || [];
  const slides = useMemo(() => buildGallerySlides(items), [items]);

  const trackRef = useRef(null);
  const canvasRef = useRef(null);
  const progressBarRef = useRef(null);
  const closeBtnRef = useRef(null);
  const currentProgressRef = useRef(0);

  const [activeIndex, setActiveIndex] = useState(0);
  const [inspected, setInspected] = useState(null);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [webglSupported, setWebglSupported] = useState(true);

  const animRef = useRef({
    current: 0,
    scrollTarget: 0,
    swipeOffset: 0,
    inView: true,
    entrance: 0.2,
    activeIdx: 0,
    pointerDown: false,
    pointerStartX: 0,
    pointerStartY: 0,
    pointerMoved: false,
    swipeStartOffset: 0,
  });

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReducedMotion(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    const el = trackRef.current;
    if (!el) return undefined;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          animRef.current.inView = true;
        }
      },
      { threshold: 0.05 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const scrollToSlide = useCallback(
    (targetIdx) => {
      const clamped = Math.max(0, Math.min(slides.length - 1, targetIdx));
      animRef.current.swipeOffset = 0;

      const trackEl = trackRef.current;
      if (!trackEl || reducedMotion) {
        setActiveIndex(clamped);
        return;
      }

      const rect = trackEl.getBoundingClientRect();
      const trackTop = window.scrollY + rect.top;
      const scrollable = Math.max(trackEl.offsetHeight - window.innerHeight, 1);
      const ratio = slides.length > 1 ? clamped / (slides.length - 1) : 0;

      window.scrollTo({
        top: trackTop + ratio * scrollable,
        behavior: 'smooth',
      });
    },
    [reducedMotion, slides.length],
  );

  // Scroll listener + damped interpolation loop (works for BOTH WebGL and CSS 3D fallback)
  useEffect(() => {
    if (reducedMotion || slides.length === 0) return undefined;

    let rafId = 0;
    const maxSlide = Math.max(slides.length - 1, 0);

    const tick = () => {
      const trackEl = trackRef.current;
      if (trackEl) {
        const rect = trackEl.getBoundingClientRect();
        const scrollable = Math.max(rect.height - window.innerHeight, 1);
        const rawProgress = Math.max(0, Math.min(1, -rect.top / scrollable));
        animRef.current.scrollTarget = rawProgress * maxSlide;
      }

      const combinedTarget = Math.max(
        0,
        Math.min(maxSlide, animRef.current.scrollTarget + animRef.current.swipeOffset),
      );

      animRef.current.current += (combinedTarget - animRef.current.current) * 0.11;
      currentProgressRef.current = animRef.current.current;

      if (progressBarRef.current && maxSlide > 0) {
        const pct = Math.max(0, Math.min(1, animRef.current.current / maxSlide));
        progressBarRef.current.style.transform = `scaleX(${pct})`;
      }

      const targetEntrance = animRef.current.inView ? 1 : 0;
      animRef.current.entrance += (targetEntrance - animRef.current.entrance) * 0.085;

      const nearestIdx = Math.max(
        0,
        Math.min(maxSlide, Math.round(animRef.current.current)),
      );
      if (nearestIdx !== animRef.current.activeIdx) {
        animRef.current.activeIdx = nearestIdx;
        setActiveIndex(nearestIdx);
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [reducedMotion, slides.length]);

  // WebGL 3D Curved Panoramic Renderer
  useEffect(() => {
    if (reducedMotion || !webglSupported || slides.length === 0) return undefined;

    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    const gl =
      canvas.getContext('webgl', { alpha: true, antialias: true }) ||
      canvas.getContext('webgl') ||
      canvas.getContext('experimental-webgl');

    if (!gl) {
      setWebglSupported(false);
      return undefined;
    }

    const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER_SRC);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER_SRC);
    if (!vs || !fs) {
      setWebglSupported(false);
      return undefined;
    }

    const program = gl.createProgram();
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      setWebglSupported(false);
      return undefined;
    }

    gl.useProgram(program);
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

    const mesh = createRibbonMesh(80, 22);

    const posBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, posBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, mesh.positions, gl.STATIC_DRAW);

    const idxBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuffer);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.indices, gl.STATIC_DRAW);

    const aPosLoc = gl.getAttribLocation(program, 'aPos');
    gl.enableVertexAttribArray(aPosLoc);
    gl.vertexAttribPointer(aPosLoc, 2, gl.FLOAT, false, 0, 0);

    const uniforms = {
      uOffset: gl.getUniformLocation(program, 'uOffset'),
      uPanelW: gl.getUniformLocation(program, 'uPanelW'),
      uPanelH: gl.getUniformLocation(program, 'uPanelH'),
      uStep: gl.getUniformLocation(program, 'uStep'),
      uAspect: gl.getUniformLocation(program, 'uAspect'),
      uCurveStrength: gl.getUniformLocation(program, 'uCurveStrength'),
      uWaveAmp: gl.getUniformLocation(program, 'uWaveAmp'),
      uEntrance: gl.getUniformLocation(program, 'uEntrance'),
      uIsShadow: gl.getUniformLocation(program, 'uIsShadow'),
      uTex: gl.getUniformLocation(program, 'uTex'),
    };

    const anisoExt =
      gl.getExtension('EXT_texture_filter_anisotropic') ||
      gl.getExtension('WEBKIT_EXT_texture_filter_anisotropic');
    const maxAniso = anisoExt
      ? Math.min(8, gl.getParameter(anisoExt.MAX_TEXTURE_MAX_ANISOTROPY_EXT))
      : 1;

    let disposed = false;
    const textures = slides.map((slide) => {
      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        1,
        1,
        0,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        new Uint8Array([20, 20, 20, 255]),
      );
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

      const img = new Image();
      img.decoding = 'async';
      img.src = slide.image;
      img.onload = () => {
        if (disposed) return;
        const potSource = toPowerOfTwoCanvas(img);
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, potSource);
        if (potSource instanceof HTMLCanvasElement) {
          gl.generateMipmap(gl.TEXTURE_2D);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        }
        if (anisoExt && maxAniso > 1) {
          gl.texParameterf(gl.TEXTURE_2D, anisoExt.TEXTURE_MAX_ANISOTROPY_EXT, maxAniso);
        }
      };

      return tex;
    });

    let rafId = 0;

    const draw = () => {
      if (disposed) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cssW = Math.max(canvas.clientWidth, 1);
      const cssH = Math.max(canvas.clientHeight, 1);
      const targetW = Math.round(cssW * dpr);
      const targetH = Math.round(cssH * dpr);

      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

      const halfW = cssW / 2;
      const isMobile = cssW <= 640;
      const isTablet = cssW > 640 && cssW <= 960;

      let panelWidthPx = isMobile
        ? cssW * 0.64
        : isTablet
          ? cssW * 0.5
          : Math.min(Math.max(cssW * 0.42, 390), 690);
      let panelHeightPx = panelWidthPx * (935 / 1917);

      // Leave headroom for the ~1.35x dramatic center expansion inside the stage
      const maxHeightPx = cssH * (isMobile ? 0.36 : 0.43);
      if (panelHeightPx > maxHeightPx) {
        panelHeightPx = maxHeightPx;
        panelWidthPx = panelHeightPx * (1917 / 935);
      }

      const gapPx = isMobile ? 8 : Math.max(10, Math.round(cssW * 0.0085));
      const panelW = panelWidthPx / halfW;
      const panelH = panelHeightPx / halfW;
      const step = (panelWidthPx + gapPx) / halfW;
      const curveStrength = isMobile ? 0.56 : isTablet ? 0.66 : 0.76;
      const waveAmp = panelH * (isMobile ? 0.48 : isTablet ? 0.62 : 0.76);

      gl.uniform1f(uniforms.uPanelW, panelW);
      gl.uniform1f(uniforms.uPanelH, panelH);
      gl.uniform1f(uniforms.uStep, step);
      gl.uniform1f(uniforms.uAspect, cssW / cssH);
      gl.uniform1f(uniforms.uCurveStrength, curveStrength);
      gl.uniform1f(uniforms.uWaveAmp, waveAmp);
      gl.uniform1f(uniforms.uEntrance, animRef.current.entrance);
      gl.uniform1i(uniforms.uTex, 0);

      const count = slides.length;
      const drawList = [];
      for (let virtualIdx = -2; virtualIdx <= count + 1; virtualIdx += 1) {
        const offset = virtualIdx - animRef.current.current;
        if (Math.abs(offset) > 2.45) continue;
        drawList.push({
          offset,
          absOffset: Math.abs(offset),
          wrappedIdx: ((virtualIdx % count) + count) % count,
        });
      }

      // Render farthest-to-closest (back-to-front) so distance opacity & subtle center shadow composite cleanly
      drawList.sort((a, b) => b.absOffset - a.absOffset);

      for (let i = 0; i < drawList.length; i += 1) {
        const item = drawList[i];
        const focus = Math.exp(-item.absOffset * item.absOffset * 2.4);

        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, textures[item.wrappedIdx]);
        gl.uniform1f(uniforms.uOffset, item.offset);

        // Subtle feathered depth shadow behind the focused center panel
        if (focus > 0.04) {
          gl.depthMask(false);
          gl.uniform1f(uniforms.uIsShadow, 1.0);
          gl.drawElements(gl.TRIANGLES, mesh.indices.length, gl.UNSIGNED_SHORT, 0);
          gl.depthMask(true);
        }

        gl.uniform1f(uniforms.uIsShadow, 0.0);
        gl.drawElements(gl.TRIANGLES, mesh.indices.length, gl.UNSIGNED_SHORT, 0);
      }

      rafId = window.requestAnimationFrame(draw);
    };

    rafId = window.requestAnimationFrame(draw);

    return () => {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      textures.forEach((t) => gl.deleteTexture(t));
      gl.deleteBuffer(posBuffer);
      gl.deleteBuffer(idxBuffer);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, [reducedMotion, slides, webglSupported]);

  const handlePointerDown = (event) => {
    animRef.current.pointerDown = true;
    animRef.current.pointerMoved = false;
    animRef.current.pointerStartX = event.clientX;
    animRef.current.pointerStartY = event.clientY;
    animRef.current.swipeStartOffset = animRef.current.swipeOffset;
  };

  const handlePointerMove = (event) => {
    if (!animRef.current.pointerDown) return;
    const dx = event.clientX - animRef.current.pointerStartX;
    const dy = event.clientY - animRef.current.pointerStartY;

    if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) {
      animRef.current.pointerMoved = true;
      const width = Math.max(window.innerWidth, 320);
      const deltaSlides = -dx / (width * 0.42);
      animRef.current.swipeOffset = Math.max(
        -slides.length,
        Math.min(slides.length, animRef.current.swipeStartOffset + deltaSlides),
      );
    }
  };

  const handlePointerUp = (event) => {
    if (!animRef.current.pointerDown) return;
    animRef.current.pointerDown = false;

    if (animRef.current.pointerMoved) {
      const snapped = Math.max(
        0,
        Math.min(
          slides.length - 1,
          Math.round(animRef.current.scrollTarget + animRef.current.swipeOffset),
        ),
      );
      animRef.current.swipeOffset = snapped - animRef.current.scrollTarget;
      return;
    }

    const rect = event.currentTarget.getBoundingClientRect();
    const relX = (event.clientX - rect.left) / Math.max(rect.width, 1);

    if (relX < 0.26 && activeIndex > 0) {
      scrollToSlide(activeIndex - 1);
    } else if (relX > 0.74 && activeIndex < slides.length - 1) {
      scrollToSlide(activeIndex + 1);
    } else {
      const activeSlide = slides[activeIndex];
      if (activeSlide) {
        setInspected({
          project: activeSlide.project,
          image: activeSlide.image,
        });
      }
    }
  };

  const handleCloseModal = useCallback(() => setInspected(null), []);

  useEffect(() => {
    if (!inspected) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.requestAnimationFrame(() => closeBtnRef.current?.focus?.());

    const onKey = (e) => {
      if (e.key === 'Escape') handleCloseModal();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [inspected, handleCloseModal]);

  const activeSlide = slides[activeIndex] || slides[0];
  if (!activeSlide) return null;

  return (
    <section
      id="projects"
      data-surface="paper"
      className="proj-canvas-section"
      aria-labelledby="projects-heading"
    >
      {reducedMotion ? (
        <div className="echo-container proj-reduced-wrap">
          <div className="proj-gallery-topbar">
            <span className="proj-micro-label">
              <span className="proj-emerald-dot" aria-hidden="true" />
              <span>FEATURED PROJECTS</span>
            </span>
            <h2 id="projects-heading" className="proj-anchor-display">
              SELECTED WORK
            </h2>
          </div>

          <div className="proj-reduced-grid">
            {items.map((project) => (
              <article key={project.id} className="proj-reduced-item">
                <button
                  type="button"
                  className="proj-reduced-thumb-btn"
                  onClick={() =>
                    setInspected({ project, image: project.images?.dark || project.image })
                  }
                >
                  <img
                    src={project.images?.dark || project.image}
                    alt={`${project.title} preview screenshot`}
                  />
                </button>
                <div className="proj-reduced-body">
                  <span className="proj-micro-label">
                    PROJECT {project.number} / {project.category}
                  </span>
                  <h3 className="proj-reduced-title">{project.title}</h3>
                  <p className="proj-editorial-copy">{project.summary}</p>
                  <div className="proj-action-group">
                    <a
                      href={project.liveUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="proj-paper-btn proj-paper-btn--solid"
                    >
                      <span>Live Demo</span>
                      <ArrowUpRight size={14} aria-hidden="true" />
                    </a>
                    <a
                      href={project.repoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="proj-paper-btn"
                    >
                      <span>GitHub</span>
                      <ArrowUpRight size={14} aria-hidden="true" />
                    </a>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      ) : (
        <div ref={trackRef} className="proj-3d-track">
          <div className="proj-3d-sticky">
            <div className="echo-container proj-3d-hud-top">
              <span className="proj-micro-label">
                <span className="proj-emerald-dot" aria-hidden="true" />
                <span>FEATURED PROJECTS</span>
              </span>
              <span className="proj-micro-label">
                0{activeIndex + 1} / 0{slides.length} — SCROLL TO GLIDE
              </span>
            </div>

            {webglSupported ? (
              <div
                className="proj-3d-stage"
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={() => {
                  animRef.current.pointerDown = false;
                }}
              >
                <canvas
                  ref={canvasRef}
                  className="proj-3d-canvas"
                  aria-label={`Curved 3D project gallery showing ${activeSlide.title}`}
                />
              </div>
            ) : (
              <Css3DCurvedFallback
                slides={slides}
                activeIndex={activeIndex}
                progressRef={currentProgressRef}
                onSelectSlide={scrollToSlide}
                onInspect={setInspected}
              />
            )}

            {/* Minimal centered caption directly underneath the center panel */}
            <div className="proj-3d-caption-wrap">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeSlide.slideId}
                  className="proj-3d-caption"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.22, ease: EASE }}
                >
                  <h3 className="proj-3d-title">{activeSlide.title}</h3>
                  <p className="proj-3d-subtitle">{activeSlide.subtitle}</p>
                  <p className="proj-3d-counter">
                    0{activeIndex + 1} / 0{slides.length}
                  </p>

                  <div className="proj-3d-actions">
                    <a
                      href={activeSlide.project.liveUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Live Demo ↗
                    </a>
                    <span aria-hidden="true">·</span>
                    <a
                      href={activeSlide.project.repoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      GitHub ↗
                    </a>
                    <span aria-hidden="true">·</span>
                    <button
                      type="button"
                      className="proj-3d-details-btn"
                      onClick={() =>
                        setInspected({
                          project: activeSlide.project,
                          image: activeSlide.image,
                        })
                      }
                    >
                      Overview
                    </button>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>

            <div className="echo-container proj-3d-hud-bottom">
              <h2 id="projects-heading" className="proj-anchor-display">
                SELECTED WORK
              </h2>

              <div className="proj-3d-progress-group">
                <div className="proj-3d-progress-rail" aria-hidden="true">
                  <span ref={progressBarRef} className="proj-3d-progress-fill" />
                </div>

                <div className="proj-3d-dots" role="tablist" aria-label="Select project view">
                  {slides.map((slide, idx) => {
                    const isCurrent = idx === activeIndex;
                    return (
                      <button
                        key={slide.slideId}
                        type="button"
                        role="tab"
                        aria-selected={isCurrent}
                        aria-label={`Show ${slide.title} (${idx + 1} of ${slides.length})`}
                        className={isCurrent ? 'proj-3d-dot proj-3d-dot--active' : 'proj-3d-dot'}
                        onClick={() => scrollToSlide(idx)}
                      />
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      <AnimatePresence>
        {inspected ? (
          <motion.div
            key="proj-inspect-backdrop"
            className="echo-modal-backdrop"
            role="dialog"
            aria-modal="true"
            aria-labelledby="proj-inspect-title"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.26, ease: EASE }}
            onClick={handleCloseModal}
          >
            <motion.div
              className="echo-modal-dialog"
              initial={{ opacity: 0, scale: 0.95, y: 14 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              transition={{ duration: 0.34, ease: EASE }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="echo-modal-header">
                <div>
                  <p className="echo-eyebrow">
                    PROJECT {inspected.project.number} / {inspected.project.category}
                  </p>
                  <h3 id="proj-inspect-title" className="echo-modal-title">
                    {inspected.project.title}
                  </h3>
                  <p className="echo-eyebrow">{inspected.project.tagline}</p>
                </div>

                <button
                  ref={closeBtnRef}
                  type="button"
                  className="echo-modal-close"
                  onClick={handleCloseModal}
                  aria-label="Close project preview"
                >
                  <X size={18} aria-hidden="true" />
                </button>
              </div>

              <div className="proj-inspect-media">
                <img
                  src={inspected.image}
                  alt={`${inspected.project.title} full interface screenshot`}
                  className="proj-inspect-img"
                />
              </div>

              <p className="proj-inspect-summary">{inspected.project.summary}</p>

              <div className="echo-modal-footer">
                <div className="proj-inspect-variants">
                  {inspected.project.images ? (
                    <>
                      <button
                        type="button"
                        className={
                          inspected.image === inspected.project.images.dark
                            ? 'echo-btn echo-btn--solid echo-btn--sm'
                            : 'echo-btn echo-btn--sm'
                        }
                        onClick={() =>
                          setInspected((prev) => ({
                            ...prev,
                            image: prev.project.images.dark,
                          }))
                        }
                      >
                        Dark View
                      </button>
                      <button
                        type="button"
                        className={
                          inspected.image === inspected.project.images.light
                            ? 'echo-btn echo-btn--solid echo-btn--sm'
                            : 'echo-btn echo-btn--sm'
                        }
                        onClick={() =>
                          setInspected((prev) => ({
                            ...prev,
                            image: prev.project.images.light,
                          }))
                        }
                      >
                        Light View
                      </button>
                    </>
                  ) : null}
                </div>

                <div className="echo-cert-actions">
                  <a
                    href={inspected.project.liveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="echo-btn echo-btn--solid echo-btn--sm"
                  >
                    <span>Live Demo</span>
                    <ArrowUpRight size={14} aria-hidden="true" />
                  </a>
                  <a
                    href={inspected.project.repoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="echo-btn echo-btn--sm"
                  >
                    <span>GitHub</span>
                    <ArrowUpRight size={14} aria-hidden="true" />
                  </a>
                </div>
              </div>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </section>
  );
}
