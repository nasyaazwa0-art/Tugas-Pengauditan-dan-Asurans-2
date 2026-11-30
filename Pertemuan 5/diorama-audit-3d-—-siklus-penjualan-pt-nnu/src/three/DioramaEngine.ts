import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  CAMERA_PRESETS,
  CameraPresetId,
  DIORAMA_ITEMS,
  FilterGroup,
} from '../data/auditData';
import { buildAuditDiorama, DioramaDynamicHandles } from './dioramaModels';
import { createDioramaTextures, DioramaTexturePack } from './proceduralTextures';

// Pre-allocated scratch math helpers — zero GC in animation loop
const _vec3 = new THREE.Vector3();
const _projVec = new THREE.Vector3();
const _targetPos = new THREE.Vector3();
const _desiredCamPos = new THREE.Vector3();
const _colorA = new THREE.Color();
const _colorB = new THREE.Color();

export interface DioramaCallbacks {
  onSelectItem: (itemId: string | null) => void;
  onHoverItem: (itemId: string | null) => void;
  onContextLostChange?: (lost: boolean) => void;
}

export class DioramaEngine {
  private container: HTMLElement;
  private callbacks: DioramaCallbacks;
  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private orthoCamera: THREE.OrthographicCamera;
  private perspCamera: THREE.PerspectiveCamera;
  private activeCamera: THREE.OrthographicCamera | THREE.PerspectiveCamera;
  private cameraMode: 'iso' | 'persp' = 'iso';
  private controls: OrbitControls;
  private textures: DioramaTexturePack;
  private handles: DioramaDynamicHandles;
  private pmremEnv: THREE.Texture | null = null;

  private raycaster = new THREE.Raycaster();
  private pointer = new THREE.Vector2();
  private pointerDownPos = { x: 0, y: 0 };
  private lastHoverCheck = 0;
  private hoveredId: string | null = null;
  private selectedId: string | null = null;

  // Transition targets
  private camTransitionActive = false;
  private targetLookAt = new THREE.Vector3(0, 0.8, 0);
  private targetOffset = new THREE.Vector3(24, 19.6, 24);
  private targetOrthoZoom = 1.0;
  private orthoFrustumHeight = 16.5;

  private explodeTarget = 0;
  private explodeCurrent = 0;
  private appliedAjps = new Set<number>();
  private activeFilter: FilterGroup = 'all';
  private autoRotate = false;
  private cinematicDrift = false;

  // Registered DOM label nodes for zero-re-render 60fps positioning
  private labelElements = new Map<string, HTMLElement>();
  private labelCache = new Map<
    string,
    { x: number; y: number; visible: boolean; focused: boolean }
  >();
  private viewportWidth = 1280;
  private viewportHeight = 720;

  private clock = new THREE.Clock();
  private frameId = 0;
  private disposed = false;

  constructor(container: HTMLElement, callbacks: DioramaCallbacks) {
    this.container = container;
    this.callbacks = callbacks;

    this.isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    this.viewportWidth = width;
    this.viewportHeight = height;
    const aspect = width / Math.max(height, 1);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: false,
    });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 1.5),
    );
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    container.appendChild(this.renderer.domElement);

    // Scene & Horizon Fog
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xe8edf2);
    this.scene.fog = new THREE.FogExp2(0xe8edf2, 0.011);

    // Mandatory RoomEnvironment IBL
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    this.pmremEnv = envTarget.texture;
    this.scene.environment = this.pmremEnv;
    roomEnv.dispose();
    pmrem.dispose();

    // Cameras (Orthographic Isometric default + Perspective option)
    const halfH = this.orthoFrustumHeight / 2;
    this.orthoCamera = new THREE.OrthographicCamera(
      -halfH * aspect,
      halfH * aspect,
      halfH,
      -halfH,
      0.1,
      140,
    );
    this.orthoCamera.position.set(24, 19.6, 24);
    this.orthoCamera.lookAt(0, 0.8, 0);

    this.perspCamera = new THREE.PerspectiveCamera(36, aspect, 0.5, 160);
    this.perspCamera.position.set(24, 19.6, 24);
    this.perspCamera.lookAt(0, 0.8, 0);

    this.activeCamera = this.orthoCamera;

    // OrbitControls
    this.controls = new OrbitControls(this.activeCamera, this.renderer.domElement);
    this.controls.target.set(0, 0.8, 0);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.07;
    this.controls.maxPolarAngle = Math.PI * 0.46;
    this.controls.minPolarAngle = 0.2;
    this.controls.minZoom = 0.55;
    this.controls.maxZoom = 4.2;
    this.controls.minDistance = 4.5;
    this.controls.maxDistance = 56;
    this.controls.addEventListener('start', () => {
      this.camTransitionActive = false;
      this.cinematicDrift = false;
    });

    // Balanced 3-Point Studio Lighting Rig
    const hemiLight = new THREE.HemisphereLight(0xf0f9ff, 0x94a3b8, 0.85);
    hemiLight.position.set(0, 25, 0);
    this.scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff5e6, 2.0);
    keyLight.position.set(16, 24, 14);
    keyLight.castShadow = !this.isSoftwareGl;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 65;
    const d = 16;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.025;
    this.scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xc7e0ff, 0.7);
    rimLight.position.set(-16, 12, -16);
    this.scene.add(rimLight);

    // Build textures & procedural diorama
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.textures = createDioramaTextures(maxAniso);
    this.scene.background = this.textures.studioBackdrop;
    this.handles = buildAuditDiorama(this.textures, this.isSoftwareGl);
    this.scene.add(this.handles.root);

    // Raycaster only checks layer 1 proxy hitboxes
    this.raycaster.layers.set(1);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.activeCamera);
    }

    this.bindEvents();
    this.startLoop();
  }

  private bindEvents() {
    window.addEventListener('resize', this.onResize);
    const canvas = this.renderer.domElement;
    canvas.addEventListener('pointerdown', this.onPointerDown);
    canvas.addEventListener('pointermove', this.onPointerMove);
    canvas.addEventListener('pointerup', this.onPointerUp);
    canvas.addEventListener('webglcontextlost', this.onContextLost);
    canvas.addEventListener('webglcontextrestored', this.onContextRestored);
  }

  private onContextLost = (e: Event) => {
    e.preventDefault();
    this.callbacks.onContextLostChange?.(true);
  };

  private onContextRestored = () => {
    this.callbacks.onContextLostChange?.(false);
  };

  private onResize = () => {
    if (this.disposed) return;
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    this.viewportWidth = width;
    this.viewportHeight = height;
    const aspect = width / Math.max(height, 1);

    const halfH = this.orthoFrustumHeight / 2;
    this.orthoCamera.left = -halfH * aspect;
    this.orthoCamera.right = halfH * aspect;
    this.orthoCamera.top = halfH;
    this.orthoCamera.bottom = -halfH;
    this.orthoCamera.updateProjectionMatrix();

    this.perspCamera.aspect = aspect;
    this.perspCamera.updateProjectionMatrix();

    this.renderer.setSize(width, height);
  };

  private updatePointer(e: PointerEvent) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  }

  private onPointerDown = (e: PointerEvent) => {
    this.pointerDownPos = { x: e.clientX, y: e.clientY };
  };

  private onPointerMove = (e: PointerEvent) => {
    const now = performance.now();
    if (now - this.lastHoverCheck < 35) return;
    this.lastHoverCheck = now;

    this.updatePointer(e);
    this.raycaster.setFromCamera(this.pointer, this.activeCamera);
    const hits = this.raycaster.intersectObjects(this.handles.interactables, false);
    const nextHover = hits.length > 0 ? (hits[0].object.userData.itemId as string) : null;

    if (nextHover !== this.hoveredId) {
      this.hoveredId = nextHover;
      this.renderer.domElement.style.cursor = nextHover ? 'pointer' : 'grab';
      this.callbacks.onHoverItem(nextHover);
    }
  };

  private onPointerUp = (e: PointerEvent) => {
    const dx = e.clientX - this.pointerDownPos.x;
    const dy = e.clientY - this.pointerDownPos.y;
    if (Math.hypot(dx, dy) > 6) return; // Was an orbit drag

    this.updatePointer(e);
    this.raycaster.setFromCamera(this.pointer, this.activeCamera);
    const hits = this.raycaster.intersectObjects(this.handles.interactables, false);
    if (hits.length > 0) {
      const hitId = hits[0].object.userData.itemId as string;
      this.focusItem(hitId);
      this.callbacks.onSelectItem(hitId);
    }
  };

  public registerLabelElement(itemId: string, el: HTMLElement | null) {
    if (el) {
      this.labelElements.set(itemId, el);
    } else {
      this.labelElements.delete(itemId);
    }
  }

  public setCameraMode(mode: 'iso' | 'persp') {
    if (this.cameraMode === mode) return;
    this.cameraMode = mode;

    const prevCam = this.activeCamera;
    const nextCam = mode === 'iso' ? this.orthoCamera : this.perspCamera;
    nextCam.position.copy(prevCam.position);
    nextCam.quaternion.copy(prevCam.quaternion);
    if (mode === 'iso') {
      this.orthoCamera.zoom = this.targetOrthoZoom;
      this.orthoCamera.updateProjectionMatrix();
    }

    this.activeCamera = nextCam;
    this.controls.object = nextCam;
    this.controls.update();
  }

  public setCameraPreset(presetId: CameraPresetId, customZoom?: number) {
    const preset = CAMERA_PRESETS[presetId];
    this.targetLookAt.set(preset.target[0], preset.target[1], preset.target[2]);
    this.targetOffset.set(preset.offset[0], preset.offset[1], preset.offset[2]);
    this.targetOrthoZoom = customZoom ?? preset.zoom;
    this.camTransitionActive = true;
  }

  public focusItem(
    itemId: string | null,
    opts?: { zoom?: number; azimuthDeg?: number; distanceScale?: number },
  ) {
    this.selectedId = itemId;
    if (!itemId) return;
    const item = DIORAMA_ITEMS.find((i) => i.id === itemId);
    if (!item) return;

    this.targetLookAt.set(item.worldPos[0], item.worldPos[1], item.worldPos[2]);
    const scale = opts?.distanceScale ?? 1.35;
    if (opts?.azimuthDeg !== undefined) {
      const rad = THREE.MathUtils.degToRad(opts.azimuthDeg);
      const radius = Math.hypot(item.cameraOffset[0], item.cameraOffset[2]) * scale;
      this.targetOffset.set(
        Math.sin(rad) * radius,
        item.cameraOffset[1] * scale,
        Math.cos(rad) * radius,
      );
    } else {
      this.targetOffset.set(
        item.cameraOffset[0] * scale,
        item.cameraOffset[1] * scale,
        item.cameraOffset[2] * scale,
      );
    }
    this.targetOrthoZoom = opts?.zoom ?? 1.75;
    this.camTransitionActive = true;
  }

  public setExplodeFactor(val: number) {
    this.explodeTarget = THREE.MathUtils.clamp(val, 0, 1);
  }

  public setAppliedAjps(ajps: number[]) {
    this.appliedAjps = new Set(ajps);
  }

  public setActiveFilter(filter: FilterGroup) {
    this.activeFilter = filter;
  }

  public setAutoRotate(enabled: boolean) {
    this.autoRotate = enabled;
    if (!this.camTransitionActive) {
      this.controls.autoRotate = (enabled || this.cinematicDrift) && !this.isSoftwareGl;
      this.controls.autoRotateSpeed = this.cinematicDrift ? 0.5 : 0.85;
    }
  }

  public setCinematicDrift(enabled: boolean) {
    this.cinematicDrift = enabled;
    if (!enabled) {
      this.controls.autoRotate = this.autoRotate && !this.isSoftwareGl;
      this.controls.autoRotateSpeed = 0.85;
    } else if (!this.camTransitionActive && !this.isSoftwareGl) {
      this.controls.autoRotate = true;
      this.controls.autoRotateSpeed = 0.5;
    }
  }

  public exportScreenshot(): string {
    this.renderer.render(this.scene, this.activeCamera);
    return this.renderer.domElement.toDataURL('image/png');
  }

  private startLoop() {
    const afterDraw = (cb: () => void) => {
      const gl = this.renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          this.frameId = window.setTimeout(poll, 4);
        } else {
          if (sync) gl.deleteSync(sync);
          this.frameId = window.setTimeout(cb, 16);
        }
      };
      this.frameId = window.setTimeout(poll, 4);
    };

    const tick = () => {
      if (this.disposed) return;
      const rawDt = this.clock.getDelta();
      const dt = Math.min(rawDt, 0.05);
      const elapsed = this.clock.elapsedTime;

      this.updateSimulation(dt, elapsed);
      this.controls.update();
      this.renderer.render(this.scene, this.activeCamera);
      this.updateProjectedLabels();

      if (this.isSoftwareGl) {
        afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };

    if (this.isSoftwareGl) {
      this.frameId = window.setTimeout(tick, 16);
    } else {
      this.frameId = requestAnimationFrame(tick);
    }
  }

  private updateSimulation(dt: number, elapsed: number) {
    // 1. Smooth Camera Preset / Item Focus Transition
    if (this.camTransitionActive) {
      this.controls.autoRotate = false;
      const tLerp = 1 - Math.exp(-5.2 * dt);
      this.controls.target.lerp(this.targetLookAt, tLerp);
      _desiredCamPos.copy(this.controls.target).add(this.targetOffset);
      this.activeCamera.position.lerp(_desiredCamPos, tLerp);

      let zoomSettled = true;
      if (this.activeCamera === this.orthoCamera) {
        const prevZoom = this.orthoCamera.zoom;
        const nextZoom = THREE.MathUtils.damp(prevZoom, this.targetOrthoZoom, 5.2, dt);
        if (Math.abs(nextZoom - prevZoom) > 0.0004) {
          this.orthoCamera.zoom = nextZoom;
          this.orthoCamera.updateProjectionMatrix();
        }
        zoomSettled = Math.abs(this.orthoCamera.zoom - this.targetOrthoZoom) < 0.01;
      }

      if (
        zoomSettled &&
        this.controls.target.distanceTo(this.targetLookAt) < 0.05 &&
        this.activeCamera.position.distanceTo(_desiredCamPos) < 0.12
      ) {
        this.camTransitionActive = false;
        if ((this.cinematicDrift || this.autoRotate) && !this.isSoftwareGl) {
          this.controls.autoRotate = true;
          this.controls.autoRotateSpeed = this.cinematicDrift ? 0.5 : 0.85;
        }
      }
    }

    // 2. Exploded Layer View Damping
    this.explodeCurrent = THREE.MathUtils.damp(this.explodeCurrent, this.explodeTarget, 6.5, dt);
    for (const target of this.handles.explodeTargets) {
      target.group.position.y = target.baseY + target.liftY * this.explodeCurrent;
    }

    // 3. Dynamic AJP #1..#5 3D Responses
    const ajp1 = this.appliedAjps.has(1); // INV-1088 Fiktif
    const ajp2 = this.appliedAjps.has(2); // BOL-2045 Unbilled
    const ajp3 = this.appliedAjps.has(3); // INV-1092 Price Error
    const ajp4 = this.appliedAjps.has(4); // INV-1099 Cutoff
    const ajp5 = this.appliedAjps.has(5); // INV-1100 Overlimit & CKPN

    // AJP 1: Phantom invoice sinks & turns green/translucent when eliminated
    const targetPhantomY = ajp1 ? 0.58 : 1.25 + Math.sin(elapsed * 2.2) * 0.08;
    this.handles.phantomInvoiceGroup.position.y = THREE.MathUtils.damp(
      this.handles.phantomInvoiceGroup.position.y,
      targetPhantomY,
      5,
      dt,
    );
    _colorA.setHex(ajp1 ? 0x059669 : 0xdc2626);
    this.handles.phantomBeaconMat.color.lerp(_colorA, 1 - Math.exp(-6 * dt));
    this.handles.phantomBeaconMat.emissive.lerp(_colorA, 1 - Math.exp(-6 * dt));
    this.handles.phantomBeaconMat.opacity = THREE.MathUtils.damp(
      this.handles.phantomBeaconMat.opacity,
      ajp1 ? 0.25 : 0.82,
      5,
      dt,
    );

    // AJP 2: Unbilled invoice packet scales in & settles beside BOL-2045
    const pktScale = ajp2 ? 1.0 : 0.001;
    const s2 = THREE.MathUtils.damp(this.handles.unbilledInvoicePacket.scale.x, pktScale, 7, dt);
    this.handles.unbilledInvoicePacket.scale.setScalar(s2);
    this.handles.unbilledInvoicePacket.position.y = ajp2 ? 1.45 + Math.sin(elapsed * 2) * 0.05 : 2.5;
    _colorA.setHex(ajp2 ? 0x059669 : 0xd97706);
    this.handles.unbilledBeaconMat.color.lerp(_colorA, 1 - Math.exp(-6 * dt));
    this.handles.unbilledBeaconMat.emissive.lerp(_colorA, 1 - Math.exp(-6 * dt));

    // AJP 3: Price Discrepancy Bar drops from 2.1M (1.15) to matched 1.8M (0.8)
    this.handles.priceDiscrepancyBar.scale.y = THREE.MathUtils.damp(
      this.handles.priceDiscrepancyBar.scale.y,
      ajp3 ? 0.8 : 1.18,
      6,
      dt,
    );
    _colorA.setHex(ajp3 ? 0x059669 : 0xea580c);
    this.handles.priceBeaconMat.color.lerp(_colorA, 1 - Math.exp(-6 * dt));
    this.handles.priceBeaconMat.emissive.lerp(_colorA, 1 - Math.exp(-6 * dt));

    // AJP 4: Cutoff Laser turns green & INV-1099 token glides across cutoff line to 2024 side
    _colorA.setHex(ajp4 ? 0x059669 : 0xe11d48);
    this.handles.cutoffLaserMat.color.lerp(_colorA, 1 - Math.exp(-6 * dt));
    this.handles.cutoffLaserMat.emissive.lerp(_colorA, 1 - Math.exp(-6 * dt));
    this.handles.cutoffInvoiceToken.position.x = THREE.MathUtils.damp(
      this.handles.cutoffInvoiceToken.position.x,
      ajp4 ? -0.25 : -2.1,
      5.5,
      dt,
    );

    // AJP 5: ITGC Credit Limit Boom Arm locks horizontal + CKPN Column rises (192.5M -> 277.5M)
    this.handles.itgcBoomArm.rotation.z = THREE.MathUtils.damp(
      this.handles.itgcBoomArm.rotation.z,
      ajp5 ? 0.0 : 0.72,
      6,
      dt,
    );
    _colorA.setHex(ajp5 ? 0x059669 : 0xdc2626);
    this.handles.itgcStatusMat.color.lerp(_colorA, 1 - Math.exp(-6 * dt));
    this.handles.itgcStatusMat.emissive.lerp(_colorA, 1 - Math.exp(-6 * dt));

    this.handles.ckpnLiquidColumn.scale.y = THREE.MathUtils.damp(
      this.handles.ckpnLiquidColumn.scale.y,
      ajp5 ? 1.56 : 1.05,
      5,
      dt,
    );
    _colorB.setHex(ajp5 ? 0x7c3aed : 0xd97706);
    this.handles.ckpnLiquidMat.color.lerp(_colorB, 1 - Math.exp(-5 * dt));
    this.handles.ckpnLiquidMat.emissive.lerp(_colorB, 1 - Math.exp(-5 * dt));

    this.handles.overlimitBar.scale.y = THREE.MathUtils.damp(
      this.handles.overlimitBar.scale.y,
      ajp5 ? 0.78 : 1.45,
      5,
      dt,
    );

    // Auditor Desk 3D Bar Podium (Total Aset & Laba Bersih comparative scaling)
    const activeRatio = this.appliedAjps.size / 5;
    this.handles.auditorAssetBar.scale.y = THREE.MathUtils.damp(
      this.handles.auditorAssetBar.scale.y,
      1.25 - activeRatio * 0.14,
      5,
      dt,
    );
    this.handles.auditorProfitBar.scale.y = THREE.MathUtils.damp(
      this.handles.auditorProfitBar.scale.y,
      0.95 - activeRatio * 0.18,
      5,
      dt,
    );

    // 4. Continuous Ambient Motion (Flow Packets + Warehouse Forklift + 11 Characters)
    for (const pkt of this.handles.animatedPackets) {
      const t = (elapsed * pkt.speed + pkt.offset) % 1;
      pkt.curve.getPoint(t, _vec3);
      pkt.mesh.position.copy(_vec3);
    }
    this.handles.forkliftGroup.position.x = -1.4 + Math.sin(elapsed * 0.75) * 1.1;

    for (const ch of this.handles.animatedCharacters) {
      const p = elapsed * 2.1 + ch.phase;
      if (ch.mode === 'patrol' && ch.patrolPath && ch.patrolPath.length >= 2) {
        const segCount = ch.patrolPath.length;
        const cycle = (elapsed * 0.14) % segCount;
        const idxA = Math.floor(cycle);
        const idxB = (idxA + 1) % segCount;
        const alpha = cycle - idxA;
        const ptA = ch.patrolPath[idxA];
        const ptB = ch.patrolPath[idxB];
        ch.group.position.lerpVectors(ptA, ptB, alpha);
        const dx = ptB.x - ptA.x;
        const dz = ptB.z - ptA.z;
        const targetYaw = Math.atan2(dx, dz);
        ch.group.rotation.y = targetYaw;
        const walkSwing = Math.sin(elapsed * 5.5) * 0.45;
        ch.leftLeg.rotation.x = walkSwing;
        ch.rightLeg.rotation.x = -walkSwing;
        ch.leftArm.rotation.x = -walkSwing * 0.6;
        ch.rightArm.rotation.x = walkSwing * 0.25;
        ch.headGroup.rotation.y = Math.sin(elapsed * 1.4) * 0.14;
      } else if (ch.mode === 'inspect') {
        ch.headGroup.rotation.y = Math.sin(p * 0.65) * 0.22;
        ch.headGroup.rotation.x = 0.08 + Math.sin(p * 0.9) * 0.05;
        ch.rightArm.rotation.x = -0.68 + Math.sin(p * 1.3) * 0.1;
        ch.leftArm.rotation.x = -0.15 + Math.cos(p * 0.8) * 0.06;
        ch.group.position.y = ch.basePos.y + Math.sin(p * 1.2) * 0.01;
      } else {
        ch.headGroup.rotation.y = Math.sin(p * 0.5) * 0.18;
        ch.rightArm.rotation.x = -0.35 + Math.sin(p * 0.8) * 0.06;
        ch.leftArm.rotation.x = Math.sin(p * 0.7) * 0.05;
        ch.group.position.y = ch.basePos.y + Math.sin(p * 1.1) * 0.008;
      }
    }

    // 5. Selection & Hover Ground Rings
    if (this.selectedId) {
      const grp = this.handles.itemGroups.get(this.selectedId);
      if (grp) {
        this.handles.selectionRing.visible = true;
        this.handles.selectionRing.position.x = grp.position.x;
        this.handles.selectionRing.position.z = grp.position.z;
        const pulseScale = 1 + Math.sin(elapsed * 3) * 0.04;
        this.handles.selectionRing.scale.setScalar(pulseScale);
      }
    } else {
      this.handles.selectionRing.visible = false;
    }

    if (this.hoveredId && this.hoveredId !== this.selectedId) {
      const grp = this.handles.itemGroups.get(this.hoveredId);
      if (grp) {
        this.handles.hoverRing.visible = true;
        this.handles.hoverRing.position.x = grp.position.x;
        this.handles.hoverRing.position.z = grp.position.z;
      }
    } else {
      this.handles.hoverRing.visible = false;
    }
  }

  private updateProjectedLabels() {
    const width = this.viewportWidth;
    const height = this.viewportHeight;

    for (const item of DIORAMA_ITEMS) {
      const el = this.labelElements.get(item.id);
      if (!el) continue;

      const matchesFilter =
        this.activeFilter === 'all' ||
        (this.activeFilter === 'anomaly' && item.category === 'anomaly') ||
        (this.activeFilter === 'transaction' && item.category === 'transaction') ||
        (this.activeFilter === 'control_client' &&
          (item.category === 'control' || item.category === 'client'));

      const isFocused = item.id === this.selectedId || item.id === this.hoveredId;
      let visible = matchesFilter || isFocused;

      let sx = 0;
      let sy = 0;
      if (visible) {
        _targetPos.set(item.worldPos[0], item.worldPos[1] + 1.55, item.worldPos[2]);
        _projVec.copy(_targetPos).project(this.activeCamera);
        if (_projVec.z > 1) {
          visible = false;
        } else {
          sx = (_projVec.x * 0.5 + 0.5) * width;
          sy = (-_projVec.y * 0.5 + 0.5) * height;
        }
      }

      const prev = this.labelCache.get(item.id);
      if (!visible) {
        if (!prev || prev.visible) {
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
          this.labelCache.set(item.id, { x: 0, y: 0, visible: false, focused: false });
        }
        continue;
      }

      if (!prev || !prev.visible || prev.focused !== isFocused) {
        el.style.opacity = isFocused ? '1' : '0.9';
        el.style.pointerEvents = 'auto';
      }

      if (
        !prev ||
        !prev.visible ||
        Math.abs(sx - prev.x) > 0.25 ||
        Math.abs(sy - prev.y) > 0.25
      ) {
        el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
        this.labelCache.set(item.id, { x: sx, y: sy, visible: true, focused: isFocused });
      } else if (prev.focused !== isFocused) {
        prev.focused = isFocused;
      }
    }
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    window.removeEventListener('resize', this.onResize);
    const canvas = this.renderer.domElement;
    canvas.removeEventListener('pointerdown', this.onPointerDown);
    canvas.removeEventListener('pointermove', this.onPointerMove);
    canvas.removeEventListener('pointerup', this.onPointerUp);
    canvas.removeEventListener('webglcontextlost', this.onContextLost);
    canvas.removeEventListener('webglcontextrestored', this.onContextRestored);

    this.controls.dispose();
    this.handles.dispose();
    this.textures.dispose();
    if (this.pmremEnv) this.pmremEnv.dispose();
    this.renderer.dispose();
    if (canvas.parentElement === this.container) {
      this.container.removeChild(canvas);
    }
  }
}
