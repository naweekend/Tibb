import React, { useState } from 'react';
import {
  botanicalBookImg,
  calmFlameImg,
  groundingPoseImg,
  heroGroundingImg,
  moonPebbleImg,
  stackedStonesImg,
  sunPebbleImg,
} from '../assets/inlineClayAssets';

interface ArtProps {
  className?: string;
}

interface ClayImageFrameProps {
  src: string;
  alt: string;
  className?: string;
  imgClassName?: string;
  frameClassName?: string;
  syncDecode?: boolean;
  priority?: boolean;
  fallback: React.ReactNode;
}

const ClayImageFrame: React.FC<ClayImageFrameProps> = ({
  src,
  alt,
  className = '',
  imgClassName = 'object-cover object-center',
  frameClassName = 'rounded-2xl overflow-hidden bg-[#EFEAFB] dark:bg-[#23183C] ring-1 ring-[#4A2B7A]/10',
  syncDecode = true,
  priority = false,
  fallback,
}) => {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return <>{fallback}</>;
  }

  return (
    <div className={`relative select-none ${frameClassName} ${className}`}>
      <img
        src={src}
        alt={alt}
        loading="eager"
        decoding={syncDecode ? 'sync' : 'async'}
        fetchPriority={priority ? 'high' : 'auto'}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`w-full h-full block ${imgClassName}`}
      />
    </div>
  );
};

/**
 * Strictly Faceless 3D Matte Clay Illustrations matching the tibb. aesthetic.
 * Zero eyes, zero mouth, zero nose on any human figure. Falls back cleanly to inline SVG if needed.
 */
export const HeroGroundingClay: React.FC<ArtProps> = ({ className = 'w-56 h-64' }) => (
  <ClayImageFrame
    src={heroGroundingImg}
    alt="Calm faceless 3D clay meditating sculpture before a matte lavender arch"
    className={className}
    imgClassName="object-cover object-bottom"
    frameClassName="rounded-3xl overflow-hidden bg-[#2C194D] ring-1 ring-white/10 shadow-xl"
    priority
    syncDecode
    fallback={
      <svg viewBox="0 0 260 240" className={className} fill="none" aria-hidden="true">
        <defs>
          <radialGradient id="clayGlow" cx="50%" cy="38%" r="55%">
            <stop offset="0%" stopColor="#9B7BE3" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#2C194D" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="archGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#F5F0FD" />
            <stop offset="100%" stopColor="#CFC1EB" />
          </linearGradient>
          <linearGradient id="pebbleGrad" x1="0" y1="0" x2="0.8" y2="1">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="65%" stopColor="#E4D9F7" />
            <stop offset="100%" stopColor="#B8A3DE" />
          </linearGradient>
          <linearGradient id="figureSweater" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#E2D7FA" />
            <stop offset="100%" stopColor="#A990DE" />
          </linearGradient>
        </defs>
        <circle cx="130" cy="112" r="108" fill="url(#clayGlow)" />
        <circle cx="48" cy="112" r="9" fill="url(#pebbleGrad)" opacity="0.85" />
        <circle cx="212" cy="82" r="13" fill="url(#pebbleGrad)" opacity="0.65" />
        <circle cx="195" cy="166" r="17" fill="#7758B5" opacity="0.4" />
        <path
          d="M114 176V90C114 60 137 36 167 36C197 36 220 60 220 90V176"
          stroke="url(#archGrad)"
          strokeWidth="26"
          strokeLinecap="round"
          opacity="0.92"
        />
        <ellipse cx="145" cy="198" rx="88" ry="24" fill="url(#pebbleGrad)" />
        <ellipse cx="92" cy="182" rx="54" ry="20" fill="#EFE8FA" />
        <ellipse cx="118" cy="169" rx="34" ry="12" fill="#8B72BD" opacity="0.55" />
        <path d="M90 163C90 135 102 117 119 117C136 117 148 135 148 163Z" fill="url(#figureSweater)" />
        <path d="M96 154C88 159 95 169 118 169C141 169 148 159 140 154" fill="#C9B7EE" />
        <circle cx="119" cy="100" r="14" fill="#F3E7E1" />
        <path d="M105 99C105 90 112 85 120 85C128 85 133 90 133 97C126 95 114 96 105 99Z" fill="#382559" />
      </svg>
    }
  />
);

export const SunPebbleClay: React.FC<ArtProps> = ({ className = 'w-28 h-20' }) => (
  <ClayImageFrame
    src={sunPebbleImg}
    alt="Warm golden matte clay sun hovering above a smooth white stone pebble"
    className={className}
    fallback={
      <svg viewBox="0 0 120 96" className={className} fill="none" aria-hidden="true">
        <defs>
          <radialGradient id="sunClay" cx="40%" cy="35%" r="60%">
            <stop offset="0%" stopColor="#FFF5D6" />
            <stop offset="70%" stopColor="#FCD37A" />
            <stop offset="100%" stopColor="#E9B24F" />
          </radialGradient>
          <linearGradient id="stoneWhite" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="100%" stopColor="#DDD5EC" />
          </linearGradient>
        </defs>
        <circle cx="60" cy="36" r="24" fill="#FCE7A2" opacity="0.32" />
        <circle cx="60" cy="36" r="15" fill="url(#sunClay)" />
        <path d="M84 44C95 40 105 56 112 67C99 73 84 62 74 58Z" fill="#D5C5F6" opacity="0.7" />
        <ellipse cx="60" cy="68" rx="34" ry="13" fill="url(#stoneWhite)" />
        <ellipse cx="60" cy="79" rx="28" ry="4" fill="#CFC4E8" opacity="0.35" />
      </svg>
    }
  />
);

export const MoonPebbleClay: React.FC<ArtProps> = ({ className = 'w-28 h-20' }) => (
  <ClayImageFrame
    src={moonPebbleImg}
    alt="Pastel lilac matte clay crescent moon balanced on a soft white pebble"
    className={className}
    fallback={
      <svg viewBox="0 0 120 96" className={className} fill="none" aria-hidden="true">
        <defs>
          <linearGradient id="moonClay" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#F4EEFF" />
            <stop offset="100%" stopColor="#AE97DF" />
          </linearGradient>
        </defs>
        <path d="M22 58C35 44 65 44 98 58C82 68 42 68 22 58Z" fill="#E6DCFA" opacity="0.65" />
        <path
          d="M65 18C52 21 44 33 47 46C50 58 63 65 75 61C63 59 56 49 56 38C56 29 60 22 65 18Z"
          fill="url(#moonClay)"
        />
        <ellipse cx="60" cy="71" rx="33" ry="12" fill="#E8E1F6" />
        <circle cx="84" cy="24" r="2.2" fill="#B59EE6" />
        <circle cx="38" cy="29" r="1.8" fill="#B59EE6" />
      </svg>
    }
  />
);

export const StackedStonesClay: React.FC<ArtProps> = ({ className = 'w-24 h-20' }) => (
  <ClayImageFrame
    src={stackedStonesImg}
    alt="Balanced stack of sage and lilac matte clay pebbles resting on calm water ripples"
    className={className}
    fallback={
      <svg viewBox="0 0 120 96" className={className} fill="none" aria-hidden="true">
        <ellipse cx="60" cy="78" rx="40" ry="10" fill="#DDEAE5" opacity="0.65" />
        <ellipse cx="60" cy="68" rx="30" ry="12" fill="#C6BEE0" />
        <ellipse cx="60" cy="51" rx="22" ry="10" fill="#DBE4DE" />
        <ellipse cx="60" cy="37" rx="16" ry="8" fill="#C9D8CD" />
        <ellipse cx="59" cy="25" rx="10" ry="6" fill="#EDEAF5" />
      </svg>
    }
  />
);

export const CalmFlameClay: React.FC<ArtProps> = ({ className = 'w-24 h-20' }) => (
  <ClayImageFrame
    src={calmFlameImg}
    alt="Sculpted terracotta matte clay flame inside a smooth droplet bowl"
    className={className}
    fallback={
      <svg viewBox="0 0 120 96" className={className} fill="none" aria-hidden="true">
        <defs>
          <linearGradient id="coralClay" x1="0.3" y1="0" x2="0.7" y2="1">
            <stop offset="0%" stopColor="#F5B2A1" />
            <stop offset="100%" stopColor="#D77B69" />
          </linearGradient>
        </defs>
        <ellipse cx="60" cy="74" rx="29" ry="9" fill="#EDBEB3" />
        <path
          d="M60 18C68 32 79 41 79 56C79 68 70 75 60 75C50 75 41 67 41 55C41 44 50 37 53 26C56 32 58 24 60 18Z"
          fill="url(#coralClay)"
        />
        <path
          d="M59 42C63 48 68 53 68 61C68 66 64 70 59 70C54 70 51 66 51 60C51 54 56 49 59 42Z"
          fill="#F4C7BB"
          opacity="0.75"
        />
      </svg>
    }
  />
);

export const BotanicalBookClay: React.FC<ArtProps> = ({ className = 'w-24 h-20' }) => (
  <ClayImageFrame
    src={botanicalBookImg}
    alt="Open pastel lilac matte clay book with a sprouting botanical leaf stem"
    className={className}
    fallback={
      <svg viewBox="0 0 120 96" className={className} fill="none" aria-hidden="true">
        <path d="M22 46C34 42 52 46 60 56V76C50 68 33 65 22 68Z" fill="#EFEAFA" stroke="#D7CCF0" strokeWidth="2" />
        <path d="M98 46C86 42 68 46 60 56V76C70 68 87 65 98 68Z" fill="#E1D5F8" stroke="#D1C2EE" strokeWidth="2" />
        <path d="M60 56V28" stroke="#9F8BC9" strokeWidth="3" strokeLinecap="round" />
        <path d="M60 36C48 36 42 26 44 18C53 19 60 27 60 36Z" fill="#C4B6E2" />
        <path d="M60 34C71 34 77 24 75 16C66 17 60 25 60 34Z" fill="#D9CEEF" />
      </svg>
    }
  />
);

export const GroundingPoseClay: React.FC<ArtProps & { syncDecode?: boolean }> = ({
  className = 'w-24 h-24',
  syncDecode = true,
}) => (
  <ClayImageFrame
    src={groundingPoseImg}
    alt="Faceless white matte clay meditating sculpture centered on a pebble inside lilac aura rings"
    className={className}
    priority
    syncDecode={syncDecode}
    frameClassName="rounded-2xl overflow-hidden bg-[#EDE7FA] ring-1 ring-[#4A2B7A]/10"
    fallback={
      <svg viewBox="0 0 120 120" className={className} fill="none" aria-hidden="true">
        <circle cx="60" cy="60" r="46" stroke="#C5B3EB" strokeWidth="2" opacity="0.5" />
        <circle cx="60" cy="60" r="34" stroke="#B29CE2" strokeWidth="2" opacity="0.65" />
        <circle cx="60" cy="60" r="22" fill="#E3D9F8" opacity="0.8" />
        <ellipse cx="60" cy="86" rx="28" ry="8" fill="#D5C8F2" />
        <path d="M45 81C45 64 51 55 60 55C69 55 75 64 75 81Z" fill="#FFFFFF" />
        <ellipse cx="60" cy="82" rx="18" ry="5" fill="#EBE3FA" />
        <circle cx="60" cy="44" r="9.5" fill="#FFFFFF" />
      </svg>
    }
  />
);

/**
 * Faceless 3D Matte Clay Meal Ceramic Visual — multi-layered sculpted 3D matte clay dishes with specular highlights.
 */
export const MealClayVisual: React.FC<{
  slot: 'Breakfast' | 'Mid-Day Snack' | 'Lunch' | 'Dinner';
  className?: string;
}> = ({ slot, className = 'w-24 h-24' }) => {
  const key = slot.replace(/\s+/g, '');
  const palette =
    slot === 'Breakfast'
      ? { aura: '#FDF2D6', mainTop: '#FFFFFF', mainMid: '#F4ECFF', mainBot: '#CFC0EE', accent: '#F4BC5C', leaf: '#8EC9A5', rim: '#FFE8B6' }
      : slot === 'Mid-Day Snack'
        ? { aura: '#E5F5EB', mainTop: '#FFFFFF', mainMid: '#EFF7F2', mainBot: '#BEDBCE', accent: '#E89B87', leaf: '#7EBD96', rim: '#F7D0C4' }
        : slot === 'Lunch'
          ? { aura: '#EFE7FC', mainTop: '#FFFFFF', mainMid: '#EFE7FB', mainBot: '#C0AFE7', accent: '#8E6CDA', leaf: '#92C7A7', rim: '#DDD0F8' }
          : { aura: '#E4DCF6', mainTop: '#FCF9FF', mainMid: '#EAE0FA', mainBot: '#A992DC', accent: '#5D3C9E', leaf: '#B6A2E5', rim: '#D3C3F5' };

  return (
    <div className={`relative flex items-center justify-center ${className}`}>
      <svg viewBox="0 0 128 128" className="w-full h-full clay-float" fill="none" aria-hidden="true">
        <defs>
          <radialGradient id={`mealAura_${key}`} cx="50%" cy="46%" r="48%">
            <stop offset="0%" stopColor={palette.aura} stopOpacity="0.98" />
            <stop offset="100%" stopColor={palette.aura} stopOpacity="0" />
          </radialGradient>
          <radialGradient id={`mealCeramic_${key}`} cx="35%" cy="28%" r="72%">
            <stop offset="0%" stopColor={palette.mainTop} />
            <stop offset="55%" stopColor={palette.mainMid} />
            <stop offset="100%" stopColor={palette.mainBot} />
          </radialGradient>
          <radialGradient id={`mealAccent_${key}`} cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.8" />
            <stop offset="45%" stopColor={palette.accent} />
            <stop offset="100%" stopColor={palette.mainBot} />
          </radialGradient>
        </defs>

        <circle cx="64" cy="62" r="54" fill={`url(#mealAura_${key})`} />
        <ellipse cx="64" cy="101" rx="38" ry="8" fill="#2C194D" opacity="0.11" />
        {/* Floating decorative clay pebbles */}
        <circle cx="24" cy="40" r="4.5" fill={palette.rim} opacity="0.7" />
        <circle cx="104" cy="44" r="3.5" fill={palette.leaf} opacity="0.55" />

        {slot === 'Breakfast' && (
          <>
            <path d="M51 39C48 33 53 27 50 20" stroke="#C5B3EB" strokeWidth="2.8" strokeLinecap="round" opacity="0.75" />
            <path d="M67 36C64 30 69 24 66 17" stroke="#C5B3EB" strokeWidth="2.8" strokeLinecap="round" opacity="0.9" />
            <ellipse cx="64" cy="77" rx="38" ry="15" fill={`url(#mealCeramic_${key})`} />
            <ellipse cx="64" cy="73" rx="28" ry="10" fill="#F8F3FF" />
            <ellipse cx="56" cy="71" rx="11" ry="7.5" fill="#FFFFFF" />
            <circle cx="57" cy="70" r="5.5" fill={palette.accent} />
            <circle cx="55" cy="68" r="1.8" fill="#FFF7DF" />
            <ellipse cx="77" cy="71" rx="8" ry="5" fill={palette.leaf} />
            <path d="M73 69C77 65 82 66 83 70" stroke="#EAF7EF" strokeWidth="1.5" strokeLinecap="round" />
          </>
        )}

        {slot === 'Mid-Day Snack' && (
          <>
            <ellipse cx="64" cy="80" rx="37" ry="13.5" fill={`url(#mealCeramic_${key})`} />
            <ellipse cx="64" cy="77" rx="28" ry="8.5" fill="#FFFFFF" />
            <circle cx="54" cy="65" r="13" fill={palette.accent} />
            <circle cx="50" cy="60" r="4" fill="#FFE6DD" opacity="0.65" />
            <circle cx="74" cy="69" r="9.5" fill={palette.leaf} />
            <circle cx="71" cy="65" r="3" fill="#EAF8EE" opacity="0.6" />
            <path d="M55 50C60 44 67 45 69 51C63 54 58 54 55 50Z" fill="#6FB387" />
          </>
        )}

        {slot === 'Lunch' && (
          <>
            <path d="M26 62C26 84 43 96 64 96C85 96 102 84 102 62Z" fill={`url(#mealCeramic_${key})`} />
            <ellipse cx="64" cy="62" rx="38" ry="12" fill="#FFFFFF" />
            <ellipse cx="64" cy="62" rx="31" ry="9" fill="#EBE1FA" />
            <circle cx="52" cy="61" r="7" fill={palette.accent} opacity="0.9" />
            <circle cx="50" cy="59" r="2" fill="#FFFFFF" opacity="0.65" />
            <circle cx="71" cy="62" r="7.5" fill={palette.leaf} />
            <circle cx="62" cy="56" r="5" fill="#F6C876" />
            <ellipse cx="78" cy="59" rx="4.5" ry="3" fill="#FFF7EA" />
          </>
        )}

        {slot === 'Dinner' && (
          <>
            <path d="M30 65C30 85 45 96 64 96C83 96 98 85 98 65Z" fill={`url(#mealCeramic_${key})`} />
            <ellipse cx="64" cy="65" rx="34" ry="11" fill="#FCF9FF" />
            <ellipse cx="64" cy="65" rx="26.5" ry="8" fill="#DACCF4" />
            <ellipse cx="58" cy="64" rx="9" ry="4.5" fill={palette.accent} opacity="0.45" />
            <circle cx="72" cy="64" r="4" fill="#F2CA7B" />
            <path d="M53 42C56 35 51 29 55 22" stroke="#B59EE4" strokeWidth="2.8" strokeLinecap="round" opacity="0.75" />
            <path d="M72 40C75 33 70 28 74 20" stroke="#B59EE4" strokeWidth="2.8" strokeLinecap="round" opacity="0.85" />
            <path d="M92 26C87 28 86 35 90 38C84 39 80 34 82 28C84 24 88 23 92 26Z" fill="#CFC0F0" opacity="0.8" />
          </>
        )}
      </svg>
    </div>
  );
};

export type ExerciseDemoMode =
  | 'BRISK_WALK'
  | 'SQUAT_SIT_STAND'
  | 'PUSH_UP'
  | 'SHOULDER_NECK_STRETCH'
  | 'BACK_MOBILITY'
  | 'KNEE_LIFT'
  | 'BREATHE_PELVIC'
  | 'CALF_RAISE'
  | 'ANKLE_PUMP'
  | 'GLUTE_BRIDGE'
  | 'PLANK_HOLD'
  | 'LUNGES_STEP'
  | 'JUMPING_JACKS';

export function resolveExerciseDemoMode(exerciseName = ''): {
  mode: ExerciseDemoMode;
  cue_en: string;
  cue_ur: string;
  steps_en: string[];
  steps_ur: string[];
} {
  const lower = exerciseName.toLowerCase();
  if (
    lower.includes('jump') ||
    lower.includes('jack') ||
    lower.includes('star jump') ||
    lower.includes('hop') ||
    lower.includes('skip') ||
    lower.includes('high knee')
  ) {
    return {
      mode: 'JUMPING_JACKS',
      cue_en: 'Hop feet wide as arms sweep overhead · Land softly on balls of feet',
      cue_ur: 'دونوں پاؤں باہر کھولیں اور بازو سر کے اوپر اٹھائیں · نرمی سے پنجوں پر اتریں',
      steps_en: [
        'Stand tall with feet together and arms by your sides',
        'Hop feet shoulder-width wide while sweeping arms overhead',
        'Return feet together smoothly on soft knees without slamming heels',
      ],
      steps_ur: [
        'پاؤں ملا کر اور بازو ساتھ رکھ کر سیدھے کھڑے ہوں',
        'ہلکی چھلانگ کے ساتھ پاؤں کھولیں اور دونوں بازو سر کے اوپر لے جائیں',
        'گھٹنوں کو ہلکا نرم رکھتے ہوئے واپس شروع کی حالت میں آئیں',
      ],
    };
  }
  if (lower.includes('calf raise') || lower.includes('heel raise')) {
    return {
      mode: 'CALF_RAISE',
      cue_en: 'Rise smoothly onto tiptoes (2s) · Lower heels slowly',
      cue_ur: 'آہستہ پنجوں پر اوپر اٹھیں (2 سیکنڈ) · ایڑیاں نرمی سے نیچے رکھیں',
      steps_en: ['Stand hip-width beside a wall or chair', 'Lift both heels straight up for 2 seconds', 'Lower heels slowly without bouncing'],
      steps_ur: ['دیوار یا کرسی کے سہارے سیدھے کھڑے ہوں', 'دونوں ایڑیاں 2 سیکنڈ کے لیے اوپر اٹھائیں', 'آہستہ ایڑیاں واپس فرش پر رکھیں'],
    };
  }
  if (lower.includes('ankle pump') || lower.includes('ankle circle')) {
    return {
      mode: 'ANKLE_PUMP',
      cue_en: 'Point toes forward · Flex back smoothly',
      cue_ur: 'پنجے آگے موڑیں اور پیچھے کھینچیں / گول گھمائیں',
      steps_en: ['Sit upright with back supported', 'Point toes forward then pull toward shins', 'Rotate ankles in slow wide circles'],
      steps_ur: ['کمر سیدھی کر کے کرسی پر بیٹھیں', 'پاؤں کے پنجے آگے اور پیچھے ہلائیں', 'ٹخنوں کو آہستہ گول گھمائیں'],
    };
  }
  if (lower.includes('glute bridge') || (lower.includes('bridge') && !lower.includes('cat'))) {
    return {
      mode: 'GLUTE_BRIDGE',
      cue_en: 'Press heels into mat · Lift hips level · Pause 2s',
      cue_ur: 'ایڑیاں میٹ پر جمائیں · کولہے اوپر اٹھائیں · 2 سیکنڈ روکیں',
      steps_en: ['Lie on back with knees bent and feet flat', 'Drive through heels to lift hips inline with knees', 'Hold 2 seconds without arching lower back'],
      steps_ur: ['گھٹنے موڑ کر کمر کے بل لیٹیں', 'ایڑیوں کے زور سے کولہے سیدھی لائن میں اوپر اٹھائیں', '2 سیکنڈ روک کر آہستہ نیچے آئیں'],
    };
  }
  if (lower.includes('plank')) {
    return {
      mode: 'PLANK_HOLD',
      cue_en: 'Elbows under shoulders · Brace core flat like a board',
      cue_ur: 'کہنیاں کندھوں کے نیچے · پیٹ کس کر جسم سیدھا رکھیں',
      steps_en: ['Rest forearms flat on mat under shoulders', 'Keep head, back & hips in one straight line', 'Breathe steadily — do not hold your breath'],
      steps_ur: ['کہنیاں کندھوں کے بالکل نیچے رکھیں', 'سر، کمر اور کولہے ایک سیدھی لائن میں رکھیں', 'سانس جاری رکھیں، سانس نہ روکیں'],
    };
  }
  if (lower.includes('lunge')) {
    return {
      mode: 'LUNGES_STEP',
      cue_en: 'Drop back knee softly toward floor · Drive up front heel',
      cue_ur: 'پچھلا گھٹنا نرمی سے نیچے لائیں · اگلی ایڑی سے اوپر اٹھیں',
      steps_en: ['Take one stride forward keeping torso tall', 'Lower back knee straight down (front knee over ankle)', 'Press up cleanly through front heel'],
      steps_ur: ['ایک قدم آگے رکھ کر کمر سیدھی رکھیں', 'پچھلا گھٹنا آہستہ نیچے جھکائیں', 'اگلی ایڑی کے زور سے واپس اوپر آئیں'],
    };
  }
  if (lower.includes('push') || lower.includes('pike') || lower.includes('incline')) {
    return {
      mode: 'PUSH_UP',
      cue_en: 'Bend elbows slowly toward wall/floor · Press smoothly back',
      cue_ur: 'کہنیاں آہستہ موڑ کر سینہ آگے لائیں · نرمی سے پیچھے دھکیلیں',
      steps_en: ['Place palms shoulder-width apart on wall or floor', 'Keep body straight as you bend elbows slowly', 'Exhale as you press back to starting position'],
      steps_ur: ['ہتھیلیاں کندھوں کے برابر دیوار یا فرش پر رکھیں', 'جسم سیدھا رکھتے ہوئے کہنیاں آہستہ موڑیں', 'سانس باہر نکالتے ہوئے واپس سیدھے ہوں'],
    };
  }
  if (lower.includes('squat') || lower.includes('sit-to-stand') || lower.includes('step-up')) {
    return {
      mode: 'SQUAT_SIT_STAND',
      cue_en: 'Sit hips back gently · Stand tall through both heels',
      cue_ur: 'کولہے پیچھے کر کے آہستہ بیٹھیں · ایڑیوں کے زور سے اٹھیں',
      steps_en: ['Feet shoulder-width apart in front of chair', 'Hinge hips back keeping knees behind toes', 'Stand tall smoothly while exhaling'],
      steps_ur: ['کرسی کے آگے پاؤں کندھوں کے برابر کھولیں', 'کولہے پیچھے لے جا کر نرمی سے بیٹھیں', 'سانس باہر چھوڑتے ہوئے سیدھے کھڑے ہوں'],
    };
  }
  if (lower.includes('seated knee') || lower.includes('knee ext') || lower.includes('leg lift')) {
    return {
      mode: 'KNEE_LIFT',
      cue_en: 'Straighten lower leg out · Hold 2s · Lower smoothly',
      cue_ur: 'گھٹنے سے ٹانگ سیدھی آگے اٹھائیں · 2 سیکنڈ روکیں',
      steps_en: ['Sit upright gripping seat edge lightly', 'Extend one shin straight forward until level', 'Hold 2 seconds, lower slowly & alternate legs'],
      steps_ur: ['کرسی پر کمر سیدھی کر کے بیٹھیں', 'ایک ٹانگ گھٹنے سے بالکل سیدھی آگے اٹھائیں', '2 سیکنڈ روکیں، آہستہ نیچے رکھیں اور دوسری ٹانگ بدلیں'],
    };
  }
  if (lower.includes('cat') || lower.includes('back') || lower.includes('pelvic tilt') || lower.includes('spine')) {
    return {
      mode: 'BACK_MOBILITY',
      cue_en: 'Arch spine gently upward · Dip waist smoothly while breathing',
      cue_ur: 'کمر کو نرمی سے اوپر موڑیں اور سانس کے ساتھ سیدھا کریں',
      steps_en: ['Hands under shoulders, knees under hips on mat', 'Round back smoothly like a cat while exhaling', 'Lower belly softly lifting chest on inhale'],
      steps_ur: ['میٹ پر ہاتھ کندھوں اور گھٹنے کولہوں کے نیچے رکھیں', 'سانس باہر نکالتے ہوئے کمر کو اوپر گول کریں', 'سانس اندر کھینچتے ہوئے کمر نرمی سے سیدھی کریں'],
    };
  }
  if (lower.includes('neck') || lower.includes('shoulder') || lower.includes('wrist') || lower.includes('stretch') || lower.includes('mobility') || lower.includes('opener')) {
    return {
      mode: 'SHOULDER_NECK_STRETCH',
      cue_en: 'Roll shoulders back & lift arms softly · Relax neck side-to-side',
      cue_ur: 'کندھے پیچھے گول گھمائیں اور بازو اوپر کھولیں · گردن ڈھیلی چھوڑیں',
      steps_en: ['Sit or stand tall with relaxed jaw', 'Roll shoulders up, back, and down in wide circles', 'Tilt ear gently side-to-side without forcing'],
      steps_ur: ['کمر سیدھی رکھ کر کندھے ڈھیلے چھوڑیں', 'کندھوں کو اوپر اور پیچھے بڑے دائرے میں گھمائیں', 'گردن کو بغیر جھٹکے ہلکا سا دائیں بائیں جھکائیں'],
    };
  }
  if (lower.includes('breath') || lower.includes('sigh') || lower.includes('pelvic floor') || lower.includes('kegel') || lower.includes('medit') || lower.includes('cool')) {
    return {
      mode: 'BREATHE_PELVIC',
      cue_en: 'Double inhale through nose (4s) · Long slow mouth exhale (6s)',
      cue_ur: 'ناک سے دو گہرے سانس اندر (4 سیکنڈ) · منہ سے لمبا سانس باہر (6 سیکنڈ)',
      steps_en: ['Sit comfortably upright with relaxed shoulders', 'Inhale slowly through nose until chest expands', 'Exhale softly twice as long to calm heart rate'],
      steps_ur: ['کندھے ڈھیلے چھوڑ کر آرام سے بیٹھیں', 'ناک سے گہرا اور آہستہ سانس اندر کھینچیں', 'منہ سے آہستہ دوگنا لمبا سانس باہر چھوڑیں'],
    };
  }
  return {
    mode: 'BRISK_WALK',
    cue_en: 'Chest tall · Natural arm swing & steady heel-to-toe stride',
    cue_ur: 'سینہ سیدھا · بازو قدرتی ہلائیں اور ہموار قدم اٹھائیں',
    steps_en: ['Keep head up looking 5 meters ahead', 'Swing bent elbows comfortably opposite to legs', 'Land smoothly on heels rolling through toes'],
    steps_ur: ['نظر سامنے رکھیں اور کمر سیدھی رکھیں', 'قدموں کے ساتھ بازو قدرتی انداز میں ہلائیں', 'ایڑی سے پنجے کی طرف ہموار قدم رکھیں'],
  };
}

/**
 * Strictly Faceless 3D Matte Clay Exercise Demonstration Sculpture Player.
 * Every jointed exercise uses a rigid hierarchical bone chain (ParentPivot -> ChildPivot)
 * anchored in SVG viewBox coordinates with transform-box: view-box so zero joints ever detach.
 */
export const ExerciseClayMotion: React.FC<{
  exerciseName?: string;
  isActive?: boolean;
  showCuePill?: boolean;
  locale?: 'en' | 'ur';
  className?: string;
}> = ({ exerciseName = '', isActive = false, showCuePill = false, locale = 'en', className = 'w-28 h-28' }) => {
  const { mode, cue_en, cue_ur } = resolveExerciseDemoMode(exerciseName);
  const rawUid = React.useId().replace(/[^a-zA-Z0-9]/g, '');
  const uid = rawUid || 'ex';

  const anim = (cls: string) => (isActive || showCuePill ? cls : '');

  return (
    <div
      className={`relative flex flex-col items-center justify-center rounded-2xl bg-gradient-to-b from-[#F4EEFD] via-[#EFE7FC] to-[#E4D8F8] dark:from-[#2C1A4E] dark:via-[#241542] dark:to-[#1B0F33] border border-[#4A2B7A]/12 dark:border-white/10 overflow-hidden shadow-inner ${className}`}
    >
      <svg viewBox="0 0 220 176" className="w-full h-full block" fill="none" aria-hidden="true">
        <defs>
          <radialGradient id={`stageAura_${uid}`} cx="50%" cy="46%" r="52%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.92" />
            <stop offset="55%" stopColor="#D7C7F7" stopOpacity="0.48" />
            <stop offset="100%" stopColor="#D7C7F7" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`archClay_${uid}`} x1="0.15" y1="0" x2="0.85" y2="1">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.88" />
            <stop offset="100%" stopColor="#D1C0F0" stopOpacity="0.4" />
          </linearGradient>
          <radialGradient id={`skinClay_${uid}`} cx="34%" cy="28%" r="72%">
            <stop offset="0%" stopColor="#FFFBF8" />
            <stop offset="68%" stopColor="#F1E2DA" />
            <stop offset="100%" stopColor="#D6BFB5" />
          </radialGradient>
          <linearGradient id={`hairClay_${uid}`} x1="0.2" y1="0" x2="0.8" y2="1">
            <stop offset="0%" stopColor="#5D4288" />
            <stop offset="100%" stopColor="#2B174B" />
          </linearGradient>
          <linearGradient id={`sweaterFront_${uid}`} x1="0.15" y1="0" x2="0.85" y2="1">
            <stop offset="0%" stopColor="#FAF7FF" />
            <stop offset="52%" stopColor="#DFD1F8" />
            <stop offset="100%" stopColor="#9E82D8" />
          </linearGradient>
          <linearGradient id={`sweaterBack_${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#CFC0EF" />
            <stop offset="100%" stopColor="#7C5EBA" />
          </linearGradient>
          <linearGradient id={`pantsFront_${uid}`} x1="0.1" y1="0" x2="0.9" y2="1">
            <stop offset="0%" stopColor="#F5F0FD" />
            <stop offset="60%" stopColor="#D8C9F5" />
            <stop offset="100%" stopColor="#A287D9" />
          </linearGradient>
          <linearGradient id={`pantsBack_${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#C1AFE8" />
            <stop offset="100%" stopColor="#7758B8" />
          </linearGradient>
          <linearGradient id={`propClay_${uid}`} x1="0" y1="0" x2="0.8" y2="1">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="60%" stopColor="#E6DCFA" />
            <stop offset="100%" stopColor="#B8A2E4" />
          </linearGradient>
        </defs>

        {/* Studio Arch & Soft Floor Grounding */}
        <circle cx="110" cy="84" r="72" fill={`url(#stageAura_${uid})`} className={mode === 'BREATHE_PELVIC' ? anim('clay-breathe') : ''} />
        <path
          d="M66 150V76C66 51 85 32 110 32C135 32 154 51 154 76V150"
          stroke={`url(#archClay_${uid})`}
          strokeWidth="18"
          strokeLinecap="round"
          opacity="0.65"
        />
        <ellipse cx="110" cy="151" rx="70" ry="10.5" fill="#2C194D" opacity="0.14" />

        {/* 1. BREATHE & PELVIC GROUNDING (Lotus Posture with Soft Chest Lift) */}
        {mode === 'BREATHE_PELVIC' && (
          <g>
            <circle cx="110" cy="84" r="54" stroke="#B79EEB" strokeWidth="2" strokeDasharray="5 5" opacity="0.55" className={anim('clay-breathe')} />
            <circle cx="110" cy="84" r="41" stroke="#9F80E0" strokeWidth="2.2" opacity="0.5" className={anim('clay-breathe')} />
            <circle cx="44" cy="96" r="6" fill={`url(#propClay_${uid})`} opacity="0.9" />
            <circle cx="176" cy="78" r="7.5" fill={`url(#propClay_${uid})`} opacity="0.82" />
            <ellipse cx="110" cy="142" rx="44" ry="12" fill={`url(#propClay_${uid})`} />
            <g className={anim('clay2-chest-lift')}>
              {/* Crossed lotus knees & tucked ankles */}
              <path d="M72 134C72 121 86 118 110 120C134 118 148 121 148 134C144 142 126 144 110 144C94 144 76 142 72 134Z" fill={`url(#pantsFront_${uid})`} />
              <ellipse cx="95" cy="138" rx="11" ry="5" fill={`url(#pantsBack_${uid})`} />
              <ellipse cx="125" cy="138" rx="11" ry="5" fill={`url(#pantsFront_${uid})`} />
              {/* Sweater torso */}
              <path d="M84 126C83 94 94 76 110 76C126 76 137 94 136 126Z" fill={`url(#sweaterFront_${uid})`} />
              {/* Relaxed arms with sculpted hands resting on knees */}
              <path d="M88 86C79 99 78 116 88 125" stroke={`url(#sweaterFront_${uid})`} strokeWidth="12" strokeLinecap="round" />
              <path d="M132 86C141 99 142 116 132 125" stroke={`url(#sweaterFront_${uid})`} strokeWidth="12" strokeLinecap="round" />
              <ellipse cx="90" cy="126" rx="5.5" ry="4.5" fill={`url(#skinClay_${uid})`} />
              <ellipse cx="130" cy="126" rx="5.5" ry="4.5" fill={`url(#skinClay_${uid})`} />
              {/* Neck + Strictly Faceless Head + Hair Cap */}
              <rect x="105" y="67" width="10" height="12" rx="5" fill={`url(#skinClay_${uid})`} />
              <circle cx="110" cy="54" r="15" fill={`url(#skinClay_${uid})`} />
              <path d="M95 52C95 40 102 35 111 35C120 35 126 42 125 51C118 48 103 48 95 52Z" fill={`url(#hairClay_${uid})`} />
            </g>
          </g>
        )}

        {/* 2. BRISK WALK (Rigid Hip -> Knee -> Ankle Hierarchical Chain) */}
        {mode === 'BRISK_WALK' && (
          <g className={anim('clay2-walk-bob')}>
            <circle cx="48" cy="151" r="2.6" fill="#9D83D6" opacity="0.55" />
            <circle cx="68" cy="153" r="3" fill="#9D83D6" opacity="0.65" />
            <circle cx="152" cy="153" r="3" fill="#9D83D6" opacity="0.65" />
            <circle cx="172" cy="151" r="2.6" fill="#9D83D6" opacity="0.55" />

            {/* Back Leg: Hip (106,98) -> Thigh -> Knee (106,123) -> Shin -> Sneaker */}
            <g className={anim('clay2-walk-leg-b')}>
              <path d="M106 98L106 123" stroke={`url(#pantsBack_${uid})`} strokeWidth="14" strokeLinecap="round" />
              <circle cx="106" cy="123" r="7" fill={`url(#pantsBack_${uid})`} />
              <g className={anim('clay2-walk-knee-b')}>
                <path d="M106 123L106 144" stroke={`url(#pantsBack_${uid})`} strokeWidth="13" strokeLinecap="round" />
                <ellipse cx="110" cy="147" rx="9.5" ry="4.6" fill="#5D4288" />
                <path d="M102 149H118" stroke="#D7C8F5" strokeWidth="1.8" strokeLinecap="round" />
              </g>
            </g>

            {/* Back Arm (anchored at shoulder 104,64) */}
            <g className={anim('clay2-walk-arm-b')}>
              <path d="M104 64L100 84L109 94" stroke={`url(#sweaterBack_${uid})`} strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" />
              <ellipse cx="111" cy="95" rx="5.2" ry="4.4" fill={`url(#skinClay_${uid})`} />
            </g>

            {/* Torso + Strictly Faceless Head */}
            <path d="M93 102C91 74 96 58 108 58C120 58 125 74 121 102Z" fill={`url(#sweaterFront_${uid})`} />
            <rect x="104" y="48" width="9" height="12" rx="4.5" fill={`url(#skinClay_${uid})`} />
            <circle cx="111" cy="36" r="14" fill={`url(#skinClay_${uid})`} />
            <path d="M96 36C96 24 104 20 113 21C120 22 124 26 125 32C116 29 107 32 103 42C98 41 96 39 96 36Z" fill={`url(#hairClay_${uid})`} />

            {/* Front Leg: Hip (109,98) -> Thigh -> Knee (109,123) -> Shin -> White/Purple Sneaker */}
            <g className={anim('clay2-walk-leg-a')}>
              <path d="M109 98L109 123" stroke={`url(#pantsFront_${uid})`} strokeWidth="14.5" strokeLinecap="round" />
              <circle cx="109" cy="123" r="7.2" fill={`url(#pantsFront_${uid})`} />
              <g className={anim('clay2-walk-knee-a')}>
                <path d="M109 123L109 144" stroke={`url(#pantsFront_${uid})`} strokeWidth="13.5" strokeLinecap="round" />
                <ellipse cx="114" cy="147" rx="10" ry="4.8" fill="#FFFFFF" stroke="#8C71C7" strokeWidth="1.6" />
                <path d="M106 149H122" stroke="#6F4DB8" strokeWidth="2" strokeLinecap="round" />
              </g>
            </g>

            {/* Front Arm (anchored at shoulder 110,64) */}
            <g className={anim('clay2-walk-arm-a')}>
              <path d="M110 64L114 84L124 92" stroke={`url(#sweaterFront_${uid})`} strokeWidth="11.5" strokeLinecap="round" strokeLinejoin="round" />
              <ellipse cx="126" cy="93" rx="5.2" ry="4.5" fill={`url(#skinClay_${uid})`} />
            </g>

            <path d="M164 68L174 76L164 84" stroke="#6F4DB8" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" opacity="0.7" />
          </g>
        )}

        {/* 3. SQUAT / CHAIR SIT-TO-STAND (Rigid Ankle -> Shin -> Knee -> Thigh -> Hip -> Torso -> Arm) */}
        {mode === 'SQUAT_SIT_STAND' && (
          <g>
            {/* Sculpted 3D Clay Stool positioned under hip sit-point on left */}
            <rect x="44" y="112" width="44" height="10" rx="5" fill={`url(#propClay_${uid})`} />
            <rect x="50" y="122" width="7.5" height="27" rx="3.7" fill="#B5A0E2" />
            <rect x="75" y="122" width="7.5" height="27" rx="3.7" fill="#C9B7EE" />

            {/* Fixed planted sneakers on floor */}
            <ellipse cx="122" cy="147" rx="9" ry="4.5" fill="#5D4288" />
            <ellipse cx="128" cy="147" rx="10" ry="4.8" fill="#FFFFFF" stroke="#8C71C7" strokeWidth="1.6" />

            {/* Rigid Chain from Ankle (122,145) -> Shin -> Knee (122,117) -> Thigh -> Hip (122,89) -> Torso */}
            <g className={anim('clay2-squat-shin')}>
              <path d="M117 145L117 117" stroke={`url(#pantsBack_${uid})`} strokeWidth="13" strokeLinecap="round" />
              <path d="M122 145L122 117" stroke={`url(#pantsFront_${uid})`} strokeWidth="14" strokeLinecap="round" />
              <circle cx="122" cy="117" r="7.2" fill={`url(#pantsFront_${uid})`} />

              <g className={anim('clay2-squat-thigh')}>
                <path d="M117 117L117 89" stroke={`url(#pantsBack_${uid})`} strokeWidth="13.5" strokeLinecap="round" />
                <path d="M122 117L122 89" stroke={`url(#pantsFront_${uid})`} strokeWidth="14.5" strokeLinecap="round" />
                <circle cx="122" cy="89" r="7.8" fill={`url(#pantsFront_${uid})`} />

                <g className={anim('clay2-squat-torso')}>
                  {/* Upright sculpted torso from hip (122,89) up to shoulder (120,60) */}
                  <path d="M107 90C106 70 111 56 121 56C131 56 135 70 131 90Z" fill={`url(#sweaterFront_${uid})`} />
                  <rect x="115" y="46" width="9" height="12" rx="4.5" fill={`url(#skinClay_${uid})`} />
                  <circle cx="121" cy="35" r="13.5" fill={`url(#skinClay_${uid})`} />
                  <path d="M107 34C107 23 114 19 123 20C130 21 134 25 134 31C126 29 117 31 113 40C109 39 107 36 107 34Z" fill={`url(#hairClay_${uid})`} />
                  {/* Counterbalance Arm anchored at shoulder (120,62) */}
                  <g className={anim('clay2-squat-arm')}>
                    <path d="M120 62L120 88" stroke={`url(#sweaterFront_${uid})`} strokeWidth="11.5" strokeLinecap="round" />
                    <ellipse cx="120" cy="91" rx="5.2" ry="4.5" fill={`url(#skinClay_${uid})`} />
                  </g>
                </g>
              </g>
            </g>

            <path d="M174 68V110M169 73L174 68L179 73M169 105L174 110L179 105" stroke="#6F4DB8" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" opacity="0.7" />
          </g>
        )}

        {/* 4. SEATED KNEE EXTENSION / LEG LIFT */}
        {mode === 'KNEE_LIFT' && (
          <g>
            <rect x="50" y="102" width="56" height="11" rx="5.5" fill={`url(#propClay_${uid})`} />
            <rect x="56" y="113" width="7.5" height="36" rx="3.7" fill="#B5A0E2" />
            <rect x="92" y="113" width="7.5" height="36" rx="3.7" fill="#C9B7EE" />

            {/* Resting far thigh + knee + shin + sneaker */}
            <path d="M84 99L108 103L108 144" stroke={`url(#pantsBack_${uid})`} strokeWidth="13" strokeLinecap="round" strokeLinejoin="round" />
            <ellipse cx="113" cy="147" rx="9" ry="4.5" fill="#5D4288" />

            {/* Seated torso, gripping arm, near thigh + strictly faceless head */}
            <path d="M62 102C62 74 69 60 80 60C91 60 97 74 94 102Z" fill={`url(#sweaterFront_${uid})`} />
            <path d="M82 99L114 104" stroke={`url(#pantsFront_${uid})`} strokeWidth="15" strokeLinecap="round" />
            <circle cx="114" cy="104" r="7.5" fill={`url(#pantsFront_${uid})`} />
            <path d="M82 68L88 88L100 95" stroke={`url(#sweaterFront_${uid})`} strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" />
            <ellipse cx="102" cy="96" rx="5" ry="4.4" fill={`url(#skinClay_${uid})`} />
            <rect x="75" y="50" width="9" height="12" rx="4.5" fill={`url(#skinClay_${uid})`} />
            <circle cx="82" cy="39" r="13.5" fill={`url(#skinClay_${uid})`} />
            <path d="M68 38C68 27 75 23 84 24C91 25 95 29 95 35C87 33 78 35 74 44C70 43 68 40 68 38Z" fill={`url(#hairClay_${uid})`} />

            {/* Extending shin anchored rigidly at knee (114, 104) */}
            <g className={anim('clay2-knee-shin')}>
              <path d="M114 104L114 144" stroke={`url(#pantsFront_${uid})`} strokeWidth="14" strokeLinecap="round" />
              <ellipse cx="119" cy="146" rx="9.5" ry="4.8" fill="#FFFFFF" stroke="#8C71C7" strokeWidth="1.6" />
            </g>

            <path d="M130 140C150 134 164 118 166 98" stroke="#6F4DB8" strokeWidth="2.4" strokeDasharray="4 4" strokeLinecap="round" opacity="0.75" />
            <path d="M161 103L166 96L171 103" stroke="#6F4DB8" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" opacity="0.8" />
          </g>
        )}

        {/* 5. WALL / INCLINE PUSH-UP (Rigid Ankle -> Body -> Shoulder -> UpperArm -> Elbow -> Forearm) */}
        {mode === 'PUSH_UP' && (
          <g>
            {/* 3D Clay Wall Pillar on right */}
            <rect x="150" y="28" width="28" height="122" rx="11" fill={`url(#propClay_${uid})`} />
            <rect x="150" y="52" width="6" height="32" rx="3" fill="#B29AE0" opacity="0.65" />

            {/* Whole rigid plank body anchored at ankles (62, 144) */}
            <g className={anim('clay2-pushup-body')}>
              {/* Bilateral straight legs */}
              <path d="M58 144L79 103" stroke={`url(#pantsBack_${uid})`} strokeWidth="13" strokeLinecap="round" />
              <path d="M64 144L84 104" stroke={`url(#pantsFront_${uid})`} strokeWidth="14" strokeLinecap="round" />
              <ellipse cx="64" cy="147" rx="9" ry="4.5" fill="#5D4288" />
              <ellipse cx="69" cy="147" rx="9.5" ry="4.6" fill="#FFFFFF" stroke="#8C71C7" strokeWidth="1.6" />

              {/* Braced Torso up to shoulder (106, 62) */}
              <path d="M75 106L95 62C100 54 113 56 115 66L97 109Z" fill={`url(#sweaterFront_${uid})`} />
              <rect x="103" y="45" width="8.5" height="12" rx="4" transform="rotate(14 103 45)" fill={`url(#skinClay_${uid})`} />
              <circle cx="111" cy="38" r="13" fill={`url(#skinClay_${uid})`} />
              <path d="M97 36C97 26 104 22 113 23C120 24 124 28 124 34C116 32 108 34 103 42C99 41 97 38 97 36Z" fill={`url(#hairClay_${uid})`} />

              {/* Shoulder (106,62) -> Upper Arm -> Elbow (128,62) -> Forearm -> Palm against Wall */}
              <g className={anim('clay2-pushup-uarm')}>
                <path d="M106 62L128 62" stroke={`url(#sweaterFront_${uid})`} strokeWidth="11.5" strokeLinecap="round" />
                <circle cx="128" cy="62" r="5.8" fill={`url(#sweaterFront_${uid})`} />
                <g className={anim('clay2-pushup-farm')}>
                  <path d="M128 62L150 62" stroke={`url(#sweaterFront_${uid})`} strokeWidth="10.5" strokeLinecap="round" />
                  <ellipse cx="151" cy="62" rx="4.5" ry="6.2" fill={`url(#skinClay_${uid})`} />
                </g>
              </g>
            </g>

            <path d="M126 122H144M139 117L144 122L139 127" stroke="#6F4DB8" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" opacity="0.75" />
          </g>
        )}

        {/* 6. BACK MOBILITY / CAT-COW (Full bilateral knees + arms on mat) */}
        {mode === 'BACK_MOBILITY' && (
          <g>
            <rect x="34" y="138" width="152" height="13" rx="6.5" fill={`url(#propClay_${uid})`} />

            {/* Far kneeling leg & far arm */}
            <path d="M44 136H69L71 98" stroke={`url(#pantsBack_${uid})`} strokeWidth="12.5" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M132 98V136" stroke={`url(#sweaterBack_${uid})`} strokeWidth="10" strokeLinecap="round" />

            {/* Near kneeling leg & planted near arm */}
            <path d="M48 138H76L78 98" stroke={`url(#pantsFront_${uid})`} strokeWidth="14" strokeLinecap="round" strokeLinejoin="round" />
            <ellipse cx="47" cy="138" rx="6" ry="4" fill="#FFFFFF" stroke="#8C71C7" strokeWidth="1.4" />
            <path d="M139 98V138" stroke={`url(#sweaterFront_${uid})`} strokeWidth="11.5" strokeLinecap="round" />
            <ellipse cx="141" cy="139" rx="6" ry="4" fill={`url(#skinClay_${uid})`} />

            {/* Arching Spine + Gentle Nodding Head */}
            <g className={anim('clay2-spine-arch')}>
              <path d="M68 97C84 82 122 82 142 97C134 108 78 108 68 97Z" fill={`url(#sweaterFront_${uid})`} />
            </g>
            <g className={anim('clay2-cat-head')}>
              <circle cx="155" cy="83" r="13" fill={`url(#skinClay_${uid})`} />
              <path d="M142 82C142 71 149 67 158 68C164 69 167 73 168 79C160 77 151 79 147 87C143 86 142 84 142 82Z" fill={`url(#hairClay_${uid})`} />
            </g>

            <path d="M106 54V74M101 59L106 54L111 59M101 69L106 74L111 69" stroke="#6F4DB8" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" opacity="0.72" />
          </g>
        )}

        {/* 7. SHOULDER & NECK STRETCH (Seated on bench with full bent bilateral legs + sneakers, zero boxes) */}
        {mode === 'SHOULDER_NECK_STRETCH' && (
          <g>
            {/* Sculpted clay bench */}
            <rect x="74" y="114" width="72" height="10" rx="5" fill={`url(#propClay_${uid})`} />
            <rect x="82" y="124" width="7" height="25" rx="3.5" fill="#B5A0E2" />
            <rect x="131" y="124" width="7" height="25" rx="3.5" fill="#C9B7EE" />

            {/* Full bilateral seated legs + knees + shins + sneakers */}
            <path d="M98 113V144" stroke={`url(#pantsFront_${uid})`} strokeWidth="14" strokeLinecap="round" />
            <path d="M122 113V144" stroke={`url(#pantsBack_${uid})`} strokeWidth="14" strokeLinecap="round" />
            <circle cx="98" cy="113" r="7.2" fill={`url(#pantsFront_${uid})`} />
            <circle cx="122" cy="113" r="7.2" fill={`url(#pantsBack_${uid})`} />
            <ellipse cx="97" cy="147" rx="8" ry="4.5" fill="#FFFFFF" stroke="#8C71C7" strokeWidth="1.5" />
            <ellipse cx="123" cy="147" rx="8" ry="4.5" fill="#FFFFFF" stroke="#8C71C7" strokeWidth="1.5" />

            {/* Sweater torso */}
            <path d="M88 115C88 84 95 68 110 68C125 68 132 84 132 115Z" fill={`url(#sweaterFront_${uid})`} />

            {/* Left & Right Arms anchored at (91,70) and (129,70) */}
            <g className={anim('clay2-arm-raise-l')}>
              <path d="M91 70C74 75 66 90 70 105" stroke={`url(#sweaterBack_${uid})`} strokeWidth="11.5" strokeLinecap="round" />
              <ellipse cx="71" cy="108" rx="5.2" ry="4.5" fill={`url(#skinClay_${uid})`} />
            </g>
            <g className={anim('clay2-arm-raise-r')}>
              <path d="M129 70C146 75 154 90 150 105" stroke={`url(#sweaterFront_${uid})`} strokeWidth="11.5" strokeLinecap="round" />
              <ellipse cx="149" cy="108" rx="5.2" ry="4.5" fill={`url(#skinClay_${uid})`} />
            </g>

            {/* Neck + Gentle tilting faceless head */}
            <rect x="105" y="58" width="10" height="12" rx="5" fill={`url(#skinClay_${uid})`} />
            <g className={anim('clay2-head-tilt')}>
              <circle cx="110" cy="46" r="14.5" fill={`url(#skinClay_${uid})`} />
              <path d="M95 44C95 33 102 28 111 28C120 28 125 34 125 42C117 40 103 40 95 44Z" fill={`url(#hairClay_${uid})`} />
            </g>

            <path d="M52 72C52 56 62 46 76 42" stroke="#6F4DB8" strokeWidth="2.2" strokeDasharray="4 4" strokeLinecap="round" opacity="0.65" />
            <path d="M168 72C168 56 158 46 144 42" stroke="#6F4DB8" strokeWidth="2.2" strokeDasharray="4 4" strokeLinecap="round" opacity="0.65" />
          </g>
        )}

        {/* 8. STANDING CALF RAISES (Vertical rise onto tiptoes with ankle flexion) */}
        {mode === 'CALF_RAISE' && (
          <g>
            {/* Support bar on left */}
            <rect x="46" y="42" width="12" height="108" rx="6" fill={`url(#propClay_${uid})`} />
            <g className={anim('clay2-calf-lift')}>
              {/* Bilateral straight standing legs */}
              <path d="M98 100L98 142" stroke={`url(#pantsBack_${uid})`} strokeWidth="13.5" strokeLinecap="round" />
              <path d="M110 100L110 142" stroke={`url(#pantsFront_${uid})`} strokeWidth="14" strokeLinecap="round" />
              <path d="M94 102C92 74 97 58 109 58C121 58 126 74 121 102Z" fill={`url(#sweaterFront_${uid})`} />
              {/* Support arm resting on rail */}
              <path d="M96 68L58 84" stroke={`url(#sweaterFront_${uid})`} strokeWidth="11" strokeLinecap="round" />
              <ellipse cx="57" cy="84" rx="5.2" ry="4.5" fill={`url(#skinClay_${uid})`} />
              <rect x="103" y="48" width="9" height="12" rx="4.5" fill={`url(#skinClay_${uid})`} />
              <circle cx="110" cy="36" r="13.5" fill={`url(#skinClay_${uid})`} />
              <path d="M96 36C96 25 103 21 112 22C119 23 123 27 123 33C115 31 107 33 102 42C98 41 96 38 96 36Z" fill={`url(#hairClay_${uid})`} />
              {/* Articulated feet pivoting at (112, 141) so toes stay planted on floor during heel raise */}
              <g className={anim('clay2-calf-foot')}>
                <ellipse cx="105" cy="146" rx="9.5" ry="4.4" fill="#5D4288" />
                <ellipse cx="117" cy="146" rx="10.5" ry="4.6" fill="#FFFFFF" stroke="#8C71C7" strokeWidth="1.6" />
              </g>
            </g>
            <path d="M168 92V124M163 97L168 92L173 97M163 119L168 124L173 119" stroke="#6F4DB8" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" opacity="0.75" />
          </g>
        )}

        {/* 9. SEATED ANKLE PUMPS & CIRCLES */}
        {mode === 'ANKLE_PUMP' && (
          <g>
            <rect x="46" y="100" width="52" height="11" rx="5.5" fill={`url(#propClay_${uid})`} />
            <rect x="52" y="111" width="7.5" height="38" rx="3.7" fill="#B5A0E2" />
            <rect x="84" y="111" width="7.5" height="38" rx="3.7" fill="#C9B7EE" />
            <path d="M58 100C58 72 65 58 76 58C87 58 93 72 90 100Z" fill={`url(#sweaterFront_${uid})`} />
            <path d="M78 68L84 88L95 95" stroke={`url(#sweaterFront_${uid})`} strokeWidth="10.5" strokeLinecap="round" strokeLinejoin="round" />
            <ellipse cx="96" cy="96" rx="4.8" ry="4.2" fill={`url(#skinClay_${uid})`} />
            <rect x="71" y="48" width="9" height="12" rx="4.5" fill={`url(#skinClay_${uid})`} />
            <circle cx="78" cy="37" r="13.5" fill={`url(#skinClay_${uid})`} />
            <path d="M64 36C64 25 71 21 80 22C87 23 91 27 91 33C83 31 74 33 70 42C66 41 64 38 64 36Z" fill={`url(#hairClay_${uid})`} />
            {/* Far resting leg */}
            <path d="M74 97L104 102L104 143" stroke={`url(#pantsBack_${uid})`} strokeWidth="13" strokeLinecap="round" strokeLinejoin="round" />
            <ellipse cx="109" cy="146" rx="9" ry="4.5" fill="#5D4288" />
            {/* Near active leg + pivoting ankle/sneaker */}
            <path d="M78 97L114 102L114 140" stroke={`url(#pantsFront_${uid})`} strokeWidth="14" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="114" cy="102" r="7.2" fill={`url(#pantsFront_${uid})`} />
            <g className={anim('clay2-ankle-pump')}>
              <ellipse cx="122" cy="142" rx="12" ry="5.2" fill="#FFFFFF" stroke="#6F4DB8" strokeWidth="2" />
            </g>
            <path d="M144 132A12 12 0 1 1 134 146" stroke="#6F4DB8" strokeWidth="2.4" strokeLinecap="round" opacity="0.75" />
            <path d="M142 127L145 133L138 134" stroke="#6F4DB8" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        )}

        {/* 10. FLOOR GLUTE BRIDGE (Rigid Shoulder -> Torso -> Hip -> Thigh -> Knee -> Shin chain) */}
        {mode === 'GLUTE_BRIDGE' && (
          <g>
            <rect x="26" y="138" width="168" height="13" rx="6.5" fill={`url(#propClay_${uid})`} />
            {/* Fixed Head & Shoulders resting cleanly on mat */}
            <circle cx="44" cy="126" r="12.5" fill={`url(#skinClay_${uid})`} />
            <path d="M32 126C32 116 38 112 46 113C51 114 54 117 54 122C47 121 40 123 36 130Z" fill={`url(#hairClay_${uid})`} />
            <circle cx="60" cy="130" r="8" fill={`url(#sweaterFront_${uid})`} />
            {/* Fixed arm stabilizing alongside mat */}
            <path d="M62 135H98" stroke={`url(#sweaterBack_${uid})`} strokeWidth="9" strokeLinecap="round" />
            <ellipse cx="101" cy="135" rx="4.5" ry="3.8" fill={`url(#skinClay_${uid})`} />
            {/* Fixed Planted Sneakers at mat (ankle sits at 160,136) */}
            <ellipse cx="164" cy="138" rx="9.5" ry="4.5" fill="#5D4288" />
            <ellipse cx="167" cy="138" rx="10" ry="4.8" fill="#FFFFFF" stroke="#8C71C7" strokeWidth="1.6" />

            {/* Rigid Chain: Shoulder (60,130) -> Torso -> Hip (108,130) -> Thigh -> Knee (150,130) -> Shin */}
            <g className={anim('clay2-bridge-torso')}>
              <path d="M60 130L108 130" stroke={`url(#sweaterFront_${uid})`} strokeWidth="17" strokeLinecap="round" />
              <circle cx="108" cy="130" r="8" fill={`url(#pantsFront_${uid})`} />

              <g className={anim('clay2-bridge-thigh')}>
                <path d="M108 130L150 130" stroke={`url(#pantsBack_${uid})`} strokeWidth="13.5" strokeLinecap="round" />
                <path d="M108 130L150 130" stroke={`url(#pantsFront_${uid})`} strokeWidth="14.5" strokeLinecap="round" />
                <circle cx="150" cy="130" r="7.4" fill={`url(#pantsFront_${uid})`} />

                <g className={anim('clay2-bridge-shin')}>
                  <path d="M150 130L187 130" stroke={`url(#pantsFront_${uid})`} strokeWidth="13.5" strokeLinecap="round" />
                </g>
              </g>
            </g>

            <path d="M110 74V100M105 79L110 74L115 79" stroke="#6F4DB8" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" opacity="0.78" />
          </g>
        )}

        {/* 11. FOREARM PLANK HOLD */}
        {mode === 'PLANK_HOLD' && (
          <g>
            <rect x="24" y="138" width="172" height="13" rx="6.5" fill={`url(#propClay_${uid})`} />
            <path d="M56 84H154" stroke="#6F4DB8" strokeWidth="2.1" strokeDasharray="4 4" strokeLinecap="round" opacity="0.58" />
            <g className={anim('clay2-plank-brace')}>
              <ellipse cx="38" cy="134" rx="5.5" ry="7.8" fill="#5D4288" />
              <ellipse cx="41" cy="134" rx="5.8" ry="8" fill="#FFFFFF" stroke="#8C71C7" strokeWidth="1.6" />
              <path d="M42 130L98 108" stroke={`url(#pantsBack_${uid})`} strokeWidth="13" strokeLinecap="round" />
              <path d="M44 131L100 107" stroke={`url(#pantsFront_${uid})`} strokeWidth="13.5" strokeLinecap="round" />
              <path d="M97 107L148 101" stroke={`url(#sweaterFront_${uid})`} strokeWidth="17.5" strokeLinecap="round" />
              <path d="M145 103L142 133L164 133" stroke={`url(#sweaterBack_${uid})`} strokeWidth="9.5" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M149 102L147 134L172 134" stroke={`url(#sweaterFront_${uid})`} strokeWidth="10.8" strokeLinecap="round" strokeLinejoin="round" />
              <ellipse cx="174" cy="134" rx="5.2" ry="4.4" fill={`url(#skinClay_${uid})`} />
              <rect x="150" y="92" width="11" height="9" rx="4.5" transform="rotate(8 150 92)" fill={`url(#skinClay_${uid})`} />
              <circle cx="169" cy="95" r="12.5" fill={`url(#skinClay_${uid})`} />
              <path d="M156 91C158 82 166 79 175 82C180 84 182 89 181 94C174 91 164 90 156 91Z" fill={`url(#hairClay_${uid})`} />
            </g>
            <path d="M114 118V130M110 122L114 118L118 122" stroke="#6F4DB8" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" opacity="0.72" />
          </g>
        )}

        {/* 12. SPLIT LUNGES (Rigid FrontAnkle -> FrontShin -> FrontKnee -> FrontThigh -> Hip -> Torso & BackLeg) */}
        {mode === 'LUNGES_STEP' && (
          <g>
            {/* Fixed front sneaker planted flat on floor */}
            <ellipse cx="147" cy="147" rx="10" ry="4.8" fill="#FFFFFF" stroke="#8C71C7" strokeWidth="1.6" />

            {/* Rigid Chain from Front Ankle (142,145) */}
            <g className={anim('clay2-lunge-f-shin')}>
              <path d="M142 145L142 116" stroke={`url(#pantsFront_${uid})`} strokeWidth="14" strokeLinecap="round" />
              <circle cx="142" cy="116" r="7.2" fill={`url(#pantsFront_${uid})`} />

              <g className={anim('clay2-lunge-f-thigh')}>
                <path d="M142 116L142 83" stroke={`url(#pantsFront_${uid})`} strokeWidth="14.5" strokeLinecap="round" />
                <circle cx="142" cy="83" r="8" fill={`url(#pantsFront_${uid})`} />

                {/* Back Leg anchored rigidly at Hip (142,83) -> Back Thigh -> Back Knee (142,53) -> Back Shin -> Sneaker */}
                <g className={anim('clay2-lunge-b-thigh')}>
                  <path d="M142 83L142 53" stroke={`url(#pantsBack_${uid})`} strokeWidth="13.5" strokeLinecap="round" />
                  <circle cx="142" cy="53" r="7" fill={`url(#pantsBack_${uid})`} />

                  <g className={anim('clay2-lunge-b-shin')}>
                    <path d="M142 53L142 24" stroke={`url(#pantsBack_${uid})`} strokeWidth="13" strokeLinecap="round" />
                    <ellipse cx="141" cy="22" rx="7.5" ry="4.5" fill="#5D4288" />
                  </g>
                </g>

                {/* Upright Torso + Head anchored at Hip (142,83) */}
                <g className={anim('clay2-lunge-torso')}>
                  <path d="M130 85C129 63 134 49 142 49C151 49 156 63 153 85Z" fill={`url(#sweaterFront_${uid})`} />
                  <path d="M142 57L143 82" stroke={`url(#sweaterFront_${uid})`} strokeWidth="10.5" strokeLinecap="round" />
                  <ellipse cx="143" cy="84" rx="5" ry="4.2" fill={`url(#skinClay_${uid})`} />
                  <rect x="137.5" y="39" width="9" height="12" rx="4.5" fill={`url(#skinClay_${uid})`} />
                  <circle cx="143" cy="28" r="13" fill={`url(#skinClay_${uid})`} />
                  <path d="M129 27C129 17 136 13 145 14C152 15 156 19 156 25C148 23 140 25 135 33C131 32 129 30 129 27Z" fill={`url(#hairClay_${uid})`} />
                </g>
              </g>
            </g>

            <path d="M174 72V112M169 107L174 112L179 107" stroke="#6F4DB8" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" opacity="0.72" />
          </g>
        )}

        {/* 13. JUMPING JACKS (Front-facing full-body bilateral arm & leg sweep with soft hop) */}
        {mode === 'JUMPING_JACKS' && (
          <g className={anim('clay2-jump-hop')}>
            {/* Left Leg anchored at Hip (101,102) */}
            <g className={anim('clay2-jump-leg-l')}>
              <path d="M101 102L101 124" stroke={`url(#pantsFront_${uid})`} strokeWidth="14" strokeLinecap="round" />
              <circle cx="101" cy="124" r="7" fill={`url(#pantsFront_${uid})`} />
              <path d="M101 124L101 144" stroke={`url(#pantsFront_${uid})`} strokeWidth="13" strokeLinecap="round" />
              <ellipse cx="99" cy="147" rx="8.5" ry="4.5" fill="#FFFFFF" stroke="#8C71C7" strokeWidth="1.6" />
            </g>

            {/* Right Leg anchored at Hip (119,102) */}
            <g className={anim('clay2-jump-leg-r')}>
              <path d="M119 102L119 124" stroke={`url(#pantsBack_${uid})`} strokeWidth="14" strokeLinecap="round" />
              <circle cx="119" cy="124" r="7" fill={`url(#pantsBack_${uid})`} />
              <path d="M119 124L119 144" stroke={`url(#pantsBack_${uid})`} strokeWidth="13" strokeLinecap="round" />
              <ellipse cx="121" cy="147" rx="8.5" ry="4.5" fill="#FFFFFF" stroke="#8C71C7" strokeWidth="1.6" />
            </g>

            {/* Sculpted Torso */}
            <path d="M91 104C90 74 96 60 110 60C124 60 130 74 129 104Z" fill={`url(#sweaterFront_${uid})`} />

            {/* Left Arm anchored at Shoulder (90,65) */}
            <g className={anim('clay2-jump-arm-l')}>
              <path d="M90 65L83 98" stroke={`url(#sweaterBack_${uid})`} strokeWidth="11" strokeLinecap="round" />
              <ellipse cx="82" cy="101" rx="5" ry="4.4" fill={`url(#skinClay_${uid})`} />
            </g>

            {/* Right Arm anchored at Shoulder (130,65) */}
            <g className={anim('clay2-jump-arm-r')}>
              <path d="M130 65L137 98" stroke={`url(#sweaterFront_${uid})`} strokeWidth="11" strokeLinecap="round" />
              <ellipse cx="138" cy="101" rx="5" ry="4.4" fill={`url(#skinClay_${uid})`} />
            </g>

            {/* Neck + Strictly Faceless Head + Plum Hair Cap */}
            <rect x="105.5" y="49" width="9" height="12" rx="4.5" fill={`url(#skinClay_${uid})`} />
            <circle cx="110" cy="38" r="13.5" fill={`url(#skinClay_${uid})`} />
            <path d="M96 36C96 25 102 21 110 21C118 21 124 26 124 35C116 32 104 32 96 36Z" fill={`url(#hairClay_${uid})`} />

            {/* Radial star-hop arcs */}
            <path d="M56 54C60 40 70 30 84 26" stroke="#6F4DB8" strokeWidth="2.2" strokeDasharray="4 4" strokeLinecap="round" opacity="0.65" />
            <path d="M164 54C160 40 150 30 136 26" stroke="#6F4DB8" strokeWidth="2.2" strokeDasharray="4 4" strokeLinecap="round" opacity="0.65" />
          </g>
        )}
      </svg>

      {showCuePill && (
        <div className="w-full px-2.5 py-1.5 bg-white/92 dark:bg-[#22143A]/92 border-t border-[#4A2B7A]/12 text-center pointer-events-none">
          <span
            className={`block text-[11px] font-semibold text-[#2C194D] dark:text-[#EFE8FA] truncate ${
              locale === 'ur' ? 'font-urdu urdu-safe text-xs leading-normal' : ''
            }`}
          >
            {locale === 'ur' ? cue_ur : cue_en}
          </span>
        </div>
      )}
    </div>
  );
};
