import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { NormalizedLandmark } from '@mediapipe/tasks-vision';
import { PosturalAssessment, PostureSeverity } from '../types/fitness';
import { formatPersianDate, todayLocalIso, toPersianDigits } from '../lib/formatFa';
import {
  analyzeAnteriorLandmarks,
  analyzePosteriorLandmarks,
  analyzePostureImage,
  analyzeSagittalLandmarks,
  PostureScanResult,
  PostureScanView,
  SagittalHelperPoints,
} from '../utils/postureAI';
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  Download,
  Eye,
  EyeOff,
  Info,
  Move,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Wand2,
} from 'lucide-react';

interface PostureAIScannerProps {
  athleteName?: string;
  onApplyToForm: (patch: Partial<PosturalAssessment>) => void;
  onCapturedImageChange?: (dataUrl: string | null) => void;
}

type DragTarget =
  | { kind: 'landmark'; index: number }
  | { kind: 'helper'; key: 'thoracic' | 'lumbar' };

const BADGE_BG_COLOR: Record<PostureSeverity, string> = {
  normal: '#059669',
  mild: '#2563EB',
  moderate: '#D97706',
  severe: '#DC2626',
};

const PILL_CLASS: Record<PostureSeverity, string> = {
  normal: 'bg-[#ECFDF5] border-emerald-200 text-[#059669]',
  mild: 'bg-blue-50 border-blue-200 text-[#1E40AF]',
  moderate: 'bg-[#FFFBEB] border-amber-300 text-[#D97706]',
  severe: 'bg-[#FEF2F2] border-rose-200 text-[#DC2626]',
};

const VIEW_LABELS: Record<PostureScanView, string> = {
  sagittal: 'نمای جانبی',
  anterior: 'نمای قدامی',
  posterior: 'نمای خلفی',
};

function cloneLandmarks(landmarks: NormalizedLandmark[]): NormalizedLandmark[] {
  return landmarks.map(lm => ({ ...lm }));
}

function cloneHelpers(helpers?: SagittalHelperPoints): SagittalHelperPoints | undefined {
  if (!helpers) return undefined;
  return {
    thoracic: { ...helpers.thoracic },
    lumbar: { ...helpers.lumbar },
  };
}

function isSameTarget(a: DragTarget | null, b: DragTarget | null): boolean {
  if (!a || !b) return a === b;
  if (a.kind !== b.kind) return false;
  return a.kind === 'landmark'
    ? a.index === (b as { kind: 'landmark'; index: number }).index
    : a.key === (b as { kind: 'helper'; key: 'thoracic' | 'lumbar' }).key;
}

function drawAnnotatedCanvas(
  canvas: HTMLCanvasElement,
  image: HTMLImageElement,
  result: PostureScanResult,
  options: {
    showPlumbLines: boolean;
    activeTarget: DragTarget | null;
    hoverTarget: DragTarget | null;
  }
) {
  const maxWidth = 720;
  const natW = image.naturalWidth || image.width || 640;
  const natH = image.naturalHeight || image.height || 480;
  const scale = natW > maxWidth ? maxWidth / natW : 1;
  const width = Math.round(natW * scale);
  const height = Math.round(natH * scale);

  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // 1. Draw original photo
  ctx.clearRect(0, 0, width, height);
  ctx.drawImage(image, 0, 0, width, height);

  ctx.fillStyle = 'rgba(15, 23, 42, 0.08)';
  ctx.fillRect(0, 0, width, height);

  // 2. Optional Plumb Guide Lines
  if (options.showPlumbLines) {
    ctx.save();
    ctx.setLineDash([7, 5]);
    ctx.lineWidth = Math.max(1.5, width / 420);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';

    const vx = result.verticalGuideX * width;
    ctx.beginPath();
    ctx.moveTo(vx, 0);
    ctx.lineTo(vx, height);
    ctx.stroke();

    for (const hyNorm of result.horizontalGuideYs) {
      const hy = hyNorm * height;
      ctx.beginPath();
      ctx.moveTo(0, hy);
      ctx.lineTo(width, hy);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 3. Skeleton Connections (#F97316 + #0F172A outline)
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  for (const [startIdx, endIdx] of result.connections) {
    const p1 = result.landmarks[startIdx];
    const p2 = result.landmarks[endIdx];
    if (!p1 || !p2) continue;

    ctx.strokeStyle = 'rgba(15, 23, 42, 0.75)';
    ctx.lineWidth = Math.max(5, width / 120);
    ctx.beginPath();
    ctx.moveTo(p1.x * width, p1.y * height);
    ctx.lineTo(p2.x * width, p2.y * height);
    ctx.stroke();

    ctx.strokeStyle = '#F97316';
    ctx.lineWidth = Math.max(2.8, width / 210);
    ctx.beginPath();
    ctx.moveTo(p1.x * width, p1.y * height);
    ctx.lineTo(p2.x * width, p2.y * height);
    ctx.stroke();
  }
  ctx.restore();

  // 3b. Sagittal Spine Curve Helper Line (shoulder -> thoracic -> lumbar -> hip)
  if (result.sagittalHelpers && result.sagittalSpineAnchors) {
    const sh = result.landmarks[result.sagittalSpineAnchors.shoulderIdx];
    const hp = result.landmarks[result.sagittalSpineAnchors.hipIdx];
    const { thoracic, lumbar } = result.sagittalHelpers;
    if (sh && hp) {
      ctx.save();
      ctx.strokeStyle = '#06B6D4';
      ctx.lineWidth = Math.max(2.6, width / 220);
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(sh.x * width, sh.y * height);
      ctx.lineTo(thoracic.x * width, thoracic.y * height);
      ctx.lineTo(lumbar.x * width, lumbar.y * height);
      ctx.lineTo(hp.x * width, hp.y * height);
      ctx.stroke();
      ctx.restore();
    }
  }

  // 4. Key Joint Circles
  const baseRadius = Math.max(6, width / 95);
  for (const idx of result.keyLandmarkIndices) {
    const pt = result.landmarks[idx];
    if (!pt) continue;
    const cx = pt.x * width;
    const cy = pt.y * height;
    const isDragged =
      options.activeTarget?.kind === 'landmark' && options.activeTarget.index === idx;
    const isHovered =
      options.hoverTarget?.kind === 'landmark' && options.hoverTarget.index === idx;
    const r = isDragged ? baseRadius * 1.45 : isHovered ? baseRadius * 1.25 : baseRadius;

    if (isDragged || isHovered) {
      ctx.beginPath();
      ctx.arc(cx, cy, r + 6, 0, Math.PI * 2);
      ctx.fillStyle = isDragged ? 'rgba(249, 115, 22, 0.35)' : 'rgba(249, 115, 22, 0.22)';
      ctx.fill();
    }

    ctx.beginPath();
    ctx.arc(cx, cy, r + 2, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();

    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = isDragged ? '#F97316' : '#0F172A';
    ctx.fill();

    ctx.lineWidth = 2.2;
    ctx.strokeStyle = isDragged ? '#0F172A' : '#F97316';
    ctx.stroke();
  }

  // 4b. Distinct Violet/Cyan Draggable Spine Helper Points (Sagittal Kyphosis & Lordosis)
  if (result.sagittalHelpers) {
    const helperEntries: Array<{ key: 'thoracic' | 'lumbar'; pt: { x: number; y: number }; color: string }> = [
      { key: 'thoracic', pt: result.sagittalHelpers.thoracic, color: '#7C3AED' },
      { key: 'lumbar', pt: result.sagittalHelpers.lumbar, color: '#06B6D4' },
    ];
    for (const h of helperEntries) {
      const cx = h.pt.x * width;
      const cy = h.pt.y * height;
      const isDragged =
        options.activeTarget?.kind === 'helper' && options.activeTarget.key === h.key;
      const isHovered =
        options.hoverTarget?.kind === 'helper' && options.hoverTarget.key === h.key;
      const r = isDragged ? baseRadius * 1.55 : isHovered ? baseRadius * 1.3 : baseRadius * 1.1;

      ctx.beginPath();
      ctx.arc(cx, cy, r + 6, 0, Math.PI * 2);
      ctx.fillStyle = isDragged ? 'rgba(124, 58, 237, 0.38)' : 'rgba(6, 182, 212, 0.24)';
      ctx.fill();

      ctx.beginPath();
      ctx.arc(cx, cy, r + 2, 0, Math.PI * 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();

      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fillStyle = h.color;
      ctx.fill();

      ctx.lineWidth = 2;
      ctx.strokeStyle = '#0F172A';
      ctx.stroke();
    }
  }

  // 5. Angle / Deviation Badges
  const fontSize = Math.max(12, Math.round(width / 46));
  ctx.font = `700 ${fontSize}px Vazirmatn, Tahoma, sans-serif`;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';

  for (const badge of result.badges) {
    const padX = 9;
    const badgeH = fontSize + 10;
    const textW = ctx.measureText(badge.text).width;
    const badgeW = textW + padX * 2;

    const rawX = badge.x * width;
    const rawY = badge.y * height - badgeH * 0.75;
    const bx = Math.max(badgeW / 2 + 8, Math.min(width - badgeW / 2 - 8, rawX));
    const by = Math.max(badgeH / 2 + 8, Math.min(height - badgeH / 2 - 8, rawY));

    const left = bx - badgeW / 2;
    const top = by - badgeH / 2;
    const r = 7;

    ctx.beginPath();
    ctx.moveTo(left + r, top);
    ctx.lineTo(left + badgeW - r, top);
    ctx.quadraticCurveTo(left + badgeW, top, left + badgeW, top + r);
    ctx.lineTo(left + badgeW, top + badgeH - r);
    ctx.quadraticCurveTo(left + badgeW, top + badgeH, left + badgeW - r, top + badgeH);
    ctx.lineTo(left + r, top + badgeH);
    ctx.quadraticCurveTo(left, top + badgeH, left, top + badgeH - r);
    ctx.lineTo(left, top + r);
    ctx.quadraticCurveTo(left, top, left + r, top);
    ctx.closePath();

    ctx.fillStyle = BADGE_BG_COLOR[badge.severity];
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(badge.text, bx, by + 1);
  }
}

function buildExportCanvasWithFooter(
  sourceCanvas: HTMLCanvasElement,
  view: PostureScanView,
  athleteName?: string
): HTMLCanvasElement {
  const width = sourceCanvas.width;
  const height = sourceCanvas.height;
  const footerH = Math.max(46, Math.round(width * 0.07));

  const out = document.createElement('canvas');
  out.width = width;
  out.height = height + footerH;
  const ctx = out.getContext('2d');
  if (!ctx) return out;

  ctx.drawImage(sourceCanvas, 0, 0);

  ctx.fillStyle = '#0F172A';
  ctx.fillRect(0, height, width, footerH);
  ctx.fillStyle = '#F97316';
  ctx.fillRect(0, height, width, 2);

  const fontSize = Math.max(12, Math.round(footerH * 0.34));
  const padX = Math.max(14, Math.round(width * 0.03));
  const centerY = height + footerH / 2 + 1;

  ctx.save();
  ctx.direction = 'rtl';
  ctx.textBaseline = 'middle';
  ctx.font = `800 ${fontSize}px Vazirmatn, Tahoma, sans-serif`;

  const viewLabel = VIEW_LABELS[view];
  const brandText = athleteName?.trim()
    ? `باکس جوان · ${athleteName.trim()} (${viewLabel})`
    : `باکس جوان · تحلیل قامتی (${viewLabel})`;

  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'right';
  ctx.fillText(brandText, width - padX, centerY);

  ctx.font = `600 ${Math.max(11, fontSize - 1)}px Vazirmatn, Tahoma, sans-serif`;
  ctx.fillStyle = '#CBD5E1';
  ctx.textAlign = 'left';
  ctx.fillText(formatPersianDate(), padX, centerY);
  ctx.restore();

  return out;
}

export const PostureAIScanner: React.FC<PostureAIScannerProps> = ({
  athleteName,
  onApplyToForm,
  onCapturedImageChange,
}) => {
  const [scanView, setScanView] = useState<PostureScanView>('sagittal');
  const [analyzing, setAnalyzing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [resultsByView, setResultsByView] = useState<Partial<Record<PostureScanView, PostureScanResult>>>({});
  const [adjustedByView, setAdjustedByView] = useState<Partial<Record<PostureScanView, boolean>>>({});
  const [appliedNotice, setAppliedNotice] = useState(false);
  const [showPlumbLines, setShowPlumbLines] = useState(true);
  const [activeTarget, setActiveTarget] = useState<DragTarget | null>(null);
  const [hoverTarget, setHoverTarget] = useState<DragTarget | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imagesByViewRef = useRef<Partial<Record<PostureScanView, HTMLImageElement>>>({});
  const objectUrlsByViewRef = useRef<Partial<Record<PostureScanView, string>>>({});
  const originalByViewRef = useRef<
    Partial<Record<PostureScanView, { landmarks: NormalizedLandmark[]; helpers?: SagittalHelperPoints }>>
  >({});

  const currentResult = resultsByView[scanView] || null;
  const currentResultRef = useRef<PostureScanResult | null>(null);
  const activeTargetRef = useRef<DragTarget | null>(null);
  const scanViewRef = useRef<PostureScanView>(scanView);

  currentResultRef.current = currentResult;
  activeTargetRef.current = activeTarget;
  scanViewRef.current = scanView;

  const scannedViewsCount = useMemo(
    () => (['sagittal', 'anterior', 'posterior'] as const).filter(v => Boolean(resultsByView[v])).length,
    [resultsByView]
  );

  // Clean up object URLs on unmount
  useEffect(() => {
    const urls = objectUrlsByViewRef.current;
    return () => {
      Object.values(urls).forEach(url => {
        if (typeof url === 'string') URL.revokeObjectURL(url);
      });
    };
  }, []);

  // Redraw canvas whenever active view's result, plumb toggle, drag or hover state updates
  useEffect(() => {
    const img = imagesByViewRef.current[scanView];
    if (currentResult && canvasRef.current && img) {
      drawAnnotatedCanvas(canvasRef.current, img, currentResult, {
        showPlumbLines,
        activeTarget,
        hoverTarget,
      });
      if (onCapturedImageChange && activeTarget === null) {
        const exportCanvas = buildExportCanvasWithFooter(canvasRef.current, currentResult.view, athleteName);
        onCapturedImageChange(exportCanvas.toDataURL('image/jpeg', 0.82));
      }
    }
  }, [currentResult, scanView, showPlumbLines, activeTarget, hoverTarget, athleteName, onCapturedImageChange]);

  const recomputeForView = useCallback(
    (view: PostureScanView, landmarks: NormalizedLandmark[], helpers?: SagittalHelperPoints) => {
      const img = imagesByViewRef.current[view];
      if (!img) return;
      const w = img.naturalWidth || img.width || 1;
      const h = img.naturalHeight || img.height || 1;
      const aspectRatio = w / h;

      const next =
        view === 'sagittal'
          ? analyzeSagittalLandmarks(landmarks, aspectRatio, helpers)
          : view === 'anterior'
            ? analyzeAnteriorLandmarks(landmarks, aspectRatio)
            : analyzePosteriorLandmarks(landmarks, aspectRatio);

      setResultsByView(prev => ({ ...prev, [view]: next }));
    },
    []
  );

  const getNormalizedPointer = useCallback((clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    const x = Math.max(0.01, Math.min(0.99, (clientX - rect.left) / rect.width));
    const y = Math.max(0.01, Math.min(0.99, (clientY - rect.top) / rect.height));
    return { x, y };
  }, []);

  const findHitTarget = useCallback(
    (clientX: number, clientY: number, hitRadiusCssPx: number): DragTarget | null => {
      const result = currentResultRef.current;
      const canvas = canvasRef.current;
      if (!result || !canvas) return null;
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;

      let closest: DragTarget | null = null;
      let closestDist = hitRadiusCssPx;

      // Check sagittal spine helper points first (prioritized when overlapping)
      if (result.sagittalHelpers) {
        for (const key of ['thoracic', 'lumbar'] as const) {
          const pt = result.sagittalHelpers[key];
          const px = rect.left + pt.x * rect.width;
          const py = rect.top + pt.y * rect.height;
          const dist = Math.hypot(clientX - px, clientY - py);
          if (dist <= closestDist) {
            closestDist = dist;
            closest = { kind: 'helper', key };
          }
        }
      }

      for (const idx of result.keyLandmarkIndices) {
        const pt = result.landmarks[idx];
        if (!pt) continue;
        const px = rect.left + pt.x * rect.width;
        const py = rect.top + pt.y * rect.height;
        const dist = Math.hypot(clientX - px, clientY - py);
        if (dist <= closestDist) {
          closestDist = dist;
          closest = { kind: 'landmark', index: idx };
        }
      }

      return closest;
    },
    []
  );

  const moveDraggedTarget = useCallback(
    (clientX: number, clientY: number) => {
      const target = activeTargetRef.current;
      const result = currentResultRef.current;
      if (!target || !result) return;
      const pointer = getNormalizedPointer(clientX, clientY);
      if (!pointer) return;

      const view = result.view;
      setAdjustedByView(prev => ({ ...prev, [view]: true }));
      setAppliedNotice(false);

      if (target.kind === 'helper' && result.sagittalHelpers) {
        const nextHelpers: SagittalHelperPoints = {
          thoracic:
            target.key === 'thoracic'
              ? { x: pointer.x, y: pointer.y }
              : { ...result.sagittalHelpers.thoracic },
          lumbar:
            target.key === 'lumbar'
              ? { x: pointer.x, y: pointer.y }
              : { ...result.sagittalHelpers.lumbar },
        };
        recomputeForView(view, result.landmarks, nextHelpers);
      } else if (target.kind === 'landmark') {
        const updated = cloneLandmarks(result.landmarks);
        updated[target.index] = {
          ...updated[target.index],
          x: pointer.x,
          y: pointer.y,
        };
        recomputeForView(view, updated, cloneHelpers(result.sagittalHelpers));
      }
    },
    [getNormalizedPointer, recomputeForView]
  );

  // Native non-passive touch listeners so mobile never scrolls while dragging
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !currentResult) return;

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length !== 1) return;
      const t = e.touches[0];
      const hit = findHitTarget(t.clientX, t.clientY, 24);
      if (hit !== null) {
        e.preventDefault();
        activeTargetRef.current = hit;
        setActiveTarget(hit);
      }
    };

    const onTouchMove = (e: TouchEvent) => {
      if (!activeTargetRef.current || e.touches.length !== 1) return;
      e.preventDefault();
      const t = e.touches[0];
      moveDraggedTarget(t.clientX, t.clientY);
    };

    const onTouchEnd = () => {
      if (activeTargetRef.current) {
        activeTargetRef.current = null;
        setActiveTarget(null);
      }
    };

    canvas.addEventListener('touchstart', onTouchStart, { passive: false });
    canvas.addEventListener('touchmove', onTouchMove, { passive: false });
    canvas.addEventListener('touchend', onTouchEnd);
    canvas.addEventListener('touchcancel', onTouchEnd);

    return () => {
      canvas.removeEventListener('touchstart', onTouchStart);
      canvas.removeEventListener('touchmove', onTouchMove);
      canvas.removeEventListener('touchend', onTouchEnd);
      canvas.removeEventListener('touchcancel', onTouchEnd);
    };
  }, [currentResult !== null, scanView, findHitTarget, moveDraggedTarget]);

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const hit = findHitTarget(e.clientX, e.clientY, 16);
    if (hit !== null) {
      e.preventDefault();
      activeTargetRef.current = hit;
      setActiveTarget(hit);
    }
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (activeTargetRef.current !== null) {
      e.preventDefault();
      moveDraggedTarget(e.clientX, e.clientY);
      return;
    }
    const hit = findHitTarget(e.clientX, e.clientY, 16);
    if (!isSameTarget(hit, hoverTarget)) {
      setHoverTarget(hit);
    }
  };

  const handleMouseUpOrLeave = () => {
    if (activeTargetRef.current !== null) {
      activeTargetRef.current = null;
      setActiveTarget(null);
    }
    setHoverTarget(null);
  };

  const runAnalysisForView = async (img: HTMLImageElement, view: PostureScanView) => {
    setAnalyzing(true);
    setErrorMsg(null);
    setAppliedNotice(false);
    setActiveTarget(null);
    setHoverTarget(null);
    try {
      const result = await analyzePostureImage(img, view);
      originalByViewRef.current[view] = {
        landmarks: cloneLandmarks(result.landmarks),
        helpers: cloneHelpers(result.sagittalHelpers),
      };
      setAdjustedByView(prev => ({ ...prev, [view]: false }));
      setResultsByView(prev => ({ ...prev, [view]: result }));
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'شخصی در عکس شناسایی نشد؛ لطفاً عکس تمام‌قد با نور کافی انتخاب کنید.'
      );
    } finally {
      setAnalyzing(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const targetView = scanViewRef.current;
    const prevUrl = objectUrlsByViewRef.current[targetView];
    if (prevUrl) URL.revokeObjectURL(prevUrl);

    const url = URL.createObjectURL(file);
    objectUrlsByViewRef.current[targetView] = url;

    const img = new Image();
    img.onload = () => {
      imagesByViewRef.current[targetView] = img;
      runAnalysisForView(img, targetView);
    };
    img.onerror = () => {
      setErrorMsg('خواندن فایل تصویر ناموفق بود؛ لطفاً یک عکس معتبر انتخاب کنید.');
      setAnalyzing(false);
    };
    img.src = url;
    e.target.value = '';
  };

  const handleSwitchView = (nextView: PostureScanView) => {
    setScanView(nextView);
    setErrorMsg(null);
    setActiveTarget(null);
    setHoverTarget(null);
  };

  const handleResetAiPoints = () => {
    const orig = originalByViewRef.current[scanView];
    if (!orig) return;
    setAdjustedByView(prev => ({ ...prev, [scanView]: false }));
    setAppliedNotice(false);
    recomputeForView(scanView, cloneLandmarks(orig.landmarks), cloneHelpers(orig.helpers));
  };

  const handleApplyMergedResults = () => {
    const merged: Partial<PosturalAssessment> = {};
    for (const v of ['sagittal', 'anterior', 'posterior'] as const) {
      const res = resultsByView[v];
      if (res) {
        Object.assign(merged, res.formPatch);
      }
    }
    if (Object.keys(merged).length === 0) return;
    onApplyToForm(merged);
    setAppliedNotice(true);
  };

  const handleDownloadPng = () => {
    if (!currentResult || !canvasRef.current) return;
    const exportCanvas = buildExportCanvasWithFooter(canvasRef.current, currentResult.view, athleteName);
    const dataUrl = exportCanvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `boxjavan-posture-${currentResult.view}-${todayLocalIso()}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="bg-white rounded-2xl border border-[#E2E8F0] p-4 sm:p-5 shadow-xs space-y-4 min-w-0">
      {/* Header + 3 View Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#F1F5F9]">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-orange-50 border border-orange-200 text-[#F97316] flex items-center justify-center shrink-0">
            <Sparkles className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-black text-[#0F172A] truncate">
              تحلیل هوشمند با عکس (AI)
            </h3>
            <p className="text-[11px] text-[#64748B] flex items-center gap-1 mt-0.5">
              <ShieldCheck className="w-3.5 h-3.5 text-[#059669] shrink-0" />
              <span>پردازش ۱۰۰٪ آفلاین در مرورگر شما (بدون آپلود عکس به سرور)</span>
            </p>
          </div>
        </div>

        {/* 3 View Tabs: Sagittal | Anterior | Posterior */}
        <div
          role="tablist"
          aria-label="انتخاب نمای اسکن هوش مصنوعی"
          className="grid grid-cols-3 gap-1 bg-[#F8FAFC] p-1 rounded-xl border border-[#E2E8F0] shrink-0"
        >
          {(['sagittal', 'anterior', 'posterior'] as const).map(key => {
            const isScanned = Boolean(resultsByView[key]);
            const isActive = scanView === key;
            return (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => handleSwitchView(key)}
                className={`min-h-8 px-2.5 py-1 rounded-lg text-[11px] sm:text-xs font-extrabold transition-colors cursor-pointer inline-flex items-center justify-center gap-1 ${
                  isActive
                    ? 'bg-[#0F172A] text-white shadow-2xs'
                    : 'text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                <span>{VIEW_LABELS[key]}</span>
                {isScanned && (
                  <span
                    className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                      isActive ? 'bg-emerald-400' : 'bg-[#059669]'
                    }`}
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Minimal Alignment & Photography Guide Strip */}
      <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] px-3 py-2 flex items-start sm:items-center gap-2 text-[11px] text-[#475569] leading-5">
        <Info className="w-3.5 h-3.5 text-[#1E40AF] shrink-0 mt-0.5 sm:mt-0" />
        <span>
          <strong className="text-[#0F172A]">برای دقت بالا:</strong> گوشی کاملاً عمود و هم‌سطح لگن باشد • فاصله ۲ تا ۳ متر • لباس نسبتاً جذب و نور کافی
        </span>
      </div>

      {/* Upload / Camera Button */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={handleFileChange}
          className="hidden"
        />

        <button
          type="button"
          disabled={analyzing}
          onClick={() => fileInputRef.current?.click()}
          className="min-h-10 px-4 py-2 rounded-xl bg-[#F97316] hover:bg-orange-600 text-white text-xs font-extrabold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60 shadow-2xs"
        >
          {analyzing ? (
            <>
              <RefreshCw className="w-4 h-4 animate-spin shrink-0" />
              <span>در حال بارگذاری مدل و تحلیل عکس...</span>
            </>
          ) : (
            <>
              <Camera className="w-4 h-4 shrink-0" />
              <span>
                {currentResult
                  ? `تعویض عکس ${VIEW_LABELS[scanView]}`
                  : `انتخاب عکس یا عکسبرداری (${VIEW_LABELS[scanView]})`}
              </span>
            </>
          )}
        </button>

        <span className="text-[11px] text-[#64748B]">
          {scanView === 'sagittal'
            ? 'عکس تمام‌قد از نیم‌رخ (چپ یا راست)'
            : scanView === 'anterior'
              ? 'عکس تمام‌قد روبه‌رو با پاها به عرض لگن'
              : 'عکس تمام‌قد از پشت (شانه‌ها، ستون فقرات و پاشنه پاها)'}
        </span>
      </div>

      {/* Error State */}
      {errorMsg && (
        <div
          role="alert"
          className="rounded-xl bg-[#FEF2F2] border border-rose-200 px-3.5 py-2.5 flex items-start gap-2 text-xs text-[#DC2626] font-bold"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Annotated Interactive Canvas + Controls + Metrics */}
      {currentResult && (
        <div className="space-y-3.5 pt-1">
          {/* Canvas Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <div className="inline-flex items-center gap-1.5 text-[#475569] font-semibold">
              <Move className="w-3.5 h-3.5 text-[#F97316] shrink-0" />
              <span>برای تنظیم دقیق، نقاط مفاصل را روی عکس بکشید</span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setShowPlumbLines(prev => !prev)}
                className="min-h-8 px-2.5 py-1 rounded-lg bg-[#F8FAFC] hover:bg-slate-100 border border-[#E2E8F0] text-[#334155] font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                {showPlumbLines ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                <span>{showPlumbLines ? 'مخفی کردن شاقول' : 'نمایش شاقول'}</span>
              </button>

              <button
                type="button"
                disabled={!adjustedByView[scanView]}
                onClick={handleResetAiPoints}
                className="min-h-8 px-2.5 py-1 rounded-lg bg-[#F8FAFC] hover:bg-amber-50 border border-[#E2E8F0] hover:border-amber-200 text-[#334155] font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>بازنشانی نقاط AI</span>
              </button>
            </div>
          </div>

          {/* Interactive Canvas */}
          <div className="rounded-2xl bg-[#0F172A] p-2 sm:p-3 flex items-center justify-center overflow-hidden">
            <canvas
              ref={canvasRef}
              onMouseDown={handleMouseDown}
              onMouseMove={handleMouseMove}
              onMouseUp={handleMouseUpOrLeave}
              onMouseLeave={handleMouseUpOrLeave}
              style={{ touchAction: 'none' }}
              className={`max-w-full max-h-[500px] w-auto h-auto rounded-xl object-contain select-none ${
                activeTarget !== null
                  ? 'cursor-grabbing'
                  : hoverTarget !== null
                    ? 'cursor-grab'
                    : 'cursor-default'
              }`}
            />
          </div>

          {/* Sagittal 2-Helper-Points Single-Line Instruction */}
          {scanView === 'sagittal' && (
            <div className="rounded-xl bg-violet-50/70 border border-violet-200 px-3 py-2 text-[11px] font-bold text-violet-900 flex items-center gap-2">
              <span className="inline-flex items-center gap-1 shrink-0">
                <span className="w-2.5 h-2.5 rounded-full bg-[#7C3AED]" />
                <span className="w-2.5 h-2.5 rounded-full bg-[#06B6D4]" />
              </span>
              <span>
                برای محاسبه دقیق کایفوز و لوردوز، ۲ نقطه کمکی پشت و کمر را روی انحنای بدن قرار دهید.
              </span>
            </div>
          )}

          {/* Real-Time Metrics Summary Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {currentResult.metrics.map(m => (
              <div
                key={m.id}
                className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-3 space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-[#475569]">{m.label}</span>
                  <span
                    className={`px-2 py-0.5 rounded-md border text-[10px] font-extrabold shrink-0 ${PILL_CLASS[m.severity]}`}
                  >
                    {m.severityLabelFa}
                  </span>
                </div>
                <div className="text-sm font-black text-[#0F172A]">{m.valueText}</div>
                {m.detail && <div className="text-[10px] text-[#64748B]">{m.detail}</div>}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Merged Multi-View Apply + Download PNG CTAs */}
      {scannedViewsCount > 0 && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-2 border-t border-[#F1F5F9]">
          <div className="text-xs text-[#059669] font-bold flex items-center gap-1.5 min-h-5">
            {appliedNotice ? (
              <>
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>نتایج تمام نماهای تحلیل‌شده ({toPersianDigits(scannedViewsCount)} نما) روی فرم اعمال شد.</span>
              </>
            ) : (
              <span className="text-[11px] text-[#64748B] font-semibold">
                {toPersianDigits(scannedViewsCount)} نما تحلیل شده و آماده انتقال یکپارچه به فرم است.
              </span>
            )}
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0">
            {currentResult && (
              <button
                type="button"
                onClick={handleDownloadPng}
                className="min-h-10 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 border border-[#E2E8F0] text-[#0F172A] text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <Download className="w-4 h-4 text-[#F97316] shrink-0" />
                <span>دانلود تصویر تحلیل‌شده</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleApplyMergedResults}
              className="min-h-10 px-4 py-2 rounded-xl bg-[#1E40AF] hover:bg-[#1E3A8A] text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Wand2 className="w-4 h-4 shrink-0" />
              <span>
                اعمال نتایج روی فرم ارزیابی
                {scannedViewsCount > 1 ? ` (${toPersianDigits(scannedViewsCount)} نما)` : ''}
              </span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
