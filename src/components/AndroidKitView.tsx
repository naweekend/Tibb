import React, { useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  Cpu,
  Download,
  HardDrive,
  RefreshCw,
  ShieldAlert,
  Trash2,
  Upload,
} from 'lucide-react';
import { AppLocale, I18N } from '../data/trilingual';
import {
  UnlockedVaultSession,
  exportEncryptedBackup,
  restoreEncryptedBackup,
  wipeAccountData,
} from '../db/encryptedVault';
import { cancelAllTibbNotifications } from '../utils/reminderNotifications';

interface AndroidKitViewProps {
  locale: AppLocale;
  session: UnlockedVaultSession;
  onWipedAccount: () => void;
}

export const AndroidKitView: React.FC<AndroidKitViewProps> = ({
  locale,
  session,
  onWipedAccount,
}) => {
  const s = I18N[locale];
  const isUrdu = locale === 'ur';

  const [passphrase, setPassphrase] = useState('');
  const [restoreJson, setRestoreJson] = useState('');
  const [backupNotice, setBackupNotice] = useState('');
  const [confirmWipe, setConfirmWipe] = useState(false);
  const [commandsOpen, setCommandsOpen] = useState(false);

  const handleExportBackup = async () => {
    setBackupNotice('');
    try {
      const payload = await exportEncryptedBackup(session, passphrase);
      const blob = new Blob([payload], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `tibb-backup-${session.accountId}.tibb-backup`;
      a.click();
      URL.revokeObjectURL(url);
      setBackupNotice(isUrdu ? 'انکرپٹڈ بیک اپ ڈاؤن لوڈ ہو گیا۔' : 'Encrypted backup downloaded.');
    } catch (err) {
      setBackupNotice(err instanceof Error ? err.message : 'Backup failed.');
    }
  };

  const handleRestoreFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setBackupNotice('Backup file exceeds 5 MB limit.');
      return;
    }
    const text = await file.text();
    setRestoreJson(text);
  };

  const handleRestoreSubmit = async () => {
    setBackupNotice('');
    try {
      const count = await restoreEncryptedBackup(session, restoreJson, passphrase);
      setBackupNotice(`Restored ${count} encrypted items into ${session.displayName}. Reloading...`);
      setTimeout(() => window.location.reload(), 1000);
    } catch (err) {
      setBackupNotice(err instanceof Error ? err.message : 'Restore failed.');
    }
  };

  const handleWipeAccount = async () => {
    await cancelAllTibbNotifications();
    await wipeAccountData(session.accountId);
    onWipedAccount();
  };

  return (
    <div dir={isUrdu ? 'rtl' : 'ltr'} className="space-y-6">
      <div>
        <h1 className={`font-display text-2xl font-medium ${isUrdu ? 'font-urdu text-2xl' : ''}`}>
          {s.kitTitle}
        </h1>
        <p className={`text-sm text-[var(--muted)] mt-1 ${isUrdu ? 'font-urdu text-base leading-[1.8]' : ''}`}>
          {s.kitSubtitle}
        </p>
      </div>

      {/* Transparent 100% Deterministic Engine Card */}
      <div className="glass-panel rounded-3xl border border-[var(--accent)]/25 p-5 space-y-2">
        <div className="flex items-center gap-2 text-sm font-semibold">
          <Cpu className="h-4 w-4 text-[var(--accent)]" />
          <span>
            {isUrdu
              ? 'موجودہ طبی نظام: 100 فیصد آف لائن اصولوں پر مبنی رہنمائی (صفر بیرونی APIs)'
              : 'Active Architecture: 100% Offline Deterministic Clinical Engine (Zero External APIs)'}
          </span>
        </div>
        <p className="text-xs text-[var(--muted)] leading-relaxed">
          {isUrdu
            ? 'براؤزر اور اینڈرائیڈ APK دونوں میں تمام علامات، ہنگامی پروٹوکولز، لیب پینل حساب، اور AES-256 والٹ فون کے اندر تیز رفتاری سے کام کرتے ہیں۔ کوئی بڑا ماڈل یا انٹرنیٹ درکار نہیں۔'
            : 'All 13 symptom categories, WHO emergency rules, Haversine hospital pin routing, structured lab biomarker extraction, and AES-GCM encrypted vaults execute 100% locally in Web or Android Capacitor APK with zero network calls.'}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Lightweight Android Memory Budget */}
        <div className="lg:col-span-6 glass-panel rounded-3xl p-6 space-y-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-lg font-medium">
              {isUrdu ? 'اینڈرائیڈ میموری اور سٹوریج' : 'Android Runtime Budget'}
            </h2>
            <span className="font-mono-tabular text-xs font-semibold text-[var(--accent)]">
              ~8 MB Bundle · &lt; 120 MB RAM
            </span>
          </div>

          <div className="h-2.5 w-full rounded-full bg-[var(--surface-muted)] overflow-hidden">
            <div
              className="h-full bg-[var(--accent)] transition-all duration-200"
              style={{ width: '14%' }}
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)]/60 p-3.5 space-y-1">
              <div className="font-semibold text-[var(--ink)]">Rule Engine & Lexicon</div>
              <div className="font-mono-tabular text-[var(--accent)] font-semibold">~8 MB Offline</div>
              <p className="text-[11px] text-[var(--muted)]">Zero cloud downloads or heavy weights</p>
            </div>
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)]/60 p-3.5 space-y-1">
              <div className="font-semibold text-[var(--ink)]">Encrypted Vault & PWA</div>
              <div className="font-mono-tabular text-[var(--accent)] font-semibold">&lt; 120 MB Peak</div>
              <p className="text-[11px] text-[var(--muted)]">Zero lag on budget Android devices</p>
            </div>
          </div>

          <div className="rounded-2xl bg-[var(--surface-muted)] p-4 text-xs space-y-1.5 text-[var(--muted)]">
            <div className="flex items-center gap-1.5 font-medium text-[var(--ink)]">
              <CheckCircle2 className="h-4 w-4 text-[var(--accent)]" />
              <span>Instant Boot & Capacitor 6 Ready</span>
            </div>
            <p>
              Pre-bundled medical JSON knowledge bases, offline Pakistan coordinates, Web Audio alerts, and AES-GCM IndexedDB run natively in WebView without freezing.
            </p>
          </div>
        </div>

        {/* Encrypted Vault Backup & Wipe */}
        <div className="lg:col-span-6 glass-panel rounded-3xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <HardDrive className="h-4 w-4 text-[var(--accent)]" />
            <h2 className="font-display text-lg font-medium">{s.kitBackupTitle}</h2>
          </div>

          <input
            type="password"
            value={passphrase}
            onChange={(e) => setPassphrase(e.target.value)}
            placeholder={isUrdu ? 'بیک اپ پاس ورڈ (کم از کم 6 حروف)' : 'Backup passphrase (min 6 chars)'}
            className="w-full min-h-[44px] rounded-xl ui-input px-3.5 text-sm"
          />

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={handleExportBackup}
              className="min-h-[44px] px-4 rounded-full azure-pill-active text-xs font-semibold inline-flex items-center gap-1.5 tactile-press"
            >
              <Download className="h-3.5 w-3.5" /> {s.kitExportBtn}
            </button>

            <label className="min-h-[44px] px-4 rounded-full ui-btn-secondary text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer tactile-press">
              <Upload className="h-3.5 w-3.5" /> {s.kitLoadBtn}
              <input type="file" accept=".tibb-backup,.json" onChange={handleRestoreFile} className="hidden" />
            </label>

            {restoreJson && (
              <button
                type="button"
                onClick={handleRestoreSubmit}
                className="min-h-[44px] px-4 rounded-full azure-pill-active text-xs font-semibold inline-flex items-center gap-1.5 tactile-press"
              >
                <RefreshCw className="h-3.5 w-3.5" /> {s.kitRestoreBtn}
              </button>
            )}
          </div>

          {backupNotice && <p className="text-xs text-[var(--accent)]">{backupNotice}</p>}

          <div className="pt-4 border-t border-[var(--border)] space-y-2">
            {!confirmWipe ? (
              <button
                type="button"
                onClick={() => setConfirmWipe(true)}
                className="min-h-[42px] px-4 rounded-full border border-[#D92D45]/40 text-[#D92D45] dark:text-[#FCA5A5] text-xs font-medium inline-flex items-center gap-1.5"
              >
                <Trash2 className="h-3.5 w-3.5" /> {s.kitWipeBtn}
              </button>
            ) : (
              <div className="rounded-xl border border-[#D92D45]/30 bg-[#D92D45]/10 p-3 flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs text-[#D92D45] dark:text-[#FCA5A5] flex items-center gap-1.5 font-medium">
                  <ShieldAlert className="h-4 w-4" /> Irreversible deletion.
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmWipe(false)}
                    className="min-h-[36px] px-3 rounded-lg ui-btn-secondary text-xs"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleWipeAccount}
                    className="min-h-[36px] px-3 rounded-lg bg-[#D92D45] text-white text-xs font-medium"
                  >
                    Confirm Wipe
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <section className="glass-panel rounded-3xl overflow-hidden">
        <button
          type="button"
          aria-expanded={commandsOpen}
          onClick={() => setCommandsOpen((prev) => !prev)}
          className="w-full min-h-[56px] px-6 py-4 flex items-center justify-between gap-3 text-left"
        >
          <span className="font-display text-base sm:text-lg font-medium">{s.kitCommandsTitle}</span>
          <ChevronDown
            className={`h-4 w-4 text-[var(--muted)] transition-transform duration-200 ${
              commandsOpen ? 'rotate-180' : ''
            }`}
          />
        </button>

        {commandsOpen && (
          <div className="px-6 pb-6 pt-2 border-t border-[var(--border)] animate-dropdown-enter">
            <pre dir="ltr" className="rounded-2xl bg-[var(--surface-muted)] border border-[var(--border)] p-4 font-mono-tabular text-xs overflow-x-auto leading-relaxed">
{`# 1. Run local 100% offline-first preview server (zero external API keys)
npm run dev

# 2. Verify clinical unit tests, build & low-memory footprint
npm test && npm run build && npm run benchmark

# 3. Package an installable Android APK via Capacitor 8 (debug-signed)
npm run build
npx cap add android        # first time only
node scripts/prepare-android.mjs
npx cap sync android
cd android && ./gradlew assembleDebug`}
            </pre>
          </div>
        )}
      </section>
    </div>
  );
};
