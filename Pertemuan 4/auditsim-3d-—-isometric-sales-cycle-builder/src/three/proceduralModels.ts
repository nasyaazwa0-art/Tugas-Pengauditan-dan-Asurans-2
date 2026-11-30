import * as THREE from 'three';
import { BuilderModuleType } from '../data/auditArchitectureData';
import { MaterialLibrary } from './proceduralMaterials';

function createBeveledPlinthGeo(w: number, d: number, h: number, bevel = 0.08): THREE.ExtrudeGeometry {
  const hw = w / 2 - bevel;
  const hd = d / 2 - bevel;
  const shape = new THREE.Shape();
  shape.moveTo(-hw, -hd);
  shape.lineTo(hw, -hd);
  shape.lineTo(hw, hd);
  shape.lineTo(-hw, hd);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: h - bevel * 2,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: bevel,
    bevelThickness: bevel,
  });
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, bevel, 0);
  return geo;
}

function addContactShadow(group: THREE.Group, mats: MaterialLibrary, size = 3.2) {
  const shadowPlane = new THREE.Mesh(new THREE.PlaneGeometry(size, size), mats.contactShadow);
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.015;
  shadowPlane.renderOrder = 1;
  group.add(shadowPlane);
}

function addHitProxy(group: THREE.Group, moduleId: string, w: number, h: number, d: number) {
  const proxy = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  proxy.position.y = h / 2;
  proxy.layers.set(1);
  proxy.userData.moduleId = moduleId;
  group.add(proxy);
}

function enableShadows(group: THREE.Group) {
  group.traverse((child) => {
    if ((child as THREE.Mesh).isMesh && (child as THREE.Mesh).material !== undefined) {
      const m = child as THREE.Mesh;
      if ((m.material as THREE.MeshBasicMaterial).visible !== false && !(m.material as THREE.MeshBasicMaterial).transparent) {
        m.castShadow = true;
        m.receiveShadow = true;
      }
    }
  });
}

export function createOrderTerminalModel(mats: MaterialLibrary, moduleId: string): THREE.Group {
  const group = new THREE.Group();
  addContactShadow(group, mats, 3.4);

  // 1. Primary beveled foundation plinth
  const plinth = new THREE.Mesh(createBeveledPlinthGeo(2.6, 2.6, 0.28), mats.plinthConcrete);
  group.add(plinth);

  // 2. Anodized blue trim collar
  const collar = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.08, 2.3), mats.anodizedBlue);
  collar.position.y = 0.31;
  group.add(collar);

  // 3. Curved L-shaped order intake desk chassis
  const desk = new THREE.Mesh(createBeveledPlinthGeo(1.75, 1.15, 0.72, 0.05), mats.darkChassis);
  desk.position.set(-0.15, 0.35, 0.25);
  group.add(desk);

  // 4. Dual tilted display monitors
  for (let i = -1; i <= 1; i += 2) {
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.26, 12), mats.brushedSteel);
    stand.position.set(-0.15 + i * 0.42, 1.18, 0.05);
    group.add(stand);

    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.46, 0.05), mats.darkChassis);
    frame.position.set(-0.15 + i * 0.42, 1.44, 0.05);
    frame.rotation.x = -0.18;
    group.add(frame);

    const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.38), mats.screenTerminal);
    screen.position.set(-0.15 + i * 0.42, 1.44, 0.08);
    screen.rotation.x = -0.18;
    group.add(screen);
  }

  // 5. Prenumbered Sales Order paper stack
  const paperTray = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.06, 0.42), mats.brushedSteel);
  paperTray.position.set(0.62, 1.09, 0.42);
  group.add(paperTray);

  const stack = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.16, 0.32), mats.paperStack);
  stack.position.set(0.62, 1.2, 0.42);
  group.add(stack);

  // 6. Overhead curved tubular scanner arch (TubeGeometry)
  const archCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.02, 0.35, -0.78),
    new THREE.Vector3(-0.98, 2.05, -0.78),
    new THREE.Vector3(0, 2.25, -0.78),
    new THREE.Vector3(0.98, 2.05, -0.78),
    new THREE.Vector3(1.02, 0.35, -0.78),
  ]);
  const arch = new THREE.Mesh(new THREE.TubeGeometry(archCurve, 24, 0.065, 10, false), mats.brushedSteel);
  group.add(arch);

  // 7. Status beacon dome
  const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.18, 16), mats.beaconBlue.clone());
  beacon.position.set(0, 2.34, -0.78);
  group.add(beacon);

  group.userData.animParts = { beacon };
  addHitProxy(group, moduleId, 2.6, 2.5, 2.6);
  enableShadows(group);
  return group;
}

export function createCreditGateModel(mats: MaterialLibrary, moduleId: string): THREE.Group {
  const group = new THREE.Group();
  addContactShadow(group, mats, 3.2);

  // 1. Plinth base
  const plinth = new THREE.Mesh(createBeveledPlinthGeo(2.5, 2.5, 0.28), mats.plinthConcrete);
  group.add(plinth);

  // 2. Amber control collar
  const collar = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.08, 2.2), mats.anodizedAmber);
  collar.position.y = 0.31;
  group.add(collar);

  // 3. Automated Credit Server Rack (Left pillar)
  const rack = new THREE.Mesh(createBeveledPlinthGeo(0.76, 0.9, 1.65, 0.05), mats.darkChassis);
  rack.position.set(-0.62, 0.35, -0.32);
  group.add(rack);

  // 4. Server rack brushed aluminum faceplate & status strips
  const faceplate = new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.35, 0.04), mats.brushedSteel);
  faceplate.position.set(-0.62, 1.18, 0.14);
  group.add(faceplate);

  // 5. Separation of Duties (SOD) glass partition wall
  const glassWall = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.2, 1.45), mats.glassPanel);
  glassWall.position.set(0.68, 0.95, 0.1);
  glassWall.renderOrder = 3;
  group.add(glassWall);

  const glassFrame = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.24, 0.1), mats.brushedSteel);
  glassFrame.position.set(0.68, 0.95, 0.84);
  group.add(glassFrame);

  // 6. Mechanical Gate Pedestal & Rotating Barrier Arm
  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.92, 16), mats.anodizedAmber);
  pedestal.position.set(-0.58, 0.81, 0.62);
  group.add(pedestal);

  const armPivot = new THREE.Group();
  armPivot.position.set(-0.58, 1.18, 0.62);

  const armHub = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.16, 16), mats.brushedSteel);
  armHub.rotation.x = Math.PI / 2;
  armPivot.add(armHub);

  const barrierBar = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.09, 0.08), mats.hazardStripe);
  barrierBar.position.set(0.68, 0, 0);
  armPivot.add(barrierBar);

  group.add(armPivot);

  // 7. Gate Status Beacon
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.14, 16, 16), mats.beaconGreen.clone());
  beacon.position.set(-0.62, 2.12, -0.32);
  group.add(beacon);

  group.userData.animParts = { armPivot, beacon };
  addHitProxy(group, moduleId, 2.5, 2.3, 2.5);
  enableShadows(group);
  return group;
}

export function createShippingDockModel(mats: MaterialLibrary, moduleId: string): THREE.Group {
  const group = new THREE.Group();
  addContactShadow(group, mats, 3.6);

  // 1. Wide loading bay plinth
  const plinth = new THREE.Mesh(createBeveledPlinthGeo(2.8, 2.6, 0.3), mats.plinthConcrete);
  group.add(plinth);

  // 2. Safety hazard dock edge
  const safetyEdge = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.1, 0.24), mats.hazardStripe);
  safetyEdge.position.set(0, 0.34, 1.05);
  group.add(safetyEdge);

  // 3. Teal trim collar
  const collar = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.08, 2.1), mats.anodizedTeal);
  collar.position.set(0, 0.33, -0.1);
  group.add(collar);

  // 4. Stacked Hillsburg Hardware Crates (with custom stencil CanvasTexture)
  const cratePositions: [number, number, number, number][] = [
    [-0.55, 0.68, -0.35, 0.62],
    [0.12, 0.68, -0.4, 0.62],
    [-0.22, 1.28, -0.38, 0.56],
  ];
  cratePositions.forEach(([cx, cy, cz, size], idx) => {
    const crate = new THREE.Mesh(new THREE.BoxGeometry(size, size, size), mats.woodCrate);
    crate.position.set(cx, cy, cz);
    crate.rotation.y = idx * 0.14;
    group.add(crate);
  });

  // 5. Overhead Steel Gantry Barcode Scanner Frame
  const leftPost = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.95, 0.14), mats.brushedSteel);
  leftPost.position.set(-1.05, 1.34, 0.45);
  group.add(leftPost);

  const rightPost = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.95, 0.14), mats.brushedSteel);
  rightPost.position.set(1.05, 1.34, 0.45);
  group.add(rightPost);

  const crossBeam = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.18, 0.24), mats.darkChassis);
  crossBeam.position.set(0, 2.28, 0.45);
  group.add(crossBeam);

  // 6. Prenumbered Bill of Lading Kiosk
  const bolKiosk = new THREE.Mesh(createBeveledPlinthGeo(0.56, 0.52, 1.05, 0.04), mats.darkChassis);
  bolKiosk.position.set(0.85, 0.36, -0.45);
  group.add(bolKiosk);

  const bolTop = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.1, 0.34), mats.paperStack);
  bolTop.position.set(0.85, 1.44, -0.45);
  group.add(bolTop);

  // 7. Beacon
  const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.16, 16), mats.beaconTeal.clone());
  beacon.position.set(0, 2.46, 0.45);
  group.add(beacon);

  group.userData.animParts = { beacon };
  addHitProxy(group, moduleId, 2.8, 2.6, 2.6);
  enableShadows(group);
  return group;
}

export function createBillingVaultModel(mats: MaterialLibrary, moduleId: string): THREE.Group {
  const group = new THREE.Group();
  addContactShadow(group, mats, 3.6);

  // 1. Plinth base
  const plinth = new THREE.Mesh(createBeveledPlinthGeo(2.8, 2.8, 0.3), mats.plinthConcrete);
  group.add(plinth);

  // 2. Indigo trim collar
  const collar = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.08, 2.5), mats.anodizedIndigo);
  collar.position.y = 0.33;
  group.add(collar);

  // 3. LatheGeometry Sales Journal Ledger Drum (left)
  const lathePoints = [
    new THREE.Vector2(0.01, 0),
    new THREE.Vector2(0.42, 0),
    new THREE.Vector2(0.46, 0.14),
    new THREE.Vector2(0.36, 0.25),
    new THREE.Vector2(0.36, 0.92),
    new THREE.Vector2(0.45, 1.04),
    new THREE.Vector2(0.38, 1.15),
    new THREE.Vector2(0.01, 1.15),
  ];
  const ledgerDrum = new THREE.Mesh(new THREE.LatheGeometry(lathePoints, 24), mats.brushedSteel);
  ledgerDrum.position.set(-0.68, 0.37, -0.42);
  group.add(ledgerDrum);

  const drumBand = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.035, 10, 24), mats.beaconBlue.clone());
  drumBand.rotation.x = Math.PI / 2;
  drumBand.position.set(-0.68, 0.95, -0.42);
  group.add(drumBand);

  // 4. General Ledger & AR Database Twin Monoliths (rear right)
  const arTower = new THREE.Mesh(createBeveledPlinthGeo(0.75, 0.75, 1.95, 0.05), mats.darkChassis);
  arTower.position.set(0.65, 0.37, -0.58);
  group.add(arTower);

  const glTower = new THREE.Mesh(createBeveledPlinthGeo(0.75, 0.75, 2.35, 0.05), mats.anodizedIndigo);
  glTower.position.set(-0.08, 0.37, -0.78);
  group.add(glTower);

  // 5. Glass Protective Canopy & 3-Way Match Optical Comparator Prism (front)
  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.4, 0.55, 6), mats.darkChassis);
  pedestal.position.set(0.28, 0.64, 0.58);
  group.add(pedestal);

  const prismOrb = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), mats.beaconViolet.clone());
  prismOrb.position.set(0.28, 1.24, 0.58);
  group.add(prismOrb);

  const glassDome = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.72, 16, 1, true), mats.glassPanel);
  glassDome.position.set(0.28, 1.22, 0.58);
  glassDome.renderOrder = 3;
  group.add(glassDome);

  // 6. Top GL Beacon
  const beacon = new THREE.Mesh(new THREE.OctahedronGeometry(0.15, 0), mats.beaconBlue.clone());
  beacon.position.set(-0.08, 2.86, -0.78);
  group.add(beacon);

  group.userData.animParts = { prismOrb, beacon, drumBand };
  addHitProxy(group, moduleId, 2.8, 2.9, 2.8);
  enableShadows(group);
  return group;
}

export function createControlPylonModel(mats: MaterialLibrary, moduleId: string): THREE.Group {
  const group = new THREE.Group();
  addContactShadow(group, mats, 1.8);

  const base = new THREE.Mesh(createBeveledPlinthGeo(1.25, 1.25, 0.22, 0.04), mats.plinthConcrete);
  group.add(base);

  const core = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 1.1, 8), mats.darkChassis);
  core.position.y = 0.76;
  group.add(core);

  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.04, 10, 24), mats.brushedSteel);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 1.05;
  group.add(ring);

  const beacon = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), mats.beaconGreen.clone());
  beacon.position.y = 1.54;
  group.add(beacon);

  group.userData.animParts = { beacon };
  addHitProxy(group, moduleId, 1.4, 1.8, 1.4);
  enableShadows(group);
  return group;
}

export function createScannerArchModel(mats: MaterialLibrary, moduleId: string): THREE.Group {
  const group = new THREE.Group();
  addContactShadow(group, mats, 2.2);

  const base = new THREE.Mesh(createBeveledPlinthGeo(1.7, 1.3, 0.18, 0.04), mats.plinthConcrete);
  group.add(base);

  const archCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.68, 0.18, 0),
    new THREE.Vector3(-0.65, 1.55, 0),
    new THREE.Vector3(0, 1.75, 0),
    new THREE.Vector3(0.65, 1.55, 0),
    new THREE.Vector3(0.68, 0.18, 0),
  ]);
  const arch = new THREE.Mesh(new THREE.TubeGeometry(archCurve, 20, 0.075, 10, false), mats.brushedSteel);
  group.add(arch);

  const scannerBar = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.09, 0.18), mats.anodizedIndigo);
  scannerBar.position.set(0, 1.58, 0);
  group.add(scannerBar);

  const beacon = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.1, 0.12), mats.beaconViolet.clone());
  beacon.position.set(0, 1.82, 0);
  group.add(beacon);

  group.userData.animParts = { beacon };
  addHitProxy(group, moduleId, 1.8, 1.9, 1.4);
  enableShadows(group);
  return group;
}

export function createConduitBridgeModel(mats: MaterialLibrary, moduleId: string): THREE.Group {
  const group = new THREE.Group();
  addContactShadow(group, mats, 2.0);

  // 1. Two brushed steel support stanchions
  for (const sx of [-0.65, 0.65]) {
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 0.14, 12), mats.plinthConcrete);
    foot.position.set(sx, 0.07, 0);
    group.add(foot);

    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.62, 10), mats.brushedSteel);
    leg.position.set(sx, 0.42, 0);
    group.add(leg);
  }

  // 2. Elevated steel deck beam
  const deck = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.12, 0.72), mats.darkChassis);
  deck.position.y = 0.72;
  group.add(deck);

  // 3. Glass side guardrails
  for (const sz of [-0.32, 0.32]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.2, 0.04), mats.glassPanel);
    rail.position.set(0, 0.88, sz);
    rail.renderOrder = 3;
    group.add(rail);
  }

  // 4. Glowing guide stripe down center
  const guide = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.025, 0.14), mats.beaconBlue.clone());
  guide.position.y = 0.795;
  group.add(guide);

  group.userData.animParts = { beacon: guide };
  addHitProxy(group, moduleId, 2.0, 1.1, 0.9);
  enableShadows(group);
  return group;
}

export function buildModuleMesh(type: BuilderModuleType, mats: MaterialLibrary, moduleId: string): THREE.Group {
  switch (type) {
    case 'orders_terminal':
      return createOrderTerminalModel(mats, moduleId);
    case 'credit_gate':
      return createCreditGateModel(mats, moduleId);
    case 'shipping_dock':
      return createShippingDockModel(mats, moduleId);
    case 'billing_vault':
      return createBillingVaultModel(mats, moduleId);
    case 'control_pylon':
      return createControlPylonModel(mats, moduleId);
    case 'scanner_arch':
      return createScannerArchModel(mats, moduleId);
    case 'conduit_bridge':
      return createConduitBridgeModel(mats, moduleId);
  }
}

export function createPacketMesh(
  packetType: 'valid' | 'duplicate' | 'unbilled' | 'cutoff' | 'overlimit' | 'vouch' | 'trace' | 'match',
  mats: MaterialLibrary
): THREE.Group {
  const g = new THREE.Group();

  if (packetType === 'vouch' || packetType === 'trace' || packetType === 'match') {
    const mat =
      packetType === 'vouch'
        ? mats.beaconBlue
        : packetType === 'trace'
        ? mats.beaconTeal
        : mats.beaconViolet;
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), mat);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.035, 8, 24), mats.brushedSteel);
    ring.rotation.x = Math.PI / 2;
    g.add(core, ring);
    return g;
  }

  // Document folio + hardware crate composite
  const pallet = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.08, 0.56), mats.darkChassis);
  const crateMat =
    packetType === 'valid'
      ? mats.woodCrate
      : packetType === 'duplicate' || packetType === 'overlimit'
      ? mats.beaconRed
      : mats.anodizedAmber;
  const crate = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.36, 0.42), crateMat);
  crate.position.y = 0.22;
  const docSlip = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.04, 0.24), mats.paperStack);
  docSlip.position.set(0, 0.42, 0);
  g.add(pallet, crate, docSlip);
  return g;
}
