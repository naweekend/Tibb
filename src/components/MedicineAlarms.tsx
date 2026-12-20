import React, { useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import {
  Activity,
  Bell,
  CalendarClock,
  Check,
  ChevronDown,
  Dumbbell,
  FileDown,
  FileText,
  Pill,
  Plus,
  Stethoscope,
  Volume2,
} from 'lucide-react';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { AppLocale, I18N, URDU_AUDIO_SCRIPTS } from '../data/trilingual';
import {
  ReminderKind,
  StoredEpisode,
  StoredLabRecord,
  StoredMedicineAlarm,
} from '../db/encryptedVault';
import { playClinicalChime, speakOfflineGuidance, unlockOfflineAudio } from '../engine/audioFeedback';
import { PatientProfile } from '../engine/triageEngine';
import { formatTime12h, getLocalDateKey, parse24hTo12h, to24hTime } from '../utils/healthMath';
import { stableNotificationId } from '../utils/notificationIds';

interface MedicineAlarmsProps {
  locale: AppLocale;
  accountLabel: string;
  profiles: PatientProfile[];
  alarms: StoredMedicineAlarm[];
  episodes: StoredEpisode[];
  labs: StoredLabRecord[];
  onSaveAlarm: (alarm: StoredMedicineAlarm) => Promise<void>;
  onOpenLabUpload?: () => void;
}

const REMINDER_TYPES: Array<{
  kind: ReminderKind;
  label_en: string;
  label_ur: string;
  placeholder_en: string;
  placeholder_ur: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    kind: 'MEDICINE',
    label_en: 'Medicine',
    label_ur: 'دوا',
    placeholder_en: 'e.g. Prescribed BP Tablet (Morning)',
    placeholder_ur: 'مثلاً صبح کی بلڈ پریشر کی گولی',
    icon: Pill,
  },
  {
    kind: 'EXERCISE',
    label_en: 'Exercise',
    label_ur: 'ورزش',
    placeholder_en: 'e.g. 25-min Evening Brisk Walk or Stretch',
    placeholder_ur: 'مثلاً شام 25 منٹ تیز واک یا ورزش',
    icon: Dumbbell,
  },
  {
    kind: 'VITALS',
    label_en: 'Vitals Check',
    label_ur: 'بی پی / شوگر چیک',
    placeholder_en: 'e.g. Check Fasting Sugar & BP',
    placeholder_ur: 'مثلاً نہار منہ شوگر اور بی پی چیک',
    icon: Activity,
  },
  {
    kind: 'REPORT_FOLLOWUP',
    label_en: 'Report Update',
    label_ur: 'رپورٹ اپڈیٹ',
    placeholder_en: 'e.g. Upload CBC / HbA1c lab report results',
    placeholder_ur: 'مثلاً سی بی سی یا شوگر ٹیسٹ رپورٹ اپلوڈ کریں',
    icon: FileText,
  },
  {
    kind: 'DOCTOR_CHECKUP',
    label_en: 'Doctor Follow-Up',
    label_ur: 'ڈاکٹر فالو اپ',
    placeholder_en: 'e.g. Cardiology OPD review with Dr. Tariq',
    placeholder_ur: 'مثلاً ڈاکٹر کے پاس فالو اپ معائنہ',
    icon: Stethoscope,
  },
];

export const MedicineAlarms: React.FC<MedicineAlarmsProps> = ({
  locale,
  accountLabel,
  profiles,
  alarms,
  episodes,
  labs,
  onSaveAlarm,
  onOpenLabUpload,
}) => {
  const s = I18N[locale];
  const isUrdu = locale === 'ur';

  const [patientId, setPatientId] = useState(profiles[0]?.id ?? '');
  useEffect(() => {
    if (profiles[0]?.id) setPatientId(profiles[0].id);
  }, [profiles[0]?.id]);

  const [composerOpen, setComposerOpen] = useState(false);
  const [kind, setKind] = useState<ReminderKind>('MEDICINE');
  const [medicineLabel, setMedicineLabel] = useState('');
  const [notes, setNotes] = useState('');
  const [time24h, setTime24h] = useState('20:00');
  const [secondTime24h, setSecondTime24h] = useState('08:00');
  const [frequency, setFrequency] = useState<'DAILY' | 'TWICE_DAILY' | 'WEEKLY' | 'ONE_TIME'>('DAILY');
  const [statusMsg, setStatusMsg] = useState('');

  const todayKey = getLocalDateKey();
  const activeTypeMeta = REMINDER_TYPES.find((r) => r.kind === kind) ?? REMINDER_TYPES[0];
  const parsedPrimary = parse24hTo12h(time24h);
  const parsedSecond = parse24hTo12h(secondTime24h);

  const handleAddAlarm = async (e: React.FormEvent) => {
    e.preventDefault();
    unlockOfflineAudio();
    if (!medicineLabel.trim()) return;
    const patient = profiles.find((p) => p.id === patientId) ?? profiles[0];
    const alarm: StoredMedicineAlarm = {
      id: `alm_${crypto.randomUUID().slice(0, 10)}`,
      patientId: patient?.id ?? 'default',
      patientName: patient?.name ?? 'Family Member',
      kind,
      medicineLabel: medicineLabel.trim(),
      notes: notes.trim() || undefined,
      time24h,
      secondTime24h: frequency === 'TWICE_DAILY' ? secondTime24h : undefined,
      frequency,
      enabled: true,
      adherenceDates: [],
    };
    await onSaveAlarm(alarm);

    if (Capacitor.isNativePlatform()) {
      try {
        await LocalNotifications.requestPermissions();
        try {
          await LocalNotifications.createChannel({
            id: 'tibb_reminders',
            name: 'Tibb Medicine & Health Alarms',
            description: 'Offline medicine, vitals, and checkup reminders',
            importance: 4,
            visibility: 1,
            vibration: true,
          });
        } catch {
          // Channel creation is Android 8+ only
        }
        const [hourStr, minStr] = time24h.split(':');
        const titlePrefix =
          kind === 'EXERCISE'
            ? 'Tibb Exercise Alarm'
            : kind === 'REPORT_FOLLOWUP'
              ? 'Tibb Report Update Reminder'
              : kind === 'DOCTOR_CHECKUP'
                ? 'Tibb Doctor Checkup'
                : kind === 'VITALS'
                  ? 'Tibb Vitals Check'
                  : 'Tibb Medicine Reminder';
        const notifs: Parameters<typeof LocalNotifications.schedule>[0]['notifications'] = [
          {
            id: stableNotificationId(alarm.id, 0),
            channelId: 'tibb_reminders',
            title: `${titlePrefix} — ${alarm.patientName}`,
            body: alarm.medicineLabel,
            schedule: {
              on: { hour: Number(hourStr), minute: Number(minStr) },
              allowWhileIdle: true,
              repeats: frequency !== 'ONE_TIME',
            },
          },
        ];
        if (frequency === 'TWICE_DAILY' && alarm.secondTime24h) {
          const [h2, m2] = alarm.secondTime24h.split(':');
          notifs.push({
            id: stableNotificationId(alarm.id, 1),
            channelId: 'tibb_reminders',
            title: `${titlePrefix} (2nd Dose) — ${alarm.patientName}`,
            body: alarm.medicineLabel,
            schedule: {
              on: { hour: Number(h2), minute: Number(m2) },
              allowWhileIdle: true,
              repeats: true,
            },
          });
        }
        await LocalNotifications.schedule({ notifications: notifs });
      } catch {
        // Optional permission
      }
    }

    setMedicineLabel('');
    setNotes('');
    setComposerOpen(false);
    setStatusMsg(isUrdu ? 'الارم محفوظ ہو گیا۔' : 'Reminder saved locally in encrypted vault.');
    setTimeout(() => setStatusMsg(''), 2500);
  };

  const handleMarkTaken = async (alarm: StoredMedicineAlarm) => {
    if (alarm.adherenceDates.includes(todayKey)) return;
    await onSaveAlarm({
      ...alarm,
      adherenceDates: [...alarm.adherenceDates, todayKey],
    });
  };

  const handleTestVoiceAlarm = (voiceLang: 'en-US' | 'ur-PK' = isUrdu ? 'ur-PK' : 'en-US') => {
    unlockOfflineAudio();
    playClinicalChime('alarm');
    const script =
      voiceLang === 'ur-PK'
        ? URDU_AUDIO_SCRIPTS.medicineReminder
        : 'Medicine reminder. It is time to take your scheduled dose.';
    speakOfflineGuidance(script, voiceLang);
  };

  const handleExportWeeklyPdf = async () => {
    const doc = await PDFDocument.create();
    const page = doc.addPage([595, 842]);
    const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);
    const fontRegular = await doc.embedFont(StandardFonts.Helvetica);

    let y = 790;
    page.drawText('Tibb — Weekly Family Health Digest (Local Vault Export)', {
      x: 48,
      y,
      size: 16,
      font: fontBold,
      color: rgb(0.29, 0.17, 0.48),
    });
    y -= 24;
    page.drawText(`Account: ${accountLabel} | Generated: ${todayKey}`, {
      x: 48,
      y,
      size: 10,
      font: fontRegular,
      color: rgb(0.32, 0.37, 0.35),
    });

    y -= 32;
    page.drawText('1. Medicines, Vitals & Follow-Up Schedule', { x: 48, y, size: 12, font: fontBold });
    y -= 18;
    if (alarms.length === 0) {
      page.drawText('No reminders configured.', { x: 56, y, size: 10, font: fontRegular });
      y -= 16;
    } else {
      for (const alm of alarms.slice(0, 10)) {
        const timeStr =
          alm.frequency === 'TWICE_DAILY' && alm.secondTime24h
            ? `${formatTime12h(alm.time24h)} & ${formatTime12h(alm.secondTime24h)}`
            : formatTime12h(alm.time24h);
        page.drawText(
          `- [${alm.kind ?? 'MEDICINE'}] ${alm.patientName}: ${alm.medicineLabel} at ${timeStr} (${alm.adherenceDates.length} logged)`,
          { x: 56, y, size: 10, font: fontRegular }
        );
        y -= 16;
      }
    }

    y -= 18;
    page.drawText('2. Recent Care Episodes', { x: 48, y, size: 12, font: fontBold });
    y -= 18;
    if (episodes.length === 0) {
      page.drawText('No triage episodes recorded yet.', { x: 56, y, size: 10, font: fontRegular });
      y -= 16;
    } else {
      for (const ep of episodes.slice(0, 10)) {
        page.drawText(
          `- ${ep.createdAtIso.slice(0, 10)} | ${ep.patientName} | ${ep.triageTier} (${ep.symptomCategory}) | Ref: ${ep.referralToken}`,
          { x: 56, y, size: 10, font: fontRegular }
        );
        y -= 16;
      }
    }

    y -= 18;
    page.drawText('3. Lab Biomarker Records', { x: 48, y, size: 12, font: fontBold });
    y -= 18;
    if (labs.length === 0) {
      page.drawText('No lab scans stored.', { x: 56, y, size: 10, font: fontRegular });
    } else {
      for (const lb of labs.slice(0, 6)) {
        page.drawText(
          `- ${lb.scannedAtIso.slice(0, 10)} | Hb: ${lb.hemoglobin ?? '--'} | WBC: ${lb.wbc ?? '--'} | PLT: ${lb.platelets ?? '--'} | FBS: ${lb.fastingGlucose ?? '--'}`,
          { x: 56, y, size: 10, font: fontRegular }
        );
        y -= 16;
      }
    }

    const bytes = await doc.save();
    const blob = new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tibb-weekly-digest-${todayKey}.pdf`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const pendingFollowUps = alarms.filter(
    (a) =>
      (a.kind === 'REPORT_FOLLOWUP' || a.kind === 'DOCTOR_CHECKUP') &&
      !a.adherenceDates.includes(todayKey)
  );

  return (
    <div dir={isUrdu ? 'rtl' : 'ltr'} className="space-y-5 relative z-10">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className={`font-display text-2xl font-semibold ${isUrdu ? 'font-urdu urdu-safe' : ''}`}>
            {s.alarmsTitle}
          </h1>
          <p className={`text-sm text-[var(--muted)] mt-0.5 ${isUrdu ? 'font-urdu urdu-safe' : ''}`}>
            {s.alarmsSubtitle}
          </p>
        </div>
        <div className="flex items-center gap-1.5 rounded-full ui-btn-secondary px-2 py-1 shrink-0">
          <button
            type="button"
            onClick={() => handleTestVoiceAlarm(isUrdu ? 'ur-PK' : 'en-US')}
            className="min-h-[34px] px-2.5 rounded-full text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Volume2 className="h-3.5 w-3.5 text-[var(--accent)]" /> {s.alarmsTestVoiceBtn}
          </button>
          <span className="h-4 w-px bg-[var(--border)]" aria-hidden="true" />
          <button
            type="button"
            onClick={() => handleTestVoiceAlarm('en-US')}
            className="min-h-[30px] px-2 rounded-full text-[11px] font-semibold hover:bg-[var(--accent-soft)] text-[var(--ink)]"
          >
            EN
          </button>
          <button
            type="button"
            onClick={() => handleTestVoiceAlarm('ur-PK')}
            className="min-h-[30px] px-2 rounded-full text-[11px] font-semibold hover:bg-[var(--accent-soft)] text-[var(--ink)]"
          >
            اردو
          </button>
        </div>
      </div>

      {/* Proactive Report & Doctor Follow-Up Prompt */}
      {pendingFollowUps.length > 0 && (
        <section className="glass-panel rounded-2xl p-4 sm:p-5 border border-[var(--accent)]/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs font-semibold uppercase tracking-wider text-[var(--accent)] flex items-center gap-1.5">
              <CalendarClock className="h-4 w-4" />
              {isUrdu ? 'رپورٹ اور ڈاکٹر چیک اپ فالو اپ' : 'Follow-Up Check-In'}
            </div>
            <p className={`text-sm font-medium ${isUrdu ? 'font-urdu urdu-safe text-base' : ''}`}>
              {isUrdu
                ? `${pendingFollowUps[0].patientName}: "${pendingFollowUps[0].medicineLabel}" کی رپورٹ یا ڈاکٹر معائنے کا اپڈیٹ تیار ہے؟`
                : `Update ready for ${pendingFollowUps[0].patientName}: "${pendingFollowUps[0].medicineLabel}"?`}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {onOpenLabUpload && (
              <button
                type="button"
                onClick={onOpenLabUpload}
                className="min-h-[40px] px-4 rounded-full azure-pill-active text-xs font-semibold whitespace-nowrap shrink-0"
              >
                {isUrdu ? 'رپورٹ اسکین / شامل کریں' : 'Upload Lab Update'}
              </button>
            )}
            <button
              type="button"
              onClick={() => handleMarkTaken(pendingFollowUps[0])}
              className="min-h-[40px] px-4 rounded-full ui-btn-secondary text-xs font-medium whitespace-nowrap shrink-0"
            >
              {isUrdu ? 'مکمل نشان لگائیں' : 'Mark Reviewed'}
            </button>
          </div>
        </section>
      )}

      {statusMsg && (
        <div className="rounded-xl border border-[var(--accent)]/35 bg-[var(--accent-soft)] px-4 py-2.5 text-xs font-medium text-[var(--accent)]">
          {statusMsg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Primary Column: Today's Schedule & Due Reminders */}
        <div className="lg:col-span-7 glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-lg font-medium">{s.alarmsScheduledTitle}</h2>
            <span className="font-mono-tabular text-xs text-[var(--muted)]">
              {alarms.filter((a) => a.adherenceDates.includes(todayKey)).length}/{alarms.length} {isUrdu ? 'آج مکمل' : 'done today'}
            </span>
          </div>

          {alarms.length === 0 ? (
            <p className="text-sm text-[var(--muted)] py-2">{s.alarmsEmptyText}</p>
          ) : (
            <div className="divide-y divide-[var(--border)]">
              {alarms.map((alm) => {
                const takenToday = alm.adherenceDates.includes(todayKey);
                const rKind = alm.kind ?? 'MEDICINE';
                const typeMeta = REMINDER_TYPES.find((r) => r.kind === rKind) ?? REMINDER_TYPES[0];
                const KindIcon = typeMeta.icon;
                const formattedTimes =
                  alm.frequency === 'TWICE_DAILY' && alm.secondTime24h
                    ? `${formatTime12h(alm.time24h)} & ${formatTime12h(alm.secondTime24h)}`
                    : formatTime12h(alm.time24h);
                return (
                  <div
                    key={alm.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-3.5 first:pt-0 last:pb-0"
                  >
                    <div className="space-y-1">
                      <div className="text-sm font-semibold flex items-center gap-2">
                        <KindIcon className="h-4 w-4 text-[var(--accent)] shrink-0" />
                        <span>{alm.medicineLabel}</span>
                      </div>
                      <div className="text-xs text-[var(--muted)] font-mono-tabular">
                        {isUrdu ? typeMeta.label_ur : typeMeta.label_en} · {alm.patientName} · {formattedTimes} · {alm.frequency} · {alm.adherenceDates.length} logged
                      </div>
                      {alm.notes && (
                        <p className="text-xs text-[var(--muted)]">{alm.notes}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {rKind === 'REPORT_FOLLOWUP' && onOpenLabUpload && !takenToday && (
                        <button
                          type="button"
                          onClick={onOpenLabUpload}
                          className="min-h-[38px] px-3.5 rounded-full ui-btn-secondary text-xs font-medium whitespace-nowrap shrink-0"
                        >
                          {isUrdu ? 'رپورٹ لگائیں' : 'Upload Report'}
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={takenToday}
                        onClick={() => handleMarkTaken(alm)}
                        className={`min-h-[40px] px-4 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                          takenToday ? 'azure-pill-active' : 'ui-btn-secondary'
                        }`}
                      >
                        <Check className="h-3.5 w-3.5" />{' '}
                        {takenToday
                          ? rKind === 'MEDICINE'
                            ? s.alarmsTakenToday
                            : isUrdu
                              ? 'مکمل'
                              : 'Done Today'
                          : rKind === 'MEDICINE'
                            ? s.alarmsMarkTaken
                            : isUrdu
                              ? 'مکمل کریں'
                              : 'Mark Done'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Secondary Column: Collapsed-by-default Add Reminder + Compact Digest Export */}
        <div className="lg:col-span-5 space-y-4">
          <section className="glass-panel rounded-3xl overflow-hidden">
            <button
              type="button"
              aria-expanded={composerOpen}
              onClick={() => setComposerOpen((prev) => !prev)}
              className="w-full min-h-[56px] px-5 py-4 flex items-center justify-between gap-3 text-left"
            >
              <span className="inline-flex items-center gap-2 text-sm font-semibold">
                <Plus className="h-4 w-4 text-[var(--accent)]" />
                {isUrdu ? 'نیا الارم یا یاددہانی شامل کریں' : 'Add New Reminder'}
              </span>
              <ChevronDown
                className={`h-4 w-4 text-[var(--muted)] transition-transform duration-200 ${
                  composerOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {composerOpen && (
              <form onSubmit={handleAddAlarm} className="px-5 pb-5 pt-2 border-t border-[var(--border)] space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[var(--muted)] mb-1">
                      {isUrdu ? 'یاددہانی کی قسم' : 'Reminder Type'}
                    </label>
                    <select
                      value={kind}
                      onChange={(e) => setKind(e.target.value as ReminderKind)}
                      className="w-full min-h-[44px] rounded-xl ui-input px-3 text-sm"
                    >
                      {REMINDER_TYPES.map((rt) => (
                        <option key={rt.kind} value={rt.kind}>
                          {isUrdu ? rt.label_ur : rt.label_en}
                        </option>
                      ))}
                    </select>
                  </div>

                  {profiles.length > 0 && (
                    <div>
                      <label className="block text-xs font-medium text-[var(--muted)] mb-1">
                        {isUrdu ? 'خاندان کا فرد' : 'Family Member'}
                      </label>
                      <select
                        value={patientId || profiles[0]?.id}
                        onChange={(e) => setPatientId(e.target.value)}
                        className="w-full min-h-[44px] rounded-xl ui-input px-3 text-sm"
                      >
                        {profiles.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-medium text-[var(--muted)] mb-1">
                    {isUrdu ? 'عنوان / دوا یا چیک اپ کی تفصیل' : 'Reminder Label'}
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={80}
                    value={medicineLabel}
                    onChange={(e) => setMedicineLabel(e.target.value)}
                    placeholder={isUrdu ? activeTypeMeta.placeholder_ur : activeTypeMeta.placeholder_en}
                    className="w-full min-h-[44px] rounded-xl ui-input px-3.5 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[var(--muted)] mb-1">
                    {isUrdu ? 'اضافی نوٹ (اختیاری)' : 'Doctor / Dosage Notes (Optional)'}
                  </label>
                  <input
                    type="text"
                    maxLength={120}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder={isUrdu ? 'مثلاً ناشتے کے بعد یا پرانی رپورٹ ساتھ لائیں' : 'e.g. Take after breakfast / Bring old CBC report'}
                    className="w-full min-h-[44px] rounded-xl ui-input px-3.5 text-sm"
                  />
                </div>

                <div className="space-y-3">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <label className="text-xs font-medium text-[var(--muted)]">
                        {frequency === 'TWICE_DAILY'
                          ? isUrdu
                            ? 'پہلا وقت (AM / PM)'
                            : '1st Alarm Time (AM / PM)'
                          : isUrdu
                            ? 'وقت (AM / PM)'
                            : 'Alarm Time (AM / PM)'}
                      </label>
                      <span className="font-mono-tabular text-xs font-semibold text-[var(--accent)]">
                        {formatTime12h(time24h)}
                      </span>
                    </div>
                    <div className="grid grid-cols-12 gap-2">
                      <select
                        aria-label="Alarm Hour"
                        value={parsedPrimary.hour12}
                        onChange={(e) =>
                          setTime24h(to24hTime(Number(e.target.value), parsedPrimary.minute, parsedPrimary.period))
                        }
                        className="col-span-4 min-h-[44px] rounded-xl ui-input px-2.5 font-mono-tabular text-sm"
                      >
                        {[12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((h) => (
                          <option key={h} value={h}>
                            {String(h).padStart(2, '0')} hr
                          </option>
                        ))}
                      </select>
                      <select
                        aria-label="Alarm Minute"
                        value={parsedPrimary.minute}
                        onChange={(e) =>
                          setTime24h(to24hTime(parsedPrimary.hour12, Number(e.target.value), parsedPrimary.period))
                        }
                        className="col-span-4 min-h-[44px] rounded-xl ui-input px-2.5 font-mono-tabular text-sm"
                      >
                        {Array.from({ length: 60 }, (_, m) => m).map((m) => (
                          <option key={m} value={m}>
                            :{String(m).padStart(2, '0')}
                          </option>
                        ))}
                      </select>
                      <div className="col-span-4 grid grid-cols-2 gap-1 p-1 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)]">
                        {(['AM', 'PM'] as const).map((period) => (
                          <button
                            key={period}
                            type="button"
                            onClick={() =>
                              setTime24h(to24hTime(parsedPrimary.hour12, parsedPrimary.minute, period))
                            }
                            className={`min-h-[34px] rounded-lg text-xs font-semibold transition-all ${
                              parsedPrimary.period === period
                                ? 'azure-pill-active'
                                : 'text-[var(--muted)]'
                            }`}
                          >
                            {period}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {frequency === 'TWICE_DAILY' && (
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <label className="text-xs font-medium text-[var(--muted)]">
                          {isUrdu ? 'دوسرا وقت (AM / PM)' : '2nd Daily Dose Time (AM / PM)'}
                        </label>
                        <span className="font-mono-tabular text-xs font-semibold text-[var(--accent)]">
                          {formatTime12h(secondTime24h)}
                        </span>
                      </div>
                      <div className="grid grid-cols-12 gap-2">
                        <select
                          aria-label="Second Alarm Hour"
                          value={parsedSecond.hour12}
                          onChange={(e) =>
                            setSecondTime24h(
                              to24hTime(Number(e.target.value), parsedSecond.minute, parsedSecond.period)
                            )
                          }
                          className="col-span-4 min-h-[44px] rounded-xl ui-input px-2.5 font-mono-tabular text-sm"
                        >
                          {[12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((h) => (
                            <option key={h} value={h}>
                              {String(h).padStart(2, '0')} hr
                            </option>
                          ))}
                        </select>
                        <select
                          aria-label="Second Alarm Minute"
                          value={parsedSecond.minute}
                          onChange={(e) =>
                            setSecondTime24h(
                              to24hTime(parsedSecond.hour12, Number(e.target.value), parsedSecond.period)
                            )
                          }
                          className="col-span-4 min-h-[44px] rounded-xl ui-input px-2.5 font-mono-tabular text-sm"
                        >
                          {Array.from({ length: 60 }, (_, m) => m).map((m) => (
                            <option key={m} value={m}>
                              :{String(m).padStart(2, '0')}
                            </option>
                          ))}
                        </select>
                        <div className="col-span-4 grid grid-cols-2 gap-1 p-1 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)]">
                          {(['AM', 'PM'] as const).map((period) => (
                            <button
                              key={period}
                              type="button"
                              onClick={() =>
                                setSecondTime24h(to24hTime(parsedSecond.hour12, parsedSecond.minute, period))
                              }
                              className={`min-h-[34px] rounded-lg text-xs font-semibold transition-all ${
                                parsedSecond.period === period
                                  ? 'azure-pill-active'
                                  : 'text-[var(--muted)]'
                              }`}
                            >
                              {period}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-medium text-[var(--muted)] mb-1">
                      {isUrdu ? 'تعداد / شیڈول' : 'Schedule'}
                    </label>
                    <select
                      value={frequency}
                      onChange={(e) =>
                        setFrequency(e.target.value as 'DAILY' | 'TWICE_DAILY' | 'WEEKLY' | 'ONE_TIME')
                      }
                      className="w-full min-h-[44px] rounded-xl ui-input px-3 text-sm"
                    >
                      <option value="DAILY">{isUrdu ? 'روزانہ ایک بار' : 'Once Daily'}</option>
                      <option value="TWICE_DAILY">{isUrdu ? 'دن میں دو بار' : 'Twice Daily (2 Times)'}</option>
                      <option value="WEEKLY">{isUrdu ? 'ہفتہ وار' : 'Weekly'}</option>
                      <option value="ONE_TIME">{isUrdu ? 'ایک بار (فالو اپ)' : 'One-Time Follow-Up'}</option>
                    </select>
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full min-h-[46px] rounded-full azure-pill-active text-sm font-semibold inline-flex items-center justify-center gap-2"
                >
                  <Plus className="h-4 w-4" /> {s.alarmsAddBtn}
                </button>
              </form>
            )}
          </section>

          <div className="glass-panel rounded-3xl p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-base font-semibold flex items-center gap-2">
                <Bell className="h-4 w-4 text-[var(--accent)]" />
                {s.weeklyDigestTitle}
              </h2>
              <p className="text-xs text-[var(--muted)] mt-0.5">{s.weeklyDigestSubtitle}</p>
            </div>
            <button
              type="button"
              onClick={handleExportWeeklyPdf}
              className="min-h-[42px] px-4 rounded-full azure-pill-active text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              <FileDown className="h-4 w-4" /> {s.exportPdfBtn}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

