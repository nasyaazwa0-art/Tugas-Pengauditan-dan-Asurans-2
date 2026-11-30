import * as THREE from 'three';
import { DIORAMA_ITEMS } from '../data/auditData';
import { DioramaTexturePack } from './proceduralTextures';

export interface AnimatedPacket {
  mesh: THREE.Mesh;
  curve: THREE.CatmullRomCurve3;
  speed: number;
  offset: number;
}

export interface AnimatedCharacter {
  group: THREE.Group;
  headGroup: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  basePos: THREE.Vector3;
  baseRotY: number;
  phase: number;
  mode: 'idle' | 'inspect' | 'patrol';
  patrolPath?: THREE.Vector3[];
}

export interface DioramaDynamicHandles {
  root: THREE.Group;
  interactables: THREE.Object3D[];
  itemGroups: Map<string, THREE.Group>;
  explodeTargets: { group: THREE.Object3D; baseY: number; liftY: number }[];
  animatedPackets: AnimatedPacket[];
  animatedCharacters: AnimatedCharacter[];
  // Dynamic audit state targets
  phantomInvoiceGroup: THREE.Group;
  phantomBeaconMat: THREE.MeshStandardMaterial;
  unbilledInvoicePacket: THREE.Group;
  unbilledBeaconMat: THREE.MeshStandardMaterial;
  priceDiscrepancyBar: THREE.Mesh;
  priceBeaconMat: THREE.MeshStandardMaterial;
  cutoffLaserPlane: THREE.Mesh;
  cutoffLaserMat: THREE.MeshStandardMaterial;
  cutoffInvoiceToken: THREE.Group;
  itgcBoomArm: THREE.Group;
  itgcStatusMat: THREE.MeshStandardMaterial;
  ckpnLiquidColumn: THREE.Mesh;
  ckpnLiquidMat: THREE.MeshStandardMaterial;
  overlimitBar: THREE.Mesh;
  auditorAssetBar: THREE.Mesh;
  auditorProfitBar: THREE.Mesh;
  forkliftGroup: THREE.Group;
  selectionRing: THREE.Mesh;
  hoverRing: THREE.Mesh;
  dispose: () => void;
}

function addContactShadow(
  parent: THREE.Object3D,
  tex: THREE.Texture,
  w: number,
  d: number,
  x = 0,
  z = 0,
  opacity = 0.35,
): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(w, d);
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    opacity,
    depthWrite: false,
  });
  const m = new THREE.Mesh(geo, mat);
  m.rotation.x = -Math.PI / 2;
  m.position.set(x, 0.015, z);
  m.renderOrder = 1;
  parent.add(m);
  return m;
}

function registerHitbox(
  parent: THREE.Group,
  itemId: string,
  size: [number, number, number],
  centerOffset: [number, number, number],
  interactables: THREE.Object3D[],
) {
  const geo = new THREE.BoxGeometry(size[0], size[1], size[2]);
  const mat = new THREE.MeshBasicMaterial({ visible: false });
  const hitbox = new THREE.Mesh(geo, mat);
  hitbox.position.set(centerOffset[0], centerOffset[1], centerOffset[2]);
  hitbox.layers.set(1);
  hitbox.userData.itemId = itemId;
  parent.add(hitbox);
  interactables.push(hitbox);
}

function makeRoundedBoxShape(w: number, d: number, r: number): THREE.Shape {
  const hw = w / 2;
  const hd = d / 2;
  const shape = new THREE.Shape();
  shape.moveTo(-hw + r, -hd);
  shape.lineTo(hw - r, -hd);
  shape.quadraticCurveTo(hw, -hd, hw, -hd + r);
  shape.lineTo(hw, hd - r);
  shape.quadraticCurveTo(hw, hd, hw - r, hd);
  shape.lineTo(-hw + r, hd);
  shape.quadraticCurveTo(-hw, hd, -hw, hd - r);
  shape.lineTo(-hw, -hd + r);
  shape.quadraticCurveTo(-hw, -hd, -hw + r, -hd);
  return shape;
}

function enableShadows(obj: THREE.Object3D, cast = true, receive = true) {
  obj.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      child.castShadow = cast;
      child.receiveShadow = receive;
    }
  });
}

export function buildAuditDiorama(
  textures: DioramaTexturePack,
  isSoftwareGl: boolean,
): DioramaDynamicHandles {
  const root = new THREE.Group();
  const interactables: THREE.Object3D[] = [];
  const itemGroups = new Map<string, THREE.Group>();
  const explodeTargets: { group: THREE.Object3D; baseY: number; liftY: number }[] = [];
  const animatedPackets: AnimatedPacket[] = [];
  const animatedCharacters: AnimatedCharacter[] = [];

  const disposableGeos: THREE.BufferGeometry[] = [];
  const disposableMats: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposableGeos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposableMats.push(m);
    return m;
  };

  // ==================== SHARED PBR MATERIALS ====================
  const matPlinthStone = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xdbe2ea, roughness: 0.78, metalness: 0.05 }),
  );
  const matPlinthOak = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x9a7b56, roughness: 0.58, metalness: 0.05 }),
  );
  const matDeck = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.floorGrid,
      roughness: 0.72,
      metalness: 0.06,
    }),
  );
  const matRoad = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.roadSurface,
      roughness: 0.85,
      metalness: 0.04,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );
  const matSteel = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.28, metalness: 0.82 }),
  );
  const matAluminum = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.24, metalness: 0.86 }),
  );
  const matBrass = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xd97706,
      roughness: 0.22,
      metalness: 0.9,
      anisotropy: 0.7,
    }),
  );
  const matDarkSlate = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55, metalness: 0.25 }),
  );
  const matWhiteWall = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.65, metalness: 0.05 }),
  );
  const matTeal = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.42, metalness: 0.2 }),
  );
  const matEmerald = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.4, metalness: 0.18 }),
  );
  const matAmber = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.42, metalness: 0.22 }),
  );
  const matRed = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.4, metalness: 0.18 }),
  );
  const matBlue = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.4, metalness: 0.2 }),
  );
  const matPurple = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x7c3aed, roughness: 0.38, metalness: 0.22 }),
  );
  const matGlass = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xe0f2fe,
      roughness: 0.08,
      metalness: 0.05,
      transmission: isSoftwareGl ? 0 : 0.72,
      transparent: true,
      opacity: isSoftwareGl ? 0.38 : 0.92,
      ior: 1.5,
      thickness: 0.4,
      depthWrite: false,
    }),
  );

  // ==================== 1. ARCHITECTURAL DIORAMA PLINTH ====================
  const plinthGroup = new THREE.Group();
  const baseShape = makeRoundedBoxShape(23.6, 18.8, 0.7);
  const baseGeo = trackGeo(
    new THREE.ExtrudeGeometry(baseShape, {
      depth: 0.85,
      bevelEnabled: true,
      bevelThickness: 0.12,
      bevelSize: 0.12,
      bevelSegments: 3,
    }),
  );
  baseGeo.rotateX(Math.PI / 2);
  const baseSlab = new THREE.Mesh(baseGeo, matPlinthStone);
  baseSlab.position.y = -0.15;
  baseSlab.receiveShadow = true;
  plinthGroup.add(baseSlab);

  // Warm oak lower trim plinth
  const trimShape = makeRoundedBoxShape(24.1, 19.3, 0.8);
  const trimGeo = trackGeo(
    new THREE.ExtrudeGeometry(trimShape, {
      depth: 0.36,
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.06,
      bevelSegments: 2,
    }),
  );
  trimGeo.rotateX(Math.PI / 2);
  const trimSlab = new THREE.Mesh(trimGeo, matPlinthOak);
  trimSlab.position.y = -0.82;
  trimSlab.receiveShadow = true;
  plinthGroup.add(trimSlab);

  // Top walkable/grid deck
  const deckGeo = trackGeo(new THREE.BoxGeometry(22.8, 0.14, 18.0));
  const deckMesh = new THREE.Mesh(deckGeo, matDeck);
  deckMesh.position.y = -0.07;
  deckMesh.receiveShadow = true;
  plinthGroup.add(deckMesh);

  // Brass corner brackets (4 corners)
  const cornerGeo = trackGeo(new THREE.BoxGeometry(0.65, 0.45, 0.65));
  [
    [-11.8, -0.5, -9.4],
    [11.8, -0.5, -9.4],
    [-11.8, -0.5, 9.4],
    [11.8, -0.5, 9.4],
  ].forEach(([cx, cy, cz]) => {
    const c = new THREE.Mesh(cornerGeo, matBrass);
    c.position.set(cx, cy, cz);
    plinthGroup.add(c);
  });

  // Logistics Road Boulevard (East-West & North-South crossroad)
  const mainRoad = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(21.6, 2.3)), matRoad);
  mainRoad.rotation.x = -Math.PI / 2;
  mainRoad.position.set(0, 0.025, 1.8);
  mainRoad.receiveShadow = true;
  plinthGroup.add(mainRoad);

  const spurRoad = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(2.2, 8.6)), matRoad);
  spurRoad.rotation.x = -Math.PI / 2;
  spurRoad.rotation.z = Math.PI / 2;
  spurRoad.position.set(6.5, 0.028, -2.5);
  spurRoad.rotation.z = 0;
  spurRoad.receiveShadow = true;
  plinthGroup.add(spurRoad);

  // Subtle zone floor pads (offset Y >= 0.025 to prevent Z-fighting)
  const addZonePad = (x: number, z: number, w: number, d: number, color: number) => {
    const pad = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(w, 0.06, d)),
      trackMat(new THREE.MeshStandardMaterial({ color, roughness: 0.75, metalness: 0.06 })),
    );
    pad.position.set(x, 0.03, z);
    pad.receiveShadow = true;
    plinthGroup.add(pad);
  };
  addZonePad(-6.2, -5.0, 8.8, 6.2, 0xe2e8f0); // Zona 1: ERP & Kredit
  addZonePad(4.8, -5.2, 10.2, 5.8, 0xdce7e5); // Zona 2: Gudang Alkes
  addZonePad(-5.6, 5.4, 9.4, 5.6, 0xe4e8f0); // Zona 3: Keuangan & CKPN
  addZonePad(5.6, 5.8, 10.0, 5.2, 0xe8ece8); // Zona 4: Boulevard Klien

  root.add(plinthGroup);

  // ==================== INSTANCED PERIMETER BOLLARDS & TREES ====================
  // 28 architectural perimeter bollards via InstancedMesh
  const bollardGeo = trackGeo(new THREE.CylinderGeometry(0.08, 0.1, 0.55, 10));
  bollardGeo.translate(0, 0.275, 0);
  const bollardMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.35, metalness: 0.75 }),
  );
  const bollardPositions: [number, number][] = [];
  for (let x = -10.5; x <= 10.5; x += 3.0) {
    bollardPositions.push([x, -8.7], [x, 8.7]);
  }
  for (let z = -6.0; z <= 6.0; z += 3.0) {
    bollardPositions.push([-11.1, z], [11.1, z]);
  }
  const bollardInst = new THREE.InstancedMesh(bollardGeo, bollardMat, bollardPositions.length);
  const dummy = new THREE.Object3D();
  bollardPositions.forEach(([bx, bz], idx) => {
    dummy.position.set(bx, 0, bz);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    bollardInst.setMatrixAt(idx, dummy.matrix);
  });
  bollardInst.instanceMatrix.needsUpdate = true;
  bollardInst.computeBoundingSphere();
  bollardInst.castShadow = true;
  root.add(bollardInst);

  // Composite miniature studio trees around perimeter (6 trees)
  const addStudioTree = (tx: number, tz: number, scale = 1) => {
    const g = new THREE.Group();
    addContactShadow(g, textures.contactShadow, 1.3 * scale, 1.3 * scale, 0, 0, 0.28);
    const pot = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.32, 0.26, 0.24, 12)), matDarkSlate);
    pot.position.y = 0.12;
    const trunk = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.08, 0.12, 0.75, 8)),
      matPlinthOak,
    );
    trunk.position.y = 0.52;
    const canopyMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x3f7d58, roughness: 0.82, metalness: 0.02 }),
    );
    const c1 = new THREE.Mesh(trackGeo(new THREE.IcosahedronGeometry(0.45, 1)), canopyMat);
    c1.position.set(0, 1.05, 0);
    const c2 = new THREE.Mesh(trackGeo(new THREE.IcosahedronGeometry(0.32, 1)), canopyMat);
    c2.position.set(0.22, 0.9, 0.15);
    const c3 = new THREE.Mesh(trackGeo(new THREE.IcosahedronGeometry(0.3, 1)), canopyMat);
    c3.position.set(-0.2, 0.92, -0.12);
    g.add(pot, trunk, c1, c2, c3);
    g.scale.setScalar(scale);
    g.position.set(tx, 0, tz);
    enableShadows(g);
    root.add(g);
  };
  addStudioTree(-10.4, -7.8, 1.05);
  addStudioTree(-10.4, 7.6, 0.95);
  addStudioTree(10.3, -7.8, 1.0);
  addStudioTree(10.3, 7.8, 1.05);
  addStudioTree(-1.1, -7.8, 0.85);
  addStudioTree(0.4, 7.8, 0.9);

  // Helper to build signage board
  const createSignBoard = (tex: THREE.Texture, w: number, h: number) => {
    const signGroup = new THREE.Group();
    const frame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w + 0.1, h + 0.1, 0.08)), matDarkSlate);
    const face = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(w, h)),
      trackMat(new THREE.MeshStandardMaterial({ map: tex, roughness: 0.4, metalness: 0.1 })),
    );
    face.position.z = 0.045;
    signGroup.add(frame, face);
    return signGroup;
  };

  // Helper to build composite Syringe Pump / Infuse Pump medical unit
  const createMedicalPumpCrate = (colorHex: number) => {
    const g = new THREE.Group();
    const body = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.42, 0.3, 0.34)),
      trackMat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35, metalness: 0.15 })),
    );
    body.position.y = 0.15;
    const band = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.44, 0.08, 0.36)),
      trackMat(new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.4, metalness: 0.2 })),
    );
    band.position.y = 0.22;
    const screen = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(0.22, 0.12)),
      trackMat(new THREE.MeshStandardMaterial({ color: 0x0f172a, emissive: 0x0284c7, emissiveIntensity: 0.4 })),
    );
    screen.position.set(-0.06, 0.15, 0.175);
    const syringeBarrel = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.03, 0.03, 0.24, 10)),
      matAluminum,
    );
    syringeBarrel.rotation.z = Math.PI / 2;
    syringeBarrel.position.set(0.05, 0.33, 0);
    g.add(body, band, screen, syringeBarrel);
    return g;
  };

  // Helper to build composite Delivery Truck (8+ parts)
  const createDeliveryTruck = (accentMat: THREE.Material) => {
    const truck = new THREE.Group();
    addContactShadow(truck, textures.contactShadow, 2.5, 1.4, 0, 0, 0.38);

    const chassis = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.05, 0.16, 0.96)), matDarkSlate);
    chassis.position.y = 0.22;

    const cargo = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.35, 0.95, 0.98)), matWhiteWall);
    cargo.position.set(-0.3, 0.76, 0);

    const stripe = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.37, 0.16, 1.0)), accentMat);
    stripe.position.set(-0.3, 0.76, 0);

    const cab = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.62, 0.74, 0.94)), matAluminum);
    cab.position.set(0.72, 0.65, 0);

    const windshield = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 0.34, 0.82)), matDarkSlate);
    windshield.position.set(1.02, 0.76, 0);

    const bumper = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, 0.14, 0.98)), matSteel);
    bumper.position.set(1.04, 0.26, 0);

    const wheelGeo = trackGeo(new THREE.CylinderGeometry(0.2, 0.2, 0.14, 14));
    wheelGeo.rotateX(Math.PI / 2);
    const hubGeo = trackGeo(new THREE.CylinderGeometry(0.09, 0.09, 0.16, 10));
    hubGeo.rotateX(Math.PI / 2);

    [
      [-0.65, 0.2, 0.48],
      [-0.65, 0.2, -0.48],
      [0.68, 0.2, 0.48],
      [0.68, 0.2, -0.48],
    ].forEach(([wx, wy, wz]) => {
      const w = new THREE.Mesh(wheelGeo, matDarkSlate);
      w.position.set(wx, wy, wz);
      const h = new THREE.Mesh(hubGeo, matAluminum);
      h.position.set(wx, wy, wz);
      truck.add(w, h);
    });

    truck.add(chassis, cargo, stripe, cab, windshield, bumper);
    enableShadows(truck);
    return truck;
  };

  // ==================== ZONA 1: ERP SERVER & ITGC (ctrl-erp) ====================
  const erpGroup = new THREE.Group();
  erpGroup.position.set(-8.2, 0.06, -6.8);
  addContactShadow(erpGroup, textures.contactShadow, 3.6, 2.8);

  const serverPlatform = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.1, 0.18, 2.3)), matDarkSlate);
  serverPlatform.position.y = 0.09;
  erpGroup.add(serverPlatform);

  // Two server racks
  for (let i = 0; i < 2; i++) {
    const rack = new THREE.Group();
    rack.position.set(-0.7 + i * 1.15, 0.18, -0.35);
    const cabinet = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.88, 2.1, 0.85)), matSteel);
    cabinet.position.y = 1.05;
    const face = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(0.76, 1.9)),
      trackMat(
        new THREE.MeshStandardMaterial({
          map: textures.serverFront,
          emissive: 0x0f766e,
          emissiveMap: textures.serverFront,
          emissiveIntensity: 0.55,
          roughness: 0.3,
        }),
      ),
    );
    face.position.set(0, 1.05, 0.43);
    const glassDoor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.82, 1.96, 0.04)), matGlass);
    glassDoor.position.set(0, 1.05, 0.46);
    const topFan = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.24, 0.12, 12)), matAluminum);
    topFan.position.set(0, 2.16, 0);
    rack.add(cabinet, face, glassDoor, topFan);
    erpGroup.add(rack);
  }

  // ITGC Credit & BOL Gate Pillar + Boom Arm
  const gatePillar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.36, 1.15, 0.36)), matDarkSlate);
  gatePillar.position.set(1.25, 0.75, 0.55);
  const itgcStatusMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xdc2626,
      emissive: 0xdc2626,
      emissiveIntensity: 0.65,
      roughness: 0.3,
    }),
  );
  const itgcLamp = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.14, 14, 14)), itgcStatusMat);
  itgcLamp.position.set(1.25, 1.42, 0.55);
  const itgcBoomArm = new THREE.Group();
  itgcBoomArm.position.set(1.25, 1.05, 0.55);
  const boomBar = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.5, 0.1, 0.1)),
    trackMat(new THREE.MeshStandardMaterial({ map: textures.hazardStripe, roughness: 0.4 })),
  );
  boomBar.position.set(0.75, 0, 0);
  itgcBoomArm.add(boomBar);
  itgcBoomArm.rotation.z = 0.72; // Initially open/bypassed before AJP!
  erpGroup.add(gatePillar, itgcLamp, itgcBoomArm);

  const erpSign = createSignBoard(textures.signageMap.erp, 2.3, 0.65);
  erpSign.position.set(0, 2.75, -0.35);
  erpGroup.add(erpSign);

  registerHitbox(erpGroup, 'ctrl-erp', [3.2, 3.0, 2.4], [0, 1.5, 0], interactables);
  enableShadows(erpGroup);
  root.add(erpGroup);
  itemGroups.set('ctrl-erp', erpGroup);

  // ==================== ZONA 1: BILLING & ANOMALI C (INV-1092) ====================
  const billingGroup = new THREE.Group();
  billingGroup.position.set(-4.4, 0.06, -5.6);
  addContactShadow(billingGroup, textures.contactShadow, 2.6, 2.2);

  // Composite workstation desk + dual monitors + brass lamp + price variance column
  const deskTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.1, 0.1, 1.15)), matPlinthOak);
  deskTop.position.y = 0.78;
  const legGeo = trackGeo(new THREE.CylinderGeometry(0.05, 0.04, 0.76, 8));
  [
    [-0.92, 0.38, -0.45],
    [0.92, 0.38, -0.45],
    [-0.92, 0.38, 0.45],
    [0.92, 0.38, 0.45],
  ].forEach(([lx, ly, lz]) => {
    const leg = new THREE.Mesh(legGeo, matSteel);
    leg.position.set(lx, ly, lz);
    billingGroup.add(leg);
  });

  // Monitors
  for (let m = 0; m < 2; m++) {
    const mon = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.72, 0.46, 0.05)), matDarkSlate);
    mon.position.set(-0.38 + m * 0.78, 1.16, -0.24);
    mon.rotation.y = m === 0 ? 0.14 : -0.14;
    const scr = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(0.64, 0.38)),
      trackMat(new THREE.MeshStandardMaterial({ color: 0x0f172a, emissive: 0x0ea5e9, emissiveIntensity: 0.45 })),
    );
    scr.position.set(-0.38 + m * 0.78, 1.16, -0.21);
    scr.rotation.y = m === 0 ? 0.14 : -0.14;
    billingGroup.add(mon, scr);
  }

  // Invoice INV-1092 plaque + price variance column
  const inv1092Card = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.65, 0.85, 0.05)),
    trackMat(new THREE.MeshStandardMaterial({ map: textures.docMap['INV-1092'], roughness: 0.5 })),
  );
  inv1092Card.position.set(-0.7, 1.25, 0.25);
  inv1092Card.rotation.y = 0.25;

  const priceBeaconMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xea580c,
      emissive: 0xea580c,
      emissiveIntensity: 0.5,
      roughness: 0.3,
    }),
  );
  const stdPriceBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.8, 0.24)), matTeal);
  stdPriceBar.position.set(0.55, 1.22, 0.28);
  const priceDiscrepancyBar = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.24, 1.0, 0.24)),
    priceBeaconMat,
  );
  priceDiscrepancyBar.geometry.translate(0, 0.5, 0);
  priceDiscrepancyBar.position.set(0.85, 0.83, 0.28);
  priceDiscrepancyBar.scale.y = 1.15; // Overbilled 2.1M vs 1.8M

  billingGroup.add(deskTop, inv1092Card, stdPriceBar, priceDiscrepancyBar);
  registerHitbox(billingGroup, 'anomali-c', [2.3, 2.2, 1.6], [0, 1.1, 0], interactables);
  enableShadows(billingGroup);
  root.add(billingGroup);
  itemGroups.set('anomali-c', billingGroup);

  // ==================== ZONA 1: KELAS 1 PENJUALAN HUB (trx-penjualan) ====================
  const salesHub = new THREE.Group();
  salesHub.position.set(-3.4, 0.06, -2.8);
  addContactShadow(salesHub, textures.contactShadow, 2.2, 2.0);
  const hubBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.95, 1.05, 0.25, 6)), matTeal);
  hubBase.position.y = 0.125;
  const hubPedestal = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.45, 0.55, 0.85, 6)), matWhiteWall);
  hubPedestal.position.y = 0.675;
  const hubRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.62, 0.06, 10, 24)), matBrass);
  hubRing.rotation.x = Math.PI / 2;
  hubRing.position.y = 1.15;
  const hubCore = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.32, 0)), matTeal);
  hubCore.position.y = 1.48;
  salesHub.add(hubBase, hubPedestal, hubRing, hubCore);
  registerHitbox(salesHub, 'trx-penjualan', [2.0, 2.0, 2.0], [0, 1.0, 0], interactables);
  enableShadows(salesHub);
  root.add(salesHub);
  itemGroups.set('trx-penjualan', salesHub);

  // ==================== ZONA 1: ANOMALI E OVERLIMIT & CREDIT DESK (anomali-e) ====================
  const creditGroup = new THREE.Group();
  creditGroup.position.set(-8.2, 0.06, -2.5);
  addContactShadow(creditGroup, textures.contactShadow, 2.8, 2.4);

  const creditDesk = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.0, 0.78, 1.1)), matWhiteWall);
  creditDesk.position.y = 0.39;
  const creditTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.1, 0.08, 1.2)), matDarkSlate);
  creditTop.position.y = 0.82;

  // Credit Limit Meter Tower (Rp 500M threshold ring vs Rp 850M bar!)
  const limitRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.42, 0.05, 10, 24)), matAmber);
  limitRing.rotation.x = Math.PI / 2;
  limitRing.position.set(-0.5, 1.6, 0);

  const limitBaseBar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.18, 0.75, 14)), matTeal);
  limitBaseBar.position.set(-0.5, 1.23, 0);

  const overlimitBarGeo = trackGeo(new THREE.CylinderGeometry(0.16, 0.16, 1.0, 14));
  overlimitBarGeo.translate(0, 0.5, 0);
  const overlimitBar = new THREE.Mesh(overlimitBarGeo, matPurple);
  overlimitBar.position.set(0.15, 0.86, 0);
  overlimitBar.scale.y = 1.45; // 850M towering past 500M limit!

  const inv1100Card = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.62, 0.82, 0.05)),
    trackMat(new THREE.MeshStandardMaterial({ map: textures.docMap['INV-1100'], roughness: 0.5 })),
  );
  inv1100Card.position.set(0.75, 1.27, 0.2);
  inv1100Card.rotation.y = -0.3;

  creditGroup.add(creditDesk, creditTop, limitRing, limitBaseBar, overlimitBar, inv1100Card);
  registerHitbox(creditGroup, 'anomali-e', [2.5, 2.6, 1.8], [0, 1.3, 0], interactables);
  enableShadows(creditGroup);
  root.add(creditGroup);
  itemGroups.set('anomali-e', creditGroup);

  // ==================== ZONA 2: GUDANG ALKES & FORKLIFT (ctrl-warehouse) ====================
  const warehouseGroup = new THREE.Group();
  warehouseGroup.position.set(4.2, 0.06, -6.2);
  addContactShadow(warehouseGroup, textures.contactShadow, 8.8, 4.8);

  const whFloor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(8.2, 0.12, 4.2)), matAluminum);
  whFloor.position.y = 0.06;
  warehouseGroup.add(whFloor);

  // Steel structural columns (6)
  const colGeo = trackGeo(new THREE.BoxGeometry(0.22, 2.75, 0.22));
  [
    [-3.9, 1.43, -1.9],
    [0, 1.43, -1.9],
    [3.9, 1.43, -1.9],
    [-3.9, 1.43, 1.9],
    [0, 1.43, 1.9],
    [3.9, 1.43, 1.9],
  ].forEach(([cx, cy, cz]) => {
    const col = new THREE.Mesh(colGeo, matSteel);
    col.position.set(cx, cy, cz);
    warehouseGroup.add(col);
  });

  // Back cutaway wall + sign
  const whBackWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(8.0, 2.6, 0.16)), matWhiteWall);
  whBackWall.position.set(0, 1.38, -1.95);
  const whSign = createSignBoard(textures.signageMap.warehouse, 3.8, 0.85);
  whSign.position.set(0, 2.2, -1.8);
  warehouseGroup.add(whBackWall, whSign);

  // Explodable Roof Truss Group
  const whRoofGroup = new THREE.Group();
  const roofDeck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(8.5, 0.14, 4.5)), matTeal);
  roofDeck.position.set(0, 2.88, 0);
  const skylight = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.6, 0.18, 1.8)), matGlass);
  skylight.position.set(0, 2.92, 0);
  whRoofGroup.add(roofDeck, skylight);
  warehouseGroup.add(whRoofGroup);
  explodeTargets.push({ group: whRoofGroup, baseY: 0, liftY: 2.6 });

  // Pallet Racking + InstancedMesh Medical Boxes (24 crates)
  const crateGeo = trackGeo(new THREE.BoxGeometry(0.55, 0.36, 0.48));
  const crateMat = trackMat(new THREE.MeshStandardMaterial({ roughness: 0.62, metalness: 0.08 }));
  const crateInst = new THREE.InstancedMesh(crateGeo, crateMat, 24);
  const paletteColors = [new THREE.Color(0x0d9488), new THREE.Color(0xf8fafc), new THREE.Color(0x0284c7)];
  let cIdx = 0;
  for (let bay = 0; bay < 4; bay++) {
    for (let shelf = 0; shelf < 2; shelf++) {
      for (let slot = 0; slot < 3; slot++) {
        dummy.position.set(-2.8 + bay * 1.45 + (slot - 1) * 0.4, 0.35 + shelf * 0.72, -1.2);
        dummy.rotation.set(0, ((cIdx % 3) - 1) * 0.05, 0);
        dummy.scale.setScalar(0.92 + (cIdx % 4) * 0.04);
        dummy.updateMatrix();
        crateInst.setMatrixAt(cIdx, dummy.matrix);
        crateInst.setColorAt(cIdx, paletteColors[cIdx % 3]);
        cIdx++;
      }
    }
  }
  crateInst.instanceMatrix.needsUpdate = true;
  if (crateInst.instanceColor) crateInst.instanceColor.needsUpdate = true;
  crateInst.computeBoundingSphere();
  crateInst.castShadow = true;
  warehouseGroup.add(crateInst);

  // Featured Syringe Pump & Infuse Pump display units
  const pump1 = createMedicalPumpCrate(0x0d9488);
  pump1.position.set(2.2, 0.12, 0.6);
  pump1.scale.setScalar(1.35);
  const pump2 = createMedicalPumpCrate(0x0284c7);
  pump2.position.set(3.0, 0.12, 0.6);
  pump2.scale.setScalar(1.35);
  warehouseGroup.add(pump1, pump2);

  // Composite Forklift
  const forkliftGroup = new THREE.Group();
  forkliftGroup.position.set(-1.5, 0.12, 0.7);
  const flBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.95, 0.45, 0.64)), matAmber);
  flBody.position.y = 0.32;
  const flCab = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.55, 0.55, 0.58)), matDarkSlate);
  flCab.position.set(-0.08, 0.8, 0);
  const flMast = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.1, 1.1, 0.5)), matSteel);
  flMast.position.set(0.54, 0.65, 0);
  const flForkL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.55, 0.05, 0.1)), matAluminum);
  flForkL.position.set(0.84, 0.18, 0.15);
  const flForkR = flForkL.clone();
  flForkR.position.z = -0.15;
  forkliftGroup.add(flBody, flCab, flMast, flForkL, flForkR);
  warehouseGroup.add(forkliftGroup);

  registerHitbox(warehouseGroup, 'ctrl-warehouse', [8.4, 3.0, 4.4], [0, 1.5, 0], interactables);
  enableShadows(warehouseGroup);
  root.add(warehouseGroup);
  itemGroups.set('ctrl-warehouse', warehouseGroup);

  // ==================== ZONA 2: ANOMALI A — PHANTOM BAY INV-1088 ====================
  const anomAGroup = new THREE.Group();
  anomAGroup.position.set(1.8, 0.06, -2.5);
  addContactShadow(anomAGroup, textures.contactShadow, 2.4, 2.2);

  const bayPad = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.1, 0.08, 1.9)), matDarkSlate);
  bayPad.position.y = 0.04;
  // Empty dock stripes
  const emptyDockStrip = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.9, 0.02, 0.25)),
    trackMat(new THREE.MeshStandardMaterial({ map: textures.hazardStripe, roughness: 0.5 })),
  );
  emptyDockStrip.position.set(0, 0.09, 0.8);

  const phantomBeaconMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xdc2626,
      emissive: 0xdc2626,
      emissiveIntensity: 0.55,
      transparent: true,
      opacity: 0.82,
      roughness: 0.25,
    }),
  );
  const phantomInvoiceGroup = new THREE.Group();
  phantomInvoiceGroup.position.set(0, 1.25, 0);
  const inv1088Mesh = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.8, 1.05, 0.06)),
    trackMat(new THREE.MeshStandardMaterial({ map: textures.docMap['INV-1088'], roughness: 0.45 })),
  );
  const ghostWire = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.15, 0.72, 0.85)),
    phantomBeaconMat,
  );
  ghostWire.position.set(0, -0.5, 0);
  phantomInvoiceGroup.add(inv1088Mesh, ghostWire);

  anomAGroup.add(bayPad, emptyDockStrip, phantomInvoiceGroup);
  registerHitbox(anomAGroup, 'anomali-a', [2.2, 2.4, 2.0], [0, 1.2, 0], interactables);
  enableShadows(anomAGroup);
  root.add(anomAGroup);
  itemGroups.set('anomali-a', anomAGroup);

  // ==================== ZONA 2: ANOMALI B — BOL-2045 UNBILLED SHIPMENT ====================
  const anomBGroup = new THREE.Group();
  anomBGroup.position.set(5.4, 0.06, 2.2);

  const truckB = createDeliveryTruck(matAmber);
  truckB.rotation.y = Math.PI * 0.15;
  anomBGroup.add(truckB);

  // Unloaded Syringe & Infuse Pump crates right beside Apotek Prima dock
  const pumpCrateB1 = createMedicalPumpCrate(0xd97706);
  pumpCrateB1.position.set(-0.9, 0, 1.05);
  const pumpCrateB2 = createMedicalPumpCrate(0x0d9488);
  pumpCrateB2.position.set(-0.35, 0, 1.15);
  const bolCard = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.58, 0.75, 0.05)),
    trackMat(new THREE.MeshStandardMaterial({ map: textures.docMap['BOL-2045'], roughness: 0.5 })),
  );
  bolCard.position.set(0.65, 1.45, 0.5);

  const unbilledBeaconMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd97706,
      emissive: 0xd97706,
      emissiveIntensity: 0.65,
      roughness: 0.25,
    }),
  );
  const alertBeaconB = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.18, 0)), unbilledBeaconMat);
  alertBeaconB.position.set(-0.6, 1.25, 1.0);

  // Hidden/rising billed invoice packet that arrives when AJP #2 is applied!
  const unbilledInvoicePacket = new THREE.Group();
  const invMatchMesh = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.55, 0.7, 0.06)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x059669, emissiveIntensity: 0.35 })),
  );
  unbilledInvoicePacket.add(invMatchMesh);
  unbilledInvoicePacket.position.set(0.65, 1.45, 0.5);
  unbilledInvoicePacket.scale.setScalar(0.001);

  anomBGroup.add(pumpCrateB1, pumpCrateB2, bolCard, alertBeaconB, unbilledInvoicePacket);
  registerHitbox(anomBGroup, 'anomali-b', [2.8, 2.2, 2.6], [0, 1.1, 0.4], interactables);
  root.add(anomBGroup);
  itemGroups.set('anomali-b', anomBGroup);

  // ==================== ZONA 2: ANOMALI D — CUTOFF GATE 31 DES 2023 (anomali-d) ====================
  const cutoffGroup = new THREE.Group();
  cutoffGroup.position.set(8.4, 0.06, -1.0);
  addContactShadow(cutoffGroup, textures.contactShadow, 3.6, 3.2);

  // Gantry bridge spanning the road
  const gantryL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 2.35, 0.24)), matDarkSlate);
  gantryL.position.set(-1.3, 1.175, -1.1);
  const gantryR = gantryL.clone();
  gantryR.position.set(-1.3, 1.175, 1.1);
  const gantryBeam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.42, 2.7)), matDarkSlate);
  gantryBeam.position.set(-1.3, 2.35, 0);

  const cutoffSignBoard = createSignBoard(textures.cutoffSign, 2.4, 0.62);
  cutoffSignBoard.rotation.y = -Math.PI / 2;
  cutoffSignBoard.position.set(-1.48, 2.35, 0);

  const cutoffLaserMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe11d48,
      emissive: 0xe11d48,
      emissiveIntensity: 0.55,
      transparent: true,
      opacity: 0.36,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  const cutoffLaserPlane = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(2.2, 2.0)), cutoffLaserMat);
  cutoffLaserPlane.rotation.y = Math.PI / 2;
  cutoffLaserPlane.position.set(-1.3, 1.05, 0);

  // Truck sitting on the 03 JAN 2024 side (+X)
  const truckD = createDeliveryTruck(matRed);
  truckD.position.set(0.35, 0, 0.25);
  truckD.rotation.y = -Math.PI / 2;

  // Invoice INV-1099 token sitting initially on the 31 DES 2023 side (-X), shifting when AJP #4 is applied
  const cutoffInvoiceToken = new THREE.Group();
  const inv1099Mesh = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.62, 0.82, 0.06)),
    trackMat(new THREE.MeshStandardMaterial({ map: textures.docMap['INV-1099'], roughness: 0.45 })),
  );
  cutoffInvoiceToken.add(inv1099Mesh);
  cutoffInvoiceToken.position.set(-2.1, 1.35, -0.5);

  cutoffGroup.add(
    gantryL,
    gantryR,
    gantryBeam,
    cutoffSignBoard,
    cutoffLaserPlane,
    truckD,
    cutoffInvoiceToken,
  );
  registerHitbox(cutoffGroup, 'anomali-d', [3.6, 2.8, 3.0], [-0.4, 1.4, 0], interactables);
  enableShadows(cutoffGroup);
  root.add(cutoffGroup);
  itemGroups.set('anomali-d', cutoffGroup);

  // ==================== ZONA 3: KAS & BANK (trx-kas) ====================
  const kasGroup = new THREE.Group();
  kasGroup.position.set(-8.2, 0.06, 3.4);
  addContactShadow(kasGroup, textures.contactShadow, 2.8, 2.4);

  const vaultBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.1, 1.65, 1.8)), matSteel);
  vaultBody.position.y = 0.825;
  const vaultTrim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.22, 0.16, 1.92)), matEmerald);
  vaultTrim.position.y = 1.68;
  // Circular vault door (Lathe/Cylinder + spoked wheel)
  const vaultDoor = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.55, 0.55, 0.14, 24)), matAluminum);
  vaultDoor.rotation.x = Math.PI / 2;
  vaultDoor.position.set(-0.2, 0.85, 0.92);
  const wheelRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.28, 0.04, 10, 20)), matBrass);
  wheelRing.position.set(-0.2, 0.85, 1.02);
  // Currency stacks in front
  for (let s = 0; s < 3; s++) {
    const stack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.18 + s * 0.08, 0.22)), matEmerald);
    stack.position.set(0.65, 0.09 + s * 0.04, 1.15);
    kasGroup.add(stack);
  }
  kasGroup.add(vaultBody, vaultTrim, vaultDoor, wheelRing);
  registerHitbox(kasGroup, 'trx-kas', [2.6, 2.1, 2.3], [0, 1.05, 0.2], interactables);
  enableShadows(kasGroup);
  root.add(kasGroup);
  itemGroups.set('trx-kas', kasGroup);

  // ==================== ZONA 3: RETUR PENJUALAN (trx-retur) ====================
  const returGroup = new THREE.Group();
  returGroup.position.set(-4.4, 0.06, 5.2);
  addContactShadow(returGroup, textures.contactShadow, 2.2, 1.9);

  const bench = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.9, 0.72, 1.1)), matWhiteWall);
  bench.position.y = 0.36;
  const benchTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.0, 0.08, 1.2)), matBlue);
  benchTop.position.y = 0.76;
  const rmaBox = createMedicalPumpCrate(0x0284c7);
  rmaBox.position.set(-0.4, 0.8, 0);
  const memoPad = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 0.06, 0.52)), matAmber);
  memoPad.position.set(0.5, 0.83, 0.1);
  memoPad.rotation.y = -0.2;
  returGroup.add(bench, benchTop, rmaBox, memoPad);
  registerHitbox(returGroup, 'trx-retur', [2.2, 1.8, 1.6], [0, 0.9, 0], interactables);
  enableShadows(returGroup);
  root.add(returGroup);
  itemGroups.set('trx-retur', returGroup);

  // ==================== ZONA 3: WRITE-OFF PIUTANG (trx-writeoff) ====================
  const writeoffGroup = new THREE.Group();
  writeoffGroup.position.set(-7.8, 0.06, 7.2);
  addContactShadow(writeoffGroup, textures.contactShadow, 2.0, 1.8);

  const cabinet = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.15, 1.35, 0.9)), matSteel);
  cabinet.position.y = 0.675;
  for (let d = 0; d < 3; d++) {
    const drawer = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.95, 0.32, 0.08)), matAluminum);
    drawer.position.set(0, 0.28 + d * 0.4, 0.45);
    writeoffGroup.add(drawer);
  }
  const stampHandle = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.12, 0.18, 0.35, 14)), matRed);
  stampHandle.position.set(0.2, 1.52, 0);
  writeoffGroup.add(cabinet, stampHandle);
  registerHitbox(writeoffGroup, 'trx-writeoff', [1.8, 1.9, 1.5], [0, 0.95, 0], interactables);
  enableShadows(writeoffGroup);
  root.add(writeoffGroup);
  itemGroups.set('trx-writeoff', writeoffGroup);

  // ==================== ZONA 3: MENARA CKPN / BAD DEBT (trx-ckpn) ====================
  const ckpnGroup = new THREE.Group();
  ckpnGroup.position.set(-2.2, 0.06, 6.8);
  addContactShadow(ckpnGroup, textures.contactShadow, 2.2, 2.2);

  const ckpnBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.85, 0.95, 0.24, 20)), matDarkSlate);
  ckpnBase.position.y = 0.12;
  const ckpnGlass = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.56, 0.56, 1.9, 24)), matGlass);
  ckpnGlass.position.y = 1.18;
  ckpnGlass.renderOrder = 3;
  const ckpnCap = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.64, 0.64, 0.14, 20)), matPurple);
  ckpnCap.position.y = 2.18;

  const ckpnLiquidMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd97706,
      emissive: 0xd97706,
      emissiveIntensity: 0.35,
      roughness: 0.25,
    }),
  );
  const ckpnLiquidGeo = trackGeo(new THREE.CylinderGeometry(0.46, 0.46, 1.0, 20));
  ckpnLiquidGeo.translate(0, 0.5, 0);
  const ckpnLiquidColumn = new THREE.Mesh(ckpnLiquidGeo, ckpnLiquidMat);
  ckpnLiquidColumn.position.y = 0.24;
  ckpnLiquidColumn.scale.y = 1.05; // Unaudited 192.5M -> Audited 277.5M (1.52)

  ckpnGroup.add(ckpnBase, ckpnGlass, ckpnCap, ckpnLiquidColumn);
  registerHitbox(ckpnGroup, 'trx-ckpn', [2.0, 2.5, 2.0], [0, 1.25, 0], interactables);
  enableShadows(ckpnGroup);
  root.add(ckpnGroup);
  itemGroups.set('trx-ckpn', ckpnGroup);

  // ==================== ZONA 4: POS KAP NASYA & REKAN (ctrl-auditor) ====================
  const auditorGroup = new THREE.Group();
  auditorGroup.position.set(0, 0.06, 0.8);
  addContactShadow(auditorGroup, textures.contactShadow, 3.6, 2.8);

  const auditTable = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.0, 0.65, 2.1)), matWhiteWall);
  auditTable.position.y = 0.325;
  const auditTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.12, 0.09, 2.22)), matPlinthOak);
  auditTop.position.y = 0.68;

  // Open Ledger Book
  const bookL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.62, 0.06, 0.84)), matWhiteWall);
  bookL.position.set(-0.55, 0.76, 0.15);
  bookL.rotation.z = 0.08;
  const bookR = bookL.clone();
  bookR.position.set(0.05, 0.76, 0.15);
  bookR.rotation.z = -0.08;

  // Brass magnifying loupe
  const loupeRim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.24, 0.035, 10, 24)), matBrass);
  loupeRim.rotation.x = Math.PI / 2;
  loupeRim.position.set(-0.25, 0.92, 0.18);
  const loupeHandle = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.03, 0.04, 0.35, 10)), matDarkSlate);
  loupeHandle.rotation.z = Math.PI / 2;
  loupeHandle.rotation.y = 0.5;
  loupeHandle.position.set(0.06, 0.88, 0.32);

  // Live 3D Financial Impact Bars (Total Aset & Laba Bersih)
  const assetBarGeo = trackGeo(new THREE.BoxGeometry(0.32, 1.0, 0.32));
  assetBarGeo.translate(0, 0.5, 0);
  const auditorAssetBar = new THREE.Mesh(assetBarGeo, matTeal);
  auditorAssetBar.position.set(0.75, 0.73, 0.15);
  auditorAssetBar.scale.y = 1.2;

  const profitBarGeo = trackGeo(new THREE.BoxGeometry(0.32, 1.0, 0.32));
  profitBarGeo.translate(0, 0.5, 0);
  const auditorProfitBar = new THREE.Mesh(profitBarGeo, matBlue);
  auditorProfitBar.position.set(1.18, 0.73, 0.15);
  auditorProfitBar.scale.y = 0.9;

  const auditSign = createSignBoard(textures.signageMap.auditor, 2.6, 0.66);
  auditSign.position.set(0, 1.55, -0.78);

  auditorGroup.add(
    auditTable,
    auditTop,
    bookL,
    bookR,
    loupeRim,
    loupeHandle,
    auditorAssetBar,
    auditorProfitBar,
    auditSign,
  );
  registerHitbox(auditorGroup, 'ctrl-auditor', [3.2, 2.2, 2.4], [0, 1.1, 0], interactables);
  enableShadows(auditorGroup);
  root.add(auditorGroup);
  itemGroups.set('ctrl-auditor', auditorGroup);

  // ==================== ZONA 4: 5 GEDUNG PELANGGAN PT NNU ====================
  const buildClientBuilding = (
    id: string,
    pos: [number, number, number],
    bodyColor: number,
    roofColor: number,
    height: number,
    signTex: THREE.Texture,
    accentHex: number,
  ) => {
    const cg = new THREE.Group();
    cg.position.set(pos[0], 0.06, pos[2]);
    addContactShadow(cg, textures.contactShadow, 2.5, 2.3);

    const plinth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.05, 0.16, 1.85)), matDarkSlate);
    plinth.position.y = 0.08;

    const mainBody = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.78, height, 1.52)),
      trackMat(new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.58, metalness: 0.08 })),
    );
    mainBody.position.y = 0.16 + height / 2;

    // Architectural canopy & glazed entrance
    const canopy = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.2, 0.09, 0.45)), matAluminum);
    canopy.position.set(0, 0.75, 0.9);
    const glassWin = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.38, height * 0.45, 0.06)), matGlass);
    glassWin.position.set(0, 0.16 + height * 0.58, 0.77);

    // Explodable roof cap + rooftop HVAC unit
    const roofCapGroup = new THREE.Group();
    const roofSlab = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.9, 0.18, 1.66)),
      trackMat(new THREE.MeshStandardMaterial({ color: roofColor, roughness: 0.42, metalness: 0.2 })),
    );
    roofSlab.position.y = 0.16 + height + 0.09;
    const hvac = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.55, 0.24, 0.45)), matSteel);
    hvac.position.set(-0.35, 0.16 + height + 0.3, -0.2);
    const beacon = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.14, 0.14, 0.18, 12)),
      trackMat(
        new THREE.MeshStandardMaterial({
          color: accentHex,
          emissive: accentHex,
          emissiveIntensity: 0.45,
          roughness: 0.3,
        }),
      ),
    );
    beacon.position.set(0.55, 0.16 + height + 0.27, 0.35);
    roofCapGroup.add(roofSlab, hvac, beacon);
    explodeTargets.push({ group: roofCapGroup, baseY: 0, liftY: 1.1 });

    const sign = createSignBoard(signTex, 1.85, 0.5);
    sign.position.set(0, 0.16 + height + 0.55, 0.55);

    // Architectural vertical louver fins on left/right facades
    for (let f = -1; f <= 1; f++) {
      const finL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.05, height * 0.72, 0.16)), matAluminum);
      finL.position.set(-0.92, 0.16 + height * 0.5, f * 0.42);
      const finR = finL.clone();
      finR.position.x = 0.92;
      cg.add(finL, finR);
    }

    // Medical cross emblem on Apotek Prima & Klinik Sehat Bugar
    if (id === 'client-apotek' || id === 'client-klinik') {
      const crossMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: id === 'client-apotek' ? 0x10b981 : 0x0284c7,
          emissive: id === 'client-apotek' ? 0x059669 : 0x0284c7,
          emissiveIntensity: 0.45,
          roughness: 0.3,
        }),
      );
      const crossV = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, 0.36, 0.06)), crossMat);
      crossV.position.set(0, 0.16 + height * 0.82, 0.8);
      const crossH = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.36, 0.12, 0.06)), crossMat);
      crossH.position.set(0, 0.16 + height * 0.82, 0.8);
      cg.add(crossV, crossH);
    }

    cg.add(plinth, mainBody, canopy, glassWin, roofCapGroup, sign);
    registerHitbox(cg, id, [2.2, height + 1.2, 2.0], [0, (height + 1.2) / 2, 0], interactables);
    enableShadows(cg);
    root.add(cg);
    itemGroups.set(id, cg);
  };

  buildClientBuilding('client-farmasi', [2.2, 0, 7.2], 0xf1f5f9, 0xdc2626, 1.45, textures.signageMap.farmasi, 0xdc2626);
  buildClientBuilding('client-apotek', [5.4, 0, 6.2], 0xecfdf5, 0x059669, 1.25, textures.signageMap.apotek, 0xd97706);
  buildClientBuilding('client-klinik', [8.4, 0, 7.0], 0xf8fafc, 0xea580c, 1.35, textures.signageMap.klinik, 0xea580c);
  buildClientBuilding('client-sejahtera', [9.4, 0, 2.5], 0xf1f5f9, 0xe11d48, 1.55, textures.signageMap.sejahtera, 0xe11d48);
  buildClientBuilding('client-medika', [5.6, 0, -0.5], 0xfaf5ff, 0x7c3aed, 1.95, textures.signageMap.medika, 0x9333ea);

  // ==================== FLOW CONDUITS & ANIMATED TRANSACTION PACKETS ====================
  const flowConduitsGroup = new THREE.Group();
  const addFlowConduit = (pts: THREE.Vector3[], colorHex: number, speed: number) => {
    const curve = new THREE.CatmullRomCurve3(pts);
    const tubeGeo = trackGeo(new THREE.TubeGeometry(curve, 36, 0.045, 8, false));
    const tubeMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: colorHex,
        roughness: 0.35,
        metalness: 0.25,
        transparent: true,
        opacity: 0.62,
      }),
    );
    const tube = new THREE.Mesh(tubeGeo, tubeMat);
    flowConduitsGroup.add(tube);

    for (let p = 0; p < 2; p++) {
      const packet = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.11, 12, 12)),
        trackMat(
          new THREE.MeshStandardMaterial({
            color: colorHex,
            emissive: colorHex,
            emissiveIntensity: 0.7,
            roughness: 0.2,
          }),
        ),
      );
      flowConduitsGroup.add(packet);
      animatedPackets.push({ mesh: packet, curve, speed, offset: p * 0.5 });
    }
  };

  // 1. ERP -> Billing -> Penjualan -> Gudang
  addFlowConduit(
    [
      new THREE.Vector3(-8.2, 0.45, -6.2),
      new THREE.Vector3(-4.4, 0.45, -5.2),
      new THREE.Vector3(-3.4, 0.45, -2.8),
      new THREE.Vector3(2.2, 0.45, -5.0),
    ],
    0x0f766e,
    0.16,
  );
  // 2. Gudang -> Cutoff -> Klien
  addFlowConduit(
    [
      new THREE.Vector3(4.2, 0.45, -4.4),
      new THREE.Vector3(6.8, 0.45, -1.0),
      new THREE.Vector3(5.6, 0.45, 2.2),
      new THREE.Vector3(5.4, 0.45, 5.2),
    ],
    0x0284c7,
    0.14,
  );
  // 3. Klien -> Retur & Kas & CKPN
  addFlowConduit(
    [
      new THREE.Vector3(2.2, 0.45, 6.2),
      new THREE.Vector3(-2.2, 0.45, 6.4),
      new THREE.Vector3(-4.4, 0.45, 5.2),
      new THREE.Vector3(-8.2, 0.45, 3.4),
    ],
    0x059669,
    0.15,
  );

  root.add(flowConduitsGroup);
  explodeTargets.push({ group: flowConduitsGroup, baseY: 0, liftY: 0.85 });

  // ==================== SELECTION & HOVER GROUND HALO RINGS ====================
  const selGeo = trackGeo(new THREE.RingGeometry(1.15, 1.38, 36));
  selGeo.rotateX(-Math.PI / 2);
  const selectionRing = new THREE.Mesh(
    selGeo,
    trackMat(
      new THREE.MeshBasicMaterial({
        color: 0x0f766e,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.9,
      }),
    ),
  );
  selectionRing.position.y = 0.08;
  selectionRing.visible = false;
  root.add(selectionRing);

  const hovGeo = trackGeo(new THREE.RingGeometry(1.05, 1.2, 32));
  hovGeo.rotateX(-Math.PI / 2);
  const hoverRing = new THREE.Mesh(
    hovGeo,
    trackMat(
      new THREE.MeshBasicMaterial({
        color: 0x0284c7,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.65,
      }),
    ),
  );
  hoverRing.position.y = 0.07;
  hoverRing.visible = false;
  root.add(hoverRing);

  // ==================== VISUAL UPGRADES: STUDIO GALLERY PEDESTAL, NAMEPLATES, STREETLIGHTS & ACCENT LIGHTS ====================
  // 1. Studio Exhibition Pedestal Ring & Soft Ground Receiver
  const studioDisc = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(16.8, 17.2, 0.24, 48)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xd5dce4, roughness: 0.85, metalness: 0.04 })),
  );
  studioDisc.position.y = -1.16;
  studioDisc.receiveShadow = true;
  root.add(studioDisc);

  // Brass Nameplates mounted on front & right plinth bevels
  const nameplateMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.brassNameplate,
      roughness: 0.35,
      metalness: 0.35,
    }),
  );
  const frontPlaque = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.2, 0.42, 0.08)), nameplateMat);
  frontPlaque.position.set(0, -0.78, 9.72);
  const sidePlaque = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.2, 0.42, 0.08)), nameplateMat);
  sidePlaque.rotation.y = Math.PI / 2;
  sidePlaque.position.set(12.12, -0.78, 0);
  root.add(frontPlaque, sidePlaque);

  // Two subtle non-shadow-casting architectural accent lights for metallic & glass specular highlights
  const plazaWarmLight = new THREE.PointLight(0xfff0d4, 1.4, 14, 1.5);
  plazaWarmLight.position.set(0, 3.8, 0.8);
  const warehouseCoolLight = new THREE.PointLight(0xd1fae5, 1.2, 13, 1.5);
  warehouseCoolLight.position.set(4.2, 2.5, -6.0);
  root.add(plazaWarmLight, warehouseCoolLight);

  // 2. Zebra Crosswalks at intersection
  const cwMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.crosswalk,
      transparent: true,
      roughness: 0.78,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }),
  );
  [
    [5.0, 1.8, 0],
    [8.0, 1.8, 0],
    [6.5, 0.35, Math.PI / 2],
    [6.5, 3.25, Math.PI / 2],
  ].forEach(([cx, cz, rot]) => {
    const cw = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.15, 2.0)), cwMat);
    cw.rotation.x = -Math.PI / 2;
    cw.rotation.z = rot;
    cw.position.set(cx, 0.036, cz);
    root.add(cw);
  });

  // 3. Flush Architectural Zone Plaques on Deck (ZONA 01 - 04)
  const addZonePlaque = (key: string, x: number, z: number) => {
    const plaque = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(3.2, 0.6)),
      trackMat(
        new THREE.MeshStandardMaterial({
          map: textures.zoneMap[key],
          roughness: 0.5,
          polygonOffset: true,
          polygonOffsetFactor: -2,
          polygonOffsetUnits: -2,
        }),
      ),
    );
    plaque.rotation.x = -Math.PI / 2;
    plaque.position.set(x, 0.068, z);
    root.add(plaque);
  };
  addZonePlaque('z1', -8.2, -2.15);
  addZonePlaque('z2', 2.2, -7.7);
  addZonePlaque('z3', -8.2, 2.9);
  addZonePlaque('z4', 2.6, 3.6);

  // 4. Boulevard Architectural Streetlights (6 composite posts)
  const lampHeadMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.85,
      roughness: 0.2,
    }),
  );
  const addStreetLight = (lx: number, lz: number, armDirX = 0, armDirZ = 1) => {
    const lg = new THREE.Group();
    lg.position.set(lx, 0, lz);
    const base = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.14, 0.22, 10)), matDarkSlate);
    base.position.y = 0.11;
    const pole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.045, 0.055, 2.2, 10)), matSteel);
    pole.position.y = 1.2;
    const arm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.06, 0.52)), matDarkSlate);
    arm.position.set(armDirX * 0.22, 2.28, armDirZ * 0.22);
    if (armDirX !== 0) arm.rotation.y = Math.PI / 2;
    const lamp = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.07, 0.28)), lampHeadMat);
    lamp.position.set(armDirX * 0.42, 2.23, armDirZ * 0.42);
    lg.add(base, pole, arm, lamp);
    enableShadows(lg);
    root.add(lg);
  };
  addStreetLight(-9.5, 0.45, 0, 1);
  addStreetLight(-4.0, 0.45, 0, 1);
  addStreetLight(2.4, 0.45, 0, 1);
  addStreetLight(-6.0, 3.15, 0, -1);
  addStreetLight(1.8, 3.15, 0, -1);
  addStreetLight(8.8, 3.15, 0, -1);

  // 5. Glass Plaza Balustrades & Planter Beds around Pos KAP Nasya
  const addPlanterBed = (px: number, pz: number) => {
    const pb = new THREE.Group();
    pb.position.set(px, 0.06, pz);
    const box = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.1, 0.28, 0.48)), matPlinthStone);
    box.position.y = 0.14;
    const soil = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.96, 0.06, 0.36)), matDarkSlate);
    soil.position.y = 0.26;
    const shrubMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.85 }));
    for (let s = -1; s <= 1; s++) {
      const bush = new THREE.Mesh(trackGeo(new THREE.IcosahedronGeometry(0.18, 1)), shrubMat);
      bush.position.set(s * 0.3, 0.38, 0);
      pb.add(bush);
    }
    pb.add(box, soil);
    enableShadows(pb);
    root.add(pb);
  };
  addPlanterBed(-1.85, 0.8);
  addPlanterBed(1.85, 0.8);

  // ==================== 11 ARTICULATED PROCEDURAL CHARACTERS (PEOPLE) ====================
  interface CharacterSpec {
    x: number;
    y?: number;
    z: number;
    rotY: number;
    outfitHex: number;
    pantsHex: number;
    skinHex: number;
    hairHex: number;
    headgear: 'none' | 'helmet' | 'cap';
    prop: 'tablet' | 'clipboard' | 'scanner' | 'loupe' | 'briefcase' | 'none';
    hasVest?: boolean;
    vestHex?: number;
    hasTie?: boolean;
    mode: 'idle' | 'inspect' | 'patrol';
    patrolPath?: THREE.Vector3[];
    phase: number;
  }

  const createCharacter = (spec: CharacterSpec) => {
    const charGroup = new THREE.Group();
    charGroup.position.set(spec.x, spec.y ?? 0.06, spec.z);
    charGroup.rotation.y = spec.rotY;
    addContactShadow(charGroup, textures.contactShadow, 0.65, 0.65, 0, 0, 0.34);

    const matSkin = trackMat(
      new THREE.MeshStandardMaterial({ color: spec.skinHex, roughness: 0.68, metalness: 0.02 }),
    );
    const matOutfit = trackMat(
      new THREE.MeshStandardMaterial({ color: spec.outfitHex, roughness: 0.58, metalness: 0.08 }),
    );
    const matPants = trackMat(
      new THREE.MeshStandardMaterial({ color: spec.pantsHex, roughness: 0.72, metalness: 0.05 }),
    );
    const matHair = trackMat(
      new THREE.MeshStandardMaterial({ color: spec.hairHex, roughness: 0.82, metalness: 0.04 }),
    );
    const matShoe = matDarkSlate;

    // Legs (with hip pivot at y = 0.42)
    const makeLeg = (lx: number) => {
      const legPivot = new THREE.Group();
      legPivot.position.set(lx, 0.42, 0);
      const thigh = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.062, 0.052, 0.38, 8)), matPants);
      thigh.position.y = -0.19;
      const shoe = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.11, 0.07, 0.18)), matShoe);
      shoe.position.set(0, -0.385, 0.03);
      legPivot.add(thigh, shoe);
      return legPivot;
    };
    const leftLeg = makeLeg(-0.085);
    const rightLeg = makeLeg(0.085);
    charGroup.add(leftLeg, rightLeg);

    // Torso
    const torso = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.4, 0.19)), matOutfit);
    torso.position.y = 0.62;
    charGroup.add(torso);

    // Optional Safety Vest or Tie/Lanyard
    if (spec.hasVest) {
      const vestMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: spec.vestHex ?? 0xf97316,
          roughness: 0.45,
          metalness: 0.1,
        }),
      );
      const vest = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.34, 0.34, 0.21)), vestMat);
      vest.position.y = 0.62;
      charGroup.add(vest);
    } else if (spec.hasTie) {
      const tie = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.05, 0.24, 0.02)), matTeal);
      tie.position.set(0, 0.65, 0.105);
      charGroup.add(tie);
    }

    // Arms (shoulder pivot at y = 0.78)
    const makeArm = (ax: number) => {
      const armPivot = new THREE.Group();
      armPivot.position.set(ax, 0.78, 0);
      const sleeve = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.048, 0.042, 0.3, 8)), matOutfit);
      sleeve.position.y = -0.15;
      const hand = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.046, 8, 8)), matSkin);
      hand.position.y = -0.31;
      armPivot.add(sleeve, hand);
      return armPivot;
    };
    const leftArm = makeArm(-0.21);
    const rightArm = makeArm(0.21);

    // Attach Role Prop to Right Hand
    if (spec.prop === 'tablet') {
      const tab = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.02, 0.24)), matDarkSlate);
      tab.position.set(-0.08, -0.32, 0.12);
      const scr = new THREE.Mesh(
        trackGeo(new THREE.PlaneGeometry(0.14, 0.19)),
        trackMat(new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.5 })),
      );
      scr.rotation.x = -Math.PI / 2;
      scr.position.set(-0.08, -0.305, 0.12);
      rightArm.add(tab, scr);
    } else if (spec.prop === 'clipboard') {
      const board = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.02, 0.25)), matPlinthOak);
      board.position.set(-0.06, -0.32, 0.12);
      const paper = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.015, 0.2)), matWhiteWall);
      paper.position.set(-0.06, -0.305, 0.12);
      rightArm.add(board, paper);
    } else if (spec.prop === 'scanner') {
      const scan = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 0.08, 0.14)), matAmber);
      scan.position.set(0, -0.31, 0.08);
      rightArm.add(scan);
    } else if (spec.prop === 'loupe') {
      const rim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.07, 0.014, 8, 16)), matBrass);
      rim.position.set(0, -0.32, 0.12);
      rightArm.add(rim);
    } else if (spec.prop === 'briefcase') {
      const caseBox = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.22, 0.28)), matDarkSlate);
      caseBox.position.set(0.03, -0.38, 0);
      rightArm.add(caseBox);
    }
    charGroup.add(leftArm, rightArm);

    // Head Group (neck pivot at y = 0.84)
    const headGroup = new THREE.Group();
    headGroup.position.y = 0.84;
    const neck = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.05, 0.055, 0.08, 8)), matSkin);
    neck.position.y = 0.03;
    const head = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.135, 14, 12)), matSkin);
    head.position.y = 0.16;
    headGroup.add(neck, head);

    if (spec.headgear === 'helmet') {
      const helmet = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.15, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55)),
        matAmber,
      );
      helmet.position.y = 0.18;
      const brim = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.16, 0.16, 0.02, 14)), matAmber);
      brim.position.set(0, 0.18, 0.02);
      headGroup.add(helmet, brim);
    } else if (spec.headgear === 'cap') {
      const cap = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.145, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.52)),
        matBlue,
      );
      cap.position.y = 0.18;
      const visor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, 0.02, 0.12)), matBlue);
      visor.position.set(0, 0.18, 0.14);
      headGroup.add(cap, visor);
    } else {
      const hair = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.142, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55)),
        matHair,
      );
      hair.position.set(0, 0.18, -0.01);
      headGroup.add(hair);
    }

    charGroup.add(headGroup);
    enableShadows(charGroup);
    root.add(charGroup);

    animatedCharacters.push({
      group: charGroup,
      headGroup,
      leftArm,
      rightArm,
      leftLeg,
      rightLeg,
      basePos: new THREE.Vector3(spec.x, spec.y ?? 0.06, spec.z),
      baseRotY: spec.rotY,
      phase: spec.phase,
      mode: spec.mode,
      patrolPath: spec.patrolPath,
    });
  };

  // Place 11 Domain-Authentic Characters across all zones!
  // 1. Auditor Utama (KAP Nasya) di Pos KAP Nasya & Rekan
  createCharacter({
    x: -0.65,
    z: 2.25,
    rotY: Math.PI,
    outfitHex: 0x1e3a5f,
    pantsHex: 0x0f172a,
    skinHex: 0xf1c27d,
    hairHex: 0x1e293b,
    headgear: 'none',
    prop: 'tablet',
    hasTie: true,
    mode: 'inspect',
    phase: 0.2,
  });

  // 2. Staf Auditor di Pos KAP Nasya & Rekan
  createCharacter({
    x: 0.85,
    z: 2.2,
    rotY: Math.PI * 0.85,
    outfitHex: 0x334155,
    pantsHex: 0x1e293b,
    skinHex: 0xe0ac69,
    hairHex: 0x292524,
    headgear: 'none',
    prop: 'loupe',
    hasTie: true,
    mode: 'inspect',
    phase: 1.4,
  });

  // 3. Staf Billing di Meja INV-1092 (Zona 1)
  createCharacter({
    x: -4.4,
    z: -4.65,
    rotY: Math.PI,
    outfitHex: 0x0f766e,
    pantsHex: 0x1e293b,
    skinHex: 0xf1c27d,
    hairHex: 0x0f172a,
    headgear: 'none',
    prop: 'clipboard',
    mode: 'inspect',
    phase: 2.1,
  });

  // 4. Manajer Kredit & Admin ITGC di Meja Kredit INV-1100 (Zona 1)
  createCharacter({
    x: -7.1,
    z: -3.45,
    rotY: -Math.PI * 0.6,
    outfitHex: 0x1e293b,
    pantsHex: 0x0f172a,
    skinHex: 0xc68642,
    hairHex: 0x1c1917,
    headgear: 'none',
    prop: 'tablet',
    hasTie: true,
    mode: 'idle',
    phase: 0.9,
  });

  // 5. Operator Gudang (Helm Kuning & Rompi Safety Oranye) di Gudang Alkes (Zona 2)
  createCharacter({
    x: 5.5,
    y: 0.18,
    z: -5.3,
    rotY: Math.PI * 0.2,
    outfitHex: 0x334155,
    pantsHex: 0x1e293b,
    skinHex: 0xe0ac69,
    hairHex: 0x1c1917,
    headgear: 'helmet',
    prop: 'scanner',
    hasVest: true,
    vestHex: 0xf97316,
    mode: 'inspect',
    phase: 3.1,
  });

  // 6. Petugas Checker Surat Jalan (BOL) di Gerbang Cutoff 31 Des 2023 (Zona 2)
  createCharacter({
    x: 6.45,
    z: -2.25,
    rotY: 0.35,
    outfitHex: 0x475569,
    pantsHex: 0x1e293b,
    skinHex: 0xf1c27d,
    hairHex: 0x1c1917,
    headgear: 'cap',
    prop: 'clipboard',
    hasVest: true,
    vestHex: 0x0d9488,
    mode: 'inspect',
    phase: 4.0,
  });

  // 7. Kurir / Pengemudi Pengiriman di sebelah Truk BOL-2045 Apotek Prima
  createCharacter({
    x: 4.1,
    z: 2.8,
    rotY: Math.PI * 0.45,
    outfitHex: 0x0284c7,
    pantsHex: 0x1e293b,
    skinHex: 0xc68642,
    hairHex: 0x0f172a,
    headgear: 'cap',
    prop: 'clipboard',
    mode: 'idle',
    phase: 2.7,
  });

  // 8. Petugas Kasir / Treasury di depan Brankas Kas & Bank (1101) (Zona 3)
  createCharacter({
    x: -7.1,
    z: 4.45,
    rotY: -Math.PI * 0.35,
    outfitHex: 0x065f46,
    pantsHex: 0x0f172a,
    skinHex: 0xf1c27d,
    hairHex: 0x292524,
    headgear: 'none',
    prop: 'tablet',
    hasTie: true,
    mode: 'idle',
    phase: 1.8,
  });

  // 9. Inspektur Retur (Jas Lab Putih) di Loket Retur (4102) (Zona 3)
  createCharacter({
    x: -4.4,
    z: 6.15,
    rotY: Math.PI,
    outfitHex: 0xf8fafc,
    pantsHex: 0x334155,
    skinHex: 0xe0ac69,
    hairHex: 0x1e293b,
    headgear: 'none',
    prop: 'clipboard',
    mode: 'inspect',
    phase: 5.1,
  });

  // 10. Apoteker / Staf Medis Klien di pelataran Apotek Prima & Klinik Sehat Bugar (Zona 4)
  createCharacter({
    x: 5.4,
    z: 4.85,
    rotY: Math.PI,
    outfitHex: 0xf8fafc,
    pantsHex: 0x0f766e,
    skinHex: 0xf1c27d,
    hairHex: 0x292524,
    headgear: 'none',
    prop: 'tablet',
    mode: 'idle',
    phase: 0.5,
  });

  // 11. Auditor Lapangan Berjalan (Patrolling) menyusuri koridor antara Pos KAP Nasya, Gudang & Klien
  createCharacter({
    x: -2.2,
    z: 0.4,
    rotY: Math.PI / 2,
    outfitHex: 0x1e293b,
    pantsHex: 0x0f172a,
    skinHex: 0xe0ac69,
    hairHex: 0x1c1917,
    headgear: 'none',
    prop: 'briefcase',
    hasTie: true,
    mode: 'patrol',
    patrolPath: [
      new THREE.Vector3(-3.2, 0.06, 0.45),
      new THREE.Vector3(3.2, 0.06, 0.45),
      new THREE.Vector3(3.2, 0.06, 3.25),
      new THREE.Vector3(-3.2, 0.06, 3.25),
    ],
    phase: 0,
  });

  // Subtle verification: ensure every DIORAMA_ITEM has a group
  DIORAMA_ITEMS.forEach((item) => {
    if (!itemGroups.has(item.id)) {
      console.warn('Missing diorama group for', item.id);
    }
  });

  return {
    root,
    interactables,
    itemGroups,
    explodeTargets,
    animatedPackets,
    animatedCharacters,
    phantomInvoiceGroup,
    phantomBeaconMat,
    unbilledInvoicePacket,
    unbilledBeaconMat,
    priceDiscrepancyBar,
    priceBeaconMat,
    cutoffLaserPlane,
    cutoffLaserMat,
    cutoffInvoiceToken,
    itgcBoomArm,
    itgcStatusMat,
    ckpnLiquidColumn,
    ckpnLiquidMat,
    overlimitBar,
    auditorAssetBar,
    auditorProfitBar,
    forkliftGroup,
    selectionRing,
    hoverRing,
    dispose: () => {
      disposableGeos.forEach((g) => g.dispose());
      disposableMats.forEach((m) => m.dispose());
    },
  };
}
