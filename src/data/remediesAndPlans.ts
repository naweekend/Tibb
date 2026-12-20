import type {
  CuisinePreference,
  DietMealSlot,
  ExtendedPatientProfile,
  HomeRemedyItem,
  MealOptionItem,
  PersonalizedWellnessPlan,
  WellnessGoal,
  WorkoutExerciseSlot,
} from '../types/clinical';

export type WorkoutComfortLevel = 'LIGHT' | 'COMFORTABLE' | 'STRONG';

export function computeWorkoutSafetyCeiling(
  person: ExtendedPatientProfile,
  energyLevel?: 'LOW' | 'STEADY' | 'STRONG',
  painLevel?: 'NONE' | 'MILD' | 'MODERATE' | 'SEVERE'
): {
  maxAllowed: WorkoutComfortLevel;
  recommended: WorkoutComfortLevel;
  capReason_en?: string;
  capReason_ur?: string;
} {
  const conds = person.chronicConditions.map((c) => c.toUpperCase());
  const hasHeart = conds.some((c) => c.includes('HEART') || c.includes('CARDIAC'));
  const hasAsthma = conds.some((c) => c.includes('ASTHMA') || c.includes('RESPIRATORY'));
  const hasJoint =
    conds.some((c) => c.includes('JOINT') || c.includes('ARTHRITIS')) ||
    (person.recurrentPainIds ?? []).some((p) => p.includes('JOINT') || p.includes('SCIATICA'));
  const hasKidney = conds.some((c) => c.includes('KIDNEY') || c.includes('RENAL'));
  const bmiCheck = computeBmiAssessment(person.weightKg, person.heightCm, person.ageMonths);

  if (person.recentSurgery || person.ageMonths >= 70 * 12 || hasHeart || painLevel === 'SEVERE') {
    return {
      maxAllowed: 'LIGHT',
      recommended: 'LIGHT',
      capReason_en: person.recentSurgery
        ? 'Post-op recovery active: Light pace protects healing tissues.'
        : hasHeart
          ? 'Heart profile active: Light steady movement protects cardiac strain.'
          : painLevel === 'SEVERE'
            ? 'Severe pain reported today: Capped to Light gentle mobility.'
            : 'Age 70+ safety cap: Light joint-friendly pace recommended.',
      capReason_ur: person.recentSurgery
        ? 'حالیہ آپریشن کے باعث زخموں کی حفاظت کے لیے ہلکی شدت محدود ہے۔'
        : 'دل، عمر یا درد کی حفاظت کے لیے صرف ہلکی محفوظ ورزش تجویز کی گئی ہے۔',
    };
  }

  if (
    person.isPregnantOrLactating ||
    hasAsthma ||
    hasJoint ||
    hasKidney ||
    person.ageMonths >= 58 * 12 ||
    (typeof bmiCheck.bmi === 'number' && bmiCheck.bmi >= 32)
  ) {
    const rec: WorkoutComfortLevel =
      energyLevel === 'LOW' || painLevel === 'MODERATE' || person.isPregnantOrLactating
        ? 'LIGHT'
        : 'COMFORTABLE';
    return {
      maxAllowed: 'COMFORTABLE',
      recommended: rec,
      capReason_en: person.isPregnantOrLactating
        ? 'Maternal safety cap: Heavy exertion disabled; stay within Light–Comfortable talk-test pace.'
        : 'Profile protection active: High-intensity Heavy mode capped to protect joints & breathing.',
      capReason_ur: person.isPregnantOrLactating
        ? 'حمل و زچگی تحفظ: سخت ورزش بند ہے، ہلکی یا آرام دہ رفتار اختیار کریں۔'
        : 'آپ کی صحت و جوڑوں کے تحفظ کے لیے بھاری ورزش محدود رکھی گئی ہے۔',
    };
  }

  const recommended: WorkoutComfortLevel =
    energyLevel === 'LOW' || person.isMenstruating || painLevel === 'MODERATE'
      ? 'LIGHT'
      : energyLevel === 'STRONG'
        ? 'STRONG'
        : 'COMFORTABLE';

  return { maxAllowed: 'STRONG', recommended };
}

export function scaleExerciseByComfort(
  exercise: WorkoutExerciseSlot,
  comfort: WorkoutComfortLevel
): {
  durationSec: number;
  scaledDurationOrReps: string;
  intensityBadge_en: string;
  intensityBadge_ur: string;
} {
  const lower = exercise.durationOrReps.toLowerCase();
  const mult = comfort === 'LIGHT' ? 0.72 : comfort === 'STRONG' ? 1.38 : 1;

  const secMatch = lower.match(/(\d+)\s*(?:s|sec|secs|second)/);
  if (secMatch) {
    const baseSec = Number(secMatch[1]);
    const nextSec = Math.max(15, Math.min(90, Math.round((baseSec * mult) / 5) * 5));
    const setsMatch = lower.match(/x\s*(\d+)\s*sets?/);
    const setsCount = setsMatch
      ? comfort === 'STRONG'
        ? Number(setsMatch[1]) + 1
        : comfort === 'LIGHT'
          ? Math.max(1, Number(setsMatch[1]) - 1)
          : Number(setsMatch[1])
      : null;
    return {
      durationSec: nextSec,
      scaledDurationOrReps: setsCount ? `${nextSec}s x ${setsCount} ${setsCount === 1 ? 'set' : 'sets'}` : `${nextSec}s hold`,
      intensityBadge_en: comfort === 'LIGHT' ? 'Light' : comfort === 'STRONG' ? 'Strong' : 'Balanced',
      intensityBadge_ur: comfort === 'LIGHT' ? 'ہلکی' : comfort === 'STRONG' ? 'تگڑی' : 'متوازن',
    };
  }

  const minMatch = lower.match(/(\d+)(?:\s*[–-]\s*(\d+))?\s*(?:min|mins|minute)/);
  if (minMatch) {
    const baseMin = Number(minMatch[2] ?? minMatch[1]);
    const scaledMins = Math.max(2, Math.round(baseMin * mult));
    const timerSec =
      scaledMins <= 3
        ? Math.max(30, Math.min(180, scaledMins * 35))
        : comfort === 'LIGHT'
          ? 45
          : comfort === 'STRONG'
            ? 75
            : 60;
    return {
      durationSec: timerSec,
      scaledDurationOrReps: `${scaledMins} mins`,
      intensityBadge_en: comfort === 'LIGHT' ? 'Light' : comfort === 'STRONG' ? 'Strong' : 'Balanced',
      intensityBadge_ur: comfort === 'LIGHT' ? 'ہلکی' : comfort === 'STRONG' ? 'تگڑی' : 'متوازن',
    };
  }

  const repMatch = lower.match(/(\d+)\s*(?:rep|reps|circle|circles)/);
  if (repMatch) {
    const baseReps = Number(repMatch[1]);
    const scaledReps = Math.max(6, Math.round(baseReps * mult));
    const perLeg = lower.includes('/ leg') ? ' / leg' : '';
    const unitWord = lower.includes('circle') ? 'circles' : 'reps';
    const setsMatch = lower.match(/x\s*(\d+)\s*sets?/);
    const setsCount = setsMatch
      ? comfort === 'STRONG'
        ? Number(setsMatch[1]) + 1
        : comfort === 'LIGHT'
          ? Math.max(1, Number(setsMatch[1]) - 1)
          : Number(setsMatch[1])
      : null;
    const timerSec = Math.max(25, Math.min(90, Math.round(scaledReps * (comfort === 'LIGHT' ? 3 : 3.5))));
    return {
      durationSec: timerSec,
      scaledDurationOrReps: setsCount
        ? `${scaledReps} ${unitWord} x ${setsCount} ${setsCount === 1 ? 'set' : 'sets'}`
        : `${scaledReps} ${unitWord}${perLeg}`,
      intensityBadge_en: comfort === 'LIGHT' ? 'Light' : comfort === 'STRONG' ? 'Strong' : 'Balanced',
      intensityBadge_ur: comfort === 'LIGHT' ? 'ہلکی' : comfort === 'STRONG' ? 'تگڑی' : 'متوازن',
    };
  }

  return {
    durationSec: comfort === 'LIGHT' ? 30 : comfort === 'STRONG' ? 60 : 45,
    scaledDurationOrReps: exercise.durationOrReps,
    intensityBadge_en: comfort === 'LIGHT' ? 'Light' : comfort === 'STRONG' ? 'Strong' : 'Balanced',
    intensityBadge_ur: comfort === 'LIGHT' ? 'ہلکی' : comfort === 'STRONG' ? 'تگڑی' : 'متوازن',
  };
}

export const VERIFIED_HOME_REMEDIES: HomeRemedyItem[] = [
  {
    id: 'rem_ors',
    category: 'STOMACH_HYDRATION',
    title_en: 'WHO Home ORS & Electrolyte Hydration',
    title_ur: 'گھر پر او آر ایس اور نمکیات کی بحالی',
    ingredients_en: '1 liter clean boiled & cooled water, 6 level teaspoons sugar, 1/2 level teaspoon salt (or 1 WHO ORS packet).',
    ingredients_ur: '1 لیٹر ابلا اور ٹھنڈا صاف پانی، 6 چپٹے چمچ چینی، آدھا چپٹا چمچ نمک (یا 1 او آر ایس پیکٹ)۔',
    steps_en: [
      'Wash hands thoroughly and dissolve sugar and salt completely in cooled boiled water.',
      'Sip slowly every 5–10 minutes after loose stools, fever sweating, or heat exposure.',
      'Discard unused homemade ORS after 24 hours and prepare a fresh batch.',
    ],
    steps_ur: [
      'ہاتھ دھو کر ابلے اور ٹھنڈے پانی میں چینی اور نمک اچھی طرح حل کریں۔',
      'اسہال، پسینے یا گرمی کے بعد ہر 5 سے 10 منٹ میں تھوڑا تھوڑا پلائیں۔',
      'تیار شدہ او آر ایس 24 گھنٹے بعد ضائع کر دیں اور نیا بنائیں۔',
    ],
    caution_en: 'Avoid extra salt if kidney failure or severe heart failure is present; seek clinic immediately if unable to drink, sunken eyes, or vomiting everything.',
    caution_ur: 'گردوں یا دل کے شدید مرض میں احتیاط کریں؛ قے نہ رکے یا مریض پی نہ سکے تو فوری ہسپتال جائیں۔',
  },
  {
    id: 'rem_haldi_throat',
    category: 'FEVER_THROAT',
    title_en: 'Warm Turmeric Milk & Saltwater Gargle',
    title_ur: 'گرم ہلدی دودھ اور نیم گرم نمکین غرارے',
    ingredients_en: '1/2 tsp turmeric in 1 cup warm milk; 1/2 tsp salt in 1 glass warm water for gargles.',
    ingredients_ur: 'ایک کپ نیم گرم دودھ میں آدھا چمچ ہلدی؛ غراروں کے لیے نیم گرم پانی میں آدھا چمچ نمک۔',
    steps_en: [
      'Gargle warm salt water for 30 seconds, 3 times daily, to reduce throat irritation and swelling.',
      'Drink warm turmeric milk before rest to soothe mild dryness and promote comfort.',
    ],
    steps_ur: [
      'گلے کی سوزش اور خراش کم کرنے کے لیے دن میں 3 بار نیم گرم نمکین پانی سے غرارے کریں۔',
      'سونے سے پہلے گرم ہلدی دودھ پئیں تاکہ گلے کو سکون ملے۔',
    ],
    caution_en: 'Seek clinic evaluation if high fever lasts > 48 hours, tonsils have white spots, or breathing feels fast/labored.',
    caution_ur: 'اگر تیز بخار 48 گھنٹے سے زائد رہے یا سانس لینے میں دشواری ہو تو فوری معائنہ کروائیں۔',
  },
  {
    id: 'rem_honey_ginger_cough',
    category: 'FEVER_THROAT',
    title_en: 'Warm Ginger-Honey Soother for Mild Dry Cough (Age > 1 Year)',
    title_ur: 'خشک کھانسی کے لیے ادرک اور شہد کا نیم گرم قہوہ (1 سال سے زائد)',
    ingredients_en: '1 tsp pure honey, 3 slices fresh crushed ginger, 1 cup lukewarm water or tulsi/mint tea.',
    ingredients_ur: '1 چمچ خالص شہد، تازہ ادرک کے 3 ٹکڑے، 1 کپ نیم گرم پانی یا پودینہ قہوہ۔',
    steps_en: [
      'Simmer fresh ginger in water for 5 minutes, let it cool until lukewarm (not boiling).',
      'Stir in 1 teaspoon honey and sip slowly before sleep to calm nocturnal cough reflex.',
    ],
    steps_ur: [
      'ادرک کو پانی میں 5 منٹ ہلکی آنچ پر پکائیں اور نیم گرم ہونے دیں۔',
      'اس میں 1 چائے کا چمچ شہد ملا کر سونے سے پہلے آہستہ آہستہ پئیں۔',
    ],
    caution_en: 'STRICT SAFETY RULE: NEVER give honey to infants under 12 months (risk of infant botulism). Cough lasting > 14 days needs TB/clinic screening.',
    caution_ur: 'سخت احتیاط: 1 سال سے کم عمر بچے کو شہد ہرگز نہ دیں۔ 14 دن سے زیادہ کھانسی پر ٹی بی/کلینک ٹیسٹ ضروری ہے۔',
  },
  {
    id: 'rem_steam_sinus',
    category: 'FEVER_THROAT',
    title_en: 'Safe Steam Inhalation & Warm Saline Drops',
    title_ur: 'بند ناک کھولنے کے لیے بھاپ اور نمکین قطرے',
    ingredients_en: 'Bowl of hot water (not on stove), clean towel; or sterile nasal saline spray/drops.',
    ingredients_ur: 'گرم پانی کا پیالہ (چولہے سے اترا ہوا)، صاف تولیہ یا ناک کے نمکین قطرے۔',
    steps_en: [
      'Sit comfortably away from heat source, drape towel loosely, and breathe gentle warm steam for 5–8 minutes.',
      'For young children, use only lukewarm bathroom humidity and 1–2 sterile saline nose drops — never open boiling bowls.',
    ],
    steps_ur: [
      'آرام سے بیٹھ کر محفوظ فاصلے سے 5 سے 8 منٹ ہلکی بھاپ لیں (بچوں کو ابلتے پانی کے قریب نہ لائیں)۔',
      'چھوٹے بچوں کے لیے صرف ناک میں نمکین قطرے اور باتھ روم کی ہلکی بھاپ استعمال کریں۔',
    ],
    caution_en: 'Do not use scalding bowls near children (burn hazard). Seek 1122 immediately for chest indrawing, blue lips, or wheezing distress.',
    caution_ur: 'ابلتی پتیلی بچوں کے قریب ہرگز نہ رکھیں۔ پسلیوں کے دھنسنے یا سانس کی تکلیف پر فوراً 1122 پر کال کریں۔',
  },
  {
    id: 'rem_ginger_mint',
    category: 'STOMACH_HYDRATION',
    title_en: 'Ginger-Mint Kahwa for Nausea, Gas & Indigestion',
    title_ur: 'متلی، گیس اور بدہضمی کے لیے ادرک پودینہ قہوہ',
    ingredients_en: '3 thin slices fresh ginger, 6 fresh mint leaves, 1/4 tsp crushed saunf (fennel), 1 cup hot water.',
    ingredients_ur: 'تازہ ادرک کے 3 پتلے ٹکڑے، پودینے کے 6 پتے، چوتھائی چمچ سونف، 1 کپ گرم پانی۔',
    steps_en: [
      'Steep ginger, mint, and fennel in covered hot water for 5–7 minutes, then strain.',
      'Sip lukewarm slowly rather than chugging fizzy or chilled drinks; keep meals bland (khichdi/banana).',
    ],
    steps_ur: [
      'ادرک، پودینہ اور سونف گرم پانی میں 5 سے 7 منٹ ڈھانپ کر رکھیں پھر چھان لیں۔',
      'سوڈا یا ٹھنڈے مشروبات کے بجائے نیم گرم گھونٹ آہستہ پئیں اور ہلکی غذا (کھچڑی یا کیلا) لیں۔',
    ],
    caution_en: 'Seek urgent hospital care for severe right-lower belly pain, blood in vomit/stool, black tarry stools, or persistent vomiting.',
    caution_ur: 'پیٹ میں شدید درد، قے یا پاخانے میں خون آنے پر فوری ایمرجنسی ہسپتال جائیں۔',
  },
  {
    id: 'rem_isabgol_fiber',
    category: 'STOMACH_HYDRATION',
    title_en: 'Psyllium Husk (Isabgol) for Mild Constipation & Gut Comfort',
    title_ur: 'قبض اور معدے کی تیزابیت کے لیے اسپغول کا محفوظ استعمال',
    ingredients_en: '1 level teaspoon plain Isabgol husk, 1 full glass lukewarm water or unsweetened thin yogurt/lassi.',
    ingredients_ur: '1 چمچ سادہ اسپغول کی بھوسی، 1 پورا گلاس نیم گرم پانی یا پتلا دہی۔',
    steps_en: [
      'Stir 1 teaspoon Isabgol briskly into a full glass of water and drink immediately.',
      'Follow with another half glass of clean water; stay hydrated throughout the day.',
    ],
    steps_ur: [
      '1 چمچ اسپغول ایک پورے گلاس پانی میں گھول کر فوراً پی لیں۔',
      'اس کے فوراً بعد آدھا گلاس مزید سادہ پانی پئیں تاکہ آنتوں میں خشکی نہ ہو۔',
    ],
    caution_en: 'NEVER swallow dry Isabgol or take without adequate water (choking/bowel blockage hazard). Avoid if sudden severe abdominal pain or inability to pass gas occurs.',
    caution_ur: 'اسپغول خشک ہرگز نہ نگلیں اور کم پانی کے ساتھ نہ لیں۔ شدید پیٹ درد میں استعمال نہ کریں۔',
  },
  {
    id: 'rem_heat_cooling',
    category: 'HEAT_SKIN',
    title_en: 'Heat Exhaustion Shade & Cool Wet-Cloth Cooling',
    title_ur: 'لو لگنے پر فوری ٹھنڈک اور سایہ دار آرام',
    ingredients_en: 'Cool clean water, damp cotton towels, shaded ventilated room or fan.',
    ingredients_ur: 'صاف ٹھنڈا پانی، گیلے سوتی کپڑے اور سایہ دار ہوا دار کمرہ یا پنکھا۔',
    steps_en: [
      'Move immediately to shade or fan airflow, lie down with legs slightly elevated, and loosen outer clothing.',
      'Place cool damp cloths on neck, armpits, groin, and forehead while sipping cool water or ORS.',
    ],
    steps_ur: [
      'مریض کو فوراً سایہ اور ہوا دار جگہ لٹا کر ٹانگیں ہلکی اونچی کریں اور تنگ کپڑے ڈھیلے کریں۔',
      'گردن، بغلوں اور ماتھے پر ٹھنڈی گیلی پٹیاں رکھیں اور تھوڑا تھوڑا او آر ایس دیں۔',
    ],
    caution_en: 'If confused, fainting, seizing, vomiting, or hot dry skin with no sweat (heat stroke), call 1122 immediately.',
    caution_ur: 'اگر مریض بہکی باتیں کرے یا بے ہوش ہو جائے تو فوراً 1122 پر کال کریں۔',
  },
  {
    id: 'rem_burn_cool_water',
    category: 'HEAT_SKIN',
    title_en: 'First Aid for Minor Kitchen Burns (Cool Running Water Only)',
    title_ur: 'معمولی جلنے کی فوری ابتدائی امداد (صرف ٹھنڈا بہتا پانی)',
    ingredients_en: 'Cool (not ice) running tap water for 20 minutes, clean non-fluffy cling film or sterile gauze.',
    ingredients_ur: 'نلکے کا ٹھنڈا بہتا پانی (برف نہیں) 20 منٹ تک، صاف کلنگ فلم یا جراثیم سے پاک پٹی۔',
    steps_en: [
      'Hold the burned skin gently under cool running tap water for a full 20 minutes to stop deep tissue heat.',
      'Gently remove rings/watches before swelling starts, then cover loosely with clean non-stick wrap or sterile dressing.',
    ],
    steps_ur: [
      'جلی ہوئی جگہ کو فوری طور پر 20 منٹ تک ٹھنڈے بہتے پانی کے نیچے رکھیں۔',
      'سوجن سے پہلے انگوٹھی یا گھڑی اتار دیں اور صاف غیر چپکنے والی پٹی یا کلنگ فلم ہلکی سی لپیٹ دیں۔',
    ],
    caution_en: 'MYTH ALERT: NEVER apply toothpaste, butter, ice, egg, ink, or turmeric powder on burns (causes severe infection). Rush to hospital for face/hand/deep/large burns.',
    caution_ur: 'خبردار: جلے ہوئے زخم پر ٹوتھ پیسٹ، مکھن، برف یا ہلدی ہرگز نہ لگائیں۔ گہرے یا چہرے/ہاتھ کے جلنے پر فوری ہسپتال جائیں۔',
  },
  {
    id: 'rem_minor_cut',
    category: 'HEAT_SKIN',
    title_en: 'Clean Soap-and-Water First Aid for Minor Cuts & Scrapes',
    title_ur: 'معمولی زخم اور خراش کی صفائی اور پٹی',
    ingredients_en: 'Clean running water, mild soap, clean folded gauze pad or cloth.',
    ingredients_ur: 'صاف بہتا پانی، سادہ صابن اور صاف سوتی پٹی یا گوز۔',
    steps_en: [
      'Apply gentle direct pressure with clean cloth for 5–10 minutes until minor bleeding stops.',
      'Rinse wound thoroughly under clean running water (wash skin around it with mild soap) and cover with clean dry gauze.',
    ],
    steps_ur: [
      'صاف کپڑے سے 5 سے 10 منٹ ہلکا دباؤ ڈال کر خون روکیں۔',
      'زخم کو صاف بہتے پانی سے اچھی طرح دھوئیں اور صاف خشک پٹی باندھ دیں۔',
    ],
    caution_en: 'Do not pack soil, surma, tobacco, or ash into cuts (tetanus danger). Visit clinic for deep/gaping cuts, animal bites, or tetanus booster check.',
    caution_ur: 'زخم میں مٹی، سرمہ یا راکھ ہرگز نہ لگائیں۔ گہرے زخم یا کتے کے کاٹنے پر فوری ہسپتال اور تشنج کا ٹیکہ لگوائیں۔',
  },
  {
    id: 'rem_sprain_rice',
    category: 'PAIN_RECOVERY',
    title_en: 'Ankle / Wrist Sprain Rest & Wrapped Cold Compress',
    title_ur: 'موچ اور ہلکی سوجن کے لیے آرام اور برف کی ٹکور',
    ingredients_en: 'Ice cubes wrapped in a damp towel (never bare ice on skin), pillow for elevation.',
    ingredients_ur: 'گیلے کپڑے میں لپٹی ہوئی برف (براہِ راست جلد پر نہیں)، سہارے کے لیے تکیہ۔',
    steps_en: [
      'Rest the injured joint and elevate it on a pillow above chest level when sitting or lying down.',
      'Apply towel-wrapped ice pack for 15 minutes every 2–3 hours during the first 24–48 hours to limit swelling.',
    ],
    steps_ur: [
      'متاثرہ جوڑ کو آرام دیں اور بیٹھتے یا لیٹتے وقت تکیے پر ہلکا اونچا رکھیں۔',
      'پہلے 24 سے 48 گھنٹے ہر دو تین گھنٹے بعد کپڑے میں لپٹی برف سے 15 منٹ ٹکور کریں۔',
    ],
    caution_en: 'Seek X-ray/hospital care if unable to bear weight for 4 steps, visible bone deformity, numbness, or severe throbbing pain.',
    caution_ur: 'اگر پاؤں زمین پر نہ رکھا جا سکے، ہڈی ٹیڑھی لگے یا سن پن ہو تو فوری ہسپتال جائیں۔',
  },
  {
    id: 'rem_tension_headache',
    category: 'PAIN_RECOVERY',
    title_en: 'Hydration, Screen Rest & Warm Neck Compress for Tension Headache',
    title_ur: 'پٹھوں کے کھنچاؤ والے سر درد کے لیے پانی اور گردن کی ٹکور',
    ingredients_en: '1–2 glasses clean water, warm damp towel on back of neck, quiet dim room.',
    ingredients_ur: '1 سے 2 گلاس صاف پانی، گردن کے پیچھے نیم گرم گیلا تولیہ، پُرسکون کمرہ۔',
    steps_en: [
      'Drink 1–2 glasses of water (mild dehydration often triggers afternoon headaches) and step away from bright screens for 15 minutes.',
      'Place a warm damp towel behind the neck/shoulders to relax tight muscles and rest quietly.',
    ],
    steps_ur: [
      '1 سے 2 گلاس صاف پانی پئیں اور اسکرین سے 15 منٹ کے لیے دور رہیں۔',
      'گردن اور کندھوں کے پیچھے نیم گرم تولیہ رکھ کر پٹھوں کو ڈھیلا چھوڑیں۔',
    ],
    caution_en: 'EMERGENCY: Sudden "worst-ever" thunderclap headache, stiff neck, fever, blurred vision, slurred speech, or BP >= 180/120 requires immediate 1122/hospital care.',
    caution_ur: 'فوری خطرہ: اچانک شدید ترین سر درد، گردن میں اکڑاؤ، بخار، دھندلی نظر یا بی پی 180/120 پر فوری ہسپتال جائیں۔',
  },
  {
    id: 'rem_sleep_calm',
    category: 'STRESS_SLEEP',
    title_en: 'Cyclic Sighing & Caffeine-Free Wind-Down for Deeper Sleep',
    title_ur: 'پُرسکون نیند اور ذہنی سکون کے لیے سانس کی مشق',
    ingredients_en: '5 minutes quiet breathing, caffeine-free mint/chamomile tea, dim evening light.',
    ingredients_ur: '5 منٹ پُرسکون سانس کی مشق، پودینہ یا بابونہ قہوہ اور مدھم روشنی۔',
    steps_en: [
      'Practice 6 cycles of double-inhale through the nose followed by a slow 6-second mouth exhale.',
      'Stop strong chai/tea, coffee, and heavy fried food at least 4–5 hours before bedtime; keep room cool and dark.',
    ],
    steps_ur: [
      'ناک سے دو بار گہرا سانس لے کر منہ سے 6 سیکنڈ میں آہستہ باہر نکالنے کے 6 چکر کریں۔',
      'سونے سے 5 گھنٹے پہلے چائے، کافی اور بھاری تلی ہوئی خوراک سے پرہیز کریں۔',
    ],
    caution_en: 'Chest tightness, sweating, jaw/arm pain, or sudden shortness of breath must NEVER be dismissed as stress — call 1122.',
    caution_ur: 'سینے میں جکڑن یا بازو میں درد کو کبھی محض ذہنی دباؤ نہ سمجھیں، فوراً 1122 پر کال کریں۔',
  },
  {
    id: 'rem_period_warmth',
    category: 'WOMEN_MATERNAL',
    title_en: 'Warm Belly Compress & Ginger Water for Period Cramps',
    title_ur: 'ماہواری کے درد کے لیے گرم ٹکور اور ادرک قہوہ',
    ingredients_en: 'Warm towel/hot-water bag wrapped in cloth, fresh ginger, warm clean water.',
    ingredients_ur: 'کپڑے میں لپٹی گرم پانی کی بوتل، تازہ ادرک اور نیم گرم پانی۔',
    steps_en: [
      'Place wrapped warmth over lower belly for 15 minutes to relax uterine muscles.',
      'Sip warm ginger-fennel water and avoid overly salty packaged snacks.',
    ],
    steps_ur: [
      'نچلے پیٹ پر 15 منٹ کپڑے میں لپٹی نیم گرم بوتل سے ٹکور کریں۔',
      'نیم گرم ادرک سونف قہوہ پئیں اور زیادہ نمکین چیزوں سے پرہیز کریں۔',
    ],
    caution_en: 'Seek urgent hospital care if soaking 1+ pad per hour, dizzy, high fever, or pain after a missed period.',
    caution_ur: 'گھنٹے میں ایک سے زیادہ پیڈ بھرے، چکر آئیں یا حمل کا شبہ ہو تو فوراً ہسپتال جائیں۔',
  },
  {
    id: 'rem_iron_anemia_pair',
    category: 'WOMEN_MATERNAL',
    title_en: 'Iron + Vitamin C Pairing (Prevent Tea Blocking Iron)',
    title_ur: 'خون کی کمی دور کرنے کے لیے آئرن اور لیموں کا درست استعمال',
    ingredients_en: 'Cooked spinach/daal/black chana, fresh lemon squeeze or guava, plain water.',
    ingredients_ur: 'پالک، دال یا کالے چنے، تازہ لیموں یا امرود، سادہ پانی۔',
    steps_en: [
      'Squeeze fresh lemon over daal or spinach — Vitamin C doubles plant iron absorption.',
      'Wait at least 60 minutes after meals before drinking chai/tea or coffee.',
    ],
    steps_ur: [
      'دال یا پالک پر تازہ لیموں نچوڑ کر کھائیں — وٹامن سی آئرن جذب کرنے میں مدد دیتا ہے۔',
      'کھانے کے کم از کم 1 گھنٹے بعد تک چائے یا کافی نہ پئیں۔',
    ],
    caution_en: 'Get a clinic CBC blood test before starting iron tablets; do not self-treat severe pallor or breathlessness.',
    caution_ur: 'آئرن کی گولیوں سے پہلے ڈاکٹر سے خون کا ٹیسٹ کروائیں۔',
  },
  {
    id: 'rem_postpartum_hydration',
    category: 'WOMEN_MATERNAL',
    title_en: 'Lactation Hydration & Left-Side Pregnancy Rest',
    title_ur: 'دورانِ حمل بائیں کروٹ آرام اور دودھ پلانے والی ماؤں کے لیے پانی',
    ingredients_en: 'Clean water, warm milk, dates, oats/daliya, balanced protein.',
    ingredients_ur: 'صاف پانی، نیم گرم دودھ، کھجور، جو کا دلیہ اور دال/گوشت۔',
    steps_en: [
      'Keep a full glass of water nearby during every nursing feed (breastfeeding raises fluid needs).',
      'During late pregnancy, rest tilted gently onto the left side for optimal blood flow to mother and baby.',
    ],
    steps_ur: [
      'بچے کو دودھ پلانے کے ہر سیشن کے ساتھ ایک گلاس صاف پانی ضرور پئیں۔',
      'حمل کے آخری مہینوں میں بائیں کروٹ آرام کرنا ماں اور بچے کے لیے محفوظ تر ہے۔',
    ],
    caution_en: 'Seek immediate obstetric care for headache, blurred vision, sudden face/hand swelling, or bleeding.',
    caution_ur: 'شدید سر درد، دھندلی نظر، اچانک سوجن یا خون آنے پر فوری ہسپتال جائیں۔',
  },
  {
    id: 'rem_homemaker_back_ergonomics',
    category: 'PAIN_RECOVERY',
    title_en: 'Homemaker Back Strain Relief & Kitchen Posture Reset',
    title_ur: 'گھریلو کام کاج کے کمر درد کا آرام اور درست کھڑے ہونے کا طریقہ',
    ingredients_en: 'Warm damp cotton towel, 15cm kitchen foot-rest stool, side-sleeping knee pillow.',
    ingredients_ur: 'نیم گرم گیلا تولیہ، کچن میں پاؤں رکھنے کا چھوٹا اسٹول، گھٹنوں کے درمیان تکیہ۔',
    steps_en: [
      'Apply gentle warmth to lower back muscles for 15 minutes, then perform 5 slow knee-to-chest tilts.',
      'Stand with one foot raised alternately on a small stool while cooking/washing dishes, and bend at knees (not waist) when lifting.',
    ],
    steps_ur: [
      'کمر پر 15 منٹ نیم گرم ٹکور کریں اور ہلکی پیلوک اسٹریچ کریں۔',
      'کچن میں کھڑے ہوتے وقت ایک پاؤں چھوٹے اسٹول پر باری باری رکھیں اور وزن اٹھاتے وقت گھٹنے موڑیں۔',
    ],
    caution_en: 'Call 1122 immediately if leg numbness, foot weakness, or urine/bladder trouble starts.',
    caution_ur: 'ٹانگ سن ہونے یا پیشاب کی رکاوٹ پر فوراً 1122 پر کال کریں۔',
  },
  {
    id: 'rem_neck_shoulder_warmth',
    category: 'PAIN_RECOVERY',
    title_en: 'Neck-Shoulder Knot Release & Wrist Micro-Breaks',
    title_ur: 'گردن، کندھوں کی جکڑن اور کلائی کے درد کا فوری آرام',
    ingredients_en: 'Warm towel compress for neck/shoulders; wrapped cold cloth for tender wrists.',
    ingredients_ur: 'گردن و کندھوں کے لیے نیم گرم تولیہ؛ سوجی ہوئی کلائی کے لیے ٹھنڈی ٹکور۔',
    steps_en: [
      'Hold warm towel over tight neck & shoulder blades for 15 minutes while doing slow chin tucks & shoulder rolls.',
      'Every 30 minutes of kneading, stitching, or phone use, rest wrists straight and gently stretch fingers open.',
    ],
    steps_ur: [
      'گردن اور کندھوں پر 15 منٹ نیم گرم تولیہ رکھ کر کندھوں کو آہستہ گول گھمائیں۔',
      'ہاتھوں کے مسلسل کام میں ہر 30 منٹ بعد 2 منٹ وقفہ لے کر کلائی سیدھی رکھیں۔',
    ],
    caution_en: 'Urgent 1122 if left arm/neck pain arrives with chest pressure, cold sweat, or high fever + stiff neck.',
    caution_ur: 'بائیں بازو یا گردن کے درد کے ساتھ سینے میں دباؤ یا تیز بخار ہو تو فوری ایمرجنسی جائیں۔',
  },
  {
    id: 'rem_cold_joint_warmth',
    category: 'PAIN_RECOVERY',
    title_en: 'Cold-Weather Knee & Joint Warm-Up Mobility',
    title_ur: 'سردی میں گھٹنوں اور جوڑوں کی جکڑن کا گرم علاج اور ورزش',
    ingredients_en: 'Warm knee wrap/layers, 15-min morning warm compress, supportive flat cushioned shoes.',
    ingredients_ur: 'گھٹنوں پر گرم پٹی یا اونی کپڑا، صبح 15 منٹ نیم گرم ٹکور، آرام دہ جوتا۔',
    steps_en: [
      'Before stepping out of bed on cold mornings, do 10 seated knee straightens and ankle circles.',
      'Keep knees covered from cold drafts and choose cushioned chairs instead of hard floor squatting.',
    ],
    steps_ur: [
      'سرد صبح میں بستر سے اٹھنے سے پہلے بیٹھ کر 10 بار گھٹنوں اور ٹخنوں کو آہستہ چلائیں۔',
      'گھٹنوں کو سرد ہوا سے بچائیں اور زمین پر زیادہ دیر اکڑوں بیٹھنے سے پرہیز کریں۔',
    ],
    caution_en: 'See a doctor same day if ONE joint becomes hot, bright red, swollen, and comes with fever.',
    caution_ur: 'اگر ایک جوڑ اچانک گرم، لال، سوجا ہوا اور تیز بخار کے ساتھ ہو تو فوری ڈاکٹر دکھائیں۔',
  },
  {
    id: 'rem_gout_vitd_support',
    category: 'PAIN_RECOVERY',
    title_en: 'Uric Acid Hydration & Morning Vitamin D Habit',
    title_ur: 'یورک ایسڈ میں پانی کا استعمال اور وٹامن ڈی کے لیے صبح کی دھوپ',
    ingredients_en: '2.5–3L plain water (unless renal-restricted), morning sunlight 15 mins before 10:30 AM.',
    ingredients_ur: 'روزانہ 10-12 گلاس صاف پانی، صبح 10:30 بجے سے پہلے 15 منٹ دھوپ۔',
    steps_en: [
      'During big-toe/ankle uric-acid flares: elevate foot, apply wrapped cool pack 15 mins, hydrate well, and skip organ meat & colas.',
      'For diffuse bone fatigue: get 15 mins gentle morning sun on arms 4x/week and confirm serum Vitamin D before supplements.',
    ],
    steps_ur: [
      'یورک ایسڈ کے درد میں پاؤں اونچا رکھ کر ٹھنڈی ٹکور کریں، خوب پانی پئیں اور کلیجی/پائے/سوڈا بند کریں۔',
      'ہڈیوں کی کمزوری میں صبح 15 منٹ دھوپ لیں اور ٹیسٹ کے بعد وٹامن ڈی لیں۔',
    ],
    caution_en: 'Consult a physician for fever with hot joint swelling or before taking high-dose weekly Vitamin D ampoules.',
    caution_ur: 'بخار کے ساتھ جوڑ کی سوجن پر فوری معائنہ کروائیں اور بغیر ٹیسٹ ہائی ڈوز وٹامن ڈی نہ لیں۔',
  },
  {
    id: 'rem_dental_saltwater_rinse',
    category: 'PAIN_RECOVERY',
    title_en: 'Warm Saltwater Dental Rinse & Outer Cheek Cooling',
    title_ur: 'دانت و مسوڑھوں کے درد کے لیے نمکین نیم گرم کلی اور ٹھنڈی پٹی',
    ingredients_en: '1/2 tsp clean salt in 1 glass lukewarm water; wrapped cool compress for outer cheek.',
    ingredients_ur: 'ایک گلاس نیم گرم پانی میں آدھا چمچ نمک؛ گال کے باہر ٹھنڈے کپڑے کی پٹی۔',
    steps_en: [
      'Swish gently with warm saltwater for 30 seconds 3–4 times daily and spit out; avoid vigorous scrubbing over tender gums.',
      'Hold a wrapped cool cloth pack on the outside cheek for 15 minutes to ease throbbing while arranging a dentist checkup.',
    ],
    steps_ur: [
      'دن میں 3-4 بار نیم گرم نمکین پانی سے 30 سیکنڈ ہلکی کلی کر کے تھوک دیں۔',
      'دھڑکتا درد کم کرنے کے لیے گال کے باہر 15 منٹ ٹھنڈے کپڑے کی پٹی رکھیں اور ڈینٹسٹ سے وقت لیں۔',
    ],
    caution_en: 'Never crush aspirin onto gums. Go to ER immediately if cheek/eye/neck swelling spreads or swallowing hurts.',
    caution_ur: 'مسوڑھے پر اسپرین کی گولی ہرگز نہ رکھیں۔ گال/آنکھ/گلے کی سوجن پھیلنے یا نگلنے میں مشکل پر فوری ایمرجنسی جائیں۔',
  },
  {
    id: 'rem_constipation_fiber_sitz',
    category: 'STOMACH_HYDRATION',
    title_en: 'Ispaghol Husk Hydration & Warm Sitz Bath',
    title_ur: 'قبض اور بواسیر کے لیے اسپغول، پانی اور نیم گرم ٹب غسل',
    ingredients_en: '1–2 tsp Ispaghol (psyllium) mixed in full glass water, soft fiber fruits, shallow warm water basin.',
    ingredients_ur: '1-2 چمچ اسپغول پورے گلاس پانی میں، نرم ریشے دار پھل اور نیم گرم پانی کا ٹب۔',
    steps_en: [
      'Drink 1–2 tsp Ispaghol stirred into a full glass of water immediately, followed by a second glass of plain water.',
      'Sit in a shallow warm water bath (sitz bath) for 15 minutes after bowel movements to relax muscle spasm and ease hemorrhoid soreness.',
    ],
    steps_ur: [
      '1-2 چمچ اسپغول پورے گلاس پانی میں ملا کر فوراً پئیں اور اس کے بعد ایک اور گلاس سادہ پانی پئیں۔',
      'پاخانے کے بعد 15 منٹ نیم گرم پانی میں بیٹھیں (Sitz bath) تاکہ سوجن اور چبھن کو آرام ملے۔',
    ],
    caution_en: 'Seek immediate ER care for black tarry stools, heavy bleeding, vomiting with bloated belly, or dizziness.',
    caution_ur: 'سیاہ پاخانے، تیز خون، پیٹ پھولاؤ کے ساتھ قے یا چکر پر فوری ہسپتال جائیں۔',
  },
];

export interface BmiAssessment {
  bmi: number | null;
  category: 'UNDERWEIGHT' | 'OPTIMAL' | 'OVERWEIGHT' | 'OBESE' | 'UNAVAILABLE';
  label_en: string;
  label_ur: string;
  idealMinKg: number | null;
  idealMaxKg: number | null;
  recommendedDeltaKg: number;
  recommendedGoal: WellnessGoal;
  recommendedWaterMl: number;
  recommendedSteps: number;
  advice_en: string;
  advice_ur: string;
}

/**
 * Deterministic South Asian / WHO BMI & Body-Mass Ratio clinical assessment.
 */
export function computeBmiAssessment(
  weightKg?: number,
  heightCm?: number,
  ageMonths = 300
): BmiAssessment {
  const safeWeight = typeof weightKg === 'number' && weightKg > 2 ? weightKg : undefined;
  const safeHeight = typeof heightCm === 'number' && heightCm > 40 ? heightCm : undefined;

  if (!safeWeight || !safeHeight || ageMonths < 18 * 12) {
    const water = safeWeight ? Math.min(3500, Math.max(1500, Math.round(safeWeight * 32))) : 2200;
    const steps = ageMonths >= 60 * 12 ? 4500 : 6500;
    return {
      bmi: null,
      category: 'UNAVAILABLE',
      label_en: ageMonths < 18 * 12 ? 'Pediatric Growth Tracking' : 'Enter Height & Weight for Body Mass Advice',
      label_ur: ageMonths < 18 * 12 ? 'بچوں کی نشوونما کا ریکارڈ' : 'قد اور وزن درج کریں تاکہ درست طبی مشورہ ملے',
      idealMinKg: null,
      idealMaxKg: null,
      recommendedDeltaKg: 0,
      recommendedGoal: ageMonths >= 60 * 12 ? 'SENIOR_MOBILITY' : 'BALANCED',
      recommendedWaterMl: water,
      recommendedSteps: steps,
      advice_en:
        ageMonths < 18 * 12
          ? 'Pediatric weight is tracked by age-specific clinician curves rather than adult BMI cutoffs.'
          : 'Provide your height and weight so Tibb can calculate your healthy weight range, water intake, and step goals.',
      advice_ur:
        ageMonths < 18 * 12
          ? 'بچوں کے لیے قد اور وزن عمر کے حساب سے ڈاکٹر کے چارٹ کے مطابق دیکھا جاتا ہے۔'
          : 'اپنا قد اور وزن درج کریں تاکہ طب آپ کے لیے پانی، قدم اور صحت مند وزن کا ہدف تجویز کر سکے۔',
    };
  }

  const hMeters = safeHeight / 100;
  const bmi = Math.round((safeWeight / (hMeters * hMeters)) * 10) / 10;
  const idealMinKg = Math.round(18.5 * hMeters * hMeters * 10) / 10;
  const idealMaxKg = Math.round(22.9 * hMeters * hMeters * 10) / 10;

  const isSenior = ageMonths >= 60 * 12;
  const baseWater = Math.min(3600, Math.max(2000, Math.round(safeWeight * 33)));

  if (bmi < 18.5) {
    const gainNeeded = Math.max(0.5, Math.round((idealMinKg - safeWeight) * 10) / 10);
    return {
      bmi,
      category: 'UNDERWEIGHT',
      label_en: 'Underweight · Healthy Weight Gain Needed',
      label_ur: 'کم وزن · صحت مند وزن بڑھانے کی ضرورت',
      idealMinKg,
      idealMaxKg,
      recommendedDeltaKg: gainNeeded,
      recommendedGoal: 'MUSCLE_GAIN',
      recommendedWaterMl: baseWater,
      recommendedSteps: isSenior ? 4500 : 6000,
      advice_en: `Your BMI is ${bmi}. To reach your healthy range (${idealMinKg}–${idealMaxKg} kg), aim to gain ~${gainNeeded} kg gradually through protein-rich home meals & strength work.`,
      advice_ur: `آپ کا بی ایم آئی ${bmi} ہے۔ صحت مند وزن (${idealMinKg} تا ${idealMaxKg} کلو) کے لیے تقریباً ${gainNeeded} کلو وزن پروٹین اور متوازن غذا سے بتدریج بڑھائیں۔`,
    };
  }

  if (bmi <= 22.9) {
    return {
      bmi,
      category: 'OPTIMAL',
      label_en: 'Optimal Healthy Range',
      label_ur: 'مثالی اور صحت مند وزن',
      idealMinKg,
      idealMaxKg,
      recommendedDeltaKg: 0,
      recommendedGoal: isSenior ? 'SENIOR_MOBILITY' : 'BALANCED',
      recommendedWaterMl: baseWater,
      recommendedSteps: isSenior ? 5000 : 7500,
      advice_en: `Your BMI is ${bmi}, right inside the South Asian healthy range (${idealMinKg}–${idealMaxKg} kg). Focus on steady hydration, daily movement, and balanced meals.`,
      advice_ur: `آپ کا بی ایم آئی ${bmi} ہے جو بالکل صحت مند حد (${idealMinKg} تا ${idealMaxKg} کلو) میں ہے۔ روزانہ پانی، چہل قدمی اور متوازن غذا برقرار رکھیں۔`,
    };
  }

  if (bmi < 25) {
    const loseNeeded = Math.max(0.5, Math.round((safeWeight - idealMaxKg) * 10) / 10);
    return {
      bmi,
      category: 'OVERWEIGHT',
      label_en: 'Mildly Above Optimal · Gradual Fat Loss Advised',
      label_ur: 'وزن ہلکا زیادہ · بتدریج کمی کا مشورہ',
      idealMinKg,
      idealMaxKg,
      recommendedDeltaKg: -loseNeeded,
      recommendedGoal: 'WEIGHT_LOSS',
      recommendedWaterMl: Math.min(3600, baseWater + 250),
      recommendedSteps: isSenior ? 5500 : 8500,
      advice_en: `Your BMI is ${bmi}. Shedding ~${loseNeeded} kg gently toward ${idealMaxKg} kg reduces metabolic & blood-pressure risk. Pair 8,500 daily steps with portion control.`,
      advice_ur: `آپ کا بی ایم آئی ${bmi} ہے۔ شوگر اور بی پی سے بچاؤ کے لیے تقریباً ${loseNeeded} کلو وزن بتدریج کم کر کے ${idealMaxKg} کلو تک لانا بہتر ہے۔`,
    };
  }

  const loseNeeded = Math.max(1, Math.round((safeWeight - idealMaxKg) * 10) / 10);
  return {
    bmi,
    category: 'OBESE',
    label_en: 'Elevated Body Mass · Structured Weight Loss Recommended',
    label_ur: 'زیادہ وزن · باقاعدہ وزن کم کرنے کی ضرورت',
    idealMinKg,
    idealMaxKg,
    recommendedDeltaKg: -loseNeeded,
    recommendedGoal: 'WEIGHT_LOSS',
    recommendedWaterMl: Math.min(3800, baseWater + 350),
    recommendedSteps: isSenior ? 6000 : 9500,
    advice_en: `Your BMI is ${bmi}. Gradual reduction of ~${loseNeeded} kg toward ${idealMaxKg} kg with daily brisk walking, higher hydration, and low-sugar Desi meals is strongly advised.`,
    advice_ur: `آپ کا بی ایم آئی ${bmi} ہے۔ صحت مند حد (${idealMaxKg} کلو) تک آنے کے لیے تقریباً ${loseNeeded} کلو وزن روزانہ تیز واک اور کم چکنائی والی خوراک سے بتدریج کم کریں۔`,
  };
}

interface ClinicalPlanFlags {
  noEggs: boolean;
  noNuts: boolean;
  noDairy: boolean;
  noFish: boolean;
  noGluten: boolean;
  noSoy: boolean;
  isVeg: boolean;
  /** Vegetarian who also eats eggs (ovo-vegetarian). Default vegetarian in Pakistan means no eggs. */
  vegAllowsEggs: boolean;
  hasDiabetes: boolean;
  hasBp: boolean;
  hasHeart: boolean;
  hasKidney: boolean;
  hasAsthma: boolean;
  hasJointPain: boolean;
  hasThyroid: boolean;
  hasAnemia: boolean;
  hasGout: boolean;
  hasVitaminD: boolean;
}

function extractClinicalPlanFlags(
  person: ExtendedPatientProfile,
  goalList: WellnessGoal[]
): ClinicalPlanFlags {
  const allergyText = (person.allergies ?? []).join(' ').toLowerCase();
  const chronicText = `${(person.chronicConditions ?? []).join(' ')} ${(person.recurrentPainIds ?? []).join(' ')}`.toLowerCase();
  const labText = `${person.priorLabNotes ?? ''} ${(person.priorLabFlags ?? []).join(' ')}`.toLowerCase();
  const medText = `${person.currentMedications ?? ''} ${(person.dailyMedClasses ?? []).join(' ')}`.toLowerCase();
  const prefList = person.dietaryPreferences ?? [];
  const prefText = prefList.join(' ').toLowerCase();

  return {
    noEggs: /\b(egg|eggs|anda|anday|omelette|albumin)\b/i.test(allergyText),
    noNuts: /\b(nut|nuts|peanut|peanuts|almond|almonds|badam|walnut|walnuts|akhrot|cashew|pistachio|pista|hazelnut)\b/i.test(allergyText),
    noDairy: /\b(dairy|milk|lactose|yogurt|curd|dahi|raita|lassi|paneer|cheese|whey|casein|ghee|butter)\b/i.test(allergyText),
    noFish: /\b(fish|seafood|salmon|tuna|machli|prawn|shrimp|shellfish)\b/i.test(allergyText),
    noGluten: /\b(gluten|wheat|gandum|roti|chapati|paratha|bread|toast|oats|barley|daliya|naan)\b/i.test(allergyText),
    noSoy: /\b(soy|soya|tofu|edamame)\b/i.test(allergyText),
    isVeg: prefList.some((p) => /veg/i.test(p)),
    vegAllowsEggs: /\b(egg|eggs|ovo|anda)\b/i.test(prefText),
    hasDiabetes:
      /diabetes|sugar|glucose|hba1c/i.test(`${chronicText} ${medText}`) ||
      /hba1c|fasting|prediabetes|diabetes/i.test(labText) ||
      goalList.includes('DIABETES_CONTROL') ||
      /low sugar/i.test(prefText),
    hasBp:
      /hypertension|bp|blood pressure/i.test(`${chronicText} ${medText}`) ||
      /high bp/i.test(labText) ||
      goalList.includes('BP_FRIENDLY') ||
      /low salt/i.test(prefText),
    hasHeart: /heart|cardiac|coronary|cholesterol|angina|statin|thinner/i.test(`${chronicText} ${medText}`) || /cholesterol|ldl|triglyceride|lipid/i.test(labText),
    hasKidney: /kidney|renal|ckd|creatinine/i.test(chronicText) || /creatinine|egfr/i.test(labText),
    hasAsthma: /asthma|breathing|copd|wheez|inhaler/i.test(`${chronicText} ${medText}`),
    hasJointPain: /joint|arthritis|knee|back|neck|shoulder|wrist|sciatica|housework/i.test(chronicText),
    hasThyroid: /thyroid|pcos|hypothyroid|levothyroxine/i.test(`${chronicText} ${medText}`) || /tsh/i.test(labText),
    hasAnemia: /anemia|iron|low hb/i.test(chronicText) || /low hb|anemia/i.test(labText),
    hasGout: /uric[_ ]?acid|gout/i.test(`${chronicText} ${labText}`),
    hasVitaminD: /vitamin[_ ]?d|vit[_ ]?d|calcium/i.test(`${chronicText} ${labText} ${medText}`),
  };
}

function isMealOptionSafe(opt: MealOptionItem, flags: ClinicalPlanFlags): boolean {
  const txt = `${opt.title_en} ${opt.portions_en}`.toLowerCase();
  const dairyCheckTxt = txt.replace(/almond\/peanut butter|peanut butter|almond butter/g, '');
  if (flags.noEggs && /\b(egg|eggs|omelette|scramble)\b/.test(txt)) return false;
  if (flags.noNuts && /\b(peanut|peanuts|almond|almonds|walnut|walnuts|nut|nuts)\b/.test(txt)) return false;
  if (flags.noDairy && /\b(milk|dahi|yogurt|raita|lassi|paneer|ghee|cheese|whey|casein|butter)\b/.test(dairyCheckTxt)) return false;
  if (flags.noFish && /\b(fish|salmon|tuna|seafood|prawn)\b/.test(txt)) return false;
  if (flags.noGluten && /\b(roti|paratha|wheat|toast|bread|barley|daliya|oats|chapati)\b/.test(txt)) return false;
  if (flags.noSoy && /\b(tofu|soy|soya)\b/.test(txt)) return false;
  if (flags.isVeg && /\b(chicken|fish|salmon|tuna|beef|mutton|lamb|keema|mince|seekh|tikka|gosht|prawn|shrimp)\b/.test(txt)) return false;
  if (flags.isVeg && !flags.vegAllowsEggs && /\b(egg|eggs|omelette|omelet|scramble|anda)\b/.test(txt)) return false;
  if (flags.hasDiabetes && /\b(dates|banana|sweet potato)\b/.test(txt)) return false;
  if (flags.hasGout && /\b(beef|keema|kaleji|prawn|seafood|salmon|fish)\b/.test(txt)) return false;
  return true;
}

function getAllergenSafeFallbackPool(slot: DietMealSlot['slot'], flags: ClinicalPlanFlags): MealOptionItem[] {
  const candidates: Record<DietMealSlot['slot'], MealOptionItem[]> = {
    Breakfast: [
      {
        cuisine: 'DESI',
        title_en: '2 Thin Besan (Chickpea) Chillas + Fresh Mint Chutney',
        title_ur: '2 پتلے بیسن کے چلے + تازہ پودینہ چٹنی',
        portions_en: 'Naturally egg-, dairy-, nut-, and gluten-free plant protein (~295 kcal).',
        portions_ur: 'انڈے، دودھ، گریوں اور گندم سے پاک متوازن ناشتہ۔',
        caloriesApprox: 295,
      },
      {
        cuisine: 'DESI',
        title_en: 'Savory Moong Daal Cheela + Spiced Cucumber Salad',
        title_ur: 'مونگ دال کا چلا + کھیرا و ٹماٹر سلاد',
        portions_en: 'Gentle slow-release lentil protein (~300 kcal).',
        portions_ur: 'ہلکی اور پروٹین سے بھرپور غذا۔',
        caloriesApprox: 300,
      },
      {
        cuisine: 'WESTERN',
        title_en: 'Warm Quinoa & Chia Bowl with Fresh Guava & Pumpkin Seeds',
        title_ur: 'کوئینوا اور چیا سیڈز پیالہ (امرود و کدو بیج کے ساتھ)',
        portions_en: 'Top-8 allergen-free fiber & omega breakfast (~310 kcal).',
        portions_ur: 'الرجی سے محفوظ، فائبر اور توانائی بخش ناشتہ۔',
        caloriesApprox: 310,
      },
      {
        cuisine: 'WESTERN',
        title_en: flags.isVeg
          ? 'Herb Chickpea Scramble + Sautéed Spinach & Bell Peppers'
          : 'Grilled Herb Chicken Breast Strips + Sautéed Spinach & Quinoa',
        title_ur: flags.isVeg
          ? 'چنے اور پالک شملہ مرچ اسکریبل'
          : 'گرلڈ ہرب چکن + پالک و کوئینوا',
        portions_en: 'Clean morning amino boost (~325 kcal).',
        portions_ur: 'صبح کی خالص پروٹین۔',
        caloriesApprox: 325,
      },
    ],
    'Mid-Day Snack': [
      {
        cuisine: 'DESI',
        title_en: 'Fresh Guava & Cucumber Slices + Sugar-Free Mint Kahwa',
        title_ur: 'تازہ امرود اور کھیرا + بغیر چینی پودینہ قہوہ',
        portions_en: 'Hydrating vitamin-C crunch under 115 kcal.',
        portions_ur: 'تازگی بخش اور الرجی سے پاک ہلکی خوراک۔',
        caloriesApprox: 115,
      },
      {
        cuisine: 'DESI',
        title_en: 'Roasted Kala Chana (35g) + 1 Tbsp Roasted Pumpkin Seeds',
        title_ur: 'بھنے کالے چنے + 1 چمچ کدو کے بیج',
        portions_en: 'Nut-free crisp iron & protein snack (~155 kcal).',
        portions_ur: 'خشک میوہ جات کے بغیر محفوظ توانائی۔',
        caloriesApprox: 155,
      },
      {
        cuisine: 'WESTERN',
        title_en: 'Carrot & Cucumber Sticks with Tahini-Lemon Chickpea Hummus',
        title_ur: 'گاجر کھیرا اور چنے کا ہمس (لیموں کے ساتھ)',
        portions_en: 'Heart-healthy fiber & seed spread (~150 kcal).',
        portions_ur: 'صحت مند فائبر اور نباتاتی پروٹین۔',
        caloriesApprox: 150,
      },
    ],
    Lunch: [
      {
        cuisine: 'DESI',
        title_en: flags.isVeg
          ? 'Masoor-Moong Daal + Steamed Brown Rice + Lemon Kachumber Salad'
          : 'Grilled Herb Chicken Tikka + Moong Daal + Steamed Rice + Salad',
        title_ur: flags.isVeg
          ? 'مسور مونگ دال + براؤن چاول + لیموں سلاد'
          : 'گرلڈ چکن تکہ + دال + چاول + تازہ سلاد',
        portions_en: 'Gluten- & dairy-free balanced Pakistani plate (~430 kcal).',
        portions_ur: 'گندم اور دودھ سے پاک مکمل دوپہر کا کھانا۔',
        caloriesApprox: 430,
      },
      {
        cuisine: 'WESTERN',
        title_en: flags.isVeg
          ? 'Mediterranean Quinoa & Chickpea Garden Bowl + Olive-Lemon Dressing'
          : 'Herb-Baked Chicken Breast + Quinoa & Roasted Zucchini Bowl',
        title_ur: flags.isVeg
          ? 'چنا و کوئینوا سلاد پیالہ (زیتون لیموں)'
          : 'بیکڈ ہرب چکن + کوئینوا اور سبزیاں',
        portions_en: 'Clean allergen-safe lean recovery bowl (~420 kcal).',
        portions_ur: 'الرجی سے محفوظ اور متوازن غذا۔',
        caloriesApprox: 420,
      },
      {
        cuisine: 'DESI',
        title_en: 'Kala Chana Chaat (Onion, Tomato, Fresh Lemon, Coriander)',
        title_ur: 'کالے چنے کی چاٹ (پیاز، ٹماٹر اور تازہ لیموں)',
        portions_en: 'Iron-rich zero-oil legume bowl (~380 kcal).',
        portions_ur: 'آئرن اور فائبر سے بھرپور دوپہر کی خوراک۔',
        caloriesApprox: 380,
      },
    ],
    Dinner: [
      {
        cuisine: 'DESI',
        title_en: flags.isVeg
          ? 'Light Moong-Masoor Khichdi + Sautéed Lauki (Bottle Gourd)'
          : 'Clear Chicken & Veggie Broth + Sautéed Lauki + Steamed Rice',
        title_ur: flags.isVeg
          ? 'ہلکی مونگ مسور کھچڑی + ہلکی لوکی سبزی'
          : 'چکن سبزی سوپ + لوکی + سادہ چاول',
        portions_en: 'Gentle early dinner 2.5h before sleep (~295 kcal).',
        portions_ur: 'سونے سے پہلے ہلکا اور زود ہضم کھانا۔',
        caloriesApprox: 295,
      },
      {
        cuisine: 'WESTERN',
        title_en: flags.isVeg
          ? 'Roasted Zucchini, Mushrooms & Red Lentil Herb Bowl'
          : 'Herb Chicken Strips + Steamed Broccoli & Carrots (Olive Oil)',
        title_ur: flags.isVeg
          ? 'بھنی سبزیاں اور مسور ہرب پیالہ'
          : 'ہرب چکن + ابلی بروکلی و گاجر',
        portions_en: 'Light allergen-safe evening meal (~310 kcal).',
        portions_ur: 'رات کے لیے ہلکی اور محفوظ غذا۔',
        caloriesApprox: 310,
      },
      {
        cuisine: 'DESI',
        title_en: 'Warm Spinach & Masoor Daal Soup + Steamed Cauliflower Rice',
        title_ur: 'پالک اور مسور دال کا گرم سوپ + گوبھی رائس',
        portions_en: 'Light gut-friendly Pakistani supper (~285 kcal).',
        portions_ur: 'رات کے لیے ہلکی اور غذائیت بھری ڈش۔',
        caloriesApprox: 285,
      },
    ],
  };
  return candidates[slot].filter((opt) => isMealOptionSafe(opt, flags));
}

function makeSlot(
  slot: DietMealSlot['slot'],
  options: MealOptionItem[],
  selectedIdx = 0
): DietMealSlot {
  const safeIdx = selectedIdx % options.length;
  const primary = options[safeIdx];
  return {
    slot,
    ...primary,
    selectedOptionIndex: safeIdx,
    alternatives: options,
  };
}

function filterAndSelectSlot(
  slot: DietMealSlot['slot'],
  options: MealOptionItem[],
  cuisine: CuisinePreference,
  flags: ClinicalPlanFlags,
  targetMinOptions = 2,
  variationSeed = 0
): DietMealSlot {
  const byCuisine = (items: MealOptionItem[]) =>
    cuisine === 'BOTH' ? items : items.filter((o) => !o.cuisine || o.cuisine === cuisine);

  const safePrimary = options.filter((opt) => isMealOptionSafe(opt, flags));
  const safeBackups = getAllergenSafeFallbackPool(slot, flags);

  const mergedUnique: MealOptionItem[] = [];
  for (const item of [...byCuisine(safePrimary), ...byCuisine(safeBackups), ...safePrimary, ...safeBackups]) {
    if (!mergedUnique.some((existing) => existing.title_en === item.title_en)) {
      mergedUnique.push(item);
    }
    if (mergedUnique.length >= Math.max(targetMinOptions, options.length)) break;
  }

  const finalPool = mergedUnique.length > 0 ? mergedUnique : options;
  return makeSlot(slot, finalPool, pickOptionIndex(slot, variationSeed, finalPool.length));
}

const SLOT_ORDER: DietMealSlot['slot'][] = ['Breakfast', 'Mid-Day Snack', 'Lunch', 'Dinner'];

/**
 * Chooses which option a slot shows for a given seed. Each slot advances at its own pace, so consecutive days
 * give many different breakfast / snack / lunch / dinner combinations rather than one short repeating cycle.
 * Seed 0 always selects the first option, and consecutive seeds always change the Breakfast option.
 */
function pickOptionIndex(slot: DietMealSlot['slot'], seed: number, optionCount: number): number {
  if (optionCount <= 1 || seed === 0) return 0;
  const slotNo = Math.max(0, SLOT_ORDER.indexOf(slot));
  const step = slotNo + 1;
  return (((seed * step + Math.floor(seed / optionCount)) % optionCount) + optionCount) % optionCount;
}

/**
 * Deterministic "menu of the day" seed from the local calendar date. Adding it to the user's own shuffle seed
 * makes the diet suggestions rotate automatically every day, fully offline, with no stored state.
 */
export function dailyMenuSeed(date: Date = new Date()): number {
  const start = new Date(date.getFullYear(), 0, 0);
  const diffMs = date.getTime() - start.getTime() + (start.getTimezoneOffset() - date.getTimezoneOffset()) * 60_000;
  return Math.floor(diffMs / 86_400_000) + date.getFullYear() * 366;
}

export function describePlanAdaptations(person: ExtendedPatientProfile): Array<{ en: string; ur: string }> {
  const flags = extractClinicalPlanFlags(person, person.preferredGoals ?? [person.preferredGoal ?? 'BALANCED']);
  const badges: Array<{ en: string; ur: string }> = [];

  if (flags.noEggs) badges.push({ en: 'Egg-Free', ur: 'انڈے کے بغیر' });
  if (flags.noNuts) badges.push({ en: 'Nut-Free', ur: 'گریوں کے بغیر' });
  if (flags.noDairy) badges.push({ en: 'Dairy-Free', ur: 'دودھ/دہی کے بغیر' });
  if (flags.noFish) badges.push({ en: 'Seafood-Free', ur: 'مچھلی کے بغیر' });
  if (flags.noGluten) badges.push({ en: 'Gluten/Wheat-Free', ur: 'گندم کے بغیر' });
  if (flags.noSoy) badges.push({ en: 'Soy-Free', ur: 'سویا کے بغیر' });
  if (flags.isVeg) badges.push({ en: 'Vegetarian', ur: 'سبزی خور' });
  if (flags.hasDiabetes) badges.push({ en: 'Low-GI Sugar Control', ur: 'شوگر کنٹرول' });
  if (flags.hasBp) badges.push({ en: 'Low-Sodium DASH', ur: 'کم نمک بی پی پلان' });
  if (flags.hasHeart) badges.push({ en: 'Heart-Healthy Fiber', ur: 'دل کے لیے محفوظ' });
  if (flags.hasKidney) badges.push({ en: 'Renal Caution', ur: 'گردوں کی احتیاط' });
  if (flags.hasAsthma) badges.push({ en: 'Asthma Warm-Up Safe', ur: 'دمہ دوست ورزش' });
  if (flags.hasJointPain) badges.push({ en: 'Low-Impact Joints', ur: 'جوڑوں کے لیے نرم ورزش' });
  if (flags.hasThyroid) badges.push({ en: 'Thyroid / PCOS Steady', ur: 'تھائیرائیڈ و ہارمونز' });
  if (flags.hasAnemia) badges.push({ en: 'Iron + Vitamin C Focus', ur: 'آئرن و خون کی بحالی' });
  if (flags.hasGout) badges.push({ en: 'Low-Purine Gout Safe', ur: 'یورک ایسڈ دوست' });
  if (flags.hasVitaminD) badges.push({ en: 'Bone / Vitamin D Support', ur: 'ہڈی و وٹامن ڈی مدد' });
  if (person.isPregnantOrLactating) badges.push({ en: 'Maternal / Lactation Safe', ur: 'حمل و زچگی تحفظ' });
  if (person.isMenstruating) badges.push({ en: 'Period Comfort & Iron', ur: 'ماہواری آرام و آئرن' });
  if (person.recentSurgery) badges.push({ en: 'Post-Op Gentle Recovery', ur: 'آپریشن کے بعد نرم بحالی' });

  return badges;
}

export function buildPersonalizedPlanOffline(
  person: ExtendedPatientProfile,
  goalOrGoals: WellnessGoal | WellnessGoal[],
  variationSeed = 0,
  explicitCuisine?: CuisinePreference
): PersonalizedWellnessPlan {
  const goalList: WellnessGoal[] = Array.isArray(goalOrGoals)
    ? (goalOrGoals.length > 0 ? Array.from(new Set(goalOrGoals)) : ['BALANCED'])
    : [goalOrGoals];
  const goal = goalList[0];
  const cuisine: CuisinePreference = explicitCuisine ?? person.cuisinePreference ?? 'BOTH';
  const flags = extractClinicalPlanFlags(person, goalList);

  // Calorie-restricted weight-loss plans are never offered to pregnant/lactating women or to children and
  // teenagers (growth years); they receive the balanced plan instead.
  const isWeightLoss =
    goalList.includes('WEIGHT_LOSS') && !person.isPregnantOrLactating && person.ageMonths >= 18 * 12;
  const isMuscleGain =
    goalList.includes('MUSCLE_GAIN') || goalList.includes('ENERGY_STRENGTH');
  const isSenior = person.ageMonths >= 60 * 12 || goalList.includes('SENIOR_MOBILITY');
  const isPostOp = Boolean(person.recentSurgery);

  const bmiCheck = computeBmiAssessment(person.weightKg, person.heightCm, person.ageMonths);
  const rawWaterGoal =
    bmiCheck.recommendedWaterMl +
    (person.isPregnantOrLactating ? 300 : 0) +
    (person.isMenstruating ? 200 : 0);
  const dailyWaterGoalMl = flags.hasKidney ? Math.min(rawWaterGoal, 2000) : rawWaterGoal;

  const dailyStepsGoal = isPostOp
    ? 3000
    : person.isPregnantOrLactating
      ? 5500
      : isSenior || flags.hasJointPain
        ? 4800
        : isWeightLoss
          ? Math.max(8500, bmiCheck.recommendedSteps)
          : isMuscleGain
            ? 7500
            : bmiCheck.recommendedSteps;

  const rawWeightLossSlots: Array<{ slot: DietMealSlot['slot']; options: MealOptionItem[] }> = [
    {
      slot: 'Breakfast',
      options: [
        {
          cuisine: 'DESI',
          title_en: 'Barley Daliya in Skim Milk + Boiled Egg Whites',
          title_ur: 'جو کا دلیہ + ابلی انڈے کی سفیدی',
          portions_en: 'High soluble fiber keeps fullness high for ~290 kcal.',
          portions_ur: 'بھرپور فائبر اور کم کیلوریز۔',
          caloriesApprox: 290,
        },
        {
          cuisine: 'DESI',
          title_en: '2 Thin Besan Chillas + Mint Chutney + Unsweetened Dahi',
          title_ur: '2 پتلے بیسن کے چلے + پودینہ چٹنی + سادہ دہی',
          portions_en: 'Low-GI chickpea protein (~300 kcal).',
          portions_ur: 'بیسن کی پروٹین بھوک کنٹرول رکھتی ہے۔',
          caloriesApprox: 300,
        },
        {
          cuisine: 'WESTERN',
          title_en: flags.isVeg
            ? 'Greek Yogurt + Chia Seeds + Berries / Guava + Almonds'
            : '2-Egg Spinach & Tomato Scramble + 1 Whole-Grain Toast',
          title_ur: flags.isVeg
            ? 'دہی/گریک یوگرٹ + چیا سیڈز + امرود + بادام'
            : 'پالک ٹماٹر انڈے کا آملیٹ + 1 ہول گرین ٹوسٹ',
          portions_en: 'WHO/Harvard balanced lean breakfast (~285 kcal).',
          portions_ur: 'متوازن کم کیلوری ناشتہ۔',
          caloriesApprox: 285,
        },
      ],
    },
    {
      slot: 'Mid-Day Snack',
      options: [
        {
          cuisine: 'DESI',
          title_en: 'Guava & Cucumber Bowl + Sugar-Free Mint Kahwa',
          title_ur: 'امرود، کھیرا + بغیر چینی پودینہ قہوہ',
          portions_en: 'Hydrating crunch under 110 kcal.',
          portions_ur: 'ہلکی پھلکی غذائیت۔',
          caloriesApprox: 110,
        },
        {
          cuisine: 'WESTERN',
          title_en: 'Apple Slices + 1 Tbsp Almond/Peanut Butter + Green Tea',
          title_ur: 'سیب کے قتلے + 1 چمچ بادام/مونگ پھلی بٹر + سبز چائے',
          portions_en: 'Healthy fats + pectin fiber (~145 kcal).',
          portions_ur: 'صحت مند چکنائی اور فائبر۔',
          caloriesApprox: 145,
        },
        {
          cuisine: 'DESI',
          title_en: 'Roasted Makhana (25g) + 5 Soaked Almonds',
          title_ur: 'بھنے مکھانے + 5 بھیگے بادام',
          portions_en: 'Crisp low-oil snack (~135 kcal).',
          portions_ur: 'تلی ہوئی چیزوں کا محفوظ متبادل۔',
          caloriesApprox: 135,
        },
      ],
    },
    {
      slot: 'Lunch',
      options: [
        {
          cuisine: 'DESI',
          title_en: flags.isVeg
            ? 'Steamed Moong Daal + Big Kachumber Salad + 1 Thin Roti'
            : '120g Grilled Chicken Tikka + Kachumber Salad + 1 Thin Roti',
          title_ur: flags.isVeg
            ? 'مونگ دال + کچومر سلاد + 1 پتلی چپاتی'
            : '120 گرام گرلڈ چکن تکہ + سلاد + 1 پتلی روٹی',
          portions_en: 'Eat salad first; keep cooking oil to 1 tsp (~410 kcal).',
          portions_ur: 'پہلے سلاد کھائیں، تیل کم رکھیں۔',
          caloriesApprox: 410,
        },
        {
          cuisine: 'WESTERN',
          title_en: flags.isVeg
            ? 'Mediterranean Quinoa / Chickpea Salad Bowl + Lemon-Olive Dressing'
            : 'Grilled Chicken or Salmon Salad Bowl + Roasted Veggies + Olive Oil',
          title_ur: flags.isVeg
            ? 'چنے و سبزی کا میڈیٹیرینین سلاد پیالہ + زیتون لیموں'
            : 'گرلڈ چکن/مچھلی سلاد پیالہ + بھنی سبزیاں',
          portions_en: 'High-volume leafy greens & lean protein (~395 kcal).',
          portions_ur: 'ہلکی اور پروٹین بھری غذا۔',
          caloriesApprox: 395,
        },
        {
          cuisine: 'DESI',
          title_en: 'Kala Chana Chaat (Onion, Tomato, Lemon) + 1 Small Roti',
          title_ur: 'کالے چنے کی چاٹ (لیموں) + 1 چھوٹی روٹی',
          portions_en: 'Slow-release legume fiber (~395 kcal).',
          portions_ur: 'فائبر اور آئرن سے بھرپور۔',
          caloriesApprox: 395,
        },
      ],
    },
    {
      slot: 'Dinner',
      options: [
        {
          cuisine: 'DESI',
          title_en: 'Clear Daal / Chicken Veggie Soup + Sautéed Lauki',
          title_ur: 'دال یا چکن سبزی سوپ + ہلکی لوکی',
          portions_en: 'Light early dinner 2.5h before sleep (~280 kcal).',
          portions_ur: 'سونے سے پہلے ہلکا اور زود ہضم کھانا۔',
          caloriesApprox: 280,
        },
        {
          cuisine: 'WESTERN',
          title_en: flags.isVeg
            ? 'Roasted Zucchini, Mushrooms & Lentil Herb Bowl'
            : '130g Baked Herb Fish or Chicken Breast + Steamed Broccoli & Carrots',
          title_ur: flags.isVeg
            ? 'بھنی سبزیاں اور مسور ہرب پیالہ'
            : '130 گرام بیکڈ مچھلی/چکن + ابلی بروکلی و گاجر',
          portions_en: 'Low-carb evening recovery (~305 kcal).',
          portions_ur: 'رات کے لیے ہلکی پروٹین غذا۔',
          caloriesApprox: 305,
        },
        {
          cuisine: 'DESI',
          title_en: flags.isVeg
            ? 'Steamed Moong-Masoor Khichdi (1 small bowl) + Mint Cucumber Raita'
            : '110g Tawa Seekh / Grilled Fish + Sautéed Tinda + 1 Small Roti',
          title_ur: flags.isVeg
            ? 'ہلکی مونگ مسور کھچڑی + پودینہ کھیرا رائتہ'
            : '110 گرام گرلڈ مچھلی یا تکہ + ٹنڈے سبزی + 1 چھوٹی روٹی',
          portions_en: 'Light protein-rich Pakistani dinner (~295 kcal).',
          portions_ur: 'رات کے لیے ہلکا اور متوازن دیسی کھانا۔',
          caloriesApprox: 295,
        },
      ],
    },
  ];

  const rawMuscleGainSlots: Array<{ slot: DietMealSlot['slot']; options: MealOptionItem[] }> = [
    {
      slot: 'Breakfast',
      options: [
        {
          cuisine: 'DESI',
          title_en: flags.isVeg
            ? '2 Besan Chillas + Thick Home Dahi + Banana + Almonds'
            : '2 Whole Eggs + 1 Whole-Wheat Paratha (1 tsp ghee) + Lassi',
          title_ur: flags.isVeg
            ? '2 بیسن چلے + گاڑھا دہی + کیلا + بادام'
            : '2 انڈے + 1 ہلکے گھی کی روٹی + دودھ یا لسی',
          portions_en: '~24g natural protein & complex carbs (~480 kcal).',
          portions_ur: 'عضلات کی طاقت کے لیے پروٹین و توانائی۔',
          caloriesApprox: 480,
        },
        {
          cuisine: 'WESTERN',
          title_en: 'High-Protein Rolled Oats + Peanut Butter + Chia + 2 Eggs / Yogurt',
          title_ur: 'پروٹین اوٹس + پینٹ بٹر + چیا + 2 انڈے یا دہی',
          portions_en: 'Clean calorie & amino surplus (~520 kcal).',
          portions_ur: 'طاقت اور پٹھوں کے لیے بھرپور ناشتہ۔',
          caloriesApprox: 520,
        },
      ],
    },
    {
      slot: 'Mid-Day Snack',
      options: [
        {
          cuisine: 'DESI',
          title_en: 'Roasted Kala Chana (50g) + 8 Walnuts/Almonds + 2 Dates',
          title_ur: 'بھنے کالے چنے + 8 بادام/اخروٹ + 2 کھجور',
          portions_en: 'Calorie-dense desi protein & iron (~260 kcal).',
          portions_ur: 'قدرتی پروٹین اور آئرن۔',
          caloriesApprox: 260,
        },
        {
          cuisine: 'WESTERN',
          title_en: 'Banana + Thick Yogurt/Milk + Oats Smoothie',
          title_ur: 'کیلا، دہی اور جو کی اسموتھی (بغیر چینی)',
          portions_en: 'Fast post-session glycogen + whey/casein (~290 kcal).',
          portions_ur: 'ورزش کے بعد بحالی کا مشروب۔',
          caloriesApprox: 290,
        },
      ],
    },
    {
      slot: 'Lunch',
      options: [
        {
          cuisine: 'DESI',
          title_en: flags.isVeg
            ? 'Rajma / Chana Masala + Basmati Rice + Dahi Raita'
            : '160g Chicken / Fish Karahi (light oil) + 2 Rotis + Dahi',
          title_ur: flags.isVeg
            ? 'لوبیا/چنے + چاول + دہی رائتہ'
            : '160 گرام چکن/مچھلی + 2 چکی روٹیاں + دہی',
          portions_en: 'Complete post-workout meal (~620 kcal).',
          portions_ur: 'ورزش کے بعد پٹھوں کی مرمت کے لیے۔',
          caloriesApprox: 620,
        },
        {
          cuisine: 'WESTERN',
          title_en: flags.isVeg
            ? 'Tofu/Paneer Brown-Rice & Avocado/Olive Bean Bowl'
            : 'Grilled Chicken or Beef Steak Strips + Sweet Potato + Steamed Greens',
          title_ur: flags.isVeg
            ? 'پنیر/ٹوفو براؤن رائس اور لوبیا پیالہ'
            : 'گرلڈ چکن/گوشت + شکر قندی + سبزیاں',
          portions_en: 'Balanced clean hypertrophy plate (~610 kcal).',
          portions_ur: 'صحت مند وزن اور طاقت کا کھانا۔',
          caloriesApprox: 610,
        },
      ],
    },
    {
      slot: 'Dinner',
      options: [
        {
          cuisine: 'DESI',
          title_en: flags.isVeg
            ? 'Paneer Bhurji + 1 Roti + Warm Haldi Milk'
            : 'Lean Pea Keema (light oil) + 1 Roti + Warm Milk',
          title_ur: flags.isVeg
            ? 'پنیر بھرجی + 1 روٹی + نیم گرم دودھ'
            : 'مٹر قیمہ + 1 روٹی + نیم گرم دودھ',
          portions_en: 'Slow-release overnight casein recovery (~520 kcal).',
          portions_ur: 'رات بھر جسم کی بحالی کے لیے۔',
          caloriesApprox: 520,
        },
        {
          cuisine: 'WESTERN',
          title_en: 'Baked Salmon/Chicken + Herb Quinoa or Boiled Potatoes + Yogurt',
          title_ur: 'بیکڈ مچھلی/چکن + کوئینوا یا آلو + دہی',
          portions_en: 'Omega-3 + protein recovery (~500 kcal).',
          portions_ur: 'ہلکا اور غذائیت بھرا رات کا کھانا۔',
          caloriesApprox: 500,
        },
      ],
    },
  ];

  const rawBalancedSlots: Array<{ slot: DietMealSlot['slot']; options: MealOptionItem[] }> = [
    {
      slot: 'Breakfast',
      options: [
        {
          cuisine: 'DESI',
          title_en: flags.hasDiabetes
            ? '1 Small Bran Roti + 1 Boiled Egg + Unsweetened Dahi'
            : 'Whole-Wheat Daliya or Besan Chilla + 1 Boiled Egg',
          title_ur: flags.hasDiabetes
            ? '1 چھوٹی چوکر روٹی + 1 ابلا انڈہ + سادہ دہی'
            : 'گندم دلیہ یا بیسن روٹی + 1 ابلا انڈہ',
          portions_en: 'Steady glucose & sustained fiber (~340 kcal).',
          portions_ur: 'شوگر اور توانائی کو متوازن رکھتا ہے۔',
          caloriesApprox: 340,
        },
        {
          cuisine: 'WESTERN',
          title_en: 'Oats Porridge with Pumpkin Seeds + Boiled Egg / Greek Yogurt',
          title_ur: 'جو کا دلیہ (کدو بیج کے ساتھ) + انڈا یا دہی',
          portions_en: 'DASH/Mediterranean heart-healthy start (~335 kcal).',
          portions_ur: 'دل اور بلڈ پریشر دوست ناشتہ۔',
          caloriesApprox: 335,
        },
      ],
    },
    {
      slot: 'Mid-Day Snack',
      options: [
        {
          cuisine: 'DESI',
          title_en: 'Guava or Apple Slices + 6 Unsalted Almonds',
          title_ur: 'امرود یا سیب + 6 بغیر نمک بادام',
          portions_en: flags.hasBp ? 'Zero added chaat masala — DASH friendly.' : 'Balanced vitamins (~160 kcal).',
          portions_ur: 'بغیر نمک تازہ پھل و بادام۔',
          caloriesApprox: 160,
        },
        {
          cuisine: 'WESTERN',
          title_en: 'Carrot/Cucumber Sticks with Hummus + Unsweetened Green Tea',
          title_ur: 'گاجر کھیرا اور ہمس (چنا پیسٹ) + سبز چائے',
          portions_en: 'Heart-healthy fiber & plant protein (~155 kcal).',
          portions_ur: 'فائبر اور پروٹین سے بھرپور۔',
          caloriesApprox: 155,
        },
      ],
    },
    {
      slot: 'Lunch',
      options: [
        {
          cuisine: 'DESI',
          title_en: flags.isVeg
            ? 'Masoor/Moong Daal + Sabzi + Kachumber + 1 Whole-Wheat Roti'
            : 'Daal + Grilled Chicken/Fish + Salad + 1 Whole-Wheat Roti',
          title_ur: flags.isVeg
            ? 'دال + سبزی + سلاد + 1 گندم روٹی'
            : 'دال + گرلڈ چکن/مچھلی + سلاد + 1 روٹی',
          portions_en:
            flags.hasAnemia || person.isMenstruating
              ? 'Squeeze fresh lemon on daal/spinach for iron absorption (~480 kcal).'
              : 'Harvard Plate: 1/2 veg, 1/4 protein, 1/4 whole grain (~480 kcal).',
          portions_ur: 'آدھی پلیٹ سبزی، ایک چوتھائی پروٹین، 1 روٹی۔',
          caloriesApprox: 480,
        },
        {
          cuisine: 'WESTERN',
          title_en: flags.isVeg
            ? 'Mediterranean Chickpea-Vegetable Grain Bowl (1 tbsp olive oil)'
            : 'Grilled Chicken or Fish + Brown Rice/Quinoa + Mixed Garden Salad',
          title_ur: flags.isVeg
            ? 'چنے اور سبزی کا ہیلدی باؤل (زیتون کا تیل)'
            : 'گرلڈ چکن/مچھلی + براؤن چاول + تازہ سلاد',
          portions_en: flags.hasBp ? 'Herbs & lemon instead of extra salt (~470 kcal).' : 'Balanced daily vitality (~470 kcal).',
          portions_ur: 'کم نمک اور مکمل غذائیت۔',
          caloriesApprox: 470,
        },
      ],
    },
    {
      slot: 'Dinner',
      options: [
        {
          cuisine: 'DESI',
          title_en: 'Steamed Lauki / Bhindi Sabzi + Raita + 1 Small Roti',
          title_ur: 'لوکی یا بھنڈی سبزی + رائتہ + 1 چھوٹی روٹی',
          portions_en: 'Light dinner at least 2 hours before bed (~360 kcal).',
          portions_ur: 'سونے سے 2 گھنٹے پہلے ہلکا کھانا۔',
          caloriesApprox: 360,
        },
        {
          cuisine: 'WESTERN',
          title_en: 'Warm Lentil-Vegetable Minestrone / Chicken Broth + Toasted Whole-Wheat',
          title_ur: 'دال سبزی یا چکن سوپ + ہول ویٹ ٹوسٹ',
          portions_en: 'Easy digestion before restful sleep (~345 kcal).',
          portions_ur: 'رات کے لیے ہلکی اور زود ہضم غذا۔',
          caloriesApprox: 345,
        },
      ],
    },
  ];

  const selectedTemplate = isWeightLoss
    ? rawWeightLossSlots
    : isMuscleGain
      ? rawMuscleGainSlots
      : rawBalancedSlots;

  const targetMinOptions = isWeightLoss ? 3 : 2;
  const dietMeals: PersonalizedWellnessPlan['dietMeals'] = selectedTemplate.map((item) =>
    filterAndSelectSlot(item.slot, item.options, cuisine, flags, targetMinOptions, variationSeed)
  );

  const workoutRoutine: PersonalizedWellnessPlan['workoutRoutine'] = isPostOp
    ? [
        {
          name_en: 'Gentle Room Walk (Physician Cleared)',
          name_ur: 'صرف ڈاکٹر کی اجازت سے کمرے میں ہلکی چہل قدمی',
          durationOrReps: '5–10 mins',
          intensity: 'Gentle',
          tip_en: 'Post-op mode: slow comfortable steps on flat surface; avoid lifting >3kg.',
        },
        {
          name_en: 'Seated Ankle Pumps',
          name_ur: 'بیٹھ کر ٹخنوں اور پنجوں کو ہلانا',
          durationOrReps: '15 reps',
          intensity: 'Gentle',
          tip_en: 'Prevents blood pooling in calves during surgical bed rest.',
        },
        {
          name_en: 'Deep Diaphragmatic Breathing',
          name_ur: 'گہرے اور پُرسکون سانس کی مشق',
          durationOrReps: '3 mins',
          intensity: 'Gentle',
          tip_en: 'Supports lung expansion and calm post-op recovery without abdominal strain.',
        },
      ]
    : person.isPregnantOrLactating
      ? [
          {
            name_en: 'Comfort-Paced Flat Walk',
            name_ur: 'ہموار جگہ پر آرام دہ چہل قدمی',
            durationOrReps: '15–20 mins',
            intensity: 'Gentle',
            tip_en: 'Stay hydrated and keep talk-test pace; stop immediately if dizzy or cramping.',
          },
          {
            name_en: 'Cat-Cow Spine Mobility',
            name_ur: 'کمر اور ریڑھ کی ہڈی کی ہلکی ورزش',
            durationOrReps: '8 reps',
            intensity: 'Gentle',
            tip_en: 'Relieves lower-back tension gently without lying flat on your back.',
          },
          {
            name_en: 'Pelvic Floor (Kegel) Breathing',
            name_ur: 'پیلوک فلور مشق اور سانس',
            durationOrReps: '5 mins',
            intensity: 'Gentle',
            tip_en: 'Tighten pelvic floor gently on exhale, relax fully on inhale.',
          },
        ]
    : isSenior || flags.hasJointPain
      ? [
          {
            name_en: 'Even-Ground Courtyard Walk',
            name_ur: 'ہموار صحن یا کمرے میں چہل قدمی',
            durationOrReps: '15–20 mins',
            intensity: 'Gentle',
            tip_en: flags.hasJointPain
              ? 'Joint-safe mode: cushioned shoes on flat ground only; skip jumping or running.'
              : 'Wear supportive flat shoes; stop immediately if dizzy.',
          },
          {
            name_en: 'Seated Knee Extensions',
            name_ur: 'کرسی پر بیٹھ کر گھٹنے سیدھے کرنا',
            durationOrReps: '10 reps x 2 sets',
            intensity: 'Gentle',
            tip_en: 'Strengthens thigh muscles around knees with zero weight impact.',
          },
          {
            name_en: 'Seated Ankle Circles',
            name_ur: 'بیٹھ کر ٹخنوں کو گول گھمانا',
            durationOrReps: '10 circles each',
            intensity: 'Gentle',
            tip_en: 'Improves ankle circulation and reduces morning foot stiffness.',
          },
          {
            name_en: 'Seated Shoulder Rolls',
            name_ur: 'کندھوں کے گول چکر',
            durationOrReps: '8 reps',
            intensity: 'Gentle',
            tip_en: 'Eases upper-back tightness smoothly without straining.',
          },
          {
            name_en: 'Gentle Neck Release',
            name_ur: 'گردن کا آرام دہ کھنچاؤ',
            durationOrReps: '6 reps',
            intensity: 'Gentle',
            tip_en: 'Tilt ear softly toward each shoulder without forcing.',
          },
          {
            name_en: 'Supported Chair Sit-to-Stand',
            name_ur: 'کرسی کے سہارے اٹھنا بیٹھنا',
            durationOrReps: '8 reps',
            intensity: 'Gentle',
            tip_en: 'Exhale while rising through heels; hold armrest if needed.',
          },
          {
            name_en: 'Wall Push-Ups',
            name_ur: 'دیوار کے سہارے ہلکے پش اپس',
            durationOrReps: '10 reps x 2 sets',
            intensity: 'Gentle',
            tip_en: 'Builds arm and chest tone safely with minimal joint load.',
          },
        ]
    : flags.hasHeart || flags.hasAsthma
      ? [
          {
            name_en: flags.hasAsthma ? 'Indoor Warm-Up Walk' : 'Steady Moderate Walk',
            name_ur: flags.hasAsthma ? 'اندرونِ خانہ وارم اپ چہل قدمی' : 'دل کے مطابق متوازن چہل قدمی',
            durationOrReps: '20 mins',
            intensity: 'Moderate',
            tip_en: flags.hasAsthma
              ? 'Warm up slowly indoors and keep quick-relief inhaler within reach.'
              : 'Keep steady breathing without breath-holding; stop for any chest tightness.',
          },
          {
            name_en: 'Wall Push-Ups',
            name_ur: 'دیوار کے سہارے پش اپس',
            durationOrReps: '10 reps x 2 sets',
            intensity: 'Gentle',
            tip_en: 'Steady rhythm without heavy straining or breath-holding.',
          },
          {
            name_en: 'Standing Calf Raises',
            name_ur: 'دیوار پکڑ کر ایڑیاں اوپر اٹھانا (پنڈلی مشق)',
            durationOrReps: '12 reps x 2 sets',
            intensity: 'Gentle',
            tip_en: 'Rest fingers lightly on wall and rise smoothly onto tiptoes.',
          },
          {
            name_en: 'Cyclic Sighing Cool-Down',
            name_ur: 'پُرسکون سانس کا اختتامی وقفہ',
            durationOrReps: '5 mins',
            intensity: 'Gentle',
            tip_en: 'Gradually lowers heart rate and calms airways.',
          },
        ]
    : isWeightLoss
      ? [
          {
            name_en: 'Brisk Fat-Burn Walk',
            name_ur: 'تیز چہل قدمی',
            durationOrReps: '25 mins',
            intensity: 'Brisk',
            tip_en: 'Walk at a brisk conversational pace swinging arms naturally.',
          },
          {
            name_en: 'Low-Impact Jumping Jacks',
            name_ur: 'ہلکی جمپنگ جیکس (بغیر جھٹکے کارڈیو)',
            durationOrReps: '20 reps x 2 sets',
            intensity: 'Moderate',
            tip_en: 'Step or hop both feet softly while raising arms overhead.',
          },
          {
            name_en: 'Bodyweight Squats',
            name_ur: 'اسکواٹس (بیٹھک ورزش)',
            durationOrReps: '12 reps x 3 sets',
            intensity: 'Moderate',
            tip_en: 'Sit hips back cleanly keeping heels flat on floor.',
          },
          {
            name_en: 'Forward Split Lunges',
            name_ur: 'لنجز (ایک قدم آگے جھکاؤ)',
            durationOrReps: '10 reps / leg',
            intensity: 'Moderate',
            tip_en: 'Keep torso upright and drive upward through front heel.',
          },
          {
            name_en: 'Standing Calf Raises',
            name_ur: 'پنڈلیوں کی مشق (ایڑیاں اٹھانا)',
            durationOrReps: '15 reps x 2 sets',
            intensity: 'Moderate',
            tip_en: 'Pause 2 seconds at the top on tiptoes before lowering smoothly.',
          },
          {
            name_en: 'Forearm Plank Hold',
            name_ur: 'فور آرم پلینک ہولڈ (پیٹ مضبوطی)',
            durationOrReps: '30s x 2 sets',
            intensity: 'Moderate',
            tip_en: 'Rest on forearms, keep hips level, and breathe evenly.',
          },
          {
            name_en: 'Floor Glute Bridges',
            name_ur: 'گلوٹ برجز (کمر و کولہے مضبوطی)',
            durationOrReps: '12 reps x 2 sets',
            intensity: 'Moderate',
            tip_en: 'Press heels into mat and squeeze glutes at the top.',
          },
          {
            name_en: 'Cyclic Sighing Cool-Down',
            name_ur: 'آرام دہ سانس کی مشق',
            durationOrReps: '5 mins',
            intensity: 'Gentle',
            tip_en: 'Lowers cortisol and calms heart rate after exercise.',
          },
        ]
      : isMuscleGain
        ? [
            {
              name_en: 'Incline Push-Ups',
              name_ur: 'انکلائن پش اپس (سینے اور بازو کی ورزش)',
              durationOrReps: '12 reps x 3 sets',
              intensity: 'Brisk',
              tip_en: 'Lower slowly for 3 seconds on each rep to stimulate muscle growth.',
            },
            {
              name_en: 'Forward Split Lunges',
              name_ur: 'لنجز (ٹانگوں کی طاقت)',
              durationOrReps: '10 reps / leg',
              intensity: 'Brisk',
              tip_en: 'Keep front knee stacked over ankle and rest 60s between sets.',
            },
            {
              name_en: 'Deep Bodyweight Squats',
              name_ur: 'گہرے اسکواٹس',
              durationOrReps: '12 reps x 3 sets',
              intensity: 'Brisk',
              tip_en: 'Drive smoothly up from heels keeping chest proud.',
            },
            {
              name_en: 'Floor Glute Bridges',
              name_ur: 'گلوٹ برجز (کمر و کولہے مضبوطی)',
              durationOrReps: '15 reps x 3 sets',
              intensity: 'Moderate',
              tip_en: 'Squeeze glutes at top for 2 seconds without overarching.',
            },
            {
              name_en: 'Forearm Plank Hold',
              name_ur: 'کور پلینک ہولڈ',
              durationOrReps: '40s x 2 sets',
              intensity: 'Moderate',
              tip_en: 'Keep body straight like a board on forearms & toes.',
            },
            {
              name_en: 'Standing Calf Raises',
              name_ur: 'پنڈلیوں کی مضبوطی (ایڑیاں اٹھانا)',
              durationOrReps: '15 reps x 3 sets',
              intensity: 'Moderate',
              tip_en: 'Rise smoothly onto tiptoes and pair with protein post-workout.',
            },
          ]
        : [
            {
              name_en: 'Brisk Post-Meal Walk',
              name_ur: 'کھانے کے بعد تیز چہل قدمی',
              durationOrReps: '20 mins',
              intensity: 'Moderate',
              tip_en: 'Lowers post-meal blood sugar & blood pressure naturally.',
            },
            {
              name_en: 'Wall Push-Ups',
              name_ur: 'دیوار کے سہارے پش اپس',
              durationOrReps: '12 reps x 2 sets',
              intensity: 'Moderate',
              tip_en: 'Bend elbows slowly toward wall keeping torso straight.',
            },
            {
              name_en: 'Bodyweight Squats',
              name_ur: 'ہلکی بیٹھک (اسکواٹس)',
              durationOrReps: '12 reps x 2 sets',
              intensity: 'Moderate',
              tip_en: 'Keep back straight and breathe out as you stand.',
            },
            {
              name_en: 'Forearm Plank Hold',
              name_ur: 'فور آرم پلینک ہولڈ',
              durationOrReps: '25s x 2 sets',
              intensity: 'Moderate',
              tip_en: 'Keep spine neutral on forearms without letting hips drop.',
            },
            {
              name_en: 'Floor Glute Bridges',
              name_ur: 'گلوٹ برجز',
              durationOrReps: '12 reps x 2 sets',
              intensity: 'Moderate',
              tip_en: 'Strengthens lower back and hips gently on a floor mat.',
            },
            {
              name_en: 'Seated Shoulder Opener',
              name_ur: 'کندھوں اور بازوؤں کی ورزش',
              durationOrReps: '4 mins',
              intensity: 'Gentle',
              tip_en: 'Rolls shoulders back smoothly to relieve desk tension.',
            },
            {
              name_en: 'Cyclic Sighing Breathing',
              name_ur: 'گہری پُرسکون سانس کی مشق',
              durationOrReps: '5 mins',
              intensity: 'Gentle',
              tip_en: 'Relaxes nervous system after activity.',
            },
          ];

  const avoidNotes_en = [
    ...(flags.hasBp ? ['Limit pickles (achaar), papad, processed snacks, and extra table salt.'] : []),
    ...(flags.hasDiabetes ? ['Avoid sugary chai, packaged juices, bakery mithai, and refined white naan (starch/sugar spikes).'] : []),
    ...(flags.hasHeart ? ['Replace vanaspati ghee/butter with measured olive or mustard oil and avoid fried meats.'] : []),
    ...(flags.hasKidney ? ['Kidney profile: confirm exact daily fluid, salt & potassium limits with your doctor; avoid protein supplements.'] : []),
    ...(flags.hasAsthma ? ['Avoid icy drinks during flare-ups and always warm up 5 minutes indoors before brisk exercise.'] : []),
    ...(flags.hasJointPain ? ['Joint care: avoid high-impact jumping, deep kneeling, or running on hard concrete.'] : []),
    ...(flags.hasThyroid ? ['Take thyroid medicine on an empty stomach with plain water 45 mins before chai or calcium/iron foods.'] : []),
    ...(flags.hasAnemia || person.isMenstruating ? ['Pair iron-rich daal/spinach with fresh lemon and wait 60 mins after meals before tea/chai.'] : []),
    ...(flags.hasGout ? ['Gout / high uric acid: avoid organ meats (kaleji/paya), heavy red meat, and sugary colas; hydrate generously.'] : []),
    ...(flags.hasVitaminD ? ['Morning sunlight 15 mins before 10:30 AM plus calcium foods support bone strength (check serum Vit D before high-dose ampoules).'] : []),
    ...(isWeightLoss ? ['Skip deep-fried samosas/pakoras, sugary cold drinks, and late-night desserts.'] : []),
    ...(person.ageMonths < 18 * 12 && goalList.includes('WEIGHT_LOSS') ? ['Growing children and teenagers should not follow calorie-cutting diets, so this is a balanced growth plan. Ask a pediatrician about any weight concern.'] : []),
    ...(isPostOp ? ['Recent surgery active: avoid lifting >3kg or ab workouts until surgeon clearance.'] : []),
    ...(person.isPregnantOrLactating ? ['Pregnancy/Lactation: avoid unpasteurized dairy, crash dieting, or lying flat on your back to exercise.'] : []),
    ...(person.allergies.length ? [`Automatically excluded allergens from your meals: ${person.allergies.join(', ')}.`] : []),
    'Stay hydrated and avoid vigorous workouts if experiencing fever, chest pain, or severe fatigue.',
    'Calories shown are approximate for the listed meals only. Add roti, rice, fruit or dahi to match your hunger and energy needs, and do not eat below about 1,200 kcal a day without a doctor\'s advice.',
  ];

  const avoidNotes_ur = [
    ...(flags.hasBp ? ['اچار، پاپڑ، بازاری نمکین اور اضافی نمک سے پرہیز کریں۔'] : []),
    ...(flags.hasDiabetes ? ['میٹھی چائے، ڈبے والے جوس، مٹھائی اور میدے کے نان سے بچیں۔'] : []),
    ...(flags.hasHeart ? ['بناسپتی گھی اور تلے گوشت کی جگہ کم مقدار میں زیتون یا سرسوں کا تیل استعمال کریں۔'] : []),
    ...(flags.hasKidney ? ['گردوں کی حفاظت: روزانہ پانی، نمک اور پوٹاشیم کی حد اپنے معالج سے طے کروائیں۔'] : []),
    ...(flags.hasAsthma ? ['شدید ٹھنڈے مشروبات سے بچیں اور ورزش سے قبل 5 منٹ ہلکا وارم اپ ضرور کریں۔'] : []),
    ...(flags.hasJointPain ? ['جوڑوں کی حفاظت کے لیے دوڑنے، کودنے یا گہرے گھٹنے موڑنے سے پرہیز کریں۔'] : []),
    ...(flags.hasThyroid ? ['تھائیرائیڈ کی دوا صبح خالی پیٹ سادہ پانی سے لیں اور 45 منٹ بعد ناشتہ کریں۔'] : []),
    ...(flags.hasAnemia || person.isMenstruating ? ['آئرن غذا کے ساتھ لیموں لیں اور کھانے کے فوراً بعد چائے نہ پئیں۔'] : []),
    ...(flags.hasGout ? ['یورک ایسڈ کنٹرول: کلیجی، پائے، بڑا گوشت اور میٹھے مشروبات بند کریں اور خوب پانی پئیں۔'] : []),
    ...(flags.hasVitaminD ? ['صبح 10:30 سے پہلے 15 منٹ ہلکی دھوپ لیں اور بغیر ٹیسٹ ہائی ڈوز وٹامن ڈی نہ کھائیں۔'] : []),
    ...(isWeightLoss ? ['سموسے پکوڑے، کولڈ ڈرنکس اور رات گئے مٹھائی سے مکمل پرہیز کریں۔'] : []),
    ...(person.ageMonths < 18 * 12 && goalList.includes('WEIGHT_LOSS') ? ['بڑھتے بچوں اور نوجوانوں کو کیلوری کم کرنے والی خوراک نہیں دینی چاہیے، اس لیے یہ متوازن نشوونما کا منصوبہ ہے۔ وزن کے مسئلے پر بچوں کے ڈاکٹر سے مشورہ کریں۔'] : []),
    ...(isPostOp ? ['حالیہ آپریشن کی وجہ سے بھاری وزن اٹھانے یا پیٹ کی ورزش سے پرہیز کریں۔'] : []),
    ...(person.isPregnantOrLactating ? ['حمل یا دودھ پلانے کے دوران فاقہ کشی یا سخت ورزش ہرگز نہ کریں۔'] : []),
    ...(person.allergies.length ? [`آپ کی الرجی کے مطابق کھانوں سے یہ اجزا نکال دیے گئے ہیں: ${person.allergies.join('، ')}۔`] : []),
    'بخار، سینے کے درد یا شدید تھکاوٹ میں ورزش ہرگز نہ کریں۔',
    'دکھائی گئی کیلوریز صرف درج شدہ کھانوں کا تقریباً اندازہ ہیں۔ بھوک اور توانائی کے مطابق روٹی، چاول، پھل یا دہی شامل کریں، اور معالج کے مشورے کے بغیر روزانہ تقریباً 1,200 کیلوری سے کم نہ کھائیں۔',
  ];

  const evidenceSummary_en = [
    'Nutrition follows Harvard Healthy Eating Plate (1/2 non-starchy veg, 1/4 lean protein, 1/4 whole grain)',
    flags.hasBp ? 'DASH Low-Sodium (<2g Na/day)' : null,
    flags.hasDiabetes ? 'ADA Low-GI carbohydrate pairing' : null,
    flags.hasKidney ? 'KDIGO renal protein & fluid caution' : null,
    person.isPregnantOrLactating ? 'ACOG talk-test prenatal/postpartum safety' : 'WHO / ACSM 150-min weekly movement & resistance guidance',
  ]
    .filter(Boolean)
    .join(' · ');

  const evidenceSummary_ur = [
    'غذائی منصوبہ ہارورڈ ہیلدی پلیٹ (آدھی سبزی، چوتھائی پروٹین، چوتھائی اناج)',
    flags.hasBp ? 'DASH کم نمک اصول' : null,
    flags.hasDiabetes ? 'ADA کم شوگر اصول' : null,
    flags.hasKidney ? 'KDIGO گردوں کی احتیاط' : null,
    person.isPregnantOrLactating ? 'ACOG محفوظ زچگی سرگرمی' : 'WHO / ACSM ہفتہ وار محفوظ ورزش رہنمائی',
  ]
    .filter(Boolean)
    .join(' · ');

  return {
    id: `plan_${crypto.randomUUID().slice(0, 8)}`,
    personId: person.id,
    goal,
    goals: goalList,
    cuisinePreference: cuisine,
    generatedAtIso: new Date().toISOString(),
    dailyWaterGoalMl,
    dailyStepsGoal,
    dietMeals,
    workoutRoutine,
    avoidNotes_en,
    avoidNotes_ur,
    evidenceSummary_en,
    evidenceSummary_ur,
    engineUsed: 'OFFLINE_NUTRITION_SAFETY_CORE',
  };
}

export async function generatePersonalizedPlan(
  person: ExtendedPatientProfile,
  goalOrGoals: WellnessGoal | WellnessGoal[],
  variationSeed = 0,
  cuisine?: CuisinePreference
): Promise<PersonalizedWellnessPlan> {
  return buildPersonalizedPlanOffline(person, goalOrGoals, variationSeed, cuisine);
}
