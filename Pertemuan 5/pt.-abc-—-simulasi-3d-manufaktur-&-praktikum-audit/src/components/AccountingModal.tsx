import { useEffect, useState } from 'react';
import { BookOpen, CheckCircle2, ClipboardCheck, RotateCcw, X } from 'lucide-react';
import { AUDIT_CASES, PRODUCTION_STEPS } from '../data/factoryData';
import { CostingMethod, JournalEntry } from '../types/factory';

interface AccountingModalProps {
  isOpen: boolean;
  initialTab?: 'ledger' | 'kkp';
  costingMethod: CostingMethod;
  activeStep: number;
  journals: JournalEntry[];
  resolvedAuditIds: string[];
  onClose: () => void;
  onSelectAuditCase: (id: string) => void;
  onRestartAudit: () => void;
}

const formatRp = (val: number) =>
  new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(val);

export default function AccountingModal({
  isOpen,
  initialTab = 'ledger',
  costingMethod,
  activeStep,
  journals,
  resolvedAuditIds,
  onClose,
  onSelectAuditCase,
  onRestartAudit,
}: AccountingModalProps) {
  const [tab, setTab] = useState<'ledger' | 'kkp'>(initialTab);

  useEffect(() => {
    if (isOpen) {
      setTab(initialTab);
    }
  }, [isOpen, initialTab]);

  if (!isOpen) return null;

  const totalWipCost = PRODUCTION_STEPS.slice(0, activeStep + 1).reduce((sum, s) => {
    // Accumulate material + labor/overhead stages without double counting transfers
    if (s.id === 0 || s.id === 1 || s.id === 4) return sum + s.amount;
    if (s.id === 3) return sum + 3750000; // Incremental assembly labor/overhead + springs
    return sum;
  }, 0);

  const allAuditDone = resolvedAuditIds.length === AUDIT_CASES.length;

  return (
    <div className="fixed inset-0 z-40 bg-black/75 flex items-center justify-center p-4">
      <div className="w-full max-w-4xl max-h-[86vh] bg-[#0f1620] border border-slate-700 rounded-2xl flex flex-col overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <BookOpen className="w-5 h-5 text-amber-400 shrink-0" />
            <div>
              <h2 className="text-base font-bold text-white">
                Sistem Akuntansi Perpetual &amp; Kertas Kerja Audit PT. ABC
              </h2>
              <p className="text-xs text-slate-400">
                Metode Biaya: {costingMethod === 'job-order' ? 'Job Order Costing (Pesanan #JO-2026-01)' : 'Process Costing (Produksi Massal Per Departemen)'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Sub-Navigation Tabs */}
        <div className="flex items-center gap-2 px-6 pt-3 border-b border-slate-800 bg-[#0b1017]">
          <button
            type="button"
            onClick={() => setTab('ledger')}
            className={`px-4 py-2 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
              tab === 'ledger'
                ? 'border-amber-400 text-amber-300'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            Jurnal Akuntansi Perpetual ({journals.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('kkp')}
            className={`px-4 py-2 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
              tab === 'kkp'
                ? 'border-emerald-400 text-emerald-300'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            Kertas Kerja Pemeriksaan / KKP ({resolvedAuditIds.length}/{AUDIT_CASES.length})
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {tab === 'ledger' ? (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-4 rounded-xl bg-[#131c29] border border-slate-800">
                  <p className="text-xs text-slate-400">Batch Aktif</p>
                  <p className="text-sm font-mono font-bold text-white mt-1">
                    {costingMethod === 'job-order' ? 'JO-2026-01 (5 Sofa Jati)' : 'BATCH-MASS-NOV26'}
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-[#131c29] border border-slate-800">
                  <p className="text-xs text-slate-400">Tahap Departemen</p>
                  <p className="text-sm font-mono font-bold text-amber-400 mt-1 tabular-nums">
                    {activeStep + 1} / {PRODUCTION_STEPS.length} Selesai
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-[#131c29] border border-slate-800">
                  <p className="text-xs text-slate-400">Akumulasi Biaya Produksi (COGM)</p>
                  <p className="text-sm font-mono font-bold text-emerald-400 mt-1 tabular-nums">
                    {formatRp(totalWipCost)}
                  </p>
                </div>
              </div>

              {journals.length === 0 ? (
                <div className="p-8 text-center rounded-xl border border-slate-800 bg-[#0b1017] text-xs text-slate-400">
                  Belum ada jurnal yang diposting. Jalankan simulasi produksi untuk mencatat pergerakan persediaan secara perpetual.
                </div>
              ) : (
                <div className="border border-slate-800 rounded-xl overflow-hidden">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-[#131c29] text-slate-400 border-b border-slate-800">
                        <th className="py-2.5 px-4 font-medium">Dokumen Ref</th>
                        <th className="py-2.5 px-4 font-medium">Akun Debit &amp; Kredit (Perpetual)</th>
                        <th className="py-2.5 px-4 font-medium text-right">Nominal (IDR)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/80">
                      {journals.map((j) => (
                        <tr key={j.id} className="hover:bg-slate-800/30">
                          <td className="py-3 px-4 align-top font-mono text-amber-300 whitespace-nowrap">
                            {j.refDoc}
                          </td>
                          <td className="py-3 px-4 space-y-1">
                            <p className="text-white font-medium">Dr. {j.debitAccount}</p>
                            <p className="text-slate-400 pl-4">Cr. {j.creditAccount}</p>
                            <p className="text-[11px] text-slate-500">{j.description}</p>
                          </td>
                          <td className="py-3 px-4 align-top text-right font-mono tabular-nums text-emerald-300 whitespace-nowrap">
                            {formatRp(j.amount)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          ) : (
            <div className="space-y-4">
              {allAuditDone && (
                <div className="p-4 rounded-xl bg-emerald-950/60 border border-emerald-500/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                    <div>
                      <h3 className="text-sm font-bold text-white">
                        Praktikum Audit PT. ABC Selesai (5/5 Temuan Terverifikasi)
                      </h3>
                      <p className="text-xs text-emerald-200 mt-0.5">
                        Seluruh titik pengendalian internal (Stock Opname, MRF, SoD Gudang WIP, QC Pass, &amp; Cut-Off Surat Jalan) telah didokumentasikan.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onRestartAudit}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Ulangi Praktikum</span>
                  </button>
                </div>
              )}

              <div className="space-y-2.5">
                {AUDIT_CASES.map((ac) => {
                  const done = resolvedAuditIds.includes(ac.id);
                  return (
                    <div
                      key={ac.id}
                      className="p-4 rounded-xl bg-[#131c29] border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 text-xs">
                          <span className="font-mono font-semibold text-amber-400">{ac.code}</span>
                          <span aria-hidden="true" className="text-slate-600">·</span>
                          <span className="text-slate-400">{ac.category}</span>
                          <span aria-hidden="true" className="text-slate-600">·</span>
                          <span className={done ? 'text-emerald-400 font-medium' : 'text-rose-400 font-medium'}>
                            {done ? 'Terverifikasi' : 'Belum Diinspeksi'}
                          </span>
                        </div>
                        <p className="text-sm font-semibold text-white">{ac.title}</p>
                        {done && (
                          <p className="text-xs font-mono text-emerald-300 pt-1">{ac.correctJournal}</p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onSelectAuditCase(ac.id);
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <ClipboardCheck className="w-3.5 h-3.5" />
                        <span>{done ? 'Lihat Bukti' : 'Inspeksi 3D'}</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
