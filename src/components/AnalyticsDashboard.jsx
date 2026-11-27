import React, { useEffect, useState } from 'react';
import {
  Activity,
  ShieldAlert,
  UserCheck,
  CreditCard,
  KeyRound,
  ScanLine,
  CheckCircle2,
  Gauge,
} from 'lucide-react';
import { HIGHLIGHT_GROUPS } from '../engine/constants.js';

function useAnimatedNumber(target, duration = 450) {
  const [display, setDisplay] = useState(target);

  useEffect(() => {
    const start = display;
    const diff = target - start;
    if (diff === 0) return undefined;

    let rafId;
    const startTime = performance.now();

    const tick = (now) => {
      const progress = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(start + diff * eased));
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [target]);

  return display;
}

function StatCard({ title, value, suffix = '', subtitle, icon: Icon, accentClass, borderClass }) {
  const animated = useAnimatedNumber(value);

  return (
    <div className={`glass-card rounded-2xl p-4 transition-all duration-300 hover:-translate-y-0.5 ${borderClass || ''}`}>
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-slate-400">{title}</p>
          <p className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl">
            {animated.toLocaleString()}
            {suffix}
          </p>
        </div>
        <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${accentClass}`}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
      {subtitle && <p className="mt-2 text-xs text-slate-400">{subtitle}</p>}
    </div>
  );
}

export default function AnalyticsDashboard({ analytics, detections }) {
  const {
    itemsScanned,
    totalDetections,
    criticalCount,
    personalCount,
    financialCount,
    digitalCount,
    sanitizationPercentage,
    currentRiskScore,
    initialRiskScore,
    riskLevel,
    byType,
  } = analytics;

  const animatedRisk = useAnimatedNumber(currentRiskScore);

  const colorBuckets = [
    { key: 'critical', label: 'Critical / Identity', count: detections.filter((d) => d.colorGroup === 'critical').length, color: HIGHLIGHT_GROUPS.critical.barColor },
    { key: 'financial', label: 'Financial', count: financialCount, color: HIGHLIGHT_GROUPS.financial.barColor },
    { key: 'personal', label: 'Personal', count: personalCount, color: HIGHLIGHT_GROUPS.personal.barColor },
    { key: 'digital', label: 'Digital Credentials', count: digitalCount, color: HIGHLIGHT_GROUPS.digital.barColor },
  ];

  const maxBucket = Math.max(1, ...colorBuckets.map((b) => b.count));

  const topTypes = Object.entries(byType)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6);

  // SVG Risk Ring geometry
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (animatedRisk / 100) * circumference;
  const ringColor =
    animatedRisk === 0
      ? '#10b981'
      : animatedRisk < 35
        ? '#38bdf8'
        : animatedRisk < 65
          ? '#f59e0b'
          : animatedRisk < 85
            ? '#f97316'
            : '#ef4444';

  return (
    <section id="dashboard" className="mx-auto max-w-7xl px-4 pt-10 sm:px-6 lg:px-8">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
            Live Telemetry & Privacy Dashboard
          </h2>
          <p className="text-sm text-slate-400">
            Real-time breakdown of scanned tokens, PII classifications, and exposure reduction.
          </p>
        </div>
        <div className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-semibold ${riskLevel.badge}`}>
          <Gauge className="h-4 w-4" />
          <span>Risk Status: {riskLevel.label}</span>
        </div>
      </div>

      {/* 7 Core Metric Cards */}
      <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4 lg:grid-cols-7">
        <StatCard
          title="Items Scanned"
          value={itemsScanned}
          subtitle="Words/tokens"
          icon={ScanLine}
          accentClass="bg-slate-700/50 text-slate-200"
        />
        <StatCard
          title="Total PII"
          value={totalDetections}
          subtitle="Unique spans"
          icon={Activity}
          accentClass="bg-blue-500/20 text-blue-300"
        />
        <StatCard
          title="Critical"
          value={criticalCount}
          subtitle="High-risk & IDs"
          icon={ShieldAlert}
          accentClass="bg-red-500/20 text-red-300"
          borderClass={criticalCount > 0 ? 'border-red-500/25' : ''}
        />
        <StatCard
          title="Personal"
          value={personalCount}
          subtitle="Names, email, tel"
          icon={UserCheck}
          accentClass="bg-yellow-500/20 text-yellow-300"
        />
        <StatCard
          title="Financial"
          value={financialCount}
          subtitle="Card, IFSC, UPI"
          icon={CreditCard}
          accentClass="bg-orange-500/20 text-orange-300"
        />
        <StatCard
          title="Digital"
          value={digitalCount}
          subtitle="IP, URL, keys"
          icon={KeyRound}
          accentClass="bg-purple-500/20 text-purple-300"
        />
        <StatCard
          title="Sanitized"
          value={sanitizationPercentage}
          suffix="%"
          subtitle="Active masked"
          icon={CheckCircle2}
          accentClass="bg-emerald-500/20 text-emerald-300"
          borderClass={sanitizationPercentage === 100 && totalDetections > 0 ? 'border-emerald-500/35' : ''}
        />
      </div>

      {/* Charts + Smart Privacy Risk Score Row */}
      <div className="mt-4 grid gap-4 lg:grid-cols-12">
        {/* Smart Privacy Risk Score Card */}
        <div className="glass-card flex flex-col justify-between rounded-2xl p-5 lg:col-span-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-white">Smart Privacy Risk Score</h3>
              <p className="text-xs text-slate-400">Weighted by PII severity & unredacted count</p>
            </div>
            <span className="rounded-lg border border-slate-700 bg-slate-900/80 px-2.5 py-1 font-mono text-xs text-slate-300">
              Initial: {initialRiskScore}
            </span>
          </div>

          <div className="my-4 flex items-center gap-6">
            <div className="relative flex h-28 w-28 shrink-0 items-center justify-center">
              <svg className="h-28 w-28 -rotate-90 transform" viewBox="0 0 100 100">
                <circle
                  cx="50"
                  cy="50"
                  r={radius}
                  stroke="rgba(51,65,85,0.55)"
                  strokeWidth="9"
                  fill="transparent"
                />
                <circle
                  cx="50"
                  cy="50"
                  r={radius}
                  stroke={ringColor}
                  strokeWidth="9"
                  strokeLinecap="round"
                  fill="transparent"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  className="transition-all duration-500 ease-out"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-2xl font-extrabold text-white">{animatedRisk}</span>
                <span className="text-[10px] uppercase tracking-wider text-slate-400">/ 100</span>
              </div>
            </div>

            <div className="space-y-2 text-xs">
              <p className={`text-sm font-semibold ${riskLevel.color}`}>{riskLevel.label}</p>
              <p className="text-slate-400 leading-relaxed">
                {totalDetections === 0
                  ? 'Paste text or upload a .txt/.csv file to evaluate privacy exposure.'
                  : currentRiskScore === 0
                    ? 'All active sensitive items are masked. Output is ready for safe export.'
                    : `Redact remaining unmasked items to drive exposure risk down to 0.`}
              </p>
            </div>
          </div>

          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-blue-500 transition-all duration-500"
              style={{ width: `${sanitizationPercentage}%` }}
            />
          </div>
        </div>

        {/* Category Distribution Bar Chart */}
        <div className="glass-card rounded-2xl p-5 lg:col-span-4">
          <h3 className="text-sm font-semibold text-white">Detection Breakdown by Color Group</h3>
          <p className="mb-4 text-xs text-slate-400">Matches visual highlight colors in workspace</p>

          <div className="space-y-3.5">
            {colorBuckets.map((bucket) => {
              const pct = totalDetections > 0 ? Math.round((bucket.count / maxBucket) * 100) : 0;
              return (
                <div key={bucket.key}>
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <span className="flex items-center gap-2 font-medium text-slate-200">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: bucket.color }}
                      />
                      {bucket.label}
                    </span>
                    <span className="font-mono font-semibold text-slate-300">{bucket.count}</span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-800/90">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${bucket.count === 0 ? 0 : Math.max(6, pct)}%`,
                        backgroundColor: bucket.color,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Top Detected Entity Types */}
        <div className="glass-card rounded-2xl p-5 lg:col-span-4">
          <h3 className="text-sm font-semibold text-white">Top Sensitive Entity Types</h3>
          <p className="mb-4 text-xs text-slate-400">Frequency of classified patterns in current scan</p>

          {topTypes.length === 0 ? (
            <div className="flex h-36 items-center justify-center rounded-xl border border-dashed border-slate-800 text-center text-xs text-slate-500">
              No sensitive patterns detected yet.
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2.5">
              {topTypes.map(([label, count]) => (
                <div
                  key={label}
                  className="flex items-center justify-between rounded-xl border border-slate-800/80 bg-slate-900/60 px-3 py-2.5"
                >
                  <span className="truncate pr-2 text-xs font-medium text-slate-300" title={label}>
                    {label}
                  </span>
                  <span className="rounded-md bg-blue-500/15 px-2 py-0.5 font-mono text-xs font-bold text-blue-300">
                    {count}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
