import React from 'react';
import {
  FileInput,
  Cpu,
  Eye,
  Download,
  User,
  Landmark,
  Fingerprint,
  Terminal,
  ShieldCheck,
} from 'lucide-react';

export default function HowItWorksAndAbout() {
  const steps = [
    {
      step: '01',
      icon: FileInput,
      title: 'Paste or Drop Data',
      desc: 'Load raw text or .txt / .csv files via the browser File API. Nothing leaves your tab.',
    },
    {
      step: '02',
      icon: Cpu,
      title: 'Smart Local Detection',
      desc: '16+ classifiers run regex + Luhn, Verhoeff, PAN, IFSC, and entropy validation checks.',
    },
    {
      step: '03',
      icon: Eye,
      title: 'Review & Customize',
      desc: 'Inspect confidence scores, explanations, and choose [REDACTED], category tags, or partial masks.',
    },
    {
      step: '04',
      icon: Download,
      title: 'Export Safely',
      desc: 'Download sanitized .txt, structure-preserved .csv, and a PII-free audit report.',
    },
  ];

  const categories = [
    {
      icon: Fingerprint,
      title: 'Identity Information (Red)',
      accent: 'border-red-500/30 bg-red-500/10 text-red-300',
      items: ['Aadhaar Numbers (Verhoeff check)', 'PAN Numbers (Entity code check)', 'Passport Numbers', 'Indian PIN Codes'],
    },
    {
      icon: Landmark,
      title: 'Financial Information (Orange)',
      accent: 'border-orange-500/30 bg-orange-500/10 text-orange-300',
      items: ['Credit / Debit Cards (Luhn check)', 'Bank Account Numbers', 'IFSC Codes', 'UPI Virtual Payment IDs'],
    },
    {
      icon: User,
      title: 'Personal Information (Yellow)',
      accent: 'border-yellow-500/30 bg-yellow-500/10 text-yellow-300',
      items: ['Full Names (Dictionary + context)', 'Email Addresses', 'Phone Numbers (+91 & Global)', 'Physical Addresses (Heuristic)'],
    },
    {
      icon: Terminal,
      title: 'Digital Credentials (Purple)',
      accent: 'border-purple-500/30 bg-purple-500/10 text-purple-300',
      items: ['IPv4 / IPv6 Addresses', 'URLs with Sensitive Params', 'Password-like Strings', 'API Keys, JWTs & Access Tokens'],
    },
  ];

  return (
    <>
      {/* How It Works */}
      <section id="how-it-works" className="mx-auto max-w-7xl px-4 pt-14 sm:px-6 lg:px-8">
        <div className="mb-6">
          <h2 className="text-2xl font-bold tracking-tight text-white">How PrivacyGuard AI Works</h2>
          <p className="mt-1 text-sm text-slate-400">
            Four deterministic, zero-network stages from raw text to compliance-ready sanitized output.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((s) => {
            const Icon = s.icon;
            return (
              <div key={s.step} className="glass-card rounded-2xl p-5">
                <div className="mb-3 flex items-center justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500/20 to-purple-500/20 border border-blue-500/30 text-blue-300">
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="font-mono text-xs font-bold text-slate-500">STEP {s.step}</span>
                </div>
                <h3 className="text-sm font-bold text-white">{s.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-400">{s.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* About & Supported Classifiers */}
      <section id="about" className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-white">About PrivacyGuard AI</h2>
            <p className="mt-1 max-w-2xl text-sm text-slate-400">
              Built for engineering, support, compliance, and analytics teams that need rapid PII redaction without trusting third-party cloud APIs with sensitive customer datasets.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-500/30 bg-blue-500/10 px-3 py-1 text-xs font-semibold text-blue-300">
            <ShieldCheck className="h-3.5 w-3.5" />
            Overlap-Free & Validated Engine
          </span>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {categories.map((cat) => {
            const Icon = cat.icon;
            return (
              <div key={cat.title} className="glass-card rounded-2xl p-5">
                <div className={`mb-3 inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-semibold ${cat.accent}`}>
                  <Icon className="h-4 w-4" />
                  <span>{cat.title}</span>
                </div>
                <ul className="mt-2 space-y-2 text-xs text-slate-300">
                  {cat.items.map((item) => (
                    <li key={item} className="flex items-center gap-2">
                      <span className="h-1.5 w-1.5 rounded-full bg-slate-500" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </section>
    </>
  );
}
