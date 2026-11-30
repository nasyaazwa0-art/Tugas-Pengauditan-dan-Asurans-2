import { CameraPresetId } from './auditData';

export interface CinematicTourStage {
  id: string;
  stageNum: number;
  phase: string;
  title: string;
  detail: string;
  narrationText: string;
  docBadge: string;
  durationMs: number;
  presetId?: CameraPresetId;
  focusItemId?: string;
  zoom: number;
  azimuthDeg?: number;
  explode?: number;
  applyAjpOnMidpoint?: number;
  ajpActionLabel?: string;
}

export const CINEMATIC_TOUR_STAGES: CinematicTourStage[] = [
  {
    id: 'tour-overview',
    stageNum: 1,
    phase: 'Pembukaan Kampus PT NNU',
    title: 'Peta Utuh Siklus Penjualan & Penagihan 2023',
    detail:
      'Memantau keseluruhan 4 zona operasional PT Nusantara Niaga Utama bersama 11 personel dan tim auditor KAP Nasya & Rekan sebelum penyesuaian (Status Unaudited: Laba Bersih Rp 6,807 M).',
    narrationText:
      'Halo, selamat datang di tur audit siklus penjualan P-T Nusantara Niaga Utama bersama K-A-P Nasya dan Rekan. Di tampilan awal ini, kita melihat keempat zona operasional masih berstatus unaudited, dengan laba bersih tercatat sebesar enam koma delapan miliar rupiah.',
    docBadge: 'UNAUDITED · 4 ZONA',
    durationMs: 7000,
    presetId: 'overview',
    zoom: 1.05,
    explode: 0,
  },
  {
    id: 'tour-erp',
    stageNum: 2,
    phase: 'Tahap 1 · Sistem ERP & ITGC',
    title: 'Server ERP & Celah Pengendalian Kredit (ITGC)',
    detail:
      'Zoom menuju ruang server ERP. Terlihat palang gerbang ITGC merah dalam posisi terbuka karena lemahnya validasi mandatory BOL dan celah staff override atas limit kredit.',
    narrationText:
      'Kita masuk ke tahap pertama, memeriksa ruang server E-R-P dan kontrol I-T-G-C. Perhatikan palang pengaman merah yang masih terbuka. Hal ini terjadi karena sistem belum mewajibkan lampiran surat jalan dan masih memberi celah staff override terhadap batas kredit.',
    docBadge: 'ITGC · ARENS BAB 14–16',
    durationMs: 7500,
    focusItemId: 'ctrl-erp',
    zoom: 2.45,
    azimuthDeg: 38,
    explode: 0,
  },
  {
    id: 'tour-billing',
    stageNum: 3,
    phase: 'Tahap 2 · Penagihan & Akurasi Harga',
    title: 'Anomali C (INV-1092) · Lebih Tagih Klinik Sehat Bugar',
    detail:
      'Staf billing menagih Rp 2.100.000/unit (master resmi Rp 1.800.000/unit) disertai salah perkalian. Simulasi AJP #3 langsung menurunkan batang selisih harga Rp 30.000.000.',
    narrationText:
      'Berlanjut ke meja penagihan, tim menemukan Anomali C pada faktur seribu sembilan puluh dua untuk Klinik Sehat Bugar. Harga satuan ditagih lebih tinggi dari master resmi dan terjadi salah perkalian. Melalui jurnal penyesuaian ketiga, kelebihan catat tiga puluh juta rupiah langsung dikoreksi.',
    docBadge: 'INV-1092 · RP 30 JT',
    durationMs: 8000,
    focusItemId: 'anomali-c',
    zoom: 2.65,
    azimuthDeg: 48,
    explode: 0,
    applyAjpOnMidpoint: 3,
    ajpActionLabel: 'Menerapkan AJP #3: Koreksi Overstatement Harga Rp 30 jt',
  },
  {
    id: 'tour-credit',
    stageNum: 4,
    phase: 'Tahap 3 · Otorisasi Kredit Overlimit',
    title: 'Anomali E (INV-1100) · Saldo Membengkak Rp 850 Juta',
    detail:
      'Di meja Manajer Kredit, menara kolom ungu menembus cincin batas kredit Rp 500 juta akibat transaksi override staf untuk PT Medika Sejahtera.',
    narrationText:
      'Di meja Manajer Kredit terlihat Anomali E pada faktur seribu seratus. Menara saldo piutang P-T Medika Sejahtera menembus cincin batas kredit lima ratus juta, membengkak hingga delapan ratus lima puluh juta rupiah akibat pelanggaran otorisasi.',
    docBadge: 'INV-1100 · OVERLIMIT 850M',
    durationMs: 7800,
    focusItemId: 'anomali-e',
    zoom: 2.55,
    azimuthDeg: 52,
    explode: 0,
  },
  {
    id: 'tour-warehouse',
    stageNum: 5,
    phase: 'Tahap 4 · Gudang Alkes (Akun 1104)',
    title: 'Inspeksi Dalam Gudang Syringe Pump & Infuse Pump',
    detail:
      'Atap gudang terangkat otomatis memperlihatkan operator berhelm kuning, forklift bergerak, 24 karton alat kesehatan, serta unit Syringe Pump & Infuse Pump.',
    narrationText:
      'Sekarang kita mengintip ke dalam gudang alat kesehatan pada akun sebelas nol empat. Atap terangkat memperlihatkan operator berhelm kuning, pergerakan forklift, dua puluh empat karton persediaan, serta unit Syringe Pump dan Infuse Pump.',
    docBadge: 'AKUN 1104 · SYRINGE & INFUSE',
    durationMs: 7500,
    focusItemId: 'ctrl-warehouse',
    zoom: 2.15,
    azimuthDeg: 34,
    explode: 0.78,
  },
  {
    id: 'tour-fiktif',
    stageNum: 6,
    phase: 'Tahap 5 · Uji Keterjadian (Occurrence)',
    title: 'Anomali A (INV-1088) · Eliminasi Penjualan Fiktif',
    detail:
      'Dermaga A kosong tanpa truk maupun Surat Jalan (BOL) namun menerbitkan faktur Rp 450 juta ke PT Farmasi Usaha. AJP #1 mengeliminasi penjualan fiktif ini secara penuh.',
    narrationText:
      'Pada uji keterjadian di Dermaga A, ditemukan Anomali A, yaitu faktur seribu delapan puluh delapan senilai empat ratus lima puluh juta rupiah yang terbit tanpa adanya truk pengiriman maupun surat jalan. Jurnal penyesuaian kesatu langsung mengeliminasi penjualan fiktif ini beserta beban pokoknya.',
    docBadge: 'INV-1088 · RP 450 JT',
    durationMs: 8200,
    focusItemId: 'anomali-a',
    zoom: 2.65,
    azimuthDeg: 42,
    explode: 0,
    applyAjpOnMidpoint: 1,
    ajpActionLabel: 'Menerapkan AJP #1: Eliminasi Penjualan Fiktif Rp 450 jt',
  },
  {
    id: 'tour-unbilled',
    stageNum: 7,
    phase: 'Tahap 6 · Uji Kelengkapan (Completeness)',
    title: 'Anomali B (BOL-2045) · Unbilled Shipment Apotek Prima',
    detail:
      'Truk pengiriman, kurir, dan apoteker menerima unit Syringe/Infuse Pump di Apotek Prima senilai Rp 185 juta namun belum difakturkan. AJP #2 menerbitkan pengakuan piutang.',
    narrationText:
      'Selanjutnya pada uji kelengkapan di Apotek Prima, barang dengan surat jalan dua nol empat lima sudah diterima langsung oleh apoteker, tetapi belum dibuatkan faktur. Jurnal penyesuaian kedua segera mencatat piutang dan pendapatan sebesar seratus delapan puluh lima juta rupiah.',
    docBadge: 'BOL-2045 · RP 185 JT',
    durationMs: 8200,
    focusItemId: 'anomali-b',
    zoom: 2.55,
    azimuthDeg: 40,
    explode: 0,
    applyAjpOnMidpoint: 2,
    ajpActionLabel: 'Menerapkan AJP #2: Pencatatan Unbilled Shipment Rp 185 jt',
  },
  {
    id: 'tour-cutoff',
    stageNum: 8,
    phase: 'Tahap 7 · Uji Pisah Batas (Sales Cutoff)',
    title: 'Anomali D (INV-1099) · Gerbang Cutoff 31 Des 2023',
    detail:
      'Checker BOL memeriksa truk PT Sejahtera Medika yang baru keluar 03 Jan 2024 (BOL-2052). Saat AJP #4 aktif, laser cutoff berubah hijau & dokumen bergeser ke tahun 2024.',
    narrationText:
      'Kita beralih ke gerbang pisah batas tanggal tiga puluh satu Desember untuk memeriksa Anomali D. Truk pengiriman bernilai tiga ratus dua puluh juta rupiah baru keluar gudang pada tiga Januari dua ribu dua puluh empat. Jurnal penyesuaian keempat menggeser pengakuan penjualan ini ke periode berikutnya.',
    docBadge: 'INV-1099 · RP 320 JT',
    durationMs: 8500,
    focusItemId: 'anomali-d',
    zoom: 2.45,
    azimuthDeg: 55,
    explode: 0,
    applyAjpOnMidpoint: 4,
    ajpActionLabel: 'Menerapkan AJP #4: Koreksi Pisah Batas Rp 320 jt',
  },
  {
    id: 'tour-ckpn',
    stageNum: 9,
    phase: 'Tahap 8 · Kas, Retur & Cadangan CKPN',
    title: 'Menara CKPN (1103) · Penguatan Cadangan +Rp 85 Juta',
    detail:
      'Di zona keuangan bersama Kasir Brankas & Inspektur Retur, AJP #5 menaikkan cadangan CKPN dari Rp 192,5 jt ke Rp 277,5 jt sekaligus menutup gerbang kontrol kredit ITGC.',
    narrationText:
      'Kini kita tiba di zona keuangan bersama kasir, inspektur retur, dan menara cadangan kerugian penurunan nilai. Jurnal penyesuaian kelima menambah cadangan sebesar delapan puluh lima juta rupiah guna menutup risiko piutang macet sekaligus mengunci kembali gerbang kontrol kredit.',
    docBadge: 'CKPN · +RP 85 JT',
    durationMs: 8200,
    focusItemId: 'trx-ckpn',
    zoom: 2.55,
    azimuthDeg: 42,
    explode: 0,
    applyAjpOnMidpoint: 5,
    ajpActionLabel: 'Menerapkan AJP #5: Penyesuaian CKPN +Rp 85 jt & Kunci ITGC',
  },
  {
    id: 'tour-auditor',
    stageNum: 10,
    phase: 'Tahap 9 · Finalisasi Opini Audited',
    title: 'Pos KAP Nasya & Rekan · Total Dampak Laporan Keuangan',
    detail:
      'Tim auditor memverifikasi saldo akhir Audited: Total Aset menjadi Rp 17.385.500.000 (-Rp 222 jt) dan Laba Bersih Operasional terkoreksi menjadi Rp 6.289.500.000 (-Rp 518 jt).',
    narrationText:
      'Akhirnya, seluruh lima jurnal penyesuaian telah diterapkan di pos K-A-P Nasya dan Rekan. Total aset audited kini menjadi tujuh belas koma tiga delapan miliar rupiah, dan laba bersih terkoreksi wajar menjadi enam koma dua delapan miliar rupiah. Simulasi proses audit selesai.',
    docBadge: 'AUDITED · 5/5 AJP SELESAI',
    durationMs: 8500,
    focusItemId: 'ctrl-auditor',
    zoom: 2.4,
    azimuthDeg: 45,
    explode: 0,
  },
];
