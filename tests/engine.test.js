import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import { detectPII } from '../src/engine/detector.js';
import { sanitizeText, applyPartialMask } from '../src/engine/redactor.js';
import { parseCSV, sanitizeCSVPreservingStructure } from '../src/engine/csv.js';
import { computeAnalytics, buildSanitizationReport } from '../src/engine/scoring.js';
import { isValidLuhn, isValidVerhoeff } from '../src/engine/validators.js';
import { validateUploadFile } from '../src/engine/fileValidation.js';
import { SAMPLE_TEXT_DATA, SAMPLE_CSV_DATA } from '../src/engine/sampleData.js';

test('Verhoeff and Luhn validators work accurately', () => {
  assert.equal(isValidVerhoeff('4991 1866 5246'), true);
  assert.equal(isValidVerhoeff('2341 5678 9120'), true);
  assert.equal(isValidVerhoeff('5432 8765 1099'), true);
  assert.equal(isValidVerhoeff('4991 1866 5241'), false);

  assert.equal(isValidLuhn('4532-0151-1283-0366'), true);
  assert.equal(isValidLuhn('4532-0151-1283-0367'), false);
});

test('Detects Indian phone numbers, emails, Aadhaar, PAN, and credit cards accurately', () => {
  const snippet = [
    'Phone: +91 98765 43210, Landline: 022-24567890, Mobile: 9765432109',
    'Email: test.user@example.in',
    'Aadhaar: 4991 1866 5246',
    'PAN: ABCDE1234F',
    'Card: 4532-0151-1283-0366',
    'Invalid Card: 4532-0151-1283-0367',
  ].join('\n');

  const detections = detectPII(snippet);
  const phones = detections.filter((d) => d.type === 'PHONE');
  assert.equal(phones.length, 3);
  assert.equal(detections.filter((d) => d.type === 'EMAIL').length, 1);
  assert.equal(detections.filter((d) => d.type === 'AADHAAR').length, 1);
  assert.equal(detections.filter((d) => d.type === 'PAN').length, 1);
  // Only Luhn-valid card should be flagged
  const cards = detections.filter((d) => d.type === 'CREDIT_CARD');
  assert.equal(cards.length, 1);
  assert.equal(cards[0].value, '4532-0151-1283-0366');
});

test('Detects all core PII categories without overlapping spans', () => {
  const detections = detectPII(SAMPLE_TEXT_DATA);
  assert.ok(detections.length >= 15, `Expected >= 15 detections, got ${detections.length}`);

  const types = new Set(detections.map((d) => d.type));
  for (const expected of [
    'FULL_NAME',
    'EMAIL',
    'PHONE',
    'ADDRESS',
    'AADHAAR',
    'PAN',
    'PASSPORT',
    'PIN_CODE',
    'CREDIT_CARD',
    'BANK_ACCOUNT',
    'IFSC',
    'UPI_ID',
    'IP_ADDRESS',
    'SENSITIVE_URL',
    'API_KEY',
    'PASSWORD',
  ]) {
    assert.ok(types.has(expected), `Missing expected detection type: ${expected}`);
  }

  for (let i = 1; i < detections.length; i += 1) {
    assert.ok(
      detections[i].start >= detections[i - 1].end,
      `Overlap detected between ${detections[i - 1].type} and ${detections[i].type}`
    );
  }
});

test('Handles empty or null input safely', () => {
  assert.deepEqual(detectPII(''), []);
  assert.deepEqual(detectPII('   \n  '), []);
  assert.deepEqual(detectPII(null), []);
  assert.equal(sanitizeText('', [], new Set()), '');
});

test('File upload validator accepts .txt/.csv and rejects invalid or oversized files', () => {
  assert.equal(validateUploadFile({ name: 'records.txt', size: 1024 }).valid, true);
  assert.equal(validateUploadFile({ name: 'customers.CSV', size: 2048 }).isCsv, true);

  const pdfCheck = validateUploadFile({ name: 'secret.pdf', size: 1024 });
  assert.equal(pdfCheck.valid, false);
  assert.match(pdfCheck.error, /Unsupported file/);

  const bigCheck = validateUploadFile({ name: 'huge.txt', size: 20 * 1024 * 1024 });
  assert.equal(bigCheck.valid, false);
  assert.match(bigCheck.error, /10 MB/);
});

test('Supports custom detection rules', () => {
  const text = 'Internal Project: PROJ-ALPHA-99 assigned to ticket TKT-404.';
  const rules = [
    { id: 'r1', name: 'Project Code', pattern: 'PROJ-[A-Z]+-\\d+', isRegex: true, category: 'digital', enabled: true },
  ];
  const detections = detectPII(text, rules);
  assert.equal(detections.length, 1);
  assert.equal(detections[0].type, 'CUSTOM');
  assert.equal(detections[0].value, 'PROJ-ALPHA-99');
});

test('Redacting selected detections leaves unselected items untouched', () => {
  const text = 'Email: rohan@gmail.com | PAN: ABCDE1234F';
  const detections = detectPII(text);
  const emailDet = detections.find((d) => d.type === 'EMAIL');
  assert.ok(emailDet);

  const selectedOnly = new Set([emailDet.id]);
  const output = sanitizeText(text, detections, selectedOnly, 'category');
  assert.equal(output, 'Email: [EMAIL] | PAN: ABCDE1234F');
});

test('Redaction engine supports standard, category, partial, and custom modes', () => {
  const text = 'Contact rohan.sharma@gmail.com or +91 98765 43210.';
  const detections = detectPII(text);
  const allIds = new Set(detections.map((d) => d.id));

  assert.equal(
    sanitizeText(text, detections, allIds, 'standard'),
    'Contact [REDACTED] or [REDACTED].'
  );
  assert.equal(
    sanitizeText(text, detections, allIds, 'category'),
    'Contact [EMAIL] or [PHONE].'
  );
  assert.equal(
    sanitizeText(text, detections, allIds, 'partial'),
    'Contact ro****@gmail.com or +91 ******3210.'
  );
  assert.equal(
    sanitizeText(text, detections, allIds, 'custom', '<HIDDEN>'),
    'Contact <HIDDEN> or <HIDDEN>.'
  );
  assert.equal(applyPartialMask('4991 1866 5246', 'AADHAAR'), 'XXXX XXXX 5246');
});

test('CSV sanitization preserves row and column structure even with quoted commas', () => {
  const detections = detectPII(SAMPLE_CSV_DATA);
  const allIds = new Set(detections.map((d) => d.id));
  const sanitizedCsv = sanitizeCSVPreservingStructure(SAMPLE_CSV_DATA, detections, allIds, 'category');

  const originalRows = parseCSV(SAMPLE_CSV_DATA);
  const sanitizedRows = parseCSV(sanitizedCsv);

  assert.equal(sanitizedRows.length, originalRows.length);
  for (let r = 0; r < originalRows.length; r += 1) {
    assert.equal(sanitizedRows[r].length, originalRows[r].length);
  }
  assert.deepEqual(sanitizedRows[0], originalRows[0]);
  assert.ok(!sanitizedCsv.includes('aarav.verma@gmail.com'));
  assert.ok(!sanitizedCsv.includes('4991 1866 5246'));
});

test('Analytics and sanitization report never include raw PII values', () => {
  const detections = detectPII(SAMPLE_TEXT_DATA);
  const redactedIds = new Set(detections.map((d) => d.id));
  const ignoredIds = new Set();

  const analytics = computeAnalytics(SAMPLE_TEXT_DATA, detections, redactedIds, ignoredIds);
  assert.equal(analytics.sanitizationPercentage, 100);
  assert.equal(analytics.currentRiskScore, 0);
  assert.ok(analytics.initialRiskScore > 70);

  const report = buildSanitizationReport({
    analytics,
    detections,
    redactedIds,
    ignoredIds,
    redactionMethod: 'category',
    fileMeta: null,
  });

  const serializedReport = JSON.stringify(report);
  assert.equal(report.processingMode, '100% client-side');
  assert.ok(!serializedReport.includes('rohan.sharma94@gmail.com'));
  assert.ok(!serializedReport.includes('4991 1866 5246'));
  assert.ok(!serializedReport.includes('ABCDE1234F'));
  assert.ok(!serializedReport.includes('DemoPass#2026!'));
});

test('Source code contains zero external network or AI API calls', () => {
  const srcDir = path.resolve('src');
  const walk = (dir) =>
    fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
      const full = path.join(dir, entry.name);
      return entry.isDirectory() ? walk(full) : [full];
    });

  for (const file of walk(srcDir)) {
    const content = fs.readFileSync(file, 'utf8');
    assert.equal(/\bfetch\s*\(/.test(content), false, `Unexpected fetch() in ${file}`);
    assert.equal(/XMLHttpRequest/.test(content), false, `Unexpected XMLHttpRequest in ${file}`);
  }
});
