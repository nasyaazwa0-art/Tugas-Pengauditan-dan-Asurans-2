import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ZONES } from '../data/factoryData';
import { AppMode, CameraPresetId, ZoneId } from '../types/factory';
import { buildFactoryWorld } from './models';
import { createProceduralTextures } from './proceduralTextures';

interface FactorySceneProps {
  isTitleScreen: boolean;
  mode: AppMode;
  activeStep: number;
  isPlaying: boolean;
  simSpeed: number;
  cameraPreset: CameraPresetId;
  resolvedAuditIds: string[];
  onSelectZone: (zoneId: ZoneId) => void;
  onSelectAuditCase: (auditCaseId: string) => void;
  onStepAutoAdvance: () => void;
}

// Module-scope scratch math objects (zero GC inside animation loop)
const _camGoalPos = new THREE.Vector3(24, 21, 26);
const _camGoalTarget = new THREE.Vector3(0, 0.5, 0);
const _cartPos = new THREE.Vector3();
const _cartLook = new THREE.Vector3();
const _pointer = new THREE.Vector2();

const OVERVIEW_CAM = {
  pos: [24, 21, 26] as [number, number, number],
  target: [0, 0.5, 0] as [number, number, number],
};

// Stage-to-path spline parameter t mapping (6 zones around the U-turn)
const STAGE_PATH_T = [0.0, 0.22, 0.44, 0.62, 0.81, 0.99];

export default function FactoryScene({
  isTitleScreen,
  mode,
  activeStep,
  isPlaying,
  simSpeed,
  cameraPreset,
  resolvedAuditIds,
  onSelectZone,
  onSelectAuditCase,
  onStepAutoAdvance,
}: FactorySceneProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);

  // Sync latest React props to refs so the WebGL loop never restarts on UI updates
  const stateRef = useRef({
    isTitleScreen,
    mode,
    activeStep,
    isPlaying,
    simSpeed,
    cameraPreset,
    resolvedAuditIds,
  });
  stateRef.current = {
    isTitleScreen,
    mode,
    activeStep,
    isPlaying,
    simSpeed,
    cameraPreset,
    resolvedAuditIds,
  };

  const callbacksRef = useRef({
    onSelectZone,
    onSelectAuditCase,
    onStepAutoAdvance,
  });
  callbacksRef.current = {
    onSelectZone,
    onSelectAuditCase,
    onStepAutoAdvance,
  };

  const cameraTransitionActiveRef = useRef(false);

  // Trigger smooth camera preset glide whenever cameraPreset changes
  useEffect(() => {
    if (cameraPreset === 'overview') {
      _camGoalPos.set(...OVERVIEW_CAM.pos);
      _camGoalTarget.set(...OVERVIEW_CAM.target);
    } else {
      const z = ZONES[cameraPreset];
      _camGoalPos.set(...z.cameraPos);
      _camGoalTarget.set(...z.cameraTarget);
    }
    cameraTransitionActiveRef.current = true;
  }, [cameraPreset]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // 1. Hardware vs Software WebGL probe (renderer string only, never UA)
    const isSoftwareGl = (() => {
      try {
        const probeCanvas = document.createElement('canvas');
        const gl = probeCanvas.getContext('webgl2');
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

    // 2. Renderer setup
    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    // 3. Scene, Camera & Horizon-Matched Fog
    const scene = new THREE.Scene();
    const bgColor = new THREE.Color(0x0e1319);
    scene.background = bgColor;
    scene.fog = new THREE.FogExp2(0x0e1319, 0.0115);

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    // Narrow-FOV isometric feel (28 deg) preserves crisp architectural proportions
    const camera = new THREE.PerspectiveCamera(28, width / height, 0.5, 160);
    camera.position.set(...OVERVIEW_CAM.pos);

    // 4. Mandatory Studio Environment Map (RoomEnvironment + PMREMGenerator)
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    // 5. Three-Point Warm/Cool Studio Lighting Rig
    const hemiLight = new THREE.HemisphereLight(0xcfe4ff, 0x262930, 0.72);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff1dc, 2.2);
    keyLight.position.set(22, 32, 20);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.width = 2048;
    keyLight.shadow.mapSize.height = 2048;
    keyLight.shadow.camera.near = 6;
    keyLight.shadow.camera.far = 85;
    keyLight.shadow.camera.left = -24;
    keyLight.shadow.camera.right = 24;
    keyLight.shadow.camera.top = 18;
    keyLight.shadow.camera.bottom = -18;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.025;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x93c5fd, 0.85);
    rimLight.position.set(-24, 18, -22);
    scene.add(rimLight);

    // 6. Controls with Exponential Damping
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...OVERVIEW_CAM.target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 11;
    controls.maxDistance = 54;
    controls.minPolarAngle = 0.25;
    controls.maxPolarAngle = Math.PI / 2.22;
    controls.autoRotateSpeed = 0.55;

    controls.addEventListener('start', () => {
      // Cancel scripted transition immediately so manual orbit never fights user
      cameraTransitionActiveRef.current = false;
    });

    // 7. Build Procedural Textures & Composite 3D Factory Models
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const textures = createProceduralTextures(maxAniso);
    const factory = buildFactoryWorld(scene, textures, !isSoftwareGl);

    // U-Shaped Material Flow Spline across the 6 zones
    const flowPath = new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(-12, 0, -5.5),
        new THREE.Vector3(0, 0, -5.5),
        new THREE.Vector3(12, 0, -5.5),
        new THREE.Vector3(12, 0, 5.5),
        new THREE.Vector3(0, 0, 5.5),
        new THREE.Vector3(-12, 0, 5.5),
      ],
      false,
      'catmullrom',
      0.18
    );

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // 8. Layer-1 Raycasting (hover & click without heavy mesh traversal)
    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);

    let pointerDownPos = { x: 0, y: 0 };
    let lastHoverTime = 0;

    const updatePointerNdc = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      _pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const onPointerMove = (e: PointerEvent) => {
      if (stateRef.current.isTitleScreen) return;
      const now = performance.now();
      if (now - lastHoverTime < 50) return;
      lastHoverTime = now;

      updatePointerNdc(e);
      raycaster.setFromCamera(_pointer, camera);
      const hits = raycaster.intersectObjects(factory.animated.clickProxies, false);
      renderer.domElement.style.cursor = hits.length > 0 ? 'pointer' : 'grab';
    };

    const onPointerUp = (e: PointerEvent) => {
      if (stateRef.current.isTitleScreen) return;
      const dx = e.clientX - pointerDownPos.x;
      const dy = e.clientY - pointerDownPos.y;
      if (dx * dx + dy * dy > 36) return; // Ignore orbit drag releases

      updatePointerNdc(e);
      raycaster.setFromCamera(_pointer, camera);
      const hits = raycaster.intersectObjects(factory.animated.clickProxies, false);
      if (hits.length === 0) return;

      // Prioritize audit markers if in audit mode
      if (stateRef.current.mode === 'audit') {
        const auditHit = hits.find((h) => h.object.userData.type === 'audit');
        if (auditHit) {
          callbacksRef.current.onSelectAuditCase(auditHit.object.userData.auditCaseId);
          return;
        }
      }

      const zoneHit = hits.find((h) => h.object.userData.type === 'zone');
      if (zoneHit) {
        callbacksRef.current.onSelectZone(zoneHit.object.userData.zoneId);
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    // 9. Resize & WebGL Context Lost Handling
    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    // 10. Continuous Animation Loop (with clamped dt & afterDraw for Software WebGL)
    let frameId = 0;
    let disposed = false;
    let lastTime = performance.now();
    let cartT = 0;
    let stepAutoTimer = 0;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const s = stateRef.current;

      // Auto-rotate gently on Title Screen only (skip on software WebGL)
      controls.autoRotate = s.isTitleScreen && !isSoftwareGl;

      // Smooth damped camera preset transitions
      if (cameraTransitionActiveRef.current) {
        camera.position.x = THREE.MathUtils.damp(camera.position.x, _camGoalPos.x, 5.2, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, _camGoalPos.y, 5.2, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, _camGoalPos.z, 5.2, dt);

        controls.target.x = THREE.MathUtils.damp(controls.target.x, _camGoalTarget.x, 5.2, dt);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, _camGoalTarget.y, 5.2, dt);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, _camGoalTarget.z, 5.2, dt);

        if (
          camera.position.distanceToSquared(_camGoalPos) < 0.02 &&
          controls.target.distanceToSquared(_camGoalTarget) < 0.02
        ) {
          cameraTransitionActiveRef.current = false;
        }
      }

      controls.update();

      // Animate Machinery (Table Saw Blade, Kiln Dry Glow, Sewing Machine Wheel)
      const timeSec = now * 0.001;
      factory.animated.sawBlades.forEach((blade) => {
        blade.rotation.x += dt * 18;
      });
      factory.animated.sewingWheels.forEach((wheel) => {
        wheel.rotation.x += dt * 9;
      });
      factory.animated.kilnGlows.forEach((mat) => {
        mat.emissiveIntensity = 1.15 + Math.sin(timeSec * 2.4) * 0.35;
      });

      // Animate Flow Cart along U-turn production line
      const targetT = STAGE_PATH_T[Math.min(s.activeStep, STAGE_PATH_T.length - 1)];
      const prevCartT = cartT;
      cartT = THREE.MathUtils.damp(cartT, targetT, 2.6 * s.simSpeed, dt);

      flowPath.getPointAt(THREE.MathUtils.clamp(cartT, 0, 1), _cartPos);
      flowPath.getPointAt(THREE.MathUtils.clamp(cartT + 0.01, 0, 1), _cartLook);
      factory.animated.flowCart.position.set(_cartPos.x, 0, _cartPos.z);

      const moveDelta = Math.abs(cartT - prevCartT);
      if (moveDelta > 0.0002) {
        const targetYaw = Math.atan2(_cartLook.x - _cartPos.x, _cartLook.z - _cartPos.z) - Math.PI / 2;
        factory.animated.flowCart.rotation.y = targetYaw;
        factory.animated.cartWheels.forEach((w) => {
          w.rotation.z -= moveDelta * 45;
        });
      }

      // Swap visible payload on flow cart depending on active manufacturing stage
      const p = factory.animated.cartPayloads;
      p.raw.visible = s.activeStep === 0;
      p.cut.visible = s.activeStep === 1 || s.activeStep === 2;
      p.frame.visible = s.activeStep === 3;
      p.sofa.visible = s.activeStep >= 4;

      // Auto-advance simulation stages when Playing in Simulation mode
      if (!s.isTitleScreen && s.mode === 'simulation' && s.isPlaying) {
        stepAutoTimer += dt * s.simSpeed;
        if (stepAutoTimer >= 4.2) {
          stepAutoTimer = 0;
          callbacksRef.current.onStepAutoAdvance();
        }
      } else {
        stepAutoTimer = 0;
      }

      // Animate Audit Beacons in Audit Mode
      factory.animated.auditMarkers.forEach((marker, caseId) => {
        marker.visible = !s.isTitleScreen && s.mode === 'audit';
        if (marker.visible) {
          const isResolved = s.resolvedAuditIds.includes(caseId);
          const { diamond, ring, markerMat, resolvedMat } = marker.userData;
          diamond.material = isResolved ? resolvedMat : markerMat;
          ring.material = isResolved ? resolvedMat : markerMat;
          diamond.rotation.y += dt * 1.8;
          diamond.position.y = 0.45 + Math.sin(timeSec * 2.8) * 0.14;
        }
      });

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    if (isSoftwareGl) {
      renderer.render(scene, camera);
      afterDraw(tick);
    } else {
      frameId = requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      controls.dispose();
      factory.dispose();
      textures.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return <div ref={mountRef} className="fixed inset-0 w-screen h-screen overflow-hidden" />;
}
