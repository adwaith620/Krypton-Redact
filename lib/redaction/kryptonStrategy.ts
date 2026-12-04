import { ForensicRedactionStrategy } from "@/lib/redaction/forensicStrategy";
import type { RedactionOptions, RedactionResult, RedactionStrategy } from "@/types/redaction";

/**
 * Krypton-Redact Forensic Strategy:
 * - Hybrid detection (Stage 1 Regex + Stage 2 Gemini contextual LLM)
 * - Native Node.js PDF rasterization (@napi-rs/canvas + pdfjs-dist/legacy/build/pdf.mjs)
 * - Solid (0, 0, 0) pixel destruction & clean pdf-lib rebuild (zero Tj/TJ, zero /Info or XMP, zero /Annots)
 * - Ephemeral RAM zero-fill (buffer.fill(0))
 * - Post-Sanitization Forensic Sanity Gate
 */
export class KryptonRedactionStrategy implements RedactionStrategy {
  public readonly name = "krypton-forensic-v1";
  private readonly inner = new ForensicRedactionStrategy();

  public redactPdf(
    pdfBuffer: ArrayBuffer,
    options?: RedactionOptions
  ): Promise<RedactionResult> {
    return this.inner.redactPdf(pdfBuffer, options);
  }
}
