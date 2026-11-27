/**
 * Client-side file validation helper for PrivacyGuard AI.
 * Restricts uploads to plain-text .txt and .csv files up to 10 MB.
 */

export const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024;

export function formatBytes(bytes) {
  if (!bytes || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function validateUploadFile(file) {
  if (!file || !file.name) {
    return { valid: false, error: 'No file selected.' };
  }

  const nameLower = file.name.toLowerCase();
  const isTxt = nameLower.endsWith('.txt');
  const isCsv = nameLower.endsWith('.csv');

  if (!isTxt && !isCsv) {
    return {
      valid: false,
      error: `Unsupported file "${file.name}". Please upload a plain-text .txt or .csv file. Binary formats (.pdf, .docx, images) are blocked to protect browser stability.`,
    };
  }

  if (typeof file.size === 'number' && file.size > MAX_FILE_SIZE_BYTES) {
    return {
      valid: false,
      error: `File "${file.name}" (${formatBytes(file.size)}) exceeds the 10 MB browser memory safety limit.`,
    };
  }

  return { valid: true, isTxt, isCsv, error: '' };
}
