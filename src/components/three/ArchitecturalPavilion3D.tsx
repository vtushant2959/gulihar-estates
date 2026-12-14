import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ChevronDown, ChevronUp, RotateCcw } from 'lucide-react';

type CameraPreset = 'overview' | 'courtyard' | 'elevation';
type MoodPreset = 'afternoon' | 'dusk';

const CAMERA_TARGETS: Record<
  CameraPreset,
  { pos: [number, number, number]; target: [number, number, number]; label: string }
> = {
  overview: {
    pos: [12.5, 7.2, 13.5],
    target: [0, 1.3, 0],
    label: 'Estate Overview',
  },
  courtyard: {
    pos: [8.4, 3.7, 10.8],
    target: [-0.4, 1.9, -0.5],
    label: 'Courtyard View',
  },
  elevation: {
    pos: [-11.5, 3.8, 9.2],
    target: [0.4, 1.5, 0],
    label: 'Facade Elevation',
  },
};

function createStoneTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#B8A890';
    ctx.fillRect(0, 0, 512, 512);
    // Subtle travertine courses
    for (let y = 0; y < 512; y += 32) {
      ctx.fillStyle = y % 64 === 0 ? 'rgba(138,124,104,0.34)' : 'rgba(208,194,172,0.22)';
      ctx.fillRect(0, y, 512, 31);
      ctx.fillStyle = 'rgba(84,76,64,0.26)';
      ctx.fillRect(0, y + 31, 512, 1);
    }
    for (let i = 0; i < 1600; i++) {
      const x = (i * 73) % 512;
      const y = (i * 197) % 512;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(120,112,96,0.08)' : 'rgba(255,252,245,0.1)';
      ctx.fillRect(x, y, 6, 2);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  return tex;
}

function createWaterBumpTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 6) {
      const shade = Math.floor(120 + Math.sin(y * 0.25) * 20);
      ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
      ctx.fillRect(0, y, 256, 3);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  return tex;
}

function buildSculpturalTree(
  barkMat: THREE.MeshStandardMaterial,
  foliageMatA: THREE.MeshStandardMaterial,
  foliageMatB: THREE.MeshStandardMaterial
): THREE.Group {
  const tree = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 1.5, 10), barkMat);
  trunk.position.y = 0.75;
  trunk.castShadow = true;
  tree.add(trunk);

  const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 0.8, 8), barkMat);
  branch.position.set(0.22, 1.45, 0.08);
  branch.rotation.z = -0.55;
  tree.add(branch);

  const crowns: Array<[number, number, number, number, THREE.MeshStandardMaterial]> = [
    [0, 2.0, 0, 0.78, foliageMatA],
    [0.48, 1.82, 0.16, 0.56, foliageMatB],
    [-0.38, 1.78, -0.22, 0.52, foliageMatB],
    [0.12, 2.38, -0.1, 0.48, foliageMatA],
  ];
  crowns.forEach(([x, y, z, r, mat]) => {
    const sphere = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), mat);
    sphere.position.set(x, y, z);
    sphere.scale.set(1.15, 0.72, 1.05);
    sphere.castShadow = true;
    tree.add(sphere);
  });

  return tree;
}

export function ArchitecturalPavilion3D() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('overview');
  const [mood, setMood] = useState<MoodPreset>('dusk');
  const [dockOpen, setDockOpen] = useState(true);
  const [webglReady, setWebglReady] = useState(true);

  const presetRef = useRef<{
    applyCamera: (preset: CameraPreset) => void;
    applyMood: (m: MoodPreset) => void;
  } | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // Software WebGL guard (probes GPU renderer string, never UA)
    const isSoftwareGl = (() => {
      try {
        const probeCanvas = document.createElement('canvas');
        const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param) || '');
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        preserveDrawingBuffer: true,
      });
    } catch {
      setWebglReady(false);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    let lastWidth = Math.max(300, Math.floor(container.clientWidth || 960));
    let lastHeight = Math.max(320, Math.floor(container.clientHeight || 520));
    renderer.setSize(lastWidth, lastHeight);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const duskBg = new THREE.Color('#191C19');
    const afternoonBg = new THREE.Color('#DED8CC');
    scene.background = duskBg.clone();
    scene.fog = new THREE.Fog('#191C19', 22, 52);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(38, lastWidth / lastHeight, 0.1, 100);
    camera.position.set(...CAMERA_TARGETS.overview.pos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...CAMERA_TARGETS.overview.target);
    controls.enablePan = false;
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 7;
    controls.maxDistance = 24;
    controls.maxPolarAngle = Math.PI / 2 - 0.06;
    controls.minPolarAngle = 0.28;
    controls.update();

    // Balanced warm/cool studio lighting rig
    const hemiLight = new THREE.HemisphereLight('#A8BCCF', '#2E2A23', 0.78);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight('#FFD9B3', 1.85);
    keyLight.position.set(11, 15, 9);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.left = -12;
    keyLight.shadow.camera.right = 12;
    keyLight.shadow.camera.top = 12;
    keyLight.shadow.camera.bottom = -12;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#B79A69', 0.85);
    rimLight.position.set(-10, 6, -9);
    scene.add(rimLight);

    const interiorGlowLight = new THREE.PointLight('#FFAE5A', 8.0, 13, 1.4);
    interiorGlowLight.position.set(-0.5, 1.85, -0.4);
    scene.add(interiorGlowLight);

    // Procedural Textures
    const stoneTex = createStoneTexture();
    stoneTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    const waterBump = createWaterBumpTexture();

    // Shared PBR Materials with distinct roughness & metalness contrast
    const limestoneMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: stoneTex,
      roughness: 0.82,
      metalness: 0.04,
    });
    const darkBronzeMat = new THREE.MeshStandardMaterial({
      color: '#2A2723',
      roughness: 0.34,
      metalness: 0.82,
    });
    const champagneTrimMat = new THREE.MeshStandardMaterial({
      color: '#B79A69',
      roughness: 0.28,
      metalness: 0.88,
    });
    const warmTimberMat = new THREE.MeshStandardMaterial({
      color: '#6E4C32',
      roughness: 0.62,
      metalness: 0.05,
    });
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: '#22282B',
      roughness: 0.1,
      metalness: 0.15,
      transparent: true,
      opacity: 0.42,
      clearcoat: 1.0,
      depthWrite: false,
    });
    const interiorPlasterMat = new THREE.MeshStandardMaterial({
      color: '#EFE5D1',
      roughness: 0.88,
      metalness: 0.0,
      emissive: '#9B6E3A',
      emissiveIntensity: 0.45,
    });
    const basaltDeckMat = new THREE.MeshStandardMaterial({
      color: '#2B2D2A',
      roughness: 0.72,
      metalness: 0.08,
    });
    const lawnMat = new THREE.MeshStandardMaterial({
      color: '#252C22',
      roughness: 0.96,
      metalness: 0.0,
    });
    const waterMat = new THREE.MeshPhysicalMaterial({
      color: '#12181A',
      roughness: 0.16,
      metalness: 0.1,
      bumpMap: waterBump,
      bumpScale: 0.018,
      clearcoat: 0.7,
    });
    const barkMat = new THREE.MeshStandardMaterial({ color: '#4B4036', roughness: 0.92 });
    const foliageMatA = new THREE.MeshStandardMaterial({ color: '#45523D', roughness: 0.88 });
    const foliageMatB = new THREE.MeshStandardMaterial({ color: '#58664D', roughness: 0.84 });

    // Extended Landscape Terrain (no boxed void)
    const groundPlane = new THREE.Mesh(new THREE.CircleGeometry(46, 48), lawnMat);
    groundPlane.rotation.x = -Math.PI / 2;
    groundPlane.position.y = 0;
    groundPlane.receiveShadow = true;
    scene.add(groundPlane);

    // Composite Architectural Villa Pavilion Group (12+ distinct parts)
    const estateGroup = new THREE.Group();
    scene.add(estateGroup);

    // 1. Stepped Basalt Arrival Plinth (offset >= 0.02 above terrain)
    const basePlinth = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.32, 9.2), basaltDeckMat);
    basePlinth.position.set(0, 0.16, 0);
    basePlinth.receiveShadow = true;
    basePlinth.castShadow = true;
    estateGroup.add(basePlinth);

    const upperDeck = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.18, 6.4), limestoneMat);
    upperDeck.position.set(-0.4, 0.41, -0.8);
    upperDeck.receiveShadow = true;
    estateGroup.add(upperDeck);

    // 2. Tranquil Reflecting Pool (disjoint Y height, no Z-fighting)
    const poolBasin = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.16, 2.5), basaltDeckMat);
    poolBasin.position.set(0.9, 0.34, 2.7);
    estateGroup.add(poolBasin);

    const poolWater = new THREE.Mesh(new THREE.PlaneGeometry(6.8, 2.1), waterMat);
    poolWater.rotation.x = -Math.PI / 2;
    poolWater.position.set(0.9, 0.43, 2.7);
    estateGroup.add(poolWater);

    // 3. Monolithic Limestone Structural Cores (West & North Feature Walls)
    const westMonolith = new THREE.Mesh(new THREE.BoxGeometry(2.4, 3.6, 4.4), limestoneMat);
    westMonolith.position.set(-3.6, 2.22, -1.2);
    westMonolith.castShadow = true;
    westMonolith.receiveShadow = true;
    estateGroup.add(westMonolith);

    const northFeatureWall = new THREE.Mesh(new THREE.BoxGeometry(5.6, 3.2, 0.55), limestoneMat);
    northFeatureWall.position.set(0.2, 2.02, -3.2);
    northFeatureWall.castShadow = true;
    northFeatureWall.receiveShadow = true;
    estateGroup.add(northFeatureWall);

    // 4. Warm Illuminated Interior Living Core (Visible through floor-to-ceiling glazing)
    const interiorBack = new THREE.Mesh(new THREE.BoxGeometry(4.8, 2.6, 0.25), interiorPlasterMat);
    interiorBack.position.set(-0.2, 1.8, -2.7);
    estateGroup.add(interiorBack);

    const hearthWall = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.4, 0.65), limestoneMat);
    hearthWall.position.set(-1.7, 1.7, -1.7);
    estateGroup.add(hearthWall);

    // 5. Cantilevered Dark Bronze Main Roof Slab + Warm Timber Soffit
    const roofFascia = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.46, 5.6), darkBronzeMat);
    roofFascia.position.set(-0.1, 3.46, -0.8);
    roofFascia.castShadow = true;
    roofFascia.receiveShadow = true;
    estateGroup.add(roofFascia);

    const timberSoffit = new THREE.Mesh(new THREE.BoxGeometry(8.5, 0.08, 5.3), warmTimberMat);
    timberSoffit.position.set(-0.1, 3.2, -0.8);
    estateGroup.add(timberSoffit);

    // 6. Upper Mezzanine Pavilion Volume (Secondary silhouette)
    const upperVolume = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.9, 3.6), limestoneMat);
    upperVolume.position.set(-1.5, 4.62, -1.5);
    upperVolume.castShadow = true;
    upperVolume.receiveShadow = true;
    estateGroup.add(upperVolume);

    const upperCanopy = new THREE.Mesh(new THREE.BoxGeometry(5.4, 0.26, 4.3), darkBronzeMat);
    upperCanopy.position.set(-1.3, 5.65, -1.4);
    upperCanopy.castShadow = true;
    estateGroup.add(upperCanopy);

    // 7. Floor-to-Ceiling Glazing Panels + Champagne Bronze Mullions
    const frontGlass = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 2.7), glassMat);
    frontGlass.position.set(0.2, 1.85, 1.25);
    frontGlass.renderOrder = 2;
    estateGroup.add(frontGlass);

    const eastGlass = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 2.7), glassMat);
    eastGlass.rotation.y = Math.PI / 2;
    eastGlass.position.set(3.0, 1.85, -0.65);
    eastGlass.renderOrder = 2;
    estateGroup.add(eastGlass);

    const mullionGeo = new THREE.BoxGeometry(0.08, 2.72, 0.12);
    [-2.5, -1.1, 0.3, 1.7, 3.0].forEach((x) => {
      const mullion = new THREE.Mesh(mullionGeo, darkBronzeMat);
      mullion.position.set(x, 1.86, 1.28);
      estateGroup.add(mullion);
    });

    // Champagne gold architectural accent edge along cantilevered overhang
    const goldEdge = new THREE.Mesh(new THREE.BoxGeometry(8.84, 0.05, 5.64), champagneTrimMat);
    goldEdge.position.set(-0.1, 3.26, -0.8);
    estateGroup.add(goldEdge);

    // 8. Sculptural Courtyard Trees & Stepping Stones
    const treePositions: Array<[number, number, number, number]> = [
      [4.5, 0.0, 0.6, 1.05],
      [-5.1, 0.0, 2.2, 0.88],
      [4.2, 0.0, -3.5, 0.95],
    ];
    treePositions.forEach(([x, y, z, scale]) => {
      const tree = buildSculpturalTree(barkMat, foliageMatA, foliageMatB);
      tree.position.set(x, y, z);
      tree.scale.setScalar(scale);
      estateGroup.add(tree);
    });

    const stepGeo = new THREE.BoxGeometry(0.95, 0.06, 0.52);
    for (let i = 0; i < 4; i++) {
      const step = new THREE.Mesh(stepGeo, limestoneMat);
      step.position.set(-3.55, 0.35, 1.5 + i * 0.72);
      step.receiveShadow = true;
      estateGroup.add(step);
    }

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Smooth camera transition targets (pre-allocated scratch vectors, zero GC)
    const desiredCamPos = new THREE.Vector3(...CAMERA_TARGETS.overview.pos);
    const desiredLookAt = new THREE.Vector3(...CAMERA_TARGETS.overview.target);
    let transitioning = false;

    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let disposed = false;
    let lastTime = performance.now();

    function afterDraw(cb: () => void) {
      if (disposed) return;
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (gl && typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) {
            if (sync) gl.deleteSync(sync);
            return;
          }
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      } else {
        frameId = window.setTimeout(cb, 80);
      }
    }

    function requestRender() {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        if (disposed) return;
        renderDirty = false;
        const now = performance.now();
        const dt = Math.min((now - lastTime) / 1000, 0.08);
        lastTime = now;

        if (transitioning) {
          const factor = isSoftwareGl ? 1 : 1 - Math.exp(-6.5 * dt);
          camera.position.lerp(desiredCamPos, factor);
          controls.target.lerp(desiredLookAt, factor);
          if (
            camera.position.distanceTo(desiredCamPos) < 0.05 &&
            controls.target.distanceTo(desiredLookAt) < 0.05
          ) {
            camera.position.copy(desiredCamPos);
            controls.target.copy(desiredLookAt);
            transitioning = false;
          } else {
            renderDirty = true;
          }
        }

        controls.update();
        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (renderDirty) requestRender();
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    }

    const onControlStart = () => {
      transitioning = false;
    };
    const onControlChange = () => {
      requestRender();
    };
    controls.addEventListener('start', onControlStart);
    controls.addEventListener('change', onControlChange);

    presetRef.current = {
      applyCamera: (preset: CameraPreset) => {
        const cfg = CAMERA_TARGETS[preset];
        desiredCamPos.set(...cfg.pos);
        desiredLookAt.set(...cfg.target);
        transitioning = true;
        requestRender();
      },
      applyMood: (m: MoodPreset) => {
        if (m === 'dusk') {
          scene.background = duskBg.clone();
          scene.fog = new THREE.Fog('#191C19', 22, 52);
          keyLight.color.set('#FFD9B3');
          keyLight.intensity = 1.85;
          hemiLight.intensity = 0.78;
          interiorGlowLight.intensity = 8.0;
          interiorPlasterMat.emissiveIntensity = 0.62;
          renderer.toneMappingExposure = 1.15;
        } else {
          scene.background = afternoonBg.clone();
          scene.fog = new THREE.Fog('#DED8CC', 24, 56);
          keyLight.color.set('#FFF4E0');
          keyLight.intensity = 2.4;
          hemiLight.intensity = 1.15;
          interiorGlowLight.intensity = 1.4;
          interiorPlasterMat.emissiveIntensity = 0.12;
          renderer.toneMappingExposure = 1.05;
        }
        requestRender();
      },
    };

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry || disposed) return;
      const w = Math.max(300, Math.floor(entry.contentRect.width));
      const h = Math.max(320, Math.floor(entry.contentRect.height));
      if (w === lastWidth && h === lastHeight) return;
      lastWidth = w;
      lastHeight = h;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      renderer.render(scene, camera);
      requestRender();
    });
    resizeObserver.observe(container);

    // Re-present frame whenever the 3D section scrolls into view
    const intersectionObserver = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting) && !disposed) {
          requestRender();
        }
      },
      { threshold: 0.05 }
    );
    intersectionObserver.observe(container);

    // Draw initial frame immediately so first paint is never blank
    renderer.render(scene, camera);
    requestRender();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      controls.removeEventListener('start', onControlStart);
      controls.removeEventListener('change', onControlChange);
      controls.dispose();

      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach((mat) => mat.dispose());
          } else {
            obj.material.dispose();
          }
        }
      });
      stoneTex.dispose();
      waterBump.dispose();
      envTarget.dispose();
      renderer.dispose();
      presetRef.current = null;
    };
  }, []);

  const handleCameraChange = (preset: CameraPreset) => {
    setCameraPreset(preset);
    presetRef.current?.applyCamera(preset);
  };

  const handleMoodChange = (nextMood: MoodPreset) => {
    setMood(nextMood);
    presetRef.current?.applyMood(nextMood);
  };

  return (
    <div
      data-testid="architectural-pavilion-3d"
      data-camera={cameraPreset}
      data-mood={mood}
      className="relative h-[460px] w-full overflow-hidden border border-[#F5F2EA]/12 bg-[#191C19] sm:h-[540px] lg:h-[600px]"
    >
      {/* Dedicated WebGL Mount Container (Unobstructed Center Viewport) */}
      {webglReady ? (
        <div
          ref={containerRef}
          className="h-full w-full cursor-grab active:cursor-grabbing"
          aria-label="Interactive 3D architectural courtyard pavilion massing study. Drag to orbit and scroll to zoom."
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center p-8 text-center text-sm text-[#A7A49B]">
          Interactive 3D architectural view requires WebGL support in your browser.
        </div>
      )}

      {/* Minimal Top-Left Specification Caption (Zero Occlusion, No backdrop-blur) */}
      <div className="pointer-events-none absolute left-5 top-5 bg-[#171917]/88 px-4 py-2.5 text-[#F5F2EA]">
        <p className="font-mono text-[11px] tracking-[0.1em] text-[#B79A69]">
          SPATIAL MASSING STUDY
        </p>
        <p className="mt-0.5 font-serif text-lg">Limestone &amp; Bronze Courtyard Pavilion</p>
      </div>

      {/* Collapsible Bottom Control Dock (Solid rgba, no backdrop-filter over WebGL) */}
      <div className="absolute bottom-4 left-1/2 z-10 w-[min(680px,94%)] -translate-x-1/2">
        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => setDockOpen((v) => !v)}
            aria-expanded={dockOpen}
            className="inline-flex items-center gap-1.5 border border-b-0 border-[#F5F2EA]/18 bg-[#171917]/94 px-3.5 py-1.5 text-[11px] font-medium tracking-wide text-[#F5F2EA] hover:text-[#B79A69]"
          >
            {dockOpen ? (
              <>
                <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Hide Controls</span>
              </>
            ) : (
              <>
                <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Show Controls</span>
              </>
            )}
          </button>
        </div>

        {dockOpen && (
          <div className="flex flex-wrap items-center justify-between gap-3 border border-[#F5F2EA]/18 bg-[#171917]/94 px-4 py-3 text-xs text-[#F5F2EA]">
            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Camera angles">
              {(Object.keys(CAMERA_TARGETS) as CameraPreset[]).map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => handleCameraChange(key)}
                  className={`whitespace-nowrap px-3 py-1.5 transition-colors ${
                    cameraPreset === key
                      ? 'bg-[#B79A69] font-medium text-[#171917]'
                      : 'bg-[#262925] text-[#F5F2EA]/85 hover:text-white'
                  }`}
                >
                  {CAMERA_TARGETS[key].label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1" role="group" aria-label="Lighting mood">
                <button
                  type="button"
                  onClick={() => handleMoodChange('dusk')}
                  className={`whitespace-nowrap px-3 py-1.5 transition-colors ${
                    mood === 'dusk'
                      ? 'bg-[#F5F2EA] font-medium text-[#171917]'
                      : 'bg-[#262925] text-[#F5F2EA]/85 hover:text-white'
                  }`}
                >
                  Dusk
                </button>
                <button
                  type="button"
                  onClick={() => handleMoodChange('afternoon')}
                  className={`whitespace-nowrap px-3 py-1.5 transition-colors ${
                    mood === 'afternoon'
                      ? 'bg-[#F5F2EA] font-medium text-[#171917]'
                      : 'bg-[#262925] text-[#F5F2EA]/85 hover:text-white'
                  }`}
                >
                  Daylight
                </button>
              </div>

              <button
                type="button"
                aria-label="Reset 3D camera view"
                onClick={() => handleCameraChange('overview')}
                className="inline-flex h-8 w-8 items-center justify-center bg-[#262925] text-[#F5F2EA] hover:text-[#B79A69]"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
