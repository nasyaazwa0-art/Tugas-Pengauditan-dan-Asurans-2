import { CheckCircle2, Target, Compass, Trophy, XCircle } from 'lucide-react';
import { DIORAMA_ITEMS } from '../data/auditData';

interface AuditChallengePanelProps {
  selectedItemId: string | null;
  verifiedAnomalies: string[];
  feedbackMsg: { text: string; type: 'error' | 'success' } | null;
  onFocusItem: (id: string) => void;
  onSubmitAssertion: (anomalyId: string, chosenCode: string) => void;
  onExitChallenge: () => void;
}

const ASSERTION_OPTIONS = [
  { code: 'OCC', label: 'Occurrence (Keterjadian / Fiktif)' },
  { code: 'CMP', label: 'Completeness (Kelengkapan / Unbilled)' },
  { code: 'ACC', label: 'Accuracy (Akurasi Harga & Hitung)' },
  { code: 'CUT', label: 'Cutoff (Pisah Batas Periode)' },
  { code: 'VAL', label: 'Authorization & Valuation (Overlimit & CKPN)' },
];

const EXPECTED_ASSERTION: Record<string, string> = {
  'anomali-a': 'OCC',
  'anomali-b': 'CMP',
  'anomali-c': 'ACC',
  'anomali-d': 'CUT',
  'anomali-e': 'VAL',
};

export { EXPECTED_ASSERTION };

export function AuditChallengePanel({
  selectedItemId,
  verifiedAnomalies,
  feedbackMsg,
  onFocusItem,
  onSubmitAssertion,
  onExitChallenge,
}: AuditChallengePanelProps) {
  const anomalies = DIORAMA_ITEMS.filter((i) => i.category === 'anomaly');
  const activeAnom = anomalies.find((a) => a.id === selectedItemId) ?? null;
  const allCleared = verifiedAnomalies.length === anomalies.length;

  return (
    <aside className="fixed top-20 left-4 z-20 w-[340px] max-w-[calc(100vw-2rem)] bg-[#ffffff]/96 border border-slate-900/12 rounded-xl shadow-lg p-4 space-y-3">
      <div className="flex items-start justify-between gap-2 border-b border-slate-200 pb-2.5">
        <div>
          <div className="text-[11px] font-medium text-teal-700 flex items-center gap-1.5">
            <Target className="w-3.5 h-3.5" />
            <span>Mode Uji Auditor · KAP Nasya &amp; Rekan</span>
          </div>
          <h3 className="font-display text-sm font-bold text-slate-900 mt-0.5">
            Verifikasi 5 Anomali Siklus Penjualan
          </h3>
        </div>
        <span className="font-mono-num text-xs font-bold text-slate-900">
          {verifiedAnomalies.length}/5
        </span>
      </div>

      {allCleared ? (
        <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-3.5 space-y-2 text-xs">
          <div className="flex items-center gap-2 font-bold text-emerald-900">
            <Trophy className="w-4 h-4 text-emerald-700" />
            <span>Seluruh 5 Anomali Terverifikasi!</span>
          </div>
          <p className="text-emerald-800 leading-relaxed">
            Seluruh AJP #1–#5 telah disetujui. Diorama 3D kini menampilkan posisi Audited PT NNU dengan
            Laba Bersih Rp 6.289.500.000.
          </p>
          <button
            type="button"
            onClick={onExitChallenge}
            className="w-full py-2 px-3 rounded-md bg-emerald-700 text-white font-medium hover:bg-emerald-800 cursor-pointer"
          >
            Kembali ke Eksplorasi Bebas
          </button>
        </div>
      ) : (
        <>
          <p className="text-xs text-slate-600 leading-relaxed">
            Klik salah satu titik Anomali (A–E) di diorama 3D atau pilih misi di bawah, lalu tentukan asersi yang
            dilanggar untuk mengaktifkan AJP-nya.
          </p>

          {/* 5 Mission Buttons */}
          <div className="grid grid-cols-5 gap-1.5">
            {anomalies.map((anom) => {
              const code = anom.anomaly!.code;
              const done = verifiedAnomalies.includes(anom.id);
              const active = anom.id === selectedItemId;
              return (
                <button
                  key={anom.id}
                  type="button"
                  onClick={() => onFocusItem(anom.id)}
                  className={`py-1.5 rounded-md text-xs font-mono-num font-bold border transition-colors cursor-pointer ${
                    done
                      ? 'bg-emerald-700 text-white border-emerald-700'
                      : active
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {code}
                </button>
              );
            })}
          </div>

          {activeAnom ? (
            <div className="border-t border-slate-200 pt-3 space-y-2.5">
              <div>
                <div className="font-mono-num text-[11px] text-slate-500">
                  {activeAnom.anomaly!.docNumber} · {activeAnom.anomaly!.customer}
                </div>
                <div className="font-semibold text-xs text-slate-900 mt-0.5">
                  {activeAnom.anomaly!.summary}
                </div>
              </div>

              {verifiedAnomalies.includes(activeAnom.id) ? (
                <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-md p-2.5">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>Anomali {activeAnom.anomaly!.code} sudah diverifikasi &amp; AJP aktif.</span>
                </div>
              ) : (
                <div className="space-y-1.5">
                  <div className="text-[11px] font-semibold text-slate-700">
                    Pilih Asersi yang Terlanggar:
                  </div>
                  {ASSERTION_OPTIONS.map((opt) => (
                    <button
                      key={opt.code}
                      type="button"
                      onClick={() => onSubmitAssertion(activeAnom.id, opt.code)}
                      className="w-full text-left px-2.5 py-1.5 text-xs rounded-md border border-slate-200 bg-white hover:bg-slate-50 hover:border-slate-400 text-slate-800 transition-colors cursor-pointer"
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-2 text-xs text-slate-500 bg-slate-50 border border-slate-200 rounded-md p-2.5">
              <Compass className="w-4 h-4 shrink-0 text-slate-400" />
              <span>Pilih Anomali A–E di atas atau klik objek di diorama 3D.</span>
            </div>
          )}

          {feedbackMsg && (
            <div
              className={`flex items-center gap-2 text-xs rounded-md p-2.5 border ${
                feedbackMsg.type === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-rose-50 border-rose-200 text-rose-800'
              }`}
            >
              {feedbackMsg.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <XCircle className="w-4 h-4 shrink-0" />
              )}
              <span>{feedbackMsg.text}</span>
            </div>
          )}
        </>
      )}
    </aside>
  );
}
