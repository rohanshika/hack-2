import { detectPII } from './detector.js';
import { getReplacementText } from './redactor.js';

/**
 * RFC-4180 compliant CSV parser and serializer.
 * Guarantees row and column preservation when exporting sanitized CSV files.
 */

export function parseCSV(csvText) {
  if (!csvText || typeof csvText !== 'string') return [];

  const rows = [];
  let currentRow = [];
  let currentField = '';
  let inQuotes = false;

  for (let i = 0; i < csvText.length; i += 1) {
    const ch = csvText[i];
    const next = csvText[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        currentField += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        currentField += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      currentRow.push(currentField);
      currentField = '';
    } else if (ch === '\r' && next === '\n') {
      currentRow.push(currentField);
      rows.push(currentRow);
      currentRow = [];
      currentField = '';
      i += 1;
    } else if (ch === '\n' || ch === '\r') {
      currentRow.push(currentField);
      rows.push(currentRow);
      currentRow = [];
      currentField = '';
    } else {
      currentField += ch;
    }
  }

  if (currentField.length > 0 || currentRow.length > 0) {
    currentRow.push(currentField);
    rows.push(currentRow);
  }

  return rows;
}

function escapeCSVField(value) {
  const str = String(value ?? '');
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function serializeCSV(rows) {
  return rows.map((row) => row.map(escapeCSVField).join(',')).join('\n');
}

/**
 * Sanitizes CSV content cell-by-cell while preserving exact row/column structure,
 * even if replacement strings contain commas or quotes.
 */
export function sanitizeCSVPreservingStructure(
  originalCsv,
  detections,
  redactedIds,
  method = 'category',
  customText = '[MASKED]',
  customRules = []
) {
  const rows = parseCSV(originalCsv);
  if (rows.length === 0) return '';

  // Build set of redacted values + types from user selections so ignored items remain untouched
  const redactedDetections = detections.filter((d) => redactedIds.has(d.id));
  if (redactedDetections.length === 0) {
    return serializeCSV(rows);
  }

  const redactedValueSet = new Set(redactedDetections.map((d) => `${d.type}::${d.value}`));

  const sanitizedRows = rows.map((row, rowIdx) => {
    // Preserve header row intact if rowIdx === 0 unless a literal value in header was flagged
    return row.map((cell, colIdx) => {
      if (!cell) return cell;
      // Include header hint for context-aware rules (e.g., "aadhaar", "pan", "account")
      const header = rows[0]?.[colIdx] || '';
      const cellDetections = detectPII(
        rowIdx > 0 && header ? `${header}: ${cell}` : cell,
        customRules
      );
      const prefixLen = rowIdx > 0 && header ? header.length + 2 : 0;

      // Map detections back to cell coordinate space
      const relevant = cellDetections
        .filter((d) => d.start >= prefixLen)
        .map((d) => ({
          ...d,
          start: d.start - prefixLen,
          end: d.end - prefixLen,
        }))
        .filter((d) => redactedValueSet.has(`${d.type}::${d.value}`) || redactedIds.has(d.id))
        .sort((a, b) => a.start - b.start);

      if (relevant.length === 0) return cell;

      let out = '';
      let cursor = 0;
      for (const det of relevant) {
        if (det.start < cursor) continue;
        out += cell.slice(cursor, det.start);
        out += getReplacementText(det, method, customText);
        cursor = det.end;
      }
      out += cell.slice(cursor);
      return out;
    });
  });

  return serializeCSV(sanitizedRows);
}
