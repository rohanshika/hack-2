# PrivacyGuard AI — Intelligent PII Detection & Data Sanitization

A 100% client-side, browser-based PII detection, classification, visual highlighting, and data sanitization platform. All scanning, checksum validation, and redaction happen strictly inside the user's browser—no text, files, or detected values are ever uploaded to external servers or cloud AI APIs.

## Key Features

- **Text & File Input**: Paste raw text or drag-and-drop `.txt` and `.csv` files (up to 10 MB) with instant validation and sample datasets.
- **16+ PII Classifiers Across 4 Domains**:
  - **Identity / Critical (Red)**: Aadhaar Numbers (UIDAI Verhoeff checksum verified), PAN Numbers (entity code verified), Passport Numbers, contextual PIN Codes.
  - **Financial (Orange)**: Credit/Debit Cards (Luhn mod-10 verified), Bank Account Numbers, IFSC Codes, UPI IDs.
  - **Personal (Yellow)**: Full Names (local dictionary + contextual patterns), Email Addresses, Phone Numbers (`+91`/STD & international), heuristic Physical Addresses.
  - **Digital Credentials (Purple)**: IPv4/IPv6 Addresses, Sensitive URLs, Password-like strings, API Keys, JWTs & Bearer tokens.
- **Redaction Engine**: Standard `[REDACTED]`, Category Labels (`[EMAIL]`, `[AADHAAR]`, etc.), Partial Masking (`ro****@gmail.com`), and Custom replacement text with selective redaction, ignore, and undo support.
- **CSV Structure Preservation**: Exports sanitized `.csv` files while preserving row/column counts and RFC-4180 quoting.
- **Privacy-Safe Audit Report & Live Telemetry**: Animated analytics dashboard, Smart Privacy Risk Score (0–100), and JSON audit report export containing zero raw PII values.
- **Custom Rules & Live Scanning**: Add custom keywords or regex patterns and optionally scan as you type.

## Tech Stack

- React 18 + Vite
- Tailwind CSS
- Lucide Icons (`lucide-react`)
- Native Browser File API & Client-Side JavaScript Regex/Checksum Engine

## Getting Started

```bash
npm install
npm run dev
```

### Run Unit Tests & Production Build

```bash
npm test
npm run build
```

## Privacy Guarantee

All detection and sanitization logic executes locally in browser memory. Clearing the workspace immediately purges all held input data and detection state. Pattern- and local-dictionary-based name and address detection may be incomplete; always review detected items before exporting.
