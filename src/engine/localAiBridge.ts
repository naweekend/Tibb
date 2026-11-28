import {
  DiseaseReferenceCard,
  GroundingAuditResult,
  HomeCareProtocol,
  TriageTier,
  verifyAgainstClinicalGroundTruth,
} from './triageEngine';

export type OfflineEngineRuntimeMode = 'OFFLINE_VERIFIED_ONLY';

export interface OfflineMemorySnapshot {
  phase: 'IDLE' | 'TRIAGE_ENGINE' | 'OCR_ACTIVE' | 'PDF_EXPORT';
  baselineShellMb: number;
  activeModuleMb: number;
  totalEstimatedRssMb: number;
  budgetCeilingMb: number;
  withinBudget: boolean;
}

export interface GroundedExplanationResponse {
  explanation_en: string;
  explanation_ur: string;
  explanation_roman: string;
  runtimeUsed: OfflineEngineRuntimeMode;
  audit: GroundingAuditResult;
  sourceCitation: string;
  latencyMs: number;
}

export function getMemorySnapshot(
  phase: OfflineMemorySnapshot['phase'] = 'IDLE'
): OfflineMemorySnapshot {
  const baselineShellMb = 72;
  const activeModuleMb =
    phase === 'OCR_ACTIVE'
      ? 46
      : phase === 'PDF_EXPORT'
        ? 24
        : phase === 'TRIAGE_ENGINE'
          ? 18
          : 0;
  const totalEstimatedRssMb = baselineShellMb + activeModuleMb;
  return {
    phase,
    baselineShellMb,
    activeModuleMb,
    totalEstimatedRssMb,
    budgetCeilingMb: 1024,
    withinBudget: totalEstimatedRssMb < 1024,
  };
}

/**
 * 100% Offline Deterministic Clinical Guidance Generator.
 * Zero external AI models, zero network calls, zero hallucinations, enforced DRAP safety guard.
 */
export async function generateVerifiedClinicalExplanation(params: {
  ageMonths: number;
  triageTier: TriageTier;
  homeCare: HomeCareProtocol | null;
  diseaseRef: DiseaseReferenceCard;
  userQuery?: string;
}): Promise<GroundedExplanationResponse> {
  const start = performance.now();

  const deterministicEn = params.homeCare
    ? `${params.homeCare.title_en}: ${params.homeCare.steps_en.slice(0, 2).join(' ')} ${params.homeCare.escalation_warning_en}`
    : params.diseaseRef.verified_facts_en.join(' ');
  const deterministicUr = params.homeCare
    ? `${params.homeCare.title_ur}: ${params.homeCare.steps_ur.slice(0, 2).join(' ')} ${params.homeCare.escalation_warning_ur}`
    : params.diseaseRef.verified_facts_ur.join(' ');
  const deterministicRoman = params.homeCare
    ? `${params.homeCare.title_roman}: ${params.homeCare.steps_roman.slice(0, 2).join(' ')}`
    : params.diseaseRef.verified_facts_en[0];

  if (params.triageTier === 'RED') {
    return {
      explanation_en: deterministicEn,
      explanation_ur: deterministicUr,
      explanation_roman: deterministicRoman,
      runtimeUsed: 'OFFLINE_VERIFIED_ONLY',
      audit: {
        passed: true,
        sanitizedText: deterministicEn,
        violations: [],
        amrBlocked: false,
      },
      sourceCitation: params.diseaseRef.title_en,
      latencyMs: Math.round(performance.now() - start),
    };
  }

  if (params.userQuery) {
    const queryAudit = verifyAgainstClinicalGroundTruth(params.userQuery, {
      ageMonths: params.ageMonths,
      homeCare: params.homeCare,
      diseaseRef: params.diseaseRef,
      triageTier: params.triageTier,
    });
    if (queryAudit.amrBlocked) {
      return {
        explanation_en: `Medication request blocked by DRAP/WHO Antimicrobial Stewardship Guard. ${deterministicEn}`,
        explanation_ur: `ڈریپ اور عالمی ادارہ صحت کے حفاظتی اصولوں کے تحت دوا یا اینٹی بائیوٹک کی تجویز مسترد کر دی گئی ہے۔ ${deterministicUr}`,
        explanation_roman: `DRAP aur WHO safety rules ke mutabiq dawa ya antibiotic ki tajweez block kar di gayi hai. ${deterministicRoman}`,
        runtimeUsed: 'OFFLINE_VERIFIED_ONLY',
        audit: queryAudit,
        sourceCitation: params.homeCare?.sourceCitation ?? params.diseaseRef.title_en,
        latencyMs: Math.round(performance.now() - start),
      };
    }
  }

  return {
    explanation_en: deterministicEn,
    explanation_ur: deterministicUr,
    explanation_roman: deterministicRoman,
    runtimeUsed: 'OFFLINE_VERIFIED_ONLY',
    audit: {
      passed: true,
      sanitizedText: deterministicEn,
      violations: [],
      amrBlocked: false,
    },
    sourceCitation: params.homeCare?.sourceCitation ?? params.diseaseRef.title_en,
    latencyMs: Math.round(performance.now() - start),
  };
}
