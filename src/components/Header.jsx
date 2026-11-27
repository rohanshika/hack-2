import React, { useState } from 'react';
import { ShieldCheck, Lock, Menu, X, Cpu } from 'lucide-react';

export default function Header({ onNavigate }) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = [
    { id: 'workspace', label: 'Workspace' },
    { id: 'dashboard', label: 'Dashboard' },
    { id: 'how-it-works', label: 'How It Works' },
    { id: 'privacy-center', label: 'Privacy Center' },
    { id: 'about', label: 'About' },
  ];

  const handleNav = (id) => {
    setMobileOpen(false);
    onNavigate(id);
  };

  return (
    <header className="sticky top-0 z-50 border-b border-slate-800/80 bg-[#040714]/85 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
        {/* Brand Logo */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            handleNav('top');
          }}
          className="flex items-center gap-3 group"
        >
          <div className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 via-indigo-500 to-purple-600 p-0.5 shadow-lg shadow-blue-500/20 transition-transform group-hover:scale-105">
            <div className="flex h-full w-full items-center justify-center rounded-[10px] bg-[#080e24]">
              <ShieldCheck className="h-5 w-5 text-blue-400" />
            </div>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-lg font-bold tracking-tight text-white">
                PrivacyGuard <span className="bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">AI</span>
              </span>
            </div>
            <p className="hidden text-[11px] font-medium tracking-wide text-slate-400 sm:block">
              Local PII Detection & Sanitization
            </p>
          </div>
        </a>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-1 md:flex" aria-label="Primary">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNav(item.id)}
              className="rounded-lg px-3 py-2 text-sm font-medium text-slate-300 transition-colors hover:bg-slate-800/70 hover:text-white"
            >
              {item.label}
            </button>
          ))}
        </nav>

        {/* Client-Side Badge & Mobile Menu Toggle */}
        <div className="flex items-center gap-3">
          <div
            className="hidden items-center gap-1.5 rounded-full border border-emerald-500/35 bg-emerald-500/10 px-3 py-1 text-xs font-semibold tracking-wide text-emerald-300 shadow-inner sm:flex"
            title="All detection and redaction runs strictly in your browser memory."
          >
            <Lock className="h-3.5 w-3.5 text-emerald-400" />
            <span>100% CLIENT-SIDE PROCESSING</span>
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex items-center justify-center rounded-lg border border-slate-700/80 bg-slate-900/70 p-2 text-slate-300 hover:bg-slate-800 hover:text-white md:hidden"
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown */}
      {mobileOpen && (
        <div className="border-t border-slate-800/80 bg-[#080e24]/95 px-4 py-3 md:hidden">
          <div className="mb-3 flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-300">
            <Cpu className="h-3.5 w-3.5 text-emerald-400" />
            <span>100% CLIENT-SIDE PROCESSING</span>
          </div>
          <div className="flex flex-col gap-1">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className="rounded-lg px-3 py-2 text-left text-sm font-medium text-slate-200 hover:bg-slate-800"
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </header>
  );
}
