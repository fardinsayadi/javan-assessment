import { FilesetResolver, NormalizedLandmark, PoseLandmarker } from '@mediapipe/tasks-vision';
import { PosturalAssessment, PostureSeverity } from '../types/fitness';
import { toPersianDigits } from '../lib/formatFa';

export type PostureScanView = 'sagittal' | 'anterior' | 'posterior';

export interface PosturePoint {
  x: number; // normalized 0..1
  y: number; // normalized 0..1
}

export interface SagittalHelperPoints {
  thoracic: PosturePoint; // ~35% along shoulder -> hip
  lumbar: PosturePoint;   // ~75% along shoulder -> hip
}

export interface PostureMetricFinding {
  id: string;
  label: string;
  valueText: string;
  severity: PostureSeverity;
  severityLabelFa: string;
  detail?: string;
}

export interface CanvasBadgeAnnotation {
  x: number; // normalized 0..1
  y: number; // normalized 0..1
  text: string;
  severity: PostureSeverity;
}

export interface PostureScanResult {
  view: PostureScanView;
  landmarks: NormalizedLandmark[];
  dominantSide?: 'left' | 'right';
  sagittalHelpers?: SagittalHelperPoints;
  sagittalSpineAnchors?: { shoulderIdx: number; hipIdx: number };
  metrics: PostureMetricFinding[];
  formPatch: Partial<PosturalAssessment>;
  connections: Array<[number, number]>;
  keyLandmarkIndices: number[];
  verticalGuideX: number; // normalized 0..1
  horizontalGuideYs: number[]; // normalized 0..1
  badges: CanvasBadgeAnnotation[];
}

// MediaPipe BlazePose 33-point landmark indices
export const POSE_IDX = {
  LEFT_EAR: 7,
  RIGHT_EAR: 8,
  LEFT_SHOULDER: 11,
  RIGHT_SHOULDER: 12,
  LEFT_HIP: 23,
  RIGHT_HIP: 24,
  LEFT_KNEE: 25,
  RIGHT_KNEE: 26,
  LEFT_ANKLE: 27,
  RIGHT_ANKLE: 28,
  LEFT_HEEL: 29,
  RIGHT_HEEL: 30,
  LEFT_FOOT_INDEX: 31,
  RIGHT_FOOT_INDEX: 32,
} as const;

const SEVERITY_LABEL_FA: Record<PostureSeverity, string> = {
  normal: 'طبیعی',
  mild: 'خفیف',
  moderate: 'متوسط',
  severe: 'شدید',
};

const WASM_ROOT = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm';
const MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task';

let landmarkerPromise: Promise<PoseLandmarker> | null = null;

/**
 * Lazily initializes MediaPipe PoseLandmarker (lite model) strictly on the client browser.
 * Tries GPU delegate first and gracefully falls back to CPU if WebGL/GPU is unavailable.
 */
export async function getPoseLandmarker(): Promise<PoseLandmarker> {
  if (!landmarkerPromise) {
    landmarkerPromise = (async () => {
      const vision = await FilesetResolver.forVisionTasks(WASM_ROOT);
      try {
        return await PoseLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: MODEL_URL,
            delegate: 'GPU',
          },
          runningMode: 'IMAGE',
          numPoses: 1,
          minPoseDetectionConfidence: 0.45,
          minPosePresenceConfidence: 0.45,
        });
      } catch {
        return await PoseLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: MODEL_URL,
            delegate: 'CPU',
          },
          runningMode: 'IMAGE',
          numPoses: 1,
          minPoseDetectionConfidence: 0.45,
          minPosePresenceConfidence: 0.45,
        });
      }
    })().catch(err => {
      landmarkerPromise = null;
      throw err;
    });
  }
  return landmarkerPromise;
}

/**
 * Classifies angular deviation (degrees) into 4 standard postural severities:
 * < 5° normal | 5–10° mild | 10–15° moderate | > 15° severe
 */
export function classifyAngleSeverity(deg: number): PostureSeverity {
  if (deg < 5) return 'normal';
  if (deg <= 10) return 'mild';
  if (deg <= 15) return 'moderate';
  return 'severe';
}

/**
 * Classifies trunk-normalized height/shift asymmetry (%) for shoulder/pelvis/scoliosis screening.
 */
export function classifyAsymmetryPct(pct: number): PostureSeverity {
  if (pct < 2.5) return 'normal';
  if (pct < 5.2) return 'mild';
  if (pct < 8.5) return 'moderate';
  return 'severe';
}

/**
 * Classifies sagittal spine curvature offset (% of torso length) for Kyphosis & Lordosis.
 */
export function classifySpineCurvePct(pct: number): PostureSeverity {
  if (pct < 4) return 'normal';
  if (pct < 8) return 'mild';
  if (pct < 13) return 'moderate';
  return 'severe';
}

/**
 * Classifies anterior foot rotation offset (% of shin length).
 */
export function classifyFootRotationPct(pct: number): PostureSeverity {
  if (pct < 10) return 'normal';
  if (pct < 18) return 'mild';
  if (pct < 26) return 'moderate';
  return 'severe';
}

/**
 * Computes angle (degrees) of vector (lower -> upper) relative to true vertical axis,
 * correcting for image aspect ratio (width / height).
 */
export function calculateVerticalDeviationDeg(
  upper: PosturePoint,
  lower: PosturePoint,
  aspectRatio: number
): number {
  const dx = Math.abs(upper.x - lower.x) * aspectRatio;
  const dy = Math.abs(lower.y - upper.y);
  if (dy < 1e-5) return 0;
  return Number(((Math.atan2(dx, dy) * 180) / Math.PI).toFixed(1));
}

/**
 * Computes interior angle (degrees, 0..180) at `vertex` formed by `a -> vertex -> c`,
 * correcting for image aspect ratio (width / height).
 */
export function calculateJointAngleDeg(
  a: PosturePoint,
  vertex: PosturePoint,
  c: PosturePoint,
  aspectRatio: number
): number {
  const v1x = (a.x - vertex.x) * aspectRatio;
  const v1y = a.y - vertex.y;
  const v2x = (c.x - vertex.x) * aspectRatio;
  const v2y = c.y - vertex.y;
  const mag1 = Math.hypot(v1x, v1y);
  const mag2 = Math.hypot(v2x, v2y);
  if (mag1 < 1e-5 || mag2 < 1e-5) return 180;
  const cos = Math.max(-1, Math.min(1, (v1x * v2x + v1y * v2y) / (mag1 * mag2)));
  return Number(((Math.acos(cos) * 180) / Math.PI).toFixed(1));
}

/**
 * Perpendicular distance from point P to segment A->B in aspect-ratio-corrected space,
 * returned as percentage of |A-B|.
 */
function perpendicularDeviationPct(
  p: PosturePoint,
  a: PosturePoint,
  b: PosturePoint,
  aspectRatio: number
): number {
  const ax = a.x * aspectRatio;
  const ay = a.y;
  const bx = b.x * aspectRatio;
  const by = b.y;
  const px = p.x * aspectRatio;
  const py = p.y;
  const len = Math.hypot(bx - ax, by - ay);
  if (len < 1e-5) return 0;
  const cross = Math.abs((bx - ax) * (ay - py) - (ax - px) * (by - ay));
  const dist = cross / len;
  return Number(((dist / len) * 100).toFixed(1));
}

/**
 * Creates default thoracic (35%) and lumbar (75%) helper points on the shoulder->hip line.
 */
export function createDefaultSagittalHelpers(
  landmarks: NormalizedLandmark[],
  side: 'left' | 'right'
): SagittalHelperPoints {
  const shoulder = landmarks[side === 'left' ? POSE_IDX.LEFT_SHOULDER : POSE_IDX.RIGHT_SHOULDER];
  const hip = landmarks[side === 'left' ? POSE_IDX.LEFT_HIP : POSE_IDX.RIGHT_HIP];
  return {
    thoracic: {
      x: shoulder.x + (hip.x - shoulder.x) * 0.35,
      y: shoulder.y + (hip.y - shoulder.y) * 0.35,
    },
    lumbar: {
      x: shoulder.x + (hip.x - shoulder.x) * 0.75,
      y: shoulder.y + (hip.y - shoulder.y) * 0.75,
    },
  };
}

/**
 * Pure biomechanical analysis for Sagittal (side) view:
 * Forward Head, Rounded Shoulders, Kyphosis (thoracic helper), Lordosis (lumbar helper).
 */
export function analyzeSagittalLandmarks(
  landmarks: NormalizedLandmark[],
  aspectRatio: number,
  customHelpers?: SagittalHelperPoints
): PostureScanResult {
  const leftScore =
    (landmarks[POSE_IDX.LEFT_EAR]?.visibility ?? 0) +
    (landmarks[POSE_IDX.LEFT_SHOULDER]?.visibility ?? 0) +
    (landmarks[POSE_IDX.LEFT_HIP]?.visibility ?? 0);
  const rightScore =
    (landmarks[POSE_IDX.RIGHT_EAR]?.visibility ?? 0) +
    (landmarks[POSE_IDX.RIGHT_SHOULDER]?.visibility ?? 0) +
    (landmarks[POSE_IDX.RIGHT_HIP]?.visibility ?? 0);

  const side: 'left' | 'right' = leftScore >= rightScore ? 'left' : 'right';

  const earIdx = side === 'left' ? POSE_IDX.LEFT_EAR : POSE_IDX.RIGHT_EAR;
  const shoulderIdx = side === 'left' ? POSE_IDX.LEFT_SHOULDER : POSE_IDX.RIGHT_SHOULDER;
  const hipIdx = side === 'left' ? POSE_IDX.LEFT_HIP : POSE_IDX.RIGHT_HIP;
  const kneeIdx = side === 'left' ? POSE_IDX.LEFT_KNEE : POSE_IDX.RIGHT_KNEE;
  const ankleIdx = side === 'left' ? POSE_IDX.LEFT_ANKLE : POSE_IDX.RIGHT_ANKLE;

  const ear = landmarks[earIdx];
  const shoulder = landmarks[shoulderIdx];
  const hip = landmarks[hipIdx];
  const ankle = landmarks[ankleIdx];

  const helpers = customHelpers || createDefaultSagittalHelpers(landmarks, side);

  const forwardHeadDeg = calculateVerticalDeviationDeg(ear, shoulder, aspectRatio);
  const forwardHeadSev = classifyAngleSeverity(forwardHeadDeg);

  const roundedShouldersDeg = calculateVerticalDeviationDeg(shoulder, hip, aspectRatio);
  const roundedShouldersSev = classifyAngleSeverity(roundedShouldersDeg);

  const kyphosisPct = perpendicularDeviationPct(helpers.thoracic, shoulder, hip, aspectRatio);
  const kyphosisSev = classifySpineCurvePct(kyphosisPct);

  const lordosisPct = perpendicularDeviationPct(helpers.lumbar, shoulder, hip, aspectRatio);
  const lordosisSev = classifySpineCurvePct(lordosisPct);

  const metrics: PostureMetricFinding[] = [
    {
      id: 'forwardHead',
      label: 'سر به جلو (Forward Head)',
      valueText: `${toPersianDigits(forwardHeadDeg)}°`,
      severity: forwardHeadSev,
      severityLabelFa: SEVERITY_LABEL_FA[forwardHeadSev],
      detail: 'زاویه گوش نسبت به محور عمودی شانه',
    },
    {
      id: 'roundedShoulders',
      label: 'شانه‌های گرد (Rounded Shoulders)',
      valueText: `${toPersianDigits(roundedShouldersDeg)}°`,
      severity: roundedShouldersSev,
      severityLabelFa: SEVERITY_LABEL_FA[roundedShouldersSev],
      detail: 'جلوآمدگی شانه نسبت به محور عمودی لگن',
    },
    {
      id: 'kyphosis',
      label: 'کایفوز / پشت‌گرد (Kyphosis)',
      valueText: `${toPersianDigits(kyphosisPct)}٪ تنه`,
      severity: kyphosisSev,
      severityLabelFa: SEVERITY_LABEL_FA[kyphosisSev],
      detail: 'انحراف نقطه قوس پشتی از محور شانه-لگن',
    },
    {
      id: 'lordosis',
      label: 'لوردوز / گودی کمر (Lordosis)',
      valueText: `${toPersianDigits(lordosisPct)}٪ تنه`,
      severity: lordosisSev,
      severityLabelFa: SEVERITY_LABEL_FA[lordosisSev],
      detail: 'انحراف نقطه گودی کمر از محور شانه-لگن',
    },
  ];

  return {
    view: 'sagittal',
    landmarks,
    dominantSide: side,
    sagittalHelpers: helpers,
    sagittalSpineAnchors: { shoulderIdx, hipIdx },
    metrics,
    formPatch: {
      forwardHead: forwardHeadSev,
      roundedShoulders: roundedShouldersSev,
      kyphosis: kyphosisSev,
      lordosis: lordosisSev,
    },
    connections: [
      [earIdx, shoulderIdx],
      [shoulderIdx, hipIdx],
      [hipIdx, kneeIdx],
      [kneeIdx, ankleIdx],
    ],
    keyLandmarkIndices: [earIdx, shoulderIdx, hipIdx, kneeIdx, ankleIdx],
    verticalGuideX: ankle?.x ?? hip.x,
    horizontalGuideYs: [shoulder.y, hip.y],
    badges: [
      {
        x: ear.x,
        y: Math.max(0.06, ear.y - 0.03),
        text: `سر: ${toPersianDigits(forwardHeadDeg)}°`,
        severity: forwardHeadSev,
      },
      {
        x: shoulder.x,
        y: shoulder.y,
        text: `شانه: ${toPersianDigits(roundedShouldersDeg)}°`,
        severity: roundedShouldersSev,
      },
      {
        x: helpers.thoracic.x,
        y: helpers.thoracic.y,
        text: `قوس پشت: ${toPersianDigits(kyphosisPct)}٪`,
        severity: kyphosisSev,
      },
      {
        x: helpers.lumbar.x,
        y: helpers.lumbar.y,
        text: `گودی کمر: ${toPersianDigits(lordosisPct)}٪`,
        severity: lordosisSev,
      },
    ],
  };
}

/**
 * Pure biomechanical analysis for Anterior (front) view:
 * Shoulder Height Asymmetry, Knee Alignment (Valgum/Varum), Foot Rotation (ankle 27/28 -> foot_index 31/32).
 * (Pelvic tilt is kept manual as clinical assessment; informational hip asymmetry is shown only in metrics.)
 */
export function analyzeAnteriorLandmarks(
  landmarks: NormalizedLandmark[],
  aspectRatio: number
): PostureScanResult {
  const lShoulder = landmarks[POSE_IDX.LEFT_SHOULDER];
  const rShoulder = landmarks[POSE_IDX.RIGHT_SHOULDER];
  const lHip = landmarks[POSE_IDX.LEFT_HIP];
  const rHip = landmarks[POSE_IDX.RIGHT_HIP];
  const lKnee = landmarks[POSE_IDX.LEFT_KNEE];
  const rKnee = landmarks[POSE_IDX.RIGHT_KNEE];
  const lAnkle = landmarks[POSE_IDX.LEFT_ANKLE];
  const rAnkle = landmarks[POSE_IDX.RIGHT_ANKLE];
  const lFoot = landmarks[POSE_IDX.LEFT_FOOT_INDEX];
  const rFoot = landmarks[POSE_IDX.RIGHT_FOOT_INDEX];

  const shoulderMidY = (lShoulder.y + rShoulder.y) / 2;
  const hipMidY = (lHip.y + rHip.y) / 2;
  const torsoLength = Math.max(0.05, Math.abs(hipMidY - shoulderMidY));

  // 1. Shoulder Height Asymmetry
  const shoulderDiffPct = Number(((Math.abs(lShoulder.y - rShoulder.y) / torsoLength) * 100).toFixed(1));
  const shoulderTiltDeg = Number(
    ((Math.atan2(Math.abs(lShoulder.y - rShoulder.y), Math.max(1e-5, Math.abs(lShoulder.x - rShoulder.x) * aspectRatio)) * 180) / Math.PI).toFixed(1)
  );
  const shoulderSev = classifyAsymmetryPct(shoulderDiffPct);

  // 2. Knee Alignment (Hip -> Knee -> Ankle)
  const rightKneeAngle = calculateJointAngleDeg(rHip, rKnee, rAnkle, aspectRatio);
  const leftKneeAngle = calculateJointAngleDeg(lHip, lKnee, lAnkle, aspectRatio);
  const rightKneeDev = Number(Math.abs(180 - rightKneeAngle).toFixed(1));
  const leftKneeDev = Number(Math.abs(180 - leftKneeAngle).toFixed(1));
  const maxKneeDev = Math.max(rightKneeDev, leftKneeDev);
  const kneeSev = classifyAngleSeverity(maxKneeDev);

  // 3. Foot Rotation (Ankle 27/28 -> Foot Index 31/32)
  const rightShinLen = Math.max(0.04, Math.hypot((rKnee.x - rAnkle.x) * aspectRatio, rKnee.y - rAnkle.y));
  const leftShinLen = Math.max(0.04, Math.hypot((lKnee.x - lAnkle.x) * aspectRatio, lKnee.y - lAnkle.y));
  const rightFootPct = Number(((Math.abs(rFoot.x - rAnkle.x) * aspectRatio / rightShinLen) * 100).toFixed(1));
  const leftFootPct = Number(((Math.abs(lFoot.x - lAnkle.x) * aspectRatio / leftShinLen) * 100).toFixed(1));
  const maxFootPct = Math.max(rightFootPct, leftFootPct);
  const footSev = classifyFootRotationPct(maxFootPct);

  const metrics: PostureMetricFinding[] = [
    {
      id: 'shoulderHeightAsymmetry',
      label: 'عدم تقارن ارتفاع شانه‌ها',
      valueText: `${toPersianDigits(shoulderDiffPct)}٪ (${toPersianDigits(shoulderTiltDeg)}°)`,
      severity: shoulderSev,
      severityLabelFa: SEVERITY_LABEL_FA[shoulderSev],
      detail: 'اختلاف ارتفاع شانه‌ها نسبت به طول تنه',
    },
    {
      id: 'kneeAlignment',
      label: 'زاویه زانو (ضربدری / پرانتزی)',
      valueText: `راست ${toPersianDigits(rightKneeAngle)}° · چپ ${toPersianDigits(leftKneeAngle)}°`,
      severity: kneeSev,
      severityLabelFa: SEVERITY_LABEL_FA[kneeSev],
      detail: `بیشترین انحراف از خط مستقیم: ${toPersianDigits(maxKneeDev)}°`,
    },
    {
      id: 'footRotation',
      label: 'چرخش خارجی / داخلی پاها',
      valueText: `راست ${toPersianDigits(rightFootPct)}٪ · چپ ${toPersianDigits(leftFootPct)}٪`,
      severity: footSev,
      severityLabelFa: SEVERITY_LABEL_FA[footSev],
      detail: 'انحراف جانبی پنجه نسبت به مچ پا (نرمال‌شده با ساق)',
    },
  ];

  const centerX = (lShoulder.x + rShoulder.x + lHip.x + rHip.x) / 4;

  return {
    view: 'anterior',
    landmarks,
    metrics,
    formPatch: {
      shoulderHeightAsymmetry: shoulderSev,
      kneeAlignment: kneeSev,
      footRotation: footSev,
    },
    connections: [
      [POSE_IDX.LEFT_SHOULDER, POSE_IDX.RIGHT_SHOULDER],
      [POSE_IDX.LEFT_HIP, POSE_IDX.RIGHT_HIP],
      [POSE_IDX.LEFT_SHOULDER, POSE_IDX.LEFT_HIP],
      [POSE_IDX.RIGHT_SHOULDER, POSE_IDX.RIGHT_HIP],
      [POSE_IDX.LEFT_HIP, POSE_IDX.LEFT_KNEE],
      [POSE_IDX.LEFT_KNEE, POSE_IDX.LEFT_ANKLE],
      [POSE_IDX.LEFT_ANKLE, POSE_IDX.LEFT_FOOT_INDEX],
      [POSE_IDX.RIGHT_HIP, POSE_IDX.RIGHT_KNEE],
      [POSE_IDX.RIGHT_KNEE, POSE_IDX.RIGHT_ANKLE],
      [POSE_IDX.RIGHT_ANKLE, POSE_IDX.RIGHT_FOOT_INDEX],
    ],
    keyLandmarkIndices: [
      POSE_IDX.LEFT_SHOULDER,
      POSE_IDX.RIGHT_SHOULDER,
      POSE_IDX.LEFT_HIP,
      POSE_IDX.RIGHT_HIP,
      POSE_IDX.LEFT_KNEE,
      POSE_IDX.RIGHT_KNEE,
      POSE_IDX.LEFT_ANKLE,
      POSE_IDX.RIGHT_ANKLE,
      POSE_IDX.LEFT_FOOT_INDEX,
      POSE_IDX.RIGHT_FOOT_INDEX,
    ],
    verticalGuideX: centerX,
    horizontalGuideYs: [shoulderMidY, hipMidY],
    badges: [
      {
        x: (lShoulder.x + rShoulder.x) / 2,
        y: Math.max(0.06, shoulderMidY - 0.03),
        text: `شانه: ${toPersianDigits(shoulderTiltDeg)}°`,
        severity: shoulderSev,
      },
      {
        x: rKnee.x,
        y: rKnee.y,
        text: `${toPersianDigits(rightKneeAngle)}°`,
        severity: classifyAngleSeverity(rightKneeDev),
      },
      {
        x: lKnee.x,
        y: lKnee.y,
        text: `${toPersianDigits(leftKneeAngle)}°`,
        severity: classifyAngleSeverity(leftKneeDev),
      },
      {
        x: (lFoot.x + rFoot.x) / 2,
        y: Math.min(0.95, (lFoot.y + rFoot.y) / 2),
        text: `چرخش پا: ${toPersianDigits(maxFootPct)}٪`,
        severity: footSev,
      },
    ],
  };
}

/**
 * Pure biomechanical analysis for Posterior (back) view:
 * 1. Trunk/Spine Asymmetry (Scoliosis screening): shoulder tilt + pelvis tilt + lateral trunk shift.
 * 2. Pronation / Heel-Ankle Valgus (Flat Foot screening): knee -> ankle (27/28) -> heel (29/30).
 */
export function analyzePosteriorLandmarks(
  landmarks: NormalizedLandmark[],
  aspectRatio: number
): PostureScanResult {
  const lShoulder = landmarks[POSE_IDX.LEFT_SHOULDER];
  const rShoulder = landmarks[POSE_IDX.RIGHT_SHOULDER];
  const lHip = landmarks[POSE_IDX.LEFT_HIP];
  const rHip = landmarks[POSE_IDX.RIGHT_HIP];
  const lKnee = landmarks[POSE_IDX.LEFT_KNEE];
  const rKnee = landmarks[POSE_IDX.RIGHT_KNEE];
  const lAnkle = landmarks[POSE_IDX.LEFT_ANKLE];
  const rAnkle = landmarks[POSE_IDX.RIGHT_ANKLE];
  const lHeel = landmarks[POSE_IDX.LEFT_HEEL];
  const rHeel = landmarks[POSE_IDX.RIGHT_HEEL];

  const shoulderMidX = (lShoulder.x + rShoulder.x) / 2;
  const shoulderMidY = (lShoulder.y + rShoulder.y) / 2;
  const hipMidX = (lHip.x + rHip.x) / 2;
  const hipMidY = (lHip.y + rHip.y) / 2;
  const torsoLength = Math.max(0.05, Math.abs(hipMidY - shoulderMidY));

  // 1. Scoliosis / Spine Asymmetry Screening
  const shoulderSlopePct = (Math.abs(lShoulder.y - rShoulder.y) / torsoLength) * 100;
  const pelvisSlopePct = (Math.abs(lHip.y - rHip.y) / torsoLength) * 100;
  const trunkShiftPct = ((Math.abs(shoulderMidX - hipMidX) * aspectRatio) / torsoLength) * 100;
  const combinedSpinePct = Number(
    Math.max(shoulderSlopePct, pelvisSlopePct, trunkShiftPct).toFixed(1)
  );
  const spineSev = classifyAsymmetryPct(combinedSpinePct);

  // 2. Pronation / Flat Foot Screening (Knee -> Ankle -> Heel)
  const rightHeelAngle = calculateJointAngleDeg(rKnee, rAnkle, rHeel, aspectRatio);
  const leftHeelAngle = calculateJointAngleDeg(lKnee, lAnkle, lHeel, aspectRatio);
  const rightHeelDev = Number(Math.abs(180 - rightHeelAngle).toFixed(1));
  const leftHeelDev = Number(Math.abs(180 - leftHeelAngle).toFixed(1));
  const maxHeelDev = Math.max(rightHeelDev, leftHeelDev);
  const flatFootSev = classifyAngleSeverity(maxHeelDev);

  const metrics: PostureMetricFinding[] = [
    {
      id: 'spineAsymmetryScoliosis',
      label: 'عدم تقارن ستون فقرات / اسکولیوز',
      valueText: `${toPersianDigits(combinedSpinePct)}٪ تنه`,
      severity: spineSev,
      severityLabelFa: SEVERITY_LABEL_FA[spineSev],
      detail: `شیب شانه ${toPersianDigits(Number(shoulderSlopePct.toFixed(1)))}٪ · لگن ${toPersianDigits(Number(pelvisSlopePct.toFixed(1)))}٪ · انحراف تنه ${toPersianDigits(Number(trunkShiftPct.toFixed(1)))}٪`,
    },
    {
      id: 'flatFootPronation',
      label: 'پرونیشن / کف پای صاف (انحراف پاشنه)',
      valueText: `راست ${toPersianDigits(rightHeelDev)}° · چپ ${toPersianDigits(leftHeelDev)}°`,
      severity: flatFootSev,
      severityLabelFa: SEVERITY_LABEL_FA[flatFootSev],
      detail: 'انحراف محور زانو ← مچ پا ← پاشنه از خط مستقیم',
    },
  ];

  return {
    view: 'posterior',
    landmarks,
    metrics,
    formPatch: {
      spineAsymmetryScoliosis: spineSev,
      flatFootPronation: flatFootSev,
    },
    connections: [
      [POSE_IDX.LEFT_SHOULDER, POSE_IDX.RIGHT_SHOULDER],
      [POSE_IDX.LEFT_HIP, POSE_IDX.RIGHT_HIP],
      [POSE_IDX.LEFT_SHOULDER, POSE_IDX.LEFT_HIP],
      [POSE_IDX.RIGHT_SHOULDER, POSE_IDX.RIGHT_HIP],
      [POSE_IDX.LEFT_HIP, POSE_IDX.LEFT_KNEE],
      [POSE_IDX.LEFT_KNEE, POSE_IDX.LEFT_ANKLE],
      [POSE_IDX.LEFT_ANKLE, POSE_IDX.LEFT_HEEL],
      [POSE_IDX.RIGHT_HIP, POSE_IDX.RIGHT_KNEE],
      [POSE_IDX.RIGHT_KNEE, POSE_IDX.RIGHT_ANKLE],
      [POSE_IDX.RIGHT_ANKLE, POSE_IDX.RIGHT_HEEL],
    ],
    keyLandmarkIndices: [
      POSE_IDX.LEFT_SHOULDER,
      POSE_IDX.RIGHT_SHOULDER,
      POSE_IDX.LEFT_HIP,
      POSE_IDX.RIGHT_HIP,
      POSE_IDX.LEFT_KNEE,
      POSE_IDX.RIGHT_KNEE,
      POSE_IDX.LEFT_ANKLE,
      POSE_IDX.RIGHT_ANKLE,
      POSE_IDX.LEFT_HEEL,
      POSE_IDX.RIGHT_HEEL,
    ],
    verticalGuideX: (shoulderMidX + hipMidX) / 2,
    horizontalGuideYs: [shoulderMidY, hipMidY],
    badges: [
      {
        x: (shoulderMidX + hipMidX) / 2,
        y: (shoulderMidY + hipMidY) / 2,
        text: `عدم تقارن تنه: ${toPersianDigits(combinedSpinePct)}٪`,
        severity: spineSev,
      },
      {
        x: rAnkle.x,
        y: rAnkle.y,
        text: `مچ راست: ${toPersianDigits(rightHeelDev)}°`,
        severity: classifyAngleSeverity(rightHeelDev),
      },
      {
        x: lAnkle.x,
        y: lAnkle.y,
        text: `مچ چپ: ${toPersianDigits(leftHeelDev)}°`,
        severity: classifyAngleSeverity(leftHeelDev),
      },
    ],
  };
}

/**
 * Runs client-side MediaPipe Pose detection on an HTMLImageElement and computes
 * biomechanical posture metrics for the requested view.
 */
export async function analyzePostureImage(
  image: HTMLImageElement,
  view: PostureScanView
): Promise<PostureScanResult> {
  const landmarker = await getPoseLandmarker();
  const detection = landmarker.detect(image);
  const landmarks = detection.landmarks?.[0];

  if (!landmarks || landmarks.length < 33) {
    throw new Error('شخصی در عکس شناسایی نشد؛ لطفاً عکس تمام‌قد با نور کافی انتخاب کنید.');
  }

  const width = image.naturalWidth || image.width || 1;
  const height = image.naturalHeight || image.height || 1;
  const aspectRatio = width / height;

  if (view === 'sagittal') return analyzeSagittalLandmarks(landmarks, aspectRatio);
  if (view === 'anterior') return analyzeAnteriorLandmarks(landmarks, aspectRatio);
  return analyzePosteriorLandmarks(landmarks, aspectRatio);
}
