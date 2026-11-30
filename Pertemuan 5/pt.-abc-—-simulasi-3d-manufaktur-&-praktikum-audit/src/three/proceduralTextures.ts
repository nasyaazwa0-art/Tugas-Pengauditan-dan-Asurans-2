import * as THREE from 'three';

export interface ProceduralTextureSet {
  factoryFloor: THREE.CanvasTexture;
  floorRoughness: THREE.CanvasTexture;
  woodTeak: THREE.CanvasTexture;
  woodMahogany: THREE.CanvasTexture;
  fabricLinen: THREE.CanvasTexture;
  fabricVelvet: THREE.CanvasTexture;
  brushedMetal: THREE.CanvasTexture;
  wireMeshAlpha: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  createZoneSign: (code: string, title: string, accentHex: string) => THREE.CanvasTexture;
  createBinCardTexture: (sku: string, rack: string, qty: number, alert?: boolean) => THREE.CanvasTexture;
  dispose: () => void;
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextureSet {
  const createdTextures: THREE.Texture[] = [];

  const registerAlbedo = (canvas: HTMLCanvasElement, repeatX = 1, repeatY = 1) => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = maxAnisotropy;
    if (repeatX !== 1 || repeatY !== 1) {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(repeatX, repeatY);
    }
    createdTextures.push(tex);
    return tex;
  };

  const registerData = (canvas: HTMLCanvasElement, repeatX = 1, repeatY = 1) => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.anisotropy = maxAnisotropy;
    if (repeatX !== 1 || repeatY !== 1) {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(repeatX, repeatY);
    }
    createdTextures.push(tex);
    return tex;
  };

  // 1. Industrial Factory Floor (2048x1280 matching 36m x 22m proportions)
  const floorCanvas = document.createElement('canvas');
  floorCanvas.width = 2048;
  floorCanvas.height = 1280;
  const fctx = floorCanvas.getContext('2d')!;

  // Base concrete slate
  fctx.fillStyle = '#1f2630';
  fctx.fillRect(0, 0, 2048, 1280);

  // Subtle concrete grain noise
  for (let i = 0; i < 16000; i++) {
    const x = Math.random() * 2048;
    const y = Math.random() * 1280;
    const v = 26 + Math.floor(Math.random() * 20);
    fctx.fillStyle = `rgb(${v}, ${v + 5}, ${v + 12})`;
    fctx.fillRect(x, y, 3, 3);
  }

  // Expansion joint grid
  fctx.strokeStyle = 'rgba(255, 255, 255, 0.045)';
  fctx.lineWidth = 2;
  for (let gx = 0; gx <= 2048; gx += 64) {
    fctx.beginPath();
    fctx.moveTo(gx, 0);
    fctx.lineTo(gx, 1280);
    fctx.stroke();
  }
  for (let gy = 0; gy <= 1280; gy += 64) {
    fctx.beginPath();
    fctx.moveTo(0, gy);
    fctx.lineTo(2048, gy);
    fctx.stroke();
  }

  // Paint 6 zone epoxy pads (3 cols x 2 rows)
  // World X: -18..+18 (36m -> 2048px), Z: -11..+11 (22m -> 1280px)
  const zoneBoxes = [
    { x: 40, y: 40, w: 620, h: 570, fill: 'rgba(30, 64, 110, 0.28)', border: '#3b82f6' }, // Raw Warehouse
    { x: 714, y: 40, w: 620, h: 570, fill: 'rgba(146, 64, 14, 0.22)', border: '#f59e0b' }, // Dept 1 Cutting
    { x: 1388, y: 40, w: 620, h: 570, fill: 'rgba(20, 83, 95, 0.26)', border: '#06b6d4' }, // WIP Warehouse
    { x: 1388, y: 670, w: 620, h: 570, fill: 'rgba(146, 64, 14, 0.22)', border: '#f59e0b' }, // Dept 2 Assembly
    { x: 714, y: 670, w: 620, h: 570, fill: 'rgba(124, 58, 237, 0.16)', border: '#a78bfa' }, // Dept 3 Upholstery
    { x: 40, y: 670, w: 620, h: 570, fill: 'rgba(6, 95, 70, 0.26)', border: '#10b981' }, // Finished Goods
  ];

  zoneBoxes.forEach((zb) => {
    fctx.fillStyle = zb.fill;
    fctx.fillRect(zb.x, zb.y, zb.w, zb.h);
    fctx.strokeStyle = zb.border;
    fctx.lineWidth = 4;
    fctx.strokeRect(zb.x, zb.y, zb.w, zb.h);

    // Hazard stripe corner accents
    fctx.strokeStyle = 'rgba(245, 158, 11, 0.45)';
    fctx.lineWidth = 6;
    fctx.setLineDash([14, 10]);
    fctx.strokeRect(zb.x + 12, zb.y + 12, zb.w - 24, zb.h - 24);
    fctx.setLineDash([]);
  });

  // Draw sequential U-flow safety path & directional chevrons
  fctx.strokeStyle = 'rgba(250, 204, 21, 0.55)';
  fctx.lineWidth = 10;
  fctx.setLineDash([22, 16]);
  fctx.beginPath();
  fctx.moveTo(350, 325);
  fctx.lineTo(1024, 325);
  fctx.lineTo(1698, 325);
  fctx.lineTo(1698, 955);
  fctx.lineTo(1024, 955);
  fctx.lineTo(350, 955);
  fctx.stroke();
  fctx.setLineDash([]);

  const drawArrow = (cx: number, cy: number, angle: number) => {
    fctx.save();
    fctx.translate(cx, cy);
    fctx.rotate(angle);
    fctx.fillStyle = 'rgba(250, 204, 21, 0.85)';
    fctx.beginPath();
    fctx.moveTo(20, 0);
    fctx.lineTo(-14, -14);
    fctx.lineTo(-8, 0);
    fctx.lineTo(-14, 14);
    fctx.closePath();
    fctx.fill();
    fctx.restore();
  };

  drawArrow(687, 325, 0);
  drawArrow(1361, 325, 0);
  drawArrow(1698, 640, Math.PI / 2);
  drawArrow(1361, 955, Math.PI);
  drawArrow(687, 955, Math.PI);

  const factoryFloor = registerAlbedo(floorCanvas);

  // Floor roughness map
  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = 512;
  roughCanvas.height = 512;
  const rctx = roughCanvas.getContext('2d')!;
  rctx.fillStyle = '#9e9e9e';
  rctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 4000; i++) {
    const v = 120 + Math.floor(Math.random() * 80);
    rctx.fillStyle = `rgb(${v},${v},${v})`;
    rctx.fillRect(Math.random() * 512, Math.random() * 512, 4, 4);
  }
  const floorRoughness = registerData(roughCanvas, 6, 4);

  // 2. Wood Grain Generator (Teak & Mahogany)
  const makeWoodTexture = (baseHex: string, grainHex: string) => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = grainHex;
    for (let y = 0; y < 256; y += 3) {
      ctx.globalAlpha = 0.14 + Math.random() * 0.22;
      ctx.lineWidth = 1 + Math.random() * 1.6;
      ctx.beginPath();
      ctx.moveTo(0, y);
      for (let x = 0; x <= 256; x += 32) {
        ctx.lineTo(x, y + Math.sin(x * 0.05 + y * 0.1) * 2.5);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    return registerAlbedo(c);
  };

  const woodTeak = makeWoodTexture('#a66b38', '#6e3f18');
  const woodMahogany = makeWoodTexture('#7c3621', '#451a0d');

  // 3. Fabric Weave Generator
  const makeFabricTexture = (baseHex: string, warpHex: string) => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = warpHex;
    ctx.lineWidth = 1;
    for (let i = 0; i < 256; i += 4) {
      ctx.globalAlpha = 0.2;
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 256);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(256, i);
      ctx.stroke();
    }
    return registerAlbedo(c, 3, 3);
  };

  const fabricLinen = makeFabricTexture('#2c6e73', '#1c4a4e');
  const fabricVelvet = makeFabricTexture('#c28c4e', '#8e622f');

  // 4. Brushed Metal
  const metalCanvas = document.createElement('canvas');
  metalCanvas.width = 256;
  metalCanvas.height = 256;
  const mctx = metalCanvas.getContext('2d')!;
  mctx.fillStyle = '#94a3b8';
  mctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 2) {
    const v = 135 + Math.floor(Math.random() * 45);
    mctx.fillStyle = `rgb(${v},${v + 5},${v + 12})`;
    mctx.fillRect(0, y, 256, 1);
  }
  const brushedMetal = registerAlbedo(metalCanvas);

  // 5. Security Wire-Mesh Alpha/Pattern Texture for warehouse physical cages
  const wireCanvas = document.createElement('canvas');
  wireCanvas.width = 128;
  wireCanvas.height = 128;
  const wctx = wireCanvas.getContext('2d')!;
  wctx.fillStyle = '#000000';
  wctx.fillRect(0, 0, 128, 128);
  wctx.strokeStyle = '#ffffff';
  wctx.lineWidth = 5;
  for (let i = -128; i < 256; i += 24) {
    wctx.beginPath();
    wctx.moveTo(i, 0);
    wctx.lineTo(i + 128, 128);
    wctx.stroke();
    wctx.beginPath();
    wctx.moveTo(i + 128, 0);
    wctx.lineTo(i, 128);
    wctx.stroke();
  }
  const wireMeshAlpha = registerData(wireCanvas, 4, 2);

  // 6. Radial Contact Shadow
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = 128;
  shadowCanvas.height = 128;
  const sctx = shadowCanvas.getContext('2d')!;
  const grad = sctx.createRadialGradient(64, 64, 6, 64, 64, 62);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.58)');
  grad.addColorStop(0.6, 'rgba(0, 0, 0, 0.22)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  sctx.fillStyle = grad;
  sctx.fillRect(0, 0, 128, 128);
  const contactShadow = registerData(shadowCanvas);

  // 7. Zone Sign Plaque Texture
  const createZoneSign = (code: string, title: string, accentHex: string) => {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 128;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 512, 128);
    ctx.fillStyle = accentHex;
    ctx.fillRect(0, 0, 18, 128);
    ctx.strokeStyle = 'rgba(255,255,255,0.18)';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, 508, 124);

    ctx.fillStyle = accentHex;
    ctx.font = 'bold 24px "JetBrains Mono", monospace';
    ctx.fillText(code, 38, 46);

    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 30px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(title, 38, 92);

    return registerAlbedo(c);
  };

  // 8. Hanging Bin Card Texture
  const createBinCardTexture = (sku: string, rack: string, qty: number, alert = false) => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 320;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = alert ? '#fef2f2' : '#fffbeb';
    ctx.fillRect(0, 0, 256, 320);
    ctx.fillStyle = alert ? '#dc2626' : '#1e3a8a';
    ctx.fillRect(0, 0, 256, 62);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 24px "JetBrains Mono", monospace';
    ctx.fillText('BIN CARD', 20, 40);

    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 22px "JetBrains Mono", monospace';
    ctx.fillText(sku, 18, 108);
    ctx.font = '18px sans-serif';
    ctx.fillStyle = '#475569';
    ctx.fillText(`Rak: ${rack}`, 18, 144);

    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2;
    ctx.strokeRect(18, 170, 220, 118);

    ctx.fillStyle = '#334155';
    ctx.font = '18px sans-serif';
    ctx.fillText('SALDO KARTU:', 32, 206);
    ctx.fillStyle = alert ? '#b91c1c' : '#0f172a';
    ctx.font = 'bold 46px "JetBrains Mono", monospace';
    ctx.fillText(`${qty} UNIT`, 32, 262);

    return registerAlbedo(c);
  };

  return {
    factoryFloor,
    floorRoughness,
    woodTeak,
    woodMahogany,
    fabricLinen,
    fabricVelvet,
    brushedMetal,
    wireMeshAlpha,
    contactShadow,
    createZoneSign,
    createBinCardTexture,
    dispose: () => {
      createdTextures.forEach((t) => t.dispose());
    },
  };
}
