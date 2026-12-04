import { describe, expect, it } from "vitest";
import { PDFDocument, PDFName, PDFString, StandardFonts, rgb } from "pdf-lib";
import {
  applyReverseOffsetRedaction,
  detectRegexPii,
  getSemanticToken,
} from "@/lib/regexEngine";
import {
  hashSensitiveValue,
  withEphemeralBuffer,
  zeroFillBuffer,
} from "@/lib/memoryHygiene";
import { stripAllPdfMetadata } from "@/lib/metadataSanitizer";
import { runForensicSanityGate } from "@/lib/forensicGate";
import { ForensicRedactionStrategy } from "@/lib/redaction/forensicStrategy";
import { validatePdfHeaderBytes } from "@/lib/pdfValidation";

describe("Stage 1: Regex PII Engine & Offset-Sorted Reverse Replacement", () => {
  it("detects email, phone, SSN, IPv4, and dates with confidence 1.0", () => {
    const sample =
      "Contact jane.doe@example.com or 415-555-0192. SSN: 123-45-6789, IP: 192.168.1.42, DOB: 1990-05-14.";
    const spans = detectRegexPii(sample);

    const categories = spans.map((s) => s.category);
    expect(categories).toContain("EMAIL");
    expect(categories).toContain("PHONE");
    expect(categories).toContain("SSN");
    expect(categories).toContain("IP_ADDRESS");
    expect(categories).toContain("DATE");
    expect(spans.every((s) => s.confidence === 1.0)).toBe(true);

    const withTokens = spans.map((s, i) => ({
      ...s,
      replacementToken: getSemanticToken(s.category, i + 1),
    }));
    const redactedText = applyReverseOffsetRedaction(sample, withTokens);

    expect(redactedText).not.toContain("jane.doe@example.com");
    expect(redactedText).not.toContain("415-555-0192");
    expect(redactedText).not.toContain("123-45-6789");
    expect(redactedText).not.toContain("192.168.1.42");
    expect(redactedText).not.toContain("1990-05-14");
    expect(redactedText).toContain("[ID_REDACTED]");
    expect(redactedText).toContain("[DATE_REDACTED]");
  });
});

describe("Phase 3: Memory Hygiene & Salted HMAC-SHA256", () => {
  it("produces non-reversible HMAC-SHA256 hashes and zero-fills buffers", async () => {
    const hash = hashSensitiveValue("123-45-6789");
    expect(hash).toHaveLength(64);
    expect(hash).not.toContain("123-45-6789");

    const raw = Buffer.from("sensitive-pdf-bytes");
    zeroFillBuffer(raw);
    expect(raw.every((b) => b === 0)).toBe(true);

    let capturedRef: Buffer | null = null;
    await withEphemeralBuffer(Uint8Array.from([1, 2, 3, 4]), async (buf) => {
      capturedRef = buf;
      expect(buf[0]).toBe(1);
    });
    expect(capturedRef!.every((b) => b === 0)).toBe(true);
  });
});

describe("PDF Header Validation", () => {
  it("accepts valid %PDF- header and rejects non-PDF bytes", () => {
    const valid = new TextEncoder().encode("%PDF-1.7\n...");
    const invalid = new TextEncoder().encode("<html>not a pdf</html>");
    expect(validatePdfHeaderBytes(valid).valid).toBe(true);
    expect(validatePdfHeaderBytes(invalid).valid).toBe(false);
  });
});

describe("End-to-End Forensic Redaction Pipeline", () => {
  it("rasterizes PII, strips all metadata, rebuilds xref, and passes forensic gate", async () => {
    const doc = await PDFDocument.create();
    doc.setTitle("Confidential Employee Record");
    doc.setAuthor("HR Department");
    doc.setCreator("Internal Payroll System");
    doc.setProducer("Test Producer");
    doc.setSubject("PII Sample");
    doc.setKeywords(["confidential", "ssn"]);

    const font = await doc.embedFont(StandardFonts.Helvetica);
    const page = doc.addPage([612, 792]);
    page.drawText("Employee Email: alice.smith@example.org", {
      x: 50,
      y: 700,
      size: 12,
      font,
      color: rgb(0, 0, 0),
    });
    page.drawText("SSN: 123-45-6789", {
      x: 50,
      y: 675,
      size: 12,
      font,
      color: rgb(0, 0, 0),
    });

    // Add a dummy annotation to verify /Annots stripping
    const annotRef = doc.context.register(
      doc.context.obj({
        Type: "Annot",
        Subtype: "Text",
        Contents: PDFString.of("Internal note"),
        Rect: [50, 650, 100, 670],
      })
    );
    page.node.set(PDFName.of("Annots"), doc.context.obj([annotRef]));

    const originalBytes = await doc.save();
    const pdfAb = new ArrayBuffer(originalBytes.byteLength);
    new Uint8Array(pdfAb).set(originalBytes);

    const strategy = new ForensicRedactionStrategy();
    const result = await strategy.redactPdf(pdfAb, {
      fileName: "employee-record.pdf",
    });

    expect(result.pageCount).toBe(1);
    expect(result.findings.length).toBeGreaterThanOrEqual(2);
    expect(result.forensicReport.passed).toBe(true);
    expect(result.forensicReport.survivingPiiBytes).toBe(0);
    expect(result.forensicReport.metadataFieldsRemaining).toBe(0);
    expect(result.forensicReport.rasterizedPages).toBe(1);
    expect(result.forensicReport.xrefRebuilt).toBe(true);

    // Ensure auditManifest contains zero raw PII
    const manifestJson = JSON.stringify(result.auditManifest);
    expect(manifestJson).not.toContain("alice.smith@example.org");
    expect(manifestJson).not.toContain("123-45-6789");

    // Re-verify raw output PDF bytes directly
    const outputBytes = Uint8Array.from(
      Buffer.from(result.redactedPdfBase64, "base64")
    );
    const gateCheck = await runForensicSanityGate({
      outputPdfBytes: outputBytes,
      expectedPageCount: 1,
      redactedRawStrings: ["alice.smith@example.org", "123-45-6789"],
      metadataFieldsStripped: result.forensicReport.metadataFieldsStripped,
      annotationsRemoved: result.forensicReport.annotationsRemoved,
      rasterizedPages: 1,
    });
    expect(gateCheck.passed).toBe(true);

    // Also test stripAllPdfMetadata directly
    const dirtyDoc = await PDFDocument.load(originalBytes);
    const stripRes = stripAllPdfMetadata(dirtyDoc);
    expect(stripRes.metadataFieldsStripped).toBeGreaterThan(0);
    expect(stripRes.annotationsRemoved).toBe(1);
  });
});
