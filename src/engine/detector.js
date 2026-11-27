import { PII_TYPES } from './constants.js';
import {
  isValidVerhoeff,
  isValidLuhn,
  getCardNetwork,
  validatePAN,
  validateIFSC,
  KNOWN_UPI_HANDLES,
  isValidIPv4,
  analyzeSensitiveUrl,
  shannonEntropy,
} from './validators.js';
import {
  HONORIFICS,
  FIRST_NAMES,
  LAST_NAMES,
  NAME_CONTEXT_LABELS,
  ADDRESS_MARKERS,
  INDIAN_CITIES_STATES,
} from './nameDictionary.js';

/**
 * Helper to create a normalized detection object.
 */
function createDetection({
  type,
  value,
  start,
  end,
  confidence,
  explanation,
  validationStatus = 'Pattern Matched',
  priority = 50,
  customLabel = null,
  customCategory = null,
}) {
  const meta = PII_TYPES[type] || PII_TYPES.CUSTOM;
  const colorGroup =
    customCategory === 'personal' || customCategory === 'financial' || customCategory === 'digital'
      ? customCategory
      : customCategory === 'identity'
        ? 'critical'
        : meta.colorGroup;

  return {
    id: `${type}_${start}_${end}`,
    type,
    label: customLabel || meta.label,
    tag: customLabel ? `[${customLabel.toUpperCase().replace(/\s+/g, '_')}]` : meta.tag,
    category: customCategory || meta.category,
    colorGroup,
    severity: meta.severity,
    riskWeight: meta.riskWeight,
    tooltip: meta.tooltip,
    value,
    start,
    end,
    confidence: Math.min(99, Math.max(40, Math.round(confidence))),
    explanation,
    validationStatus,
    priority,
  };
}

function getContextWindow(text, start, end, radius = 48) {
  const left = text.slice(Math.max(0, start - radius), start).toLowerCase();
  const right = text.slice(end, Math.min(text.length, end + radius)).toLowerCase();
  return { left, right, combined: `${left} ${right}` };
}

/**
 * Runs a global regex safely, preventing zero-length infinite loops.
 */
function execAll(regex, text, callback) {
  regex.lastIndex = 0;
  let match;
  while ((match = regex.exec(text)) !== null) {
    if (match[0].length === 0) {
      regex.lastIndex += 1;
      continue;
    }
    callback(match);
  }
}

/**
 * Resolves exact duplicates and overlapping spans by keeping higher-priority
 * (and higher-confidence / longer) matches first.
 */
export function resolveOverlaps(candidates) {
  const sorted = [...candidates].sort((a, b) => {
    if (b.priority !== a.priority) return b.priority - a.priority;
    if (b.confidence !== a.confidence) return b.confidence - a.confidence;
    const lenDiff = (b.end - b.start) - (a.end - a.start);
    if (lenDiff !== 0) return lenDiff;
    return a.start - b.start;
  });

  const accepted = [];
  for (const cand of sorted) {
    if (cand.start < 0 || cand.end <= cand.start) continue;
    const overlaps = accepted.some(
      (existing) => cand.start < existing.end && cand.end > existing.start
    );
    if (!overlaps) {
      accepted.push(cand);
    }
  }

  return accepted.sort((a, b) => a.start - b.start);
}

/**
 * Scans raw text locally in the browser and returns deduplicated, classified PII detections.
 * @param {string} text
 * @param {Array} customRules - Optional array of { id, name, pattern, isRegex, category, enabled }
 */
export function detectPII(text, customRules = []) {
  if (!text || typeof text !== 'string') return [];

  const candidates = [];

  // 1. Custom User-Defined Rules (highest priority so user overrides win)
  for (const rule of customRules) {
    if (!rule?.enabled || !rule?.pattern?.trim()) continue;
    try {
      const regex = rule.isRegex
        ? new RegExp(rule.pattern, 'gi')
        : new RegExp(rule.pattern.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');

      execAll(regex, text, (m) => {
        candidates.push(
          createDetection({
            type: 'CUSTOM',
            value: m[0],
            start: m.index,
            end: m.index + m[0].length,
            confidence: 95,
            explanation: `Matched custom ${rule.isRegex ? 'regex' : 'keyword'} rule "${rule.name}".`,
            validationStatus: 'Custom Rule',
            priority: 99,
            customLabel: rule.name || 'Custom Match',
            customCategory: rule.category || 'digital',
          })
        );
      });
    } catch {
      // Ignore malformed custom regex safely
    }
  }

  // 2. Sensitive URLs (checked for tokens, creds, or PII query params)
  const urlRegex = /\bhttps?:\/\/[^\s<>"'`)\]]+/gi;
  execAll(urlRegex, text, (m) => {
    const rawUrl = m[0].replace(/[.,;:!?]+$/, '');
    const analysis = analyzeSensitiveUrl(rawUrl);
    if (analysis.isSensitive) {
      candidates.push(
        createDetection({
          type: 'SENSITIVE_URL',
          value: rawUrl,
          start: m.index,
          end: m.index + rawUrl.length,
          confidence: 92,
          explanation: `URL flagged because it ${analysis.reasons.join(' and ')}.`,
          validationStatus: 'URL Parameter Inspection',
          priority: 98,
        })
      );
    }
  });

  // 3. API Keys & Access Tokens
  const apiKeyPatterns = [
    { regex: /\bsk-(?:proj-|live-|test-)?[A-Za-z0-9_-]{20,}\b/g, name: 'OpenAI/Stripe-style API key' },
    { regex: /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{20,}\b/g, name: 'GitHub personal/OAuth token' },
    { regex: /\bgithub_pat_[A-Za-z0-9_]{22,}\b/g, name: 'GitHub fine-grained PAT' },
    { regex: /\bAKIA[0-9A-Z]{16}\b/g, name: 'AWS Access Key ID' },
    { regex: /\bAIza[0-9A-Za-z_-]{35}\b/g, name: 'Google API key' },
    { regex: /\bxox[baprs]-[0-9A-Za-z-]{10,}\b/g, name: 'Slack API token' },
    { regex: /\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{8,}\b/g, name: 'JSON Web Token (JWT)' },
    { regex: /\bBearer\s+([A-Za-z0-9._-]{16,})\b/g, name: 'HTTP Bearer token', group: 1 },
  ];

  for (const pat of apiKeyPatterns) {
    execAll(pat.regex, text, (m) => {
      const val = pat.group ? m[pat.group] : m[0];
      const offset = pat.group ? m[0].indexOf(val) : 0;
      const start = m.index + offset;
      candidates.push(
        createDetection({
          type: 'API_KEY',
          value: val,
          start,
          end: start + val.length,
          confidence: 96,
          explanation: `Matched ${pat.name} signature with high-entropy credential format.`,
          validationStatus: 'Prefix & Format Verified',
          priority: 95,
        })
      );
    });
  }

  // Contextual API key / token assignments (e.g., api_key="...")
  const contextualTokenRegex = /\b(?:api[_-]?key|access[_-]?token|auth[_-]?token|secret[_-]?key|private[_-]?key|bearer[_-]?token)\s*[:=]\s*['"]?([A-Za-z0-9._-]{12,128})['"]?/gi;
  execAll(contextualTokenRegex, text, (m) => {
    const val = m[1];
    const start = m.index + m[0].lastIndexOf(val);
    const entropy = shannonEntropy(val);
    if (entropy >= 2.5) {
      candidates.push(
        createDetection({
          type: 'API_KEY',
          value: val,
          start,
          end: start + val.length,
          confidence: entropy >= 3.3 ? 93 : 82,
          explanation: `Assigned to a credential key label with Shannon entropy ${entropy.toFixed(2)} bits/char.`,
          validationStatus: 'Entropy & Context Checked',
          priority: 94,
        })
      );
    }
  });

  // 4. Password-like Strings
  const passwordRegex = /\b(?:password|passwd|pwd|passphrase|db_pass|smtp_pass|temp_pass|secret)\s*[:=]\s*['"]?([^\s'",;]{4,64})['"]?/gi;
  execAll(passwordRegex, text, (m) => {
    const val = m[1];
    if (/^(null|none|true|false|undefined|\*+|\[REDACTED\])$/i.test(val)) return;
    const start = m.index + m[0].lastIndexOf(val);
    candidates.push(
      createDetection({
        type: 'PASSWORD',
        value: val,
        start,
        end: start + val.length,
        confidence: 92,
        explanation: 'Credential value found immediately following a password/secret assignment marker.',
        validationStatus: 'Credential Context Matched',
        priority: 93,
      })
    );
  });

  // 5. Credit / Debit Card Numbers (Luhn-validated)
  const cardRegex = /\b(?:\d[ -]*?){13,19}\b/g;
  execAll(cardRegex, text, (m) => {
    const raw = m[0].trim();
    const digits = raw.replace(/\D/g, '');
    if (digits.length < 13 || digits.length > 19) return;
    if (!/^(?:4|5[1-5]|2[2-7]|3[47]|60|64|65|81|82|508)/.test(digits)) return;
    if (!isValidLuhn(digits)) return;

    const network = getCardNetwork(digits);
    candidates.push(
      createDetection({
        type: 'CREDIT_CARD',
        value: raw,
        start: m.index,
        end: m.index + raw.length,
        confidence: 97,
        explanation: `${network} pattern (${digits.length} digits) verified via Luhn mod-10 checksum.`,
        validationStatus: 'Luhn Checksum Passed',
        priority: 92,
      })
    );
  });

  // 6. Aadhaar Numbers (12 digits XXXX XXXX XXXX / XXXX-XXXX-XXXX / XXXXXXXXXXXX)
  const aadhaarRegex = /\b[2-9]\d{3}[ -]?\d{4}[ -]?\d{4}\b/g;
  execAll(aadhaarRegex, text, (m) => {
    const raw = m[0];
    const ctx = getContextWindow(text, m.index, m.index + raw.length, 40);
    const verhoeffOk = isValidVerhoeff(raw);
    const hasAadhaarCtx = /\b(aadhaar|aadhar|uidai|uid|kyc)\b/i.test(ctx.left);
    const hasBankCtx = /\b(account|a\/c|acct|ifsc|loan|card)\b/i.test(ctx.left);

    if (hasBankCtx && !hasAadhaarCtx) return;

    if (verhoeffOk) {
      candidates.push(
        createDetection({
          type: 'AADHAAR',
          value: raw,
          start: m.index,
          end: m.index + raw.length,
          confidence: hasAadhaarCtx ? 99 : 94,
          explanation: '12-digit Indian Aadhaar format passed the UIDAI Verhoeff checksum validation.',
          validationStatus: 'Verhoeff Checksum Passed',
          priority: 91,
        })
      );
    } else if (hasAadhaarCtx) {
      candidates.push(
        createDetection({
          type: 'AADHAAR',
          value: raw,
          start: m.index,
          end: m.index + raw.length,
          confidence: 80,
          explanation: '12-digit number with explicit Aadhaar/UID label (Verhoeff checksum did not match).',
          validationStatus: 'Context Matched (Checksum Unverified)',
          priority: 90,
        })
      );
    }
  });

  // 7. PAN Numbers (Indian Permanent Account Number)
  const panRegex = /\b[A-Z]{5}[0-9]{4}[A-Z]\b/g;
  execAll(panRegex, text, (m) => {
    const val = m[0];
    const check = validatePAN(val);
    if (!check.valid) return;
    const ctx = getContextWindow(text, m.index, m.index + val.length, 32);
    const hasCtx = /\b(pan|tax|kyc|income)\b/i.test(ctx.left);
    if (!check.entityValid && !hasCtx) return;

    candidates.push(
      createDetection({
        type: 'PAN',
        value: val,
        start: m.index,
        end: m.index + val.length,
        confidence: check.entityValid ? (hasCtx ? 98 : 93) : 78,
        explanation: check.entityValid
          ? `10-character Indian PAN format with valid entity type indicator '${val[3]}'.`
          : '10-character PAN format detected near PAN/KYC context.',
        validationStatus: check.entityValid ? 'Entity Code Verified' : 'Pattern Matched',
        priority: 89,
      })
    );
  });

  // 8. IFSC Codes
  const ifscRegex = /\b[A-Z]{4}0[A-Z0-9]{6}\b/g;
  execAll(ifscRegex, text, (m) => {
    const val = m[0];
    const check = validateIFSC(val);
    if (!check.valid) return;
    const ctx = getContextWindow(text, m.index, m.index + val.length, 32);
    const hasCtx = /\b(ifsc|branch|bank|neft|rtgs|imps)\b/i.test(ctx.left);
    if (!check.knownBank && !hasCtx) return;

    candidates.push(
      createDetection({
        type: 'IFSC',
        value: val,
        start: m.index,
        end: m.index + val.length,
        confidence: check.knownBank ? 96 : 84,
        explanation: check.knownBank
          ? `11-character Indian IFSC code matching known bank prefix "${val.slice(0, 4)}" and reserved 5th character "0".`
          : '11-character IFSC structure detected with banking context.',
        validationStatus: check.knownBank ? 'Bank Prefix Verified' : 'Format Verified',
        priority: 87,
      })
    );
  });

  // 9. Email Addresses
  const emailRegex = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,12}\b/g;
  execAll(emailRegex, text, (m) => {
    const val = m[0];
    if (val.includes('..')) return;
    candidates.push(
      createDetection({
        type: 'EMAIL',
        value: val,
        start: m.index,
        end: m.index + val.length,
        confidence: 97,
        explanation: 'Valid email address matching local-part@domain.tld structure.',
        validationStatus: 'RFC Format Verified',
        priority: 86,
      })
    );
  });

  // 10. UPI IDs (no dot in PSP handle, e.g., name@okicici)
  const upiRegex = /\b([A-Za-z0-9._-]{2,64})@([A-Za-z]{2,32})\b/g;
  execAll(upiRegex, text, (m) => {
    const full = m[0];
    const handle = m[2].toLowerCase();
    const afterChar = text[m.index + full.length] || '';
    // Skip if followed by '.' (which means it's an email domain like @gmail.com)
    if (afterChar === '.') return;

    const ctx = getContextWindow(text, m.index, m.index + full.length, 32);
    const isKnownHandle = KNOWN_UPI_HANDLES.has(handle);
    const hasUpiCtx = /\b(upi|vpa|pay|gpay|phonepe|bhim|paytm)\b/i.test(ctx.left);

    if (!isKnownHandle && !hasUpiCtx) return;

    candidates.push(
      createDetection({
        type: 'UPI_ID',
        value: full,
        start: m.index,
        end: m.index + full.length,
        confidence: isKnownHandle ? 95 : 83,
        explanation: isKnownHandle
          ? `UPI Virtual Payment Address using recognized PSP handle "@${handle}".`
          : 'Virtual payment address syntax detected alongside UPI context.',
        validationStatus: isKnownHandle ? 'PSP Handle Verified' : 'Context Matched',
        priority: 85,
      })
    );
  });

  // 11. Passport Numbers
  const contextualPassportRegex = /\b(?:passport(?:\s*(?:no|number|num|#))?\s*[:\-]?\s*)([A-Z][0-9]{7}|[A-Z0-9]{6,9})\b/gi;
  execAll(contextualPassportRegex, text, (m) => {
    const val = m[1];
    const start = m.index + m[0].lastIndexOf(val);
    const isIndianFormat = /^[A-Z][1-9][0-9]{6}$/.test(val);
    candidates.push(
      createDetection({
        type: 'PASSPORT',
        value: val,
        start,
        end: start + val.length,
        confidence: isIndianFormat ? 94 : 86,
        explanation: isIndianFormat
          ? 'Indian passport format (1 uppercase letter + 7 digits) with Passport label.'
          : 'Alphanumeric identifier following an explicit Passport label.',
        validationStatus: isIndianFormat ? 'Indian Format & Context' : 'Context Matched',
        priority: 84,
      })
    );
  });

  // 12. Bank Account Numbers (requires banking context to avoid flagging arbitrary IDs)
  const bankAcctRegex = /\b(?:account\s*(?:no|number|num|#)|a\/c\s*(?:no)?|acct\s*(?:no|#)?|savings\s*account|current\s*account)\s*[:\-]?\s*(\d{9,18})\b/gi;
  execAll(bankAcctRegex, text, (m) => {
    const val = m[1];
    const start = m.index + m[0].lastIndexOf(val);
    candidates.push(
      createDetection({
        type: 'BANK_ACCOUNT',
        value: val,
        start,
        end: start + val.length,
        confidence: 90,
        explanation: `${val.length}-digit bank account number preceded by banking account context.`,
        validationStatus: 'Length & Context Verified',
        priority: 82,
      })
    );
  });

  // 13. Phone Numbers (Indian +91/mobile/STD and International E.164)
  const indianPhoneRegex = /(?<!\d)(?:\+91[\s.-]?|91[\s.-]|0)?[6-9]\d{4}[\s.-]?\d{5}(?!\d)/g;
  execAll(indianPhoneRegex, text, (m) => {
    const raw = m[0].trim();
    const digits = raw.replace(/\D/g, '');
    if (digits.length < 10 || digits.length > 12) return;
    // Skip if right next to digits or looks like Aadhaar/Account
    const prevChar = text[m.index - 1] || '';
    const nextChar = text[m.index + m[0].length] || '';
    if (/\d/.test(prevChar) || /\d/.test(nextChar)) return;

    const hasCountry = raw.startsWith('+91') || (digits.length === 12 && digits.startsWith('91'));
    candidates.push(
      createDetection({
        type: 'PHONE',
        value: raw,
        start: m.index,
        end: m.index + raw.length,
        confidence: hasCountry ? 95 : 88,
        explanation: hasCountry
          ? 'Indian mobile number with +91/91 country prefix and valid 6–9 starting digit.'
          : '10-digit Indian mobile number starting with 6–9.',
        validationStatus: 'Numbering Plan Validated',
        priority: 79,
      })
    );
  });

  // Indian STD Landline & International Phone (e.g., 022-24567890, +1 (555) 234-5678)
  const intlAndStdPhoneRegex = /(?<!\d)(?:0\d{2,4}[-\s]\d{6,8}|\+(?!91\b)[1-9]\d{0,2}[\s.-]?\(?\d{2,4}\)?[\s.-]?\d{3,4}[\s.-]?\d{4})(?!\d)/g;
  execAll(intlAndStdPhoneRegex, text, (m) => {
    const raw = m[0].trim();
    const digits = raw.replace(/\D/g, '');
    if (digits.length < 10 || digits.length > 15) return;
    candidates.push(
      createDetection({
        type: 'PHONE',
        value: raw,
        start: m.index,
        end: m.index + raw.length,
        confidence: 89,
        explanation: raw.startsWith('0')
          ? 'Indian STD landline number format.'
          : 'International E.164 telephone number format.',
        validationStatus: 'Format Verified',
        priority: 78,
      })
    );
  });

  // 14. IP Addresses (IPv4 & IPv6)
  const ipv4Regex = /\b(?:\d{1,3}\.){3}\d{1,3}\b/g;
  execAll(ipv4Regex, text, (m) => {
    const val = m[0];
    const prevChar = text[m.index - 1] || '';
    if (prevChar === 'v' || prevChar === 'V') return; // Avoid version numbers like v1.2.3.4
    if (!isValidIPv4(val)) return;

    candidates.push(
      createDetection({
        type: 'IP_ADDRESS',
        value: val,
        start: m.index,
        end: m.index + val.length,
        confidence: 93,
        explanation: 'Valid IPv4 address (4 octets in range 0–255).',
        validationStatus: 'Octet Range Verified',
        priority: 76,
      })
    );
  });

  const ipv6Regex = /\b(?:[0-9a-fA-F]{1,4}:){2,7}[0-9a-fA-F]{1,4}\b/g;
  execAll(ipv6Regex, text, (m) => {
    const val = m[0];
    if ((val.match(/:/g) || []).length < 3) return; // Avoid timestamps like 10:25:30
    candidates.push(
      createDetection({
        type: 'IP_ADDRESS',
        value: val,
        start: m.index,
        end: m.index + val.length,
        confidence: 88,
        explanation: 'IPv6 hexadecimal network address.',
        validationStatus: 'IPv6 Structure Matched',
        priority: 75,
      })
    );
  });

  // 15. Physical Addresses (Heuristic structural detection)
  const markerGroup = ADDRESS_MARKERS.join('|');
  const addressRegex = new RegExp(
    `\\b(?:${markerGroup})\\.?\\s*(?:#|no\\.?\\s*)?[A-Za-z0-9\\s,./-]{6,95}?(?=\\s*(?:-|–|,)?\\s*[1-8]\\d{5}\\b|\\n|$|"(?:,|\\n|\\r)|\\|)`,
    'gi'
  );
  execAll(addressRegex, text, (m) => {
    const raw = m[0].trim().replace(/[,;\s-]+$/, '');
    if (raw.length < 12) return;
    // Require at least one comma or digit or city name to reduce false positives on prose
    const lower = raw.toLowerCase();
    const hasDigitOrComma = /\d|,/.test(raw);
    const hasCity = INDIAN_CITIES_STATES.some((c) => lower.includes(c));
    if (!hasDigitOrComma && !hasCity) return;

    const start = m.index + m[0].indexOf(raw);
    candidates.push(
      createDetection({
        type: 'ADDRESS',
        value: raw,
        start,
        end: start + raw.length,
        confidence: hasCity ? 86 : 74,
        explanation:
          'Matched residential/street address markers. Note: heuristic address detection may miss freeform addresses lacking standard markers.',
        validationStatus: hasCity ? 'Address Markers + City' : 'Structural Heuristic',
        priority: 70,
      })
    );
  });

  // 16. Indian PIN Codes (6 digits starting 1-8 with postal/address/city context)
  const pinRegex = /\b[1-8]\d{2}\s?\d{3}\b/g;
  execAll(pinRegex, text, (m) => {
    const raw = m[0];
    const ctx = getContextWindow(text, m.index, m.index + raw.length, 48);
    const hasPinCtx = /\b(pin|pincode|pin\s*code|postal|zip)\b/i.test(ctx.left);
    const hasCityCtx = INDIAN_CITIES_STATES.some((c) => ctx.left.includes(c));
    if (!hasPinCtx && !hasCityCtx) return;

    candidates.push(
      createDetection({
        type: 'PIN_CODE',
        value: raw,
        start: m.index,
        end: m.index + raw.length,
        confidence: hasPinCtx ? 90 : 78,
        explanation: hasPinCtx
          ? '6-digit Indian Postal Index Number with explicit PIN/Postal label.'
          : '6-digit Indian PIN code detected alongside city/state context.',
        validationStatus: 'Postal Format & Context',
        priority: 68,
      })
    );
  });

  // 17. Full Names (Context labels + Honorifics + Local Dictionary)
  // 17a. Explicit context label: "Full Name: Rohan Sharma" or CSV/key-value
  const labelAlt = NAME_CONTEXT_LABELS.join('|');
  const ctxNameRegex = new RegExp(
    `\\b(?:${labelAlt})\\s*[:\\-]\\s*([A-Z][a-z]{1,24}(?:\\s+[A-Z][a-z]{1,24}){1,2})`,
    'g'
  );
  execAll(ctxNameRegex, text, (m) => {
    const nameVal = m[1].trim();
    const start = m.index + m[0].indexOf(nameVal);
    candidates.push(
      createDetection({
        type: 'FULL_NAME',
        value: nameVal,
        start,
        end: start + nameVal.length,
        confidence: 90,
        explanation:
          'Capitalized full name following an explicit personal-name field label. Note: pattern/dictionary detection may miss uncommon names.',
        validationStatus: 'Contextual Label Matched',
        priority: 64,
      })
    );
  });

  // 17b. Honorific + Name (e.g., "Dr. Ananya Iyer")
  const honorificAlt = Array.from(HONORIFICS).join('|');
  const honorificNameRegex = new RegExp(
    `\\b(?:${honorificAlt})\\.?\\s+([A-Z][a-z]{1,24}(?:\\s+[A-Z][a-z]{1,24}){1,2})`,
    'gi'
  );
  execAll(honorificNameRegex, text, (m) => {
    const fullMatch = m[0].trim();
    const parts = m[1].trim().split(/\s+/);
    if (parts.some((p) => !/^[A-Z]/.test(p))) return;
    candidates.push(
      createDetection({
        type: 'FULL_NAME',
        value: fullMatch,
        start: m.index,
        end: m.index + fullMatch.length,
        confidence: 88,
        explanation: 'Name preceded by a formal title/honorific.',
        validationStatus: 'Honorific + Capitalized Name',
        priority: 63,
      })
    );
  });

  // 17c. Local Name Dictionary pair (FirstName LastName)
  const twoWordCapitalRegex = /\b([A-Z][a-z]{1,20})\s+([A-Z][a-z]{1,20})\b/g;
  execAll(twoWordCapitalRegex, text, (m) => {
    const first = m[1].toLowerCase();
    const last = m[2].toLowerCase();
    const firstMatch = FIRST_NAMES.has(first);
    const lastMatch = LAST_NAMES.has(last);

    if (firstMatch && lastMatch) {
      candidates.push(
        createDetection({
          type: 'FULL_NAME',
          value: m[0],
          start: m.index,
          end: m.index + m[0].length,
          confidence: 85,
          explanation:
            'Matched known first name and surname in local dictionary. Uncommon or non-dictionary names may require manual review.',
          validationStatus: 'Local Dictionary Match',
          priority: 61,
        })
      );
    } else if (firstMatch && !INDIAN_CITIES_STATES.includes(last)) {
      // Slightly lower confidence when only first name is in dictionary
      candidates.push(
        createDetection({
          type: 'FULL_NAME',
          value: m[0],
          start: m.index,
          end: m.index + m[0].length,
          confidence: 70,
          explanation:
            'Matched known first name followed by a capitalized surname token. Verify manually to avoid false positives.',
          validationStatus: 'Partial Dictionary Match',
          priority: 58,
        })
      );
    }
  });

  return resolveOverlaps(candidates);
}
