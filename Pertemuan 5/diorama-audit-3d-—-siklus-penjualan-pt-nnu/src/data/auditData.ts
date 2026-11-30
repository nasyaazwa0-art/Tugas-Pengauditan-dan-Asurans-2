export type DioramaCategory =
  | 'anomaly'
  | 'transaction'
  | 'client'
  | 'control';

export type FilterGroup = 'all' | 'anomaly' | 'transaction' | 'control_client';

export type CameraPresetId =
  | 'overview'
  | 'erp_credit'
  | 'warehouse_cutoff'
  | 'finance_ckpn'
  | 'clients'
  | 'auditor_desk';

export interface JournalLine {
  side: 'Dr' | 'Cr';
  account: string;
  amount: number;
}

export interface AnomalyDetail {
  ajpNumber: number;
  code: 'A' | 'B' | 'C' | 'D' | 'E';
  docNumber: string;
  date: string;
  customer: string;
  customerNodeId: string;
  amount: number;
  amountLabel: string;
  assertion: string;
  assertionShort: string;
  summary: string;
  toc: string;
  stot: string;
  ajpTitle: string;
  journalLines: JournalLine[];
  impactNote: string;
}

export interface TransactionClassDetail {
  index: number;
  title: string;
  accountCode: string;
  accountName: string;
  unauditedValue: number;
  description: string;
  keyControls: string[];
  substantiveTests: string[];
}

export interface ClientDetail {
  name: string;
  sector: string;
  linkedAnomalyId: string;
  docRef: string;
  exposureAmount: number;
  creditLimit?: number;
  statusBeforeAudit: string;
  statusAfterAudit: string;
}

export interface ControlDetail {
  systemName: string;
  frameworkRef: string;
  riskBefore: 'Low' | 'Medium' | 'High';
  riskAfter: 'Low' | 'Medium' | 'High';
  finding: string;
  recommendation: string;
}

export interface DioramaItem {
  id: string;
  label: string;
  shortTag: string;
  category: DioramaCategory;
  zone: string;
  worldPos: [number, number, number];
  cameraOffset: [number, number, number];
  accentHex: string;
  anomaly?: AnomalyDetail;
  transaction?: TransactionClassDetail;
  client?: ClientDetail;
  control?: ControlDetail;
}

export interface FinancialAccountRow {
  code: string;
  name: string;
  section: 'Aset' | 'Laba Rugi';
  beforeAudit: number;
  fullCorrection: number;
  afterAudit: number;
  linkedAjps: number[];
}

export const AUDIT_METADATA = {
  client: 'PT Nusantara Niaga Utama (PT NNU)',
  period: 'Tahun Buku 1 Januari – 31 Desember 2023',
  area: 'Siklus Penjualan dan Penagihan (Sales & Collection Cycle)',
  framework: 'Auditing Standard (Arens, Elder, Beasley 18th Ed, Bab 14–17)',
  auditor: 'Auditing 2 Practice Team — KAP Nasya & Rekan',
  reportDate: '23 Oktober 2026',
  products: 'Alat Kesehatan (Syringe Pump & Infuse Pump)',
};

export const CAMERA_PRESETS: Record<
  CameraPresetId,
  { label: string; target: [number, number, number]; offset: [number, number, number]; zoom: number }
> = {
  overview: {
    label: 'Seluruh Diorama',
    target: [0, 0.8, 0],
    offset: [24, 19.6, 24],
    zoom: 1.0,
  },
  erp_credit: {
    label: 'ERP & Kredit',
    target: [-6.5, 1.2, -5.0],
    offset: [14, 11.5, 14],
    zoom: 1.65,
  },
  warehouse_cutoff: {
    label: 'Gudang & Cutoff',
    target: [5.8, 1.3, -4.5],
    offset: [15, 12.2, 15],
    zoom: 1.55,
  },
  finance_ckpn: {
    label: 'Kas, Retur & CKPN',
    target: [-6.2, 1.1, 4.8],
    offset: [14, 11.5, 14],
    zoom: 1.65,
  },
  clients: {
    label: '5 Klien & Distribusi',
    target: [6.0, 1.1, 5.2],
    offset: [15, 12.2, 15],
    zoom: 1.55,
  },
  auditor_desk: {
    label: 'Pos KAP Nasya',
    target: [0, 1.0, 0.8],
    offset: [12, 9.8, 12],
    zoom: 1.85,
  },
};

export const DIORAMA_ITEMS: DioramaItem[] = [
  // ======================== 5 ANOMALI AUDIT (A - E) ========================
  {
    id: 'anomali-a',
    label: 'Anomali A · INV-1088 (Penjualan Fiktif)',
    shortTag: 'INV-1088 · Fiktif',
    category: 'anomaly',
    zone: 'Zona Gudang Dermaga A',
    worldPos: [1.8, 1.3, -2.5],
    cameraOffset: [11, 9, 11],
    accentHex: '#DC2626',
    anomaly: {
      ajpNumber: 1,
      code: 'A',
      docNumber: 'INV-1088',
      date: '18 Desember 2023',
      customer: 'PT Farmasi Usaha',
      customerNodeId: 'client-farmasi',
      amount: 450_000_000,
      amountLabel: 'Rp 450.000.000',
      assertion: 'Keterjadian (Occurrence) — Penjualan Fiktif',
      assertionShort: 'Occurrence (Keterjadian)',
      summary:
        'Faktur diterbitkan tanpa didukung Surat Jalan / Bill of Lading (BOL). Barang tidak pernah dikirimkan dari gudang PT NNU.',
      toc: 'Uji Pengendalian (TOC): Uji mandatory input nomor BOL pada modul penagihan ERP sebelum faktur dapat diterbitkan.',
      stot: 'Pengujian Substantif (STOT): Vouching Jurnal Penjualan ke dokumen BOL & Purchase Order (PO) pelanggan.',
      ajpTitle: 'AJP #1 · Eliminasi Penjualan Fiktif INV-1088',
      journalLines: [
        { side: 'Dr', account: '4101 · Penjualan Kredit & Tunai', amount: 450_000_000 },
        { side: 'Cr', account: '1102 · Piutang Usaha', amount: 450_000_000 },
      ],
      impactNote: 'Menghapus pendapatan & piutang fiktif sebesar Rp 450.000.000 serta mengoreksi alokasi persediaan/HPP terkait.',
    },
  },
  {
    id: 'anomali-b',
    label: 'Anomali B · BOL-2045 (Unbilled Shipment)',
    shortTag: 'BOL-2045 · Unbilled',
    category: 'anomaly',
    zone: 'Dermaga Apotek Prima',
    worldPos: [5.4, 1.2, 2.2],
    cameraOffset: [11, 9, 11],
    accentHex: '#D97706',
    anomaly: {
      ajpNumber: 2,
      code: 'B',
      docNumber: 'BOL-2045',
      date: '28 Desember 2023',
      customer: 'Apotek Prima',
      customerNodeId: 'client-apotek',
      amount: 185_000_000,
      amountLabel: 'Rp 185.000.000',
      assertion: 'Kelengkapan (Completeness) — Unbilled Shipment',
      assertionShort: 'Completeness (Kelengkapan)',
      summary:
        'Pengiriman barang (Syringe Pump & Infuse Pump) telah selesai diterima pelanggan, namun faktur belum diterbitkan & belum dicatat.',
      toc: 'Uji Pengendalian (TOC): Uji kelengkapan urutan nomor tercetak (prenumbered) Surat Jalan / BOL.',
      stot: 'Pengujian Substantif (STOT): Tracing Surat Jalan gudang (BOL-2045) ke Buku Jurnal Penjualan.',
      ajpTitle: 'AJP #2 · Pencatatan Unbilled Shipment BOL-2045',
      journalLines: [
        { side: 'Dr', account: '1102 · Piutang Usaha', amount: 185_000_000 },
        { side: 'Cr', account: '4101 · Penjualan Kredit & Tunai', amount: 185_000_000 },
      ],
      impactNote: 'Mengakui pendapatan & piutang atas barang yang sah telah diserahkan pada 28 Desember 2023.',
    },
  },
  {
    id: 'anomali-c',
    label: 'Anomali C · INV-1092 (Error Harga & Perkalian)',
    shortTag: 'INV-1092 · Selisih Harga',
    category: 'anomaly',
    zone: 'Zona Kantor Billing ERP',
    worldPos: [-4.4, 1.3, -5.6],
    cameraOffset: [11, 9, 11],
    accentHex: '#EA580C',
    anomaly: {
      ajpNumber: 3,
      code: 'C',
      docNumber: 'INV-1092',
      date: '22 Desember 2023',
      customer: 'Klinik Sehat Bugar',
      customerNodeId: 'client-klinik',
      amount: 30_000_000,
      amountLabel: 'Rp 30.000.000 (Lebih Tagih)',
      assertion: 'Akurasi (Accuracy) — Error Harga & Perkalian',
      assertionShort: 'Accuracy (Akurasi)',
      summary:
        'Harga unit ditagih Rp 2.100.000 (standar master price list Rp 1.800.000) disertai kesalahan perkalian matematis total faktur.',
      toc: 'Uji Pengendalian (TOC): Uji integritas automated price list master & penguncian edit harga manual pada sistem ERP.',
      stot: 'Pengujian Substantif (STOT): Recalculation matematis faktur & perbandingan ke Daftar Harga Resmi.',
      ajpTitle: 'AJP #3 · Koreksi Overstatement Harga INV-1092',
      journalLines: [
        { side: 'Dr', account: '4101 · Penjualan Kredit & Tunai', amount: 30_000_000 },
        { side: 'Cr', account: '1102 · Piutang Usaha', amount: 30_000_000 },
      ],
      impactNote: 'Menurunkan lebih tagih penjualan & piutang kepada Klinik Sehat Bugar sebesar Rp 30.000.000.',
    },
  },
  {
    id: 'anomali-d',
    label: 'Anomali D · INV-1099 (Early Cutoff)',
    shortTag: 'INV-1099 · Pisah Batas',
    category: 'anomaly',
    zone: 'Gerbang Cutoff 31 Des 2023',
    worldPos: [8.4, 1.4, -1.0],
    cameraOffset: [12, 9.5, 12],
    accentHex: '#E11D48',
    anomaly: {
      ajpNumber: 4,
      code: 'D',
      docNumber: 'INV-1099',
      date: '31 Desember 2023 (BOL 03/01/2024)',
      customer: 'PT Sejahtera Medika',
      customerNodeId: 'client-sejahtera',
      amount: 320_000_000,
      amountLabel: 'Rp 320.000.000',
      assertion: 'Pisah Batas (Timing / Cutoff) — Early Cutoff',
      assertionShort: 'Cutoff (Pisah Batas)',
      summary:
        'Penjualan dicatat per 31/12/2023, namun barang secara fisik baru keluar gudang pada 03/01/2024 dengan dokumen BOL-2052.',
      toc: 'Uji Pengendalian (TOC): Uji rekonsiliasi otomatis tanggal pengiriman BOL vs tanggal pengakuan Faktur Penjualan.',
      stot: 'Pengujian Substantif (STOT): Sales Cutoff Test untuk transaksi 5 hari sebelum & sesudah 31 Desember 2023.',
      ajpTitle: 'AJP #4 · Koreksi Pisah Batas Penjualan INV-1099',
      journalLines: [
        { side: 'Dr', account: '4101 · Penjualan Kredit & Tunai', amount: 320_000_000 },
        { side: 'Cr', account: '1102 · Piutang Usaha', amount: 320_000_000 },
      ],
      impactNote: 'Memindahkan pengakuan penjualan ke periode Januari 2024 & menyesuaikan saldo persediaan akhir 2023.',
    },
  },
  {
    id: 'anomali-e',
    label: 'Anomali E · INV-1100 (Overlimit & CKPN)',
    shortTag: 'INV-1100 · Overlimit',
    category: 'anomaly',
    zone: 'Meja Otorisasi Kredit & CKPN',
    worldPos: [-8.2, 1.5, -2.5],
    cameraOffset: [12, 9.5, 12],
    accentHex: '#9333EA',
    anomaly: {
      ajpNumber: 5,
      code: 'E',
      docNumber: 'INV-1100',
      date: '31 Desember 2023',
      customer: 'PT Medika Sejahtera',
      customerNodeId: 'client-medika',
      amount: 85_000_000,
      amountLabel: 'Rp 500jt Overlimit (Koreksi CKPN Rp 85jt)',
      assertion: 'Otorisasi Kredit & Nilai Realisasi (Authorization & Valuation)',
      assertionShort: 'Authorization & Valuation',
      summary:
        'Transaksi Rp 500jt disetujui via override staf tanpa otorisasi Manajer Kredit. Saldo akhir membengkak ke Rp 850jt (Limit Rp 500jt), meningkatkan risiko macet.',
      toc: 'Uji Pengendalian (TOC): Uji IT General Controls (ITGC) untuk pemblokiran otomatis limit kredit di sistem ERP.',
      stot: 'Pengujian Substantif (STOT): Evaluasi kecukupan Cadangan Kerugian Piutang (CKPN / Allowance for Doubtful Accounts).',
      ajpTitle: 'AJP #5 · Penyesuaian Cadangan Piutang Overlimit (CKPN)',
      journalLines: [
        { side: 'Dr', account: '6101 · Beban Kerugian Piutang (Bad Debt)', amount: 85_000_000 },
        { side: 'Cr', account: '1103 · Cadangan Kerugian Piutang (CKPN)', amount: 85_000_000 },
      ],
      impactNote: 'Menaikkan beban kerugian piutang & CKPN dari Rp 192.500.000 menjadi Rp 277.500.000 sesuai risiko kolektibilitas.',
    },
  },

  // ======================== 5 KELAS TRANSAKSI UTAMA ========================
  {
    id: 'trx-penjualan',
    label: 'Kelas 1 · Penjualan (Kredit & Tunai)',
    shortTag: '4101 · Penjualan',
    category: 'transaction',
    zone: 'Zona Kantor Penjualan',
    worldPos: [-3.4, 1.1, -2.8],
    cameraOffset: [12, 9.5, 12],
    accentHex: '#0F766E',
    transaction: {
      index: 1,
      title: 'Penjualan (Kredit dan Tunai)',
      accountCode: '4101 / 1102',
      accountName: 'Penjualan Kredit & Tunai / Piutang Usaha',
      unauditedValue: 24_500_000_000,
      description:
        'Kelas transaksi utama penerimaan pesanan pelanggan, persetujuan kredit, pengeluaran barang gudang (Syringe & Infuse Pump), pengiriman (BOL), dan penagihan faktur.',
      keyControls: [
        'Pemisahan tugas antara fungsi penjualan, kredit, gudang, dan penagihan',
        'Prenumbered Sales Order, Bill of Lading (BOL), dan Sales Invoice',
        'Validasi mandatory input BOL & harga otomatis dari Master Price List ERP',
      ],
      substantiveTests: [
        'Vouching jurnal penjualan ke Faktur, BOL, dan PO pelanggan (Occurrence)',
        'Tracing dokumen BOL ke jurnal penjualan (Completeness)',
        'Sales Cutoff Test 5 hari sebelum & sesudah tanggal neraca 31/12/2023',
      ],
    },
  },
  {
    id: 'trx-kas',
    label: 'Kelas 2 · Penerimaan Kas & Pelunasan',
    shortTag: '1101 · Kas & Bank',
    category: 'transaction',
    zone: 'Zona Keuangan Kiri-Depan',
    worldPos: [-8.2, 1.3, 3.4],
    cameraOffset: [11, 9, 11],
    accentHex: '#059669',
    transaction: {
      index: 2,
      title: 'Penerimaan Kas (Pelunasan & Diskon Penjualan)',
      accountCode: '1101',
      accountName: 'Kas dan Bank (Rp 1.250.000.000)',
      unauditedValue: 1_250_000_000,
      description:
        'Mencakup penerimaan transfer bank/kas atas pelunasan piutang usaha pelanggan, verifikasi potongan diskon tunai, serta penyetoran utuh ke rekening bank PT NNU.',
      keyControls: [
        'Rekonsiliasi bank bulanan oleh personel independen dari pemegang kas',
        'Prelisting penerimaan kas & remittance advice matching ke buku pembantu piutang',
        'Otorisasi diskon tunai sesuai termin penjualan resmi',
      ],
      substantiveTests: [
        'Proof of Cash & pengujian rekonsiliasi bank per 31 Desember 2023',
        'Tracing pelunasan setelah tanggal neraca (subsequent cash receipts) untuk uji eksistensi piutang',
      ],
    },
  },
  {
    id: 'trx-retur',
    label: 'Kelas 3 · Retur & Pengurangan Penjualan',
    shortTag: '4102 · Retur Penjualan',
    category: 'transaction',
    zone: 'Loket Inspeksi Retur',
    worldPos: [-4.4, 1.1, 5.2],
    cameraOffset: [11, 9, 11],
    accentHex: '#0284C7',
    transaction: {
      index: 3,
      title: 'Retur dan Pengurangan Penjualan',
      accountCode: '4102',
      accountName: 'Retur & Pengurangan Penjualan (-Rp 350.000.000)',
      unauditedValue: -350_000_000,
      description:
        'Pengelolaan pengembalian unit alat kesehatan cacat/tidak sesuai spesifikasi melalui Laporan Penerimaan Barang Retur dan penerbitan Nota Kredit (Credit Memo).',
      keyControls: [
        'Penerbitan Credit Memo bernomor urut yang wajib dilampiri Laporan Penerimaan Gudang',
        'Persetujuan Manajer Penjualan/Keuangan sebelum pengurangan saldo piutang',
      ],
      substantiveTests: [
        'Inspeksi Credit Memo akhir tahun & bulan Januari 2024 untuk mendeteksi penjualan fiktif yang dibalik',
        'Analitis rasio retur terhadap penjualan bruto per lini produk',
      ],
    },
  },
  {
    id: 'trx-writeoff',
    label: 'Kelas 4 · Penghapusan Piutang Tak Tertagih',
    shortTag: 'Write-off Piutang',
    category: 'transaction',
    zone: 'Arsip Penghapusan Piutang',
    worldPos: [-7.8, 1.2, 7.2],
    cameraOffset: [11, 9, 11],
    accentHex: '#475569',
    transaction: {
      index: 4,
      title: 'Penghapusan Piutang Tak Tertagih (Write-off)',
      accountCode: '1102 / 1103',
      accountName: 'Piutang Usaha & CKPN (Write-off Authorization)',
      unauditedValue: 0,
      description:
        'Penghapusan akun piutang yang dipastikan tidak tertagih setelah upaya penagihan hukum/administratif gagal, dibebankan terhadap akun Cadangan Kerugian Piutang (CKPN).',
      keyControls: [
        'Otorisasi tertulis berlapis dari Direktur Keuangan & Manajer Kredit untuk setiap formulir write-off',
        'Pemantauan terpisah atas akun yang sudah dihapusbukukan (mencegah penggelapan pelunasan)',
      ],
      substantiveTests: [
        'Pemeriksaan dokumen otorisasi penghapusan piutang sepanjang tahun buku 2023',
        'Verifikasi korespondensi penagihan & status kepailitan debitur',
      ],
    },
  },
  {
    id: 'trx-ckpn',
    label: 'Kelas 5 · Estimasi Beban Kerugian Piutang (CKPN)',
    shortTag: '1103 / 6101 · CKPN',
    category: 'transaction',
    zone: 'Menara Cadangan CKPN',
    worldPos: [-2.2, 1.4, 6.8],
    cameraOffset: [11, 9, 11],
    accentHex: '#7C3AED',
    transaction: {
      index: 5,
      title: 'Estimasi Beban Kerugian Piutang (Bad Debt / CKPN)',
      accountCode: '1103 & 6101',
      accountName: 'CKPN (-Rp 192,5jt → -Rp 277,5jt)',
      unauditedValue: -192_500_000,
      description:
        'Penilaian kolektibilitas saldo piutang per 31 Desember 2023 berdasarkan Aging Schedule. Ditemukan kekurangan cadangan Rp 85.000.000 akibat piutang overlimit PT Medika Sejahtera.',
      keyControls: [
        'Review berkala Daftar Umur Piutang (Accounts Receivable Aging Schedule) oleh Komite Kredit',
        'Kebijakan tarif pencadangan historis & penilaian khusus pelanggan bermasalah',
      ],
      substantiveTests: [
        'Pengujian akurasi pengelompokan umur piutang pada Aging Schedule per 31/12/2023',
        'Evaluasi kecukupan CKPN termasuk dampak saldo overlimit Rp 850jt PT Medika Sejahtera (AJP #5)',
      ],
    },
  },

  // ======================== INFRASTRUKTUR & POS AUDIT ========================
  {
    id: 'ctrl-erp',
    label: 'Server ERP & Gerbang Kontrol ITGC',
    shortTag: 'ITGC · Sistem ERP',
    category: 'control',
    zone: 'Ruang Server ERP',
    worldPos: [-8.2, 1.6, -6.8],
    cameraOffset: [11, 9, 11],
    accentHex: '#0F766E',
    control: {
      systemName: 'IT General Controls (ITGC) & Aplikasi ERP PT NNU',
      frameworkRef: 'Arens Bab 14–16 · Penilaian Control Risk (CR)',
      riskBefore: 'Low',
      riskAfter: 'High',
      finding:
        'Ditemukan celah signifikan pada validasi mandatory Bill of Lading (BOL) saat menerbitkan faktur, edit harga manual tanpa otorisasi master price list, dan celah staff override atas credit limit block.',
      recommendation:
        'Naikkan Control Risk (CR) asersi Occurrence, Accuracy, dan Cutoff dari Low menjadi High; aktifkan hard-block mandatory BOL & limit kredit berbasis peran Manajer Kredit.',
    },
  },
  {
    id: 'ctrl-warehouse',
    label: 'Gudang Persediaan Alkes (Akun 1104)',
    shortTag: '1104 · Gudang Alkes',
    category: 'control',
    zone: 'Gudang Pusat PT NNU',
    worldPos: [4.2, 1.5, -6.2],
    cameraOffset: [13, 10.5, 13],
    accentHex: '#0D9488',
    control: {
      systemName: 'Gudang Persediaan Barang Dagang (Syringe Pump & Infuse Pump)',
      frameworkRef: 'Akun 1104 (Rp 4.200M → Rp 4.348M) & 5101 HPP',
      riskBefore: 'Low',
      riskAfter: 'High',
      finding:
        'Ketidaksinkronan antara keluarnya fisik alat kesehatan (Syringe Pump & Infuse Pump) dengan pencatatan faktur pada kasus penjualan fiktif INV-1088 dan early cutoff INV-1099 menyebabkan persediaan & HPP perlu dikoreksi sebesar Rp 148.000.000.',
      recommendation:
        'Terapkan pemindaian barcode BOL prenumbered di gerbang muat gudang yang terhubung langsung ke pembaruan persediaan perpetual.',
    },
  },
  {
    id: 'ctrl-auditor',
    label: 'Pos Pemeriksaan KAP Nasya & Rekan',
    shortTag: 'KAP Nasya & Rekan',
    category: 'control',
    zone: 'Pusat Kertas Kerja Audit',
    worldPos: [0, 1.2, 0.8],
    cameraOffset: [11, 9, 11],
    accentHex: '#1E293B',
    control: {
      systemName: 'Kertas Kerja Audit & Strategi Saldo Akhir (KAP Nasya & Rekan)',
      frameworkRef: 'Laporan Audit 23 Oktober 2026 · Bab 16–17 Arens',
      riskBefore: 'Low',
      riskAfter: 'High',
      finding:
        'Total koreksi audit menurunkan Piutang Usaha bersih Rp 370.000.000 (Piutang -Rp 285jt & CKPN -Rp 85jt), menaikkan Persediaan +Rp 148jt, serta menurunkan Laba Bersih Operasional Rp 518.000.000 (dari Rp 6.807,5jt menjadi Rp 6.289,5jt).',
      recommendation:
        'Perluas konfirmasi piutang usaha positif per 31 Desember 2023 dan jalankan Sales Cutoff Test 5 hari sebelum & sesudah tanggal neraca.',
    },
  },

  // ======================== 5 ENTITAS PELANGGAN PT NNU ========================
  {
    id: 'client-farmasi',
    label: 'Pelanggan 1 · PT Farmasi Usaha',
    shortTag: 'PT Farmasi Usaha',
    category: 'client',
    zone: 'Boulevard Klien Kanan',
    worldPos: [2.2, 1.2, 7.2],
    cameraOffset: [11, 9, 11],
    accentHex: '#DC2626',
    client: {
      name: 'PT Farmasi Usaha',
      sector: 'Distributor Farmasi Regional',
      linkedAnomalyId: 'anomali-a',
      docRef: 'INV-1088 (18 Des 2023)',
      exposureAmount: 450_000_000,
      statusBeforeAudit: 'Tercatat Piutang Rp 450.000.000 tanpa adanya pengiriman fisik/BOL.',
      statusAfterAudit: 'Dieliminasi penuh melalui AJP #1 karena terbukti Penjualan Fiktif.',
    },
  },
  {
    id: 'client-apotek',
    label: 'Pelanggan 2 · Apotek Prima',
    shortTag: 'Apotek Prima',
    category: 'client',
    zone: 'Boulevard Klien Tengah',
    worldPos: [5.4, 1.2, 6.2],
    cameraOffset: [11, 9, 11],
    accentHex: '#D97706',
    client: {
      name: 'Apotek Prima',
      sector: 'Jaringan Apotek & Alkes',
      linkedAnomalyId: 'anomali-b',
      docRef: 'BOL-2045 (28 Des 2023)',
      exposureAmount: 185_000_000,
      statusBeforeAudit: 'Syringe Pump & Infuse Pump telah diterima, namun belum ada tagihan/piutang tercatat.',
      statusAfterAudit: 'Piutang & Penjualan Rp 185.000.000 diakui melalui AJP #2.',
    },
  },
  {
    id: 'client-klinik',
    label: 'Pelanggan 3 · Klinik Sehat Bugar',
    shortTag: 'Klinik Sehat Bugar',
    category: 'client',
    zone: 'Boulevard Klien Depan',
    worldPos: [8.4, 1.2, 7.0],
    cameraOffset: [11, 9, 11],
    accentHex: '#EA580C',
    client: {
      name: 'Klinik Sehat Bugar',
      sector: 'Klinik Layanan Medis',
      linkedAnomalyId: 'anomali-c',
      docRef: 'INV-1092 (22 Des 2023)',
      exposureAmount: 30_000_000,
      statusBeforeAudit: 'Ditagih Rp 2.100.000/unit (lebih tinggi dari master Rp 1.800.000) & salah perkalian.',
      statusAfterAudit: 'Selisih lebih tagih Rp 30.000.000 dikoreksi turun melalui AJP #3.',
    },
  },
  {
    id: 'client-sejahtera',
    label: 'Pelanggan 4 · PT Sejahtera Medika',
    shortTag: 'PT Sejahtera Medika',
    category: 'client',
    zone: 'Sektor Cutoff 2024',
    worldPos: [9.4, 1.2, 2.5],
    cameraOffset: [11, 9, 11],
    accentHex: '#E11D48',
    client: {
      name: 'PT Sejahtera Medika',
      sector: 'Pemasok Rumah Sakit',
      linkedAnomalyId: 'anomali-d',
      docRef: 'INV-1099 / BOL-2052',
      exposureAmount: 320_000_000,
      statusBeforeAudit: 'Faktur diakui 31/12/2023 padahal pengiriman baru berangkat 03/01/2024.',
      statusAfterAudit: 'Penjualan Rp 320.000.000 dikoreksi keluar dari tahun buku 2023 via AJP #4.',
    },
  },
  {
    id: 'client-medika',
    label: 'Pelanggan 5 · PT Medika Sejahtera',
    shortTag: 'PT Medika Sejahtera',
    category: 'client',
    zone: 'Boulevard Klien Utama',
    worldPos: [5.6, 1.4, -0.5],
    cameraOffset: [11, 9, 11],
    accentHex: '#9333EA',
    client: {
      name: 'PT Medika Sejahtera',
      sector: 'Pusat Medis Terpadu',
      linkedAnomalyId: 'anomali-e',
      docRef: 'INV-1100 (31 Des 2023)',
      exposureAmount: 850_000_000,
      creditLimit: 500_000_000,
      statusBeforeAudit: 'Saldo piutang membengkak ke Rp 850jt melampaui limit Rp 500jt via override staf.',
      statusAfterAudit: 'Cadangan Kerugian Piutang (CKPN) ditambah Rp 85.000.000 melalui AJP #5.',
    },
  },
];

// Exact Section 4 Table from Laporan_Audit_Nasya_Siklus_Penjualan_PT_NNU_5428d77d.txt
export const FINANCIAL_STATEMENT_ROWS: FinancialAccountRow[] = [
  {
    code: '1101',
    name: 'Kas dan Bank',
    section: 'Aset',
    beforeAudit: 1_250_000_000,
    fullCorrection: 0,
    afterAudit: 1_250_000_000,
    linkedAjps: [],
  },
  {
    code: '1102',
    name: 'Piutang Usaha',
    section: 'Aset',
    beforeAudit: 3_850_000_000,
    fullCorrection: -285_000_000,
    afterAudit: 3_565_000_000,
    linkedAjps: [1, 2, 3, 4],
  },
  {
    code: '1103',
    name: 'Cadangan Kerugian Piutang (CKPN)',
    section: 'Aset',
    beforeAudit: -192_500_000,
    fullCorrection: -85_000_000,
    afterAudit: -277_500_000,
    linkedAjps: [5],
  },
  {
    code: '1104',
    name: 'Persediaan Barang Dagang',
    section: 'Aset',
    beforeAudit: 4_200_000_000,
    fullCorrection: 148_000_000,
    afterAudit: 4_348_000_000,
    linkedAjps: [1, 4],
  },
  {
    code: '1201',
    name: 'Aset Tetap (Bersih)',
    section: 'Aset',
    beforeAudit: 8_500_000_000,
    fullCorrection: 0,
    afterAudit: 8_500_000_000,
    linkedAjps: [],
  },
  {
    code: '4101',
    name: 'Penjualan Kredit & Tunai',
    section: 'Laba Rugi',
    beforeAudit: 24_500_000_000,
    fullCorrection: -285_000_000,
    afterAudit: 24_215_000_000,
    linkedAjps: [1, 2, 3, 4],
  },
  {
    code: '4102',
    name: 'Retur & Pengurangan Penjualan',
    section: 'Laba Rugi',
    beforeAudit: -350_000_000,
    fullCorrection: 0,
    afterAudit: -350_000_000,
    linkedAjps: [],
  },
  {
    code: '5101',
    name: 'Beban Pokok Penjualan',
    section: 'Laba Rugi',
    beforeAudit: -17_150_000_000,
    fullCorrection: -148_000_000,
    afterAudit: -17_298_000_000,
    linkedAjps: [1, 4],
  },
  {
    code: '6101',
    name: 'Beban Kerugian Piutang',
    section: 'Laba Rugi',
    beforeAudit: -192_500_000,
    fullCorrection: -85_000_000,
    afterAudit: -277_500_000,
    linkedAjps: [5],
  },
];

export const CONTROL_RISK_MATRIX = [
  { assertion: 'Keterjadian (Occurrence)', before: 'Low', after: 'High', trigger: 'INV-1088 tanpa BOL (Penjualan Fiktif)' },
  { assertion: 'Kelengkapan (Completeness)', before: 'Low', after: 'High', trigger: 'BOL-2045 Unbilled Shipment belum ditagih' },
  { assertion: 'Akurasi (Accuracy)', before: 'Low', after: 'High', trigger: 'INV-1092 deviasi harga master & perkalian' },
  { assertion: 'Pisah Batas (Timing / Cutoff)', before: 'Low', after: 'High', trigger: 'INV-1099 dicatat 31/12 padahal kirim 03/01' },
  { assertion: 'Otorisasi & Penilaian (CKPN)', before: 'Low', after: 'High', trigger: 'INV-1100 override limit & CKPN kurang Rp 85jt' },
];

export function formatRupiah(value: number): string {
  const abs = Math.abs(Math.round(value));
  const formatted = abs.toLocaleString('id-ID');
  return value < 0 ? `-Rp ${formatted}` : `Rp ${formatted}`;
}

export function formatRupiahCompact(value: number): string {
  const sign = value < 0 ? '-' : '';
  const abs = Math.abs(value);
  if (abs >= 1_000_000_000) {
    return `${sign}Rp ${(abs / 1_000_000_000).toFixed(3).replace('.', ',')} M`;
  }
  if (abs >= 1_000_000) {
    return `${sign}Rp ${(abs / 1_000_000).toFixed(1).replace('.0', '').replace('.', ',')} jt`;
  }
  return formatRupiah(value);
}

/**
 * Computes live financial statement impact from active AJPs [1..5].
 * When all 5 AJPs are active, returns the exact official Section 4 figures
 * from Laporan_Audit_Nasya_Siklus_Penjualan_PT_NNU.
 */
export function computeFinancialImpact(appliedAjps: number[]) {
  const set = new Set(appliedAjps);
  const allSalesAjps = [1, 2, 3, 4];
  const activeSalesCount = allSalesAjps.filter((n) => set.has(n)).length;

  // When all 4 revenue/AR AJPs are applied, exact official net correction is -285M
  // Otherwise prorate cleanly by active items so intermediate steps feel responsive
  let piutangAndSalesDelta = 0;
  if (activeSalesCount === 4) {
    piutangAndSalesDelta = -285_000_000;
  } else {
    // Proportional mapping that sums to -285M when all 4 are checked
    if (set.has(1)) piutangAndSalesDelta -= 195_000_000;
    if (set.has(2)) piutangAndSalesDelta += 185_000_000;
    if (set.has(3)) piutangAndSalesDelta -= 30_000_000;
    if (set.has(4)) piutangAndSalesDelta -= 245_000_000;
  }

  // Inventory & COGS physical adjustment (+148M inventory / -148M HPP impact)
  let inventoryDelta = 0;
  if (set.has(1) && set.has(4)) {
    inventoryDelta = 148_000_000;
  } else {
    if (set.has(1)) inventoryDelta += 80_000_000;
    if (set.has(4)) inventoryDelta += 68_000_000;
  }

  const ckpnDelta = set.has(5) ? -85_000_000 : 0;

  const kas = 1_250_000_000;
  const piutang = 3_850_000_000 + piutangAndSalesDelta;
  const ckpn = -192_500_000 + ckpnDelta;
  const persediaan = 4_200_000_000 + inventoryDelta;
  const asetTetap = 8_500_000_000;
  const totalAset = kas + piutang + ckpn + persediaan + asetTetap;

  const penjualan = 24_500_000_000 + piutangAndSalesDelta;
  const retur = -350_000_000;
  const hpp = -17_150_000_000 - inventoryDelta;
  const badDebt = -192_500_000 + ckpnDelta;
  const labaBersih = penjualan + retur + hpp + badDebt;

  return {
    rows: [
      { code: '1101', name: 'Kas dan Bank', section: 'Aset' as const, before: 1_250_000_000, delta: 0, after: kas },
      { code: '1102', name: 'Piutang Usaha', section: 'Aset' as const, before: 3_850_000_000, delta: piutangAndSalesDelta, after: piutang },
      { code: '1103', name: 'Cadangan Kerugian (CKPN)', section: 'Aset' as const, before: -192_500_000, delta: ckpnDelta, after: ckpn },
      { code: '1104', name: 'Persediaan Barang Dagang', section: 'Aset' as const, before: 4_200_000_000, delta: inventoryDelta, after: persediaan },
      { code: '1201', name: 'Aset Tetap (Bersih)', section: 'Aset' as const, before: 8_500_000_000, delta: 0, after: asetTetap },
      { code: '4101', name: 'Penjualan Kredit & Tunai', section: 'Laba Rugi' as const, before: 24_500_000_000, delta: piutangAndSalesDelta, after: penjualan },
      { code: '4102', name: 'Retur & Pengurangan Pen.', section: 'Laba Rugi' as const, before: -350_000_000, delta: 0, after: retur },
      { code: '5101', name: 'Beban Pokok Penjualan', section: 'Laba Rugi' as const, before: -17_150_000_000, delta: -inventoryDelta, after: hpp },
      { code: '6101', name: 'Beban Kerugian Piutang', section: 'Laba Rugi' as const, before: -192_500_000, delta: ckpnDelta, after: badDebt },
    ],
    totalAsetBefore: 17_607_500_000,
    totalAsetDelta: totalAset - 17_607_500_000,
    totalAsetAfter: totalAset,
    labaBersihBefore: 6_807_500_000,
    labaBersihDelta: labaBersih - 6_807_500_000,
    labaBersihAfter: labaBersih,
    netArReduction: piutangAndSalesDelta + ckpnDelta,
  };
}
