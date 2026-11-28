import React, { useMemo, useState } from 'react';
import {
  Activity,
  ChevronDown,
  Download,
  Edit3,
  FileText,
  Plus,
  Printer,
  Trash2,
  Utensils,
} from 'lucide-react';
import { AppLocale, I18N } from '../data/trilingual';
import type { StoredEpisode, StoredLabRecord, StoredMedicineAlarm } from '../db/encryptedVault';
import type { ExtendedPatientProfile, SavedPersonReport, SavedReportKind } from '../types/clinical';
import { formatHeightDisplay, formatTime12h, formatWeightDisplay } from '../utils/healthMath';

interface PersonRecordsVaultProps {
  locale: AppLocale;
  person: ExtendedPatientProfile;
  reports: SavedPersonReport[];
  episodes: StoredEpisode[];
  labs: StoredLabRecord[];
  alarms: StoredMedicineAlarm[];
  onEditPerson: () => void;
  onDeletePerson?: () => Promise<void>;
  onSaveReport: (report: SavedPersonReport) => Promise<void>;
}

const KIND_LABELS: Record<SavedReportKind, string> = {
  LAB_PANEL: 'Lab Panel',
  PRESCRIPTION: 'Medication Note',
  MEAL_LOG: 'Meal Log',
  VITALS_LOG: 'Vitals Note',
  EXERCISE_LOG: 'Workout / Walk',
  REFERRAL_SLIP: 'Referral Slip',
  MEAL_PHOTO: 'Meal Log',
  REPORT_PHOTO: 'Report Note',
};

export const PersonRecordsVault: React.FC<PersonRecordsVaultProps> = ({
  locale,
  person,
  reports,
  episodes,
  labs,
  alarms,
  onEditPerson,
  onDeletePerson,
  onSaveReport,
}) => {
  const s = I18N[locale];
  const isUrdu = locale === 'ur';
  const unit = person.preferredUnitSystem ?? 'METRIC';

  const personReports = useMemo(
    () => reports.filter((r) => r.personId === person.id).sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso)),
    [reports, person.id]
  );
  const personEpisodes = useMemo(
    () => episodes.filter((e) => e.patientId === person.id).sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso)),
    [episodes, person.id]
  );
  const personLabs = useMemo(
    () => labs.filter((l) => l.patientId === person.id).sort((a, b) => b.scannedAtIso.localeCompare(a.scannedAtIso)),
    [labs, person.id]
  );
  const personAlarms = useMemo(() => alarms.filter((a) => a.patientId === person.id), [alarms, person.id]);

  const [quickLogOpen, setQuickLogOpen] = useState(false);
  const [logKind, setLogKind] = useState<SavedReportKind>('MEAL_LOG');
  const [logTitle, setLogTitle] = useState('');
  const [logNotes, setLogNotes] = useState('');
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [deletingProfile, setDeletingProfile] = useState(false);

  const handleAddQuickLog = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!logTitle.trim() && !logNotes.trim()) return;
    await onSaveReport({
      id: `rep_${crypto.randomUUID().slice(0, 10)}`,
      personId: person.id,
      kind: logKind,
      title: logTitle.trim() || (logKind === 'EXERCISE_LOG' ? 'Activity / Walk' : 'Daily Health Note'),
      notes: logNotes.trim(),
      createdAtIso: new Date().toISOString(),
    });
    setLogTitle('');
    setLogNotes('');
    setQuickLogOpen(false);
  };

  const handleDownloadTextSummary = () => {
    const lines = [
      `TIBB (طب) — PATIENT HEALTH SUMMARY`,
      `Generated: ${new Date().toISOString().slice(0, 16).replace('T', ' ')}`,
      `Name: ${person.name} (${person.relationship})`,
      `Age: ${person.ageMonths < 24 ? `${person.ageMonths} months` : `${Math.round(person.ageMonths / 12)} years`} | Height: ${formatHeightDisplay(person.heightCm, unit)} | Weight: ${formatWeightDisplay(person.weightKg, unit)} | Sex: ${person.sex} | Blood Group: ${person.bloodGroup}`,
      `Chronic Conditions: ${person.chronicConditions.join(', ') || 'None'}`,
      `Recent Surgery: ${person.recentSurgery ? person.surgeryNote || 'Yes' : 'No'} | Menstruating: ${person.isMenstruating ? 'Yes' : 'No'} | Pregnant/Lactating: ${person.isPregnantOrLactating ? 'Yes' : 'No'}`,
      `Medications: ${person.currentMedications || person.dailyMedicinesNote || 'None'}`,
      `Cuisine Preference: ${person.cuisinePreference ?? 'BOTH'} | Allergies: ${person.allergies.join(', ') || 'None'}`,
      `ICE Contact: ${person.emergencyContact || 'None'}`,
      ``,
      `RECENT TRIAGE EPISODES (${personEpisodes.length}):`,
      ...personEpisodes.slice(0, 10).map(
        (ep) => `- ${ep.createdAtIso.slice(0, 10)} | ${ep.triageTier} | ${ep.symptomCategory} | Token: ${ep.referralToken}`
      ),
      ``,
      `SAVED LABS (${personLabs.length}):`,
      ...personLabs.slice(0, 10).map(
        (lab) =>
          `- ${lab.scannedAtIso.slice(0, 10)} | Hb: ${lab.hemoglobin ?? '--'} | WBC: ${lab.wbc ?? '--'} | PLT: ${lab.platelets ?? '--'} | Sugar: ${lab.fastingGlucose ?? '--'} | HbA1c: ${lab.hba1c ?? '--'} | Creat: ${lab.creatinine ?? '--'}`
      ),
      ``,
      `ACTIVE ALARMS (${personAlarms.length}):`,
      ...personAlarms.slice(0, 10).map(
        (alm) =>
          `- ${alm.medicineLabel} at ${formatTime12h(alm.time24h)}${alm.frequency === 'TWICE_DAILY' && alm.secondTime24h ? ` & ${formatTime12h(alm.secondTime24h)}` : ''} (${alm.frequency})`
      ),
      ``,
      `SAVED NOTES (${personReports.length}):`,
      ...personReports.slice(0, 12).map((rep) => `- ${rep.createdAtIso.slice(0, 10)} | ${KIND_LABELS[rep.kind]} | ${rep.title}: ${rep.notes}`),
    ];

    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tibb-summary-${person.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div dir={isUrdu ? 'rtl' : 'ltr'} className="space-y-5">
      <section className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--border)] pb-4">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
              {person.relationship} · {person.bloodGroup} · {person.cuisinePreference ?? 'BOTH'}
            </span>
            <h2 className={`font-display text-2xl font-medium mt-0.5 ${isUrdu ? 'font-urdu urdu-safe' : ''}`}>
              {person.name} — {s.recordsTitle}
            </h2>
            <p className="text-xs text-[var(--muted)] mt-0.5">{s.recordsSubtitle}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2 no-print">
            <button
              type="button"
              onClick={onEditPerson}
              className="min-h-[42px] px-4 rounded-full ui-btn-secondary text-xs font-medium inline-flex items-center gap-1.5 tactile-press"
            >
              <Edit3 className="h-3.5 w-3.5" /> {s.editProfileBtn}
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="min-h-[42px] px-4 rounded-full azure-pill-active text-xs font-semibold inline-flex items-center gap-1.5 tactile-press"
            >
              <Printer className="h-3.5 w-3.5" /> {s.printSummaryBtn}
            </button>
            <button
              type="button"
              onClick={handleDownloadTextSummary}
              className="min-h-[42px] px-4 rounded-full ui-btn-secondary text-xs font-medium inline-flex items-center gap-1.5 tactile-press"
            >
              <Download className="h-3.5 w-3.5 text-[var(--accent)]" /> .TXT
            </button>
            {onDeletePerson && !confirmDeleteOpen && (
              <button
                type="button"
                onClick={() => setConfirmDeleteOpen(true)}
                className="min-h-[42px] px-3.5 rounded-full border border-[#D92D45]/40 text-[#D92D45] hover:bg-[#D92D45]/10 text-xs font-medium inline-flex items-center gap-1.5 transition-colors"
              >
                <Trash2 className="h-3.5 w-3.5" /> {isUrdu ? 'پروفائل حذف کریں' : 'Delete Profile'}
              </button>
            )}
            {onDeletePerson && confirmDeleteOpen && (
              <div className="inline-flex items-center gap-1.5 rounded-full border border-[#D92D45]/50 bg-[#D92D45]/10 px-2 py-1">
                <button
                  type="button"
                  disabled={deletingProfile}
                  onClick={async () => {
                    setDeletingProfile(true);
                    try {
                      await onDeletePerson();
                    } finally {
                      setDeletingProfile(false);
                      setConfirmDeleteOpen(false);
                    }
                  }}
                  className="min-h-[34px] px-3 rounded-full bg-[#D92D45] text-white text-xs font-semibold whitespace-nowrap"
                >
                  {deletingProfile ? '...' : isUrdu ? 'حذف کی تصدیق کریں' : 'Confirm Delete'}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDeleteOpen(false)}
                  className="min-h-[34px] px-2.5 text-xs font-medium text-[var(--muted)]"
                >
                  {isUrdu ? 'منسوخ' : 'Cancel'}
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div className="rounded-2xl bg-[var(--surface-muted)] p-3.5">
            <div className="text-[var(--muted)]">{isUrdu ? 'عمر / قد / وزن' : 'Age / Height / Weight'}</div>
            <div className="font-semibold mt-1 font-mono-tabular">
              {person.ageMonths < 24 ? `${person.ageMonths} mo` : `${Math.round(person.ageMonths / 12)} yrs`}
              {person.heightCm ? ` · ${formatHeightDisplay(person.heightCm, unit)}` : ''}
              {person.weightKg ? ` · ${formatWeightDisplay(person.weightKg, unit)}` : ''}
            </div>
          </div>
          <div className="rounded-2xl bg-[var(--surface-muted)] p-3.5">
            <div className="text-[var(--muted)]">{isUrdu ? 'طبی حالت' : 'Clinical Status'}</div>
            <div className="font-semibold mt-1">
              {[
                ...person.chronicConditions,
                person.isPregnantOrLactating ? 'Pregnant/Nursing' : '',
                person.isMenstruating ? 'On Periods' : '',
                person.recentSurgery ? `Post-Op${person.surgeryNote ? `: ${person.surgeryNote}` : ''}` : '',
              ]
                .filter(Boolean)
                .join(' · ') || 'None recorded'}
            </div>
          </div>
          <div className="rounded-2xl bg-[var(--surface-muted)] p-3.5">
            <div className="text-[var(--muted)]">{isUrdu ? 'دوائیں و لیب' : 'Medications & Labs'}</div>
            <div className="font-semibold mt-1">
              {person.currentMedications || person.dailyMedicinesNote || person.priorLabNotes || 'None recorded'}
            </div>
          </div>
          <div className="rounded-2xl bg-[var(--surface-muted)] p-3.5">
            <div className="text-[var(--muted)]">{isUrdu ? 'محفوظ مقامات' : 'Saved Places / ICE'}</div>
            <div className="font-semibold mt-1">
              {person.frequentPlaces?.length
                ? person.frequentPlaces.map((p) => `${p.label} (${p.district})`).join(', ')
                : person.emergencyContact || 'None recorded'}
            </div>
          </div>
        </div>
      </section>

      <section className="glass-panel rounded-3xl overflow-hidden no-print">
        <button
          type="button"
          aria-expanded={quickLogOpen}
          onClick={() => setQuickLogOpen((prev) => !prev)}
          className="w-full min-h-[52px] px-5 py-3 flex items-center justify-between gap-3 text-left"
        >
          <span className="font-display text-base font-medium flex items-center gap-2">
            <Utensils className="h-4 w-4 text-[var(--accent)]" />
            {isUrdu ? 'خوراک، ورزش یا صحت کا نوٹ شامل کریں' : 'Log Meal, Exercise or Health Note'}
          </span>
          <ChevronDown className={`h-4 w-4 text-[var(--muted)] transition-transform duration-200 ${quickLogOpen ? 'rotate-180' : ''}`} />
        </button>

        {quickLogOpen && (
          <form
            onSubmit={handleAddQuickLog}
            className="px-5 pb-5 pt-3 border-t border-[var(--border)] grid grid-cols-1 sm:grid-cols-12 gap-2.5"
          >
            <select
              value={logKind}
              onChange={(e) => setLogKind(e.target.value as SavedReportKind)}
              className="sm:col-span-3 min-h-[44px] ui-input px-3 text-xs"
            >
              <option value="MEAL_LOG">{isUrdu ? 'خوراک / غذا' : 'Meal Log'}</option>
              <option value="EXERCISE_LOG">{isUrdu ? 'ورزش / واک' : 'Exercise / Walk'}</option>
              <option value="VITALS_LOG">{isUrdu ? 'بی پی / شوگر نوٹ' : 'Vitals Note'}</option>
              <option value="PRESCRIPTION">{isUrdu ? 'دوا نوٹ' : 'Medication Note'}</option>
            </select>
            <input
              type="text"
              maxLength={80}
              value={logTitle}
              onChange={(e) => setLogTitle(e.target.value)}
              placeholder={isUrdu ? 'عنوان...' : 'Title (e.g. 20m Walk, Low-salt lunch)'}
              className="sm:col-span-4 min-h-[44px] ui-input px-3 text-xs"
            />
            <input
              type="text"
              maxLength={180}
              value={logNotes}
              onChange={(e) => setLogNotes(e.target.value)}
              placeholder={isUrdu ? 'تفصیل...' : 'Notes...'}
              className="sm:col-span-3 min-h-[44px] ui-input px-3 text-xs"
            />
            <button
              type="submit"
              className="sm:col-span-2 min-h-[44px] rounded-full azure-pill-active text-xs font-semibold inline-flex items-center justify-center gap-1 tactile-press"
            >
              <Plus className="h-3.5 w-3.5" /> {isUrdu ? 'محفوظ' : 'Save'}
            </button>
          </form>
        )}
      </section>

      <section className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
        <h3 className="font-display text-lg font-medium flex items-center gap-2">
          <FileText className="h-4 w-4 text-[var(--accent)]" />
          {isUrdu ? `محفوظ نوٹس اور رپورٹس (${personReports.length})` : `Saved Notes & Logs (${personReports.length})`}
        </h3>

        {personReports.length === 0 ? (
          <p className="text-xs text-[var(--muted)]">
            {isUrdu ? 'ابھی کوئی نوٹ محفوظ نہیں۔ اوپر سے نیا نوٹ شامل کریں۔' : 'No saved notes yet. Add a daily log above.'}
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {personReports.map((rep) => (
              <div
                key={rep.id}
                className="rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)] p-3.5 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2 text-xs font-mono-tabular text-[var(--muted)]">
                  <span>{KIND_LABELS[rep.kind] ?? 'Health Note'}</span>
                  <span>{rep.createdAtIso.slice(0, 10)}</span>
                </div>
                <div className="text-sm font-semibold">{rep.title}</div>
                {rep.notes && <p className="text-xs text-[var(--muted)]">{rep.notes}</p>}
              </div>
            ))}
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <section className="glass-panel rounded-3xl p-5 space-y-3">
          <h3 className="font-display text-base font-medium flex items-center gap-2">
            <Activity className="h-4 w-4 text-[var(--accent)]" />
            {isUrdu ? `پچھلے معائنے (${personEpisodes.length})` : `Triage History (${personEpisodes.length})`}
          </h3>
          {personEpisodes.length === 0 ? (
            <p className="text-xs text-[var(--muted)]">No episodes logged yet.</p>
          ) : (
            <div className="space-y-2">
              {personEpisodes.slice(0, 8).map((ep) => (
                <div key={ep.id} className="rounded-xl bg-[var(--surface-muted)] px-3 py-2 text-xs flex items-center justify-between gap-2">
                  <div>
                    <span className="font-semibold">{ep.triageTier}</span> · {ep.symptomCategory}
                  </div>
                  <span className="font-mono-tabular text-xs text-[var(--muted)]">{ep.createdAtIso.slice(0, 10)}</span>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="glass-panel rounded-3xl p-5 space-y-3">
          <h3 className="font-display text-base font-medium">
            {isUrdu ? `لیب (${personLabs.length}) اور الارم (${personAlarms.length})` : `Labs (${personLabs.length}) & Alarms (${personAlarms.length})`}
          </h3>
          {personLabs.slice(0, 4).map((l) => (
            <div key={l.id} className="rounded-xl bg-[var(--surface-muted)] px-3 py-2 text-xs font-mono-tabular">
              {l.scannedAtIso.slice(0, 10)} — Hb: {l.hemoglobin ?? '--'} | WBC: {l.wbc ?? '--'} | Sugar: {l.fastingGlucose ?? '--'}
              {l.hba1c ? ` | HbA1c: ${l.hba1c}%` : ''}
            </div>
          ))}
          {personAlarms.slice(0, 4).map((a) => (
            <div key={a.id} className="rounded-xl border border-[var(--border)] px-3 py-2 text-xs flex justify-between gap-2">
              <span className="font-medium">{a.medicineLabel}</span>
              <span className="font-mono-tabular shrink-0">
                {formatTime12h(a.time24h)}
                {a.frequency === 'TWICE_DAILY' && a.secondTime24h ? ` & ${formatTime12h(a.secondTime24h)}` : ''}
              </span>
            </div>
          ))}
          {personLabs.length === 0 && personAlarms.length === 0 && (
            <p className="text-xs text-[var(--muted)]">No labs or alarms linked yet.</p>
          )}
        </section>
      </div>
    </div>
  );
};
