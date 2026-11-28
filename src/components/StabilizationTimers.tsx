import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  Droplets,
  Flame,
  HeartPulse,
  LifeBuoy,
  Pause,
  Play,
  RotateCcw,
  ShieldAlert,
  SlidersHorizontal,
  Volume2,
  VolumeX,
  Wind,
} from 'lucide-react';
import { playClinicalChime, playCprBeatTick, unlockOfflineAudio } from '../engine/audioFeedback';
import type { EmergencyCategory } from '../engine/triageEngine';

export type TimerKey =
  | 'CPR_110'
  | 'DROWNING_BREATH'
  | 'CHOKING_5X5'
  | 'BURN'
  | 'SEIZURE'
  | 'BLEEDING'
  | 'SUGAR'
  | 'HEART'
  | 'CALM';

interface StabilizationTimersProps {
  emergencyCategory?: EmergencyCategory | null;
  conditionId?: string | null;
  initialTool?: TimerKey;
  lang: 'en' | 'ur';
  defaultCollapsed?: boolean;
}

const FORMAT_MM_SS = (sec: number) => {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
};

interface StabilizerClayVisualProps {
  tool: TimerKey;
  cprPhaseDown: boolean;
  cprRunning: boolean;
  cprBeatCount: number;
  drownBreathingPhase: boolean;
  drownRunning: boolean;
  chokeStep: number;
  chokeRunning: boolean;
  burnRunning: boolean;
  seizureRunning: boolean;
  bleedRunning: boolean;
  sugarRunning: boolean;
  calmActive: boolean;
  calmPhaseCode: 'INHALE_1' | 'INHALE_2' | 'EXHALE' | 'IDLE';
  calmScale: number;
  heartRunning: boolean;
  isUr: boolean;
}

/**
 * Strictly Faceless 3D Matte Clay Video Demonstration Stage.
 * Zero facial features (no eyes, nose, mouth). Synchronized live with each stabilizer timer.
 */
const StabilizerClayVisual: React.FC<StabilizerClayVisualProps> = ({
  tool,
  cprPhaseDown,
  cprRunning,
  cprBeatCount,
  drownBreathingPhase,
  drownRunning,
  chokeStep,
  chokeRunning,
  burnRunning,
  seizureRunning,
  bleedRunning,
  sugarRunning,
  calmActive,
  calmPhaseCode,
  calmScale,
  heartRunning,
  isUr,
}) => {
  // Subtle idle preview phase for CPR & Drowning & Choking when user opens screen before tapping Start
  const [previewPhase, setPreviewPhase] = useState(0);
  useEffect(() => {
    if (cprRunning || drownRunning || chokeRunning) return;
    if (tool !== 'CPR_110' && tool !== 'DROWNING_BREATH' && tool !== 'CHOKING_5X5') return;
    const id = window.setInterval(() => {
      setPreviewPhase((p) => (p + 1) % 6);
    }, 650);
    return () => window.clearInterval(id);
  }, [tool, cprRunning, drownRunning, chokeRunning]);

  const effectiveCprDown = cprRunning ? cprPhaseDown : tool === 'CPR_110' && previewPhase % 2 === 1;
  const effectiveDrownInhale = drownRunning
    ? drownBreathingPhase
    : tool === 'DROWNING_BREATH' && previewPhase < 3;
  const effectiveChokeStep = chokeRunning ? chokeStep : tool === 'CHOKING_5X5' ? previewPhase : 0;

  if (tool === 'CALM') {
    const circleTitle =
      calmPhaseCode === 'INHALE_1'
        ? isUr
          ? 'ناک سے سانس لیں'
          : 'Inhale (Nose)'
        : calmPhaseCode === 'INHALE_2'
          ? isUr
            ? 'مزید سانس اندر لیں!'
            : 'Inhale More!'
          : calmPhaseCode === 'EXHALE'
            ? isUr
              ? 'منہ سے آہستہ نکالیں'
              : 'Exhale (Mouth)'
            : isUr
              ? 'شروع کریں'
              : 'Double Inhale · Exhale';

    const circleSub =
      calmPhaseCode === 'INHALE_1'
        ? isUr ? 'پہلا سانس' : '1st Sip In'
        : calmPhaseCode === 'INHALE_2'
          ? isUr ? 'دوسرا پورا سانس' : 'Top-Up Fill'
          : calmPhaseCode === 'EXHALE'
            ? isUr ? 'لمبا آہستہ سانس' : 'Long Slow Out'
            : isUr ? '2 سانس اندر · 1 باہر' : 'Tap Start Pacer';

    const isTopUp = calmPhaseCode === 'INHALE_2';

    return (
      <div className="w-full sm:w-60 h-48 rounded-3xl bg-gradient-to-b from-[#FAF7FF] to-[#EFE8FA] dark:from-[#21133A] dark:to-[#160C28] border border-[var(--border)] shadow-sm flex flex-col items-center justify-between py-2.5 px-3 relative overflow-hidden shrink-0">
        {/* Top live action instruction */}
        <div className="text-center z-10">
          <div className="text-[11px] font-extrabold text-[var(--accent)] tracking-tight">
            {circleTitle}
          </div>
          <div className="text-[9.5px] font-semibold text-[var(--muted)]">{circleSub}</div>
        </div>

        {/* Guided Seated Clay Figure with Animated Ribcage & Airflow Arrows (not just a circle) */}
        <svg viewBox="0 0 180 112" className="w-full h-28 z-10" aria-hidden="true">
          <defs>
            <radialGradient id="calmSkin" cx="35%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#FFFBF8" />
              <stop offset="100%" stopColor="#DFC9BE" />
            </radialGradient>
            <linearGradient id="calmBody" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#A78BFA" />
              <stop offset="100%" stopColor="#4A2B7A" />
            </linearGradient>
          </defs>
          {/* Expanding/Contracting Calm Aura behind chest */}
          <circle
            cx="90"
            cy="64"
            r={30 * calmScale}
            fill={isTopUp ? '#9333EA' : '#6D48C7'}
            opacity={calmActive ? 0.18 : 0.1}
            className="transition-all duration-150"
          />
          {/* Seated cross-legged mat */}
          <ellipse cx="90" cy="99" rx="52" ry="7" fill="#2C194D" opacity="0.14" />
          {/* Crossed legs */}
          <path d="M56 92C68 83 112 83 124 92C112 99 68 99 56 92Z" fill="#6D48C7" />
          {/* Breathing Torso that visibly expands & lifts */}
          <g
            transform={`translate(90, 68) scale(${0.92 + (calmScale - 0.8) * 0.35}) translate(-90, -68)`}
            className="transition-transform duration-150"
          >
            <path d="M70 86C68 58 76 46 90 46C104 46 112 58 110 86Z" fill="url(#calmBody)" />
            {/* Animated Lung / Chest Expansion Indicator */}
            <ellipse
              cx="90"
              cy="65"
              rx={11 * calmScale}
              ry={9 * calmScale}
              fill="#EDE9FE"
              opacity="0.72"
            />
          </g>
          {/* Faceless Head */}
          <circle cx="90" cy="30" r="11.5" fill="url(#calmSkin)" />
          <path d="M79 29C79 20 85 16 91 17C96 18 100 22 100 27C94 25 85 26 79 29Z" fill="#2C194D" />
          {/* Clear Airflow Direction Arrows */}
          {(calmPhaseCode === 'INHALE_1' || calmPhaseCode === 'INHALE_2') && (
            <g stroke="#059669" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <path d="M132 42V22" />
              <path d="M127 27L132 21L137 27" />
              <text x="142" y="34" fontSize="8.5" fontWeight="800" fill="#059669" stroke="none">
                {isUr ? 'اندر' : 'IN'}
              </text>
            </g>
          )}
          {calmPhaseCode === 'EXHALE' && (
            <g stroke="#D97706" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <path d="M132 22V44" />
              <path d="M127 39L132 45L137 39" />
              <text x="142" y="36" fontSize="8.5" fontWeight="800" fill="#D97706" stroke="none">
                {isUr ? 'باہر' : 'OUT'}
              </text>
            </g>
          )}
        </svg>

        {/* Bottom step indicator strip */}
        <div className="flex items-center justify-center gap-1.5 text-[9.5px] font-bold z-10">
          <span
            className={`px-1.5 py-0.5 rounded-md ${
              calmPhaseCode === 'INHALE_1'
                ? 'bg-[#2C194D] text-white'
                : 'bg-[var(--surface-muted)] text-[var(--muted)]'
            }`}
          >
            {isUr ? '1. ناک سے سانس' : '1. Nose In'}
          </span>
          <span
            className={`px-1.5 py-0.5 rounded-md ${
              calmPhaseCode === 'INHALE_2'
                ? 'bg-purple-700 text-white'
                : 'bg-[var(--surface-muted)] text-[var(--muted)]'
            }`}
          >
            {isUr ? '2. مزید اندر' : '2. Top-Up'}
          </span>
          <span
            className={`px-1.5 py-0.5 rounded-md ${
              calmPhaseCode === 'EXHALE'
                ? 'bg-[#4A2B7A] text-white'
                : 'bg-[var(--surface-muted)] text-[var(--muted)]'
            }`}
          >
            {isUr ? '3. آہستہ باہر' : '3. Slow Out'}
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full sm:w-60 h-48 rounded-3xl bg-gradient-to-b from-[#FAF7FF] to-[#EFE8FA] dark:from-[#21133A] dark:to-[#160C28] border border-[var(--border)] shadow-sm flex flex-col items-center justify-center relative shrink-0 overflow-hidden">
      <svg viewBox="0 0 200 140" className="w-full h-full" aria-hidden="true">
        <defs>
          <radialGradient id="claySkinStab" cx="34%" cy="28%" r="72%">
            <stop offset="0%" stopColor="#FFFBF8" />
            <stop offset="68%" stopColor="#F1E2DA" />
            <stop offset="100%" stopColor="#D6BFB5" />
          </radialGradient>
          <radialGradient id="clayBodyGrad" cx="36%" cy="30%" r="72%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="58%" stopColor="#E4DCFA" />
            <stop offset="100%" stopColor="#B8A3E4" />
          </radialGradient>
          <linearGradient id="clayPantsLight" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#EDE6FC" />
            <stop offset="100%" stopColor="#9E84D6" />
          </linearGradient>
          <radialGradient id="clayPlumGrad" cx="35%" cy="28%" r="72%">
            <stop offset="0%" stopColor="#8562CC" />
            <stop offset="55%" stopColor="#4B2C84" />
            <stop offset="100%" stopColor="#261346" />
          </radialGradient>
          <linearGradient id="clayPlumDark" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#5D4288" />
            <stop offset="100%" stopColor="#241242" />
          </linearGradient>
          <radialGradient id="clayAlertGrad" cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#FF8A9A" />
            <stop offset="60%" stopColor="#D92D45" />
            <stop offset="100%" stopColor="#8F1324" />
          </radialGradient>
          <radialGradient id="clayWaterGrad" cx="35%" cy="30%" r="75%">
            <stop offset="0%" stopColor="#BAE6FD" />
            <stop offset="65%" stopColor="#0284C7" />
            <stop offset="100%" stopColor="#075985" />
          </radialGradient>
        </defs>

        {tool === 'CPR_110' && (
          <g>
            {/* Firm floor mat shadow */}
            <ellipse cx="102" cy="126" rx="84" ry="8" fill="#2C194D" opacity="0.13" />

            {/* Supine Victim: Tilted airway head + neck + contoured chest + bilateral legs & shoes */}
            <g>
              {/* Victim legs & sneakers */}
              <path d="M114 112L152 114" stroke="url(#clayPantsLight)" strokeWidth="13" strokeLinecap="round" />
              <ellipse cx="155" cy="113" rx="6" ry="8" fill="#FFFFFF" stroke="#8C71C7" strokeWidth="1.4" />
              {/* Victim pelvis & back */}
              <path
                d={
                  effectiveCprDown
                    ? 'M54 103C68 100 100 100 116 105V119H54Z'
                    : 'M54 97C68 93 100 93 116 99V119H54Z'
                }
                fill="url(#clayBodyGrad)"
                className="transition-all duration-100"
              />
              {/* Resting victim arm alongside body */}
              <path d="M62 115H106" stroke="url(#claySkinStab)" strokeWidth="7" strokeLinecap="round" />
              {/* Victim neck + airway-tilted faceless head + hair cap */}
              <rect x="46" y="102" width="11" height="8" rx="4" fill="url(#claySkinStab)" />
              <circle cx="37" cy="105" r="11" fill="url(#claySkinStab)" />
              <path d="M26 105C26 97 31 93 38 94C43 95 45 98 44 102C38 101 32 103 29 109Z" fill="url(#clayPlumDark)" />
              {/* Center sternum compression target ring */}
              <ellipse
                cx="82"
                cy={effectiveCprDown ? 102 : 96}
                rx={effectiveCprDown ? 13 : 9}
                ry={effectiveCprDown ? 5.5 : 4}
                fill="#D92D45"
                opacity={effectiveCprDown ? 0.45 : 0.22}
                className="transition-all duration-100"
              />
            </g>

            {/* Kneeling Rescuer on right with sculpted thighs, shins, locked elbows & interlocked 2-hand heel lock */}
            <g transform={`translate(0, ${effectiveCprDown ? 6.5 : 0})`} className="transition-transform duration-100">
              {/* Kneeling lower legs & shoes behind victim */}
              <path d="M132 95L162 116L138 122" stroke="url(#clayPlumDark)" strokeWidth="11.5" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M126 94L154 116L128 122" stroke="url(#clayPlumGrad)" strokeWidth="12.5" strokeLinecap="round" strokeLinejoin="round" />
              <ellipse cx="163" cy="117" rx="5" ry="6.5" fill="#FFFFFF" stroke="#4B2C84" strokeWidth="1.3" />

              {/* Leaning Rescuer Torso */}
              <path d="M100 50C106 42 124 44 130 58L137 96L114 96Z" fill="url(#clayPlumGrad)" />
              {/* Neck + Faceless Head + Hair Cap */}
              <rect x="103" y="38" width="8.5" height="10" rx="4" transform="rotate(-14 103 38)" fill="url(#claySkinStab)" />
              <circle cx="103" cy="29" r="11.5" fill="url(#claySkinStab)" />
              <path d="M93 26C95 17 104 14 112 18C115 20 116 24 115 29C109 26 100 25 93 26Z" fill="url(#clayPlumDark)" />

              {/* Far & Near Locked Straight Arms: Shoulder -> Elbow Joint -> Forearm -> Wrist */}
              <path d="M103 52L91 71L80 90" stroke="url(#clayPlumDark)" strokeWidth="9.5" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M111 55L97 73L84 91" stroke="url(#clayPlumGrad)" strokeWidth="10.5" strokeLinecap="round" strokeLinejoin="round" />
              <circle cx="97" cy="73" r="5" fill="url(#clayPlumGrad)" />

              {/* Clearly Visible Interlocked Two-Hand Heel Lock on Lower-Center Sternum */}
              <g>
                {/* Bottom hand heel flat on chest */}
                <rect x="70" y="90" width="23" height="8" rx="4" fill="url(#claySkinStab)" stroke="#D92D45" strokeWidth="1.5" />
                {/* Top hand stacked over bottom heel with interlocked finger ridges */}
                <rect x="73" y="84.5" width="20" height="7.5" rx="3.7" fill="url(#clayAlertGrad)" />
                <path d="M77 88H89M78 90.5H88" stroke="#FFE4E8" strokeWidth="1.3" strokeLinecap="round" />
              </g>
            </g>

            {/* Vertical Compression Depth Gauge (5–6 cm) + Push/Recoil Prompt */}
            <line x1="16" y1="36" x2="16" y2="82" stroke="#CBD5E1" strokeWidth="3" strokeLinecap="round" />
            <line
              x1="16"
              y1={effectiveCprDown ? 54 : 38}
              x2="16"
              y2={effectiveCprDown ? 82 : 62}
              stroke="#D92D45"
              strokeWidth="4.2"
              strokeLinecap="round"
            />
            <text x="9" y="27" fontSize="8.5" fontWeight="800" fill="#D92D45">
              5–6 cm
            </text>
            <text
              x="54"
              y="19"
              fontSize="10"
              fontWeight="800"
              fill={effectiveCprDown ? '#D92D45' : '#4A2B7A'}
            >
              {effectiveCprDown ? '↓ PUSH HARD' : '↑ FULL RECOIL'}
            </text>
            <text x="142" y="134" fontSize="8" fontWeight="700" fill="#4A2B7A">
              {cprRunning ? `Push #${cprBeatCount % 30 || 30}/30` : '30:2 Guide'}
            </text>
          </g>
        )}

        {tool === 'DROWNING_BREATH' && (
          <g>
            <ellipse cx="100" cy="123" rx="76" ry="8" fill="#0284C7" opacity="0.14" />
            {/* Supine victim body + bilateral legs + chest cavity */}
            <path d="M128 106H168" stroke="url(#clayPantsLight)" strokeWidth="13" strokeLinecap="round" />
            <ellipse cx="171" cy="105" rx="5.5" ry="7.5" fill="#FFFFFF" stroke="#8C71C7" strokeWidth="1.4" />
            <path d="M62 88C78 83 114 83 130 91V115H62Z" fill="url(#clayBodyGrad)" />
            {/* Tilted head & lifted jaw (open airway) */}
            <rect x="52" y="96" width="11" height="8" rx="4" transform="rotate(-12 52 96)" fill="url(#claySkinStab)" />
            <circle cx="44" cy="96" r="12" fill="url(#claySkinStab)" />
            <path d="M32 97C32 88 37 84 44 85C49 86 52 89 51 94C45 93 38 95 35 101Z" fill="url(#clayPlumDark)" />

            {/* Sculpted Rescuer Forehead-Tilt Arm + Hand */}
            <path d="M16 54L34 76" stroke="url(#clayPlumGrad)" strokeWidth="9" strokeLinecap="round" />
            <ellipse cx="38" cy="79" rx="8" ry="4.2" transform="rotate(-18 38 79)" fill="url(#claySkinStab)" stroke="#4B2C84" strokeWidth="1.2" />

            {/* Sculpted Rescuer Chin-Lift Arm + Curved Hand */}
            <path d="M34 128L51 112" stroke="url(#clayPlumGrad)" strokeWidth="9" strokeLinecap="round" />
            <ellipse cx="53" cy="108" rx="7.5" ry="4" transform="rotate(-24 53 108)" fill="url(#claySkinStab)" stroke="#4B2C84" strokeWidth="1.2" />

            {/* Visible rising / falling chest lung inflation */}
            <ellipse
              cx="96"
              cy={effectiveDrownInhale ? 84 : 93}
              rx={effectiveDrownInhale ? 26 : 16}
              ry={effectiveDrownInhale ? 13 : 6.5}
              fill="url(#clayWaterGrad)"
              opacity={effectiveDrownInhale ? 0.78 : 0.42}
              className="transition-all duration-500"
            />
            <path
              d="M50 48 C50 64, 65 78, 86 82"
              stroke="#0284C7"
              strokeWidth="3.6"
              strokeLinecap="round"
              fill="none"
              strokeDasharray="5 4"
            />
            <text x="64" y="23" fontSize="9.5" fontWeight="800" fill="#0369A1">
              {effectiveDrownInhale ? '↑ BREATH IN · CHEST RISE' : '↓ ALLOW AIR OUT'}
            </text>
          </g>
        )}

        {tool === 'CHOKING_5X5' && (
          <g>
            <ellipse cx="102" cy="128" rx="64" ry="7.5" fill="#2C194D" opacity="0.12" />

            {/* Full Standing Victim (forward-leaning torso + hips + bilateral bent legs + sneakers) */}
            <g>
              <path d="M118 89L122 108L118 125" stroke="url(#clayPantsLight)" strokeWidth="11.5" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M126 89L132 108L128 125" stroke="url(#clayBodyGrad)" strokeWidth="12.5" strokeLinecap="round" strokeLinejoin="round" />
              <ellipse cx="122" cy="126" rx="8" ry="4" fill="#5D4288" />
              <ellipse cx="132" cy="126" rx="8.5" ry="4.2" fill="#FFFFFF" stroke="#8C71C7" strokeWidth="1.4" />
              <g transform="rotate(18 122 88)">
                <path d="M111 90C110 66 115 54 124 54C133 54 137 66 133 90Z" fill="url(#clayBodyGrad)" />
                <path d="M128 60L138 72L130 82" stroke="url(#clayBodyGrad)" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
                <rect x="119" y="45" width="8" height="10" rx="4" fill="url(#claySkinStab)" />
                <circle cx="125" cy="36" r="11" fill="url(#claySkinStab)" />
                <path d="M114 35C114 26 120 22 127 23C132 24 135 28 135 33C128 31 121 33 118 40Z" fill="url(#clayPlumDark)" />
              </g>
            </g>

            {/* Full Standing Rescuer behind Victim */}
            <g>
              <path d="M62 88L58 108L56 125" stroke="url(#clayPlumDark)" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M70 88L73 108L71 125" stroke="url(#clayPlumGrad)" strokeWidth="12" strokeLinecap="round" strokeLinejoin="round" />
              <ellipse cx="60" cy="126" rx="7.5" ry="4" fill="#4B2C84" />
              <ellipse cx="75" cy="126" rx="8" ry="4.2" fill="#FFFFFF" stroke="#4B2C84" strokeWidth="1.3" />
              <path d="M56 90C55 66 61 52 71 52C81 52 85 66 81 90Z" fill="url(#clayPlumGrad)" />
              <rect x="65" y="43" width="8" height="10" rx="4" fill="url(#claySkinStab)" />
              <circle cx="71" cy="34" r="11" fill="url(#claySkinStab)" />
              <path d="M60 33C60 24 66 20 73 21C78 22 81 26 81 31C74 29 67 31 64 38Z" fill="url(#clayPlumDark)" />
            </g>

            {effectiveChokeStep < 5 ? (
              <g
                transform={`translate(${effectiveChokeStep % 2 === 0 ? 7 : 0}, 0)`}
                className="transition-transform duration-200"
              >
                {/* Sculpted Rescuer Arm delivering heel-of-hand back blow between shoulder blades */}
                <path d="M76 58L96 54L114 60" stroke="url(#clayPlumGrad)" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
                <ellipse cx="116" cy="60" rx="7.5" ry="5" fill="url(#clayAlertGrad)" />
                <path d="M98 46L107 52M96 63L106 60" stroke="#D92D45" strokeWidth="2.4" strokeLinecap="round" />
                <text x="16" y="19" fontSize="9.5" fontWeight="800" fill="#D92D45">
                  5 SHARP BACK BLOWS →
                </text>
              </g>
            ) : (
              <g
                transform={`translate(${effectiveChokeStep % 2 === 1 ? -4 : 0}, ${effectiveChokeStep % 2 === 1 ? -5 : 0})`}
                className="transition-transform duration-200"
              >
                {/* Rescuer Arms wrapped securely around Victim waist + Clenched Fist Thrust */}
                <path d="M76 62L96 76L122 76" stroke="url(#clayPlumGrad)" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
                <circle cx="126" cy="76" r="6.8" fill="url(#clayAlertGrad)" stroke="#FFE4E8" strokeWidth="1.5" />
                <path d="M134 86L126 70" stroke="#D92D45" strokeWidth="2.6" strokeLinecap="round" />
                <path d="M123 73L126 68L131 72" stroke="#D92D45" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
                <text x="16" y="19" fontSize="9.5" fontWeight="800" fill="#D92D45">
                  ↖ 5 IN &amp; UPWARD THRUSTS
                </text>
              </g>
            )}
          </g>
        )}

        {tool === 'BURN' && (
          <g transform="translate(10, 4)">
            <ellipse cx="90" cy="116" rx="56" ry="8" fill="#0284C7" opacity="0.14" />
            {/* Sculpted ceramic faucet */}
            <path d="M62 20H98C104 20 108 24 108 30V36H94V30H62Z" fill="url(#clayPlumGrad)" />
            {/* Continuous cool tap stream */}
            <path d="M101 38V88" stroke="#0284C7" strokeWidth="7.5" strokeLinecap="round" opacity={burnRunning ? 0.88 : 0.55} />
            <circle cx="92" cy={burnRunning ? 62 : 55} r="4" fill="url(#clayWaterGrad)" />
            <circle cx="110" cy={burnRunning ? 72 : 64} r="3.5" fill="url(#clayWaterGrad)" />
            {/* Sculpted arm + forearm + resting palm under stream */}
            <path d="M36 96L74 96L114 96" stroke="url(#claySkinStab)" strokeWidth="16" strokeLinecap="round" />
            <ellipse cx="122" cy="96" rx="10" ry="6.5" fill="url(#claySkinStab)" />
            <ellipse cx="101" cy="94" rx="14" ry="8" fill="#7DD3FC" opacity="0.52" />
            <text x="20" y="18" fontSize="9" fontWeight="800" fill="#0369A1">
              COOL WATER · 20 MIN
            </text>
          </g>
        )}

        {tool === 'SEIZURE' && (
          <g transform="translate(8, 4)">
            <ellipse cx="94" cy="116" rx="68" ry="8" fill="#2C194D" opacity="0.12" />
            {/* Soft cushion under head */}
            <rect x="24" y="90" width="32" height="16" rx="8" fill="url(#clayPlumGrad)" opacity="0.32" />
            {/* Recovery position legs (top knee bent forward for stability) */}
            <path d="M110 92L152 94" stroke="url(#clayPantsLight)" strokeWidth="13" strokeLinecap="round" />
            <path d="M110 88L134 74L146 98" stroke="url(#clayBodyGrad)" strokeWidth="13" strokeLinecap="round" strokeLinejoin="round" />
            {/* Side-lying torso + cradling airway arm + faceless head */}
            <path d="M58 80C72 75 104 75 116 82V104H58Z" fill="url(#clayBodyGrad)" />
            <circle cx="40" cy="84" r="12.5" fill="url(#claySkinStab)" />
            <path d="M28 84C28 75 34 71 42 72C47 73 49 76 49 81C42 80 35 82 32 88Z" fill="url(#clayPlumDark)" />
            <path d="M68 82L54 96L42 94" stroke="url(#claySkinStab)" strokeWidth="8.5" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M74 58C86 52 98 56 102 68" stroke="#6D48C7" strokeWidth="3.2" strokeLinecap="round" strokeDasharray="4 3" opacity={seizureRunning ? 0.95 : 0.5} />
            <text x="64" y="22" fontSize="9.5" fontWeight="800" fill="#4A2B7A">
              SIDE RECOVERY POSITION
            </text>
          </g>
        )}

        {tool === 'BLEEDING' && (
          <g transform="translate(8, 4)">
            <ellipse cx="94" cy="116" rx="60" ry="8" fill="#D92D45" opacity="0.14" />
            {/* Contoured injured limb */}
            <rect x="30" y="88" width="124" height="22" rx="11" fill="url(#claySkinStab)" />
            {/* Clean layered gauze pads */}
            <rect x="68" y="76" width="46" height="12" rx="5.5" fill="#FFFFFF" stroke="#D92D45" strokeWidth="2" />
            <rect x="72" y="67" width="38" height="10" rx="4.5" fill="#FFE4E8" stroke="#D92D45" strokeWidth="1.5" />
            {/* Two sculpted pressing arms & stacked pressing hands */}
            <g transform={`translate(0, ${bleedRunning ? 4.5 : 0})`} className="transition-transform duration-300">
              <path d="M62 24L82 54" stroke="url(#clayPlumGrad)" strokeWidth="11" strokeLinecap="round" />
              <path d="M122 24L102 54" stroke="url(#clayPlumDark)" strokeWidth="10.5" strokeLinecap="round" />
              <rect x="74" y="50" width="36" height="14" rx="7" fill="url(#clayAlertGrad)" />
            </g>
            <text x="48" y="18" fontSize="9.5" fontWeight="800" fill="#D92D45">
              FIRM DIRECT PRESSURE
            </text>
          </g>
        )}

        {tool === 'SUGAR' && (
          <g transform="translate(10, 4)">
            <ellipse cx="92" cy="118" rx="54" ry="8" fill="#2C194D" opacity="0.12" />
            {/* Clay stool & seated figure with full bent legs */}
            <rect x="34" y="88" width="40" height="8" rx="4" fill="url(#clayBodyGrad)" />
            <rect x="40" y="96" width="6" height="20" rx="3" fill="#B5A0E2" />
            <rect x="62" y="96" width="6" height="20" rx="3" fill="#C9B7EE" />
            <path d="M58 84L76 88L76 114" stroke="url(#clayPantsLight)" strokeWidth="12" strokeLinecap="round" strokeLinejoin="round" />
            <ellipse cx="80" cy="116" rx="8" ry="4" fill="#FFFFFF" stroke="#8C71C7" strokeWidth="1.4" />
            <path d="M40 86C39 60 44 48 54 48C64 48 69 60 66 86Z" fill="url(#clayBodyGrad)" />
            <circle cx="54" cy="34" r="12" fill="url(#claySkinStab)" />
            <path d="M42 33C42 23 48 19 55 20C60 21 63 25 63 30C56 28 49 30 46 37Z" fill="url(#clayPlumDark)" />
            {/* Reaching arm toward glucose glass */}
            <path d="M62 58L82 68L104 68" stroke="url(#claySkinStab)" strokeWidth="9.5" strokeLinecap="round" strokeLinejoin="round" />
            {/* Sweet glucose drink glass */}
            <path d="M106 50L132 50L128 96C127 98 111 98 110 96Z" fill="#F3EEFC" stroke="#6D48C7" strokeWidth="2.5" />
            <path d="M108.5 64L129.5 64L126.5 94C126 95.5 112 95.5 111.5 94Z" fill={sugarRunning ? '#F59E0B' : '#FBBF24'} opacity="0.9" />
            <text x="64" y="18" fontSize="9.5" fontWeight="800" fill="#B45309">
              15g FAST GLUCOSE · 15m
            </text>
          </g>
        )}

        {tool === 'HEART' && (
          <g transform="translate(10, 4)">
            <ellipse cx="92" cy="118" rx="58" ry="8" fill="#2C194D" opacity="0.12" />
            {/* Supportive semi-reclined chair backrest + W-position legs */}
            <path d="M36 112L52 48H62L48 112Z" fill="url(#clayPlumGrad)" opacity="0.28" />
            <path d="M74 96L104 82L126 112" stroke="url(#clayPantsLight)" strokeWidth="13" strokeLinecap="round" strokeLinejoin="round" />
            <ellipse cx="131" cy="114" rx="8.5" ry="4.2" fill="#FFFFFF" stroke="#8C71C7" strokeWidth="1.4" />
            {/* Semi-reclined upper body + faceless head */}
            <path d="M50 98L58 58C61 49 74 49 77 58L84 98Z" fill="url(#clayBodyGrad)" />
            <circle cx="65" cy="39" r="12" fill="url(#claySkinStab)" />
            <path d="M53 38C53 28 59 24 66 25C71 26 74 30 74 35C67 33 60 35 57 42Z" fill="url(#clayPlumDark)" />
            {/* Gentle hand resting near chest */}
            <path d="M60 62L66 76L78 72" stroke="url(#claySkinStab)" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
            {/* Calm heart pulse marker */}
            <circle cx="76" cy="68" r={heartRunning ? 13 : 9} fill="#D92D45" opacity={heartRunning ? 0.35 : 0.22} className="transition-all duration-700" />
            <circle cx="76" cy="68" r="5.5" fill="url(#clayAlertGrad)" />
            <text x="58" y="18" fontSize="9.5" fontWeight="800" fill="#4A2B7A">
              SIT UPRIGHT · REST STILL
            </text>
          </g>
        )}
      </svg>
      <div className="w-full px-2.5 py-1.5 bg-[var(--surface)]/92 border-t border-[var(--border)] text-center text-[10px] font-bold text-[var(--ink)] leading-tight">
        {tool === 'CPR_110' &&
          (isUr
            ? 'کہنیاں سیدھی رکھیں · سینے کے بیچ 5 سینٹی میٹر دبائیں'
            : 'Lock elbows · Push center chest 5 cm at 110/min')}
        {tool === 'DROWNING_BREATH' &&
          (isUr
            ? 'پیشانی پیچھے جھکائیں، ٹھوڑی اٹھائیں اور 2 سانس دیں'
            : 'Tilt forehead back, lift chin & watch chest rise')}
        {tool === 'CHOKING_5X5' &&
          (isUr
            ? 'آگے جھکائیں: 5 کمر پر تھپکیاں، پھر 5 پیٹ کے دباؤ'
            : 'Lean forward: 5 back blows, then 5 inward/up thrusts')}
        {tool === 'BURN' &&
          (isUr
            ? '20 منٹ ٹھنڈے نل کے پانی تلے رکھیں (برف یا ٹوتھ پیسٹ نہیں)'
            : 'Hold under cool running water 20 min (no ice/butter)')}
        {tool === 'SEIZURE' &&
          (isUr
            ? 'سر کے نیچے نرم کپڑا رکھیں اور پہلو کے بل لٹائیں'
            : 'Cushion head & turn onto side recovery position')}
        {tool === 'BLEEDING' &&
          (isUr
            ? 'صاف کپڑے سے زخم پر مسلسل مضبوط دباؤ رکھیں'
            : 'Press firmly with clean cloth; never remove soaked pad')}
        {tool === 'SUGAR' &&
          (isUr
            ? 'ہوش میں ہو تو 15 گرام میٹھا مشروب دیں، 15 منٹ بعد چیک کریں'
            : 'If alert: give 15g fast sugar drink, recheck in 15 min')}
        {tool === 'HEART' &&
          (isUr
            ? 'ٹیک لگا کر آرام سے بیٹھیں، تنگ کپڑے ڈھیلے کریں'
            : 'Sit semi-upright, loosen collar & stay completely still')}
      </div>
    </div>
  );
};

export const StabilizationTimers: React.FC<StabilizationTimersProps> = ({
  emergencyCategory,
  conditionId,
  initialTool,
  lang,
  defaultCollapsed = false,
}) => {
  const isUr = lang === 'ur';

  const getInitialTab = (): TimerKey => {
    if (conditionId === 'cond_panic_episode_non_cardiac') return 'CALM';
    if (conditionId === 'cond_dka_diabetic_crisis') return 'SUGAR';

    switch (emergencyCategory) {
      case 'UNCONSCIOUS_FAINTING':
        return 'CPR_110';
      case 'DROWNING_ELECTROCUTION':
        return 'DROWNING_BREATH';
      case 'CHOKING':
        return 'CHOKING_5X5';
      case 'SEVERE_BURN':
        return 'BURN';
      case 'SEIZURE_CONVULSIONS':
        return 'SEIZURE';
      case 'UNCONTROLLED_BLEEDING':
        return 'BLEEDING';
      case 'CHEST_PAIN':
        return 'HEART';
      case 'BREATHING_DISTRESS':
        return 'CALM';
      default:
        return initialTool ?? 'CALM';
    }
  };

  const [activeTab, setActiveTab] = useState<TimerKey>(getInitialTab);
  const [showAllTools, setShowAllTools] = useState(false);
  const [cprAudioOn, setCprAudioOn] = useState(true);

  useEffect(() => {
    setActiveTab(getInitialTab());
  }, [emergencyCategory, conditionId, initialTool]);

  // 1. Live 110 BPM CPR Push Pacer
  const [cprRunning, setCprRunning] = useState(false);
  const [cprBeatCount, setCprBeatCount] = useState(0);
  const [cprPhaseDown, setCprPhaseDown] = useState(false);

  useEffect(() => {
    if (!cprRunning) {
      setCprPhaseDown(false);
      return;
    }
    const intervalMs = Math.round(60000 / 110);
    const id = window.setInterval(() => {
      setCprBeatCount((prev) => {
        const next = prev + 1;
        setCprPhaseDown(true);
        window.setTimeout(() => setCprPhaseDown(false), 180);
        if (cprAudioOn) {
          playCprBeatTick(next % 30 === 0);
        }
        return next;
      });
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [cprRunning, cprAudioOn]);

  // 2. Drowning Rescue Breathing Pacer
  const [drownRunning, setDrownRunning] = useState(false);
  const [drownTick, setDrownTick] = useState(0);
  useEffect(() => {
    if (!drownRunning) return;
    const id = window.setInterval(() => {
      setDrownTick((t) => {
        const next = t + 1;
        if (cprAudioOn && next <= 15 && next % 3 === 0) playClinicalChime('tap');
        return next;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [drownRunning, cprAudioOn]);

  // 3. Choking 5 Back Blows / 5 Thrusts Cycle
  const [chokeRunning, setChokeRunning] = useState(false);
  const [chokeStep, setChokeStep] = useState(0);
  useEffect(() => {
    if (!chokeRunning) return;
    const id = window.setInterval(() => {
      setChokeStep((s) => {
        const next = (s + 1) % 10;
        if (cprAudioOn) playCprBeatTick(next === 0 || next === 5);
        return next;
      });
    }, 1100);
    return () => window.clearInterval(id);
  }, [chokeRunning, cprAudioOn]);

  // 4. Burn 20-min Cooling Countdown
  const [burnSeconds, setBurnSeconds] = useState(1200);
  const [burnRunning, setBurnRunning] = useState(false);
  useEffect(() => {
    if (!burnRunning) return;
    const id = window.setInterval(() => {
      setBurnSeconds((prev) => {
        if (prev <= 1) {
          setBurnRunning(false);
          playClinicalChime('alarm');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [burnRunning]);

  // 5. Seizure Stopwatch
  const [seizureSeconds, setSeizureSeconds] = useState(0);
  const [seizureRunning, setSeizureRunning] = useState(false);
  const seizureAlarmFired = useRef(false);
  useEffect(() => {
    if (!seizureRunning) return;
    const id = window.setInterval(() => {
      setSeizureSeconds((prev) => {
        const next = prev + 1;
        if (next >= 300 && !seizureAlarmFired.current) {
          seizureAlarmFired.current = true;
          playClinicalChime('emergency');
        }
        return next;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [seizureRunning]);

  // 6. Bleeding Direct Pressure 10-Min
  const [bleedSeconds, setBleedSeconds] = useState(600);
  const [bleedRunning, setBleedRunning] = useState(false);
  useEffect(() => {
    if (!bleedRunning) return;
    const id = window.setInterval(() => {
      setBleedSeconds((prev) => {
        if (prev <= 1) {
          setBleedRunning(false);
          playClinicalChime('alarm');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [bleedRunning]);

  // 7. Sugar 15-15 Recheck
  const [sugarSeconds, setSugarSeconds] = useState(900);
  const [sugarRunning, setSugarRunning] = useState(false);
  useEffect(() => {
    if (!sugarRunning) return;
    const id = window.setInterval(() => {
      setSugarSeconds((prev) => {
        if (prev <= 1) {
          setSugarRunning(false);
          playClinicalChime('alarm');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [sugarRunning]);

  // 8. Calm 2-Min Cyclic Physiological Sighing (100ms precision over 10.0s cycle:
  // 0.0-2.5s First Inhale (Nose) -> 2.5-4.0s Second Top-Up Inhale (Nose) -> 4.0-10.0s Long Exhale (Mouth))
  const [calmActive, setCalmActive] = useState(false);
  const [calmDecisec, setCalmDecisec] = useState(0);
  useEffect(() => {
    if (!calmActive) return;
    const id = window.setInterval(() => {
      setCalmDecisec((prev) => {
        const next = (prev + 1) % 100;
        if (cprAudioOn && (next === 0 || next === 25 || next === 40)) {
          playClinicalChime('tap');
        }
        return next;
      });
    }, 100);
    return () => window.clearInterval(id);
  }, [calmActive, cprAudioOn]);

  // 9. Chest Pain / Heart Rest Pacer
  const [heartRunning, setHeartRunning] = useState(false);
  const [heartSeconds, setHeartSeconds] = useState(0);
  useEffect(() => {
    if (!heartRunning) return;
    const id = window.setInterval(() => setHeartSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [heartRunning]);

  const tabs: Array<{ id: TimerKey; label_en: string; label_ur: string; icon: React.ReactNode }> = [
    { id: 'HEART', label_en: 'Chest Rest', label_ur: 'دل آرام', icon: <HeartPulse className="w-3.5 h-3.5" /> },
    { id: 'CPR_110', label_en: 'CPR 110', label_ur: 'سی پی آر', icon: <HeartPulse className="w-3.5 h-3.5" /> },
    { id: 'DROWNING_BREATH', label_en: 'Rescue Breath', label_ur: 'ڈوبنے پر سانس', icon: <LifeBuoy className="w-3.5 h-3.5" /> },
    { id: 'CHOKING_5X5', label_en: 'Choking 5+5', label_ur: 'گلا بند 5+5', icon: <ShieldAlert className="w-3.5 h-3.5" /> },
    { id: 'BURN', label_en: 'Burn 20m', label_ur: 'جلنا 20م', icon: <Flame className="w-3.5 h-3.5" /> },
    { id: 'SEIZURE', label_en: 'Fit Timer', label_ur: 'دورہ ٹائمر', icon: <Activity className="w-3.5 h-3.5" /> },
    { id: 'BLEEDING', label_en: 'Bleeding', label_ur: 'خون دباؤ', icon: <Droplets className="w-3.5 h-3.5" /> },
    { id: 'SUGAR', label_en: 'Sugar 15-15', label_ur: 'شوگر 15-15', icon: <Activity className="w-3.5 h-3.5" /> },
    { id: 'CALM', label_en: 'Calm Breath', label_ur: 'پُرسکون سانس', icon: <Wind className="w-3.5 h-3.5" /> },
  ];

  const drownPhase =
    drownTick === 0
      ? isUr ? 'شروع کرنے کے لیے دبائیں' : 'Press Start for Rescue Cycle'
      : drownTick <= 15
        ? isUr ? `پہلے 5 حفاظتی سانس (${Math.ceil(drownTick / 3)} / 5)` : `5 Initial Breaths (${Math.ceil(drownTick / 3)} / 5)`
        : ((drownTick - 15) % 20) < 15
          ? isUr ? 'سینے کے درمیان 30 دباؤ دیں' : '30 Chest Pushes (center chest)'
          : isUr ? 'ناک بند کر کے 2 آہستہ سانس دیں' : 'Pinch nose · 2 gentle 1s Breaths';

  const calmSecFloat = calmDecisec / 10;
  const calmPhaseCode: 'INHALE_1' | 'INHALE_2' | 'EXHALE' | 'IDLE' = !calmActive
    ? 'IDLE'
    : calmDecisec < 25
      ? 'INHALE_1'
      : calmDecisec < 40
        ? 'INHALE_2'
        : 'EXHALE';

  const calmScale = !calmActive
    ? 0.56
    : calmDecisec < 25
      ? 0.48 + (calmDecisec / 25) * 0.30
      : calmDecisec < 40
        ? 0.78 + ((calmDecisec - 25) / 15) * 0.22
        : 1.0 - ((calmDecisec - 40) / 60) * 0.52;

  const calmPhase =
    calmPhaseCode === 'IDLE'
      ? isUr ? 'دگنا سانس اندر، لمبا باہر' : 'Physiological Sigh · Double Inhale'
      : calmPhaseCode === 'INHALE_1'
        ? isUr ? '1. ناک سے گہرا سانس لیں' : '1. Inhale Through Nose'
        : calmPhaseCode === 'INHALE_2'
          ? isUr ? '2. مزید سانس اندر بھریں!' : '2. Top-Up Inhale MORE!'
          : isUr ? '3. منہ سے آہستہ باہر نکالیں (6s)' : '3. Long Exhale via Mouth (6s)';

  const drownBreathingPhase = drownRunning && (drownTick <= 15 || (drownTick - 15) % 20 >= 15);

  if (defaultCollapsed && !emergencyCategory && !conditionId && !initialTool) return null;

  const activeMeta = tabs.find((t) => t.id === activeTab) ?? tabs[0];

  return (
    <div className="glass-panel rounded-3xl p-4 sm:p-5 space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-[#2C194D] text-white flex items-center justify-center shrink-0">
            <HeartPulse className="w-4 h-4" />
          </div>
          <div>
            <h3 className={`text-sm font-bold text-[var(--ink)] ${isUr ? 'font-urdu' : ''}`}>
              {isUr ? activeMeta.label_ur : activeMeta.label_en}{' '}
              <span className="font-normal text-[var(--muted)]">
                · {isUr ? 'لائیو بصری رہنما' : 'Live Stabilizer'}
              </span>
            </h3>
            <p className="text-[11px] text-[var(--muted)]">
              {isUr ? 'آپ کی کیفیت کے مطابق منتخب بصری پیسر' : 'Context-matched offline visual guide'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              unlockOfflineAudio();
              setCprAudioOn((v) => !v);
            }}
            className="px-2.5 py-1.5 rounded-xl bg-[var(--surface-muted)] border border-[var(--border)] text-xs font-semibold text-[var(--ink)] flex items-center gap-1.5 tactile-press"
          >
            {cprAudioOn ? <Volume2 className="w-3.5 h-3.5 text-[var(--accent)]" /> : <VolumeX className="w-3.5 h-3.5 text-[var(--muted)]" />}
            <span>{cprAudioOn ? (isUr ? 'آواز' : 'Beep') : isUr ? 'بند' : 'Mute'}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowAllTools((s) => !s)}
            className="px-2.5 py-1.5 rounded-xl bg-[var(--surface-muted)] border border-[var(--border)] text-xs font-semibold text-[var(--ink)] flex items-center gap-1.5 tactile-press"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-[var(--accent)]" />
            <span>{showAllTools ? (isUr ? 'چھپائیں' : 'Hide tools') : isUr ? 'ٹول بدلیں' : 'Switch tool'}</span>
          </button>
        </div>
      </div>

      {showAllTools && (
        <div className="flex flex-wrap gap-1.5 pt-1">
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  unlockOfflineAudio();
                  setActiveTab(tab.id);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all tactile-press ${
                  active
                    ? 'bg-[#2C194D] text-white shadow-sm'
                    : 'bg-[var(--surface-muted)] text-[var(--ink)] border border-[var(--border)] hover:border-[var(--accent)]'
                }`}
              >
                {tab.icon}
                <span>{isUr ? tab.label_ur : tab.label_en}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Visual Demo + Active Context Stabilizer Card */}
      <div className="rounded-3xl bg-[#F3EEFC] dark:bg-[#231542] border border-[var(--border)] p-4 sm:p-5 flex flex-col sm:flex-row items-center gap-4">
        <StabilizerClayVisual
          tool={activeTab}
          cprPhaseDown={cprPhaseDown}
          cprRunning={cprRunning}
          cprBeatCount={cprBeatCount}
          drownBreathingPhase={drownBreathingPhase}
          drownRunning={drownRunning}
          chokeStep={chokeStep}
          chokeRunning={chokeRunning}
          burnRunning={burnRunning}
          seizureRunning={seizureRunning}
          bleedRunning={bleedRunning}
          sugarRunning={sugarRunning}
          calmActive={calmActive}
          calmPhaseCode={calmPhaseCode}
          calmScale={calmScale}
          heartRunning={heartRunning}
          isUr={isUr}
        />

        {activeTab === 'CPR_110' && (
          <div className="flex-1 space-y-2 text-center sm:text-left">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
              <h4 className="text-base font-bold text-[var(--ink)]">
                {isUr ? 'سینے پر 110 فی منٹ گہرے دباؤ' : 'Hands-Only CPR · 110 Pushes / Min'}
              </h4>
              <span className="px-2.5 py-0.5 rounded-full bg-[#D92D45] text-white font-mono-tabular text-xs font-bold">
                {cprRunning ? (cprPhaseDown ? (isUr ? 'دبائیں!' : 'PUSH!') : `#${cprBeatCount}`) : '110 BPM'}
              </span>
            </div>
            <p className="text-xs text-[var(--muted)] leading-relaxed">
              {isUr
                ? 'ہتھیلی کی ایڑی سینے کے درمیان رکھیں، کہنیاں سیدھی رکھیں، 5–6 سینٹی میٹر نیچے دبائیں اور پورا اوپر آنے دیں۔'
                : 'Heel of hand center chest, lock elbows, push 5–6 cm on every beat, allow full recoil. Infants <1y: use 2 fingers.'}
            </p>
            <div className="flex flex-wrap justify-center sm:justify-start gap-1.5 text-[10px] font-bold text-[#4A2B7A] dark:text-[#D5C5FF]">
              <span className="px-2 py-0.5 rounded-lg bg-white/80 dark:bg-[#190F2E] border border-[var(--border)]">
                {isUr ? '1. سینے کا مرکز' : '1. Center chest'}
              </span>
              <span className="px-2 py-0.5 rounded-lg bg-white/80 dark:bg-[#190F2E] border border-[var(--border)]">
                {isUr ? '2. سیدھے بازو' : '2. Straight elbows'}
              </span>
              <span className="px-2 py-0.5 rounded-lg bg-white/80 dark:bg-[#190F2E] border border-[var(--border)]">
                {isUr ? '3. مکمل واپسی' : '3. Full recoil'}
              </span>
            </div>
            <div className="flex flex-wrap justify-center sm:justify-start gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  unlockOfflineAudio();
                  setCprRunning((r) => !r);
                }}
                className="px-4 py-2 rounded-xl bg-[#2C194D] text-white text-xs font-semibold flex items-center gap-1.5 tactile-press"
              >
                {cprRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>{cprRunning ? (isUr ? 'روکیں' : 'Pause') : isUr ? 'لائیو پیسر چلائیں' : 'Start 110 BPM'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setCprRunning(false);
                  setCprBeatCount(0);
                }}
                className="px-3 py-2 rounded-xl ui-btn-secondary text-xs font-semibold flex items-center gap-1"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{isUr ? 'ری سیٹ' : 'Reset'}</span>
              </button>
            </div>
          </div>
        )}

        {activeTab === 'DROWNING_BREATH' && (
          <div className="flex-1 space-y-2 text-center sm:text-left">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
              <h4 className="text-base font-bold text-[var(--ink)]">{drownPhase}</h4>
              <span className="px-2.5 py-0.5 rounded-full bg-sky-700 text-white font-mono-tabular text-xs font-bold">
                {FORMAT_MM_SS(drownTick)}
              </span>
            </div>
            <p className="text-xs text-[var(--muted)] leading-relaxed">
              {isUr
                ? 'ٹھوڑی اوپر کر کے پہلے 5 حفاظتی سانس دیں، پھر 30 سینے کے دباؤ اور 2 سانس دہرائیں۔ پیٹ دبا کر پانی نہ نکالیں۔'
                : 'Tilt head, lift chin, give 5 initial 1-second rescue breaths until chest rises, then 30 pushes : 2 breaths until 1122 arrives.'}
            </p>
            <div className="flex flex-wrap justify-center sm:justify-start gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  unlockOfflineAudio();
                  setDrownRunning((r) => !r);
                }}
                className="px-4 py-2 rounded-xl bg-sky-700 text-white text-xs font-semibold flex items-center gap-1.5 tactile-press"
              >
                {drownRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>{drownRunning ? (isUr ? 'روکیں' : 'Pause') : isUr ? 'شروع کریں' : 'Start Rescue Guide'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setDrownRunning(false);
                  setDrownTick(0);
                }}
                className="px-3 py-2 rounded-xl ui-btn-secondary text-xs font-semibold"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {activeTab === 'CHOKING_5X5' && (
          <div className="flex-1 space-y-2 text-center sm:text-left">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
              <h4 className="text-base font-bold text-[var(--ink)]">
                {chokeStep < 5
                  ? isUr ? 'مرحلہ 1: کمر پر 5 مضبوط تھپکیاں' : 'Step 1: 5 Sharp Back Blows'
                  : isUr ? 'مرحلہ 2: پیٹ پر اندر اور اوپر 5 جھٹکے' : 'Step 2: 5 Inward & Upward Thrusts'}
              </h4>
              <span className="px-2.5 py-0.5 rounded-full bg-[#D92D45] text-white font-mono-tabular text-xs font-bold">
                {(chokeStep % 5) + 1}/5
              </span>
            </div>
            <p className="text-xs text-[var(--muted)]">
              {isUr
                ? '1 سال سے کم بچے کے پیٹ پر جھٹکا نہ دیں — بازو پر لٹا کر کمر تھپتھپائیں اور سینے پر 2 انگلیوں سے دباؤ دیں۔'
                : 'Infants <1y: head face-down on forearm for 5 back slaps, then 5 two-finger chest thrusts (never belly thrusts).'}
            </p>
            <div className="flex flex-wrap justify-center sm:justify-start gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  unlockOfflineAudio();
                  setChokeRunning((r) => !r);
                }}
                className="px-4 py-2 rounded-xl bg-[#D92D45] text-white text-xs font-semibold flex items-center gap-1.5 tactile-press"
              >
                {chokeRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>{chokeRunning ? (isUr ? 'روکیں' : 'Pause') : isUr ? '5+5 پیسر چلائیں' : 'Start 5+5 Cycle'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setChokeRunning(false);
                  setChokeStep(0);
                }}
                className="px-3 py-2 rounded-xl ui-btn-secondary text-xs font-semibold"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {activeTab === 'BURN' && (
          <div className="flex-1 space-y-2 text-center sm:text-left">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
              <h4 className="text-base font-bold text-[var(--ink)]">
                {isUr ? 'نل کے ٹھنڈے پانی سے 20 منٹ ٹھنڈا کریں' : 'Cool Running Water · 20 Minutes'}
              </h4>
              <span className="px-2.5 py-0.5 rounded-full bg-sky-700 text-white font-mono-tabular text-xs font-bold">
                {FORMAT_MM_SS(burnSeconds)}
              </span>
            </div>
            <p className="text-xs text-[var(--muted)]">
              {isUr
                ? 'نل کا عام ٹھنڈا پانی بہائیں (برف نہیں)۔ ٹوتھ پیسٹ، مکھن یا ہلدی ہرگز نہ لگائیں۔'
                : 'Keep area under cool running tap water (not ice). Never apply toothpaste, butter, oil, or haldi.'}
            </p>
            <div className="flex flex-wrap justify-center sm:justify-start gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  unlockOfflineAudio();
                  setBurnRunning((r) => !r);
                }}
                className="px-4 py-2 rounded-xl bg-[#2C194D] text-white text-xs font-semibold tactile-press"
              >
                {burnRunning ? (isUr ? 'روکیں' : 'Pause') : isUr ? '20 منٹ شروع' : 'Start 20m'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setBurnRunning(false);
                  setBurnSeconds(1200);
                }}
                className="px-3 py-2 rounded-xl ui-btn-secondary text-xs font-semibold"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {activeTab === 'SEIZURE' && (
          <div className="flex-1 space-y-2 text-center sm:text-left">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
              <h4 className="text-base font-bold text-[var(--ink)]">
                {isUr ? 'دورہ وقت کا ریکارڈ اور کروٹ' : 'Side Recovery & Fit Stopwatch'}
              </h4>
              <span className="px-2.5 py-0.5 rounded-full bg-[#2C194D] text-white font-mono-tabular text-xs font-bold">
                {FORMAT_MM_SS(seizureSeconds)}
              </span>
              {seizureSeconds >= 300 && (
                <span className="text-xs font-bold text-[#D92D45]">5m+ Call 1122!</span>
              )}
            </div>
            <p className="text-xs text-[var(--muted)]">
              {isUr
                ? 'کروٹ پر لٹائیں، سر کے نیچے نرم کپڑا رکھیں، منہ میں چمچ یا پانی ہرگز نہ ڈالیں۔ 5 منٹ سے زائد پر 1122 بلائیں۔'
                : 'Cushion head, roll onto side recovery position, put NOTHING in mouth. Call 1122 if seizure lasts > 5 min.'}
            </p>
            <div className="flex flex-wrap justify-center sm:justify-start gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  unlockOfflineAudio();
                  setSeizureRunning((r) => !r);
                }}
                className="px-4 py-2 rounded-xl bg-[#2C194D] text-white text-xs font-semibold tactile-press"
              >
                {seizureRunning ? (isUr ? 'روکیں' : 'Stop') : isUr ? 'ٹائمر چلائیں' : 'Start Timer'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setSeizureRunning(false);
                  setSeizureSeconds(0);
                  seizureAlarmFired.current = false;
                }}
                className="px-3 py-2 rounded-xl ui-btn-secondary text-xs font-semibold"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {activeTab === 'BLEEDING' && (
          <div className="flex-1 space-y-2 text-center sm:text-left">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
              <h4 className="text-base font-bold text-[var(--ink)]">
                {isUr ? 'مسلسل سیدھا دباؤ (10 منٹ)' : 'Continuous Firm Pressure · 10 Min'}
              </h4>
              <span className="px-2.5 py-0.5 rounded-full bg-[#D92D45] text-white font-mono-tabular text-xs font-bold">
                {FORMAT_MM_SS(bleedSeconds)}
              </span>
            </div>
            <p className="text-xs text-[var(--muted)]">
              {isUr
                ? 'صاف کپڑے سے زخم پر مسلسل دباؤ رکھیں۔ پہلا کپڑا بھیگ جائے تو اوپر دوسرا رکھیں، ہٹائیں نہیں۔'
                : 'Hold continuous direct pressure with clean cloth. If soaked, stack a fresh cloth on top without lifting first pad.'}
            </p>
            <div className="flex flex-wrap justify-center sm:justify-start gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  unlockOfflineAudio();
                  setBleedRunning((r) => !r);
                }}
                className="px-4 py-2 rounded-xl bg-[#D92D45] text-white text-xs font-semibold tactile-press"
              >
                {bleedRunning ? (isUr ? 'روکیں' : 'Pause') : isUr ? '10 منٹ دباؤ' : 'Start 10m Hold'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setBleedRunning(false);
                  setBleedSeconds(600);
                }}
                className="px-3 py-2 rounded-xl ui-btn-secondary text-xs font-semibold"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {activeTab === 'SUGAR' && (
          <div className="flex-1 space-y-2 text-center sm:text-left">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
              <h4 className="text-base font-bold text-[var(--ink)]">
                {isUr ? 'کم شوگر 15-15 اصول' : '15-15 Blood Sugar Recheck'}
              </h4>
              <span className="px-2.5 py-0.5 rounded-full bg-[#2C194D] text-white font-mono-tabular text-xs font-bold">
                {FORMAT_MM_SS(sugarSeconds)}
              </span>
            </div>
            <p className="text-xs text-[var(--muted)]">
              {isUr
                ? 'اگر مریض ہوش میں ہے اور شوگر 70 سے کم ہے: 3 چمچ چینی یا آدھا گلاس جوس دیں اور 15 منٹ بعد دوبارہ چیک کریں۔'
                : 'If awake & sugar < 70 mg/dL: give 15g fast sugar (3 tsp in water or half glass juice), wait 15 min, recheck.'}
            </p>
            <div className="flex flex-wrap justify-center sm:justify-start gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  unlockOfflineAudio();
                  setSugarRunning((r) => !r);
                }}
                className="px-4 py-2 rounded-xl bg-[#2C194D] text-white text-xs font-semibold tactile-press"
              >
                {sugarRunning ? (isUr ? 'روکیں' : 'Pause') : isUr ? '15 منٹ ٹائمر' : 'Start 15m'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setSugarRunning(false);
                  setSugarSeconds(900);
                }}
                className="px-3 py-2 rounded-xl ui-btn-secondary text-xs font-semibold"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {activeTab === 'HEART' && (
          <div className="flex-1 space-y-2 text-center sm:text-left">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
              <h4 className="text-base font-bold text-[var(--ink)]">
                {isUr ? 'نیم بیٹھی آرام دہ حالت اور 1122 انتظار' : 'Semi-Reclined Chest Rest · Wait for 1122'}
              </h4>
              <span className="px-2.5 py-0.5 rounded-full bg-[#D92D45] text-white font-mono-tabular text-xs font-bold">
                {FORMAT_MM_SS(heartSeconds)}
              </span>
            </div>
            <p className="text-xs text-[var(--muted)] leading-relaxed">
              {isUr
                ? 'مریض کو 45 ڈگری سہارے سے بٹھائیں، چلنے پھرنے نہ دیں، تنگ کپڑے ڈھیلے کریں۔ ڈاکٹر کی تجویز کردہ اسپرین اگر الرجی/معدے کے زخم نہ ہوں تو چبانے کو دیں اور خود گاڑی نہ چلائیں۔'
                : 'Keep still in a semi-reclined 45° seated rest; loosen tight collar. Do not walk or self-drive. Give prescribed chewable aspirin only if no allergy or active bleeding while 1122 responds.'}
            </p>
            <div className="flex flex-wrap justify-center sm:justify-start gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  unlockOfflineAudio();
                  setHeartRunning((r) => !r);
                }}
                className="px-4 py-2 rounded-xl bg-[#D92D45] text-white text-xs font-semibold flex items-center gap-1.5 tactile-press"
              >
                {heartRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>{heartRunning ? (isUr ? 'روکیں' : 'Pause') : isUr ? 'آرام ٹائمر شروع' : 'Track Rest Time'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setHeartRunning(false);
                  setHeartSeconds(0);
                }}
                className="px-3 py-2 rounded-xl ui-btn-secondary text-xs font-semibold"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {activeTab === 'CALM' && (
          <div className="flex-1 space-y-2 text-center sm:text-left">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
              <h4 className="text-base font-bold text-[var(--ink)]">{calmPhase}</h4>
              <span className="px-2.5 py-0.5 rounded-full bg-[#2C194D] text-white font-mono-tabular text-xs font-bold">
                {calmSecFloat.toFixed(1)}s / 10.0s
              </span>
            </div>
            <p className="text-xs text-[var(--muted)]">
              {isUr
                ? 'دائرہ پھیلے تو ناک سے سانس لیں، دوبارہ پھیلے تو مزید سانس اندر کھینچیں، پھر سکڑتے ہوئے منہ سے آہستہ باہر نکالیں۔'
                : 'Follow the circle: inflate to inhale through your nose, inflate MORE for a second top-up inhale, then slowly deflate to exhale via mouth.'}
            </p>
            <div className="flex flex-wrap justify-center sm:justify-start gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  unlockOfflineAudio();
                  setCalmActive((a) => !a);
                }}
                className="px-4 py-2 rounded-xl bg-[#2C194D] text-white text-xs font-semibold flex items-center gap-1.5 tactile-press"
              >
                {calmActive ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>{calmActive ? (isUr ? 'روکیں' : 'Pause') : isUr ? 'شروع کریں' : 'Start Pacer'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setCalmActive(false);
                  setCalmDecisec(0);
                }}
                className="px-3 py-2 rounded-xl ui-btn-secondary text-xs font-semibold"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
