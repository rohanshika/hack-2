import React from 'react';
import {
  ShieldCheck,
  ServerOff,
  Cpu,
  HardDrive,
  Trash2,
  Lock,
  AlertTriangle,
} from 'lucide-react';

export default function PrivacyCenter() {
  const guarantees = [
    {
      icon: Cpu,
      title: 'Local Browser Execution',
      description:
        'All regex scanning, Luhn/Verhoeff checksum validation, and redaction runs inside your browser JavaScript runtime.',
    },
    {
      icon: ServerOff,
      title: 'Zero Server Uploads',
      description:
        'Your pasted text and .txt/.csv files are never transmitted over HTTP, WebSockets, or any external network endpoint.',
    },
    {
      icon: Lock,
      title: 'No External AI APIs',
      description:
        'PrivacyGuard AI operates without cloud LLMs or third-party NLP APIs, eliminating third-party data-retention risks.',
    },
    {
      icon: HardDrive,
      title: 'No Permanent Storage',
      description:
        'Uploaded files and detected items stay strictly in volatile React memory and are never written to remote databases.',
    },
    {
      icon: Trash2,
      title: 'Instant Memory Wipe',
      description:
        'Clicking "Clear Input" immediately purges all held text, file metadata, detection spans, and session redaction history.',
    },
  ];

  return (
    <section id="privacy-center" className="mx-auto max-w-7xl px-4 pt-14 sm:px-6 lg:px-8">
      <div className="glass-panel relative overflow-hidden rounded-3xl border-emerald-500/25 p-6 sm:p-9">
        <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-emerald-500/10 blur-3xl" />

        <div className="relative flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-6">
          <div>
            <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-4 py-1.5 text-xs font-bold tracking-wider text-emerald-300 shadow-lg shadow-emerald-950/50">
              <ShieldCheck className="h-4 w-4 text-emerald-400" />
              <span>100% CLIENT-SIDE PROCESSING</span>
            </div>
            <h2 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
              Security & Privacy Center
            </h2>
            <p className="mt-1 max-w-2xl text-sm text-slate-300">
              Architected on a zero-trust, zero-egress guarantee so sensitive records never leave your machine.
            </p>
          </div>
        </div>

        <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {guarantees.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="rounded-2xl border border-slate-800/90 bg-slate-950/60 p-4 transition-colors hover:border-emerald-500/35"
              >
                <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="text-sm font-semibold text-white">{item.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-400">{item.description}</p>
              </div>
            );
          })}
        </div>

        {/* Honest Limitations & Responsible AI Disclosure */}
        <div className="mt-6 flex items-start gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs leading-relaxed text-amber-100">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
          <div>
            <p className="font-semibold text-amber-200">
              Detection Scope & Transparency Notice
            </p>
            <p className="mt-1 text-amber-100/90">
              No automated client-side detector guarantees 100% recall. Structured identifiers (emails, PAN, IFSC, Verhoeff-checked Aadhaar, Luhn-checked cards, IPv4/IPv6, API tokens) achieve high precision, whereas pattern- and local-dictionary-based <strong>Full Name</strong> and <strong>Physical Address</strong> detection may miss uncommon names or freeform addresses. Always use the Detection Review Panel to verify results before sharing sanitized files.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
