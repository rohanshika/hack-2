import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Info, X } from 'lucide-react';

import Header from './components/Header.jsx';
import HeroSection from './components/HeroSection.jsx';
import AnalyticsDashboard from './components/AnalyticsDashboard.jsx';
import InputWorkspace from './components/InputWorkspace.jsx';
import DetectionsSidePanel from './components/DetectionsSidePanel.jsx';
import ResultsPanel from './components/ResultsPanel.jsx';
import PrivacyCenter from './components/PrivacyCenter.jsx';
import HowItWorksAndAbout from './components/HowItWorksAndAbout.jsx';

import { detectPII } from './engine/detector.js';
import { sanitizeText } from './engine/redactor.js';
import { sanitizeCSVPreservingStructure } from './engine/csv.js';
import { computeAnalytics, buildSanitizationReport } from './engine/scoring.js';
import { SAMPLE_TEXT_DATA, SAMPLE_CSV_DATA } from './engine/sampleData.js';

function triggerDownload(filename, content, mimeType = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export default function App() {
  const [rawText, setRawText] = useState('');
  const [fileMeta, setFileMeta] = useState(null);
  const [detections, setDetections] = useState([]);
  const [selectedIds, setSelectedIds] = useState(() => new Set());
  const [redactedIds, setRedactedIds] = useState(() => new Set());
  const [ignoredIds, setIgnoredIds] = useState(() => new Set());
  const [focusedId, setFocusedId] = useState(null);

  const [redactionMethod, setRedactionMethod] = useState('category');
  const [customReplacement, setCustomReplacement] = useState('[MASKED]');
  const [undoStack, setUndoStack] = useState([]);
  const [redactionHistory, setRedactionHistory] = useState([]);

  const [customRules, setCustomRules] = useState([]);
  const [liveScan, setLiveScan] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [hasScanned, setHasScanned] = useState(false);
  const [toast, setToast] = useState(null);

  const showToast = useCallback((message, tone = 'success') => {
    setToast({ message, tone, id: Date.now() });
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(null), 3800);
    return () => clearTimeout(timer);
  }, [toast]);

  const executeScan = useCallback(
    (textToScan, rules = customRules, { silent = false } = {}) => {
      if (!textToScan || !textToScan.trim()) {
        setDetections([]);
        setSelectedIds(new Set());
        setRedactedIds(new Set());
        setIgnoredIds(new Set());
        setHasScanned(true);
        if (!silent) {
          showToast('Input is empty. Paste text or load a sample dataset to scan.', 'info');
        }
        return;
      }

      setIsScanning(true);
      // Use micro-timeout so the scanning animation renders smoothly
      setTimeout(() => {
        const found = detectPII(textToScan, rules);
        setDetections(found);
        setSelectedIds(new Set(found.map((d) => d.id)));
        setRedactedIds(new Set());
        setIgnoredIds(new Set());
        setUndoStack([]);
        setFocusedId(found[0]?.id || null);
        setHasScanned(true);
        setIsScanning(false);

        if (!silent) {
          if (found.length === 0) {
            showToast('Scan complete — no sensitive PII patterns detected.', 'info');
          } else {
            showToast(`Scan complete — ${found.length} sensitive item(s) detected locally.`, 'success');
          }
        }
      }, silent ? 40 : 280);
    },
    [customRules, showToast]
  );

  // Debounced live scanning when enabled
  useEffect(() => {
    if (!liveScan) return undefined;
    const handle = setTimeout(() => {
      executeScan(rawText, customRules, { silent: true });
    }, 300);
    return () => clearTimeout(handle);
  }, [rawText, customRules, liveScan, executeScan]);

  const pushHistorySnapshot = useCallback((actionLabel, count) => {
    setUndoStack((prev) => [
      ...prev.slice(-19),
      {
        redactedIds: new Set(redactedIds),
        ignoredIds: new Set(ignoredIds),
      },
    ]);
    setRedactionHistory((prev) => [
      {
        id: `${Date.now()}_${Math.random()}`,
        action: actionLabel,
        count,
        timestamp: new Date().toLocaleTimeString(),
      },
      ...prev.slice(0, 29),
    ]);
  }, [redactedIds, ignoredIds]);

  const handleClear = () => {
    setRawText('');
    setFileMeta(null);
    setDetections([]);
    setSelectedIds(new Set());
    setRedactedIds(new Set());
    setIgnoredIds(new Set());
    setFocusedId(null);
    setUndoStack([]);
    setRedactionHistory([]);
    setHasScanned(false);
    showToast('Workspace cleared. All held input and detection data wiped from memory.', 'info');
  };

  const handleFileLoaded = (content, meta) => {
    setRawText(content);
    setFileMeta(meta);
    executeScan(content, customRules);
  };

  const handleLoadSampleText = () => {
    setRawText(SAMPLE_TEXT_DATA);
    setFileMeta(null);
    executeScan(SAMPLE_TEXT_DATA, customRules);
    document.getElementById('workspace')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleLoadSampleCsv = () => {
    setRawText(SAMPLE_CSV_DATA);
    setFileMeta({
      name: 'synthetic_customers_demo.csv',
      size: SAMPLE_CSV_DATA.length,
      isCsv: true,
    });
    executeScan(SAMPLE_CSV_DATA, customRules);
    document.getElementById('workspace')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleRedactAll = () => {
    const activeIds = detections.filter((d) => !ignoredIds.has(d.id)).map((d) => d.id);
    if (activeIds.length === 0) return;
    pushHistorySnapshot(`Redacted all active detections (${redactionMethod})`, activeIds.length);
    setRedactedIds(new Set(activeIds));
    showToast(`Redacted ${activeIds.length} detection(s) using ${redactionMethod} masking.`, 'success');
  };

  const handleRedactSelected = () => {
    const targets = Array.from(selectedIds).filter((id) => !ignoredIds.has(id));
    if (targets.length === 0) return;
    pushHistorySnapshot(`Redacted selected items (${redactionMethod})`, targets.length);
    setRedactedIds((prev) => {
      const next = new Set(prev);
      targets.forEach((id) => next.add(id));
      return next;
    });
    showToast(`Redacted ${targets.length} selected item(s).`, 'success');
  };

  const handleIgnoreSelected = () => {
    const targets = Array.from(selectedIds);
    if (targets.length === 0) return;
    pushHistorySnapshot('Ignored selected detections', targets.length);
    setIgnoredIds((prev) => {
      const next = new Set(prev);
      targets.forEach((id) => next.add(id));
      return next;
    });
    setRedactedIds((prev) => {
      const next = new Set(prev);
      targets.forEach((id) => next.delete(id));
      return next;
    });
    showToast(`Ignored ${targets.length} detection(s).`, 'info');
  };

  const handleToggleRedactSingle = (id) => {
    if (ignoredIds.has(id)) return;
    const currentlyRedacted = redactedIds.has(id);
    pushHistorySnapshot(currentlyRedacted ? 'Unredacted 1 item' : `Redacted 1 item (${redactionMethod})`, 1);
    setRedactedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleToggleIgnoreSingle = (id) => {
    const currentlyIgnored = ignoredIds.has(id);
    pushHistorySnapshot(currentlyIgnored ? 'Restored ignored item' : 'Ignored 1 item', 1);
    setIgnoredIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
    if (!currentlyIgnored) {
      setRedactedIds((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    }
  };

  const handleUndo = () => {
    if (undoStack.length === 0) return;
    const previous = undoStack[undoStack.length - 1];
    setUndoStack((prev) => prev.slice(0, -1));
    setRedactedIds(previous.redactedIds);
    setIgnoredIds(previous.ignoredIds);
    setRedactionHistory((prev) => [
      {
        id: `${Date.now()}_undo`,
        action: 'Undid last redaction action',
        count: 1,
        timestamp: new Date().toLocaleTimeString(),
      },
      ...prev.slice(0, 29),
    ]);
    showToast('Reverted last redaction action.', 'info');
  };

  const isCsv = Boolean(fileMeta?.isCsv);

  const sanitizedText = useMemo(
    () => sanitizeText(rawText, detections, redactedIds, redactionMethod, customReplacement),
    [rawText, detections, redactedIds, redactionMethod, customReplacement]
  );

  const sanitizedCsvText = useMemo(() => {
    if (!rawText) return '';
    if (isCsv) {
      return sanitizeCSVPreservingStructure(
        rawText,
        detections,
        redactedIds,
        redactionMethod,
        customReplacement,
        customRules
      );
    }
    return sanitizedText;
  }, [rawText, isCsv, detections, redactedIds, redactionMethod, customReplacement, customRules, sanitizedText]);

  const analytics = useMemo(
    () => computeAnalytics(rawText, detections, redactedIds, ignoredIds),
    [rawText, detections, redactedIds, ignoredIds]
  );

  const handleCopySanitized = async () => {
    const output = isCsv ? sanitizedCsvText : sanitizedText;
    if (!output) return false;
    try {
      await navigator.clipboard.writeText(output);
      showToast('Sanitized text copied to clipboard.', 'success');
      return true;
    } catch {
      showToast('Clipboard permission unavailable in this context.', 'info');
      return false;
    }
  };

  const handleDownloadTxt = () => {
    const baseName = fileMeta?.name ? fileMeta.name.replace(/\.[^/.]+$/, '') : 'sanitized_output';
    triggerDownload(`${baseName}_sanitized.txt`, sanitizedText, 'text/plain;charset=utf-8');
    showToast('Downloaded sanitized .TXT file.', 'success');
  };

  const handleDownloadCsv = () => {
    const baseName = fileMeta?.name ? fileMeta.name.replace(/\.[^/.]+$/, '') : 'sanitized_output';
    triggerDownload(`${baseName}_sanitized.csv`, sanitizedCsvText, 'text/csv;charset=utf-8');
    showToast('Downloaded sanitized .CSV file with preserved structure.', 'success');
  };

  const handleDownloadReport = () => {
    const report = buildSanitizationReport({
      analytics,
      detections,
      redactedIds,
      ignoredIds,
      redactionMethod,
      fileMeta,
    });
    triggerDownload(
      `privacyguard_audit_report_${Date.now()}.json`,
      JSON.stringify(report, null, 2),
      'application/json;charset=utf-8'
    );
    showToast('Downloaded privacy-safe sanitization report (zero PII included).', 'success');
  };

  const navigateTo = (sectionId) => {
    if (sectionId === 'top') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Header onNavigate={navigateTo} />

      {/* Floating Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex max-w-sm items-center gap-2.5 rounded-2xl border border-slate-700 bg-slate-900/95 px-4 py-3 text-xs font-medium text-slate-100 shadow-2xl backdrop-blur-xl">
          {toast.tone === 'success' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
          ) : (
            <Info className="h-4 w-4 shrink-0 text-blue-400" />
          )}
          <span className="flex-1">{toast.message}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="text-slate-400 hover:text-white"
            aria-label="Dismiss notification"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      <main className="flex-1">
        <HeroSection
          onStartSanitizing={() => navigateTo('workspace')}
          onExploreFeatures={() => navigateTo('how-it-works')}
          onLoadDemo={handleLoadSampleText}
        />

        <AnalyticsDashboard analytics={analytics} detections={detections} />

        <InputWorkspace
          rawText={rawText}
          onTextChange={(val) => {
            setRawText(val);
            if (!val) setFileMeta(null);
          }}
          fileMeta={fileMeta}
          onFileLoaded={handleFileLoaded}
          onClear={handleClear}
          onLoadSampleText={handleLoadSampleText}
          onLoadSampleCsv={handleLoadSampleCsv}
          onScan={() => executeScan(rawText, customRules)}
          isScanning={isScanning}
          liveScan={liveScan}
          onToggleLiveScan={setLiveScan}
          customRules={customRules}
          onAddCustomRule={(rule) => setCustomRules((prev) => [...prev, rule])}
          onToggleCustomRule={(id) =>
            setCustomRules((prev) =>
              prev.map((r) => (r.id === id ? { ...r, enabled: !r.enabled } : r))
            )
          }
          onDeleteCustomRule={(id) =>
            setCustomRules((prev) => prev.filter((r) => r.id !== id))
          }
        />

        {/* Results & Side Review Grid */}
        <section className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:px-8">
          <div className="grid gap-5 lg:grid-cols-12">
            <div className="lg:col-span-8">
              <ResultsPanel
                rawText={rawText}
                sanitizedText={sanitizedText}
                sanitizedCsvText={sanitizedCsvText}
                isCsv={isCsv}
                detections={detections}
                selectedIds={selectedIds}
                redactedIds={redactedIds}
                ignoredIds={ignoredIds}
                focusedId={focusedId}
                onFocusDetection={setFocusedId}
                redactionMethod={redactionMethod}
                onChangeMethod={setRedactionMethod}
                customReplacement={customReplacement}
                onChangeCustomReplacement={setCustomReplacement}
                onRedactAll={handleRedactAll}
                onRedactSelected={handleRedactSelected}
                onIgnoreSelected={handleIgnoreSelected}
                onUndo={handleUndo}
                canUndo={undoStack.length > 0}
                redactionHistory={redactionHistory}
                onCopySanitized={handleCopySanitized}
                onDownloadTxt={handleDownloadTxt}
                onDownloadCsv={handleDownloadCsv}
                onDownloadReport={handleDownloadReport}
              />
            </div>

            <div className="lg:col-span-4">
              <DetectionsSidePanel
                detections={detections}
                selectedIds={selectedIds}
                redactedIds={redactedIds}
                ignoredIds={ignoredIds}
                focusedId={focusedId}
                onToggleSelect={(id) =>
                  setSelectedIds((prev) => {
                    const next = new Set(prev);
                    if (next.has(id)) next.delete(id);
                    else next.add(id);
                    return next;
                  })
                }
                onSelectAllFiltered={(ids) => setSelectedIds(new Set(ids))}
                onClearSelection={() => setSelectedIds(new Set())}
                onToggleRedactSingle={handleToggleRedactSingle}
                onToggleIgnoreSingle={handleToggleIgnoreSingle}
                onFocusDetection={setFocusedId}
                hasScanned={hasScanned}
              />
            </div>
          </div>
        </section>

        <PrivacyCenter />
        <HowItWorksAndAbout />
      </main>

      <footer className="border-t border-slate-800/80 bg-[#040714]/90 py-6 text-center text-xs text-slate-500">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-wrap items-center justify-between gap-2">
          <span>PrivacyGuard AI — Intelligent PII Detection & Data Sanitization</span>
          <span className="text-emerald-400/90 font-medium">
            100% Client-Side Processing • Zero Data Transmission
          </span>
        </div>
      </footer>
    </div>
  );
}
