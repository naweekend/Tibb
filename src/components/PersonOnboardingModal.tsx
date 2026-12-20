import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  HeartHandshake,
  MapPin,
  Plus,
  ShieldCheck,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import { computeBmiAssessment } from '../data/remediesAndPlans';
import { AppLocale, I18N } from '../data/trilingual';
import { getFacilityAreaAnchors, sanitizePlainText } from '../engine/triageEngine';
import type {
  BloodGroup,
  CuisinePreference,
  ExtendedPatientProfile,
  FrequentPlace,
  RelationshipType,
  WellnessGoal,
} from '../types/clinical';
import {
  UnitSystem,
  cmToFtIn,
  ftInToCm,
  kgToLbs,
  lbsToKg,
} from '../utils/healthMath';
import { OfflineLocationPinMap } from './OfflineLocationPinMap';

interface PersonOnboardingModalProps {
  isOpen: boolean;
  canClose: boolean;
  fullPage?: boolean;
  accountId: string;
  workspace: 'GHARANA' | 'BHU';
  locale: AppLocale;
  initialProfile?: ExtendedPatientProfile | null;
  onSave: (profile: ExtendedPatientProfile) => Promise<void>;
  onDelete?: (personId: string) => Promise<void>;
  onClose: () => void;
}

const RELATIONSHIPS: Array<{ id: RelationshipType; en: string; ur: string }> = [
  { id: 'Self', en: 'Self', ur: 'خود' },
  { id: 'Mother', en: 'Mother', ur: 'والدہ' },
  { id: 'Father', en: 'Father', ur: 'والد' },
  { id: 'Child', en: 'Child', ur: 'بچہ' },
  { id: 'Spouse', en: 'Spouse', ur: 'شریکِ حیات' },
  { id: 'Other', en: 'Patient', ur: 'مریض' },
];

const BLOOD_GROUPS: BloodGroup[] = ['Unknown', 'O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'];

const CHRONIC_OPTIONS: Array<{ id: string; en: string; ur: string }> = [
  { id: 'DIABETES_T2', en: 'Diabetes (Type 2)', ur: 'ذیابیطس (ٹائپ 2)' },
  { id: 'DIABETES_T1', en: 'Diabetes (Type 1)', ur: 'ذیابیطس (ٹائپ 1)' },
  { id: 'HYPERTENSION', en: 'High Blood Pressure', ur: 'بلند فشارِ خون' },
  { id: 'ASTHMA', en: 'Asthma / Breathing', ur: 'دمہ / سانس' },
  { id: 'HEART_DISEASE', en: 'Heart Condition', ur: 'دل کا مرض' },
  { id: 'KIDNEY_DISEASE', en: 'Kidney Condition', ur: 'گردوں کا مرض' },
  { id: 'THYROID_PCOS', en: 'Thyroid / PCOS', ur: 'تھائیرائیڈ / ہارمونز' },
  { id: 'JOINT_PAIN', en: 'Joint / Back Pain', ur: 'جوڑوں یا کمر کا درد' },
  { id: 'GOUT_URIC_ACID', en: 'High Uric Acid / Gout', ur: 'یورک ایسڈ / گٹھیا' },
  { id: 'VITAMIN_D_BONE', en: 'Vitamin D / Bone Ache', ur: 'وٹامن ڈی / ہڈیوں کا درد' },
  { id: 'ANEMIA_LOW_HB', en: 'Anemia / Low Hb', ur: 'خون کی کمی / انیمیا' },
];

const ALLERGY_CHIPS: Array<{ en: string; ur: string }> = [
  { en: 'Peanuts / Tree Nuts', ur: 'مونگ پھلی / خشک میوہ' },
  { en: 'Milk / Dairy', ur: 'دودھ / ڈیری' },
  { en: 'Eggs', ur: 'انڈے' },
  { en: 'Wheat / Gluten', ur: 'گندم / گلوٹین' },
  { en: 'Fish / Seafood', ur: 'مچھلی / سمندری خوراک' },
  { en: 'Soy', ur: 'سویا' },
  { en: 'Penicillin / Antibiotics', ur: 'پینسلین / اینٹی بائیوٹک' },
  { en: 'NSAIDs / Aspirin', ur: 'درد کی دوائیں / اسپرین' },
  { en: 'Sulfa Drugs', ur: 'سلفا ادویات' },
  { en: 'Dust / Pollen', ur: 'دھول / پولن' },
  { en: 'Latex', ur: 'لیٹیکس' },
];

const SURGERY_CATEGORIES: Array<{ en: string; ur: string }> = [
  { en: 'C-Section / Delivery', ur: 'سی سیکشن / زچگی' },
  { en: 'Appendectomy', ur: 'اپینڈکس' },
  { en: 'Gallbladder', ur: 'پتہ (گال بلیڈر)' },
  { en: 'Hernia', ur: 'ہرنیا' },
  { en: 'Heart / Stent', ur: 'دل / سٹنٹ' },
  { en: 'Orthopedic / Fracture', ur: 'ہڈی / جوڑ کا آپریشن' },
  { en: 'Eye / Cataract', ur: 'آنکھ / موتیا' },
  { en: 'Thyroid / Tonsil', ur: 'تھائیرائیڈ / ٹانسلز' },
  { en: 'Other Minor', ur: 'دیگر معمولی سرجری' },
];

const SURGERY_WEEKS_OPTIONS: Array<{ id: string; en: string; ur: string }> = [
  { id: '< 1 week', en: '< 1 week', ur: '1 ہفتے سے کم' },
  { id: '1–3 weeks', en: '1–3 weeks', ur: '1 تا 3 ہفتے' },
  { id: '3–6 weeks', en: '3–6 weeks', ur: '3 تا 6 ہفتے' },
  { id: '> 6 weeks', en: '> 6 weeks', ur: '6 ہفتوں سے زیادہ' },
];

const PRIOR_LAB_FLAG_CHIPS: Array<{ en: string; ur: string }> = [
  { en: 'High Sugar / HbA1c >= 6.5%', ur: 'شوگر زیادہ / HbA1c' },
  { en: 'Prediabetes (100–125)', ur: 'بارڈر لائن شوگر' },
  { en: 'High BP (>= 140/90)', ur: 'بلڈ پریشر زیادہ' },
  { en: 'Low Hb / Anemia', ur: 'کم ہیموگلوبن / خون کی کمی' },
  { en: 'High Cholesterol', ur: 'کولیسٹرول زیادہ' },
  { en: 'High Creatinine (Kidney)', ur: 'کریٹینین / گردے' },
  { en: 'High Uric Acid / Gout', ur: 'یورک ایسڈ زیادہ' },
  { en: 'Low Vitamin D / B12', ur: 'وٹامن ڈی / بی 12 کی کمی' },
  { en: 'High TSH / Thyroid', ur: 'تھائیرائیڈ TSH' },
  { en: 'Abnormal LFTs / Jaundice', ur: 'جگر / یرقان ٹیسٹ' },
];

const DAILY_MED_CLASS_CHIPS: Array<{ en: string; ur: string }> = [
  { en: 'BP Medicine', ur: 'بلڈ پریشر کی گولی' },
  { en: 'Sugar / Metformin / Insulin', ur: 'شوگر / انسولین' },
  { en: 'Cholesterol / Statin', ur: 'کولیسٹرول کی دوا' },
  { en: 'Blood Thinner', ur: 'خون پتلا کرنے کی دوا' },
  { en: 'Thyroid Pill', ur: 'تھائیرائیڈ کی گولی' },
  { en: 'Asthma Inhaler', ur: 'دمہ انہیلر' },
  { en: 'Iron / Vitamin D', ur: 'آئرن / وٹامن ڈی' },
  { en: 'Pain Reliever', ur: 'درد کش دوا' },
];

const RECURRENT_PAIN_CHIPS: Array<{ id: string; en: string; ur: string }> = [
  { id: 'HOUSEWORK_BACK', en: 'Housework Lower Back', ur: 'گھریلو کام سے کمر درد' },
  { id: 'NECK_SHOULDER_KNOTS', en: 'Neck / Shoulder Knots', ur: 'گردن و کندھوں کا کھنچاؤ' },
  { id: 'WRIST_CARPAL', en: 'Wrist / Carpal Ache', ur: 'کلائی یا ہاتھ میں سن پن' },
  { id: 'COLD_KNEE_JOINT', en: 'Cold Knee / Joint Flare', ur: 'سردی میں گھٹنوں کا درد' },
  { id: 'SCIATICA_LEG', en: 'Sciatica Leg Pain', ur: 'عرق النساء (ٹانگ تک درد)' },
  { id: 'FREQUENT_MIGRAINE', en: 'Frequent Migraine', ur: 'بار بار آدھے سر کا درد' },
];

const GOAL_OPTIONS: Array<{ id: WellnessGoal; en: string; ur: string; desc_en: string }> = [
  { id: 'BALANCED', en: 'Balanced Health', ur: 'متوازن صحت', desc_en: 'Daily nutrition & brisk walk' },
  { id: 'WEIGHT_LOSS', en: 'Weight Loss', ur: 'وزن میں کمی', desc_en: 'Calorie deficit & fat-burn walk' },
  { id: 'MUSCLE_GAIN', en: 'Muscle Gain', ur: 'پٹھوں اور وزن میں اضافہ', desc_en: 'High protein & strength' },
  { id: 'DIABETES_CONTROL', en: 'Sugar Control', ur: 'شوگر کنٹرول', desc_en: 'Low-GI meals & post-meal walk' },
  { id: 'BP_FRIENDLY', en: 'BP Friendly', ur: 'بلڈ پریشر کنٹرول', desc_en: 'Low salt & calm stamina' },
  { id: 'SENIOR_MOBILITY', en: 'Senior Mobility', ur: 'بزرگوں کی نقل و حرکت', desc_en: 'Gentle joint & balance' },
];

const DIETARY_PREFS = [
  'Low Sugar',
  'Low Salt',
  'High Protein',
  'Vegetarian',
  'Home-Cooked Light',
];

export const PersonOnboardingModal: React.FC<PersonOnboardingModalProps> = ({
  isOpen,
  canClose,
  fullPage = false,
  accountId,
  workspace,
  locale,
  initialProfile,
  onSave,
  onDelete,
  onClose,
}) => {
  const s = I18N[locale];
  const isUrdu = locale === 'ur';
  const anchors = useMemo(() => getFacilityAreaAnchors(), []);

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [name, setName] = useState(initialProfile?.name ?? '');
  const [relationship, setRelationship] = useState<RelationshipType>(
    initialProfile?.relationship ?? (workspace === 'BHU' ? 'Other' : 'Self')
  );
  const [ageUnit, setAgeUnit] = useState<'YEARS' | 'MONTHS'>(
    initialProfile && initialProfile.ageMonths < 24 ? 'MONTHS' : 'YEARS'
  );
  const [ageValue, setAgeValue] = useState<string>(
    initialProfile
      ? String(initialProfile.ageMonths < 24 ? initialProfile.ageMonths : Math.round(initialProfile.ageMonths / 12))
      : '28'
  );
  const [sex, setSex] = useState<'M' | 'F' | 'O'>(initialProfile?.sex ?? 'F');
  const [bloodGroup, setBloodGroup] = useState<BloodGroup>(initialProfile?.bloodGroup ?? 'Unknown');

  const initialHeightCm = initialProfile?.heightCm ?? 168;
  const initialWeightKg = initialProfile?.weightKg ?? 68;
  const initialImperialH = cmToFtIn(initialHeightCm);

  const [unitSystem, setUnitSystem] = useState<UnitSystem>(initialProfile?.preferredUnitSystem ?? 'METRIC');
  const [canonicalHeightCm, setCanonicalHeightCm] = useState<number | undefined>(
    initialProfile?.heightCm ?? 168
  );
  const [canonicalWeightKg, setCanonicalWeightKg] = useState<number | undefined>(
    initialProfile?.weightKg ?? 68
  );

  // Independent draft fields prevent rounding drift across Metric <-> Imperial switches
  const [heightCmStr, setHeightCmStr] = useState<string>(String(initialHeightCm));
  const [heightFtStr, setHeightFtStr] = useState<string>(String(initialImperialH.feet));
  const [heightInStr, setHeightInStr] = useState<string>(String(initialImperialH.inches));
  const [weightKgStr, setWeightKgStr] = useState<string>(String(initialWeightKg));
  const [weightLbsStr, setWeightLbsStr] = useState<string>(String(kgToLbs(initialWeightKg)));

  const initialGoals: WellnessGoal[] =
    initialProfile?.preferredGoals && initialProfile.preferredGoals.length > 0
      ? initialProfile.preferredGoals
      : initialProfile?.preferredGoal
        ? [initialProfile.preferredGoal]
        : [];
  const [selectedGoals, setSelectedGoals] = useState<WellnessGoal[]>(initialGoals);
  const [cuisinePreference, setCuisinePreference] = useState<CuisinePreference>(
    initialProfile?.cuisinePreference ?? 'BOTH'
  );
  const [dietaryPreferences, setDietaryPreferences] = useState<string[]>(initialProfile?.dietaryPreferences ?? []);

  // Step 3: Doctor-style structured clinical history
  const [chronicConditions, setChronicConditions] = useState<string[]>(initialProfile?.chronicConditions ?? []);
  const initialAllergiesList = initialProfile?.allergies ?? [];
  const knownChipLabels = ALLERGY_CHIPS.map((c) => c.en);
  const [selectedAllergyChips, setSelectedAllergyChips] = useState<string[]>(
    initialAllergiesList.filter((a) => knownChipLabels.includes(a))
  );
  const [allergiesText, setAllergiesText] = useState<string>(
    initialAllergiesList.filter((a) => !knownChipLabels.includes(a)).join(', ')
  );
  const [isPregnantOrLactating, setIsPregnantOrLactating] = useState<boolean>(
    initialProfile?.isPregnantOrLactating ?? false
  );
  const [isMenstruating, setIsMenstruating] = useState<boolean>(initialProfile?.isMenstruating ?? false);
  const [recentSurgery, setRecentSurgery] = useState<boolean>(initialProfile?.recentSurgery ?? false);
  const [surgeryCategory, setSurgeryCategory] = useState<string>(initialProfile?.surgeryCategory ?? '');
  const [surgeryWeeksAgo, setSurgeryWeeksAgo] = useState<string>(initialProfile?.surgeryWeeksAgo ?? '');
  const [surgeryNote, setSurgeryNote] = useState<string>(initialProfile?.surgeryNote ?? '');
  const [dailyMedClasses, setDailyMedClasses] = useState<string[]>(initialProfile?.dailyMedClasses ?? []);
  const [dailyMedicinesNote, setDailyMedicinesNote] = useState<string>(
    initialProfile?.currentMedications || initialProfile?.dailyMedicinesNote || ''
  );
  const [priorLabFlags, setPriorLabFlags] = useState<string[]>(initialProfile?.priorLabFlags ?? []);
  const [priorLabNotes, setPriorLabNotes] = useState<string>(initialProfile?.priorLabNotes ?? '');
  const [recurrentPainIds, setRecurrentPainIds] = useState<string[]>(initialProfile?.recurrentPainIds ?? []);
  const [emergencyContact, setEmergencyContact] = useState<string>(initialProfile?.emergencyContact ?? '');

  // Step 4: Frequent Places + Interactive Offline Pin Map
  const [frequentPlaces, setFrequentPlaces] = useState<FrequentPlace[]>(
    initialProfile?.frequentPlaces?.length ? initialProfile.frequentPlaces : []
  );
  const [placeLabel, setPlaceLabel] = useState('Home');
  const [mapDistrict, setMapDistrict] = useState(
    initialProfile?.frequentPlaces?.[0]?.district ?? anchors[0]?.district ?? 'Islamabad'
  );
  const [placeLandmark, setPlaceLandmark] = useState(
    initialProfile?.frequentPlaces?.[0]?.areaOrLandmark ?? ''
  );
  const [placeCoords, setPlaceCoords] = useState<{ lat: number; lng: number } | null>(
    initialProfile?.frequentPlaces?.[0]?.lat && initialProfile?.frequentPlaces?.[0]?.lng
      ? { lat: initialProfile.frequentPlaces[0].lat, lng: initialProfile.frequentPlaces[0].lng }
      : { lat: 33.7026, lng: 73.0531 }
  );

  const [guardianConsent, setGuardianConsent] = useState<boolean>(Boolean(initialProfile?.onboardingCompleted));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const parsedAgeNum = Math.max(0, Number(ageValue) || 0);
  const ageMonths =
    ageUnit === 'MONTHS' ? Math.min(24, Math.round(parsedAgeNum)) : Math.min(1440, Math.round(parsedAgeNum * 12));
  const bmiInfo = computeBmiAssessment(canonicalWeightKg, canonicalHeightCm, ageMonths);

  if (!isOpen) return null;

  const handleSwitchUnitSystem = (nextUnit: UnitSystem) => {
    if (nextUnit === unitSystem) return;
    setUnitSystem(nextUnit);
    if (nextUnit === 'IMPERIAL') {
      if (canonicalHeightCm && canonicalHeightCm > 0) {
        const { feet, inches } = cmToFtIn(canonicalHeightCm);
        setHeightFtStr(String(feet));
        setHeightInStr(String(inches));
      }
      if (canonicalWeightKg && canonicalWeightKg > 0) {
        setWeightLbsStr(String(kgToLbs(canonicalWeightKg)));
      }
    } else {
      if (canonicalHeightCm && canonicalHeightCm > 0) {
        setHeightCmStr(String(Math.round(canonicalHeightCm * 10) / 10));
      }
      if (canonicalWeightKg && canonicalWeightKg > 0) {
        setWeightKgStr(String(Math.round(canonicalWeightKg * 10) / 10));
      }
    }
  };

  const handleHeightCmInput = (val: string) => {
    setHeightCmStr(val);
    const n = Number(val);
    if (val === '' || !Number.isFinite(n) || n <= 0) {
      setCanonicalHeightCm(undefined);
    } else {
      setCanonicalHeightCm(n);
      const { feet, inches } = cmToFtIn(n);
      setHeightFtStr(String(feet));
      setHeightInStr(String(inches));
    }
  };

  const handleHeightFtInInput = (ftVal: string, inVal: string) => {
    setHeightFtStr(ftVal);
    setHeightInStr(inVal);
    const ft = Number(ftVal) || 0;
    const inch = Number(inVal) || 0;
    const cm = ftInToCm(ft, inch);
    if (cm > 0) {
      setCanonicalHeightCm(cm);
      setHeightCmStr(String(cm));
    } else {
      setCanonicalHeightCm(undefined);
    }
  };

  const handleWeightKgInput = (val: string) => {
    setWeightKgStr(val);
    const n = Number(val);
    if (val === '' || !Number.isFinite(n) || n <= 0) {
      setCanonicalWeightKg(undefined);
    } else {
      setCanonicalWeightKg(n);
      setWeightLbsStr(String(kgToLbs(n)));
    }
  };

  const handleWeightLbsInput = (val: string) => {
    setWeightLbsStr(val);
    const n = Number(val);
    if (val === '' || !Number.isFinite(n) || n <= 0) {
      setCanonicalWeightKg(undefined);
    } else {
      const kg = lbsToKg(n);
      setCanonicalWeightKg(kg);
      setWeightKgStr(String(Math.round(kg * 10) / 10));
    }
  };

  const toggleGoal = (goalId: WellnessGoal) => {
    setSelectedGoals((prev) =>
      prev.includes(goalId) ? prev.filter((g) => g !== goalId) : [...prev, goalId]
    );
  };

  const toggleCondition = (id: string) => {
    setChronicConditions((prev) => (prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id]));
  };

  const toggleDietPref = (pref: string) => {
    setDietaryPreferences((prev) => (prev.includes(pref) ? prev.filter((p) => p !== pref) : [...prev, pref]));
  };

  const toggleChipItem = (
    setter: React.Dispatch<React.SetStateAction<string[]>>,
    value: string
  ) => {
    setter((prev) => (prev.includes(value) ? prev.filter((x) => x !== value) : [...prev, value]));
  };

  const handleAddPlace = () => {
    const chosenDistrict = sanitizePlainText(mapDistrict) || 'Islamabad';
    const chosenArea = sanitizePlainText(placeLandmark) || chosenDistrict;
    const cleanLabel = sanitizePlainText(placeLabel) || 'Home';
    const nextPlace: FrequentPlace = {
      id: `plc_${crypto.randomUUID().slice(0, 8)}`,
      label: cleanLabel.slice(0, 28),
      district: chosenDistrict.slice(0, 48),
      areaOrLandmark: chosenArea.slice(0, 80),
      lat: placeCoords?.lat,
      lng: placeCoords?.lng,
    };
    setFrequentPlaces((prev) => [...prev.slice(0, 2), nextPlace]);
    setPlaceLabel((prevLabel) =>
      prevLabel === 'Home' ? 'Work' : prevLabel === 'Work' ? 'Campus' : 'Frequent Place'
    );
    setPlaceLandmark('');
  };

  const handleSave = async () => {
    const cleanName = sanitizePlainText(name);
    if (!cleanName) {
      setError(isUrdu ? 'براہِ کرم نام درج کریں۔' : 'Please enter your name or nickname.');
      setStep(1);
      return;
    }

    if (ageMonths < 216 && !guardianConsent) {
      setError(
        isUrdu
          ? '18 سال سے کم عمر فرد کا ریکارڈ محفوظ کرنے کے لیے سرپرست کی اجازت درکار ہے۔'
          : 'Parent or guardian consent is required before saving a profile for someone under 18.'
      );
      setStep(1);
      return;
    }

    let finalPlaces = [...frequentPlaces];
    if (finalPlaces.length === 0) {
      const chosenDistrict = sanitizePlainText(mapDistrict) || 'Islamabad';
      finalPlaces.push({
        id: `plc_${crypto.randomUUID().slice(0, 8)}`,
        label: sanitizePlainText(placeLabel) || 'Home',
        district: chosenDistrict.slice(0, 48),
        areaOrLandmark: sanitizePlainText(placeLandmark) || chosenDistrict,
        lat: placeCoords?.lat ?? 33.7026,
        lng: placeCoords?.lng ?? 73.0531,
      });
    }

    const activeGoalsList: WellnessGoal[] =
      selectedGoals.length > 0 ? selectedGoals : [bmiInfo.recommendedGoal];
    const extraMeds = sanitizePlainText(dailyMedicinesNote);
    const mergedMedsList = Array.from(
      new Set([...dailyMedClasses, ...(extraMeds ? [extraMeds] : [])])
    );
    const cleanMeds = mergedMedsList.join(', ').slice(0, 240);

    const extraAllergies = allergiesText
      .split(',')
      .map((x) => sanitizePlainText(x))
      .filter(Boolean);
    const mergedAllergies = Array.from(new Set([...selectedAllergyChips, ...extraAllergies])).slice(0, 12);

    const extraLabNote = sanitizePlainText(priorLabNotes);
    const mergedPriorLabs = Array.from(
      new Set([...priorLabFlags, ...(extraLabNote ? [extraLabNote] : [])])
    )
      .join(' · ')
      .slice(0, 300);

    const structuredSurgerySummary = recentSurgery
      ? [surgeryCategory, surgeryWeeksAgo ? `(${surgeryWeeksAgo})` : '', sanitizePlainText(surgeryNote)]
          .filter(Boolean)
          .join(' ')
          .slice(0, 140)
      : '';

    setSaving(true);
    setError('');
    try {
      const safeH = canonicalHeightCm
        ? Math.max(30, Math.min(240, Math.round(canonicalHeightCm * 10) / 10))
        : undefined;
      const safeW = canonicalWeightKg
        ? Math.max(1, Math.min(250, Math.round(canonicalWeightKg * 100) / 100))
        : undefined;
      const profile: ExtendedPatientProfile = {
        id: initialProfile?.id ?? `person_${crypto.randomUUID().slice(0, 10)}`,
        accountId,
        name: cleanName.slice(0, 60),
        relationship,
        ageMonths,
        sex,
        bloodGroup,
        heightCm: safeH,
        weightKg: safeW,
        baselineWeightKg: initialProfile?.baselineWeightKg ?? safeW,
        preferredUnitSystem: unitSystem,
        preferredGoal: activeGoalsList[0],
        preferredGoals: activeGoalsList,
        cuisinePreference,
        dietaryPreferences,
        recentSurgery,
        surgeryCategory: recentSurgery ? surgeryCategory : '',
        surgeryWeeksAgo: recentSurgery ? surgeryWeeksAgo : '',
        surgeryNote: structuredSurgerySummary,
        isMenstruating: sex === 'F' ? isMenstruating : false,
        currentMedications: cleanMeds,
        dailyMedClasses,
        priorLabFlags,
        priorLabNotes: mergedPriorLabs,
        recurrentPainIds,
        frequentPlaces: finalPlaces,
        onboardingCompleted: true,
        isPregnantOrLactating: sex === 'F' ? isPregnantOrLactating : false,
        chronicConditions,
        allergies: mergedAllergies,
        dailyMedicinesNote: cleanMeds,
        emergencyContact: sanitizePlainText(emergencyContact).slice(0, 60),
        workspace,
        createdAtIso: initialProfile?.createdAtIso ?? new Date().toISOString(),
      };
      await onSave(profile);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save profile.');
    } finally {
      setSaving(false);
    }
  };

  const containerClasses = fullPage
    ? 'min-h-dvh bg-[var(--bg)] text-[var(--ink)] flex items-center justify-center px-4 sm:px-8 pt-[calc(1rem+var(--sat))] pb-[calc(1rem+var(--sab))]'
    : 'fixed inset-0 z-50 bg-[#140C26]/75 backdrop-blur-xs flex items-center justify-center px-4 pt-[calc(1rem+var(--sat))] pb-[calc(1rem+var(--sab))] overflow-y-auto';

  const completionPct = step * 25;
  const effectiveDisplayGoals = selectedGoals.length > 0 ? selectedGoals : [bmiInfo.recommendedGoal];

  return (
    <div role="dialog" aria-modal="true" aria-label={s.onboardingTitle} className={containerClasses}>
      <div
        dir={isUrdu ? 'rtl' : 'ltr'}
        className="w-full max-w-3xl rounded-[28px] border border-[var(--border)] bg-[var(--surface)] text-[var(--ink)] p-6 sm:p-9 shadow-2xl space-y-6 my-auto animate-modal-enter"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[var(--border)] pb-4">
          <div className="flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center shrink-0">
              <UserPlus className="h-5 w-5" />
            </div>
            <div className="space-y-0.5">
              <h2 className={`font-display text-2xl sm:text-3xl font-semibold ${isUrdu ? 'font-urdu urdu-safe' : ''}`}>
                {initialProfile
                  ? isUrdu
                    ? 'پروفائل اپڈیٹ کریں'
                    : 'Update Health Profile'
                  : isUrdu
                    ? 'ڈاکٹر کی طرز پر طبی تعارف'
                    : 'Doctor Health Intake'}
              </h2>
              <p className={`text-xs sm:text-sm text-[var(--muted)] ${isUrdu ? 'font-urdu urdu-safe' : ''}`}>
                {s.onboardingSubtitle}
              </p>
            </div>
          </div>

          {canClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="min-h-[44px] min-w-[44px] rounded-full border border-[var(--border)] flex items-center justify-center tactile-press"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Zeigarnik Progress & 4-Step Pills */}
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-[var(--muted)]">
              {isUrdu ? `تعارف ${completionPct}% مکمل` : `Profile ${completionPct}% complete`}
            </span>
            <span className="font-mono-tabular font-semibold text-[var(--accent)]">{step} / 4</span>
          </div>
          <div className="w-full h-1.5 rounded-full bg-[var(--surface-muted)] overflow-hidden">
            <div
              className="h-full rounded-full bg-[var(--accent)] transition-all duration-300"
              style={{ width: `${completionPct}%` }}
            />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
            {[
              { n: 1, label: isUrdu ? '1. شناخت و عمر' : '1. Identity' },
              { n: 2, label: isUrdu ? '2. قد، وزن و ہدف' : '2. BMI & Plan' },
              { n: 3, label: isUrdu ? '3. بیماریاں و سرجری' : '3. Medical History' },
              { n: 4, label: isUrdu ? '4. روزمرہ مقامات' : '4. Saved Places' },
            ].map((item) => (
              <button
                key={item.n}
                type="button"
                onClick={() => setStep(item.n as 1 | 2 | 3 | 4)}
                className={`min-h-[44px] rounded-xl px-3 text-center font-medium transition-colors border ${
                  step === item.n
                    ? 'azure-pill-active border-transparent font-semibold'
                    : 'bg-[var(--surface-muted)]/60 text-[var(--muted)] border-[var(--border)]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-[#D92D45]/35 bg-[#D92D45]/10 px-4 py-3 text-xs text-[#D92D45] font-medium"
          >
            {error}
          </div>
        )}

        {/* STEP 1: Identity & Age */}
        {step === 1 && (
          <div className="space-y-5">
            <div>
              <label className="block text-xs font-semibold mb-1.5">
                {isUrdu ? 'پورا نام یا گھر کا نام *' : 'Full Name or Nickname *'}
              </label>
              <input
                type="text"
                maxLength={60}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={isUrdu ? 'مثلاً حمزہ، عائشہ، امی جان' : 'e.g. Ayesha, Hamza, Ammi'}
                className="w-full min-h-[48px] ui-input px-4 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1.5">
                {isUrdu ? 'رشتہ / حیثیت' : 'Relationship'}
              </label>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                {RELATIONSHIPS.map((rel) => (
                  <button
                    key={rel.id}
                    type="button"
                    onClick={() => setRelationship(rel.id)}
                    className={`min-h-[44px] rounded-xl px-2 text-xs font-medium border transition-colors ${
                      relationship === rel.id
                        ? 'azure-pill-active border-transparent font-semibold'
                        : 'ui-btn-secondary'
                    }`}
                  >
                    {isUrdu ? rel.ur : rel.en}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold mb-1.5">
                  {isUrdu ? 'عمر' : 'Age'}
                </label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    min={0}
                    max={120}
                    value={ageValue}
                    onChange={(e) => setAgeValue(e.target.value)}
                    className="w-20 min-h-[46px] ui-input px-3 font-mono-tabular text-sm"
                  />
                  <div className="flex-1 grid grid-cols-2 gap-1 p-1 rounded-xl bg-[var(--surface-muted)]">
                    <button
                      type="button"
                      onClick={() => setAgeUnit('YEARS')}
                      className={`rounded-lg text-xs font-medium ${ageUnit === 'YEARS' ? 'azure-pill-active' : ''}`}
                    >
                      {isUrdu ? 'سال' : 'Yrs'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setAgeUnit('MONTHS')}
                      className={`rounded-lg text-xs font-medium ${ageUnit === 'MONTHS' ? 'azure-pill-active' : ''}`}
                    >
                      {isUrdu ? 'ماہ' : 'Mos'}
                    </button>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5">
                  {isUrdu ? 'جنس' : 'Biological Sex'}
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      ['F', isUrdu ? 'خاتون' : 'Female'],
                      ['M', isUrdu ? 'مرد' : 'Male'],
                      ['O', isUrdu ? 'دیگر' : 'Other'],
                    ] as const
                  ).map(([val, lbl]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setSex(val)}
                      className={`min-h-[46px] rounded-xl border text-xs font-medium ${
                        sex === val ? 'azure-pill-active border-transparent font-semibold' : 'ui-btn-secondary'
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5">
                  {isUrdu ? 'بلڈ گروپ' : 'Blood Group'}
                </label>
                <select
                  value={bloodGroup}
                  onChange={(e) => setBloodGroup(e.target.value as BloodGroup)}
                  className="w-full min-h-[46px] ui-input px-3 text-sm"
                >
                  {BLOOD_GROUPS.map((bg) => (
                    <option key={bg} value={bg}>
                      {bg}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {ageMonths < 216 && (
              <label className="flex items-start gap-3 rounded-2xl border border-[var(--accent)]/40 bg-[var(--accent-soft)] px-4 py-3.5 text-xs font-medium cursor-pointer">
                <input
                  type="checkbox"
                  checked={guardianConsent}
                  onChange={(e) => setGuardianConsent(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[#4A2B7A]"
                />
                <span className={isUrdu ? 'font-urdu urdu-safe text-sm' : ''}>
                  {isUrdu
                    ? 'تصدیق کریں کہ آپ والدین یا سرپرست کی حیثیت سے 18 سال سے کم عمر فرد کا ریکارڈ محفوظ کر رہے ہیں۔'
                    : 'Parent / Guardian Consent: I confirm I am authorized to store local encrypted health records for this minor (<18 years).'}
                </span>
              </label>
            )}
          </div>
        )}

        {/* STEP 2: Height, Weight, Live BMI, Multi-Goal & Cuisine */}
        {step === 2 && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[var(--muted)]">
                {isUrdu ? 'پیمائش کی اکائی منتخب کریں' : 'Measurement Units'}
              </span>
              <div className="inline-flex items-center gap-1 p-1 rounded-full bg-[var(--surface-muted)]">
                <button
                  type="button"
                  onClick={() => handleSwitchUnitSystem('METRIC')}
                  className={`min-h-[36px] px-3.5 rounded-full text-xs font-medium ${
                    unitSystem === 'METRIC' ? 'azure-pill-active font-semibold' : 'text-[var(--muted)]'
                  }`}
                >
                  Metric (cm / kg)
                </button>
                <button
                  type="button"
                  onClick={() => handleSwitchUnitSystem('IMPERIAL')}
                  className={`min-h-[36px] px-3.5 rounded-full text-xs font-medium ${
                    unitSystem === 'IMPERIAL' ? 'azure-pill-active font-semibold' : 'text-[var(--muted)]'
                  }`}
                >
                  Imperial (ft·in / lbs)
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {unitSystem === 'METRIC' ? (
                <div>
                  <label className="block text-xs font-semibold mb-1.5">
                    {isUrdu ? 'قد (سینٹی میٹر)' : 'Height (cm)'}
                  </label>
                  <input
                    type="number"
                    min={30}
                    max={240}
                    step={0.5}
                    value={heightCmStr}
                    onChange={(e) => handleHeightCmInput(e.target.value)}
                    placeholder="168"
                    className="w-full min-h-[48px] ui-input px-4 font-mono-tabular text-base"
                  />
                  {canonicalHeightCm ? (
                    <p className="text-xs text-[var(--muted)] mt-1 font-mono-tabular">
                      = {cmToFtIn(canonicalHeightCm).feet}&apos;{cmToFtIn(canonicalHeightCm).inches}&quot;
                    </p>
                  ) : null}
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-semibold mb-1.5">
                    {isUrdu ? 'قد (فٹ اور انچ)' : 'Height (Feet & Inches)'}
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="relative">
                      <input
                        type="number"
                        min={1}
                        max={8}
                        value={heightFtStr}
                        onChange={(e) => handleHeightFtInInput(e.target.value, heightInStr)}
                        aria-label="Height feet"
                        className="w-full min-h-[48px] ui-input px-3 pr-8 font-mono-tabular text-base"
                      />
                      <span className="absolute right-3 top-3.5 text-xs text-[var(--muted)]">ft</span>
                    </div>
                    <div className="relative">
                      <input
                        type="number"
                        min={0}
                        max={11}
                        value={heightInStr}
                        onChange={(e) => handleHeightFtInInput(heightFtStr, e.target.value)}
                        aria-label="Height inches"
                        className="w-full min-h-[48px] ui-input px-3 pr-8 font-mono-tabular text-base"
                      />
                      <span className="absolute right-3 top-3.5 text-xs text-[var(--muted)]">in</span>
                    </div>
                  </div>
                  {canonicalHeightCm ? (
                    <p className="text-xs text-[var(--muted)] mt-1 font-mono-tabular">
                      = {Math.round(canonicalHeightCm * 10) / 10} cm
                    </p>
                  ) : null}
                </div>
              )}

              {unitSystem === 'METRIC' ? (
                <div>
                  <label className="block text-xs font-semibold mb-1.5">
                    {isUrdu ? 'موجودہ وزن (کلوگرام)' : 'Current Weight (kg)'}
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={250}
                    step={0.5}
                    value={weightKgStr}
                    onChange={(e) => handleWeightKgInput(e.target.value)}
                    placeholder="68"
                    className="w-full min-h-[48px] ui-input px-4 font-mono-tabular text-base"
                  />
                  {canonicalWeightKg ? (
                    <p className="text-xs text-[var(--muted)] mt-1 font-mono-tabular">
                      = {kgToLbs(canonicalWeightKg)} lbs
                    </p>
                  ) : null}
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-semibold mb-1.5">
                    {isUrdu ? 'موجودہ وزن (پاؤنڈز lbs)' : 'Current Weight (lbs)'}
                  </label>
                  <input
                    type="number"
                    min={2}
                    max={550}
                    step={0.5}
                    value={weightLbsStr}
                    onChange={(e) => handleWeightLbsInput(e.target.value)}
                    placeholder="150"
                    className="w-full min-h-[48px] ui-input px-4 font-mono-tabular text-base"
                  />
                  {canonicalWeightKg ? (
                    <p className="text-xs text-[var(--muted)] mt-1 font-mono-tabular">
                      = {Math.round(canonicalWeightKg * 10) / 10} kg
                    </p>
                  ) : null}
                </div>
              )}
            </div>

            {/* Live Royal Plum BMI Assessment */}
            <div className="rounded-2xl espresso-card p-5 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#D7C8F6]">
                  {isUrdu ? 'ڈاکٹر جسمانی وزن و BMI مشورہ' : 'Doctor Body-Mass Ratio Assessment'}
                </span>
                {bmiInfo.bmi !== null && (
                  <span className="font-mono-tabular text-sm font-semibold text-white">
                    BMI {bmiInfo.bmi} kg/m²
                  </span>
                )}
              </div>
              <p className={`text-sm font-semibold text-white ${isUrdu ? 'font-urdu urdu-safe' : ''}`}>
                {isUrdu ? bmiInfo.label_ur : bmiInfo.label_en}
              </p>
              <p className={`text-xs text-[#E3DCF4] leading-relaxed ${isUrdu ? 'font-urdu urdu-safe text-sm' : ''}`}>
                {isUrdu ? bmiInfo.advice_ur : bmiInfo.advice_en}
              </p>
              <div className="pt-2 border-t border-white/15 flex flex-wrap gap-6 text-xs font-mono-tabular text-[#D7C8F6]">
                <span>Water: {bmiInfo.recommendedWaterMl} ml/day</span>
                <span>Steps: {bmiInfo.recommendedSteps.toLocaleString()} steps/day</span>
              </div>
            </div>

            {/* Multi-Goal Selection */}
            <div className="space-y-2">
              <label className="block text-xs font-semibold">
                {isUrdu
                  ? 'خوراک اور ورزش کے اہداف منتخب کریں (ایک یا زیادہ، بعد میں تبدیلی ممکن)'
                  : 'Select Health Goals (Pick 1 or more — editable anytime)'}
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {GOAL_OPTIONS.map((g) => {
                  const active = effectiveDisplayGoals.includes(g.id);
                  return (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => toggleGoal(g.id)}
                      className={`rounded-2xl p-3.5 text-left border transition-colors ${
                        active
                          ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                          : 'border-[var(--border)] bg-[var(--surface-muted)]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold">{isUrdu ? g.ur : g.en}</span>
                        {active && <Check className="h-3.5 w-3.5 text-[var(--accent)] shrink-0" />}
                      </div>
                      <div className="text-xs text-[var(--muted)] mt-0.5">{g.desc_en}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Cuisine & Dietary Choices */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="block text-xs font-semibold">
                  {isUrdu ? 'کھانے کی پسند (دیسی / انٹرنیشنل)' : 'Meal Cuisine Style'}
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      ['BOTH', isUrdu ? 'دونوں' : 'Both'],
                      ['DESI', isUrdu ? 'دیسی' : 'Desi Only'],
                      ['WESTERN', isUrdu ? 'مغربی' : 'Western'],
                    ] as const
                  ).map(([code, lbl]) => (
                    <button
                      key={code}
                      type="button"
                      onClick={() => setCuisinePreference(code)}
                      className={`min-h-[40px] rounded-xl border text-xs font-medium ${
                        cuisinePreference === code ? 'azure-pill-active border-transparent font-semibold' : 'ui-btn-secondary'
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-semibold">
                  {isUrdu ? 'غذائی ترجیحات (اختیاری)' : 'Dietary Focus (Optional)'}
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {DIETARY_PREFS.map((pref) => {
                    const active = dietaryPreferences.includes(pref);
                    return (
                      <button
                        key={pref}
                        type="button"
                        onClick={() => toggleDietPref(pref)}
                        className={`min-h-[36px] px-3 rounded-full text-xs font-medium border transition-colors ${
                          active ? 'azure-pill-active border-transparent' : 'ui-btn-secondary'
                        }`}
                      >
                        {pref}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* STEP 3: Doctor History — 1-Tap Clinical Chips (Conditions, Recurrent Pain, Post-Op, Allergies, Labs & Meds) */}
        {step === 3 && (
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold mb-2">
                {isUrdu ? 'موجودہ یا پرانی بیماریاں منتخب کریں' : 'Major Conditions (Tap all that apply)'}
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {CHRONIC_OPTIONS.map((opt) => {
                  const active = chronicConditions.includes(opt.id);
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => toggleCondition(opt.id)}
                      className={`min-h-[42px] rounded-xl border px-3 text-xs font-medium text-start flex items-center justify-between gap-2 ${
                        active
                          ? 'border-[var(--accent)] bg-[var(--accent-soft)] font-semibold'
                          : 'border-[var(--border)] bg-[var(--surface-muted)]'
                      }`}
                    >
                      <span className="truncate">{isUrdu ? opt.ur : opt.en}</span>
                      {active && <Check className="h-3.5 w-3.5 text-[var(--accent)] shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Recurrent Body Pain & Seasonal Patterns */}
            <div>
              <label className="block text-xs font-semibold mb-2">
                {isUrdu ? 'بار بار ہونے والا درد یا موسمی تکلیف (اختیاری)' : 'Recurring Body Pain / Seasonal Flares (1-Tap)'}
              </label>
              <div className="flex flex-wrap gap-1.5">
                {RECURRENT_PAIN_CHIPS.map((rp) => {
                  const active = recurrentPainIds.includes(rp.id);
                  return (
                    <button
                      key={rp.id}
                      type="button"
                      onClick={() => toggleChipItem(setRecurrentPainIds, rp.id)}
                      className={`min-h-[36px] px-3 rounded-full border text-xs font-medium inline-flex items-center gap-1.5 ${
                        active
                          ? 'azure-pill-active border-transparent font-semibold'
                          : 'ui-btn-secondary'
                      }`}
                    >
                      {active && <Check className="h-3 w-3" />}
                      {isUrdu ? rp.ur : rp.en}
                    </button>
                  );
                })}
              </div>
            </div>

            {sex === 'F' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <label className="flex items-center gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-4 py-3 text-xs font-medium cursor-pointer min-h-[46px]">
                  <input
                    type="checkbox"
                    checked={isPregnantOrLactating}
                    onChange={(e) => setIsPregnantOrLactating(e.target.checked)}
                    className="h-4 w-4 accent-[#4A2B7A]"
                  />
                  <span>
                    {isUrdu
                      ? 'حمل یا دودھ پلانے کی حالت'
                      : 'Currently pregnant or breastfeeding'}
                  </span>
                </label>

                <label className="flex items-center gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-4 py-3 text-xs font-medium cursor-pointer min-h-[46px]">
                  <input
                    type="checkbox"
                    checked={isMenstruating}
                    onChange={(e) => setIsMenstruating(e.target.checked)}
                    className="h-4 w-4 accent-[#4A2B7A]"
                  />
                  <span>
                    {isUrdu
                      ? 'اس وقت ماہواری (پیریڈز) جاری ہیں'
                      : 'Currently menstruating (on period)'}
                  </span>
                </label>
              </div>
            )}

            {/* Post-Op Structured Category + Healing Window */}
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)] p-3.5 space-y-3">
              <label className="flex items-center gap-3 text-xs font-semibold cursor-pointer min-h-[32px]">
                <input
                  type="checkbox"
                  checked={recentSurgery}
                  onChange={(e) => setRecentSurgery(e.target.checked)}
                  className="h-4 w-4 accent-[#4A2B7A]"
                />
                <span>
                  {isUrdu
                    ? 'حالیہ آپریشن / سرجری یا ٹانکے'
                    : 'Recent operation / surgery or stitches'}
                </span>
              </label>
              {recentSurgery && (
                <div className="space-y-2.5 pt-1">
                  <div className="flex flex-wrap gap-1.5">
                    {SURGERY_CATEGORIES.map((sc) => (
                      <button
                        key={sc.en}
                        type="button"
                        onClick={() => setSurgeryCategory(surgeryCategory === sc.en ? '' : sc.en)}
                        className={`min-h-[34px] px-3 rounded-full border text-xs font-medium ${
                          surgeryCategory === sc.en ? 'azure-pill-active border-transparent font-semibold' : 'ui-btn-secondary'
                        }`}
                      >
                        {isUrdu ? sc.ur : sc.en}
                      </button>
                    ))}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] font-semibold text-[var(--muted)] mr-1">
                      {isUrdu ? 'مدت:' : 'Healing window:'}
                    </span>
                    {SURGERY_WEEKS_OPTIONS.map((sw) => (
                      <button
                        key={sw.id}
                        type="button"
                        onClick={() => setSurgeryWeeksAgo(surgeryWeeksAgo === sw.id ? '' : sw.id)}
                        className={`min-h-[32px] px-2.5 rounded-full border text-[11px] font-medium ${
                          surgeryWeeksAgo === sw.id ? 'azure-pill-active border-transparent font-semibold' : 'ui-btn-secondary'
                        }`}
                      >
                        {isUrdu ? sw.ur : sw.en}
                      </button>
                    ))}
                  </div>
                  <input
                    type="text"
                    maxLength={100}
                    value={surgeryNote}
                    onChange={(e) => setSurgeryNote(e.target.value)}
                    placeholder={isUrdu ? 'اضافی تفصیل (اختیاری)' : 'Optional extra note'}
                    className="w-full min-h-[40px] ui-input px-3 text-xs"
                  />
                </div>
              )}
            </div>

            {/* 1-Tap Allergies */}
            <div className="space-y-2">
              <label className="block text-xs font-semibold">
                {isUrdu ? 'معلوم الرجی (ایک کلک میں منتخب کریں)' : 'Known Allergies (1-Tap Chips)'}
              </label>
              <div className="flex flex-wrap gap-1.5">
                {ALLERGY_CHIPS.map((al) => {
                  const active = selectedAllergyChips.includes(al.en);
                  return (
                    <button
                      key={al.en}
                      type="button"
                      onClick={() => toggleChipItem(setSelectedAllergyChips, al.en)}
                      className={`min-h-[34px] px-3 rounded-full border text-xs font-medium inline-flex items-center gap-1 ${
                        active ? 'azure-pill-active border-transparent font-semibold' : 'ui-btn-secondary'
                      }`}
                    >
                      {active && <Check className="h-3 w-3" />}
                      {isUrdu ? al.ur : al.en}
                    </button>
                  );
                })}
              </div>
              <input
                type="text"
                maxLength={120}
                value={allergiesText}
                onChange={(e) => setAllergiesText(e.target.value)}
                placeholder={isUrdu ? 'دیگر الرجی اگر فہرست میں نہ ہو (اختیاری)' : 'Other allergy not listed (optional)'}
                className="w-full min-h-[40px] ui-input px-3 text-xs"
              />
            </div>

            {/* 1-Tap Prior Lab Findings */}
            <div className="space-y-2">
              <label className="block text-xs font-semibold">
                {isUrdu ? 'پچھلی لیب رپورٹس کے اہم نتائج (اختیاری)' : 'Previous Lab Findings (1-Tap Select)'}
              </label>
              <div className="flex flex-wrap gap-1.5">
                {PRIOR_LAB_FLAG_CHIPS.map((lf) => {
                  const active = priorLabFlags.includes(lf.en);
                  return (
                    <button
                      key={lf.en}
                      type="button"
                      onClick={() => toggleChipItem(setPriorLabFlags, lf.en)}
                      className={`min-h-[34px] px-3 rounded-full border text-xs font-medium inline-flex items-center gap-1 ${
                        active ? 'azure-pill-active border-transparent font-semibold' : 'ui-btn-secondary'
                      }`}
                    >
                      {active && <Check className="h-3 w-3" />}
                      {isUrdu ? lf.ur : lf.en}
                    </button>
                  );
                })}
              </div>
              <input
                type="text"
                maxLength={160}
                value={priorLabNotes}
                onChange={(e) => setPriorLabNotes(e.target.value)}
                placeholder={isUrdu ? 'مزید لیب ویلیو جیسے Hb 11.2 (اختیاری)' : 'Optional value note (e.g. Hb 11.2, Vit D 14)'}
                className="w-full min-h-[40px] ui-input px-3 text-xs"
              />
            </div>

            {/* 1-Tap Daily Medications + ICE */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-2">
                <label className="block text-xs font-semibold">
                  {isUrdu ? 'روزانہ کی دوائیں (اقسام منتخب کریں)' : 'Daily Doctor-Prescribed Medicines'}
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {DAILY_MED_CLASS_CHIPS.map((mc) => {
                    const active = dailyMedClasses.includes(mc.en);
                    return (
                      <button
                        key={mc.en}
                        type="button"
                        onClick={() => toggleChipItem(setDailyMedClasses, mc.en)}
                        className={`min-h-[32px] px-2.5 rounded-full border text-[11px] font-medium inline-flex items-center gap-1 ${
                          active ? 'azure-pill-active border-transparent font-semibold' : 'ui-btn-secondary'
                        }`}
                      >
                        {active && <Check className="h-3 w-3" />}
                        {isUrdu ? mc.ur : mc.en}
                      </button>
                    );
                  })}
                </div>
                <input
                  type="text"
                  maxLength={120}
                  value={dailyMedicinesNote}
                  onChange={(e) => setDailyMedicinesNote(e.target.value)}
                  placeholder={isUrdu ? 'دوا کا نام (اختیاری)' : 'Optional medicine name'}
                  className="w-full min-h-[40px] ui-input px-3 text-xs"
                />
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-semibold">
                  {isUrdu ? 'ہنگامی رابطہ (ICE نام / نمبر)' : 'Emergency Contact (ICE Name / Phone)'}
                </label>
                <input
                  type="text"
                  maxLength={60}
                  value={emergencyContact}
                  onChange={(e) => setEmergencyContact(e.target.value)}
                  placeholder={isUrdu ? 'مثلاً بھائی طارق — 1122' : 'e.g. Tariq (Brother) — Rescue 1122'}
                  className="w-full min-h-[44px] ui-input px-3.5 text-sm"
                />
              </div>
            </div>
          </div>
        )}

        {/* STEP 4: Interactive Offline Location Pin Map & Everyday Places */}
        {step === 4 && (
          <div className="space-y-4">
            <div className="space-y-1">
              <h3 className="font-display text-xl font-medium flex items-center gap-2">
                <MapPin className="h-4 w-4 text-[var(--accent)]" />
                {isUrdu
                  ? 'روزمرہ مقامات محفوظ کریں (بغیر انٹرنیٹ ہسپتال کے لیے)'
                  : 'Pin Everyday Places (Offline Nearest Hospitals)'}
              </h3>
              <p className="text-xs text-[var(--muted)]">
                {isUrdu
                  ? 'گھر، دفتر یا یونیورسٹی کی جگہ تلاش کریں یا نقشے پر پن لگائیں۔ ایمرجنسی میں بغیر انٹرنیٹ قریبی سرکاری و نجی ہسپتال نظر آئیں گے۔'
                  : 'Search or drop a pin for Home, Work, or Campus. Even offline in an emergency, Tibb ranks the closest verified hospitals.'}
              </p>
            </div>

            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)]/60 p-4 space-y-4">
              <OfflineLocationPinMap
                lang={isUrdu ? 'ur' : 'en'}
                selectedDistrict={mapDistrict}
                selectedCoords={placeCoords ?? undefined}
                compact={true}
                showHospitalPreview={true}
                onSelectPlace={({ district, areaLabel, lat, lng }) => {
                  setMapDistrict(district);
                  setPlaceLandmark(areaLabel);
                  setPlaceCoords({ lat, lng });
                }}
              />

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end pt-2 border-t border-[var(--border)]">
                <div className="sm:col-span-3">
                  <label className="block text-xs font-semibold mb-1">
                    {isUrdu ? 'جگہ کا نام' : 'Label'}
                  </label>
                  <input
                    type="text"
                    maxLength={28}
                    value={placeLabel}
                    onChange={(e) => setPlaceLabel(e.target.value)}
                    placeholder="Home / Work"
                    className="w-full min-h-[42px] ui-input px-3 text-xs"
                  />
                </div>
                <div className="sm:col-span-3">
                  <label className="block text-xs font-semibold mb-1">
                    {isUrdu ? 'شہر / ضلع' : 'City / District'}
                  </label>
                  <input
                    type="text"
                    maxLength={48}
                    value={mapDistrict}
                    onChange={(e) => setMapDistrict(e.target.value)}
                    placeholder="Islamabad"
                    className="w-full min-h-[42px] ui-input px-3 text-xs"
                  />
                </div>
                <div className="sm:col-span-3">
                  <label className="block text-xs font-semibold mb-1">
                    {isUrdu ? 'علاقہ / نشانی' : 'Sector / Landmark'}
                  </label>
                  <input
                    type="text"
                    maxLength={80}
                    value={placeLandmark}
                    onChange={(e) => setPlaceLandmark(e.target.value)}
                    placeholder="Street 4 / Main Road"
                    className="w-full min-h-[42px] ui-input px-3 text-xs"
                  />
                </div>
                <div className="sm:col-span-3">
                  <button
                    type="button"
                    onClick={handleAddPlace}
                    className="w-full min-h-[42px] px-3 rounded-xl azure-pill-active text-xs font-semibold inline-flex items-center justify-center gap-1.5 tactile-press"
                  >
                    <Plus className="h-3.5 w-3.5" /> {isUrdu ? 'مقام محفوظ کریں' : 'Save Place'}
                  </button>
                </div>
              </div>
            </div>

            {frequentPlaces.length > 0 && (
              <div className="space-y-2">
                {frequentPlaces.map((pl) => (
                  <div
                    key={pl.id}
                    className="flex items-center justify-between rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)] px-4 py-2.5 text-xs"
                  >
                    <div className="min-w-0 truncate">
                      <span className="font-semibold">{pl.label}</span>
                      <span className="text-[var(--muted)]">
                        {' '}· {pl.areaOrLandmark}, {pl.district}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setFrequentPlaces((prev) => prev.filter((x) => x.id !== pl.id))}
                      aria-label="Remove place"
                      className="text-[#D92D45] p-1.5 shrink-0"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="rounded-xl bg-[var(--accent-soft)] border border-[var(--accent)]/30 p-3.5 text-xs flex items-start gap-2.5">
              <ShieldCheck className="h-4 w-4 text-[var(--accent)] shrink-0 mt-0.5" />
              <p className={isUrdu ? 'font-urdu urdu-safe text-sm' : ''}>
                {isUrdu
                  ? 'اس فرد کی تمام چیٹس، وزن، محفوظ مقامات اور رپورٹس صرف آپ کے فون میں انکرپٹڈ محفوظ رہتی ہیں۔'
                  : 'All chat threads, weight history, pinned places, and reports remain encrypted inside this device vault.'}
              </p>
            </div>
          </div>
        )}

        {/* Footer Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[var(--border)]">
          <div className="flex flex-wrap items-center gap-2">
            {step > 1 ? (
              <button
                type="button"
                onClick={() => setStep((prev) => (prev === 4 ? 3 : prev === 3 ? 2 : 1))}
                className="min-h-[44px] px-4 rounded-full ui-btn-secondary text-xs font-medium inline-flex items-center gap-1.5"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> {isUrdu ? 'پیچھے' : 'Back'}
              </button>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-xs text-[var(--muted)]">
                <HeartHandshake className="h-4 w-4 text-[var(--accent)]" />{' '}
                {isUrdu ? 'مکمل پرائیویسی' : 'Encrypted Profile'}
              </span>
            )}
            {initialProfile && onDelete && (
              <DeleteProfileInlineButton
                isUrdu={isUrdu}
                onConfirm={async () => {
                  await onDelete(initialProfile.id);
                  onClose();
                }}
              />
            )}
          </div>

          <div className="flex items-center gap-2.5">
            {step < 4 ? (
              <button
                type="button"
                onClick={() => setStep((prev) => (prev === 1 ? 2 : prev === 2 ? 3 : 4))}
                className="min-h-[44px] px-6 rounded-full azure-pill-active text-xs font-semibold inline-flex items-center gap-1.5 tactile-press"
              >
                {isUrdu ? 'اگلا مرحلہ' : 'Next'} <ArrowRight className="h-3.5 w-3.5" />
              </button>
            ) : (
              <button
                type="button"
                disabled={saving}
                onClick={handleSave}
                className="min-h-[46px] px-7 rounded-full azure-pill-active text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-60 tactile-press"
              >
                <Check className="h-4 w-4" />{' '}
                {saving
                  ? isUrdu
                    ? 'محفوظ ہو رہا ہے...'
                    : 'Saving...'
                  : isUrdu
                    ? 'محفوظ کریں اور شروع کریں'
                    : 'Complete Intake & Enter Hub'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

const DeleteProfileInlineButton: React.FC<{ isUrdu: boolean; onConfirm: () => Promise<void> }> = ({
  isUrdu,
  onConfirm,
}) => {
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);

  if (!confirming) {
    return (
      <button
        type="button"
        onClick={() => setConfirming(true)}
        className="min-h-[40px] px-3.5 rounded-full border border-[#D92D45]/40 text-[#D92D45] hover:bg-[#D92D45]/10 text-xs font-medium inline-flex items-center gap-1.5"
      >
        <Trash2 className="h-3.5 w-3.5" /> {isUrdu ? 'پروفائل حذف کریں' : 'Delete Profile'}
      </button>
    );
  }
  return (
    <div className="inline-flex items-center gap-1.5 rounded-full border border-[#D92D45]/50 bg-[#D92D45]/10 px-2.5 py-1">
      <button
        type="button"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          try {
            await onConfirm();
          } finally {
            setBusy(false);
          }
        }}
        className="min-h-[32px] px-3 rounded-full bg-[#D92D45] text-white text-xs font-semibold"
      >
        {busy ? '...' : isUrdu ? 'حذف کریں' : 'Confirm Delete'}
      </button>
      <button
        type="button"
        onClick={() => setConfirming(false)}
        className="min-h-[32px] px-2 text-xs text-[var(--muted)]"
      >
        {isUrdu ? 'منسوخ' : 'Cancel'}
      </button>
    </div>
  );
};
