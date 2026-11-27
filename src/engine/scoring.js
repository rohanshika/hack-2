/**
 * Analytics, Smart Privacy Risk Score, and Privacy-Safe Audit Report generator.
 * Audit reports NEVER include raw PII values.
 */

export function computeAnalytics(text, detections, redactedIds, ignoredIds) {
  const safeText = text || '';
  const lines = safeText ? safeText.split(/\r?\n/).length : 0;
  const words = safeText.trim() ? safeText.trim().split(/\s+/).length : 0;
  const chars = safeText.length;

  const activeDetections = detections.filter((d) => !ignoredIds.has(d.id));
  const totalDetections = detections.length;

  let criticalCount = 0;
  let personalCount = 0;
  let financialCount = 0;
  let digitalCount = 0;
  let identityCount = 0;

  let initialRiskPoints = 0;
  let remainingRiskPoints = 0;

  const byType = {};

  for (const d of detections) {
    if (d.severity === 'critical' || d.colorGroup === 'critical') {
      criticalCount += 1;
    }
    if (d.category === 'personal') personalCount += 1;
    if (d.category === 'financial') financialCount += 1;
    if (d.category === 'digital') digitalCount += 1;
    if (d.category === 'identity') identityCount += 1;

    byType[d.label] = (byType[d.label] || 0) + 1;

    if (!ignoredIds.has(d.id)) {
      initialRiskPoints += d.riskWeight || 10;
      if (!redactedIds.has(d.id)) {
        remainingRiskPoints += d.riskWeight || 10;
      }
    }
  }

  const redactedCount = activeDetections.filter((d) => redactedIds.has(d.id)).length;
  const sanitizationPercentage =
    activeDetections.length === 0
      ? totalDetections > 0
        ? 100
        : 0
      : Math.round((redactedCount / activeDetections.length) * 100);

  // Asymptotic curve mapping weighted PII severity points to 0-100 Risk Score
  const toRiskScore = (pts) => {
    if (pts <= 0) return 0;
    return Math.min(100, Math.round(100 * (1 - Math.exp(-pts / 65))));
  };

  const initialRiskScore = toRiskScore(initialRiskPoints);
  const currentRiskScore = toRiskScore(remainingRiskPoints);

  const getRiskLevel = (score) => {
    if (score === 0) return { label: 'Secured / Clean', color: 'text-emerald-400', badge: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40' };
    if (score < 35) return { label: 'Low Risk', color: 'text-sky-400', badge: 'bg-sky-500/20 text-sky-300 border-sky-500/40' };
    if (score < 65) return { label: 'Moderate Risk', color: 'text-amber-400', badge: 'bg-amber-500/20 text-amber-300 border-amber-500/40' };
    if (score < 85) return { label: 'High Risk', color: 'text-orange-400', badge: 'bg-orange-500/20 text-orange-300 border-orange-500/40' };
    return { label: 'Critical Exposure', color: 'text-red-400', badge: 'bg-red-500/20 text-red-300 border-red-500/40' };
  };

  return {
    itemsScanned: words,
    linesScanned: lines,
    charsScanned: chars,
    totalDetections,
    activeDetectionsCount: activeDetections.length,
    redactedCount,
    ignoredCount: ignoredIds.size,
    criticalCount,
    identityCount,
    personalCount,
    financialCount,
    digitalCount,
    sanitizationPercentage,
    initialRiskScore,
    currentRiskScore,
    riskLevel: getRiskLevel(currentRiskScore),
    byType,
  };
}

/**
 * Generates a privacy-safe sanitization report with ZERO raw sensitive values.
 */
export function buildSanitizationReport({
  analytics,
  detections,
  redactedIds,
  ignoredIds,
  redactionMethod,
  fileMeta,
}) {
  const categoriesDetected = Array.from(new Set(detections.map((d) => d.category)));
  const typesBreakdown = {};

  for (const d of detections) {
    if (!typesBreakdown[d.type]) {
      typesBreakdown[d.type] = {
        label: d.label,
        category: d.category,
        totalDetected: 0,
        redacted: 0,
        ignored: 0,
        unredacted: 0,
      };
    }
    typesBreakdown[d.type].totalDetected += 1;
    if (ignoredIds.has(d.id)) {
      typesBreakdown[d.type].ignored += 1;
    } else if (redactedIds.has(d.id)) {
      typesBreakdown[d.type].redacted += 1;
    } else {
      typesBreakdown[d.type].unredacted += 1;
    }
  }

  return {
    application: 'PrivacyGuard AI — Intelligent PII Detection & Data Sanitization',
    sanitizationTimestamp: new Date().toISOString(),
    processingMode: '100% client-side',
    externalTransmission: false,
    sourceMetadata: {
      inputType: fileMeta?.name ? (fileMeta.isCsv ? 'CSV File' : 'TXT File') : 'Direct Text Input',
      fileName: fileMeta?.name || null,
      fileSizeBytes: fileMeta?.size || analytics.charsScanned,
      wordsScanned: analytics.itemsScanned,
      linesScanned: analytics.linesScanned,
    },
    summary: {
      totalDetections: analytics.totalDetections,
      categoriesDetected,
      numberOfRedactions: analytics.redactedCount,
      ignoredDetections: analytics.ignoredCount,
      sanitizationPercentage: analytics.sanitizationPercentage,
      redactionMethod,
      privacyRiskScoreBefore: analytics.initialRiskScore,
      privacyRiskScoreAfter: analytics.currentRiskScore,
    },
    categoryCounts: {
      critical: analytics.criticalCount,
      identity: analytics.identityCount,
      personal: analytics.personalCount,
      financial: analytics.financialCount,
      digital: analytics.digitalCount,
    },
    breakdownByType: typesBreakdown,
    privacyGuarantee:
      'No original sensitive values are stored or exported in this audit report. All scanning and redaction ran locally in the browser.',
  };
}
