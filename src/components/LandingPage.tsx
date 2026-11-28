import React, { useState } from 'react';
import {
  ArrowRight,
  ChevronDown,
  Lock,
  Moon,
  PhoneCall,
  ShieldCheck,
  Sun,
  X,
} from 'lucide-react';
import { AppLocale } from '../data/trilingual';
import { unlockOfflineAudio } from '../engine/audioFeedback';
import {
  BotanicalBookClay,
  CalmFlameClay,
  HeroGroundingClay,
  MoonPebbleClay,
  StackedStonesClay,
  SunPebbleClay,
} from './FacelessClayArt';

interface LandingPageProps {
  locale: AppLocale;
  onChangeLocale: (locale: AppLocale) => void;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  hasProfiles: boolean;
  onBeginRegistration: () => void;
  onEnterWorkspace: () => void;
  onOpenPinVault: () => void;
  onOpenLegalModal: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  locale,
  onChangeLocale,
  darkMode,
  onToggleDarkMode,
  hasProfiles,
  onBeginRegistration,
  onEnterWorkspace,
  onOpenPinVault,
  onOpenLegalModal,
}) => {
  const isUrdu = locale === 'ur';
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [emergencySheetOpen, setEmergencySheetOpen] = useState(false);

  const copy = {
    en: {
      badge: '100% Offline Family Health Companion',
      headline: 'Your Health, In Perfect Tibb',
      subline: 'Calm symptom triage, live first-aid timers, daily vitals, and offline hospital routing.',
      primaryCta: hasProfiles ? 'Open Health Hub' : 'Explore Care',
      secondaryCta: hasProfiles ? 'Add Family Member' : 'Unlock PIN Vault',
      sosLabel: '1122 Help',
      categoriesTitle: 'Care Categories',
      categories: [
        { title: 'Energy & Vitals', sub: 'Steps, sugar & BP', Art: SunPebbleClay, wide: true },
        { title: 'Sleep & Calm', sub: 'Rest log & check-in', Art: MoonPebbleClay, wide: true },
        { title: 'Symptom Check', sub: '13 offline pathways', Art: StackedStonesClay, wide: false },
        { title: 'First-Aid Timers', sub: 'CPR & burn pacers', Art: CalmFlameClay, wide: false },
        { title: 'Desi Remedies', sub: 'Meal & habit coach', Art: BotanicalBookClay, wide: false },
      ],
      moreTitle: 'Offline Privacy & Clinical Safety',
      moreItems: [
        'All family records, weights, and lab panels stay AES-256 encrypted strictly on your device.',
        'Works without mobile data: 13 symptom categories, 18 emergency first-aid protocols, and 1122 hospital pins.',
        'Built for English, Urdu script, and Roman Urdu with zero external tracking or AI servers.',
      ],
      privacyBtn: 'Privacy & Terms',
      sosTitle: 'Emergency Support',
      sosSub: 'If someone has chest pain, trouble breathing, seizures, or heavy bleeding, call right away.',
      sosAction: 'Open Offline Triage & First Aid',
    },
    ur: {
      badge: '100 فیصد آف لائن خاندانی صحت کا ساتھی',
      headline: 'آپ کی صحت، مکمل توازن میں',
      subline: 'علامات کی محفوظ جانچ، ابتدائی امداد کے ٹائمر، روزانہ صحت اور بغیر انٹرنیٹ ہسپتال رہنمائی۔',
      primaryCta: hasProfiles ? 'ہیلتھ ہب کھولیں' : 'صحت کا سفر شروع کریں',
      secondaryCta: hasProfiles ? 'نیا فرد شامل کریں' : 'پِن والٹ کھولیں',
      sosLabel: '1122 مدد',
      categoriesTitle: 'نگہداشت کے شعبے',
      categories: [
        { title: 'توانائی اور وائٹلز', sub: 'قدم، شوگر اور بی پی', Art: SunPebbleClay, wide: true },
        { title: 'نیند اور سکون', sub: 'نیند اور روزانہ جائزہ', Art: MoonPebbleClay, wide: true },
        { title: 'علامات کی جانچ', sub: '13 آف لائن شعبے', Art: StackedStonesClay, wide: false },
        { title: 'ہنگامی ٹائمر', sub: 'سی پی آر اور سانس', Art: CalmFlameClay, wide: false },
        { title: 'دیسی علاج و غذا', sub: 'گھریلو تراکیب اور پلان', Art: BotanicalBookClay, wide: false },
      ],
      moreTitle: 'رازداری اور آف لائن تحفظ',
      moreItems: [
        'خاندان کا تمام ریکارڈ اور لیب رپورٹس صرف آپ کے فون میں AES-256 سے محفوظ رہتی ہیں۔',
        'بغیر انٹرنیٹ علامات کی جانچ، 18 ہنگامی پروٹوکولز اور قریبی ہسپتال پن نقشہ دستیاب ہے۔',
        'انگریزی، اردو اور رومن اردو میں مکمل سہولت، بغیر کسی بیرونی سرور یا اشتہار کے۔',
      ],
      privacyBtn: 'رازداری اور شرائط',
      sosTitle: 'فوری ہنگامی مدد',
      sosSub: 'اگر سینے میں درد، سانس میں رکاوٹ، جھٹکے یا شدید خون بہنا ہو تو فوراً کال کریں۔',
      sosAction: 'آف لائن طبی امداد کھولیں',
    },
    roman: {
      badge: '100% Offline Family Health Companion',
      headline: 'Aap ki Sehat, Mukammal Tibb Mein',
      subline: 'Alamaat ki hifazati jaanch, first-aid timers, rozana vitals aur offline haspatal pin map.',
      primaryCta: hasProfiles ? 'Health Hub Kholein' : 'Explore Care',
      secondaryCta: hasProfiles ? 'Naya Fard Shamil Karein' : 'PIN Vault Kholein',
      sosLabel: '1122 Madad',
      categoriesTitle: 'Care Categories',
      categories: [
        { title: 'Energy & Vitals', sub: 'Qadam, sugar aur BP', Art: SunPebbleClay, wide: true },
        { title: 'Sleep & Calm', sub: 'Neend aur daily check', Art: MoonPebbleClay, wide: true },
        { title: 'Symptom Check', sub: '13 offline shobay', Art: StackedStonesClay, wide: false },
        { title: 'First-Aid Timers', sub: 'CPR aur saans pacer', Art: CalmFlameClay, wide: false },
        { title: 'Desi Remedies', sub: 'Gharelu ilaj aur diet', Art: BotanicalBookClay, wide: false },
      ],
      moreTitle: 'Privacy aur Offline Hifazat',
      moreItems: [
        'Family ka sara data aur lab readings sirf aap ke phone mein AES-256 encrypted rehti hain.',
        'Baghair internet 13 symptom categories, 18 emergency first-aid guides aur 1122 hospital pins.',
        'English, Urdu aur Roman Urdu mein tez aur aasaan istemal.',
      ],
      privacyBtn: 'Privacy & Terms',
      sosTitle: 'Emergency Support',
      sosSub: 'Agar seenay mein dard, saans rukna, dauray ya tez khoon behna ho toh fauran call karein.',
      sosAction: 'Offline First Aid Kholein',
    },
  }[locale];

  const handlePrimary = () => {
    unlockOfflineAudio();
    if (hasProfiles) {
      onEnterWorkspace();
    } else {
      onBeginRegistration();
    }
  };

  return (
    <div
      dir={isUrdu ? 'rtl' : 'ltr'}
      className="min-h-screen bg-transparent text-[var(--ink)] flex flex-col justify-between relative overflow-x-hidden transition-colors duration-300"
    >
      {/* Clean Single-Row Launch Header */}
      <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--bg)]/88 backdrop-blur-md" style={{ paddingTop: 'env(safe-area-inset-top)' }}>
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-baseline gap-1.5 shrink-0">
            <span className="font-display text-2xl font-semibold tracking-tight text-[var(--ink)]">tibb.</span>
            <span className="font-urdu urdu-safe text-base text-[var(--accent)] hidden sm:inline" dir="rtl" lang="ur">
              طب
            </span>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
            <div className="inline-flex items-center gap-0.5 p-1 rounded-full border border-[var(--border)] bg-[var(--surface)]/90">
              {(
                [
                  ['en', 'EN'],
                  ['ur', 'اردو'],
                  ['roman', 'Rom'],
                ] as const
              ).map(([code, label]) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => onChangeLocale(code)}
                  className={`min-h-[34px] px-2.5 sm:px-3 rounded-full text-xs font-medium transition-colors whitespace-nowrap ${
                    locale === code ? 'azure-pill-active font-semibold' : 'text-[var(--muted)] hover:text-[var(--ink)]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={onToggleDarkMode}
              aria-label="Toggle theme"
              className="min-h-[40px] min-w-[40px] rounded-full border border-[var(--border)] bg-[var(--surface)]/90 inline-flex items-center justify-center tactile-press shrink-0"
            >
              {darkMode ? <Sun className="h-4 w-4 text-[var(--accent)]" /> : <Moon className="h-4 w-4 text-[var(--accent)]" />}
            </button>

            <button
              type="button"
              onClick={() => {
                unlockOfflineAudio();
                setEmergencySheetOpen(true);
              }}
              className="min-h-[40px] px-3.5 sm:px-4 rounded-full border border-[#D92D45]/45 bg-[#D92D45]/10 text-[#D92D45] dark:text-[#FCA5A5] hover:bg-[#D92D45] hover:text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors tactile-press"
            >
              <PhoneCall className="h-3.5 w-3.5 shrink-0" />
              <span>{copy.sosLabel}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Focal Stage: Royal Plum Hero + Visual Care Categories */}
      <main className="max-w-6xl mx-auto w-full px-4 sm:px-6 py-6 sm:py-10 space-y-6 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {/* Panel 1 Inspired Hero Card */}
          <section className="lg:col-span-5 plum-hero-card rounded-[32px] p-6 sm:p-8 flex flex-col justify-between gap-5 stagger-item">
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <span className="font-display text-xl font-semibold tracking-tight text-white">tibb.</span>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#D7C8F6]">
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                  <span className="whitespace-normal break-words">{copy.badge}</span>
                </span>
              </div>

              <div className="space-y-2.5 pt-1 text-center lg:text-start">
                <h1
                  className={`font-display font-medium tracking-tight text-white leading-[1.08] ${
                    isUrdu ? 'font-urdu urdu-safe text-3xl sm:text-4xl leading-[1.7]' : 'text-3xl sm:text-4xl'
                  }`}
                >
                  {copy.headline}
                </h1>
                <p
                  className={`text-xs sm:text-sm text-[#D7C8F6] leading-relaxed ${
                    isUrdu ? 'font-urdu urdu-safe text-sm leading-[1.9]' : ''
                  }`}
                >
                  {copy.subline}
                </p>
              </div>
            </div>

            <div className="my-auto flex items-center justify-center py-1">
              <HeroGroundingClay className="w-full max-w-[232px] aspect-[3/4] mx-auto" />
            </div>

            <div className="flex flex-col sm:flex-row lg:flex-col xl:flex-row items-stretch sm:items-center gap-2.5">
              <button
                type="button"
                onClick={handlePrimary}
                className="min-h-[48px] px-6 rounded-full bg-white text-[#22143A] hover:bg-[#F3EEFC] text-sm font-semibold inline-flex items-center justify-center gap-2 shadow-lg tactile-press flex-1"
              >
                <span>{copy.primaryCta}</span>
                <ArrowRight className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={hasProfiles ? onBeginRegistration : onOpenPinVault}
                className="min-h-[48px] px-5 rounded-full bg-white/12 hover:bg-white/20 border border-white/20 text-white text-xs sm:text-sm font-medium inline-flex items-center justify-center gap-2 tactile-press"
              >
                <Lock className="h-3.5 w-3.5" />
                <span>{copy.secondaryCta}</span>
              </button>
            </div>
          </section>

          {/* Panel 2 Inspired Visual Care Categories Grid */}
          <section className="lg:col-span-7 glass-panel rounded-[32px] p-5 sm:p-7 flex flex-col justify-between gap-4 stagger-item">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className={`font-display text-lg sm:text-xl font-semibold text-[var(--ink)] ${isUrdu ? 'font-urdu urdu-safe' : ''}`}>
                  {copy.categoriesTitle}
                </h2>
                <p className="text-xs text-[var(--muted)] mt-0.5">
                  {isUrdu ? 'تمام سہولیات بغیر انٹرنیٹ دستیاب ہیں' : 'Tap any pathway to begin offline care'}
                </p>
              </div>
              <button
                type="button"
                onClick={handlePrimary}
                className="min-h-[38px] px-3.5 rounded-full ui-btn-secondary text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 tactile-press"
              >
                <span>{isUrdu ? 'سب دیکھیں' : 'View all'}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-6 gap-3.5 flex-1">
              {copy.categories.map((cat, idx) => {
                const Art = cat.Art;
                return (
                  <button
                    key={cat.title}
                    type="button"
                    onClick={handlePrimary}
                    style={{ animationDelay: `${idx * 45}ms` }}
                    className={`stagger-item group relative overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] hover:border-[var(--accent)] p-3.5 flex flex-col items-center justify-between gap-2.5 text-center transition-all tactile-press h-full ${
                      cat.wide ? 'sm:col-span-3 min-h-[196px]' : 'sm:col-span-2 min-h-[184px]'
                    }`}
                  >
                    <span className="absolute top-3 right-3 z-10 w-7 h-7 rounded-full bg-[var(--surface)]/90 border border-[var(--border)] text-[var(--accent)] inline-flex items-center justify-center group-hover:bg-[var(--cta-bg)] group-hover:text-[var(--cta-text)] transition-colors shadow-xs">
                      <ArrowRight className="h-3.5 w-3.5 -rotate-45" />
                    </span>
                    <div className="w-full flex items-center justify-center overflow-hidden rounded-xl">
                      <Art className={cat.wide ? 'w-full h-28' : 'w-full h-24'} />
                    </div>
                    <div className="w-full px-1">
                      <div className={`text-sm font-semibold text-[var(--ink)] truncate ${isUrdu ? 'font-urdu urdu-safe text-base' : ''}`}>
                        {cat.title}
                      </div>
                      <div className="text-xs text-[var(--muted)] truncate mt-0.5">{cat.sub}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        </div>

        {/* Collapsed-by-Default Offline Details Accordion */}
        <section className="glass-panel rounded-2xl overflow-hidden">
          <button
            type="button"
            aria-expanded={detailsOpen}
            onClick={() => setDetailsOpen((o) => !o)}
            className="w-full min-h-[52px] px-5 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-[var(--surface-muted)]/40 transition-colors"
          >
            <span className={`text-sm font-semibold ${isUrdu ? 'font-urdu urdu-safe text-base' : ''}`}>
              {copy.moreTitle}
            </span>
            <ChevronDown
              className={`h-4 w-4 text-[var(--muted)] shrink-0 transition-transform duration-200 ${
                detailsOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          {detailsOpen && (
            <div className="px-5 pb-5 pt-2 border-t border-[var(--border)] space-y-2 text-xs text-[var(--muted)] animate-dropdown-enter">
              {copy.moreItems.map((item) => (
                <p key={item} className={`leading-relaxed ${isUrdu ? 'font-urdu urdu-safe text-sm' : ''}`}>
                  • {item}
                </p>
              ))}
            </div>
          )}
        </section>
      </main>

      <footer className="max-w-6xl mx-auto w-full px-4 sm:px-6 py-5 border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-4 text-xs text-[var(--muted)] relative z-10" style={{ paddingBottom: 'max(1.25rem, env(safe-area-inset-bottom))' }}>
        <span>tibb. · طب · Offline-First Healthcare</span>
        <button type="button" onClick={onOpenLegalModal} className="underline hover:text-[var(--ink)] font-medium min-h-[36px]">
          {copy.privacyBtn}
        </button>
      </footer>

      {/* Clean Emergency Quick Sheet */}
      {emergencySheetOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={copy.sosTitle}
          className="fixed inset-0 z-50 bg-[#140C26]/75 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-5 shadow-2xl animate-modal-enter">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <h3 className="font-display text-lg font-semibold text-[#D92D45] dark:text-[#FCA5A5] flex items-center gap-2">
                  <PhoneCall className="h-4 w-4" />
                  <span>{copy.sosTitle}</span>
                </h3>
                <p className="text-xs text-[var(--muted)] leading-relaxed">{copy.sosSub}</p>
              </div>
              <button
                type="button"
                aria-label="Close emergency panel"
                onClick={() => setEmergencySheetOpen(false)}
                className="w-10 h-10 rounded-full border border-[var(--border)] flex items-center justify-center shrink-0"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {[
                { label: 'Rescue 1122', tel: '1122' },
                { label: 'Edhi 115', tel: '115' },
                { label: 'Chhipa 1020', tel: '1020' },
                { label: 'Sehat 1166', tel: '1166' },
              ].map((line) => (
                <a
                  key={line.tel}
                  href={`tel:${line.tel}`}
                  className="min-h-[44px] rounded-xl bg-[#D92D45] hover:bg-[#B82035] text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
                >
                  <PhoneCall className="h-3.5 w-3.5" />
                  <span>{line.label}</span>
                </a>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                unlockOfflineAudio();
                setEmergencySheetOpen(false);
                if (hasProfiles) {
                  onEnterWorkspace();
                } else {
                  onBeginRegistration();
                }
              }}
              className="w-full min-h-[46px] rounded-full azure-pill-active text-xs font-semibold"
            >
              {copy.sosAction}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
