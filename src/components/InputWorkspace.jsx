import React, { useRef, useState } from 'react';
import {
  UploadCloud,
  FileText,
  Trash2,
  Sparkles,
  ScanSearch,
  AlertCircle,
  Zap,
  Plus,
  SlidersHorizontal,
  Info,
  X,
} from 'lucide-react';
import { formatBytes, validateUploadFile } from '../engine/fileValidation.js';

export default function InputWorkspace({
  rawText,
  onTextChange,
  fileMeta,
  onFileLoaded,
  onClear,
  onLoadSampleText,
  onLoadSampleCsv,
  onScan,
  isScanning,
  liveScan,
  onToggleLiveScan,
  customRules,
  onAddCustomRule,
  onToggleCustomRule,
  onDeleteCustomRule,
}) {
  const fileInputRef = useRef(null);
  const [dragActive, setDragActive] = useState(false);
  const [fileError, setFileError] = useState('');
  const [showCustomRules, setShowCustomRules] = useState(false);

  const [ruleName, setRuleName] = useState('');
  const [rulePattern, setRulePattern] = useState('');
  const [ruleIsRegex, setRuleIsRegex] = useState(false);
  const [ruleCategory, setRuleCategory] = useState('digital');
  const [ruleError, setRuleError] = useState('');

  const processFile = (file) => {
    setFileError('');
    if (!file) return;

    const validation = validateUploadFile(file);
    if (!validation.valid) {
      setFileError(validation.error);
      return;
    }
    const { isCsv } = validation;

    const reader = new FileReader();
    reader.onload = (e) => {
      const content = typeof e.target?.result === 'string' ? e.target.result : '';
      if (!content.trim()) {
        setFileError(`File "${file.name}" is empty. Paste text or choose a non-empty file.`);
        return;
      }
      onFileLoaded(content, {
        name: file.name,
        size: file.size,
        isCsv,
      });
    };
    reader.onerror = () => {
      setFileError(`Unable to read "${file.name}" locally in browser.`);
    };
    reader.readAsText(file);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    const file = e.dataTransfer?.files?.[0];
    if (file) processFile(file);
  };

  const handleAddRule = (e) => {
    e.preventDefault();
    setRuleError('');
    if (!ruleName.trim() || !rulePattern.trim()) {
      setRuleError('Provide both a rule label and a keyword or regex pattern.');
      return;
    }
    if (ruleIsRegex) {
      try {
        new RegExp(rulePattern, 'gi');
      } catch (err) {
        setRuleError(`Invalid regular expression: ${err.message}`);
        return;
      }
    }
    onAddCustomRule({
      id: `rule_${Date.now()}`,
      name: ruleName.trim(),
      pattern: rulePattern.trim(),
      isRegex: ruleIsRegex,
      category: ruleCategory,
      enabled: true,
    });
    setRuleName('');
    setRulePattern('');
  };

  return (
    <section id="workspace" className="mx-auto max-w-7xl px-4 pt-10 sm:px-6 lg:px-8">
      <div className="glass-panel rounded-3xl p-5 sm:p-7">
        {/* Top Bar */}
        <div className="mb-5 flex flex-wrap items-center justify-between gap-4 border-b border-slate-800/80 pb-4">
          <div>
            <h2 className="text-lg font-bold text-white sm:text-xl">
              Sanitization Workspace
            </h2>
            <p className="text-xs text-slate-400 sm:text-sm">
              Paste raw text or drop a <code className="text-blue-300">.txt</code> /{' '}
              <code className="text-purple-300">.csv</code> file. Processing never leaves your device.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onLoadSampleText}
              className="inline-flex items-center gap-1.5 rounded-xl border border-blue-500/35 bg-blue-500/10 px-3.5 py-2 text-xs font-semibold text-blue-200 transition-colors hover:bg-blue-500/20"
            >
              <Sparkles className="h-3.5 w-3.5 text-blue-400" />
              <span>Sample Text</span>
            </button>

            <button
              type="button"
              onClick={onLoadSampleCsv}
              className="inline-flex items-center gap-1.5 rounded-xl border border-purple-500/35 bg-purple-500/10 px-3.5 py-2 text-xs font-semibold text-purple-200 transition-colors hover:bg-purple-500/20"
            >
              <Sparkles className="h-3.5 w-3.5 text-purple-400" />
              <span>Sample CSV</span>
            </button>

            <button
              type="button"
              onClick={() => setShowCustomRules((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors ${
                showCustomRules
                  ? 'border-cyan-500/50 bg-cyan-500/15 text-cyan-200'
                  : 'border-slate-700 bg-slate-900/70 text-slate-300 hover:bg-slate-800'
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>Custom Rules ({customRules.filter((r) => r.enabled).length})</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setFileError('');
                onClear();
              }}
              disabled={!rawText && !fileMeta}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900/70 px-3.5 py-2 text-xs font-semibold text-slate-300 transition-colors hover:border-red-500/40 hover:bg-red-500/10 hover:text-red-200 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Clear Input</span>
            </button>
          </div>
        </div>

        {/* Custom Rules Drawer */}
        {showCustomRules && (
          <div className="mb-5 rounded-2xl border border-cyan-500/25 bg-slate-950/60 p-4">
            <div className="mb-3 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-white">Custom Detection Rules</h3>
                <p className="text-xs text-slate-400">
                  Add organization-specific keywords or JavaScript regular expressions (e.g.,{' '}
                  <code className="text-cyan-300">EMP-\d&#123;5&#125;</code>).
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCustomRules(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
                aria-label="Close custom rules panel"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleAddRule} className="grid gap-2.5 sm:grid-cols-12">
              <input
                type="text"
                value={ruleName}
                onChange={(e) => setRuleName(e.target.value)}
                placeholder="Rule label (e.g., Employee ID)"
                className="rounded-xl border border-slate-700 bg-slate-900/90 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none sm:col-span-3"
              />
              <input
                type="text"
                value={rulePattern}
                onChange={(e) => setRulePattern(e.target.value)}
                placeholder={ruleIsRegex ? 'Regex pattern (e.g., EMP-\\d{4})' : 'Exact keyword (e.g., ProjectFalcon)'}
                className="rounded-xl border border-slate-700 bg-slate-900/90 px-3 py-2 font-mono text-xs text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none sm:col-span-4"
              />
              <select
                value={ruleCategory}
                onChange={(e) => setRuleCategory(e.target.value)}
                className="rounded-xl border border-slate-700 bg-slate-900/90 px-3 py-2 text-xs text-white focus:border-cyan-400 focus:outline-none sm:col-span-2"
              >
                <option value="digital">Digital (Purple)</option>
                <option value="personal">Personal (Yellow)</option>
                <option value="financial">Financial (Orange)</option>
                <option value="identity">Critical/ID (Red)</option>
              </select>
              <label className="flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900/50 px-3 py-2 text-xs text-slate-300 sm:col-span-1">
                <input
                  type="checkbox"
                  checked={ruleIsRegex}
                  onChange={(e) => setRuleIsRegex(e.target.checked)}
                  className="rounded border-slate-600 bg-slate-800 text-cyan-500"
                />
                <span>Regex</span>
              </label>
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-cyan-600 px-3 py-2 text-xs font-semibold text-white hover:bg-cyan-500 sm:col-span-2"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Rule</span>
              </button>
            </form>

            {ruleError && (
              <p className="mt-2 text-xs text-red-400">{ruleError}</p>
            )}

            {customRules.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {customRules.map((rule) => (
                  <div
                    key={rule.id}
                    className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900/80 px-2.5 py-1.5 text-xs"
                  >
                    <input
                      type="checkbox"
                      checked={rule.enabled}
                      onChange={() => onToggleCustomRule(rule.id)}
                      className="rounded border-slate-600 bg-slate-800 text-cyan-500"
                    />
                    <span className="font-semibold text-slate-200">{rule.name}:</span>
                    <code className="text-cyan-300">{rule.pattern}</code>
                    <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-400">
                      {rule.isRegex ? 'REGEX' : 'TEXT'}
                    </span>
                    <button
                      type="button"
                      onClick={() => onDeleteCustomRule(rule.id)}
                      className="text-slate-400 hover:text-red-400"
                      aria-label={`Delete rule ${rule.name}`}
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Input Grid: Textarea + Dropzone */}
        <div className="grid gap-5 lg:grid-cols-12">
          {/* Large Text Editor */}
          <div className="lg:col-span-8">
            <div className="relative">
              <textarea
                value={rawText}
                onChange={(e) => {
                  setFileError('');
                  onTextChange(e.target.value);
                }}
                rows={11}
                spellCheck={false}
                placeholder="Paste customer logs, support tickets, KYC records, CSV rows, or configuration files here to scan for PII locally..."
                aria-label="Raw text input for PII scanning"
                className="w-full rounded-2xl border border-slate-700/80 bg-[#050a1a]/90 p-4 font-mono text-xs leading-relaxed text-slate-100 placeholder-slate-500 shadow-inner transition-colors focus:border-blue-500/70 focus:outline-none sm:text-sm"
              />
              {isScanning && (
                <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl border border-blue-400/50 bg-blue-950/15">
                  <div className="h-12 w-full bg-gradient-to-b from-transparent via-blue-400/20 to-transparent animate-scan-line" />
                </div>
              )}
            </div>

            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
              <span>
                {rawText ? `${rawText.length.toLocaleString()} characters` : 'Waiting for input'}
                {fileMeta?.isCsv ? ' • CSV structure mode active' : ''}
              </span>
              <span className="inline-flex items-center gap-1.5 text-slate-400">
                <Info className="h-3.5 w-3.5 text-blue-400" />
                Pattern & dictionary name/address matching may be incomplete—always review results.
              </span>
            </div>
          </div>

          {/* Drag-and-Drop File Upload + Scan Controls */}
          <div className="flex flex-col justify-between gap-4 lg:col-span-4">
            <div
              onDragEnter={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={(e) => {
                e.preventDefault();
                setDragActive(false);
              }}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
              className={`flex flex-1 cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-5 text-center transition-all ${
                dragActive
                  ? 'border-blue-400 bg-blue-500/15'
                  : 'border-slate-700/90 bg-slate-900/45 hover:border-blue-500/50 hover:bg-slate-900/75'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".txt,.csv,text/plain,text/csv"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) processFile(file);
                  e.target.value = '';
                }}
                className="hidden"
              />
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500/20 to-purple-500/20 border border-blue-500/30">
                <UploadCloud className="h-6 w-6 text-blue-400" />
              </div>
              <p className="text-sm font-semibold text-white">
                Drop .TXT or .CSV file here
              </p>
              <p className="mt-1 text-xs text-slate-400">
                or click to browse local storage (max 10 MB)
              </p>

              {fileMeta && (
                <div className="mt-4 flex w-full items-center gap-2.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-left">
                  <FileText className="h-4 w-4 shrink-0 text-emerald-400" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-emerald-200">{fileMeta.name}</p>
                    <p className="text-[11px] text-emerald-300/80">
                      {formatBytes(fileMeta.size)} • {fileMeta.isCsv ? 'CSV' : 'TXT'}
                    </p>
                  </div>
                </div>
              )}
            </div>

            {fileError && (
              <div className="flex items-start gap-2 rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-200">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
                <span>{fileError}</span>
              </div>
            )}

            {/* Scan Controls */}
            <div className="space-y-2.5">
              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-800 bg-slate-900/60 px-3.5 py-2.5 text-xs">
                <span className="flex items-center gap-2 font-medium text-slate-200">
                  <Zap className={`h-4 w-4 ${liveScan ? 'text-amber-400' : 'text-slate-500'}`} />
                  Live Scanning (while typing)
                </span>
                <input
                  type="checkbox"
                  checked={liveScan}
                  onChange={(e) => onToggleLiveScan(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-600 bg-slate-800 text-blue-500"
                />
              </label>

              <button
                type="button"
                onClick={onScan}
                disabled={isScanning}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 px-5 py-3.5 text-sm font-bold text-white shadow-lg shadow-blue-600/25 transition-all hover:from-blue-500 hover:to-purple-500 disabled:cursor-wait disabled:opacity-70"
              >
                <ScanSearch className={`h-4 w-4 ${isScanning ? 'animate-spin' : ''}`} />
                <span>{isScanning ? 'Scanning Locally...' : 'Scan Data'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
