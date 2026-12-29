/**
 * Extracts plain text from a DOCX for a safe in-app preview.
 * Mammoth HTML conversion is intentionally avoided because uploaded documents are untrusted.
 */
export async function extractDocxPreviewText(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    throw new TypeError('A non-empty DOCX buffer is required.');
  }

  const mammothModule = await import('mammoth');
  const mammoth = mammothModule.default ?? mammothModule;
  const result = await mammoth.extractRawText({ buffer });
  return typeof result?.value === 'string' ? result.value : '';
}
