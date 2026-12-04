export const MAX_PDF_BYTES = 15 * 1024 * 1024; // 15 MB
const PDF_MAGIC_PREFIX = [0x25, 0x50, 0x44, 0x46, 0x2d]; // %PDF-

export interface PdfValidationResult {
  valid: boolean;
  error?: string;
}

export function validatePdfHeaderBytes(bytes: Uint8Array): PdfValidationResult {
  if (bytes.byteLength === 0) {
    return { valid: false, error: "The uploaded PDF file is empty." };
  }
  if (bytes.byteLength > MAX_PDF_BYTES) {
    return {
      valid: false,
      error: "File exceeds the 15 MB maximum upload limit.",
    };
  }
  if (bytes.byteLength < PDF_MAGIC_PREFIX.length) {
    return {
      valid: false,
      error: "Invalid file header. Only valid %PDF- documents are accepted.",
    };
  }
  for (let i = 0; i < PDF_MAGIC_PREFIX.length; i++) {
    if (bytes[i] !== PDF_MAGIC_PREFIX[i]) {
      return {
        valid: false,
        error: "Invalid file signature. Expected %PDF- magic bytes.",
      };
    }
  }
  return { valid: true };
}

export function validatePdfMetadata(
  fileName: string,
  mimeType: string,
  sizeBytes: number
): PdfValidationResult {
  if (!fileName.toLowerCase().endsWith(".pdf")) {
    return { valid: false, error: "File extension must be .pdf." };
  }
  if (mimeType && mimeType !== "application/pdf") {
    return {
      valid: false,
      error: "Invalid MIME type. Expected application/pdf.",
    };
  }
  if (sizeBytes <= 0) {
    return { valid: false, error: "The uploaded PDF file is empty." };
  }
  if (sizeBytes > MAX_PDF_BYTES) {
    return {
      valid: false,
      error: "File exceeds the 15 MB maximum upload limit.",
    };
  }
  return { valid: true };
}
