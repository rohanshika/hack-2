import React, { useMemo, useState } from 'react';
import {
  CheckSquare,
  Square,
  ShieldCheck,
  EyeOff,
  RotateCcw,
  Info,
  Search,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { HIGHLIGHT_GROUPS } from '../engine/constants.js';

export default function DetectionsSidePanel({
  detections,
  selectedIds,
  redactedIds,
  ignoredIds,
  focusedId,
  onToggleSelect,
  onSelectAllFiltered,
  onClearSelection,
  onToggleRedactSingle,
  onToggleIgnoreSingle,
  onFocusDetection,
  hasScanned,
}) {
  const [groupFilter, setGroupFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredDetections = useMemo(() => {
    return detections.filter((det) => {
      if (groupFilter !== 'all' && det.colorGroup !== groupFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          det.label.toLowerCase().includes(q) ||
          det.value.toLowerCase().includes(q) ||
          det.explanation.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [detections, groupFilter, searchQuery]);

  const filterTabs = [
    { id: 'all', label: 'All', count: detections.length },
    { id: 'critical', label: 'Critical', count: detections.filter((d) => d.colorGroup === 'critical').length },
    { id: 'financial', label: 'Financial', count: detections.filter((d) => d.colorGroup === 'financial').length },
    { id: 'personal', label: 'Personal', count: detections.filter((d) => d.colorGroup === 'personal').length },
    { id: 'digital', label: 'Digital', count: detections.filter((d) => d.colorGroup === 'digital').length },
  ];

  const allFilteredSelected =
    filteredDetections.length > 0 &&
    filteredDetections.every((d) => selectedIds.has(d.id));

  return (
    <aside className="glass-card flex h-full flex-col rounded-2xl p-4 sm:p-5">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-bold text-white">Detection Review Panel</h3>
          <p className="text-xs text-slate-400">
            Inspect confidence, explanations & review items before redacting
          </p>
        </div>
        <span className="rounded-lg border border-slate-700 bg-slate-900/80 px-2.5 py-1 font-mono text-xs font-semibold text-blue-300">
          {detections.length} found
        </span>
      </div>

      {/* Category Legend / Filter Pills with Tooltips */}
      <div className="mb-3 flex flex-wrap gap-1.5">
        {filterTabs.map((tab) => {
          const groupMeta = HIGHLIGHT_GROUPS[tab.id];
          const active = groupFilter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setGroupFilter(tab.id)}
              title={groupMeta ? groupMeta.description : 'Show all detected PII items'}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
                active
                  ? 'border-blue-500/60 bg-blue-500/20 text-white'
                  : 'border-slate-800 bg-slate-900/60 text-slate-400 hover:bg-slate-800 hover:text-slate-200'
              }`}
            >
              {groupMeta && <span className={`h-2 w-2 rounded-full ${groupMeta.dotClass}`} />}
              <span>{tab.label}</span>
              <span className="font-mono text-[11px] opacity-80">({tab.count})</span>
            </button>
          );
        })}
      </div>

      {/* Search + Batch Select Controls */}
      {detections.length > 0 && (
        <div className="mb-3 flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter detections..."
              className="w-full rounded-xl border border-slate-800 bg-slate-950/70 py-1.5 pl-8 pr-3 text-xs text-slate-200 placeholder-slate-500 focus:border-blue-500/60 focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={() =>
              allFilteredSelected
                ? onClearSelection()
                : onSelectAllFiltered(filteredDetections.map((d) => d.id))
            }
            className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-900/70 px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:bg-slate-800"
          >
            {allFilteredSelected ? (
              <CheckSquare className="h-3.5 w-3.5 text-blue-400" />
            ) : (
              <Square className="h-3.5 w-3.5" />
            )}
            <span>{allFilteredSelected ? 'None' : 'All'}</span>
          </button>
        </div>
      )}

      {/* Detections List */}
      <div className="flex-1 space-y-2.5 overflow-y-auto pr-1" style={{ maxHeight: '560px' }}>
        {detections.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-800 bg-slate-950/40 px-4 py-12 text-center">
            {hasScanned ? (
              <>
                <ShieldCheck className="mb-2.5 h-9 w-9 text-emerald-400" />
                <p className="text-sm font-semibold text-emerald-200">No PII Detected</p>
                <p className="mt-1 max-w-xs text-xs text-slate-400">
                  No matching sensitive patterns were found in the current text. Pattern-based name/address checks may not catch unformatted entries—please double-check manually.
                </p>
              </>
            ) : (
              <>
                <AlertTriangle className="mb-2.5 h-8 w-8 text-slate-500" />
                <p className="text-sm font-medium text-slate-300">Ready to Scan</p>
                <p className="mt-1 max-w-xs text-xs text-slate-500">
                  Paste text or upload a file and click &ldquo;Scan Data&rdquo; to inspect detected items here.
                </p>
              </>
            )}
          </div>
        ) : filteredDetections.length === 0 ? (
          <div className="rounded-xl border border-slate-800 bg-slate-950/40 p-6 text-center text-xs text-slate-400">
            No detections match the active filter.
          </div>
        ) : (
          filteredDetections.map((det) => {
            const group = HIGHLIGHT_GROUPS[det.colorGroup] || HIGHLIGHT_GROUPS.digital;
            const isSelected = selectedIds.has(det.id);
            const isRedacted = redactedIds.has(det.id);
            const isIgnored = ignoredIds.has(det.id);
            const isFocused = focusedId === det.id;

            return (
              <div
                key={det.id}
                onClick={() => onFocusDetection(det.id)}
                className={`rounded-xl border p-3 transition-all cursor-pointer ${
                  isFocused
                    ? 'border-blue-400/70 bg-slate-900/95 ring-1 ring-blue-400/40'
                    : isIgnored
                      ? 'border-slate-800/60 bg-slate-950/50 opacity-60'
                      : 'border-slate-800 bg-slate-900/65 hover:border-slate-700'
                }`}
              >
                {/* Header Row */}
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleSelect(det.id);
                      }}
                      className="text-slate-400 hover:text-blue-400"
                      aria-label={`Select ${det.label}`}
                    >
                      {isSelected ? (
                        <CheckSquare className="h-4 w-4 text-blue-400" />
                      ) : (
                        <Square className="h-4 w-4" />
                      )}
                    </button>

                    <span
                      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-semibold ${group.badgeClass}`}
                      title={det.tooltip}
                    >
                      {det.label}
                      <Info className="h-3 w-3 opacity-75" />
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {isRedacted && !isIgnored && (
                      <span className="inline-flex items-center gap-1 rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-300">
                        <CheckCircle2 className="h-3 w-3" />
                        Redacted
                      </span>
                    )}
                    {isIgnored && (
                      <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-semibold text-slate-400">
                        Ignored
                      </span>
                    )}
                  </div>
                </div>

                {/* Detected Value */}
                <div className="mt-2 rounded-lg bg-slate-950/80 px-2.5 py-1.5 font-mono text-xs text-slate-200 break-all">
                  {det.value}
                </div>

                {/* Confidence & Validation */}
                <div className="mt-2 flex items-center justify-between gap-2 text-[11px]">
                  <span className="text-slate-400">{det.validationStatus}</span>
                  <span className="font-mono font-semibold text-blue-300">
                    {det.confidence}% confidence
                  </span>
                </div>
                <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-blue-500 to-purple-500"
                    style={{ width: `${det.confidence}%` }}
                  />
                </div>

                {/* Explanation */}
                <p className="mt-2 text-[11px] leading-relaxed text-slate-400">
                  {det.explanation}
                </p>

                {/* Row Actions */}
                <div className="mt-2.5 flex items-center gap-2">
                  <button
                    type="button"
                    disabled={isIgnored}
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleRedactSingle(det.id);
                    }}
                    className={`inline-flex flex-1 items-center justify-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-semibold transition-colors disabled:opacity-40 ${
                      isRedacted
                        ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25'
                        : 'border-blue-500/40 bg-blue-500/15 text-blue-200 hover:bg-blue-500/25'
                    }`}
                  >
                    <EyeOff className="h-3 w-3" />
                    <span>{isRedacted ? 'Unredact' : 'Redact'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleIgnoreSingle(det.id);
                    }}
                    className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-700 bg-slate-900/70 px-2.5 py-1 text-[11px] font-semibold text-slate-300 hover:bg-slate-800"
                  >
                    {isIgnored ? (
                      <>
                        <RotateCcw className="h-3 w-3" />
                        <span>Restore</span>
                      </>
                    ) : (
                      <span>Ignore</span>
                    )}
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </aside>
  );
}
