import React, { useMemo, useState } from 'react';
import {
  EyeOff,
  CheckCheck,
  Undo2,
  Ban,
  Copy,
  Check,
  Download,
  FileSpreadsheet,
  FileJson,
  Columns2,
  History,
  Table2,
  FileText,
} from 'lucide-react';
import { HIGHLIGHT_GROUPS, REDACTION_METHODS } from '../engine/constants.js';
import { parseCSV } from '../engine/csv.js';
import { getReplacementText } from '../engine/redactor.js';

const MAX_HIGHLIGHT_CHARS = 120000;

function HighlightedOriginalText({ rawText, detections, ignoredIds, focusedId, onFocusDetection }) {
  if (!rawText) {
    return (
      <div className="flex h-64 items-center justify-center text-xs text-slate-500">
        No input text loaded yet.
      </div>
    );
  }

  const truncated = rawText.length > MAX_HIGHLIGHT_CHARS;
  const displaySlice = truncated ? rawText.slice(0, MAX_HIGHLIGHT_CHARS) : rawText;

  const segments = [];
  let cursor = 0;

  for (const det of detections) {
    if (det.start >= displaySlice.length) break;
    const safeEnd = Math.min(det.end, displaySlice.length);
    if (det.start < cursor) continue;

    if (det.start > cursor) {
      segments.push({ type: 'plain', text: displaySlice.slice(cursor, det.start), key: `p_${cursor}` });
    }

    segments.push({
      type: 'pii',
      det,
      text: displaySlice.slice(det.start, safeEnd),
      key: det.id,
    });
    cursor = safeEnd;
  }

  if (cursor < displaySlice.length) {
    segments.push({ type: 'plain', text: displaySlice.slice(cursor), key: `p_${cursor}` });
  }

  return (
    <div className="whitespace-pre-wrap break-words font-mono text-xs leading-relaxed text-slate-200 sm:text-[13px]">
      {segments.map((seg) => {
        if (seg.type === 'plain') {
          return <React.Fragment key={seg.key}>{seg.text}</React.Fragment>;
        }
        const group = HIGHLIGHT_GROUPS[seg.det.colorGroup] || HIGHLIGHT_GROUPS.digital;
        const isIgnored = ignoredIds.has(seg.det.id);
        const isFocused = focusedId === seg.det.id;

        return (
          <mark
            key={seg.key}
            onClick={() => onFocusDetection(seg.det.id)}
            title={`${seg.det.label} (${seg.det.confidence}% confidence) — ${seg.det.explanation}`}
            className={`cursor-pointer rounded px-1 py-0.5 transition-all ${
              isIgnored
                ? 'bg-slate-800/70 text-slate-400 line-through'
                : group.highlightClass
            } ${isFocused ? 'ring-2 ring-white/80' : ''}`}
          >
            {seg.text}
          </mark>
        );
      })}
      {truncated && (
        <div className="mt-4 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 font-sans text-xs text-amber-200">
          Preview truncated at {MAX_HIGHLIGHT_CHARS.toLocaleString()} characters to keep browser rendering responsive. Full-file scanning and exports remain 100% complete.
        </div>
      )}
    </div>
  );
}

function SanitizedPreviewText({ rawText, detections, redactedIds, method, customText }) {
  if (!rawText) {
    return (
      <div className="flex h-64 items-center justify-center text-xs text-slate-500">
        Sanitized output will appear here.
      </div>
    );
  }

  const truncated = rawText.length > MAX_HIGHLIGHT_CHARS;
  const displaySlice = truncated ? rawText.slice(0, MAX_HIGHLIGHT_CHARS) : rawText;

  const active = detections
    .filter((d) => redactedIds.has(d.id) && d.start < displaySlice.length)
    .sort((a, b) => a.start - b.start);

  const segments = [];
  let cursor = 0;

  for (const det of active) {
    if (det.start < cursor) continue;
    if (det.start > cursor) {
      segments.push({ type: 'plain', text: displaySlice.slice(cursor, det.start), key: `sp_${cursor}` });
    }
    segments.push({
      type: 'masked',
      text: getReplacementText(det, method, customText),
      label: det.label,
      key: `sm_${det.id}`,
    });
    cursor = Math.min(det.end, displaySlice.length);
  }

  if (cursor < displaySlice.length) {
    segments.push({ type: 'plain', text: displaySlice.slice(cursor), key: `sp_${cursor}` });
  }

  return (
    <div className="whitespace-pre-wrap break-words font-mono text-xs leading-relaxed text-slate-200 sm:text-[13px]">
      {segments.map((seg) =>
        seg.type === 'plain' ? (
          <React.Fragment key={seg.key}>{seg.text}</React.Fragment>
        ) : (
          <span
            key={seg.key}
            title={`Redacted ${seg.label}`}
            className="rounded border border-emerald-500/40 bg-emerald-500/15 px-1 py-0.5 font-semibold text-emerald-300"
          >
            {seg.text}
          </span>
        )
      )}
      {truncated && (
        <div className="mt-4 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 font-sans text-xs text-amber-200">
          Preview truncated at {MAX_HIGHLIGHT_CHARS.toLocaleString()} characters. Exported files include the entire sanitized dataset.
        </div>
      )}
    </div>
  );
}

export default function ResultsPanel({
  rawText,
  sanitizedText,
  sanitizedCsvText,
  isCsv,
  detections,
  selectedIds,
  redactedIds,
  ignoredIds,
  focusedId,
  onFocusDetection,
  redactionMethod,
  onChangeMethod,
  customReplacement,
  onChangeCustomReplacement,
  onRedactAll,
  onRedactSelected,
  onIgnoreSelected,
  onUndo,
  canUndo,
  redactionHistory,
  onCopySanitized,
  onDownloadTxt,
  onDownloadCsv,
  onDownloadReport,
}) {
  const [mobileView, setMobileView] = useState('split'); // 'original' | 'sanitized' | 'split'
  const [copied, setCopied] = useState(false);
  const [showCsvTable, setShowCsvTable] = useState(false);
  const [showHistory, setShowHistory] = useState(false);

  const csvRows = useMemo(() => {
    if (!showCsvTable || !sanitizedCsvText) return [];
    return parseCSV(sanitizedCsvText).slice(0, 50);
  }, [showCsvTable, sanitizedCsvText]);

  const handleCopy = async () => {
    const ok = await onCopySanitized();
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="glass-card flex h-full flex-col rounded-2xl p-4 sm:p-5">
      {/* Redaction Controls Bar */}
      <div className="mb-4 rounded-2xl border border-slate-800 bg-slate-950/60 p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-white">Redaction Engine Controls</h3>
            <p className="text-xs text-slate-400">Choose masking style and apply selectively or globally</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onRedactAll}
              disabled={detections.length === 0}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 px-3.5 py-2 text-xs font-semibold text-white shadow hover:from-emerald-500 hover:to-teal-500 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <CheckCheck className="h-3.5 w-3.5" />
              <span>Redact All</span>
            </button>

            <button
              type="button"
              onClick={onRedactSelected}
              disabled={selectedIds.size === 0}
              className="inline-flex items-center gap-1.5 rounded-xl border border-blue-500/40 bg-blue-500/15 px-3 py-2 text-xs font-semibold text-blue-200 hover:bg-blue-500/25 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <EyeOff className="h-3.5 w-3.5" />
              <span>Redact Selected ({selectedIds.size})</span>
            </button>

            <button
              type="button"
              onClick={onIgnoreSelected}
              disabled={selectedIds.size === 0}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Ban className="h-3.5 w-3.5" />
              <span>Ignore Selected</span>
            </button>

            <button
              type="button"
              onClick={onUndo}
              disabled={!canUndo}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Undo2 className="h-3.5 w-3.5" />
              <span>Undo</span>
            </button>
          </div>
        </div>

        {/* Method Selector */}
        <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {REDACTION_METHODS.map((m) => {
            const active = redactionMethod === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => onChangeMethod(m.id)}
                title={m.description}
                className={`rounded-xl border p-2.5 text-left transition-all ${
                  active
                    ? 'border-blue-500/70 bg-blue-500/15 text-white'
                    : 'border-slate-800 bg-slate-900/50 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                }`}
              >
                <div className="text-xs font-semibold">{m.label}</div>
                <div className="mt-0.5 truncate font-mono text-[11px] text-slate-400">{m.example}</div>
              </button>
            );
          })}
        </div>

        {redactionMethod === 'custom' && (
          <div className="mt-2.5 flex items-center gap-2">
            <label htmlFor="custom-mask-input" className="text-xs font-medium text-slate-300">
              Custom Replacement Text:
            </label>
            <input
              id="custom-mask-input"
              type="text"
              value={customReplacement}
              onChange={(e) => onChangeCustomReplacement(e.target.value)}
              placeholder="[MASKED]"
              className="flex-1 max-w-xs rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 font-mono text-xs text-white focus:border-blue-400 focus:outline-none"
            />
          </div>
        )}
      </div>

      {/* Color Legend + Mobile View Switcher */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-300">
          {Object.values(HIGHLIGHT_GROUPS).map((g) => (
            <span key={g.id} className="inline-flex items-center gap-1.5" title={g.description}>
              <span className={`h-2.5 w-2.5 rounded-full ${g.dotClass}`} />
              <span>{g.shortLabel}</span>
            </span>
          ))}
        </div>

        <div className="flex items-center gap-2">
          {isCsv && (
            <button
              type="button"
              onClick={() => setShowCsvTable((prev) => !prev)}
              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium ${
                showCsvTable
                  ? 'border-purple-500/50 bg-purple-500/15 text-purple-200'
                  : 'border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800'
              }`}
            >
              <Table2 className="h-3.5 w-3.5" />
              <span>{showCsvTable ? 'Text View' : 'CSV Grid Preview'}</span>
            </button>
          )}

          {/* Responsive View Toggle */}
          <div className="inline-flex rounded-lg border border-slate-800 bg-slate-950/80 p-0.5 lg:hidden">
            <button
              type="button"
              onClick={() => setMobileView('original')}
              className={`rounded-md px-2.5 py-1 text-xs font-medium ${
                mobileView === 'original' ? 'bg-blue-600 text-white' : 'text-slate-400'
              }`}
            >
              Original
            </button>
            <button
              type="button"
              onClick={() => setMobileView('sanitized')}
              className={`rounded-md px-2.5 py-1 text-xs font-medium ${
                mobileView === 'sanitized' ? 'bg-emerald-600 text-white' : 'text-slate-400'
              }`}
            >
              Sanitized
            </button>
            <button
              type="button"
              onClick={() => setMobileView('split')}
              className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium ${
                mobileView === 'split' ? 'bg-slate-700 text-white' : 'text-slate-400'
              }`}
            >
              <Columns2 className="h-3 w-3" />
              Split
            </button>
          </div>
        </div>
      </div>

      {/* Side-by-Side Comparison Panels */}
      <div className={`grid flex-1 gap-4 ${mobileView === 'split' ? 'lg:grid-cols-2' : 'grid-cols-1'}`}>
        {/* LEFT PANEL: Original Highlighted */}
        {(mobileView === 'split' || mobileView === 'original') && (
          <div className="flex flex-col rounded-2xl border border-slate-800 bg-[#050a1a]/90">
            <div className="flex items-center justify-between border-b border-slate-800/80 px-4 py-2.5">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                Original Text (Color-Coded PII)
              </span>
              <span className="font-mono text-[11px] text-slate-500">
                {detections.length} highlights
              </span>
            </div>
            <div className="flex-1 overflow-y-auto p-4" style={{ maxHeight: '420px' }}>
              <HighlightedOriginalText
                rawText={rawText}
                detections={detections}
                ignoredIds={ignoredIds}
                focusedId={focusedId}
                onFocusDetection={onFocusDetection}
              />
            </div>
          </div>
        )}

        {/* RIGHT PANEL: Sanitized Output */}
        {(mobileView === 'split' || mobileView === 'sanitized') && (
          <div className="flex flex-col rounded-2xl border border-emerald-500/25 bg-[#041019]/90">
            <div className="flex items-center justify-between border-b border-emerald-500/20 px-4 py-2.5">
              <span className="text-xs font-semibold uppercase tracking-wider text-emerald-300">
                Sanitized Output Preview
              </span>
              <span className="font-mono text-[11px] text-emerald-400/80">
                {redactedIds.size} masked
              </span>
            </div>
            <div className="flex-1 overflow-y-auto p-4" style={{ maxHeight: '420px' }}>
              {showCsvTable && isCsv && csvRows.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left font-mono text-xs">
                    <thead>
                      <tr className="border-b border-slate-700 bg-slate-900/80 text-slate-300">
                        {csvRows[0].map((col, idx) => (
                          <th key={idx} className="px-2.5 py-2 font-semibold">
                            {col}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {csvRows.slice(1).map((row, rIdx) => (
                        <tr key={rIdx} className="border-b border-slate-800/70 text-slate-300">
                          {row.map((cell, cIdx) => (
                            <td key={cIdx} className="px-2.5 py-1.5 whitespace-nowrap">
                              {cell}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <SanitizedPreviewText
                  rawText={rawText}
                  detections={detections}
                  redactedIds={redactedIds}
                  method={redactionMethod}
                  customText={customReplacement}
                />
              )}
            </div>
          </div>
        )}
      </div>

      {/* Export Options Bar */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 pt-4">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCopy}
            disabled={!sanitizedText}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{copied ? 'Copied!' : 'Copy Sanitized Text'}</span>
          </button>

          <button
            type="button"
            onClick={onDownloadTxt}
            disabled={!sanitizedText}
            className="inline-flex items-center gap-1.5 rounded-xl border border-blue-500/40 bg-blue-500/15 px-3.5 py-2 text-xs font-semibold text-blue-200 hover:bg-blue-500/25 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <FileText className="h-3.5 w-3.5" />
            <span>Download .TXT</span>
          </button>

          <button
            type="button"
            onClick={onDownloadCsv}
            disabled={!sanitizedCsvText}
            className="inline-flex items-center gap-1.5 rounded-xl border border-purple-500/40 bg-purple-500/15 px-3.5 py-2 text-xs font-semibold text-purple-200 hover:bg-purple-500/25 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            <span>Download .CSV</span>
          </button>

          <button
            type="button"
            onClick={onDownloadReport}
            disabled={!rawText}
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3.5 py-2 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/25 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <FileJson className="h-3.5 w-3.5" />
            <span>Download Audit Report</span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => setShowHistory((prev) => !prev)}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900/60 px-3 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800"
        >
          <History className="h-3.5 w-3.5 text-slate-400" />
          <span>Redaction History ({redactionHistory.length})</span>
        </button>
      </div>

      {/* Session Redaction History */}
      {showHistory && (
        <div className="mt-3 rounded-xl border border-slate-800 bg-slate-950/70 p-3">
          <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
            Session Redaction Audit Log (Zero PII Recorded)
          </h4>
          {redactionHistory.length === 0 ? (
            <p className="text-xs text-slate-500">No redaction actions recorded yet in this session.</p>
          ) : (
            <ul className="max-h-36 space-y-1.5 overflow-y-auto text-xs">
              {redactionHistory.map((entry) => (
                <li key={entry.id} className="flex items-center justify-between gap-2 rounded-lg bg-slate-900/70 px-2.5 py-1.5">
                  <span className="text-slate-200">{entry.action}</span>
                  <span className="font-mono text-[11px] text-slate-400">
                    {entry.timestamp} • {entry.count} item(s)
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
