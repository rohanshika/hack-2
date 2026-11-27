/**
 * Mathematical and structural validation helpers for PII detection.
 * All validation executes synchronously inside the browser.
 */

// Verhoeff algorithm multiplication table
const VERHOEFF_D = [
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
  [1, 2, 3, 4, 0, 6, 7, 8, 9, 5],
  [2, 3, 4, 0, 1, 7, 8, 9, 5, 6],
  [3, 4, 0, 1, 2, 8, 9, 5, 6, 7],
  [4, 0, 1, 2, 3, 9, 5, 6, 7, 8],
  [5, 9, 8, 7, 6, 0, 4, 3, 2, 1],
  [6, 5, 9, 8, 7, 1, 0, 4, 3, 2],
  [7, 6, 5, 9, 8, 2, 1, 0, 4, 3],
  [8, 7, 6, 5, 9, 3, 2, 1, 0, 4],
  [9, 8, 7, 6, 5, 4, 3, 2, 1, 0],
];

// Verhoeff permutation table
const VERHOEFF_P = [
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
  [1, 5, 7, 6, 2, 8, 3, 0, 9, 4],
  [5, 8, 0, 3, 7, 9, 6, 1, 4, 2],
  [8, 9, 1, 6, 0, 4, 3, 5, 2, 7],
  [9, 4, 5, 3, 1, 2, 6, 8, 7, 0],
  [4, 2, 8, 6, 5, 7, 3, 9, 0, 1],
  [2, 7, 9, 3, 8, 0, 6, 4, 1, 5],
  [7, 0, 4, 6, 9, 1, 3, 2, 5, 8],
];

const VERHOEFF_INV = [0, 4, 3, 2, 1, 5, 6, 7, 8, 9];

/**
 * Validates a 12-digit Aadhaar number using the UIDAI Verhoeff checksum.
 */
export function isValidVerhoeff(numStr) {
  const digits = numStr.replace(/\D/g, '');
  if (!/^\d{12}$/.test(digits)) return false;
  let c = 0;
  const reversed = digits.split('').reverse();
  for (let i = 0; i < reversed.length; i += 1) {
    c = VERHOEFF_D[c][VERHOEFF_P[i % 8][Number(reversed[i])]];
  }
  return c === 0;
}

/**
 * Computes a Verhoeff check digit for an 11-digit base string (used in synthetic demo generation).
 */
export function computeVerhoeffCheckDigit(base11) {
  const digits = base11.replace(/\D/g, '');
  let c = 0;
  const reversed = digits.split('').reverse();
  for (let i = 0; i < reversed.length; i += 1) {
    c = VERHOEFF_D[c][VERHOEFF_P[(i + 1) % 8][Number(reversed[i])]];
  }
  return String(VERHOEFF_INV[c]);
}

/**
 * Validates payment card numbers using the Luhn (mod 10) checksum.
 */
export function isValidLuhn(numStr) {
  const digits = numStr.replace(/\D/g, '');
  if (digits.length < 13 || digits.length > 19) return false;
  // Reject trivial repeating digits like 0000000000000000
  if (/^(\d)\1+$/.test(digits)) return false;

  let sum = 0;
  let doubleNext = false;
  for (let i = digits.length - 1; i >= 0; i -= 1) {
    let n = Number(digits[i]);
    if (doubleNext) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
    doubleNext = !doubleNext;
  }
  return sum % 10 === 0;
}

/**
 * Identifies card network brand from prefix for clearer explanations.
 */
export function getCardNetwork(digits) {
  if (/^4/.test(digits)) return 'Visa';
  if (/^(5[1-5]|222[1-9]|22[3-9]\d|2[3-6]\d{2}|27[01]\d|2720)/.test(digits)) return 'Mastercard';
  if (/^(34|37)/.test(digits)) return 'American Express';
  if (/^(6011|65|64[4-9])/.test(digits)) return 'Discover';
  if (/^(60|65|81|82|508)/.test(digits)) return 'RuPay';
  return 'Payment Card';
}

const VALID_PAN_ENTITY_CODES = new Set(['P', 'C', 'H', 'F', 'A', 'T', 'B', 'L', 'J', 'G']);

export function validatePAN(pan) {
  if (!/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(pan)) {
    return { valid: false, entityValid: false };
  }
  return {
    valid: true,
    entityValid: VALID_PAN_ENTITY_CODES.has(pan[3]),
  };
}

const KNOWN_IFSC_PREFIXES = new Set([
  'SBIN', 'HDFC', 'ICIC', 'AXIS', 'KKBK', 'PUNB', 'BARB', 'CNRB', 'UBIN',
  'IDIB', 'BKID', 'IOBA', 'YESB', 'INDB', 'FDRL', 'UTIB', 'CITI', 'HSBC',
  'SCBL', 'DBSS', 'IDFB', 'RATN', 'MAHB', 'UCBA', 'PSIB', 'KARB', 'KVBL',
  'TMBL', 'CIUB', 'SIBL', 'DLXB', 'JSFB', 'AUBL', 'ESFB', 'PYTM', 'AIRP',
]);

export function validateIFSC(code) {
  if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(code)) {
    return { valid: false, knownBank: false };
  }
  return {
    valid: true,
    knownBank: KNOWN_IFSC_PREFIXES.has(code.slice(0, 4)),
  };
}

export const KNOWN_UPI_HANDLES = new Set([
  'okicici', 'okaxis', 'okhdfcbank', 'oksbi', 'ybl', 'ibl', 'axl', 'paytm',
  'upi', 'apl', 'fbl', 'sbi', 'icici', 'hdfcbank', 'axisbank', 'kotak',
  'indus', 'federal', 'barodampay', 'pnb', 'cnrb', 'waicici', 'wahdfcbank',
  'wasbi', 'waaxis', 'airtel', 'jio', 'slice', 'cred', 'jupiteraxis', 'ikwik',
  'freecharge', 'pingpay', 'mahb', 'united', 'ubi', 'boi', 'citi', 'hsbc',
]);

export function isValidIPv4(ip) {
  const parts = ip.split('.');
  if (parts.length !== 4) return false;
  return parts.every((part) => {
    if (!/^\d{1,3}$/.test(part)) return false;
    if (part.length > 1 && part.startsWith('0')) return false;
    const num = Number(part);
    return num >= 0 && num <= 255;
  });
}

const SENSITIVE_URL_PARAMS = [
  'token', 'access_token', 'auth', 'auth_token', 'api_key', 'apikey', 'key',
  'secret', 'password', 'passwd', 'pwd', 'session', 'session_id', 'sid',
  'jwt', 'signature', 'sig', 'email', 'phone', 'mobile', 'aadhaar', 'pan',
  'ssn', 'user', 'username', 'otp', 'pin', 'client_secret', 'private_key',
];

/**
 * Evaluates whether a URL contains sensitive query parameters, embedded credentials,
 * or sensitive token/user paths.
 */
export function analyzeSensitiveUrl(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    const reasons = [];

    if (parsed.username || parsed.password) {
      reasons.push('contains embedded username/password credentials');
    }

    const foundParams = [];
    for (const [paramName, paramVal] of parsed.searchParams.entries()) {
      const lower = paramName.toLowerCase();
      if (SENSITIVE_URL_PARAMS.some((k) => lower === k || lower.includes(k))) {
        foundParams.push(paramName);
      } else if (/@/.test(paramVal) || /^[A-Za-z0-9_-]{24,}$/.test(paramVal)) {
        foundParams.push(paramName);
      }
    }

    if (foundParams.length > 0) {
      reasons.push(`sensitive query parameter(s): ${foundParams.join(', ')}`);
    }

    if (/\/(reset-password|auth\/callback|oauth\/token|admin\/export)/i.test(parsed.pathname) && parsed.search) {
      reasons.push('sensitive authentication or export endpoint with parameters');
    }

    return {
      isSensitive: reasons.length > 0,
      reasons,
    };
  } catch {
    return { isSensitive: false, reasons: [] };
  }
}

/**
 * Estimates Shannon entropy of a string to help validate API keys/tokens.
 */
export function shannonEntropy(str) {
  if (!str || str.length === 0) return 0;
  const counts = new Map();
  for (const ch of str) {
    counts.set(ch, (counts.get(ch) || 0) + 1);
  }
  let entropy = 0;
  for (const count of counts.values()) {
    const p = count / str.length;
    entropy -= p * Math.log2(p);
  }
  return entropy;
}
