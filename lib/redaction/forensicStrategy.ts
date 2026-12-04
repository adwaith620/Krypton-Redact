import path from "node:path";
import { createCanvas, DOMMatrix, Path2D } from "@napi-rs/canvas";
import { PDFDocument } from "pdf-lib";
import type {
  AuditManifestEntry,
  PdfBoundingBox,
  RedactionFinding,
  RedactionOptions,
  RedactionResult,
  RedactionStrategy,
} from "@/types/redaction";
import {
  applyReverseOffsetRedaction,
  detectRegexPii,
  getSemanticToken,
  type DetectedSpan,
} from "@/lib/regexEngine";
import { detectContextualPiiWithGemini } from "@/lib/llmEngine";
import { hashSensitiveValue, zeroFillBuffer } from "@/lib/memoryHygiene";
import { stripAllPdfMetadata } from "@/lib/metadataSanitizer";
import { runForensicSanityGate } from "@/lib/forensicGate";

const RASTER_DPI = 200;
const PDF_POINTS_PER_INCH = 72;
const RASTER_SCALE = RASTER_DPI / PDF_POINTS_PER_INCH;

interface TextItemLike {
  str: string;
  transform: number[];
  width: number;
  height: number;
  hasEOL?: boolean;
}

interface TextItemRange {
  start: number;
  end: number;
  item: TextItemLike;
}

/**
 * Ensures @napi-rs/canvas DOMMatrix is available for pdfjs-dist in Node.js.
 */
function ensureNodeCanvasGlobals(): void {
  const g = globalThis as Record<string, unknown>;
  if (!g.DOMMatrix) {
    g.DOMMatrix = DOMMatrix;
  }
  if (!g.Path2D && Path2D) {
    g.Path2D = Path2D;
  }
}

/**
 * Builds concatenated page text and a character-offset-to-TextItem lookup table.
 */
function buildPageTextIndex(items: TextItemLike[]): {
  pageText: string;
  ranges: TextItemRange[];
} {
  let pageText = "";
  const ranges: TextItemRange[] = [];

  for (const item of items) {
    if (!item.str) continue;
    if (pageText.length > 0 && !pageText.endsWith("\n") && !pageText.endsWith(" ")) {
      pageText += " ";
    }
    const start = pageText.length;
    pageText += item.str;
    const end = pageText.length;
    ranges.push({ start, end, item });

    if (item.hasEOL) {
      pageText += "\n";
    }
  }

  return { pageText, ranges };
}

/**
 * Maps a character offset span [startOffset, endOffset] back to a union PDF bounding box.
 */
function computeSpanBoundingBox(
  startOffset: number,
  endOffset: number,
  ranges: TextItemRange[]
): PdfBoundingBox | undefined {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (const r of ranges) {
    if (r.end <= startOffset || r.start >= endOffset) continue;
    const tx = r.item.transform[4] ?? 0;
    const ty = r.item.transform[5] ?? 0;
    const itemHeight =
      r.item.height > 0
        ? r.item.height
        : Math.abs(r.item.transform[3] ?? r.item.transform[0] ?? 12);
    const totalLen = Math.max(1, r.end - r.start);
    const subStart = Math.max(0, startOffset - r.start);
    const subEnd = Math.min(totalLen, endOffset - r.start);

    const x1 = tx + (subStart / totalLen) * r.item.width;
    const x2 = tx + (subEnd / totalLen) * r.item.width;
    const y1 = ty - itemHeight * 0.2;
    const y2 = ty + itemHeight * 1.05;

    minX = Math.min(minX, x1, x2);
    maxX = Math.max(maxX, x1, x2);
    minY = Math.min(minY, y1, y2);
    maxY = Math.max(maxY, y1, y2);
  }

  if (!Number.isFinite(minX) || !Number.isFinite(minY)) {
    return undefined;
  }

  return {
    x: minX,
    y: minY,
    width: Math.max(4, maxX - minX),
    height: Math.max(6, maxY - minY),
  };
}

/**
 * Node-compatible CanvasFactory for pdfjs-dist rendering onto @napi-rs/canvas.
 */
class NodeCanvasFactory {
  create(width: number, height: number) {
    const canvas = createCanvas(Math.ceil(width), Math.ceil(height));
    const context = canvas.getContext("2d");
    return { canvas, context };
  }

  reset(
    canvasAndContext: { canvas: ReturnType<typeof createCanvas>; context: unknown },
    width: number,
    height: number
  ) {
    canvasAndContext.canvas.width = Math.ceil(width);
    canvasAndContext.canvas.height = Math.ceil(height);
  }

  destroy(canvasAndContext: {
    canvas: ReturnType<typeof createCanvas> | null;
    context: unknown;
  }) {
    if (canvasAndContext.canvas) {
      canvasAndContext.canvas.width = 0;
      canvasAndContext.canvas.height = 0;
    }
    canvasAndContext.canvas = null;
    canvasAndContext.context = null;
  }
}

export class ForensicRedactionStrategy implements RedactionStrategy {
  name = "forensic-rasterize-and-rebuild";

  async redactPdf(
    pdfBuffer: ArrayBuffer,
    options?: RedactionOptions
  ): Promise<RedactionResult> {
    const startedAt = Date.now();
    ensureNodeCanvasGlobals();

    const inputCopy = new Uint8Array(pdfBuffer.slice(0));
    const excludedSet = new Set(options?.excludedIds ?? []);
    const approvedOverride =
      options?.approvedIds && options.approvedIds.length > 0
        ? new Set(options.approvedIds)
        : null;

    const findings: RedactionFinding[] = [];
    const auditManifest: AuditManifestEntry[] = [];
    const redactedRawStrings: string[] = [];
    const rasterizedPngs: Array<{
      pngBytes: Buffer;
      widthPt: number;
      heightPt: number;
    }> = [];

    let originalAnnotationsCount = 0;
    let pageCount = 0;

    try {
      // Inspect original PDF annotations count before rasterizing
      const sourcePdfForMeta = await PDFDocument.load(inputCopy, {
        ignoreEncryption: true,
      });
      for (const p of sourcePdfForMeta.getPages()) {
        if (p.node.has(PDFDocument.prototype ? (await import("pdf-lib")).PDFName.of("Annots") : (await import("pdf-lib")).PDFName.of("Annots"))) {
          originalAnnotationsCount++;
        }
      }

      const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
      const standardFontDataUrl =
        path.join(process.cwd(), "node_modules", "pdfjs-dist", "standard_fonts") +
        path.sep;
      const loadingTask = pdfjs.getDocument({
        data: new Uint8Array(inputCopy),
        standardFontDataUrl,
        isEvalSupported: false,
        verbosity: 0,
      });

      const pdfDoc = await loadingTask.promise;
      pageCount = pdfDoc.numPages;

      const categoryCounters = new Map<string, number>();

      for (let pageNum = 1; pageNum <= pageCount; pageNum++) {
        const page = await pdfDoc.getPage(pageNum);
        const textContent = await page.getTextContent();
        const items = textContent.items as unknown as TextItemLike[];
        const { pageText, ranges } = buildPageTextIndex(items);

        // Stage 1: Deterministic Regex Detection
        const regexSpans = detectRegexPii(pageText);

        // Stage 2: Contextual Gemini AI Detection
        const llmSpans = await detectContextualPiiWithGemini(
          pageText,
          regexSpans
        );

        const allSpans: DetectedSpan[] = [...regexSpans, ...llmSpans].sort(
          (a, b) => a.startOffset - b.startOffset
        );

        const pageBoxesToBurn: PdfBoundingBox[] = [];
        const spansWithTokens: Array<
          DetectedSpan & { replacementToken: string }
        > = [];

        for (let idx = 0; idx < allSpans.length; idx++) {
          const span = allSpans[idx]!;
          const findingId = `p${pageNum}-${span.source}-${span.startOffset}-${span.endOffset}`;
          const nextCount = (categoryCounters.get(span.category) ?? 0) + 1;
          categoryCounters.set(span.category, nextCount);

          const replacementToken = getSemanticToken(span.category, nextCount);
          const hmacHash = hashSensitiveValue(span.rawValue);
          const bbox = computeSpanBoundingBox(
            span.startOffset,
            span.endOffset,
            ranges
          );

          const isApproved = approvedOverride
            ? approvedOverride.has(findingId)
            : !excludedSet.has(findingId);

          findings.push({
            id: findingId,
            page: pageNum,
            label: `${span.category} -> ${replacementToken}`,
            category: span.category,
            confidence: span.confidence,
            approved: isApproved,
            source: span.source,
            replacementToken,
            hmacHash,
            startOffset: span.startOffset,
            endOffset: span.endOffset,
            bbox,
          });

          if (isApproved) {
            auditManifest.push({
              id: findingId,
              page: pageNum,
              category: span.category,
              replacementToken,
              hmacHash,
              startOffset: span.startOffset,
              endOffset: span.endOffset,
              confidence: span.confidence,
              source: span.source,
            });
            redactedRawStrings.push(span.rawValue);
            spansWithTokens.push({ ...span, replacementToken });
            if (bbox) {
              pageBoxesToBurn.push(bbox);
            }
          }
        }

        // Compute offset-sorted reverse replacement in RAM for verification (never logged with raw PII)
        applyReverseOffsetRedaction(pageText, spansWithTokens);

        // Phase 1: True PDF Content Destruction via 200 DPI Rasterize-and-Rebuild
        const baseViewport = page.getViewport({ scale: 1.0 });
        const rasterViewport = page.getViewport({ scale: RASTER_SCALE });
        const canvasFactory = new NodeCanvasFactory();
        const { canvas, context } = canvasFactory.create(
          rasterViewport.width,
          rasterViewport.height
        );

        // Paint crisp white paper base
        context.fillStyle = "#FFFFFF";
        context.fillRect(0, 0, canvas.width, canvas.height);

        await page.render({
          canvasContext: context as unknown as CanvasRenderingContext2D,
          viewport: rasterViewport,
        } as unknown as Parameters<typeof page.render>[0]).promise;

        // Burn solid (0, 0, 0) rectangles directly into pixel array over approved PII bounding boxes
        context.fillStyle = "#000000";
        for (const box of pageBoxesToBurn) {
          const [vx1, vy1, vx2, vy2] = rasterViewport.convertToViewportRectangle([
            box.x,
            box.y,
            box.x + box.width,
            box.y + box.height,
          ]);
          const rx = Math.max(0, Math.floor(Math.min(vx1, vx2)) - 2);
          const ry = Math.max(0, Math.floor(Math.min(vy1, vy2)) - 2);
          const rw = Math.ceil(Math.abs(vx2 - vx1)) + 4;
          const rh = Math.ceil(Math.abs(vy2 - vy1)) + 4;
          context.fillRect(rx, ry, rw, rh);
        }

        const pngBytes = canvas.toBuffer("image/png");
        rasterizedPngs.push({
          pngBytes,
          widthPt: baseViewport.width,
          heightPt: baseViewport.height,
        });

        canvasFactory.destroy({ canvas, context } as unknown as Parameters<
          typeof canvasFactory.destroy
        >[0]);
      }

      await pdfDoc.destroy();

      // Rebuild brand-new PDF from scratch (clean xref table, zero text streams, zero %%EOF history)
      const rebuiltPdf = await PDFDocument.create();
      for (const pageAsset of rasterizedPngs) {
        const embeddedPng = await rebuiltPdf.embedPng(pageAsset.pngBytes);
        const newPage = rebuiltPdf.addPage([
          pageAsset.widthPt,
          pageAsset.heightPt,
        ]);
        newPage.drawImage(embeddedPng, {
          x: 0,
          y: 0,
          width: pageAsset.widthPt,
          height: pageAsset.heightPt,
        });
      }

      // Phase 2: Exhaustive Metadata Stripping
      const stripSummary = stripAllPdfMetadata(rebuiltPdf);

      const outputPdfBytes = await rebuiltPdf.save({
        useObjectStreams: false,
      });

      // Phase 4: Post-Sanitization Forensic Sanity Gate
      const forensicReport = await runForensicSanityGate({
        outputPdfBytes,
        expectedPageCount: pageCount,
        redactedRawStrings,
        metadataFieldsStripped: stripSummary.metadataFieldsStripped,
        annotationsRemoved:
          stripSummary.annotationsRemoved + originalAnnotationsCount,
        rasterizedPages: rasterizedPngs.length,
      });

      const redactedPdfBase64 = Buffer.from(outputPdfBytes).toString("base64");

      return {
        originalFileName: options?.fileName ?? "document.pdf",
        redactedPdfBase64,
        pageCount,
        findings,
        processingMs: Date.now() - startedAt,
        forensicReport,
        auditManifest,
      };
    } finally {
      // Phase 3: Explicit Memory Zero-Fill
      zeroFillBuffer(inputCopy);
      for (const asset of rasterizedPngs) {
        zeroFillBuffer(asset.pngBytes);
      }
      redactedRawStrings.fill("");
    }
  }
}
