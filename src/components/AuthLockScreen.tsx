import React, { useEffect, useState } from 'react';
import { Lock, Plus, ShieldCheck, Trash2, UserCheck } from 'lucide-react';
import { AppLocale, I18N } from '../data/trilingual';
import {
  AccountRecord,
  UnlockedVaultSession,
  createAccount,
  tibbDb,
  unlockAccount,
  wipeAccountData,
} from '../db/encryptedVault';
import { HeroGroundingClay } from './FacelessClayArt';

interface AuthLockScreenProps {
  locale: AppLocale;
  onChangeLocale: (locale: AppLocale) => void;
  onUnlocked: (session: UnlockedVaultSession) => void;
  onOpenLegalModal?: () => void;
}

export const AuthLockScreen: React.FC<AuthLockScreenProps> = ({
  locale,
  onChangeLocale,
  onUnlocked,
  onOpenLegalModal,
}) => {
  const [accounts, setAccounts] = useState<AccountRecord[]>([]);
  const [mode, setMode] = useState<'UNLOCK' | 'CREATE'>('CREATE');
  const [selectedId, setSelectedId] = useState<string>('');
  const [displayName, setDisplayName] = useState('');
  const [role, setRole] = useState<'GHARANA' | 'BHU'>('GHARANA');
  const [pin, setPin] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [confirmDeleteAccount, setConfirmDeleteAccount] = useState(false);

  const s = I18N[locale];
  const isUrdu = locale === 'ur';

  useEffect(() => {
    let mounted = true;
    tibbDb.accounts.toArray().then((list) => {
      if (!mounted) return;
      setAccounts(list);
      if (list.length > 0) {
        setSelectedId(list[0].accountId);
        setMode('UNLOCK');
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (mode === 'CREATE') {
        const session = await createAccount({
          displayName: displayName || (role === 'BHU' ? 'BHU Duty Station' : 'My Gharana Vault'),
          role,
          pin,
        });
        onUnlocked(session);
      } else {
        const session = await unlockAccount(selectedId, pin);
        onUnlocked(session);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      dir={isUrdu ? 'rtl' : 'ltr'}
      className="min-h-dvh bg-transparent text-[var(--ink)] flex flex-col justify-between px-4 sm:px-8 pt-[calc(1rem+var(--sat))] pb-[calc(1rem+var(--sab))]"
    >
      <header className="w-full max-w-6xl mx-auto flex items-center justify-between gap-4">
        <div className="flex items-baseline gap-2.5">
          <span className="font-display text-2xl sm:text-3xl font-semibold tracking-tight">tibb.</span>
          <span className="font-urdu urdu-safe text-xl text-[var(--accent)]" dir="rtl">
            طب
          </span>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-full bg-[var(--surface)] border border-[var(--border)]">
          {(
            [
              ['en', 'EN'],
              ['ur', 'اردو'],
              ['roman', 'Roman'],
            ] as const
          ).map(([code, label]) => (
            <button
              key={code}
              type="button"
              onClick={() => onChangeLocale(code)}
              className={`min-h-[36px] px-3.5 rounded-full text-xs font-medium transition-colors ${
                locale === code ? 'azure-pill-active font-semibold' : 'text-[var(--muted)] hover:text-[var(--ink)]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </header>

      <div className="w-full max-w-6xl mx-auto my-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-6 plum-hero-card rounded-[32px] p-6 sm:p-8 space-y-5 stagger-item">
          <div className="flex flex-col sm:flex-row items-center gap-5">
            <div className="shrink-0">
              <HeroGroundingClay className="w-36 sm:w-40 aspect-[3/4]" />
            </div>
            <div>
              <h1
                className={`font-display text-3xl sm:text-4xl font-medium tracking-tight text-white leading-[1.12] ${
                  isUrdu ? 'font-urdu text-3xl leading-[1.7]' : ''
                }`}
              >
                {s.appName}
              </h1>
              <p
                className={`mt-2.5 text-base sm:text-lg text-[#F3EEFC] leading-snug ${
                  isUrdu ? 'font-urdu text-lg leading-[1.9]' : ''
                }`}
              >
                {s.authHeadline}
              </p>
              <p
                className={`mt-2 text-xs sm:text-sm leading-relaxed text-[#D7C8F6] ${
                  isUrdu ? 'font-urdu text-sm leading-[1.9]' : ''
                }`}
              >
                {s.authSubline}
              </p>
            </div>
          </div>

          <div className="border-t border-white/15 pt-4 space-y-2 text-xs text-[#E4DAF9]">
            <div className="flex items-start gap-2.5">
              <ShieldCheck className="h-4 w-4 mt-0.5 text-[#D7C8F6] shrink-0" strokeWidth={1.75} />
              <span className={isUrdu ? 'font-urdu text-sm leading-[1.8]' : ''}>{s.authFeature1}</span>
            </div>
            <div className="flex items-start gap-2.5">
              <Lock className="h-4 w-4 mt-0.5 text-[#D7C8F6] shrink-0" strokeWidth={1.75} />
              <span className={isUrdu ? 'font-urdu text-sm leading-[1.8]' : ''}>{s.authFeature2}</span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-6 glass-panel rounded-[28px] p-6 sm:p-8 shadow-xl stagger-item">
          <div className="flex items-center justify-between gap-4 border-b border-[var(--border)] pb-4">
            <h2 className={`font-display text-xl font-medium ${isUrdu ? 'font-urdu text-2xl' : ''}`}>
              {mode === 'UNLOCK' ? s.unlockVaultTitle : s.createVaultTitle}
            </h2>
            {accounts.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setError('');
                  setPin('');
                  setMode(mode === 'UNLOCK' ? 'CREATE' : 'UNLOCK');
                }}
                className="min-h-[40px] inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent)] hover:underline whitespace-nowrap shrink-0"
              >
                {mode === 'UNLOCK' ? (
                  <>
                    <Plus className="h-3.5 w-3.5" /> {s.newAccountBtn}
                  </>
                ) : (
                  <>
                    <UserCheck className="h-3.5 w-3.5" /> {s.existingAccountsBtn} ({accounts.length})
                  </>
                )}
              </button>
            )}
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-5">
            {mode === 'UNLOCK' ? (
              <div>
                <label className="block text-xs font-medium text-[var(--muted)] mb-2">
                  {s.selectAccountLabel}
                </label>
                <div className="grid grid-cols-1 gap-2">
                  {accounts.map((acc) => (
                    <button
                      key={acc.accountId}
                      type="button"
                      onClick={() => {
                        setSelectedId(acc.accountId);
                        setConfirmDeleteAccount(false);
                      }}
                      className={`min-h-[48px] flex items-center justify-between rounded-2xl border px-4 py-2.5 transition-colors ${
                        selectedId === acc.accountId
                          ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                          : 'border-[var(--border)] hover:bg-[var(--surface-muted)]/50'
                      }`}
                    >
                      <span className="text-sm font-medium">{acc.displayName}</span>
                      <span className="text-xs text-[var(--muted)]">
                        {acc.role === 'BHU' ? s.bhuMode : s.gharanaMode}
                      </span>
                    </button>
                  ))}
                </div>
                {selectedId && (
                  <div className="mt-2.5 flex items-center justify-end">
                    {!confirmDeleteAccount ? (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteAccount(true)}
                        className="text-xs font-medium text-[#D92D45] hover:underline inline-flex items-center gap-1"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        {isUrdu ? 'منتخب اکاؤنٹ حذف کریں' : 'Delete Selected Account'}
                      </button>
                    ) : (
                      <div className="flex items-center gap-2 rounded-xl border border-[#D92D45]/40 bg-[#D92D45]/10 px-3 py-1.5 text-xs">
                        <span className="text-[#D92D45] font-medium">
                          {isUrdu ? 'اکاؤنٹ اور ڈیٹا مستقل حذف کریں؟' : 'Erase this vault permanently?'}
                        </span>
                        <button
                          type="button"
                          onClick={async () => {
                            await wipeAccountData(selectedId);
                            const remaining = accounts.filter((a) => a.accountId !== selectedId);
                            setAccounts(remaining);
                            setConfirmDeleteAccount(false);
                            setPin('');
                            if (remaining.length > 0) {
                              setSelectedId(remaining[0].accountId);
                            } else {
                              setSelectedId('');
                              setMode('CREATE');
                            }
                          }}
                          className="px-2.5 py-1 rounded-lg bg-[#D92D45] text-white font-semibold"
                        >
                          {isUrdu ? 'ہاں، حذف کریں' : 'Confirm'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteAccount(false)}
                          className="px-2 py-1 text-[var(--muted)]"
                        >
                          {isUrdu ? 'نہیں' : 'Cancel'}
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <>
                <div>
                  <label className="block text-xs font-medium text-[var(--muted)] mb-2">
                    {s.workspaceRoleLabel}
                  </label>
                  <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-[var(--surface-muted)]">
                    <button
                      type="button"
                      onClick={() => setRole('GHARANA')}
                      className={`min-h-[44px] rounded-xl text-sm font-medium transition-colors ${
                        role === 'GHARANA' ? 'azure-pill-active' : 'text-[var(--muted)]'
                      }`}
                    >
                      {s.gharanaMode}
                    </button>
                    <button
                      type="button"
                      onClick={() => setRole('BHU')}
                      className={`min-h-[44px] rounded-xl text-sm font-medium transition-colors ${
                        role === 'BHU' ? 'azure-pill-active' : 'text-[var(--muted)]'
                      }`}
                    >
                      {s.bhuMode}
                    </button>
                  </div>
                </div>

                <div>
                  <label htmlFor="vault-name" className="block text-xs font-medium text-[var(--muted)] mb-1.5">
                    {s.accountNameLabel}
                  </label>
                  <input
                    id="vault-name"
                    type="text"
                    required
                    maxLength={60}
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder={role === 'BHU' ? s.accountNamePlaceholderBhu : s.accountNamePlaceholderGharana}
                    className="w-full min-h-[44px] rounded-xl ui-input px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
                  />
                </div>
              </>
            )}

            <div>
              <label htmlFor="vault-pin" className="block text-xs font-medium text-[var(--muted)] mb-1.5">
                {mode === 'CREATE' ? s.pinLabelCreate : s.pinLabelUnlock}
              </label>
              <input
                id="vault-pin"
                type="password"
                inputMode="numeric"
                pattern="\d{4,8}"
                required
                minLength={4}
                maxLength={8}
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
                placeholder={s.pinPlaceholder}
                className="w-full min-h-[44px] rounded-xl ui-input px-3.5 py-2 font-mono-tabular text-base tracking-widest focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
              />
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-xl border border-[#D92D45]/35 bg-[#D92D45]/10 px-3.5 py-2.5 text-xs text-[#D92D45] dark:text-[#FCA5A5]"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={busy}
              className="w-full min-h-[50px] rounded-full azure-pill-active disabled:opacity-60 text-sm font-semibold tactile-press"
            >
              {busy ? s.derivingKey : mode === 'CREATE' ? s.createBtn : s.unlockBtn}
            </button>
          </form>
        </div>
      </div>

      <footer className="w-full max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-3 text-xs tracking-wider uppercase text-[var(--muted)]">
        <span>WHO IMCI · ETAT · DRAP GUARDED</span>
        <div className="flex items-center gap-4">
          {onOpenLegalModal && (
            <button type="button" onClick={onOpenLegalModal} className="underline hover:text-[var(--ink)] uppercase min-h-[36px]">
              {isUrdu ? 'رازداری اور شرائط' : 'Privacy & Terms'}
            </button>
          )}
          <span>{s.careMadeSimple}</span>
        </div>
      </footer>
    </div>
  );
};
