import * as THREE from 'three';

export function detectSoftwareWebGL(): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

export interface MaterialLibrary {
  plinthConcrete: THREE.MeshStandardMaterial;
  brushedSteel: THREE.MeshPhysicalMaterial;
  darkChassis: THREE.MeshStandardMaterial;
  anodizedBlue: THREE.MeshStandardMaterial;
  anodizedAmber: THREE.MeshStandardMaterial;
  anodizedTeal: THREE.MeshStandardMaterial;
  anodizedIndigo: THREE.MeshStandardMaterial;
  woodCrate: THREE.MeshStandardMaterial;
  paperStack: THREE.MeshStandardMaterial;
  glassPanel: THREE.MeshPhysicalMaterial;
  screenTerminal: THREE.MeshStandardMaterial;
  hazardStripe: THREE.MeshStandardMaterial;
  beaconGreen: THREE.MeshStandardMaterial;
  beaconRed: THREE.MeshStandardMaterial;
  beaconBlue: THREE.MeshStandardMaterial;
  beaconTeal: THREE.MeshStandardMaterial;
  beaconViolet: THREE.MeshStandardMaterial;
  contactShadow: THREE.MeshBasicMaterial;
  gridTileMat: THREE.MeshStandardMaterial;
  ghostValid: THREE.MeshBasicMaterial;
  ghostBlocked: THREE.MeshBasicMaterial;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function createArchitecturalTileTexture(maxAniso: number): { map: THREE.CanvasTexture; roughnessMap: THREE.CanvasTexture } {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#1b2434';
  ctx.fillRect(0, 0, 256, 256);

  // Subtle architectural stone speckle
  for (let i = 0; i < 650; i++) {
    const x = (i * 73) % 256;
    const y = (i * 137) % 256;
    const v = 26 + (i % 14);
    ctx.fillStyle = `rgb(${v}, ${v + 8}, ${v + 18})`;
    ctx.fillRect(x, y, 2, 2);
  }

  // Crisp precision bevel seam
  ctx.strokeStyle = '#29374f';
  ctx.lineWidth = 3;
  ctx.strokeRect(2, 2, 252, 252);
  ctx.strokeStyle = '#0f1622';
  ctx.lineWidth = 1;
  ctx.strokeRect(10, 10, 236, 236);

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAniso;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;

  const [rc, rctx] = makeCanvas(256, 256);
  rctx.fillStyle = '#b8b8b8';
  rctx.fillRect(0, 0, 256, 256);
  rctx.strokeStyle = '#606060';
  rctx.lineWidth = 4;
  rctx.strokeRect(2, 2, 252, 252);
  const roughnessMap = new THREE.CanvasTexture(rc);
  roughnessMap.anisotropy = maxAniso;

  return { map, roughnessMap };
}

function createBrushedMetalTexture(maxAniso: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#9aa6b8';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 2) {
    const shade = 140 + ((y * 19) % 30);
    ctx.fillStyle = `rgb(${shade}, ${shade + 6}, ${shade + 14})`;
    ctx.fillRect(0, y, 256, 1);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function createWoodCrateTexture(maxAniso: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#b4834b';
  ctx.fillRect(0, 0, 256, 256);
  // Plank lines
  for (let y = 0; y < 256; y += 42) {
    ctx.fillStyle = '#8b5e2d';
    ctx.fillRect(0, y, 256, 3);
  }
  // Frame border
  ctx.strokeStyle = '#734b20';
  ctx.lineWidth = 18;
  ctx.strokeRect(9, 9, 238, 238);
  // Diagonal brace
  ctx.beginPath();
  ctx.moveTo(18, 18);
  ctx.lineTo(238, 238);
  ctx.lineWidth = 14;
  ctx.stroke();

  // Stencil label "HILLSBURG"
  ctx.fillStyle = '#2d1e0c';
  ctx.font = 'bold 22px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('HILLSBURG', 128, 118);
  ctx.font = 'bold 14px monospace';
  ctx.fillText('BOL-LOT #14', 128, 144);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function createTerminalScreenTexture(maxAniso: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 160);
  ctx.fillStyle = '#081426';
  ctx.fillRect(0, 0, 256, 160);
  // Header bar
  ctx.fillStyle = '#0f62fe';
  ctx.fillRect(10, 10, 236, 22);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 11px monospace';
  ctx.fillText('SALES ORDER // ERP-14', 18, 25);
  // Data rows
  const colors = ['#38bdf8', '#22c55e', '#94a3b8', '#38bdf8'];
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = colors[i];
    ctx.fillRect(14, 46 + i * 24, 150 + (i % 2) * 50, 10);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(14, 59 + i * 24, 224, 4);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function createHazardStripeTexture(maxAniso: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128, 128);
  ctx.fillStyle = '#eab308';
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = '#18181b';
  for (let i = -128; i < 256; i += 32) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 16, 0);
    ctx.lineTo(i + 144, 128);
    ctx.lineTo(i + 128, 128);
    ctx.closePath();
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createRadialShadowTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  const grad = ctx.createRadialGradient(128, 128, 12, 128, 128, 124);
  grad.addColorStop(0, 'rgba(3, 7, 18, 0.72)');
  grad.addColorStop(0.55, 'rgba(3, 7, 18, 0.34)');
  grad.addColorStop(1, 'rgba(3, 7, 18, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createMaterialLibrary(renderer: THREE.WebGLRenderer, isSoftwareGl: boolean): MaterialLibrary {
  const maxAniso = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);
  const tileTex = createArchitecturalTileTexture(maxAniso);
  const brushedTex = createBrushedMetalTexture(maxAniso);
  const woodTex = createWoodCrateTexture(maxAniso);
  const screenTex = createTerminalScreenTexture(maxAniso);
  const hazardTex = createHazardStripeTexture(maxAniso);
  const shadowTex = createRadialShadowTexture();

  const texturesToDispose: THREE.Texture[] = [
    tileTex.map,
    tileTex.roughnessMap,
    brushedTex,
    woodTex,
    screenTex,
    hazardTex,
    shadowTex,
  ];

  const plinthConcrete = new THREE.MeshStandardMaterial({
    color: 0x2a3548,
    roughness: 0.85,
    metalness: 0.08,
  });

  const brushedSteel = new THREE.MeshPhysicalMaterial({
    color: 0xcbd5e1,
    map: brushedTex,
    roughness: 0.24,
    metalness: 0.88,
    anisotropy: isSoftwareGl ? 0 : 0.65,
    clearcoat: 0.2,
  });

  const darkChassis = new THREE.MeshStandardMaterial({
    color: 0x182232,
    roughness: 0.62,
    metalness: 0.32,
  });

  const anodizedBlue = new THREE.MeshStandardMaterial({
    color: 0x2563eb,
    roughness: 0.32,
    metalness: 0.55,
  });

  const anodizedAmber = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    roughness: 0.34,
    metalness: 0.52,
  });

  const anodizedTeal = new THREE.MeshStandardMaterial({
    color: 0x0d9488,
    roughness: 0.32,
    metalness: 0.55,
  });

  const anodizedIndigo = new THREE.MeshStandardMaterial({
    color: 0x4f46e5,
    roughness: 0.3,
    metalness: 0.58,
  });

  const woodCrate = new THREE.MeshStandardMaterial({
    map: woodTex,
    roughness: 0.82,
    metalness: 0.04,
  });

  const paperStack = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    roughness: 0.9,
    metalness: 0.0,
  });

  const glassPanel = new THREE.MeshPhysicalMaterial({
    color: 0x93c5fd,
    roughness: 0.08,
    metalness: 0.05,
    transmission: isSoftwareGl ? 0 : 0.72,
    transparent: true,
    opacity: isSoftwareGl ? 0.38 : 0.82,
    ior: 1.5,
    thickness: 0.4,
    depthWrite: false,
  });

  const screenTerminal = new THREE.MeshStandardMaterial({
    map: screenTex,
    emissive: new THREE.Color(0x1e40af),
    emissiveMap: screenTex,
    emissiveIntensity: 0.85,
    roughness: 0.2,
    metalness: 0.1,
  });

  const hazardStripe = new THREE.MeshStandardMaterial({
    map: hazardTex,
    roughness: 0.58,
    metalness: 0.15,
  });

  const beaconGreen = new THREE.MeshStandardMaterial({
    color: 0x22c55e,
    emissive: 0x16a34a,
    emissiveIntensity: 1.4,
    roughness: 0.2,
    metalness: 0.1,
  });

  const beaconRed = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 1.5,
    roughness: 0.2,
    metalness: 0.1,
  });

  const beaconBlue = new THREE.MeshStandardMaterial({
    color: 0x3b82f6,
    emissive: 0x2563eb,
    emissiveIntensity: 1.3,
    roughness: 0.2,
    metalness: 0.1,
  });

  const beaconTeal = new THREE.MeshStandardMaterial({
    color: 0x14b8a6,
    emissive: 0x0d9488,
    emissiveIntensity: 1.3,
    roughness: 0.2,
    metalness: 0.1,
  });

  const beaconViolet = new THREE.MeshStandardMaterial({
    color: 0xa855f7,
    emissive: 0x9333ea,
    emissiveIntensity: 1.35,
    roughness: 0.2,
    metalness: 0.1,
  });

  const contactShadow = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.6,
  });

  const gridTileMat = new THREE.MeshStandardMaterial({
    map: tileTex.map,
    roughnessMap: tileTex.roughnessMap,
    roughness: 0.82,
    metalness: 0.12,
  });

  const ghostValid = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  });

  const ghostBlocked = new THREE.MeshBasicMaterial({
    color: 0xef4444,
    transparent: true,
    opacity: 0.45,
    depthWrite: false,
  });

  const allMaterials: THREE.Material[] = [
    plinthConcrete,
    brushedSteel,
    darkChassis,
    anodizedBlue,
    anodizedAmber,
    anodizedTeal,
    anodizedIndigo,
    woodCrate,
    paperStack,
    glassPanel,
    screenTerminal,
    hazardStripe,
    beaconGreen,
    beaconRed,
    beaconBlue,
    beaconTeal,
    beaconViolet,
    contactShadow,
    gridTileMat,
    ghostValid,
    ghostBlocked,
  ];

  return {
    plinthConcrete,
    brushedSteel,
    darkChassis,
    anodizedBlue,
    anodizedAmber,
    anodizedTeal,
    anodizedIndigo,
    woodCrate,
    paperStack,
    glassPanel,
    screenTerminal,
    hazardStripe,
    beaconGreen,
    beaconRed,
    beaconBlue,
    beaconTeal,
    beaconViolet,
    contactShadow,
    gridTileMat,
    ghostValid,
    ghostBlocked,
    dispose: () => {
      allMaterials.forEach((m) => m.dispose());
      texturesToDispose.forEach((t) => t.dispose());
    },
  };
}
