import { X, CheckSquare, Square, ArrowRight } from 'lucide-react';
import {
  AUDIT_METADATA,
  CONTROL_RISK_MATRIX,
  DIORAMA_ITEMS,
  computeFinancialImpact,
  formatRupiah,
} from '../data/auditData';

interface FinancialReportModalProps {
  mode: 'financials' | 'conclusions';
  appliedAjps: number[];
  onToggleAjp: (ajpNum: number) => void;
  onApplyAll: () => void;
  onResetAll: () => void;
  onFocusItem: (itemId: string) => void;
  onClose: () => void;
}

export function FinancialReportModal({
  mode,
  appliedAjps,
  onToggleAjp,
  onApplyAll,
  onResetAll,
  onFocusItem,
  onClose,
}: FinancialReportModalProps) {
  const impact = computeFinancialImpact(appliedAjps);
  const anomalies = DIORAMA_ITEMS.filter((i) => i.anomaly);
  const transactions = DIORAMA_ITEMS.filter((i) => i.transaction);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Kertas Kerja Laporan Audit PT NNU"
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-slate-900/45"
    >
      <div className="w-full max-w-5xl max-h-[88vh] bg-[#ffffff] border border-slate-200 rounded-xl shadow-xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <div className="text-xs text-slate-500">
              {AUDIT_METADATA.auditor} · {AUDIT_METADATA.reportDate}
            </div>
            <h2 className="font-display text-lg font-bold text-slate-900 mt-0.5">
              {mode === 'financials'
                ? 'Rekapitulasi 5 AJP & Dampak Laporan Keuangan (Audited vs Unaudited)'
                : 'Kesimpulan, Pengendalian ITGC & Strategi Audit PT NNU'}
            </h2>
          </div>

          <div className="flex items-center gap-2">
            {mode === 'financials' && (
              <>
                <button
                  type="button"
                  onClick={onResetAll}
                  className="px-3 py-1.5 text-xs font-medium rounded-md border border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
                >
                  Reset Unaudited
                </button>
                <button
                  type="button"
                  onClick={onApplyAll}
                  className="px-3 py-1.5 text-xs font-medium rounded-md bg-teal-700 text-white hover:bg-teal-800 cursor-pointer whitespace-nowrap"
                >
                  Terapkan Semua 5 AJP
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup jendela laporan"
              className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto diorama-scroll space-y-8 text-sm text-slate-700">
          {mode === 'financials' ? (
            <>
              {/* Section 3: 5 Jurnal Penyesuaian Audit (AJP) */}
              <section>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-display text-base font-bold text-slate-900">
                    1. Rekapitulasi Jurnal Penyesuaian Audit (AJP) — Desember 2023
                  </h3>
                  <span className="text-xs text-slate-500 font-mono-num">
                    {appliedAjps.length}/5 AJP diterapkan ke Diorama 3D
                  </span>
                </div>

                <div className="border border-slate-200 rounded-lg overflow-hidden">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                      <tr>
                        <th className="py-2.5 px-3 font-semibold w-10">Aktif</th>
                        <th className="py-2.5 px-3 font-semibold">Dokumen &amp; Akun</th>
                        <th className="py-2.5 px-3 font-semibold text-right">Debet (Rp)</th>
                        <th className="py-2.5 px-3 font-semibold text-right">Kredit (Rp)</th>
                        <th className="py-2.5 px-3 font-semibold text-right w-24">3D</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {anomalies.map((item) => {
                        const a = item.anomaly!;
                        const active = appliedAjps.includes(a.ajpNumber);
                        return (
                          <tr key={item.id} className={active ? 'bg-teal-50/40' : 'bg-white'}>
                            <td className="py-2.5 px-3 align-top">
                              <button
                                type="button"
                                onClick={() => onToggleAjp(a.ajpNumber)}
                                className="text-slate-700 hover:text-teal-700 cursor-pointer"
                                aria-label={`Toggle AJP ${a.ajpNumber}`}
                              >
                                {active ? (
                                  <CheckSquare className="w-4 h-4 text-teal-700" />
                                ) : (
                                  <Square className="w-4 h-4 text-slate-400" />
                                )}
                              </button>
                            </td>
                            <td className="py-2.5 px-3">
                              <div className="font-semibold text-slate-900">
                                {a.ajpNumber}. {a.ajpTitle} ({a.customer})
                              </div>
                              <div className="mt-1 space-y-0.5 text-slate-600 font-mono-num">
                                <div>(Dr) {a.journalLines[0].account}</div>
                                <div className="pl-4">(Cr) {a.journalLines[1].account}</div>
                              </div>
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono-num align-top font-semibold text-slate-900">
                              <div>{formatRupiah(a.journalLines[0].amount)}</div>
                              <div className="text-slate-400">—</div>
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono-num align-top font-semibold text-slate-900">
                              <div className="text-slate-400">—</div>
                              <div>{formatRupiah(a.journalLines[1].amount)}</div>
                            </td>
                            <td className="py-2.5 px-3 text-right align-top">
                              <button
                                type="button"
                                onClick={() => {
                                  onFocusItem(item.id);
                                  onClose();
                                }}
                                className="inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-200 text-slate-700 hover:bg-slate-100 cursor-pointer"
                              >
                                <span>Lihat</span>
                                <ArrowRight className="w-3 h-3" />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </section>

              {/* Section 4: Impact Laba Rugi & Posisi Keuangan */}
              <section>
                <h3 className="font-display text-base font-bold text-slate-900 mb-3">
                  2. Dampak Laporan Posisi Keuangan &amp; Laba Rugi (Audited vs Unaudited 2023)
                </h3>

                <div className="border border-slate-200 rounded-lg overflow-hidden">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                      <tr>
                        <th className="py-2.5 px-3 font-semibold w-16">Kode</th>
                        <th className="py-2.5 px-3 font-semibold">Nama Akun</th>
                        <th className="py-2.5 px-3 font-semibold text-right">Sebelum Audit (Rp)</th>
                        <th className="py-2.5 px-3 font-semibold text-right">Koreksi Audit (Rp)</th>
                        <th className="py-2.5 px-3 font-semibold text-right">Setelah Audit (Rp)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 font-mono-num">
                      {impact.rows
                        .filter((r) => r.section === 'Aset')
                        .map((row) => (
                          <tr key={row.code} className="hover:bg-slate-50/70">
                            <td className="py-2 px-3 text-slate-500">{row.code}</td>
                            <td className="py-2 px-3 font-sans font-medium text-slate-900">{row.name}</td>
                            <td className="py-2 px-3 text-right text-slate-700">{formatRupiah(row.before)}</td>
                            <td
                              className={`py-2 px-3 text-right font-semibold ${
                                row.delta < 0
                                  ? 'text-rose-700'
                                  : row.delta > 0
                                    ? 'text-emerald-700'
                                    : 'text-slate-400'
                              }`}
                            >
                              {row.delta === 0 ? '0' : `${row.delta > 0 ? '+' : ''}${formatRupiah(row.delta)}`}
                            </td>
                            <td className="py-2 px-3 text-right font-semibold text-slate-900">
                              {formatRupiah(row.after)}
                            </td>
                          </tr>
                        ))}
                      <tr className="bg-slate-100 font-bold text-slate-900">
                        <td className="py-2.5 px-3" />
                        <td className="py-2.5 px-3 font-sans">TOTAL ASET</td>
                        <td className="py-2.5 px-3 text-right">{formatRupiah(impact.totalAsetBefore)}</td>
                        <td className="py-2.5 px-3 text-right text-rose-700">
                          {impact.totalAsetDelta === 0 ? '0' : formatRupiah(impact.totalAsetDelta)}
                        </td>
                        <td className="py-2.5 px-3 text-right">{formatRupiah(impact.totalAsetAfter)}</td>
                      </tr>

                      {impact.rows
                        .filter((r) => r.section === 'Laba Rugi')
                        .map((row) => (
                          <tr key={row.code} className="hover:bg-slate-50/70">
                            <td className="py-2 px-3 text-slate-500">{row.code}</td>
                            <td className="py-2 px-3 font-sans font-medium text-slate-900">{row.name}</td>
                            <td className="py-2 px-3 text-right text-slate-700">{formatRupiah(row.before)}</td>
                            <td
                              className={`py-2 px-3 text-right font-semibold ${
                                row.delta < 0
                                  ? 'text-rose-700'
                                  : row.delta > 0
                                    ? 'text-emerald-700'
                                    : 'text-slate-400'
                              }`}
                            >
                              {row.delta === 0 ? '0' : `${row.delta > 0 ? '+' : ''}${formatRupiah(row.delta)}`}
                            </td>
                            <td className="py-2 px-3 text-right font-semibold text-slate-900">
                              {formatRupiah(row.after)}
                            </td>
                          </tr>
                        ))}
                      <tr className="bg-teal-50 font-bold text-slate-900">
                        <td className="py-2.5 px-3" />
                        <td className="py-2.5 px-3 font-sans">LABA BERSIH OPERASIONAL</td>
                        <td className="py-2.5 px-3 text-right">{formatRupiah(impact.labaBersihBefore)}</td>
                        <td className="py-2.5 px-3 text-right text-rose-700">
                          {impact.labaBersihDelta === 0 ? '0' : formatRupiah(impact.labaBersihDelta)}
                        </td>
                        <td className="py-2.5 px-3 text-right text-teal-800">
                          {formatRupiah(impact.labaBersihAfter)}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </section>
            </>
          ) : (
            <>
              {/* Section 1 & 5: 5 Kelas Transaksi + Control Risk Matrix + Kesimpulan */}
              <section>
                <h3 className="font-display text-base font-bold text-slate-900 mb-3">
                  1. Lima Kelas Transaksi Utama Siklus Penjualan &amp; Penagihan
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {transactions.map((t) => (
                    <div
                      key={t.id}
                      className="border border-slate-200 rounded-lg p-3.5 flex flex-col justify-between gap-2 bg-slate-50/50"
                    >
                      <div>
                        <div className="text-[11px] font-mono-num text-slate-500">
                          Kelas {t.transaction!.index} · Akun {t.transaction!.accountCode}
                        </div>
                        <div className="font-semibold text-slate-900 mt-0.5">{t.transaction!.title}</div>
                        <p className="text-xs text-slate-600 mt-1">{t.transaction!.description}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          onFocusItem(t.id);
                          onClose();
                        }}
                        className="self-start inline-flex items-center gap-1 text-xs font-medium text-teal-700 hover:text-teal-900 cursor-pointer"
                      >
                        <span>Sorot di Diorama 3D</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </section>

              <section>
                <h3 className="font-display text-base font-bold text-slate-900 mb-3">
                  2. Penilaian Control Risk (Arens Bab 16) &amp; Kelemahan ITGC ERP
                </h3>
                <div className="border border-slate-200 rounded-lg overflow-hidden">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                      <tr>
                        <th className="py-2.5 px-3 font-semibold">Asersi Manajemen</th>
                        <th className="py-2.5 px-3 font-semibold">CR Awal</th>
                        <th className="py-2.5 px-3 font-semibold">CR Revisi</th>
                        <th className="py-2.5 px-3 font-semibold">Pemicu Temuan Audit</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {CONTROL_RISK_MATRIX.map((row, idx) => (
                        <tr key={idx}>
                          <td className="py-2.5 px-3 font-medium text-slate-900">{row.assertion}</td>
                          <td className="py-2.5 px-3 font-mono-num text-emerald-700 font-semibold">{row.before}</td>
                          <td className="py-2.5 px-3 font-mono-num text-rose-700 font-semibold">{row.after}</td>
                          <td className="py-2.5 px-3 text-slate-600">{row.trigger}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="border border-slate-200 rounded-lg p-4 bg-slate-50/60">
                  <h4 className="font-display text-xs font-bold text-slate-900 mb-1.5">
                    1. Kelemahan Pengendalian Internal (ITGC)
                  </h4>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Kelemahan signifikan pada IT General Controls ERP PT NNU, khususnya tidak adanya validasi
                    mandatory Bill of Lading (BOL) sebelum faktur terbit dan lemahnya pemblokiran otomatis limit kredit.
                  </p>
                </div>

                <div className="border border-slate-200 rounded-lg p-4 bg-slate-50/60">
                  <h4 className="font-display text-xs font-bold text-slate-900 mb-1.5">
                    2. Strategi Audit Saldo Akhir (Bab 16 Arens)
                  </h4>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Control Risk (Occurrence, Accuracy, Cutoff) dinaikkan dari Low ke High. Dilakukan perluasan
                    konfirmasi piutang usaha per 31/12/2023 serta Sales Cutoff Test 5 hari sebelum &amp; sesudah tutup buku.
                  </p>
                </div>

                <div className="border border-slate-200 rounded-lg p-4 bg-slate-50/60">
                  <h4 className="font-display text-xs font-bold text-slate-900 mb-1.5">
                    3. Opini Dampak Laporan Keuangan
                  </h4>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Koreksi audit menurunkan Piutang Usaha bersih sebesar Rp 370.000.000 (Piutang -Rp 285jt dan CKPN
                    -Rp 85jt) serta menurunkan Laba Bersih Operasional sebesar Rp 518.000.000 (menjadi Rp 6.289.500.000).
                  </p>
                </div>
              </section>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
