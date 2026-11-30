import { useEffect, useState } from 'react';
import { CheckCircle2, ClipboardCheck, FileText, Lock, Package, ShieldAlert, X } from 'lucide-react';
import { AUDIT_CASES, PRODUCTION_STEPS, ZONES } from '../data/factoryData';
import { AppMode, SkuItem, ZoneId } from '../types/factory';

interface InspectorDrawerProps {
  mode: AppMode;
  selectedZoneId: ZoneId | null;
  selectedAuditCaseId: string | null;
  skus: SkuItem[];
  resolvedAuditIds: string[];
  onClose: () => void;
  onSelectAuditCase: (id: string) => void;
  onResolveAuditCase: (id: string, isCorrect: boolean) => void;
}

const formatRp = (val: number) =>
  new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(val);

export default function InspectorDrawer({
  mode,
  selectedZoneId,
  selectedAuditCaseId,
  skus,
  resolvedAuditIds,
  onClose,
  onSelectAuditCase,
  onResolveAuditCase,
}: InspectorDrawerProps) {
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);

  useEffect(() => {
    setSelectedOptionId(null);
  }, [selectedAuditCaseId, selectedZoneId]);

  if (!selectedZoneId && !selectedAuditCaseId) return null;

  const auditCase = selectedAuditCaseId
    ? AUDIT_CASES.find((c) => c.id === selectedAuditCaseId) || null
    : null;
  const zone = auditCase
    ? ZONES[auditCase.zoneId]
    : selectedZoneId
      ? ZONES[selectedZoneId]
      : null;

  if (!zone) return null;

  const zoneSkus = skus.filter((s) => s.zoneId === zone.id);
  const zoneSteps = PRODUCTION_STEPS.filter((st) => st.zoneId === zone.id);
  const zoneAuditCases = AUDIT_CASES.filter((c) => c.zoneId === zone.id);
  const isAuditResolved = auditCase ? resolvedAuditIds.includes(auditCase.id) : false;
  const chosenOption = auditCase?.options.find((o) => o.id === selectedOptionId) || null;

  return (
    <aside className="fixed top-20 right-5 bottom-24 z-30 w-[min(430px,92vw)] bg-[#0f1620]/95 border border-slate-700/80 rounded-2xl flex flex-col overflow-hidden shadow-2xl">
      {/* Drawer Header */}
      <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-slate-800">
        <div>
          <p className="text-xs font-mono text-amber-400">
            {auditCase ? `${auditCase.code} · ${auditCase.category}` : `${zone.roleType} · ${zone.shortLabel}`}
          </p>
          <h3 className="text-base font-bold text-white leading-snug mt-0.5">
            {auditCase ? auditCase.title : zone.title}
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            {auditCase ? auditCase.targetLabel : zone.englishTitle}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
          aria-label="Tutup Panel"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5 text-sm">
        {auditCase ? (
          <>
            <div className="space-y-2">
              <p className="text-xs font-medium text-slate-400">Observasi Bukti Audit</p>
              <p className="text-slate-200 leading-relaxed text-xs">{auditCase.evidenceSummary}</p>
            </div>

            <div className="grid grid-cols-1 gap-2.5">
              <div className="p-3 rounded-xl bg-[#141d2b] border border-slate-700/70">
                <p className="text-[11px] font-mono text-sky-400 mb-1">CATATAN BUKU PERPETUAL / SOP</p>
                <p className="text-xs text-slate-200 leading-relaxed">{auditCase.bookRecord}</p>
              </div>
              <div className="p-3 rounded-xl bg-[#1f161b] border border-rose-500/40">
                <p className="text-[11px] font-mono text-rose-400 mb-1">TEMUAN FISIK DI LOKASI 3D</p>
                <p className="text-xs text-slate-200 leading-relaxed">{auditCase.physicalObservation}</p>
              </div>
            </div>

            <div className="space-y-2.5">
              <p className="text-xs font-semibold text-white">{auditCase.question}</p>
              <div className="space-y-2">
                {auditCase.options.map((opt) => {
                  const isPicked = selectedOptionId === opt.id;
                  let styleClass =
                    'bg-[#131b27] border-slate-700/80 text-slate-200 hover:border-slate-500';
                  if (isPicked) {
                    styleClass = opt.isCorrect
                      ? 'bg-emerald-950/70 border-emerald-500 text-emerald-100'
                      : 'bg-rose-950/70 border-rose-500 text-rose-100';
                  } else if (isAuditResolved && opt.isCorrect) {
                    styleClass = 'bg-emerald-950/40 border-emerald-600/70 text-emerald-200';
                  }
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setSelectedOptionId(opt.id);
                        onResolveAuditCase(auditCase.id, opt.isCorrect);
                      }}
                      className={`w-full text-left p-3 rounded-xl border text-xs leading-relaxed transition-colors cursor-pointer ${styleClass}`}
                    >
                      <span className="font-mono font-semibold mr-2">{opt.id.toUpperCase()}.</span>
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {(chosenOption || isAuditResolved) && (
              <div
                className={`p-3.5 rounded-xl border text-xs space-y-2 ${
                  chosenOption?.isCorrect || isAuditResolved
                    ? 'bg-emerald-950/50 border-emerald-500/60 text-emerald-100'
                    : 'bg-rose-950/50 border-rose-500/60 text-rose-100'
                }`}
              >
                <div className="flex items-center gap-2 font-semibold">
                  {chosenOption?.isCorrect || isAuditResolved ? (
                    <>
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                      <span>Prosedur Audit Terverifikasi</span>
                    </>
                  ) : (
                    <>
                      <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0" />
                      <span>Evaluasi Ulang Jawaban</span>
                    </>
                  )}
                </div>
                <p className="leading-relaxed">
                  {chosenOption
                    ? chosenOption.feedback
                    : auditCase.options.find((o) => o.isCorrect)?.feedback}
                </p>
                {(chosenOption?.isCorrect || isAuditResolved) && (
                  <div className="pt-2 border-t border-emerald-500/30 font-mono text-[11px] text-emerald-300">
                    {auditCase.correctJournal}
                  </div>
                )}
              </div>
            )}
          </>
        ) : (
          <>
            <p className="text-xs text-slate-300 leading-relaxed">{zone.description}</p>

            {/* Segregation of Duties & Access Control */}
            <div className="p-3.5 rounded-xl bg-[#131c29] border border-slate-700/70 space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-white">
                <Lock className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                <span>Pengendalian Akses &amp; Pemisahan Tugas</span>
              </div>
              <p className="text-xs text-sky-300 font-medium">{zone.authorizedRoleLabel}</p>
              <p className="text-xs text-slate-400 leading-relaxed">{zone.accessControl}</p>
            </div>

            {/* Active Audit Alert inside this Zone */}
            {mode === 'audit' && zoneAuditCases.length > 0 && (
              <div className="p-3.5 rounded-xl bg-rose-950/40 border border-rose-500/50 space-y-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-rose-300">
                  <ClipboardCheck className="w-4 h-4 shrink-0" />
                  <span>Titik Pemeriksaan Audit di Zona Ini</span>
                </div>
                {zoneAuditCases.map((ac) => {
                  const done = resolvedAuditIds.includes(ac.id);
                  return (
                    <button
                      key={ac.id}
                      type="button"
                      onClick={() => onSelectAuditCase(ac.id)}
                      className="w-full text-left px-3 py-2 rounded-lg bg-[#0f1620] hover:bg-slate-800 border border-slate-700 text-xs flex items-center justify-between gap-2 cursor-pointer transition-colors"
                    >
                      <span className="text-slate-100 truncate">
                        {ac.code}: {ac.title}
                      </span>
                      <span
                        className={`font-mono text-[11px] shrink-0 ${
                          done ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {done ? 'Selesai' : 'Audit'}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* SKU & Bin Card Stock Opname Table */}
            {zoneSkus.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-white">
                  <Package className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <span>Rak SKU &amp; Kartu Gantung (Bin Card)</span>
                </div>
                <div className="space-y-2">
                  {zoneSkus.map((item) => {
                    const diff = item.physicalQty - item.bookQty;
                    return (
                      <div
                        key={item.sku}
                        className="p-3 rounded-xl bg-[#131b27] border border-slate-700/70 space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-xs font-semibold text-amber-300">
                            {item.sku}
                          </span>
                          <span className="font-mono text-[11px] text-slate-400">{item.rackCode}</span>
                        </div>
                        <p className="text-xs text-slate-200">{item.name}</p>
                        <div className="grid grid-cols-3 gap-2 pt-1 border-t border-slate-800 text-[11px] font-mono tabular-nums">
                          <div>
                            <span className="text-slate-400 block">Buku</span>
                            <span className="text-white font-semibold">
                              {item.bookQty} {item.unit}
                            </span>
                          </div>
                          <div>
                            <span className="text-slate-400 block">Fisik 3D</span>
                            <span
                              className={`font-semibold ${
                                diff !== 0 ? 'text-rose-400' : 'text-emerald-400'
                              }`}
                            >
                              {item.physicalQty} {item.unit}
                            </span>
                          </div>
                          <div>
                            <span className="text-slate-400 block">Harga/Unit</span>
                            <span className="text-slate-200">{formatRp(item.unitCost)}</span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Machines / Physical Assets */}
            <div className="space-y-2">
              <p className="text-xs font-semibold text-white">Aset &amp; Fasilitas Zona</p>
              <ul className="space-y-1.5 text-xs text-slate-300">
                {zone.assets.map((asset) => (
                  <li key={asset} className="flex items-start gap-2">
                    <span className="text-amber-400 font-mono">-</span>
                    <span>{asset}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Required Authorization Documents */}
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-white">
                <FileText className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span>Dokumen Otorisasi &amp; Serah Terima</span>
              </div>
              <div className="space-y-1.5">
                {zone.requiredDocs.map((doc) => (
                  <div
                    key={doc}
                    className="px-3 py-2 rounded-lg bg-[#131b27] border border-slate-800 text-xs text-slate-200"
                  >
                    {doc}
                  </div>
                ))}
              </div>
              {zoneSteps.length > 0 && (
                <div className="pt-1 text-[11px] font-mono text-slate-400">
                  Jurnal Standar: {zoneSteps[0].journalDebit} / {zoneSteps[0].journalCredit}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </aside>
  );
}
