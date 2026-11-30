import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  BuilderModuleType,
  CameraPreset,
  DirectionMode,
  PlacedModule,
  StageId,
} from '../data/auditArchitectureData';
import { audioSynth } from './audioSynth';
import { createMaterialLibrary, detectSoftwareWebGL, MaterialLibrary } from './proceduralMaterials';
import { buildModuleMesh, createPacketMesh } from './proceduralModels';

export interface SimEventLog {
  id: string;
  timestamp: string;
  packetType: string;
  stage: StageId;
  status: 'passed' | 'blocked' | 'flagged';
  message: string;
}

export interface ScreenLabel {
  id: string;
  label: string;
  sub: string;
  x: number;
  y: number;
  visible: boolean;
  isSelected: boolean;
  isHovered: boolean;
}

export interface EngineCallbacks {
  onSelectModule: (module: PlacedModule | null) => void;
  onPlaceModule: (gridX: number, gridZ: number) => void;
  onHoverModule: (moduleId: string | null) => void;
  onSimLog: (log: SimEventLog) => void;
  onLabelsUpdate: (labels: ScreenLabel[]) => void;
  onContextLost: (lost: boolean) => void;
}

interface ActivePacket {
  id: string;
  mesh: THREE.Group;
  kind: 'valid' | 'duplicate' | 'unbilled' | 'cutoff' | 'overlimit' | 'vouch' | 'trace' | 'match';
  progress: number;
  speed: number;
  reverse: boolean;
  startX: number;
  endX: number;
  yBase: number;
  blockedAtCredit?: boolean;
  stalledAtShip?: boolean;
  evaluatedCredit?: boolean;
  evaluatedShip?: boolean;
  evaluatedBilling?: boolean;
  ttlAfterStop?: number;
}

// Pre-allocated scratch math helpers (zero GC inside animation loop)
const _v3 = new THREE.Vector3();
const _v3b = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3(1, 1, 1);

const GRID_STEP = 2;
const GRID_MIN_X = -8;
const GRID_MAX_X = 8;
const GRID_MIN_Z = -4;
const GRID_MAX_Z = 4;

export class IsometricAuditEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.OrthographicCamera;
  private controls: OrbitControls;
  private mats: MaterialLibrary;
  private pmremEnv: THREE.Texture;

  private rootGroup = new THREE.Group();
  private gridGroup = new THREE.Group();
  private modulesGroup = new THREE.Group();
  private flowGroup = new THREE.Group();
  private packetGroup = new THREE.Group();

  private moduleMeshes = new Map<string, { group: THREE.Group; data: PlacedModule; targetY: number }>();
  private selectionRing: THREE.Mesh;
  private hoverTileRing: THREE.Mesh;
  private ghostGroup: THREE.Group | null = null;
  private ghostType: BuilderModuleType | null = null;
  private ghostGridX = 0;
  private ghostGridZ = 0;
  private ghostRotY = 0;
  private ghostValid = true;

  private flowArcVouch: THREE.Mesh;
  private flowArcTrace: THREE.Mesh;
  private matchBeam1: THREE.Mesh;
  private matchBeam2: THREE.Mesh;

  private raycaster = new THREE.Raycaster();
  private pointer = new THREE.Vector2();
  private groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  private lastHoverCheck = 0;

  private clock = new THREE.Clock();
  private frameId = 0;
  private disposed = false;

  // Dynamic states
  private directionMode: DirectionMode = 'overview';
  private activeControls: Record<string, boolean> = {};
  private selectedModuleId: string | null = null;
  private hoveredModuleId: string | null = null;
  private builderActive = false;
  private activeBuildTool: BuilderModuleType | null = null;
  private explodedFactor = 0;
  private targetExplodedFactor = 0;
  private simPlaying = true;
  private simSpeed = 1;
  private simScenarioPacket: 'valid' | 'duplicate' | 'unbilled' | 'cutoff' | 'overlimit' = 'valid';
  private spawnTimer = 0.6;
  private packets: ActivePacket[] = [];
  private packetSeq = 1;
  private creditGateTargetRot = -0.85; // open upward by default
  private creditGateCurRot = -0.85;

  // Camera transition state
  private camTransitioning = false;
  private camTargetPos = new THREE.Vector3(18, 15.5, 18);
  private camTargetLook = new THREE.Vector3(0, 0.8, 0);
  private camTargetZoom = 46;

  private frustumSize = 18;
  private resizeObserver: ResizeObserver;

  constructor(container: HTMLElement, callbacks: EngineCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareWebGL();

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 240);
    const aspect = width / height;

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    const bgHex = 0x0b111a;
    this.scene.background = new THREE.Color(bgHex);
    this.scene.fog = new THREE.FogExp2(bgHex, 0.011);

    // Studio Environment Reflection (RoomEnvironment)
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.pmremEnv = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = this.pmremEnv;
    pmrem.dispose();

    // True Isometric OrthographicCamera
    this.camera = new THREE.OrthographicCamera(
      (-this.frustumSize * aspect) / 2,
      (this.frustumSize * aspect) / 2,
      this.frustumSize / 2,
      -this.frustumSize / 2,
      0.1,
      180
    );
    this.camera.position.set(18, 15.5, 18);
    this.camera.zoom = this.calculateFitZoom(width);
    this.camTargetZoom = this.camera.zoom;
    this.camera.updateProjectionMatrix();

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.07;
    this.controls.minZoom = 0.55;
    this.controls.maxZoom = 2.6;
    this.controls.maxPolarAngle = Math.PI / 2 - 0.08;
    this.controls.minPolarAngle = 0.15;
    this.controls.target.set(0, 0.8, 0);
    this.controls.addEventListener('start', () => {
      this.camTransitioning = false;
    });

    this.mats = createMaterialLibrary(this.renderer, this.isSoftwareGl);

    this.setupLighting();
    this.scene.add(this.rootGroup);
    this.rootGroup.add(this.gridGroup, this.modulesGroup, this.flowGroup, this.packetGroup);

    this.buildArchitecturalGrid();

    // Selection & hover rings
    const ringGeo = new THREE.RingGeometry(1.42, 1.56, 4);
    ringGeo.rotateX(-Math.PI / 2);
    ringGeo.rotateY(Math.PI / 4);
    this.selectionRing = new THREE.Mesh(
      ringGeo,
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide })
    );
    this.selectionRing.position.y = 0.03;
    this.selectionRing.visible = false;
    this.rootGroup.add(this.selectionRing);

    const hoverGeo = new THREE.RingGeometry(0.86, 0.96, 4);
    hoverGeo.rotateX(-Math.PI / 2);
    hoverGeo.rotateY(Math.PI / 4);
    this.hoverTileRing = new THREE.Mesh(
      hoverGeo,
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.55, side: THREE.DoubleSide })
    );
    this.hoverTileRing.position.y = 0.025;
    this.hoverTileRing.visible = false;
    this.rootGroup.add(this.hoverTileRing);

    // Elevated Audit Testing Arcs (Vouching, Tracing, 3-Way Match)
    this.flowArcVouch = this.createAuditArc(
      [
        new THREE.Vector3(6, 2.9, 1.35),
        new THREE.Vector3(2, 3.3, 1.65),
        new THREE.Vector3(-2, 3.3, 1.65),
        new THREE.Vector3(-6, 2.6, 1.35),
      ],
      this.mats.beaconBlue
    );
    this.flowArcTrace = this.createAuditArc(
      [
        new THREE.Vector3(2, 2.75, -1.35),
        new THREE.Vector3(4, 3.25, -1.55),
        new THREE.Vector3(6, 2.9, -1.35),
      ],
      this.mats.beaconTeal
    );
    this.matchBeam1 = this.createAuditArc(
      [
        new THREE.Vector3(-6, 2.55, 0),
        new THREE.Vector3(-2, 3.85, 0),
        new THREE.Vector3(2, 2.65, 0),
      ],
      this.mats.beaconViolet
    );
    this.matchBeam2 = this.createAuditArc(
      [
        new THREE.Vector3(2, 2.65, 0),
        new THREE.Vector3(4, 3.65, 0),
        new THREE.Vector3(6, 2.85, 0),
      ],
      this.mats.beaconViolet
    );
    this.flowGroup.add(this.flowArcVouch, this.flowArcTrace, this.matchBeam1, this.matchBeam2);

    this.bindEvents();
    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.tick();
  }

  private calculateFitZoom(width: number): number {
    if (width < 640) return 0.72;
    if (width < 1024) return 0.9;
    return 1.08;
  }

  private setupLighting() {
    // Cool hemisphere fill
    const hemi = new THREE.HemisphereLight(0x93c5fd, 0x1e293b, 0.85);
    this.scene.add(hemi);

    // Warm directional key light with tight shadow frustum
    const key = new THREE.DirectionalLight(0xfff1dc, 2.15);
    key.position.set(14, 22, 12);
    key.castShadow = !this.isSoftwareGl;
    key.shadow.mapSize.width = 2048;
    key.shadow.mapSize.height = 2048;
    key.shadow.camera.near = 2;
    key.shadow.camera.far = 55;
    const d = 14;
    key.shadow.camera.left = -d;
    key.shadow.camera.right = d;
    key.shadow.camera.top = d;
    key.shadow.camera.bottom = -d;
    key.shadow.bias = -0.0005;
    key.shadow.normalBias = 0.02;
    this.scene.add(key);

    // Subtle cool rim light from back-left
    const rim = new THREE.DirectionalLight(0x60a5fa, 0.9);
    rim.position.set(-14, 10, -14);
    this.scene.add(rim);
  }

  private buildArchitecturalGrid() {
    // Extended subtle architectural base platform
    const subFloor = new THREE.Mesh(
      new THREE.BoxGeometry(26, 0.5, 16),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.9, metalness: 0.08 })
    );
    subFloor.position.y = -0.35;
    subFloor.receiveShadow = true;
    this.gridGroup.add(subFloor);

    // InstancedMesh for > 50 grid tiles (single draw call)
    const cols = (GRID_MAX_X - GRID_MIN_X) / GRID_STEP + 1;
    const rows = (GRID_MAX_Z - GRID_MIN_Z) / GRID_STEP + 1;
    const count = cols * rows;

    const tileGeo = new THREE.BoxGeometry(1.88, 0.14, 1.88);
    const instancedTiles = new THREE.InstancedMesh(tileGeo, this.mats.gridTileMat, count);
    instancedTiles.receiveShadow = true;

    let idx = 0;
    const colTint = new THREE.Color();
    for (let x = GRID_MIN_X; x <= GRID_MAX_X; x += GRID_STEP) {
      for (let z = GRID_MIN_Z; z <= GRID_MAX_Z; z += GRID_STEP) {
        _v3.set(x, -0.07, z);
        _mat4.compose(_v3, _quat.identity(), _scale);
        instancedTiles.setMatrixAt(idx, _mat4);
        // Subtle highlight along main Sales Cycle lane (z === 0)
        if (z === 0) {
          colTint.setHex(0xdbeafe);
        } else {
          colTint.setHex(0x94a3b8);
        }
        instancedTiles.setColorAt(idx, colTint);
        idx++;
      }
    }
    instancedTiles.instanceMatrix.needsUpdate = true;
    if (instancedTiles.instanceColor) instancedTiles.instanceColor.needsUpdate = true;
    instancedTiles.computeBoundingSphere();
    this.gridGroup.add(instancedTiles);

    // Crisp coordinate grid lines above tiles (polygonOffset to prevent Z-fighting)
    const gridHelper = new THREE.GridHelper(20, 10, 0x334155, 0x1e293b);
    gridHelper.position.y = 0.008;
    const gMat = gridHelper.material as THREE.Material;
    gMat.transparent = true;
    gMat.opacity = 0.4;
    this.gridGroup.add(gridHelper);
  }

  private createAuditArc(points: THREE.Vector3[], mat: THREE.Material): THREE.Mesh {
    const curve = new THREE.CatmullRomCurve3(points);
    const tube = new THREE.TubeGeometry(curve, 36, 0.05, 8, false);
    const mesh = new THREE.Mesh(tube, mat);
    return mesh;
  }

  private bindEvents() {
    const dom = this.renderer.domElement;

    dom.addEventListener('webglcontextlost', this.onWebGLContextLost);
    dom.addEventListener('webglcontextrestored', this.onWebGLContextRestored);
    dom.addEventListener('pointermove', this.onPointerMove);
    dom.addEventListener('pointerdown', this.onPointerDown);
    dom.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('keydown', this.onKeyDown);
  }

  private pointerDownPos = { x: 0, y: 0 };

  private onWebGLContextLost = (e: Event) => {
    e.preventDefault();
    this.callbacks.onContextLost(true);
  };

  private onWebGLContextRestored = () => {
    this.callbacks.onContextLost(false);
  };

  private updatePointer(e: PointerEvent) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  }

  private onPointerMove = (e: PointerEvent) => {
    const now = performance.now();
    if (now - this.lastHoverCheck < 35) return;
    this.lastHoverCheck = now;

    this.updatePointer(e);

    if (this.builderActive && this.activeBuildTool) {
      this.raycaster.setFromCamera(this.pointer, this.camera);
      if (this.raycaster.ray.intersectPlane(this.groundPlane, _v3)) {
        const snapX = Math.round(_v3.x / GRID_STEP) * GRID_STEP;
        const snapZ = Math.round(_v3.z / GRID_STEP) * GRID_STEP;
        const inBounds =
          snapX >= GRID_MIN_X &&
          snapX <= GRID_MAX_X &&
          snapZ >= GRID_MIN_Z &&
          snapZ <= GRID_MAX_Z;

        if (inBounds) {
          this.ghostGridX = snapX;
          this.ghostGridZ = snapZ;
          const occupied = Array.from(this.moduleMeshes.values()).some(
            (m) => m.data.gridX === snapX && m.data.gridZ === snapZ
          );
          this.ghostValid = !occupied;
          this.hoverTileRing.position.set(snapX, 0.025, snapZ);
          (this.hoverTileRing.material as THREE.MeshBasicMaterial).color.setHex(
            this.ghostValid ? 0x38bdf8 : 0xef4444
          );
          this.hoverTileRing.visible = true;

          if (this.ghostGroup) {
            this.ghostGroup.visible = true;
            this.ghostGroup.position.set(snapX, 0.05, snapZ);
            this.ghostGroup.rotation.y = this.ghostRotY;
            this.ghostGroup.traverse((c) => {
              if ((c as THREE.Mesh).isMesh) {
                (c as THREE.Mesh).material = this.ghostValid ? this.mats.ghostValid : this.mats.ghostBlocked;
              }
            });
          }
          this.renderer.domElement.style.cursor = this.ghostValid ? 'crosshair' : 'not-allowed';
          return;
        }
      }
      if (this.ghostGroup) this.ghostGroup.visible = false;
      this.hoverTileRing.visible = false;
      this.renderer.domElement.style.cursor = 'default';
      return;
    }

    // Standard Raycast layer 1 for module hover
    this.raycaster.layers.set(1);
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.modulesGroup.children, true);
    const hitId = hits.length > 0 ? (hits[0].object.userData.moduleId as string | undefined) ?? null : null;

    if (hitId !== this.hoveredModuleId) {
      this.hoveredModuleId = hitId;
      this.callbacks.onHoverModule(hitId);
      this.renderer.domElement.style.cursor = hitId ? 'pointer' : 'grab';
    }
  };

  private onPointerDown = (e: PointerEvent) => {
    this.pointerDownPos = { x: e.clientX, y: e.clientY };
  };

  private onPointerUp = (e: PointerEvent) => {
    const dx = e.clientX - this.pointerDownPos.x;
    const dy = e.clientY - this.pointerDownPos.y;
    if (Math.hypot(dx, dy) > 6) return; // Ignore orbit drags

    this.updatePointer(e);

    if (this.builderActive && this.activeBuildTool && this.ghostGroup?.visible) {
      if (this.ghostValid) {
        audioSynth.playPlace();
        this.callbacks.onPlaceModule(this.ghostGridX, this.ghostGridZ);
      } else {
        audioSynth.playAlert();
      }
      return;
    }

    this.raycaster.layers.set(1);
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.modulesGroup.children, true);
    if (hits.length > 0) {
      const id = hits[0].object.userData.moduleId as string | undefined;
      if (id && this.moduleMeshes.has(id)) {
        const mod = this.moduleMeshes.get(id)!.data;
        audioSynth.playSelect();
        this.callbacks.onSelectModule(mod);
        return;
      }
    }
    this.callbacks.onSelectModule(null);
  };

  private onKeyDown = (e: KeyboardEvent) => {
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
    if (e.key === 'r' || e.key === 'R') {
      this.rotateBuilderGhost();
    }
  };

  public rotateBuilderGhost() {
    this.ghostRotY = (this.ghostRotY + Math.PI / 2) % (Math.PI * 2);
    audioSynth.playRotate();
  }

  public getGhostRotation(): number {
    return this.ghostRotY;
  }

  public syncModules(modules: PlacedModule[]) {
    const incomingIds = new Set(modules.map((m) => m.id));

    // Remove deleted modules
    for (const [id, entry] of this.moduleMeshes.entries()) {
      if (!incomingIds.has(id)) {
        this.modulesGroup.remove(entry.group);
        this.moduleMeshes.delete(id);
      }
    }

    // Add or update modules
    modules.forEach((mod) => {
      const existing = this.moduleMeshes.get(mod.id);
      if (existing) {
        existing.data = mod;
        existing.group.position.x = mod.gridX;
        existing.group.position.z = mod.gridZ;
        existing.group.rotation.y = mod.rotationY;
      } else {
        const group = buildModuleMesh(mod.type, this.mats, mod.id);
        group.position.set(mod.gridX, 1.2, mod.gridZ); // Drop-in start height
        group.rotation.y = mod.rotationY;
        this.modulesGroup.add(group);
        this.moduleMeshes.set(mod.id, { group, data: mod, targetY: 0 });
      }
    });

    this.updateSelectionRing();
  }

  public setBuilderState(active: boolean, tool: BuilderModuleType | null) {
    this.builderActive = active;
    this.activeBuildTool = tool;

    if (active && tool) {
      if (this.ghostType !== tool) {
        if (this.ghostGroup) this.rootGroup.remove(this.ghostGroup);
        this.ghostGroup = buildModuleMesh(tool, this.mats, 'ghost');
        this.ghostGroup.visible = false;
        this.ghostGroup.traverse((c) => {
          if ((c as THREE.Mesh).isMesh) {
            const m = c as THREE.Mesh;
            m.castShadow = false;
            m.receiveShadow = false;
            if (m.layers.test(new THREE.Layers())) m.layers.set(0);
          }
        });
        this.rootGroup.add(this.ghostGroup);
        this.ghostType = tool;
      }
    } else {
      if (this.ghostGroup) this.ghostGroup.visible = false;
      this.hoverTileRing.visible = false;
      this.renderer.domElement.style.cursor = 'grab';
    }
  }

  public setSelectedModuleId(id: string | null) {
    this.selectedModuleId = id;
    this.updateSelectionRing();
  }

  private updateSelectionRing() {
    if (this.selectedModuleId && this.moduleMeshes.has(this.selectedModuleId)) {
      const entry = this.moduleMeshes.get(this.selectedModuleId)!;
      this.selectionRing.position.set(entry.data.gridX, 0.035, entry.data.gridZ);
      this.selectionRing.visible = true;
    } else {
      this.selectionRing.visible = false;
    }
  }

  public setDirectionMode(mode: DirectionMode) {
    this.directionMode = mode;
    this.flowArcVouch.visible = mode === 'overview' || mode === 'vouch';
    this.flowArcTrace.visible = mode === 'overview' || mode === 'trace';
    this.matchBeam1.visible = mode === 'match';
    this.matchBeam2.visible = mode === 'match';
  }

  public setControlsState(controls: Record<string, boolean>) {
    this.activeControls = controls;
  }

  public setExplodedFactor(val: number) {
    this.targetExplodedFactor = THREE.MathUtils.clamp(val, 0, 1);
  }

  public setSimulationSettings(playing: boolean, speed: number, packetType: 'valid' | 'duplicate' | 'unbilled' | 'cutoff' | 'overlimit') {
    this.simPlaying = playing;
    this.simSpeed = speed;
    this.simScenarioPacket = packetType;
  }

  public triggerSinglePulse(packetType: 'valid' | 'duplicate' | 'unbilled' | 'cutoff' | 'overlimit') {
    this.simScenarioPacket = packetType;
    this.spawnPacket(packetType);
  }

  public focusStage(stageId: StageId | null) {
    if (!stageId) {
      this.setCameraPreset('isometric');
      return;
    }
    const targetX = stageId === 'orders' ? -6 : stageId === 'credit' ? -2 : stageId === 'shipping' ? 2 : 6;
    this.camTargetLook.set(targetX, 1.0, 0);
    this.camTargetPos.set(targetX + 12, 12.5, 12);
    this.camTargetZoom = 1.45;
    this.camTransitioning = true;
  }

  public setCameraPreset(preset: CameraPreset) {
    const fit = this.calculateFitZoom(this.container.clientWidth);
    if (preset === 'isometric') {
      this.camTargetLook.set(0, 0.8, 0);
      this.camTargetPos.set(18, 15.5, 18);
      this.camTargetZoom = fit;
    } else if (preset === 'top') {
      this.camTargetLook.set(0, 0.4, 0);
      this.camTargetPos.set(0, 26, 0.01);
      this.camTargetZoom = fit * 1.05;
    } else if (preset === 'front') {
      this.camTargetLook.set(0, 1.0, 0);
      this.camTargetPos.set(0, 5.5, 22);
      this.camTargetZoom = fit * 1.15;
    }
    this.camTransitioning = true;
  }

  private spawnPacket(kindOverride?: ActivePacket['kind']) {
    if (this.packets.length > 8) return;

    let kind: ActivePacket['kind'] = kindOverride ?? this.simScenarioPacket;
    let reverse = false;
    let startX = -6;
    let endX = 6;
    let yBase = 0.88;

    if (!kindOverride && this.directionMode === 'vouch') {
      kind = 'vouch';
      reverse = true;
      startX = 6;
      endX = -6;
      yBase = 2.95;
    } else if (!kindOverride && this.directionMode === 'trace') {
      kind = 'trace';
      startX = 2;
      endX = 6;
      yBase = 2.95;
    } else if (!kindOverride && this.directionMode === 'match') {
      kind = 'match';
      startX = -6;
      endX = 6;
      yBase = 3.1;
    }

    const mesh = createPacketMesh(kind, this.mats);
    mesh.position.set(startX, yBase, 0);
    this.packetGroup.add(mesh);

    this.packets.push({
      id: `PKT-${this.packetSeq++}`,
      mesh,
      kind,
      progress: 0,
      speed: kind === 'vouch' || kind === 'trace' ? 0.24 : 0.2,
      reverse,
      startX,
      endX,
      yBase,
    });
  }

  private updatePackets(dt: number) {
    if (!this.simPlaying) return;

    this.spawnTimer -= dt * this.simSpeed;
    if (this.spawnTimer <= 0) {
      this.spawnPacket();
      this.spawnTimer = 2.2;
    }

    const c1On = this.activeControls['C1'] !== false;
    const c4On = this.activeControls['C4'] !== false;
    const dupCheckOn = this.activeControls['DEF-DUP'] === true;

    for (let i = this.packets.length - 1; i >= 0; i--) {
      const p = this.packets[i];

      if (p.blockedAtCredit || p.stalledAtShip) {
        p.ttlAfterStop = (p.ttlAfterStop ?? 1.2) - dt;
        p.mesh.position.y = p.yBase + Math.abs(Math.sin(performance.now() * 0.01)) * 0.14;
        if (p.ttlAfterStop <= 0) {
          this.packetGroup.remove(p.mesh);
          this.packets.splice(i, 1);
        }
        continue;
      }

      p.progress += dt * p.speed * this.simSpeed;
      const t = THREE.MathUtils.clamp(p.progress, 0, 1);
      const curX = THREE.MathUtils.lerp(p.startX, p.endX, t);
      p.mesh.position.x = curX;

      if (p.kind === 'vouch' || p.kind === 'trace' || p.kind === 'match') {
        p.mesh.position.y = p.yBase + Math.sin(t * Math.PI) * 0.55;
        p.mesh.rotation.y += dt * 2.5;
      } else {
        p.mesh.position.y = p.yBase;
      }

      // Evaluate Credit Gate at x = -2
      if (!p.evaluatedCredit && !p.reverse && curX >= -2) {
        p.evaluatedCredit = true;
        if (p.kind === 'overlimit') {
          if (c1On) {
            p.blockedAtCredit = true;
            this.creditGateTargetRot = 0; // Drop barrier
            audioSynth.playAlert();
            this.callbacks.onSimLog({
              id: p.id,
              timestamp: new Date().toLocaleTimeString(),
              packetType: 'Over-Limit Order',
              stage: 'credit',
              status: 'blocked',
              message: `${p.id}: C1 automated credit limit gate REJECTED over-limit order.`,
            });
          } else {
            this.creditGateTargetRot = -0.85;
            this.callbacks.onSimLog({
              id: p.id,
              timestamp: new Date().toLocaleTimeString(),
              packetType: 'Over-Limit Order',
              stage: 'credit',
              status: 'flagged',
              message: `${p.id}: C1 disabled — uncreditworthy order slipped past Credit Gate!`,
            });
          }
        } else {
          this.creditGateTargetRot = -0.85;
        }
      }

      // Evaluate Shipping Dock at x = 2
      if (!p.evaluatedShip && !p.reverse && curX >= 2) {
        p.evaluatedShip = true;
        if (p.kind === 'unbilled' && !c4On) {
          p.stalledAtShip = true;
          audioSynth.playAlert();
          this.callbacks.onSimLog({
            id: p.id,
            timestamp: new Date().toLocaleTimeString(),
            packetType: 'Unbilled Shipment',
            stage: 'shipping',
            status: 'flagged',
            message: `${p.id}: C4 disabled — shipment left dock without forwarding BOL to Billing!`,
          });
        }
      }

      // Evaluate Billing Vault arrival
      if (t >= 1) {
        if (!p.evaluatedBilling) {
          p.evaluatedBilling = true;
          if (p.kind === 'duplicate') {
            if (dupCheckOn) {
              audioSynth.playPass();
              this.callbacks.onSimLog({
                id: p.id,
                timestamp: new Date().toLocaleTimeString(),
                packetType: 'Duplicate Invoice',
                stage: 'billing',
                status: 'blocked',
                message: `${p.id}: Duplicate Invoice Check intercepted double entry before GL posting.`,
              });
            } else {
              audioSynth.playAlert();
              this.callbacks.onSimLog({
                id: p.id,
                timestamp: new Date().toLocaleTimeString(),
                packetType: 'Duplicate Invoice',
                stage: 'billing',
                status: 'flagged',
                message: `${p.id}: Hillsburg Deficiency — duplicate invoice posted twice to Sales Journal!`,
              });
            }
          } else if (p.kind === 'cutoff') {
            this.callbacks.onSimLog({
              id: p.id,
              timestamp: new Date().toLocaleTimeString(),
              packetType: 'Year-End Cutoff',
              stage: 'billing',
              status: 'flagged',
              message: `${p.id}: Dec 31 BOL date mismatch detected against Jan invoice date (Proc. 13c).`,
            });
          } else if (p.kind === 'vouch') {
            this.callbacks.onSimLog({
              id: p.id,
              timestamp: new Date().toLocaleTimeString(),
              packetType: 'Vouching Probe',
              stage: 'orders',
              status: 'passed',
              message: `${p.id}: Vouched Journal → Invoice → BOL → Customer Order (Occurrence verified).`,
            });
          } else if (p.kind === 'trace') {
            this.callbacks.onSimLog({
              id: p.id,
              timestamp: new Date().toLocaleTimeString(),
              packetType: 'Tracing Probe',
              stage: 'billing',
              status: 'passed',
              message: `${p.id}: Traced Bill of Lading → Sales Invoice → Sales Journal (Completeness verified).`,
            });
          } else if (p.kind === 'match') {
            this.callbacks.onSimLog({
              id: p.id,
              timestamp: new Date().toLocaleTimeString(),
              packetType: '3-Way Match',
              stage: 'billing',
              status: 'passed',
              message: `${p.id}: Quantity & price matched across Order ↔ BOL ↔ Invoice (Accuracy verified).`,
            });
          } else {
            this.callbacks.onSimLog({
              id: p.id,
              timestamp: new Date().toLocaleTimeString(),
              packetType: 'Standard Sale',
              stage: 'billing',
              status: 'passed',
              message: `${p.id}: Cleared C1–C11 controls and posted to AR Database & General Ledger.`,
            });
          }
        }
        this.packetGroup.remove(p.mesh);
        this.packets.splice(i, 1);
      }
    }
  }

  private updateProjections() {
    const width = this.container.clientWidth;
    const height = this.container.clientHeight;
    if (width === 0 || height === 0) return;

    const labels: ScreenLabel[] = [];
    for (const [id, entry] of this.moduleMeshes.entries()) {
      if (entry.data.type === 'conduit_bridge') continue;
      _v3.set(entry.data.gridX, entry.group.position.y + 2.55, entry.data.gridZ);
      _v3.project(this.camera);
      const sx = ((_v3.x + 1) / 2) * width;
      const sy = ((-_v3.y + 1) / 2) * height;
      const visible = _v3.z >= -1 && _v3.z <= 1 && sx > 30 && sx < width - 30 && sy > 20 && sy < height - 40;
      labels.push({
        id,
        label: entry.data.label,
        sub: entry.data.controlId ? `Control ${entry.data.controlId}` : entry.data.stageId.toUpperCase(),
        x: sx,
        y: sy,
        visible,
        isSelected: id === this.selectedModuleId,
        isHovered: id === this.hoveredModuleId,
      });
    }
    this.callbacks.onLabelsUpdate(labels);
  }

  private handleResize() {
    if (this.disposed) return;
    const width = Math.max(this.container.clientWidth, 320);
    const height = Math.max(this.container.clientHeight, 240);
    const aspect = width / height;

    this.camera.left = (-this.frustumSize * aspect) / 2;
    this.camera.right = (this.frustumSize * aspect) / 2;
    this.camera.top = this.frustumSize / 2;
    this.camera.bottom = -this.frustumSize / 2;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl.fenceSync) {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = () => {
    if (this.disposed) return;
    const dt = Math.min(this.clock.getDelta(), 0.08);
    const elapsed = this.clock.getElapsedTime();

    // Smoothly damp exploded layers
    this.explodedFactor = THREE.MathUtils.damp(this.explodedFactor, this.targetExplodedFactor, 7, dt);
    this.gridGroup.position.y = -this.explodedFactor * 1.1;
    this.flowGroup.position.y = this.explodedFactor * 2.1;
    this.packetGroup.position.y = this.explodedFactor * 1.15;

    // Smoothly damp modules drop-in + exploded tier offset
    for (const entry of this.moduleMeshes.values()) {
      const target = entry.data.type === 'control_pylon' || entry.data.type === 'scanner_arch'
        ? this.explodedFactor * 0.9
        : this.explodedFactor * 0.35;
      entry.group.position.y = THREE.MathUtils.damp(entry.group.position.y, target, 8, dt);

      const parts = entry.group.userData.animParts;
      if (parts?.prismOrb) {
        parts.prismOrb.rotation.y += dt * 1.4;
        parts.prismOrb.position.y = 1.24 + Math.sin(elapsed * 2.2) * 0.05;
      }
      if (parts?.armPivot) {
        this.creditGateCurRot = THREE.MathUtils.damp(this.creditGateCurRot, this.creditGateTargetRot, 8, dt);
        parts.armPivot.rotation.z = this.creditGateCurRot;
      }
      if (parts?.beacon && entry.data.controlId) {
        const isCtrlOn = this.activeControls[entry.data.controlId] !== false;
        const mat = parts.beacon.material as THREE.MeshStandardMaterial;
        if (!isCtrlOn) {
          mat.color.setHex(0xef4444);
          mat.emissive.setHex(0xdc2626);
        } else {
          mat.color.setHex(0x22c55e);
          mat.emissive.setHex(0x16a34a);
        }
      }
    }

    // Return credit gate arm up gently if C1 is active
    if (this.activeControls['C1'] !== false && Math.random() < dt * 0.6) {
      this.creditGateTargetRot = -0.85;
    }

    // Selection ring subtle hover pulse
    if (this.selectionRing.visible) {
      const s = 1 + Math.sin(elapsed * 3.5) * 0.035;
      this.selectionRing.scale.set(s, 1, s);
    }

    // Smooth camera preset transition
    if (this.camTransitioning) {
      const alpha = 1 - Math.exp(-6 * dt);
      this.camera.position.lerp(this.camTargetPos, alpha);
      this.controls.target.lerp(this.camTargetLook, alpha);
      this.camera.zoom = THREE.MathUtils.lerp(this.camera.zoom, this.camTargetZoom, alpha);
      this.camera.updateProjectionMatrix();
      if (
        this.camera.position.distanceTo(this.camTargetPos) < 0.05 &&
        Math.abs(this.camera.zoom - this.camTargetZoom) < 0.01
      ) {
        this.camTransitioning = false;
      }
    }

    this.controls.update();
    this.updatePackets(dt);
    this.updateProjections();

    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.resizeObserver.disconnect();

    const dom = this.renderer.domElement;
    dom.removeEventListener('webglcontextlost', this.onWebGLContextLost);
    dom.removeEventListener('webglcontextrestored', this.onWebGLContextRestored);
    dom.removeEventListener('pointermove', this.onPointerMove);
    dom.removeEventListener('pointerdown', this.onPointerDown);
    dom.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('keydown', this.onKeyDown);

    this.controls.dispose();
    this.mats.dispose();
    this.pmremEnv.dispose();
    this.scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        (obj as THREE.Mesh).geometry.dispose();
      }
    });
    this.renderer.dispose();
    if (dom.parentNode === this.container) {
      this.container.removeChild(dom);
    }
  }
}
