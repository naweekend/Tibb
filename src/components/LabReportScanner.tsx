import React, { useEffect, useState } from 'react';
import { ChevronDown, ClipboardList, FileText, ShieldCheck, Sparkles } from 'lucide-react';
import { AppLocale, I18N } from '../data/trilingual';
import { StoredLabRecord } from '../db/encryptedVault';
import { PatientProfile, sanitizePlainText } from '../engine/triageEngine';
import { ExtractedBiomarkers, extractBiomarkers } from '../utils/healthMath';

export type { ExtractedBiomarkers };
export { extractBiomarkers };

interface LabReportScannerProps {
  locale: AppLocale;
  profiles: PatientProfile[];
  savedLabs: StoredLabRecord[];
  onSaveLab: (record: StoredLabRecord) => Promise<void>;
}

type RangeFlag = 'LOW' | 'NORMAL' | 'HIGH' | null;

function evaluateMarkerRange(valueStr: string, min: number, max: number): RangeFlag {
  const num = Number(valueStr.replace(/,/g, '').trim());
  if (!valueStr.trim() || !Number.isFinite(num) || num <= 0) return null;
  if (num < min) return 'LOW';
  if (num > max) return 'HIGH';
  return 'NORMAL';
}

function RangeStatusLabel({ flag, isUrdu }: { flag: RangeFlag; isUrdu: boolean }) {
  if (!flag) return null;
  if (flag === 'NORMAL') {
    return (
      <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
        {isUrdu ? 'نارمل' : 'Normal'}
      </span>
    );
  }
  if (flag === 'LOW') {
    return (
      <span className="text-[11px] font-semibold text-amber-700 dark:text-amber-300">
        {isUrdu ? 'کم (Low)' : 'Low'}
      </span>
    );
  }
  return (
    <span className="text-[11px] font-semibold text-[#D92D45]">
      {isUrdu ? 'زیادہ (High)' : 'High'}
    </span>
  );
}

export const LabReportScanner: React.FC<LabReportScannerProps> = ({
  locale,
  profiles,
  savedLabs,
  onSaveLab,
}) => {
  const s = I18N[locale];
  const isUrdu = locale === 'ur';

  const [patientId, setPatientId] = useState(profiles[0]?.id ?? '');
  useEffect(() => {
    if (profiles[0]?.id) setPatientId(profiles[0].id);
  }, [profiles[0]?.id]);

  const [pasteOpen, setPasteOpen] = useState(false);
  const [rawText, setRawText] = useState('');
  const [parseNotice, setParseNotice] = useState('');

  const [hemoglobin, setHemoglobin] = useState('');
  const [wbc, setWbc] = useState('');
  const [platelets, setPlatelets] = useState('');
  const [fastingGlucose, setFastingGlucose] = useState('');
  const [hba1c, setHba1c] = useState('');
  const [creatinine, setCreatinine] = useState('');
  const [cholesterol, setCholesterol] = useState('');
  const [altSgpt, setAltSgpt] = useState('');
  const [savedNotice, setSavedNotice] = useState('');

  const handleExtractFromPaste = () => {
    const clean = sanitizePlainText(rawText);
    if (!clean.trim()) return;
    const parsed = extractBiomarkers(clean);
    if (parsed.hb) setHemoglobin(parsed.hb);
    if (parsed.wbc) setWbc(parsed.wbc);
    if (parsed.plt) setPlatelets(parsed.plt);
    if (parsed.fbs) setFastingGlucose(parsed.fbs);
    if (parsed.hba1c) setHba1c(parsed.hba1c);
    if (parsed.creatinine) setCreatinine(parsed.creatinine);
    if (parsed.cholesterol) setCholesterol(parsed.cholesterol);
    if (parsed.altSgpt) setAltSgpt(parsed.altSgpt);

    const foundCount = Object.values(parsed).filter(Boolean).length;
    setParseNotice(
      foundCount > 0
        ? isUrdu
          ? `${foundCount} لیب نمبرز خودکار طور پر خانوں میں بھر دیے گئے۔`
          : `Auto-filled ${foundCount} lab markers from text.`
        : isUrdu
          ? 'معیاری لیب نمبرز واضح نہیں ملے — براہِ کرم نیچے خانوں میں خود لکھیں۔'
          : 'No standard marker labels matched — enter values directly below.'
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const record: StoredLabRecord = {
      id: `lab_${crypto.randomUUID().slice(0, 10)}`,
      patientId: patientId || profiles[0]?.id || 'default',
      scannedAtIso: new Date().toISOString(),
      hemoglobin: hemoglobin.trim() || undefined,
      wbc: wbc.trim() || undefined,
      platelets: platelets.trim() || undefined,
      fastingGlucose: fastingGlucose.trim() || undefined,
      hba1c: hba1c.trim() || undefined,
      creatinine: creatinine.trim() || undefined,
      cholesterol: cholesterol.trim() || undefined,
      altSgpt: altSgpt.trim() || undefined,
      sourceFileType: 'MANUAL',
      excerpt: sanitizePlainText(rawText).slice(0, 320),
    };
    await onSaveLab(record);
    setSavedNotice(isUrdu ? 'لیب رپورٹ والٹ میں محفوظ ہو گئی۔' : 'Lab panel saved encrypted to your vault.');
    setTimeout(() => setSavedNotice(''), 3000);
  };

  const activeProfile = profiles.find((p) => p.id === patientId) ?? profiles[0];
  const hbMin = activeProfile?.sex === 'F' ? 12.0 : 13.0;
  const hbMax = activeProfile?.sex === 'F' ? 15.5 : 17.5;

  const markerFields = [
    {
      label: 'Hemoglobin (g/dL)',
      hint: `${hbMin}–${hbMax}`,
      value: hemoglobin,
      setValue: setHemoglobin,
      placeholder: '13.2',
      flag: evaluateMarkerRange(hemoglobin, hbMin, hbMax),
    },
    {
      label: 'WBC / TLC (/uL)',
      hint: '4000–11000',
      value: wbc,
      setValue: setWbc,
      placeholder: '7400',
      flag: evaluateMarkerRange(wbc, 4000, 11000),
    },
    {
      label: 'Platelets (/uL)',
      hint: '150k–450k',
      value: platelets,
      setValue: setPlatelets,
      placeholder: '210000',
      flag: evaluateMarkerRange(platelets, 150000, 450000),
    },
    {
      label: 'Blood Sugar (mg/dL)',
      hint: '70–140',
      value: fastingGlucose,
      setValue: setFastingGlucose,
      placeholder: '98',
      flag: evaluateMarkerRange(fastingGlucose, 70, 140),
    },
    {
      label: 'HbA1c (%)',
      hint: '4.0–5.6%',
      value: hba1c,
      setValue: setHba1c,
      placeholder: '5.5',
      flag: evaluateMarkerRange(hba1c, 4.0, 5.6),
    },
    {
      label: 'Creatinine (mg/dL)',
      hint: '0.6–1.3',
      value: creatinine,
      setValue: setCreatinine,
      placeholder: '0.9',
      flag: evaluateMarkerRange(creatinine, 0.6, 1.3),
    },
    {
      label: 'Total Cholesterol',
      hint: '< 200 mg/dL',
      value: cholesterol,
      setValue: setCholesterol,
      placeholder: '175',
      flag: evaluateMarkerRange(cholesterol, 100, 200),
    },
    {
      label: 'ALT / SGPT (U/L)',
      hint: '7–45 U/L',
      value: altSgpt,
      setValue: setAltSgpt,
      placeholder: '28',
      flag: evaluateMarkerRange(altSgpt, 7, 45),
    },
  ];

  return (
    <div dir={isUrdu ? 'rtl' : 'ltr'} className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      <div className="lg:col-span-7 glass-panel rounded-3xl p-5 sm:p-6 space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 className={`font-display text-2xl font-medium ${isUrdu ? 'font-urdu text-2xl' : ''}`}>
              {s.labsTitle}
            </h1>
            <p className={`text-xs text-[var(--muted)] mt-1 ${isUrdu ? 'font-urdu urdu-safe text-sm' : ''}`}>
              {s.labsSubtitle}
            </p>
          </div>
          <ClipboardList className="h-6 w-6 text-[var(--accent)] shrink-0" />
        </div>

        {/* Collapsible Offline Paste Extractor */}
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)] overflow-hidden">
          <button
            type="button"
            aria-expanded={pasteOpen}
            onClick={() => setPasteOpen((prev) => !prev)}
            className="w-full min-h-[46px] px-4 flex items-center justify-between gap-2 text-xs font-semibold text-[var(--ink)]"
          >
            <span className="inline-flex items-center gap-2">
              <Sparkles className="h-3.5 w-3.5 text-[var(--accent)]" />
              {s.labsUploadLabel}
            </span>
            <ChevronDown className={`h-4 w-4 text-[var(--muted)] transition-transform ${pasteOpen ? 'rotate-180' : ''}`} />
          </button>

          {pasteOpen && (
            <div className="px-4 pb-4 space-y-2.5 border-t border-[var(--border)] pt-3">
              <textarea
                rows={4}
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
                placeholder={
                  isUrdu
                    ? 'لیب رپورٹ کا ٹیکسٹ یہاں پیسٹ کریں (مثلاً Hemoglobin: 13.4, Platelets: 210000, HbA1c: 5.8)'
                    : 'Paste text copied from a lab PDF/SMS (e.g. Hemoglobin: 13.4 g/dL, Platelets: 210,000, HbA1c: 5.8%)'
                }
                className="w-full rounded-xl ui-input p-3 font-mono-tabular text-xs bg-[var(--surface)]"
              />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={handleExtractFromPaste}
                  className="min-h-[40px] px-4 rounded-full azure-pill-active text-xs font-semibold tactile-press"
                >
                  {isUrdu ? 'نمبرز خودکار نکالیں' : 'Auto-Extract Markers'}
                </button>
                {parseNotice && <span className="text-xs text-[var(--accent)] font-medium">{parseNotice}</span>}
              </div>
            </div>
          )}
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          {profiles.length > 0 && (
            <div>
              <label className="block text-xs font-semibold text-[var(--muted)] mb-1">
                {isUrdu ? 'مریض' : 'Profile'}
              </label>
              <select
                value={patientId || profiles[0]?.id}
                onChange={(e) => setPatientId(e.target.value)}
                className="w-full min-h-[44px] ui-input px-3 text-sm"
              >
                {profiles.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {markerFields.map((field) => (
              <div key={field.label} className="rounded-2xl bg-[var(--surface-muted)]/60 border border-[var(--border)] p-3">
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <label className="text-xs font-semibold text-[var(--ink)]">{field.label}</label>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-mono-tabular text-[var(--muted)]">{field.hint}</span>
                    <RangeStatusLabel flag={field.flag} isUrdu={isUrdu} />
                  </div>
                </div>
                <input
                  type="text"
                  maxLength={24}
                  value={field.value}
                  onChange={(e) => field.setValue(e.target.value)}
                  placeholder={field.placeholder}
                  className="w-full min-h-[42px] ui-input px-3 font-mono-tabular text-sm bg-[var(--surface)]"
                />
              </div>
            ))}
          </div>

          <button
            type="submit"
            className="min-h-[46px] px-6 rounded-full azure-pill-active text-sm font-semibold inline-flex items-center gap-2 tactile-press"
          >
            <ShieldCheck className="h-4 w-4" /> {s.labsSaveBtn}
          </button>

          {savedNotice && <p className="text-xs font-semibold text-[var(--accent)]">{savedNotice}</p>}
        </form>
      </div>

      <div className="lg:col-span-5 glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
        <h2 className="font-display text-lg font-medium">{s.labsHistoryTitle}</h2>
        {savedLabs.length === 0 ? (
          <p className="text-xs text-[var(--muted)]">{s.labsEmptyText}</p>
        ) : (
          <div className="space-y-3">
            {savedLabs.map((lab) => (
              <div key={lab.id} className="border-b border-[var(--border)] pb-3 last:border-0 last:pb-0">
                <div className="flex items-center justify-between text-xs text-[var(--muted)]">
                  <span className="inline-flex items-center gap-1 font-medium text-[var(--ink)]">
                    <FileText className="h-3.5 w-3.5 text-[var(--accent)]" /> Lab Panel
                  </span>
                  <span className="font-mono-tabular">{lab.scannedAtIso.slice(0, 10)}</span>
                </div>
                <div className="mt-2 grid grid-cols-2 gap-1.5 text-xs font-mono-tabular">
                  <div>Hb: {lab.hemoglobin ?? '--'}</div>
                  <div>WBC: {lab.wbc ?? '--'}</div>
                  <div>PLT: {lab.platelets ?? '--'}</div>
                  <div>Sugar: {lab.fastingGlucose ?? '--'}</div>
                  {lab.hba1c && <div>HbA1c: {lab.hba1c}%</div>}
                  {lab.creatinine && <div>Creat: {lab.creatinine}</div>}
                  {lab.cholesterol && <div>Chol: {lab.cholesterol}</div>}
                  {lab.altSgpt && <div>ALT: {lab.altSgpt}</div>}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
