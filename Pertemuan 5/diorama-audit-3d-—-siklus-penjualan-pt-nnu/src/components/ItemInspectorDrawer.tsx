import { X, CheckCircle2, AlertTriangle, ArrowRight, FileText, ShieldAlert } from 'lucide-react';
import { DIORAMA_ITEMS, DioramaItem, formatRupiah } from '../data/auditData';

interface ItemInspectorDrawerProps {
  item: DioramaItem | null;
  appliedAjps: number[];
  onToggleAjp: (ajpNumber: number) => void;
  onSelectItem: (id: string) => void;
  onClose: () => void;
}

export function ItemInspectorDrawer({
  item,
  appliedAjps,
  onToggleAjp,
  onSelectItem,
  onClose,
}: ItemInspectorDrawerProps) {
  if (!item) return null;

  const ajpApplied = item.anomaly ? appliedAjps.includes(item.anomaly.ajpNumber) : false;

  return (
    <aside
      aria-label="Detail inspeksi objek diorama"
      className="fixed top-20 right-4 z-20 w-[360px] max-w-[calc(100vw-2rem)] max-h-[calc(100vh-11rem)] bg-[#ffffff]/96 border border-slate-900/12 rounded-xl shadow-lg flex flex-col overflow-hidden"
    >
      {/* Header */}
      <div className="px-4 py-3 border-b border-slate-200 flex items-start justify-between gap-3">
        <div>
          <div className="text-[11px] text-slate-500 flex items-center gap-1.5">
            <span>{item.zone}</span>
            <span aria-hidden="true">·</span>
            <span>{item.shortTag}</span>
          </div>
          <h2 className="font-display text-sm font-bold text-slate-900 mt-0.5 leading-snug">
            {item.label}
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup panel inspeksi"
          className="p-1 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Body */}
      <div className="p-4 overflow-y-auto diorama-scroll space-y-4 text-xs text-slate-700 leading-relaxed">
        {/* ANOMALY DETAIL */}
        {item.anomaly && (
          <>
            <div className="flex items-center justify-between bg-slate-50 border border-slate-200 rounded-lg p-3">
              <div>
                <div className="text-[11px] text-slate-500">Dokumen &amp; Pelanggan</div>
                <div className="font-mono-num font-semibold text-slate-900 mt-0.5">
                  {item.anomaly.docNumber} · {item.anomaly.customer}
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5">{item.anomaly.date}</div>
              </div>
              <div className="text-right">
                <div className="text-[11px] text-slate-500">Nilai Temuan</div>
                <div className="font-mono-num font-bold text-rose-700 mt-0.5">
                  {formatRupiah(item.anomaly.amount)}
                </div>
              </div>
            </div>

            <div>
              <div className="font-semibold text-slate-900 mb-1 flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                <span>Asersi Terlanggar: {item.anomaly.assertion}</span>
              </div>
              <p className="text-slate-600">{item.anomaly.summary}</p>
            </div>

            <div className="space-y-2 border-t border-slate-200 pt-3">
              <div>
                <div className="font-semibold text-slate-900">Pengujian Pengendalian (TOC)</div>
                <p className="text-slate-600 mt-0.5">{item.anomaly.toc}</p>
              </div>
              <div>
                <div className="font-semibold text-slate-900">Pengujian Substantif (STOT)</div>
                <p className="text-slate-600 mt-0.5">{item.anomaly.stot}</p>
              </div>
            </div>

            <div className="border-t border-slate-200 pt-3">
              <div className="font-semibold text-slate-900 mb-2">{item.anomaly.ajpTitle}</div>
              <div className="bg-slate-900 text-slate-100 rounded-lg p-3 font-mono-num text-[11px] space-y-1.5">
                {item.anomaly.journalLines.map((line, i) => (
                  <div
                    key={i}
                    className={`flex items-center justify-between gap-2 ${
                      line.side === 'Cr' ? 'pl-4 text-slate-300' : 'text-white font-semibold'
                    }`}
                  >
                    <span>
                      ({line.side}) {line.account}
                    </span>
                    <span>{formatRupiah(line.amount)}</span>
                  </div>
                ))}
              </div>
              <p className="text-[11px] text-slate-500 mt-2">{item.anomaly.impactNote}</p>
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => onToggleAjp(item.anomaly!.ajpNumber)}
                className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg font-medium text-xs transition-colors cursor-pointer ${
                  ajpApplied
                    ? 'bg-emerald-700 text-white hover:bg-emerald-800'
                    : 'bg-slate-900 text-white hover:bg-slate-800'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>
                  {ajpApplied
                    ? `AJP #${item.anomaly.ajpNumber} Aktif (Batalkan)`
                    : `Terapkan AJP #${item.anomaly.ajpNumber} ke Diorama`}
                </span>
              </button>
              <button
                type="button"
                onClick={() => onSelectItem(item.anomaly!.customerNodeId)}
                className="py-2 px-3 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 text-xs font-medium cursor-pointer flex items-center gap-1"
                title="Lihat Gedung Pelanggan"
              >
                <span>Klien</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </>
        )}

        {/* TRANSACTION CLASS DETAIL */}
        {item.transaction && (
          <>
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
              <div className="text-[11px] text-slate-500">Akun Terkait · Kelas #{item.transaction.index}</div>
              <div className="font-mono-num font-semibold text-slate-900 mt-0.5">
                {item.transaction.accountCode} — {item.transaction.accountName}
              </div>
            </div>
            <p className="text-slate-700">{item.transaction.description}</p>
            <div>
              <div className="font-semibold text-slate-900 mb-1.5">Pengendalian Kunci (Internal Control)</div>
              <ul className="space-y-1 text-slate-600 list-disc pl-4">
                {item.transaction.keyControls.map((c, idx) => (
                  <li key={idx}>{c}</li>
                ))}
              </ul>
            </div>
            <div>
              <div className="font-semibold text-slate-900 mb-1.5">Prosedur Audit Substantif (STOT)</div>
              <ul className="space-y-1 text-slate-600 list-disc pl-4">
                {item.transaction.substantiveTests.map((t, idx) => (
                  <li key={idx}>{t}</li>
                ))}
              </ul>
            </div>
            {item.id === 'trx-ckpn' && (
              <button
                type="button"
                onClick={() => onToggleAjp(5)}
                className={`w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg font-medium text-xs cursor-pointer ${
                  appliedAjps.includes(5)
                    ? 'bg-emerald-700 text-white'
                    : 'bg-slate-900 text-white hover:bg-slate-800'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>
                  {appliedAjps.includes(5)
                    ? 'AJP #5 CKPN +Rp 85jt Aktif'
                    : 'Simulasikan Koreksi CKPN (AJP #5)'}
                </span>
              </button>
            )}
          </>
        )}

        {/* CLIENT DETAIL */}
        {item.client && (
          <>
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 space-y-1">
              <div className="text-[11px] text-slate-500">{item.client.sector}</div>
              <div className="font-semibold text-slate-900">{item.client.name}</div>
              <div className="font-mono-num text-[11px] text-slate-600">
                Referensi Dokumen: {item.client.docRef}
              </div>
              <div className="font-mono-num font-bold text-slate-900 pt-1">
                Eksposur: {formatRupiah(item.client.exposureAmount)}
                {item.client.creditLimit && (
                  <span className="text-rose-700 ml-2">(Limit: {formatRupiah(item.client.creditLimit)})</span>
                )}
              </div>
            </div>

            <div>
              <div className="font-semibold text-slate-900">Kondisi Sebelum Audit (Unaudited)</div>
              <p className="text-slate-600 mt-0.5">{item.client.statusBeforeAudit}</p>
            </div>
            <div>
              <div className="font-semibold text-slate-900">Dampak Setelah Audit (Audited)</div>
              <p className="text-slate-600 mt-0.5">{item.client.statusAfterAudit}</p>
            </div>

            <button
              type="button"
              onClick={() => onSelectItem(item.client!.linkedAnomalyId)}
              className="w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-slate-900 text-white hover:bg-slate-800 font-medium text-xs cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Buka Temuan Anomali Terkait</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </>
        )}

        {/* CONTROL / INFRASTRUCTURE DETAIL */}
        {item.control && (
          <>
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
              <div className="text-[11px] text-slate-500">{item.control.frameworkRef}</div>
              <div className="font-semibold text-slate-900 mt-0.5">{item.control.systemName}</div>
              <div className="mt-2 flex items-center gap-2 text-[11px] font-mono-num">
                <span className="text-slate-600">Control Risk:</span>
                <span className="font-semibold text-emerald-700">{item.control.riskBefore}</span>
                <ArrowRight className="w-3 h-3 text-slate-400" />
                <span className="font-semibold text-rose-700">{item.control.riskAfter}</span>
              </div>
            </div>
            <div>
              <div className="font-semibold text-slate-900 flex items-center gap-1.5">
                <ShieldAlert className="w-3.5 h-3.5 text-rose-600" />
                <span>Temuan Evaluasi Pengendalian</span>
              </div>
              <p className="text-slate-600 mt-1">{item.control.finding}</p>
            </div>
            <div>
              <div className="font-semibold text-slate-900">Rekomendasi KAP Nasya &amp; Rekan</div>
              <p className="text-slate-600 mt-1">{item.control.recommendation}</p>
            </div>
          </>
        )}

        {/* Quick Jump to Other Items */}
        <div className="pt-2 border-t border-slate-200">
          <div className="text-[11px] text-slate-500 mb-1.5">Navigasi Cepat Item Terkait</div>
          <div className="flex flex-wrap gap-1.5">
            {DIORAMA_ITEMS.filter((x) => x.category === 'anomaly').map((anom) => (
              <button
                key={anom.id}
                type="button"
                onClick={() => onSelectItem(anom.id)}
                className={`px-2 py-1 text-[11px] font-mono-num rounded border cursor-pointer transition-colors ${
                  anom.id === item.id
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                Anomali {anom.anomaly?.code}
              </button>
            ))}
          </div>
        </div>
      </div>
    </aside>
  );
}
