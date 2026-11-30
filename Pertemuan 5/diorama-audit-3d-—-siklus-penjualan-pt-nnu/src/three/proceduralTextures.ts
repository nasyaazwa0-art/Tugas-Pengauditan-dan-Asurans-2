import * as THREE from 'three';

export interface DioramaTexturePack {
  studioBackdrop: THREE.CanvasTexture;
  brassNameplate: THREE.CanvasTexture;
  floorGrid: THREE.CanvasTexture;
  roadSurface: THREE.CanvasTexture;
  crosswalk: THREE.CanvasTexture;
  cutoffSign: THREE.CanvasTexture;
  hazardStripe: THREE.CanvasTexture;
  serverFront: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  signageMap: Record<string, THREE.CanvasTexture>;
  zoneMap: Record<string, THREE.CanvasTexture>;
  docMap: Record<string, THREE.CanvasTexture>;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeColorTexture(
  canvas: HTMLCanvasElement,
  maxAnisotropy: number,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

function createFloorGridTexture(maxAniso: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#eef2f6';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle architectural stone speckle
  for (let i = 0; i < 1600; i++) {
    const x = (i * 73) % 512;
    const y = (i * 137) % 512;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(15, 23, 42, 0.025)' : 'rgba(255, 255, 255, 0.45)';
    ctx.fillRect(x, y, 2, 2);
  }

  // Tile seams
  ctx.strokeStyle = 'rgba(100, 116, 139, 0.22)';
  ctx.lineWidth = 2;
  for (let g = 0; g <= 512; g += 64) {
    ctx.beginPath();
    ctx.moveTo(g, 0);
    ctx.lineTo(g, 512);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, g);
    ctx.lineTo(512, g);
    ctx.stroke();
  }

  // Sub-grid hairline
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.12)';
  ctx.lineWidth = 1;
  for (let g = 32; g < 512; g += 64) {
    ctx.beginPath();
    ctx.moveTo(g, 0);
    ctx.lineTo(g, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, g);
    ctx.lineTo(512, g);
    ctx.stroke();
  }

  return finalizeColorTexture(canvas, maxAniso, 6, 5);
}

function createRoadTexture(maxAniso: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 256);
  ctx.fillStyle = '#334155';
  ctx.fillRect(0, 0, 512, 256);

  // Subtle asphalt grain
  for (let i = 0; i < 1800; i++) {
    const x = (i * 97) % 512;
    const y = (i * 53) % 256;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(15,23,42,0.12)';
    ctx.fillRect(x, y, 2, 2);
  }

  // Edge stripes
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(0, 14, 512, 6);
  ctx.fillRect(0, 236, 512, 6);

  // Dashed center line
  ctx.fillStyle = '#f59e0b';
  for (let x = 16; x < 512; x += 64) {
    ctx.fillRect(x, 124, 36, 8);
  }

  return finalizeColorTexture(canvas, maxAniso, 4, 1);
}

function createHazardStripeTexture(maxAniso: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 64);
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 256, 64);
  ctx.fillStyle = '#dc2626';
  for (let x = -64; x < 320; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 24, 0);
    ctx.lineTo(x + 56, 64);
    ctx.lineTo(x + 32, 64);
    ctx.closePath();
    ctx.fill();
  }
  return finalizeColorTexture(canvas, maxAniso, 2, 1);
}

function createCutoffSignTexture(maxAniso: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 128);
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 512, 128);

  // Left half: 2023
  ctx.fillStyle = '#0f766e';
  ctx.fillRect(8, 8, 240, 112);
  // Right half: 2024
  ctx.fillStyle = '#b91c1c';
  ctx.fillRect(264, 8, 240, 112);

  // Divider bar
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(250, 4, 12, 120);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 28px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('31 DES 2023', 128, 56);
  ctx.fillText('03 JAN 2024', 384, 56);

  ctx.fillStyle = '#e2e8f0';
  ctx.font = '600 16px "JetBrains Mono", monospace';
  ctx.fillText('PERIODE AUDIT', 128, 92);
  ctx.fillText('CUTOFF +3 HARI', 384, 92);

  return finalizeColorTexture(canvas, maxAniso);
}

function createServerFrontTexture(maxAniso: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 512);
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 256, 512);

  for (let row = 0; row < 10; row++) {
    const y = 20 + row * 46;
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(18, y, 220, 36);

    // Ventilation slits
    ctx.fillStyle = '#020617';
    for (let sx = 28; sx < 148; sx += 10) {
      ctx.fillRect(sx, y + 10, 5, 16);
    }

    // Status LEDs
    ctx.fillStyle = row % 3 === 1 ? '#f59e0b' : '#10b981';
    ctx.fillRect(172, y + 12, 10, 10);
    ctx.fillStyle = row === 4 || row === 7 ? '#ef4444' : '#38bdf8';
    ctx.fillRect(190, y + 12, 10, 10);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(208, y + 12, 18, 10);
  }
  return finalizeColorTexture(canvas, maxAniso);
}

function createSignageTexture(
  title: string,
  subtitle: string,
  bgHex: string,
  accentHex: string,
  maxAniso: number,
): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 160);
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 512, 160);

  ctx.fillStyle = accentHex;
  ctx.fillRect(0, 0, 18, 160);

  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 504, 152);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(title, 36, 72);

  ctx.fillStyle = '#cbd5e1';
  ctx.font = '600 22px "JetBrains Mono", monospace';
  ctx.fillText(subtitle, 36, 118);

  return finalizeColorTexture(canvas, maxAniso);
}

function createDocumentTexture(
  docCode: string,
  subText: string,
  amountText: string,
  badgeColor: string,
  maxAniso: number,
): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 320);
  ctx.fillStyle = '#fffdf7';
  ctx.fillRect(0, 0, 256, 320);

  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 248, 312);

  // Header strip
  ctx.fillStyle = badgeColor;
  ctx.fillRect(12, 12, 232, 48);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(docCode, 128, 45);

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 18px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(subText, 128, 94);

  // Faux ledger lines
  ctx.fillStyle = '#e2e8f0';
  for (let i = 0; i < 6; i++) {
    ctx.fillRect(24, 120 + i * 22, 208, 10);
  }

  ctx.fillStyle = badgeColor;
  ctx.font = 'bold 22px "JetBrains Mono", monospace';
  ctx.fillText(amountText, 128, 286);

  return finalizeColorTexture(canvas, maxAniso);
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  const grad = ctx.createRadialGradient(128, 128, 12, 128, 128, 124);
  grad.addColorStop(0, 'rgba(15, 23, 42, 0.42)');
  grad.addColorStop(0.55, 'rgba(15, 23, 42, 0.16)');
  grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createCrosswalkTexture(maxAniso: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.clearRect(0, 0, 256, 256);
  ctx.fillStyle = '#f1f5f9';
  for (let y = 14; y < 244; y += 44) {
    ctx.fillRect(16, y, 224, 24);
  }
  return finalizeColorTexture(canvas, maxAniso);
}

function createZonePlaqueTexture(
  zoneCode: string,
  label: string,
  accentHex: string,
  maxAniso: number,
): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 96);
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 512, 96);

  ctx.fillStyle = accentHex;
  ctx.fillRect(0, 0, 14, 96);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '700 20px "JetBrains Mono", monospace';
  ctx.textAlign = 'left';
  ctx.fillText(zoneCode, 30, 36);

  ctx.fillStyle = '#ffffff';
  ctx.font = '700 28px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(label, 30, 74);

  return finalizeColorTexture(canvas, maxAniso);
}

function createStudioBackdropTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#f4f7fb');
  grad.addColorStop(0.52, '#e6edf5');
  grad.addColorStop(1, '#d3dde8');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle warm studio radial glow at top-right
  const glow = ctx.createRadialGradient(380, 120, 20, 380, 120, 320);
  glow.addColorStop(0, 'rgba(255, 250, 240, 0.45)');
  glow.addColorStop(1, 'rgba(255, 250, 240, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 512, 512);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createBrassNameplateTexture(maxAniso: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(1024, 128);
  const grad = ctx.createLinearGradient(0, 0, 1024, 128);
  grad.addColorStop(0, '#1e293b');
  grad.addColorStop(0.5, '#0f172a');
  grad.addColorStop(1, '#1e293b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 128);

  ctx.strokeStyle = '#d97706';
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, 1008, 112);

  ctx.fillStyle = '#fef3c7';
  ctx.font = 'bold 34px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('PT NUSANTARA NIAGA UTAMA  ·  SIKLUS PENJUALAN & PENAGIHAN 2023', 512, 58);

  ctx.fillStyle = '#f59e0b';
  ctx.font = '600 22px "JetBrains Mono", monospace';
  ctx.fillText('KAP NASYA & REKAN  ·  MODEL DIORAMA AUDIT 3D INTERAKTIF', 512, 98);

  return finalizeColorTexture(canvas, maxAniso);
}

export function createDioramaTextures(maxAnisotropy: number): DioramaTexturePack {
  const studioBackdrop = createStudioBackdropTexture();
  const brassNameplate = createBrassNameplateTexture(maxAnisotropy);
  const floorGrid = createFloorGridTexture(maxAnisotropy);
  const roadSurface = createRoadTexture(maxAnisotropy);
  const crosswalk = createCrosswalkTexture(maxAnisotropy);
  const cutoffSign = createCutoffSignTexture(maxAnisotropy);
  const hazardStripe = createHazardStripeTexture(maxAnisotropy);
  const serverFront = createServerFrontTexture(maxAnisotropy);
  const contactShadow = createContactShadowTexture();

  const signageMap: Record<string, THREE.CanvasTexture> = {
    warehouse: createSignageTexture('GUDANG ALKES PT NNU', 'SYRINGE & INFUSE PUMP', '#0f172a', '#0d9488', maxAnisotropy),
    erp: createSignageTexture('ERP & KONTROL ITGC', 'BILLING · CREDIT LIMIT', '#1e293b', '#f59e0b', maxAnisotropy),
    auditor: createSignageTexture('KAP NASYA & REKAN', 'KERTAS KERJA AUDIT 2023', '#0f172a', '#38bdf8', maxAnisotropy),
    farmasi: createSignageTexture('PT FARMASI USAHA', 'INV-1088 · FIKTIF', '#1e293b', '#dc2626', maxAnisotropy),
    apotek: createSignageTexture('APOTEK PRIMA', 'BOL-2045 · UNBILLED', '#064e3b', '#f59e0b', maxAnisotropy),
    klinik: createSignageTexture('KLINIK SEHAT BUGAR', 'INV-1092 · SELISIH HARGA', '#1e293b', '#ea580c', maxAnisotropy),
    sejahtera: createSignageTexture('PT SEJAHTERA MEDIKA', 'INV-1099 · CUTOFF 03/01', '#1e293b', '#e11d48', maxAnisotropy),
    medika: createSignageTexture('PT MEDIKA SEJAHTERA', 'INV-1100 · OVERLIMIT 850M', '#3b0764', '#a855f7', maxAnisotropy),
  };

  const zoneMap: Record<string, THREE.CanvasTexture> = {
    z1: createZonePlaqueTexture('ZONA 01', 'ERP, BILLING & KREDIT', '#f59e0b', maxAnisotropy),
    z2: createZonePlaqueTexture('ZONA 02', 'GUDANG ALKES & CUTOFF', '#0d9488', maxAnisotropy),
    z3: createZonePlaqueTexture('ZONA 03', 'KAS, RETUR & CKPN', '#7c3aed', maxAnisotropy),
    z4: createZonePlaqueTexture('ZONA 04', '5 PELANGGAN PT NNU', '#0284c7', maxAnisotropy),
  };

  const docMap: Record<string, THREE.CanvasTexture> = {
    'INV-1088': createDocumentTexture('INV-1088', 'PT FARMASI USAHA', 'Rp 450 JT', '#dc2626', maxAnisotropy),
    'BOL-2045': createDocumentTexture('BOL-2045', 'APOTEK PRIMA', 'Rp 185 JT', '#d97706', maxAnisotropy),
    'INV-1092': createDocumentTexture('INV-1092', 'KLINIK SEHAT BUGAR', 'Rp 2.1M vs 1.8M', '#ea580c', maxAnisotropy),
    'INV-1099': createDocumentTexture('INV-1099', 'PT SEJAHTERA MEDIKA', 'Rp 320 JT', '#e11d48', maxAnisotropy),
    'INV-1100': createDocumentTexture('INV-1100', 'PT MEDIKA SEJAHTERA', 'Rp 500 JT', '#9333ea', maxAnisotropy),
  };

  return {
    studioBackdrop,
    brassNameplate,
    floorGrid,
    roadSurface,
    crosswalk,
    cutoffSign,
    hazardStripe,
    serverFront,
    contactShadow,
    signageMap,
    zoneMap,
    docMap,
    dispose: () => {
      studioBackdrop.dispose();
      brassNameplate.dispose();
      floorGrid.dispose();
      roadSurface.dispose();
      crosswalk.dispose();
      cutoffSign.dispose();
      hazardStripe.dispose();
      serverFront.dispose();
      contactShadow.dispose();
      Object.values(signageMap).forEach((t) => t.dispose());
      Object.values(zoneMap).forEach((t) => t.dispose());
      Object.values(docMap).forEach((t) => t.dispose());
    },
  };
}
