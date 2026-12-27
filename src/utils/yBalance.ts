import { AthleteData, YBalanceAssessmentData, YBalanceMetrics } from '../types/fitness';

/**
 * Extracts YBalanceAssessmentData from AthleteData fields seamlessly.
 */
export function extractYBalanceFromAthlete(athlete: AthleteData): YBalanceAssessmentData {
  return {
    athleteId: athlete.id,
    date: athlete.date,
    limbLengthRightCm: athlete.limbLengthRight || 90,
    limbLengthLeftCm: athlete.limbLengthLeft || 90,
    anteriorRightCm: athlete.anteriorRight || 0,
    anteriorLeftCm: athlete.anteriorLeft || 0,
    posteromedialRightCm: athlete.posteromedialRight || 0,
    posteromedialLeftCm: athlete.posteromedialLeft || 0,
    posterolateralRightCm: athlete.posterolateralRight || 0,
    posterolateralLeftCm: athlete.posterolateralLeft || 0,
  };
}

/**
 * Exact Y-Balance Test (Lower Quarter) biomechanics calculation:
 * Composite Score (%) = ((Anterior + Posteromedial + Posterolateral) / (3 * Limb Length)) * 100
 * Risk Cutoffs:
 * - Anterior reach asymmetry >= 4 cm -> risk
 * - Composite reach score < 89% -> risk
 * - Composite reach score < 94% -> warning (caution for high-demand athletes)
 */
export function calculateYBalanceMetrics(data: YBalanceAssessmentData): YBalanceMetrics {
  const lenR = data.limbLengthRightCm > 0 ? data.limbLengthRightCm : 90;
  const lenL = data.limbLengthLeftCm > 0 ? data.limbLengthLeftCm : 90;

  const compositeRightPct = Number(
    (((data.anteriorRightCm + data.posteromedialRightCm + data.posterolateralRightCm) / (3 * lenR)) * 100).toFixed(1)
  );
  const compositeLeftPct = Number(
    (((data.anteriorLeftCm + data.posteromedialLeftCm + data.posterolateralLeftCm) / (3 * lenL)) * 100).toFixed(1)
  );
  const averageCompositePct = Number(((compositeRightPct + compositeLeftPct) / 2).toFixed(1));

  const anteriorAsymmetryCm = Number(Math.abs(data.anteriorRightCm - data.anteriorLeftCm).toFixed(1));
  const posteromedialAsymmetryCm = Number(Math.abs(data.posteromedialRightCm - data.posteromedialLeftCm).toFixed(1));
  const posterolateralAsymmetryCm = Number(Math.abs(data.posterolateralRightCm - data.posterolateralLeftCm).toFixed(1));
  const compositeAsymmetryPct = Number(Math.abs(compositeRightPct - compositeLeftPct).toFixed(1));

  const flags: string[] = [];
  if (anteriorAsymmetryCm >= 4) {
    flags.push(`اختلاف دسترسی قدامی ${anteriorAsymmetryCm} سانتی‌متر (≥ ۴ سانتی‌متر — پرخطر)`);
  }
  if (posteromedialAsymmetryCm >= 6) {
    flags.push(`اختلاف خلفی-داخلی ${posteromedialAsymmetryCm} سانتی‌متر`);
  }
  if (posterolateralAsymmetryCm >= 6) {
    flags.push(`اختلاف خلفی-خارجی ${posterolateralAsymmetryCm} سانتی‌متر`);
  }

  const minComposite = Math.min(compositeRightPct, compositeLeftPct);
  if (minComposite < 89) {
    flags.push(`امتیاز ترکیبی کمتر از ۸۹٪ (${minComposite}%) — افزایش ریسک آسیب اندام تحتانی`);
  } else if (minComposite < 94) {
    flags.push(`امتیاز ترکیبی کمتر از ۹۴٪ (${minComposite}%) — نیازمند احتیاط در تمرینات پرفشار`);
  }

  let status: YBalanceMetrics['status'] = 'optimal';
  let statusLabelFa = 'مطلوب و متقارن';

  if (anteriorAsymmetryCm >= 4 || minComposite < 89) {
    status = 'risk';
    statusLabelFa = 'در معرض ریسک آسیب';
  } else if (minComposite < 94 || compositeAsymmetryPct >= 4) {
    status = 'warning';
    statusLabelFa = 'نیازمند احتیاط و تمرین اصلاحی';
  }

  return {
    compositeRightPct,
    compositeLeftPct,
    averageCompositePct,
    anteriorAsymmetryCm,
    posteromedialAsymmetryCm,
    posterolateralAsymmetryCm,
    compositeAsymmetryPct,
    status,
    statusLabelFa,
    flags,
  };
}
