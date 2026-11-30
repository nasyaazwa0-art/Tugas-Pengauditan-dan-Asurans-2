import { CameraPresetId } from './auditData';

export interface WalkthroughStep {
  id: string;
  stepNumber: number;
  phaseLabel: string;
  title: string;
  description: string;
  navigationTip: string;
  presetId?: CameraPresetId;
  focusItemId?: string;
  recommendedAjp?: number;
  highlightFact: string;
}

export const WALKTHROUGH_STEPS: WalkthroughStep[] = [
  {
    id: 'wt-nav',
    stepNumber: 1,
    phaseLabel: 'Panduan Navigasi Diorama',
    title: 'Selamat Datang di Diorama Audit 3D PT NNU',
    description:
      'Diorama isometrik ini memvisualisasikan seluruh Siklus Penjualan & Penagihan PT Nusantara Niaga Utama (2023) beserta pemeriksaan KAP Nasya & Rekan—mulai dari sistem ERP, gudang alat kesehatan, hingga penagihan & pencadangan piutang.',
    navigationTip:
      'Seret kanvas untuk memutar sudut pandang · Gulir tetikus untuk zoom · Klik gedung, truk, atau label untuk inspeksi detail.',
    presetId: 'overview',
    highlightFact: '5 Kelas Transaksi · 5 Anomali (A–E) · 5 Klien & Kontrol ITGC',
  },
  {
    id: 'wt-erp',
    stepNumber: 2,
    phaseLabel: 'Tahap 1 · Otorisasi & Kontrol ERP',
    title: 'Server ERP, Master Price List & Gerbang ITGC',
    description:
      'Setiap transaksi penjualan bermula di modul ERP. Auditor menemukan celah IT General Controls (ITGC): faktur dapat terbit tanpa input wajib Surat Jalan (BOL) dan staf dapat melakukan override batas kredit tanpa persetujuan Manajer Kredit.',
    navigationTip:
      'Perhatikan palang pintu ITGC merah yang terbuka dan 2 staf di ruang server/billing. Klik untuk melihat detail temuan ITGC.',
    focusItemId: 'ctrl-erp',
    highlightFact: 'Control Risk (Occurrence, Accuracy, Cutoff): Low → High',
  },
  {
    id: 'wt-billing',
    stepNumber: 3,
    phaseLabel: 'Tahap 2 · Penagihan & Akurasi Harga',
    title: 'Meja Billing & Anomali C (INV-1092 · Klinik Sehat Bugar)',
    description:
      'Pada meja penagihan, faktur INV-1092 (22 Des 2023) menagih Rp 2.100.000/unit—lebih tinggi dari Master Price List resmi Rp 1.800.000/unit disertai salah perkalian matematis, menimbulkan lebih tagih Rp 30.000.000.',
    navigationTip:
      'Lihat batang grafik jingga yang menjulang di atas meja billing. Aktifkan AJP #3 untuk melihat koreksinya secara langsung.',
    focusItemId: 'anomali-c',
    recommendedAjp: 3,
    highlightFact: 'Asersi Akurasi · Usulan AJP #3: Koreksi Rp 30.000.000',
  },
  {
    id: 'wt-credit',
    stepNumber: 4,
    phaseLabel: 'Tahap 3 · Otorisasi Kredit & Overlimit',
    title: 'Meja Kredit & Anomali E (INV-1100 · PT Medika Sejahtera)',
    description:
      'Transaksi Rp 500.000.000 lolos melalui staff override sehingga saldo piutang PT Medika Sejahtera membengkak menjadi Rp 850.000.000 (melampaui limit Rp 500.000.000) dan meningkatkan risiko piutang tak tertagih.',
    navigationTip:
      'Amati menara kolom ungu yang menembus cincin batas kredit emas di sebelah manajer kredit.',
    focusItemId: 'anomali-e',
    recommendedAjp: 5,
    highlightFact: 'Saldo Rp 850 jt (Limit Rp 500 jt) · Koreksi CKPN Rp 85.000.000',
  },
  {
    id: 'wt-warehouse',
    stepNumber: 5,
    phaseLabel: 'Tahap 4 · Gudang Alkes & Penjualan Fiktif',
    title: 'Gudang Syringe/Infuse Pump & Anomali A (INV-1088)',
    description:
      'Di Gudang Pusat (Akun 1104), operator dan forklift mengelola stok Syringe Pump & Infuse Pump. Tepat di Dermaga A, faktur INV-1088 (PT Farmasi Usaha) senilai Rp 450.000.000 diterbitkan tanpa truk dan tanpa Surat Jalan (BOL).',
    navigationTip:
      'Gunakan slider "Lapisan" di bilah bawah untuk mengangkat atap gudang dan melihat rak alat kesehatan di dalamnya.',
    focusItemId: 'anomali-a',
    recommendedAjp: 1,
    highlightFact: 'Asersi Keterjadian (Occurrence) · Penjualan Fiktif Rp 450.000.000',
  },
  {
    id: 'wt-cutoff',
    stepNumber: 6,
    phaseLabel: 'Tahap 5 · Pengiriman & Pisah Batas (Cutoff)',
    title: 'Anomali D (INV-1099 Cutoff) & Anomali B (BOL-2045 Unbilled)',
    description:
      'Di Gerbang Cutoff 31 Des 2023, truk PT Sejahtera Medika baru keluar gudang 03 Jan 2024 (BOL-2052) namun fakturnya dicatat 2023. Sementara di Dermaga Apotek Prima, paket BOL-2045 (Rp 185 jt) sudah dikirim namun belum difakturkan.',
    navigationTip:
      'Perhatikan laser merah 31 DES 2023 | 03 JAN 2024. Saat AJP #4 aktif, dokumen INV-1099 bergeser melintasi garis cutoff!',
    focusItemId: 'anomali-d',
    recommendedAjp: 4,
    highlightFact: 'Early Cutoff Rp 320 jt (AJP #4) & Unbilled Shipment Rp 185 jt (AJP #2)',
  },
  {
    id: 'wt-finance',
    stepNumber: 7,
    phaseLabel: 'Tahap 6 · Penagihan Kas, Retur, Write-off & CKPN',
    title: 'Brankas Kas (1101), Retur (4102) & Menara CKPN (1103)',
    description:
      'Alur berakhir di Zona Keuangan: Kasir mengelola pelunasan piutang & diskon (Rp 1,25 M), Inspektur Retur memverifikasi Credit Memo (Rp 350 jt), arsip Write-off menyimpan piutang macet, dan Menara CKPN menampung cadangan kerugian piutang.',
    navigationTip:
      'Aktifkan AJP #5 untuk melihat level cairan di Menara Kaca CKPN naik dari Rp 192,5 jt menjadi Rp 277,5 jt.',
    focusItemId: 'trx-ckpn',
    recommendedAjp: 5,
    highlightFact: 'CKPN Meningkat +Rp 85.000.000 → Saldo Akhir -Rp 277.500.000',
  },
  {
    id: 'wt-auditor',
    stepNumber: 8,
    phaseLabel: 'Tahap 7 · Kesimpulan & Opini KAP Nasya & Rekan',
    title: 'Pos Pemeriksaan KAP Nasya & Rekan (Audited vs Unaudited)',
    description:
      'Di pusat diorama, tim auditor KAP Nasya & Rekan merekap seluruh 5 AJP. Total koreksi menurunkan Piutang Usaha bersih Rp 370 jt, menaikkan Persediaan +Rp 148 jt, dan mengoreksi Laba Bersih dari Rp 6,807 M menjadi Rp 6,289 M.',
    navigationTip:
      'Buka tab "Laporan & 5 AJP" atau coba "Uji Auditor (5 Misi)" di bilah atas untuk menguji ketelitian audit Anda.',
    focusItemId: 'ctrl-auditor',
    highlightFact: 'Total Aset: Rp 17,385 M (-222 jt) · Laba Bersih: Rp 6,289 M (-518 jt)',
  },
];
