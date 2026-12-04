"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { PDFDocumentProxy } from "pdfjs-dist";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

type ZoomPreset = "0.75" | "1" | "1.25" | "fit";

interface PdfCompareViewerProps {
  originalPdfBytes: Uint8Array;
  redactedPdfBytes: Uint8Array;
  pageCount: number;
}

export function PdfCompareViewer({
  originalPdfBytes,
  redactedPdfBytes,
  pageCount,
}: PdfCompareViewerProps) {
  const [currentPage, setCurrentPage] = useState(1);
  const [zoom, setZoom] = useState<ZoomPreset>("fit");
  const [mobileTab, setMobileTab] = useState<"original" | "redacted">(
    "redacted"
  );
  const [renderError, setRenderError] = useState<string | null>(null);

  const originalDocRef = useRef<PDFDocumentProxy | null>(null);
  const redactedDocRef = useRef<PDFDocumentProxy | null>(null);

  const leftCanvasRef = useRef<HTMLCanvasElement>(null);
  const rightCanvasRef = useRef<HTMLCanvasElement>(null);
  const mobileOriginalCanvasRef = useRef<HTMLCanvasElement>(null);
  const mobileRedactedCanvasRef = useRef<HTMLCanvasElement>(null);

  const leftScrollRef = useRef<HTMLDivElement>(null);
  const rightScrollRef = useRef<HTMLDivElement>(null);
  const isSyncingScrollRef = useRef(false);

  const [docsReady, setDocsReady] = useState(0);

  // Lazy-load pdfjs-dist and open both PDFs in memory
  useEffect(() => {
    let cancelled = false;

    async function loadDocs() {
      try {
        setRenderError(null);
        const pdfjs = await import("pdfjs-dist");
        pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

        const origCopy = new Uint8Array(originalPdfBytes);
        const redCopy = new Uint8Array(redactedPdfBytes);

        const [origDoc, redDoc] = await Promise.all([
          pdfjs.getDocument({ data: origCopy }).promise,
          pdfjs.getDocument({ data: redCopy }).promise,
        ]);

        if (cancelled) {
          await Promise.all([origDoc.destroy(), redDoc.destroy()]);
          return;
        }

        await originalDocRef.current?.destroy();
        await redactedDocRef.current?.destroy();

        originalDocRef.current = origDoc;
        redactedDocRef.current = redDoc;
        setCurrentPage(1);
        setDocsReady((n) => n + 1);
      } catch {
        if (!cancelled) {
          setRenderError(
            "Unable to render PDF preview in browser. You can still inspect the forensic report."
          );
        }
      }
    }

    void loadDocs();

    return () => {
      cancelled = true;
    };
  }, [originalPdfBytes, redactedPdfBytes]);

  useEffect(() => {
    return () => {
      void originalDocRef.current?.destroy();
      void redactedDocRef.current?.destroy();
    };
  }, []);

  const renderPageToCanvas = useCallback(
    async (
      doc: PDFDocumentProxy | null,
      canvas: HTMLCanvasElement | null,
      containerWidth: number
    ) => {
      if (!doc || !canvas) return;
      const safePage = Math.max(1, Math.min(currentPage, doc.numPages));
      const page = await doc.getPage(safePage);
      const baseViewport = page.getViewport({ scale: 1 });

      let scale = 1;
      if (zoom === "fit") {
        const available = Math.max(260, containerWidth - 32);
        scale = Math.min(2, available / baseViewport.width);
      } else {
        scale = Number.parseFloat(zoom);
      }

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const viewport = page.getViewport({ scale });

      canvas.width = Math.floor(viewport.width * dpr);
      canvas.height = Math.floor(viewport.height * dpr);
      canvas.style.width = `${Math.floor(viewport.width)}px`;
      canvas.style.height = `${Math.floor(viewport.height)}px`;

      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(0, 0, viewport.width, viewport.height);

      await page.render({
        canvasContext: ctx,
        viewport,
      }).promise;
    },
    [currentPage, zoom]
  );

  useEffect(() => {
    if (docsReady === 0) return;
    let cancelled = false;

    async function renderAll() {
      if (cancelled) return;
      const leftWidth = leftScrollRef.current?.clientWidth || 560;
      const rightWidth = rightScrollRef.current?.clientWidth || 560;

      await Promise.all([
        renderPageToCanvas(
          originalDocRef.current,
          leftCanvasRef.current,
          leftWidth
        ),
        renderPageToCanvas(
          redactedDocRef.current,
          rightCanvasRef.current,
          rightWidth
        ),
        renderPageToCanvas(
          originalDocRef.current,
          mobileOriginalCanvasRef.current,
          340
        ),
        renderPageToCanvas(
          redactedDocRef.current,
          mobileRedactedCanvasRef.current,
          340
        ),
      ]);
    }

    void renderAll();

    return () => {
      cancelled = true;
    };
  }, [docsReady, currentPage, zoom, mobileTab, renderPageToCanvas]);

  const syncScroll = (source: "left" | "right") => {
    if (isSyncingScrollRef.current) return;
    const srcEl =
      source === "left" ? leftScrollRef.current : rightScrollRef.current;
    const dstEl =
      source === "left" ? rightScrollRef.current : leftScrollRef.current;
    if (!srcEl || !dstEl) return;

    isSyncingScrollRef.current = true;
    dstEl.scrollTop = srcEl.scrollTop;
    dstEl.scrollLeft = srcEl.scrollLeft;
    requestAnimationFrame(() => {
      isSyncingScrollRef.current = false;
    });
  };

  return (
    <section
      aria-label="Synchronized PDF Comparison Viewer"
      className="rounded-[4px] border border-[#D6D3CD] bg-[#FFFFFF]"
    >
      {/* Synchronized Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#D6D3CD] bg-[#F8F7F4] px-4 py-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={currentPage <= 1}
            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
            aria-label="Previous page"
            className="inline-flex items-center gap-1 rounded-[4px] border border-[#D6D3CD] bg-white px-2.5 py-1.5 text-xs font-medium text-[#121316] transition-colors hover:border-[#9E9990] hover:bg-[#F1EFE9] active:translate-y-[1px] disabled:cursor-not-allowed disabled:text-[#9E9990]"
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 16 16"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M10 3L5 8L10 13"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="square"
              />
            </svg>
            Prev
          </button>

          <span className="px-2 font-mono text-xs font-medium text-[#121316]">
            Page {currentPage} of {pageCount}
          </span>

          <button
            type="button"
            disabled={currentPage >= pageCount}
            onClick={() => setCurrentPage((p) => Math.min(pageCount, p + 1))}
            aria-label="Next page"
            className="inline-flex items-center gap-1 rounded-[4px] border border-[#D6D3CD] bg-white px-2.5 py-1.5 text-xs font-medium text-[#121316] transition-colors hover:border-[#9E9990] hover:bg-[#F1EFE9] active:translate-y-[1px] disabled:cursor-not-allowed disabled:text-[#9E9990]"
          >
            Next
            <svg
              width="14"
              height="14"
              viewBox="0 0 16 16"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M6 3L11 8L6 13"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="square"
              />
            </svg>
          </button>
        </div>

        <div
          role="group"
          aria-label="Synchronized zoom controls"
          className="flex items-center gap-1"
        >
          {(
            [
              { key: "0.75", label: "75%" },
              { key: "1", label: "100%" },
              { key: "1.25", label: "125%" },
              { key: "fit", label: "Fit Width" },
            ] as const
          ).map((preset) => {
            const active = zoom === preset.key;
            return (
              <button
                key={preset.key}
                type="button"
                onClick={() => setZoom(preset.key)}
                className={`rounded-[4px] border px-2.5 py-1.5 font-mono text-xs font-medium transition-colors active:translate-y-[1px] ${
                  active
                    ? "border-[#121316] bg-[#121316] text-white"
                    : "border-[#D6D3CD] bg-white text-[#4B4E54] hover:border-[#9E9990] hover:text-[#121316]"
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
      </div>

      {renderError && (
        <div
          role="alert"
          className="border-b border-[#D6D3CD] bg-[#FEF2F2] px-4 py-3 text-xs text-[#B91C1C]"
        >
          {renderError}
        </div>
      )}

      {/* Desktop Side-by-Side Split (>=768px, >=75vh) */}
      <div className="hidden md:grid md:min-h-[75vh] md:grid-cols-2 md:divide-x md:divide-[#D6D3CD]">
        <div className="flex flex-col">
          <div className="border-b border-[#D6D3CD] bg-[#F1EFE9] px-4 py-2 font-mono text-xs font-medium uppercase tracking-wider text-[#4B4E54]">
            Original PDF (Source)
          </div>
          <div
            ref={leftScrollRef}
            onScroll={() => syncScroll("left")}
            className="flex-1 overflow-auto bg-[#F1EFE9] p-4"
            style={{ maxHeight: "75vh" }}
          >
            <canvas
              ref={leftCanvasRef}
              aria-label={`Original PDF page ${currentPage}`}
              className="mx-auto block border border-[#D6D3CD] bg-white shadow-xs"
            />
          </div>
        </div>

        <div className="flex flex-col">
          <div className="border-b border-[#D6D3CD] bg-[#F1EFE9] px-4 py-2 font-mono text-xs font-medium uppercase tracking-wider text-[#0F766E]">
            Redacted PDF (Sanitized Raster)
          </div>
          <div
            ref={rightScrollRef}
            onScroll={() => syncScroll("right")}
            className="flex-1 overflow-auto bg-[#F1EFE9] p-4"
            style={{ maxHeight: "75vh" }}
          >
            <canvas
              ref={rightCanvasRef}
              aria-label={`Redacted PDF page ${currentPage}`}
              className="mx-auto block border border-[#D6D3CD] bg-white shadow-xs"
            />
          </div>
        </div>
      </div>

      {/* Mobile Tabbed View (<768px) */}
      <div className="p-3 md:hidden">
        <Tabs
          value={mobileTab}
          onValueChange={(v) =>
            setMobileTab(v === "original" ? "original" : "redacted")
          }
        >
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="original">Original PDF</TabsTrigger>
            <TabsTrigger value="redacted">Redacted PDF</TabsTrigger>
          </TabsList>

          <TabsContent value="original" className="mt-3">
            <div className="overflow-auto rounded-[4px] border border-[#D6D3CD] bg-[#F1EFE9] p-2">
              <canvas
                ref={mobileOriginalCanvasRef}
                aria-label={`Original PDF page ${currentPage}`}
                className="mx-auto block bg-white"
              />
            </div>
          </TabsContent>

          <TabsContent value="redacted" className="mt-3">
            <div className="overflow-auto rounded-[4px] border border-[#D6D3CD] bg-[#F1EFE9] p-2">
              <canvas
                ref={mobileRedactedCanvasRef}
                aria-label={`Redacted PDF page ${currentPage}`}
                className="mx-auto block bg-white"
              />
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </section>
  );
}
