export type PiiCategory =
  | "EMAIL"
  | "PHONE"
  | "SSN"
  | "CREDIT_CARD"
  | "IP_ADDRESS"
  | "DATE"
  | "PERSON"
  | "ADDRESS"
  | "QUASI_ID";

export interface PdfBoundingBox {
  /** X coordinate in PDF points from left edge */
  x: number;
  /** Y coordinate in PDF points from bottom edge */
  y: number;
  /** Width in PDF points */
  width: number;
  /** Height in PDF points */
  height: number;
}

export interface RedactionFinding {
  id: string;
  page: number;
  label: string;
  category: PiiCategory | string;
  confidence: number;
  approved: boolean;
  source?: "regex" | "llm";
  replacementToken?: string;
  hmacHash?: string;
  startOffset?: number;
  endOffset?: number;
  bbox?: PdfBoundingBox;
}

export interface ForensicReport {
  passed: boolean;
  survivingPiiBytes: number;
  metadataFieldsStripped: number;
  metadataFieldsRemaining: number;
  annotationsRemoved: number;
  rasterizedPages: number;
  xrefRebuilt: boolean;
  verifiedAt: string;
}

export interface AuditManifestEntry {
  id: string;
  page: number;
  category: string;
  replacementToken: string;
  hmacHash: string;
  startOffset: number;
  endOffset: number;
  confidence: number;
  source: "regex" | "llm";
}

export interface RedactionResult {
  originalFileName: string;
  redactedPdfBase64: string;
  pageCount: number;
  findings: RedactionFinding[];
  processingMs: number;
  forensicReport: ForensicReport;
  auditManifest: AuditManifestEntry[];
}

export interface RedactionOptions {
  approvedIds?: string[];
  excludedIds?: string[];
  fileName?: string;
}

export interface RedactionStrategy {
  name: string;
  redactPdf(
    pdfBuffer: ArrayBuffer,
    options?: RedactionOptions
  ): Promise<RedactionResult>;
}
