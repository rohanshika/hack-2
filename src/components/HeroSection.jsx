import React from 'react';
import { ArrowRight, ShieldAlert, Sparkles, Lock, EyeOff, FileCheck2 } from 'lucide-react';

export default function HeroSection({ onStartSanitizing, onExploreFeatures, onLoadDemo }) {
  return (
    <section id="top" className="relative overflow-hidden border-b border-slate-800/60 cyber-grid">
      {/* Ambient Gradient Orbs */}
      <div className="pointer-events-none absolute -top-24 left-1/4 h-72 w-72 rounded-full bg-blue-600/20 blur-3xl animate-pulse-slow" />
      <div className="pointer-events-none absolute -bottom-24 right-1/4 h-72 w-72 rounded-full bg-purple-600/20 blur-3xl animate-pulse-slow" />

      <div className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
        <div className="grid items-center gap-10 lg:grid-cols-12">
          {/* Left Hero Copy */}
          <div className="lg:col-span-7">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-blue-500/30 bg-blue-500/10 px-3.5 py-1.5 text-xs font-semibold tracking-wide text-blue-300">
              <Sparkles className="h-3.5 w-3.5 text-blue-400" />
              <span>ZERO-UPLOAD BROWSER SANITIZATION ENGINE</span>
            </div>

            <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-[3.25rem] lg:leading-[1.1]">
              Your Data.{' '}
              <span className="bg-gradient-to-r from-blue-400 via-cyan-300 to-purple-400 bg-clip-text text-transparent">
                Your Privacy.
              </span>{' '}
              Your Control.
            </h1>

            <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
              Detect and eliminate sensitive information instantly. Secure your data without sending it anywhere.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <button
                type="button"
                onClick={onStartSanitizing}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/25 transition-all hover:from-blue-500 hover:to-purple-500 hover:shadow-blue-500/40 active:scale-[0.98]"
              >
                <span>Start Sanitizing</span>
                <ArrowRight className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={onExploreFeatures}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900/70 px-5 py-3.5 text-sm font-semibold text-slate-200 transition-colors hover:border-slate-500 hover:bg-slate-800/80 hover:text-white"
              >
                <span>Explore Features</span>
              </button>

              <button
                type="button"
                onClick={onLoadDemo}
                className="inline-flex items-center gap-1.5 rounded-xl border border-purple-500/35 bg-purple-500/10 px-4 py-3.5 text-sm font-medium text-purple-200 transition-colors hover:bg-purple-500/20"
              >
                <Sparkles className="h-4 w-4 text-purple-400" />
                <span>Try Demo Dataset</span>
              </button>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <Lock className="h-3.5 w-3.5 text-emerald-400" />
                No server uploads or cloud AI
              </span>
              <span className="inline-flex items-center gap-1.5">
                <EyeOff className="h-3.5 w-3.5 text-blue-400" />
                Verhoeff & Luhn verified checks
              </span>
              <span className="inline-flex items-center gap-1.5">
                <FileCheck2 className="h-3.5 w-3.5 text-purple-400" />
                Preserves .TXT & .CSV structure
              </span>
            </div>
          </div>

          {/* Right Live Preview Card */}
          <div className="lg:col-span-5">
            <div className="glass-card relative rounded-2xl p-5 sm:p-6">
              <div className="mb-4 flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-red-400" />
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                  <span className="ml-2 font-mono text-xs text-slate-400">local-sanitization-preview</span>
                </div>
                <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                  OFFLINE READY
                </span>
              </div>

              <div className="space-y-3 font-mono text-xs leading-relaxed">
                <div className="rounded-lg border border-slate-800/90 bg-slate-950/70 p-3 text-slate-300">
                  <div className="mb-1 text-[10px] font-sans font-semibold uppercase tracking-wider text-slate-500">
                    Detected Input
                  </div>
                  <p>
                    Name: <span className="rounded bg-yellow-500/25 px-1 text-yellow-200 border-b border-yellow-400">Rohan Sharma</span> | PAN:{' '}
                    <span className="rounded bg-red-500/25 px-1 text-red-200 border-b border-red-400">ABCDE1234F</span>
                  </p>
                  <p className="mt-1">
                    UPI: <span className="rounded bg-orange-500/25 px-1 text-orange-200 border-b border-orange-400">rohan@okicici</span> | Key:{' '}
                    <span className="rounded bg-purple-500/25 px-1 text-purple-200 border-b border-purple-400">sk-proj-94Kx...</span>
                  </p>
                </div>

                <div className="rounded-lg border border-emerald-500/25 bg-emerald-950/20 p-3 text-emerald-100">
                  <div className="mb-1 flex items-center justify-between text-[10px] font-sans font-semibold uppercase tracking-wider text-emerald-400">
                    <span>Sanitized Output</span>
                    <span>100% Masked</span>
                  </div>
                  <p>
                    Name: <span className="text-emerald-300">[NAME]</span> | PAN:{' '}
                    <span className="text-emerald-300">[PAN]</span>
                  </p>
                  <p className="mt-1">
                    UPI: <span className="text-emerald-300">[UPI]</span> | Key:{' '}
                    <span className="text-emerald-300">[API_KEY]</span>
                  </p>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-2.5 text-xs">
                <div className="flex items-center gap-2 rounded-lg border border-slate-800/80 bg-slate-900/60 px-3 py-2">
                  <ShieldAlert className="h-4 w-4 text-red-400" />
                  <span className="text-slate-300">16+ PII Classifiers</span>
                </div>
                <div className="flex items-center gap-2 rounded-lg border border-slate-800/80 bg-slate-900/60 px-3 py-2">
                  <Lock className="h-4 w-4 text-blue-400" />
                  <span className="text-slate-300">Zero Data Egress</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
