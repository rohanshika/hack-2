/**
 * Client-side Redaction Engine supporting standard, category-labeled,
 * partial-masking, and custom replacement modes.
 */

/**
 * Generates a partial mask preserving minimal non-sensitive context characters.
 */
export function applyPartialMask(value, type) {
  if (!value) return '[REDACTED]';

  switch (type) {
    case 'EMAIL': {
      const atIdx = value.indexOf('@');
      if (atIdx <= 0) return '****@****';
      const local = value.slice(0, atIdx);
      const domain = value.slice(atIdx);
      const visible = local.slice(0, Math.min(2, local.length));
      return `${visible}****${domain}`;
    }

    case 'UPI_ID': {
      const atIdx = value.indexOf('@');
      if (atIdx <= 0) return '****@upi';
      const user = value.slice(0, atIdx);
      const handle = value.slice(atIdx);
      return `${user.slice(0, Math.min(2, user.length))}****${handle}`;
    }

    case 'PHONE': {
      const digits = value.replace(/\D/g, '');
      const last4 = digits.slice(-4);
      if (value.startsWith('+91')) {
        return `+91 ******${last4}`;
      }
      return `${'*'.repeat(Math.max(4, digits.length - 4))}${last4}`;
    }

    case 'CREDIT_CARD': {
      const digits = value.replace(/\D/g, '');
      const last4 = digits.slice(-4);
      return `**** **** **** ${last4}`;
    }

    case 'AADHAAR': {
      const digits = value.replace(/\D/g, '');
      const last4 = digits.slice(-4);
      return `XXXX XXXX ${last4}`;
    }

    case 'PAN': {
      if (value.length === 10) {
        return `${value.slice(0, 2)}*****${value.slice(7)}`;
      }
      return `${value.slice(0, 2)}****`;
    }

    case 'BANK_ACCOUNT': {
      const last4 = value.slice(-4);
      return `${'*'.repeat(Math.max(4, value.length - 4))}${last4}`;
    }

    case 'IFSC': {
      return `${value.slice(0, 5)}******`;
    }

    case 'PASSPORT': {
      return `${value.slice(0, 2)}${'*'.repeat(Math.max(3, value.length - 3))}${value.slice(-1)}`;
    }

    case 'PIN_CODE': {
      return `${value.slice(0, 2)}****`;
    }

    case 'FULL_NAME': {
      return value
        .split(/\s+/)
        .map((word) => (word.length > 1 ? `${word[0]}${'*'.repeat(Math.min(4, word.length - 1))}` : '*'))
        .join(' ');
    }

    case 'ADDRESS': {
      const parts = value.split(',');
      if (parts.length > 1) {
        return `[MASKED_STREET], ${parts[parts.length - 1].trim()}`;
      }
      return `${value.slice(0, 4)}****[MASKED]`;
    }

    case 'IP_ADDRESS': {
      if (value.includes('.')) {
        const octets = value.split('.');
        return `${octets[0]}.${octets[1]}.***.***`;
      }
      return `${value.slice(0, 6)}:****:****`;
    }

    case 'SENSITIVE_URL': {
      try {
        const u = new URL(value);
        return `${u.origin}${u.pathname}?[REDACTED_PARAMS]`;
      } catch {
        return `${value.slice(0, 18)}...[MASKED_URL]`;
      }
    }

    case 'API_KEY': {
      if (value.length > 8) {
        return `${value.slice(0, 4)}${'*'.repeat(8)}${value.slice(-2)}`;
      }
      return '********';
    }

    case 'PASSWORD': {
      return '********';
    }

    default: {
      if (value.length <= 4) return '****';
      return `${value.slice(0, 2)}${'*'.repeat(Math.min(6, value.length - 2))}`;
    }
  }
}

/**
 * Resolves the replacement string for a single detection based on redaction settings.
 */
export function getReplacementText(detection, method = 'category', customText = '[MASKED]') {
  switch (method) {
    case 'standard':
      return '[REDACTED]';
    case 'category':
      return detection.tag || `[${detection.type}]`;
    case 'partial':
      return applyPartialMask(detection.value, detection.type);
    case 'custom':
      return customText && customText.length > 0 ? customText : '[REDACTED]';
    default:
      return '[REDACTED]';
  }
}

/**
 * Produces sanitized text by replacing all detections whose IDs are in `redactedIds`.
 * Preserves exact untouched regions and handles index offsets cleanly.
 */
export function sanitizeText(originalText, detections, redactedIds, method = 'category', customText = '[MASKED]') {
  if (!originalText) return '';
  if (!detections || detections.length === 0 || !redactedIds || redactedIds.size === 0) {
    return originalText;
  }

  const activeRedactions = detections
    .filter((d) => redactedIds.has(d.id))
    .sort((a, b) => a.start - b.start);

  if (activeRedactions.length === 0) return originalText;

  let result = '';
  let cursor = 0;

  for (const det of activeRedactions) {
    if (det.start < cursor) continue; // Defensive overlap guard
    result += originalText.slice(cursor, det.start);
    result += getReplacementText(det, method, customText);
    cursor = det.end;
  }

  result += originalText.slice(cursor);
  return result;
}
