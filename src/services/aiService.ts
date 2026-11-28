import drapBlocklist from '../data/drap_blocklist.json';
import whoHomeCare from '../data/who_home_care.json';
import { AppLocale } from '../data/trilingual';
import { matchFreeTextSymptomOffline } from '../engine/offlineMedicalEngine';
import {
  EmergencyCategory,
  EmergencyFirstAidProtocol,
  HomeCareProtocol,
  TriageTier,
  detectEmergencyFromText,
  evaluateStayHomeVsHospital,
  getEmergencyFirstAid,
  sanitizePlainText,
} from '../engine/triageEngine';
import type { ExtendedPatientProfile, StayHomeGuidance } from '../types/clinical';

export interface MultimodalChatRequest {
  person: ExtendedPatientProfile;
  message: string;
  locale: AppLocale;
  history: Array<{ role: 'user' | 'agent'; text: string }>;
  images?: Array<{ mimeType: 'image/jpeg' | 'image/png' | 'image/webp'; base64: string }>;
  latestVitalsSummary?: string;
}

export interface MultimodalChatResponse {
  status: 'EMERGENCY_RED' | 'NEEDS_CLARIFICATION' | 'COMPLETE';
  triageTier: TriageTier;
  reply_en: string;
  reply_ur: string;
  reply_roman?: string;
  emergencyCategory?: EmergencyCategory | null;
  firstAid?: EmergencyFirstAidProtocol | null;
  stayHomeGuidance?: StayHomeGuidance | null;
  matchedHomeCare?: HomeCareProtocol | null;
  suggestCalmPacer: boolean;
  suggestFarHospitalMode: boolean;
  quickReplies: Array<{ label_en: string; label_ur: string }>;
  engineUsed: string;
  amrBlocked: boolean;
}

const ANXIETY_REGEX = /(anxious|panic|scared|stressed|overwhelmed|ghabrahat|dar|pareshaan|گھبراہٹ|پریشان|خوف)/i;
const FAR_HOSPITAL_REGEX = /(far away|no transport|delayed|hours away|ambulance late|hospital far|door hai|ہسپتال دور)/i;

function checkDrapSafetyBlock(text: string): boolean {
  const lower = text.toLowerCase();
  const terms = [
    ...drapBlocklist.antibiotics_generic,
    ...drapBlocklist.pakistan_brand_names,
    ...drapBlocklist.restricted_rx_classes,
  ];
  return terms.some((term) => {
    const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`\\b${escaped}\\b`, 'i').test(lower);
  });
}

/**
 * 100% Offline Rule-Based Clinical Assistant Service.
 * Zero external API calls, zero internet dependency.
 */
export async function sendMultimodalClinicalChat(
  req: MultimodalChatRequest
): Promise<MultimodalChatResponse> {
  const cleanMsg = sanitizePlainText(req.message);
  const emergencyHit = detectEmergencyFromText(cleanMsg);
  const suggestCalmPacer = ANXIETY_REGEX.test(cleanMsg);
  const suggestFarHospitalMode = FAR_HOSPITAL_REGEX.test(cleanMsg);

  // 1. Immediate Emergency Check FIRST
  if (emergencyHit.isEmergency && emergencyHit.category) {
    const firstAid = getEmergencyFirstAid(emergencyHit.category);
    return {
      status: 'EMERGENCY_RED',
      triageTier: 'RED',
      reply_en: `${emergencyHit.reason_en}. Call 1122 / 115 immediately and follow the verified stabilization steps below.`,
      reply_ur: `${emergencyHit.reason_ur}۔ فوری 1122 پر کال کریں اور نیچے دی گئی مستند ابتدائی طبی امداد پر عمل کریں۔`,
      emergencyCategory: emergencyHit.category,
      firstAid,
      stayHomeGuidance: {
        verdict: 'EMERGENCY_1122',
        title_en: 'Immediate Emergency Hospital Transfer Required',
        title_ur: 'فوری ایمرجنسی ہسپتال منتقل کرنا ضروری ہے',
        explanation_en: 'Emergency danger signs detected locally. Do not wait at home.',
        explanation_ur: 'خطرے کی علامات کی نشاندہی ہوئی ہے۔ گھر پر انتظار نہ کریں۔',
        actionSteps_en: firstAid.do_now_en,
        actionSteps_ur: firstAid.do_now_ur,
        disclaimer_en: 'Offline emergency first aid supports immediate stabilization while calling rescue services.',
        disclaimer_ur: 'طبی امداد آنے تک فوری تحفظ کے لیے آف لائن رہنمائی۔',
      },
      suggestCalmPacer: false,
      suggestFarHospitalMode: true,
      quickReplies: [],
      engineUsed: 'OFFLINE_WHO_EMERGENCY_RULES',
      amrBlocked: false,
    };
  }

  // 2. Antibiotic / Unsafe Rx Guard (DRAP Stewardship)
  if (checkDrapSafetyBlock(cleanMsg)) {
    return {
      status: 'COMPLETE',
      triageTier: 'AMBER',
      reply_en:
        'For your safety, Tibb never recommends antibiotics, steroids, or prescription medicines. A licensed doctor must examine the patient before prescribing medication.',
      reply_ur:
        'آپ کی حفاظت کے لیے طب کبھی اینٹی بائیوٹک یا ڈاکٹر کے نسخے والی ادویات تجویز نہیں کرتا۔ دوا کے لیے مستند ڈاکٹر سے معائنہ ضروری ہے۔',
      suggestCalmPacer,
      suggestFarHospitalMode,
      quickReplies: [
        { label_en: 'Open Structured Symptom Selector', label_ur: 'تفصیلی علامات چیکر کھولیں' },
        { label_en: 'High fever > 48 hours', label_ur: '48 گھنٹے سے زائد بخار' },
      ],
      engineUsed: 'OFFLINE_DRAP_SAFETY_GUARD',
      amrBlocked: true,
    };
  }

  // 3. Offline BP / Sugar threshold parsing from user message
  const bpMatch = cleanMsg.match(/\b(\d{2,3})\s*\/\s*(\d{2,3})\b/);
  const sugarMatch = cleanMsg.match(/\b(?:sugar|glucose|شوگر)[^\d]{0,12}(\d{2,3})\b/i);
  if (bpMatch || sugarMatch || /(high bp|low bp|blood pressure|بلڈ پریشر|شوگر)/i.test(cleanMsg)) {
    const bpSys = bpMatch ? Number(bpMatch[1]) : /(high bp|بلڈ پریشر زیادہ)/i.test(cleanMsg) ? 165 : undefined;
    const bpDia = bpMatch ? Number(bpMatch[2]) : bpSys ? 100 : undefined;
    const sugarVal = sugarMatch ? Number(sugarMatch[1]) : undefined;
    const stayEval = evaluateStayHomeVsHospital({
      bpSystolic: bpSys,
      bpDiastolic: bpDia,
      bloodGlucoseMgDl: sugarVal,
      hasOrganWarningSigns: /(chest|vision|numb|headache|سردرد|سینے)/i.test(cleanMsg),
      hasShockSigns: /(faint|cold sweat|dizzy|بے ہوش)/i.test(cleanMsg),
      isConsciousAbleToSwallow: !/(drowsy|unconscious|بے ہوش|غنودگی)/i.test(cleanMsg),
    });
    const tier: TriageTier =
      stayEval.verdict === 'EMERGENCY_1122' ? 'RED' : stayEval.verdict === 'RECHECK_AND_CLINIC' ? 'AMBER' : 'GREEN';
    return {
      status: tier === 'RED' ? 'EMERGENCY_RED' : 'COMPLETE',
      triageTier: tier,
      reply_en: `${stayEval.title_en}. ${stayEval.explanation_en}`,
      reply_ur: `${stayEval.title_ur}۔ ${stayEval.explanation_ur}`,
      stayHomeGuidance: stayEval,
      suggestCalmPacer,
      suggestFarHospitalMode: tier === 'RED' || suggestFarHospitalMode,
      quickReplies: [
        { label_en: 'Log exact BP & Sugar in Vitals', label_ur: 'بلڈ پریشر و شوگر درج کریں' },
      ],
      engineUsed: 'OFFLINE_VITALS_STAY_HOME_RULES',
      amrBlocked: false,
    };
  }

  // 4. Offline Structured Condition Matcher
  const structuredMatch = matchFreeTextSymptomOffline(cleanMsg, req.person);
  if (structuredMatch && structuredMatch.matches.length > 0) {
    const top = structuredMatch.matches[0].condition;
    const safeStepsEn = top.safeHomeCare.applicable
      ? top.safeHomeCare.steps_en
      : [top.safeHomeCare.noteWhenNotApplicable_en ?? top.whenUrgentCare];
    const safeStepsUr = top.safeHomeCare.applicable
      ? top.safeHomeCare.steps_ur
      : [top.safeHomeCare.noteWhenNotApplicable_ur ?? top.whenUrgentCare];

    return {
      status: structuredMatch.tier === 'RED' ? 'EMERGENCY_RED' : 'COMPLETE',
      triageTier: structuredMatch.tier,
      reply_en: `These symptoms may be associated with ${top.name} (other conditions can also cause similar symptoms). ${top.shortDescription}`,
      reply_ur: `یہ علامات "${top.name_ur}" سے منسلک ہو سکتی ہیں (دیگر وجوہات بھی ممکن ہیں)۔ ${top.shortDescription_ur}`,
      stayHomeGuidance: {
        verdict: structuredMatch.tier === 'RED' ? 'EMERGENCY_1122' : top.safeHomeCare.applicable ? 'STAY_HOME' : 'RECHECK_AND_CLINIC',
        title_en: top.safeHomeCare.applicable ? `Safe Home Care · ${top.name}` : `Clinical Assessment Advised · ${top.name}`,
        title_ur: top.safeHomeCare.applicable ? `حفاظتی نگہداشت · ${top.name_ur}` : `ڈاکٹری معائنہ ضروری · ${top.name_ur}`,
        explanation_en: `${top.whenToConsultDoctor} Emergency signs: ${top.emergencyWarningSigns.slice(0, 2).join(', ')}.`,
        explanation_ur: `${top.whenUrgentCare}`,
        actionSteps_en: safeStepsEn,
        actionSteps_ur: safeStepsUr,
        disclaimer_en: structuredMatch.nonDiagnosticDisclaimer_en,
        disclaimer_ur: structuredMatch.nonDiagnosticDisclaimer_ur,
      },
      suggestCalmPacer,
      suggestFarHospitalMode,
      quickReplies: [
        { label_en: 'Open Structured Symptom Selector', label_ur: 'تفصیلی علامات فارم کھولیں' },
      ],
      engineUsed: 'OFFLINE_RULE_BASED_V2',
      amrBlocked: false,
    };
  }

  // 5. Calm Breathing Pacer if anxious/stressed
  if (suggestCalmPacer) {
    return {
      status: 'NEEDS_CLARIFICATION',
      triageTier: 'GREEN',
      reply_en:
        'You are safe to pause right here. Use the Cyclic Sighing pacer below (double inhale through nose, long slow exhale), then select your symptoms in the Structured Symptom Selector for tailored offline guidance.',
      reply_ur:
        'آپ پُرسکون رہیں۔ نیچے دیے گئے سانس لینے کے نظام کے ساتھ دو بار سانس اندر کھینچ کر آہستہ باہر نکالیں، پھر تفصیلی علامات فارم میں اپنی کیفیت منتخب کریں۔',
      suggestCalmPacer: true,
      suggestFarHospitalMode,
      quickReplies: [
        { label_en: 'Chest pain or dizzy', label_ur: 'سینے میں درد یا چکر آ رہے ہیں' },
        { label_en: 'Open Structured Symptom Selector', label_ur: 'تفصیلی علامات فارم کھولیں' },
      ],
      engineUsed: 'OFFLINE_CALM_PACER_RULES',
      amrBlocked: false,
    };
  }

  // 6. Clean Uncertain / Safe Offline Fallback
  const defaultCare = (whoHomeCare as HomeCareProtocol[])[0];
  return {
    status: 'NEEDS_CLARIFICATION',
    triageTier: 'GREEN',
    reply_en: `No clear offline rule matched "${cleanMsg.slice(0, 45)}" for ${req.person.name}. Open Guided Symptom Check to pick exact symptoms cleanly, or visit a doctor if unwell.`,
    reply_ur: `${req.person.name} کی تحریر کسی واضح آف لائن اصول سے نہیں ملی۔ درست رہنمائی کے لیے علامات چیکر استعمال کریں یا ڈاکٹر سے رجوع کریں۔`,
    matchedHomeCare: defaultCare,
    suggestCalmPacer,
    suggestFarHospitalMode,
    quickReplies: [
      { label_en: 'Fever or Chills', label_ur: 'بخار یا سردی' },
      { label_en: 'Headache', label_ur: 'سر درد' },
      { label_en: 'Stomach or Cramps', label_ur: 'پیٹ درد یا مروڑ' },
    ],
    engineUsed: 'OFFLINE_RULE_BASED_V2',
    amrBlocked: false,
  };
}
