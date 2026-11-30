import * as THREE from 'three';
import { PersonnelRole, ZoneId } from '../types/factory';
import { ProceduralTextureSet } from './proceduralTextures';

export interface AnimatedFactoryParts {
  sawBlades: THREE.Object3D[];
  kilnGlows: THREE.MeshStandardMaterial[];
  sewingWheels: THREE.Object3D[];
  flowCart: THREE.Group;
  cartWheels: THREE.Object3D[];
  cartPayloads: {
    raw: THREE.Group;
    cut: THREE.Group;
    frame: THREE.Group;
    sofa: THREE.Group;
  };
  auditMarkers: Map<string, THREE.Group>;
  zoneSignMeshes: THREE.Mesh[];
  clickProxies: THREE.Mesh[];
}

export function buildFactoryWorld(
  scene: THREE.Scene,
  textures: ProceduralTextureSet,
  enableShadows: boolean
): {
  animated: AnimatedFactoryParts;
  dispose: () => void;
} {
  const geometriesToDispose: THREE.BufferGeometry[] = [];
  const materialsToDispose: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometriesToDispose.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materialsToDispose.push(m);
    return m;
  };

  // Shared calibrated PBR materials (varying roughness >= 0.25 & metalness across adjacent parts)
  const mats = {
    concreteFloor: trackMat(
      new THREE.MeshStandardMaterial({
        map: textures.factoryFloor,
        roughnessMap: textures.floorRoughness,
        roughness: 0.78,
        metalness: 0.06,
      })
    ),
    plinthDark: trackMat(
      new THREE.MeshStandardMaterial({ color: 0x131922, roughness: 0.85, metalness: 0.15 })
    ),
    rackSteel: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x2f3b4c,
        map: textures.brushedMetal,
        roughness: 0.35,
        metalness: 0.82,
      })
    ),
    rackBeamOrange: trackMat(
      new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.42, metalness: 0.25 })
    ),
    machineCastIron: trackMat(
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.48, metalness: 0.72 })
    ),
    chromeSteel: trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xe2e8f0,
        roughness: 0.14,
        metalness: 0.96,
        clearcoat: 0.4,
      })
    ),
    teakWood: trackMat(
      new THREE.MeshStandardMaterial({
        map: textures.woodTeak,
        roughness: 0.68,
        metalness: 0.04,
      })
    ),
    mahoganyWood: trackMat(
      new THREE.MeshStandardMaterial({
        map: textures.woodMahogany,
        roughness: 0.62,
        metalness: 0.05,
      })
    ),
    fabricTeal: trackMat(
      new THREE.MeshPhysicalMaterial({
        map: textures.fabricLinen,
        roughness: 0.88,
        metalness: 0.0,
        sheen: 0.7,
        sheenRoughness: 0.6,
        sheenColor: new THREE.Color(0x5eead4),
      })
    ),
    fabricSand: trackMat(
      new THREE.MeshPhysicalMaterial({
        map: textures.fabricVelvet,
        roughness: 0.86,
        metalness: 0.0,
        sheen: 0.65,
        sheenRoughness: 0.55,
        sheenColor: new THREE.Color(0xfde68a),
      })
    ),
    foamBlock: trackMat(
      new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.95, metalness: 0.0 })
    ),
    brassAccent: trackMat(
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.28, metalness: 0.88 })
    ),
    wireCage: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x94a3b8,
        alphaMap: textures.wireMeshAlpha,
        transparent: true,
        side: THREE.DoubleSide,
        roughness: 0.45,
        metalness: 0.8,
        depthWrite: false,
      })
    ),
    glassPanel: trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xbae6fd,
        transparent: true,
        opacity: 0.28,
        roughness: 0.08,
        metalness: 0.1,
        depthWrite: false,
      })
    ),
    rubberWheel: trackMat(
      new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.9, metalness: 0.05 })
    ),
    shadowMat: trackMat(
      new THREE.MeshBasicMaterial({
        map: textures.contactShadow,
        transparent: true,
        opacity: 0.45,
        depthWrite: false,
      })
    ),
    wallDivider: trackMat(
      new THREE.MeshStandardMaterial({ color: 0x243040, roughness: 0.72, metalness: 0.18 })
    ),
  };

  const addShadow = (obj: THREE.Object3D, cast = true, receive = true) => {
    obj.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        child.castShadow = enableShadows && cast;
        child.receiveShadow = enableShadows && receive;
      }
    });
  };

  const addContactShadow = (parent: THREE.Object3D, width: number, depth: number) => {
    const geo = trackGeo(new THREE.PlaneGeometry(width, depth));
    const mesh = new THREE.Mesh(geo, mats.shadowMat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = 0.015;
    parent.add(mesh);
  };

  // ===========================================================================
  // 1. FACTORY BASE SLAB, FLOOR & SEGREGATED PHYSICAL PARTITIONS
  // ===========================================================================
  const root = new THREE.Group();
  scene.add(root);

  const plinthGeo = trackGeo(new THREE.BoxGeometry(36.8, 0.7, 22.8));
  const plinth = new THREE.Mesh(plinthGeo, mats.plinthDark);
  plinth.position.set(0, -0.35, 0);
  plinth.receiveShadow = enableShadows;
  root.add(plinth);

  const floorGeo = trackGeo(new THREE.PlaneGeometry(36, 22));
  const floor = new THREE.Mesh(floorGeo, mats.concreteFloor);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = 0.01;
  floor.receiveShadow = enableShadows;
  root.add(floor);

  // Outer low architectural perimeter lip (never boxing the camera, just crisp cutaway diorama framing)
  const perimeterWalls = new THREE.Group();
  const backWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(36.4, 2.8, 0.3)), mats.wallDivider);
  backWall.position.set(0, 1.4, -11.15);
  perimeterWalls.add(backWall);

  const leftWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.3, 2.8, 22.3)), mats.wallDivider);
  leftWall.position.set(-18.15, 1.4, 0);
  perimeterWalls.add(leftWall);

  // Physical Warehouse Segregation Cages (Internal Control: Physical Barrier + Access Gates)
  const buildCageDivider = (x: number, zStart: number, zEnd: number, hasGate: boolean) => {
    const group = new THREE.Group();
    const len = Math.abs(zEnd - zStart);
    const midZ = (zStart + zEnd) / 2;

    // Concrete curb
    const curb = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.45, len)), mats.wallDivider);
    curb.position.set(x, 0.225, midZ);
    group.add(curb);

    // Steel posts
    for (let z = zStart; z <= zEnd; z += 2.6) {
      const post = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 2.5, 0.14)), mats.rackSteel);
      post.position.set(x, 1.25, z);
      group.add(post);
    }

    if (hasGate) {
      // Security gate portal frame in the middle
      const topBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.2, 0.18, 2.8)), mats.rackBeamOrange);
      topBar.position.set(x, 2.45, midZ);
      group.add(topBar);

      // Keycard reader box
      const reader = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.34, 0.22)), mats.machineCastIron);
      reader.position.set(x - 0.18, 1.35, midZ - 1.5);
      group.add(reader);

      const led = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.05, 0.08, 0.08)),
        trackMat(new THREE.MeshStandardMaterial({ color: 0x3b82f6, emissive: 0x2563eb, emissiveIntensity: 1.5 }))
      );
      led.position.set(x - 0.27, 1.42, midZ - 1.5);
      group.add(led);

      // Mesh segments flanking the gate
      const segLen = (len - 2.8) / 2;
      if (segLen > 0.2) {
        const meshA = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(segLen, 1.9)), mats.wireCage);
        meshA.rotation.y = Math.PI / 2;
        meshA.position.set(x, 1.4, zStart + segLen / 2);
        group.add(meshA);

        const meshB = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(segLen, 1.9)), mats.wireCage);
        meshB.rotation.y = Math.PI / 2;
        meshB.position.set(x, 1.4, zEnd - segLen / 2);
        group.add(meshB);
      }
    } else {
      const meshFull = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(len, 1.9)), mats.wireCage);
      meshFull.rotation.y = Math.PI / 2;
      meshFull.position.set(x, 1.4, midZ);
      group.add(meshFull);
    }
    return group;
  };

  // Separate Gudang BB (-18..-6) from Dept 1 (-6..+6)
  perimeterWalls.add(buildCageDivider(-6.0, -10.8, -0.4, true));
  // Separate Dept 1 (-6..+6) from Gudang WIP (+6..+18)
  perimeterWalls.add(buildCageDivider(6.0, -10.8, -0.4, true));
  // Horizontal divider between Row 1 and Row 2 (leaving pass-through portals at X = +12 and X = -6..0)
  const midHoriz1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(11.6, 0.5, 0.26)), mats.wallDivider);
  midHoriz1.position.set(-12, 0.25, 0);
  perimeterWalls.add(midHoriz1);
  const midMesh1 = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(11.4, 1.7)), mats.wireCage);
  midMesh1.position.set(-12, 1.35, 0);
  perimeterWalls.add(midMesh1);

  const midHoriz2 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(11.4, 0.5, 0.26)), mats.wallDivider);
  midHoriz2.position.set(0, 0.25, 0);
  perimeterWalls.add(midHoriz2);

  // Separate Gudang Barang Jadi (-18..-6) from Dept 3 (-6..+6)
  perimeterWalls.add(buildCageDivider(-6.0, 0.4, 10.8, true));

  addShadow(perimeterWalls, true, true);
  root.add(perimeterWalls);

  // ===========================================================================
  // 2. OVERHEAD ZONE SIGNAGE & CLICKABLE ZONE HIT PROXIES
  // ===========================================================================
  const zoneSignMeshes: THREE.Mesh[] = [];
  const clickProxies: THREE.Mesh[] = [];

  const zoneConfigs: { id: ZoneId; code: string; label: string; accent: string; x: number; z: number }[] = [
    { id: 'raw-warehouse', code: 'GUDANG 01', label: 'Gudang Bahan Baku', accent: '#3b82f6', x: -12, z: -5.5 },
    { id: 'dept-cutting', code: 'DEPT. 1', label: 'Pemotongan & Serut Kayu', accent: '#f59e0b', x: 0, z: -5.5 },
    { id: 'wip-warehouse', code: 'GUDANG 02', label: 'Gudang WIP (Buffer)', accent: '#06b6d4', x: 12, z: -5.5 },
    { id: 'dept-assembly', code: 'DEPT. 2', label: 'Perakitan Rangka Sofa', accent: '#f59e0b', x: 12, z: 5.5 },
    { id: 'dept-upholstery', code: 'DEPT. 3', label: 'Pelapisan Kain & QC', accent: '#a78bfa', x: 0, z: 5.5 },
    { id: 'finished-warehouse', code: 'GUDANG 03', label: 'Gudang Barang Jadi & DO', accent: '#10b981', x: -12, z: 5.5 },
  ];

  zoneConfigs.forEach((zc) => {
    // Zone Signboard mounted on slender twin posts
    const signGroup = new THREE.Group();
    const signTex = textures.createZoneSign(zc.code, zc.label, zc.accent);
    const signMat = trackMat(new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.4, metalness: 0.2 }));
    const signMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.8, 1.1, 0.14)), signMat);
    signMesh.position.set(0, 3.85, 0);
    signGroup.add(signMesh);
    zoneSignMeshes.push(signMesh);

    const pL = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.05, 0.05, 3.85, 8)), mats.rackSteel);
    pL.position.set(-2.1, 1.925, 0);
    const pR = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.05, 0.05, 3.85, 8)), mats.rackSteel);
    pR.position.set(2.1, 1.925, 0);
    signGroup.add(pL, pR);

    signGroup.position.set(zc.x, 0, zc.z - 4.4);
    addShadow(signGroup, true, false);
    root.add(signGroup);

    // Simplified invisible click proxy for crisp raycasting on layer 1
    const proxy = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(10.8, 3.6, 9.6)),
      trackMat(new THREE.MeshBasicMaterial({ visible: false }))
    );
    proxy.position.set(zc.x, 1.8, zc.z);
    proxy.layers.set(1);
    proxy.userData = { type: 'zone', zoneId: zc.id };
    root.add(proxy);
    clickProxies.push(proxy);
  });

  // ===========================================================================
  // 3. COMPOSITE MODEL BUILDERS (3-12 PARTS EACH, BOTTOM-CENTER PIVOT)
  // ===========================================================================

  // A. Multi-Tier Industrial Rack with Bin Card
  const createWarehouseRack = (
    sku: string,
    rackCode: string,
    qty: number,
    payloadType: 'timber' | 'fabric' | 'foam' | 'wip-parts' | 'wip-frame' | 'sofa',
    alert = false
  ) => {
    const g = new THREE.Group();
    const w = 3.8;
    const d = 1.5;
    const h = 3.0;

    // 4 upright steel columns
    const postGeo = trackGeo(new THREE.BoxGeometry(0.11, h, 0.11));
    [
      [-w / 2, -d / 2],
      [w / 2, -d / 2],
      [-w / 2, d / 2],
      [w / 2, d / 2],
    ].forEach(([px, pz]) => {
      const post = new THREE.Mesh(postGeo, mats.rackSteel);
      post.position.set(px, h / 2, pz);
      g.add(post);
    });

    // 3 horizontal shelf levels (safety orange beams + timber decking)
    [0.25, 1.45, 2.65].forEach((sy, levelIdx) => {
      const beamF = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, 0.1, 0.08)), mats.rackBeamOrange);
      beamF.position.set(0, sy, d / 2);
      const beamB = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, 0.1, 0.08)), mats.rackBeamOrange);
      beamB.position.set(0, sy, -d / 2);
      const deck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w - 0.15, 0.06, d - 0.1)), mats.teakWood);
      deck.position.set(0, sy + 0.04, 0);
      g.add(beamF, beamB, deck);

      if (levelIdx < 2) {
        // Populate shelves
        if (payloadType === 'timber') {
          for (let p = 0; p < 5; p++) {
            const plank = new THREE.Mesh(
              trackGeo(new THREE.BoxGeometry(3.2, 0.13, 0.22)),
              p % 2 === 0 ? mats.teakWood : mats.mahoganyWood
            );
            plank.position.set(0, sy + 0.15 + Math.floor(p / 2) * 0.14, (p % 2 === 0 ? -0.28 : 0.24));
            g.add(plank);
          }
        } else if (payloadType === 'fabric') {
          for (let r = -1; r <= 1; r++) {
            const roll = new THREE.Mesh(
              trackGeo(new THREE.CylinderGeometry(0.24, 0.24, 1.25, 16)),
              r === 0 ? mats.fabricSand : mats.fabricTeal
            );
            roll.rotation.x = Math.PI / 2;
            roll.position.set(r * 0.95, sy + 0.32, 0);
            g.add(roll);
          }
        } else if (payloadType === 'foam') {
          for (let b = -1; b <= 1; b += 2) {
            const block = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.3, 0.52, 1.05)), mats.foamBlock);
            block.position.set(b * 0.85, sy + 0.34, 0);
            g.add(block);
          }
        } else if (payloadType === 'wip-parts') {
          const pallet = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.5, 0.1, 1.1)), mats.mahoganyWood);
          pallet.position.set(-0.85, sy + 0.12, 0);
          g.add(pallet);
          for (let i = 0; i < 4; i++) {
            const beam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.2, 0.12, 0.16)), mats.teakWood);
            beam.position.set(-0.85, sy + 0.24 + i * 0.13, 0);
            g.add(beam);
          }
          const bin = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.1, 0.48, 0.95)), mats.machineCastIron);
          bin.position.set(0.9, sy + 0.31, 0);
          g.add(bin);
        } else if (payloadType === 'wip-frame') {
          const frameGroup = createSofaFrameSkeleton();
          frameGroup.scale.setScalar(0.62);
          frameGroup.position.set(0, sy + 0.08, 0);
          g.add(frameGroup);
        } else if (payloadType === 'sofa') {
          const sofa = createFinishedSofa(levelIdx === 0 ? 'teal' : 'sand');
          sofa.scale.setScalar(0.68);
          sofa.position.set(0, sy + 0.08, 0);
          g.add(sofa);
        }
      }
    });

    // Hanging Bin Card plaque on front-right column
    const binTex = textures.createBinCardTexture(sku, rackCode, qty, alert);
    const binCard = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.46, 0.58, 0.04)),
      trackMat(new THREE.MeshStandardMaterial({ map: binTex, roughness: 0.45 }))
    );
    binCard.position.set(w / 2 - 0.15, 1.55, d / 2 + 0.06);
    g.add(binCard);

    addContactShadow(g, w + 0.4, d + 0.4);
    addShadow(g);
    return g;
  };

  // B. Sofa Wooden Frame Skeleton (used in WIP, Dept 2, Dept 3)
  const createSofaFrameSkeleton = () => {
    const g = new THREE.Group();
    // Base rectangular rails
    const railF = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.3, 0.14, 0.12)), mats.teakWood);
    railF.position.set(0, 0.35, 0.45);
    const railB = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.3, 0.14, 0.12)), mats.teakWood);
    railB.position.set(0, 0.35, -0.45);
    g.add(railF, railB);

    // Tapered legs
    const legGeo = trackGeo(new THREE.CylinderGeometry(0.055, 0.035, 0.32, 10));
    [
      [-1.05, 0.44],
      [1.05, 0.44],
      [-1.05, -0.44],
      [1.05, -0.44],
    ].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(legGeo, mats.mahoganyWood);
      leg.position.set(lx, 0.16, lz);
      g.add(leg);
    });

    // Backrest & armrest wooden posts
    for (let i = -1; i <= 1; i++) {
      const post = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.1, 0.72, 0.1)), mats.teakWood);
      post.position.set(i * 1.05, 0.74, -0.45);
      g.add(post);
    }
    const topRail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.3, 0.1, 0.1)), mats.teakWood);
    topRail.position.set(0, 1.08, -0.45);
    g.add(topRail);

    // Sinuous steel seat springs (TubeGeometry curves)
    for (let s = -0.7; s <= 0.71; s += 0.35) {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(s, 0.38, -0.4),
        new THREE.Vector3(s, 0.46, 0),
        new THREE.Vector3(s, 0.38, 0.4),
      ]);
      const spring = new THREE.Mesh(trackGeo(new THREE.TubeGeometry(curve, 10, 0.02, 6, false)), mats.chromeSteel);
      g.add(spring);
    }
    return g;
  };

  // C. Composite 9-Part Finished Luxury Sofa
  const createFinishedSofa = (variant: 'teal' | 'sand' = 'teal') => {
    const g = new THREE.Group();
    const fabricMat = variant === 'teal' ? mats.fabricTeal : mats.fabricSand;
    const accentMat = variant === 'teal' ? mats.fabricSand : mats.fabricTeal;

    // 1. Tapered Teak Legs
    const legGeo = trackGeo(new THREE.CylinderGeometry(0.055, 0.032, 0.26, 12));
    [
      [-1.08, 0.45],
      [1.08, 0.45],
      [-1.08, -0.45],
      [1.08, -0.45],
    ].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(legGeo, mats.teakWood);
      leg.position.set(lx, 0.13, lz);
      g.add(leg);
    });

    // 2. Exposed Hardwood Plinth
    const plinth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.42, 0.14, 1.04)), mats.mahoganyWood);
    plinth.position.set(0, 0.32, 0);
    g.add(plinth);

    // 3. Beveled Extruded Seat Cushions (3x)
    const cushionShape = new THREE.Shape();
    cushionShape.moveTo(-0.34, -0.42);
    cushionShape.lineTo(0.34, -0.42);
    cushionShape.lineTo(0.34, 0.42);
    cushionShape.lineTo(-0.34, 0.42);
    cushionShape.closePath();
    const cushionGeo = trackGeo(
      new THREE.ExtrudeGeometry(cushionShape, {
        depth: 0.18,
        bevelEnabled: true,
        bevelThickness: 0.04,
        bevelSize: 0.04,
        bevelSegments: 2,
      })
    );
    cushionGeo.rotateX(Math.PI / 2);

    [-0.72, 0, 0.72].forEach((cx) => {
      const seat = new THREE.Mesh(cushionGeo, fabricMat);
      seat.position.set(cx, 0.58, 0.06);
      g.add(seat);
    });

    // 4. Sculpted Backrest & Back Cushions
    const backFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.38, 0.68, 0.22)), fabricMat);
    backFrame.position.set(0, 0.72, -0.42);
    g.add(backFrame);

    [-0.72, 0, 0.72].forEach((bx) => {
      const backCushion = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.68, 0.44, 0.16)), fabricMat);
      backCushion.position.set(bx, 0.8, -0.26);
      backCushion.rotation.x = -0.14;
      g.add(backCushion);
    });

    // 5. Left & Right Armrests + Contrast Accent Throw Pillows
    [-1.12, 1.12].forEach((ax, idx) => {
      const arm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, 0.48, 1.04)), fabricMat);
      arm.position.set(ax, 0.62, 0);
      g.add(arm);

      const pillow = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.28, 0.12)), accentMat);
      pillow.position.set(idx === 0 ? -0.84 : 0.84, 0.74, -0.1);
      pillow.rotation.z = idx === 0 ? -0.25 : 0.25;
      pillow.rotation.y = idx === 0 ? 0.35 : -0.35;
      g.add(pillow);
    });

    addContactShadow(g, 2.7, 1.3);
    addShadow(g);
    return g;
  };

  // D. Industrial Table Saw (Dept 1)
  const sawBlades: THREE.Object3D[] = [];
  const createTableSaw = () => {
    const g = new THREE.Group();
    const base = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.7, 0.85, 1.4)), mats.machineCastIron);
    base.position.set(0, 0.425, 0);
    g.add(base);

    const tableTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.4, 0.1, 1.8)), mats.chromeSteel);
    tableTop.position.set(0, 0.9, 0);
    g.add(tableTop);

    const fence = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, 0.14, 1.85)), mats.rackBeamOrange);
    fence.position.set(0.55, 1.02, 0);
    g.add(fence);

    // Spinning circular saw blade with teeth visual
    const bladeGroup = new THREE.Group();
    bladeGroup.position.set(0, 0.96, 0);
    const disc = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.32, 0.32, 0.02, 24)), mats.chromeSteel);
    disc.rotation.z = Math.PI / 2;
    bladeGroup.add(disc);
    const arbor = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.08, 0.04, 12)), mats.brassAccent);
    arbor.rotation.z = Math.PI / 2;
    bladeGroup.add(arbor);
    g.add(bladeGroup);
    sawBlades.push(bladeGroup);

    // Plank being fed
    const plank = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.08, 2.1)), mats.teakWood);
    plank.position.set(0.28, 0.99, 0.1);
    g.add(plank);

    addContactShadow(g, 2.7, 2.1);
    addShadow(g);
    return g;
  };

  // E. Kiln Dry Chamber (Dept 1)
  const kilnGlows: THREE.MeshStandardMaterial[] = [];
  const createKilnDry = () => {
    const g = new THREE.Group();
    const body = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.2, 2.5, 2.6)), mats.machineCastIron);
    body.position.set(0, 1.25, 0);
    g.add(body);

    const roofTrim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.35, 0.16, 2.75)), mats.rackBeamOrange);
    roofTrim.position.set(0, 2.52, 0);
    g.add(roofTrim);

    // Exhaust vents
    [-0.8, 0.8].forEach((vx) => {
      const vent = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.22, 0.26, 0.75, 14)), mats.chromeSteel);
      vent.position.set(vx, 2.9, -0.4);
      g.add(vent);
    });

    // Glowing kiln interior window
    const glowMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xf97316,
        emissive: 0xea580c,
        emissiveIntensity: 1.4,
        roughness: 0.3,
      })
    );
    kilnGlows.push(glowMat);
    const windowGlow = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.5, 0.85, 0.08)), glowMat);
    windowGlow.position.set(0, 1.35, 1.3);
    g.add(windowGlow);

    addContactShadow(g, 3.6, 3.0);
    addShadow(g);
    return g;
  };

  // F. Assembly Workbench + Pneumatic Nail Gun & Air Hose (Dept 2)
  const createAssemblyBench = () => {
    const g = new THREE.Group();
    const top = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.4, 0.14, 1.8)), mats.teakWood);
    top.position.set(0, 0.92, 0);
    g.add(top);

    const legGeo = trackGeo(new THREE.BoxGeometry(0.14, 0.9, 0.14));
    [
      [-1.55, -0.75],
      [1.55, -0.75],
      [-1.55, 0.75],
      [1.55, 0.75],
    ].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(legGeo, mats.rackSteel);
      leg.position.set(lx, 0.45, lz);
      g.add(leg);
    });

    // Sofa frame being assembled on top
    const frame = createSofaFrameSkeleton();
    frame.scale.setScalar(0.88);
    frame.position.set(-0.2, 0.99, 0);
    g.add(frame);

    // Air compressor tank + curved pneumatic hose
    const tank = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.3, 0.3, 0.9, 14)), mats.rackBeamOrange);
    tank.rotation.z = Math.PI / 2;
    tank.position.set(1.85, 0.36, 0.35);
    g.add(tank);

    const hoseCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(1.85, 0.65, 0.35),
      new THREE.Vector3(1.6, 1.25, 0.2),
      new THREE.Vector3(1.1, 1.05, 0.35),
    ]);
    const hose = new THREE.Mesh(trackGeo(new THREE.TubeGeometry(hoseCurve, 16, 0.035, 8, false)), mats.rubberWheel);
    g.add(hose);

    addContactShadow(g, 4.2, 2.2);
    addShadow(g);
    return g;
  };

  // G. Industrial Sewing Machine & Upholstery Table (Dept 3)
  const sewingWheels: THREE.Object3D[] = [];
  const createUpholsteryStation = () => {
    const g = new THREE.Group();
    const table = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.8, 0.12, 1.6)), mats.teakWood);
    table.position.set(0, 0.88, 0);
    g.add(table);

    [-1.25, 1.25].forEach((lx) => {
      const frame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, 0.86, 1.3)), mats.rackSteel);
      frame.position.set(lx, 0.43, 0);
      g.add(frame);
    });

    // Sewing head
    const armBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.8, 0.14, 0.35)), mats.chromeSteel);
    armBase.position.set(-0.55, 0.98, 0);
    const armTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.7, 0.2, 0.2)), mats.machineCastIron);
    armTop.position.set(-0.5, 1.32, 0);
    const armPost = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, 0.42, 0.24)), mats.machineCastIron);
    armPost.position.set(-0.82, 1.18, 0);
    g.add(armBase, armTop, armPost);

    // Spinning flywheel
    const wheel = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.13, 0.03, 8, 18)), mats.brassAccent);
    wheel.rotation.y = Math.PI / 2;
    wheel.position.set(-0.96, 1.32, 0);
    g.add(wheel);
    sewingWheels.push(wheel);

    // Fabric drape on table
    const fabricDrape = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.1, 0.08, 0.95)), mats.fabricTeal);
    fabricDrape.position.set(0.5, 0.98, 0.1);
    g.add(fabricDrape);

    addContactShadow(g, 3.2, 1.9);
    addShadow(g);
    return g;
  };

  // H. Worker Avatar (Color-coded for Segregation of Duties!)
  const createWorkerAvatar = (role: PersonnelRole) => {
    const g = new THREE.Group();
    const roleColor =
      role === 'warehouse' ? 0x2563eb : role === 'production' ? 0xea580c : 0x0d9488;
    const vestMat = trackMat(new THREE.MeshStandardMaterial({ color: roleColor, roughness: 0.6, metalness: 0.1 }));
    const pantsMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 }));
    const skinMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe6b89c, roughness: 0.65 }));

    const legs = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.17, 0.15, 0.82, 10)), pantsMat);
    legs.position.set(0, 0.41, 0);
    const torso = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.22, 0.19, 0.68, 12)), vestMat);
    torso.position.set(0, 1.15, 0);
    const head = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.17, 14, 12)), skinMat);
    head.position.set(0, 1.66, 0);
    const helmet = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.19, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55)),
      vestMat
    );
    helmet.position.set(0, 1.68, 0);
    g.add(legs, torso, head, helmet);

    // Warehouse & Accounting hold clipboard
    if (role !== 'production') {
      const board = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.32, 0.03)), mats.teakWood);
      board.position.set(0.25, 1.12, 0.18);
      board.rotation.x = -0.4;
      g.add(board);
    }

    addContactShadow(g, 0.8, 0.8);
    addShadow(g);
    return g;
  };

  // ===========================================================================
  // 4. POPULATE ALL 6 FACTORY ZONES
  // ===========================================================================

  // --- ZONE 1: GUDANG BAHAN BAKU (-12, 0, -5.5) ---
  const rackTimber = createWarehouseRack('KAYU-JATI-01', 'BB-A1', 20, 'timber', true);
  rackTimber.position.set(-14.2, 0, -7.2);
  root.add(rackTimber);

  const rackFabric = createWarehouseRack('FAB-LINEN-04', 'BB-B1', 12, 'fabric');
  rackFabric.position.set(-9.6, 0, -7.2);
  root.add(rackFabric);

  const rackFoam = createWarehouseRack('FOAM-HD-05', 'BB-B2', 18, 'foam');
  rackFoam.position.set(-14.2, 0, -3.2);
  root.add(rackFoam);

  const keeperBB = createWorkerAvatar('warehouse');
  keeperBB.position.set(-8.2, 0, -3.2);
  keeperBB.rotation.y = -0.7;
  root.add(keeperBB);

  // --- ZONE 2: DEPT 1 PEMOTONGAN KAYU (0, 0, -5.5) ---
  const tableSaw = createTableSaw();
  tableSaw.position.set(-2.0, 0, -5.2);
  root.add(tableSaw);

  const kilnDry = createKilnDry();
  kilnDry.position.set(2.5, 0, -7.2);
  root.add(kilnDry);

  const opDept1 = createWorkerAvatar('production');
  opDept1.position.set(-2.2, 0, -3.5);
  opDept1.rotation.y = Math.PI;
  root.add(opDept1);

  // --- ZONE 3: GUDANG WIP (12, 0, -5.5) ---
  const rackWip1 = createWarehouseRack('WIP-KOMP-01', 'WIP-01', 6, 'wip-parts');
  rackWip1.position.set(10.0, 0, -7.2);
  root.add(rackWip1);

  const rackWip2 = createWarehouseRack('WIP-RANGKA-02', 'WIP-02', 4, 'wip-frame');
  rackWip2.position.set(14.5, 0, -7.2);
  root.add(rackWip2);

  // Note: Worker showing SoD audit case (orange production operator inside WIP!) + blue warehouse keeper
  const opIntruderWip = createWorkerAvatar('production');
  opIntruderWip.position.set(9.8, 0, -5.2);
  opIntruderWip.rotation.y = 0.5;
  root.add(opIntruderWip);

  // --- ZONE 4: DEPT 2 PERAKITAN RANGKA (12, 0, +5.5) ---
  const assemblyBench = createAssemblyBench();
  assemblyBench.position.set(12.2, 0, 5.2);
  root.add(assemblyBench);

  const opDept2 = createWorkerAvatar('production');
  opDept2.position.set(10.6, 0, 6.9);
  opDept2.rotation.y = 2.6;
  root.add(opDept2);

  // --- ZONE 5: DEPT 3 PELAPISAN KAIN & QC (0, 0, +5.5) ---
  const upholsteryStation = createUpholsteryStation();
  upholsteryStation.position.set(2.0, 0, 5.2);
  root.add(upholsteryStation);

  // QC Inspection Station with sofa under inspection lamp
  const qcSofa = createFinishedSofa('sand');
  qcSofa.position.set(-2.2, 0, 6.2);
  qcSofa.rotation.y = 0.4;
  root.add(qcSofa);

  const qcLampPost = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.05, 0.08, 2.4, 8)), mats.rackSteel);
  qcLampPost.position.set(-3.4, 1.2, 5.0);
  const qcLampHead = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.32, 0.28, 12)), mats.brassAccent);
  qcLampHead.position.set(-2.9, 2.3, 5.3);
  qcLampHead.rotation.z = -0.5;
  root.add(qcLampPost, qcLampHead);

  const opDept3 = createWorkerAvatar('production');
  opDept3.position.set(2.0, 0, 7.1);
  opDept3.rotation.y = Math.PI;
  root.add(opDept3);

  const qcInspector = createWorkerAvatar('accounting');
  qcInspector.position.set(-3.4, 0, 6.8);
  qcInspector.rotation.y = 1.1;
  root.add(qcInspector);

  // --- ZONE 6: GUDANG BARANG JADI & LOADING BAY (-12, 0, +5.5) ---
  const rackFinished = createWarehouseRack('SOFA-3S-JATI', 'BJ-01', 4, 'sofa', true);
  rackFinished.position.set(-9.5, 0, 4.2);
  root.add(rackFinished);

  const readySofa1 = createFinishedSofa('teal');
  readySofa1.position.set(-14.2, 0, 7.2);
  readySofa1.rotation.y = 0.3;
  root.add(readySofa1);

  const palletWood = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.8, 0.14, 1.4)), mats.teakWood);
  palletWood.position.set(-14.2, 0.07, 7.2);
  palletWood.rotation.y = 0.3;
  root.add(palletWood);

  const keeperBJ = createWorkerAvatar('warehouse');
  keeperBJ.position.set(-11.8, 0, 7.4);
  keeperBJ.rotation.y = -0.8;
  root.add(keeperBJ);

  // ===========================================================================
  // 5. ANIMATED MATERIAL FLOW CART (TRANSFORMS ACROSS STAGES)
  // ===========================================================================
  const flowCart = new THREE.Group();
  const cartDeck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.9, 0.14, 1.3)), mats.rackBeamOrange);
  cartDeck.position.set(0, 0.28, 0);
  flowCart.add(cartDeck);

  const cartHandle = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.035, 0.035, 0.95, 8)), mats.chromeSteel);
  cartHandle.position.set(-0.85, 0.72, 0);
  flowCart.add(cartHandle);

  const cartWheels: THREE.Object3D[] = [];
  const wheelGeo = trackGeo(new THREE.CylinderGeometry(0.14, 0.14, 0.08, 14));
  wheelGeo.rotateX(Math.PI / 2);
  [
    [-0.7, -0.52],
    [0.7, -0.52],
    [-0.7, 0.52],
    [0.7, 0.52],
  ].forEach(([wx, wz]) => {
    const wheel = new THREE.Mesh(wheelGeo, mats.rubberWheel);
    wheel.position.set(wx, 0.14, wz);
    flowCart.add(wheel);
    cartWheels.push(wheel);
  });

  // Dynamic payload groups mounted on cart deck
  const rawPayload = new THREE.Group();
  for (let i = 0; i < 4; i++) {
    const p = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.4, 0.12, 0.35)), mats.teakWood);
    p.position.set(0, 0.42 + i * 0.13, (i % 2 === 0 ? -0.2 : 0.2));
    rawPayload.add(p);
  }

  const cutPayload = new THREE.Group();
  for (let i = 0; i < 6; i++) {
    const piece = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.95, 0.1, 0.16)), mats.teakWood);
    piece.position.set((i % 2 === 0 ? -0.25 : 0.25), 0.42 + Math.floor(i / 2) * 0.12, 0);
    cutPayload.add(piece);
  }

  const framePayload = createSofaFrameSkeleton();
  framePayload.scale.setScalar(0.65);
  framePayload.position.set(0, 0.35, 0);

  const sofaPayload = createFinishedSofa('teal');
  sofaPayload.scale.setScalar(0.65);
  sofaPayload.position.set(0, 0.35, 0);

  flowCart.add(rawPayload, cutPayload, framePayload, sofaPayload);
  addContactShadow(flowCart, 2.3, 1.6);
  addShadow(flowCart);
  flowCart.position.set(-12, 0, -5.5);
  root.add(flowCart);

  // ===========================================================================
  // 6. AUDIT PRACTICUM 3D MARKERS (VISIBLE IN AUDIT MODE)
  // ===========================================================================
  const auditMarkers = new Map<string, THREE.Group>();
  const markerMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf43f5e,
      emissive: 0xe11d48,
      emissiveIntensity: 0.9,
      roughness: 0.2,
      metalness: 0.3,
    })
  );
  const resolvedMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x10b981,
      emissive: 0x059669,
      emissiveIntensity: 0.8,
      roughness: 0.2,
      metalness: 0.3,
    })
  );

  const createAuditBeacon = (caseId: string, pos: [number, number, number]) => {
    const group = new THREE.Group();
    const diamond = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.36, 0)), markerMat);
    diamond.position.y = 0.45;
    const ring = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.48, 0.045, 8, 24)), markerMat);
    ring.rotation.x = Math.PI / 2;
    group.add(diamond, ring);
    group.position.set(pos[0], pos[1], pos[2]);
    group.visible = false;

    // Click proxy on layer 1
    const hit = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.85, 10, 10)),
      trackMat(new THREE.MeshBasicMaterial({ visible: false }))
    );
    hit.position.y = 0.3;
    hit.layers.set(1);
    hit.userData = { type: 'audit', auditCaseId: caseId };
    group.add(hit);
    clickProxies.push(hit);

    group.userData = { diamond, ring, markerMat, resolvedMat };
    root.add(group);
    auditMarkers.set(caseId, group);
  };

  createAuditBeacon('audit-stock-opname', [-14.2, 3.6, -7.2]);
  createAuditBeacon('audit-unauth-mrf', [-1.8, 3.1, -5.0]);
  createAuditBeacon('audit-sod-wip', [9.8, 3.2, -5.5]);
  createAuditBeacon('audit-qc-bypass', [-2.2, 3.1, 6.2]);
  createAuditBeacon('audit-do-cutoff', [-14.2, 3.3, 7.2]);

  return {
    animated: {
      sawBlades,
      kilnGlows,
      sewingWheels,
      flowCart,
      cartWheels,
      cartPayloads: {
        raw: rawPayload,
        cut: cutPayload,
        frame: framePayload,
        sofa: sofaPayload,
      },
      auditMarkers,
      zoneSignMeshes,
      clickProxies,
    },
    dispose: () => {
      geometriesToDispose.forEach((g) => g.dispose());
      materialsToDispose.forEach((m) => m.dispose());
      scene.remove(root);
    },
  };
}
