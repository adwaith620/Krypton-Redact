import { PDFDocument, PDFName } from "pdf-lib";
import type { ForensicReport } from "@/types/redaction";

const FORBIDDEN_METADATA_MARKERS = [
  "/Author",
  "/Creator",
  "/Producer",
  "/Title",
  "/Subject",
  "/Keywords",
  "/CreationDate",
  "/ModDate",
  "/Metadata",
  "/PieceInfo",
  "/Annots",
  "/EmbeddedFiles",
];

export interface ForensicGateInput {
  outputPdfBytes: Uint8Array;
  expectedPageCount: number;
  redactedRawStrings: string[];
  metadataFieldsStripped: number;
  annotationsRemoved: number;
  rasterizedPages: number;
}

/**
 * Phase 4 — Post-Sanitization Forensic Sanity Gate:
 * Scans raw output PDF bytes to verify 0 surviving clear-text PII matches,
 * audits metadata/annotations absence, and verifies structural page count.
 */
export async function runForensicSanityGate(
  input: ForensicGateInput
): Promise<ForensicReport> {
  const {
    outputPdfBytes,
    expectedPageCount,
    redactedRawStrings,
    metadataFieldsStripped,
    annotationsRemoved,
    rasterizedPages,
  } = input;

  // 1. Raw Byte Scan: verify 0 surviving clear-text matches for every redacted PII string
  // Decode as latin1 (1:1 byte-to-char mapping) so binary streams are scanned accurately
  const rawAsciiView = Buffer.from(
    outputPdfBytes.buffer,
    outputPdfBytes.byteOffset,
    outputPdfBytes.byteLength
  ).toString("latin1");

  let survivingPiiBytes = 0;
  const uniqueStrings = new Set(
    redactedRawStrings.map((s) => s.trim()).filter((s) => s.length >= 4)
  );
  for (const pii of uniqueStrings) {
    if (rawAsciiView.includes(pii)) {
      survivingPiiBytes += Buffer.byteLength(pii, "utf8");
    }
  }

  // 2. Metadata Audit: verify /Author, /Creator, /Producer, XMP /Metadata, /Annots, /EmbeddedFiles are absent
  let metadataFieldsRemaining = 0;
  for (const marker of FORBIDDEN_METADATA_MARKERS) {
    if (rawAsciiView.includes(marker)) {
      metadataFieldsRemaining++;
    }
  }

  // 3. Structural Integrity: verify page count matches original PDF and xref is valid
  let pageCountMatches = false;
  let xrefRebuilt = false;
  try {
    const parsed = await PDFDocument.load(outputPdfBytes, {
      ignoreEncryption: true,
    });
    pageCountMatches = parsed.getPageCount() === expectedPageCount;

    // Confirm catalog has no /Metadata or /Annots on any page
    if (parsed.catalog.has(PDFName.of("Metadata"))) {
      metadataFieldsRemaining++;
    }
    for (const p of parsed.getPages()) {
      if (p.node.has(PDFName.of("Annots"))) {
        metadataFieldsRemaining++;
      }
    }

    // Confirm single %%EOF (no incremental save history)
    const eofMatches = rawAsciiView.match(/%%EOF/g);
    xrefRebuilt = Boolean(eofMatches && eofMatches.length === 1);
  } catch {
    pageCountMatches = false;
    xrefRebuilt = false;
  }

  const passed =
    survivingPiiBytes === 0 &&
    metadataFieldsRemaining === 0 &&
    pageCountMatches &&
    xrefRebuilt &&
    rasterizedPages === expectedPageCount;

  return {
    passed,
    survivingPiiBytes,
    metadataFieldsStripped,
    metadataFieldsRemaining,
    annotationsRemoved,
    rasterizedPages,
    xrefRebuilt,
    verifiedAt: new Date().toISOString(),
  };
}
