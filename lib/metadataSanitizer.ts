import { PDFDocument, PDFName, PDFDict } from "pdf-lib";

export interface MetadataStripSummary {
  metadataFieldsStripped: number;
  annotationsRemoved: number;
}

const INFO_KEYS = [
  "Author",
  "Creator",
  "Producer",
  "Title",
  "Subject",
  "Keywords",
  "CreationDate",
  "ModDate",
] as const;

/**
 * Phase 2 — Exhaustive Metadata Stripping:
 * Strips the entire /Info dictionary, /Metadata XMP XML packet, /PieceInfo,
 * /Annots (comments/annotations), embedded thumbnails (/Thumb), and /EmbeddedFiles.
 */
export function stripAllPdfMetadata(pdfDoc: PDFDocument): MetadataStripSummary {
  let metadataFieldsStripped = 0;
  let annotationsRemoved = 0;

  // 1. Clear standard /Info dictionary fields from trailerInfo
  const trailerInfo = pdfDoc.context.trailerInfo;
  if (trailerInfo.Info) {
    const infoDict = pdfDoc.context.lookupMaybe(trailerInfo.Info, PDFDict);
    if (infoDict) {
      for (const key of INFO_KEYS) {
        const pdfKey = PDFName.of(key);
        if (infoDict.has(pdfKey)) {
          infoDict.delete(pdfKey);
          metadataFieldsStripped++;
        }
      }
      for (const key of infoDict.keys()) {
        infoDict.delete(key);
        metadataFieldsStripped++;
      }
    }
    delete trailerInfo.Info;
    metadataFieldsStripped++;
  }

  // 2. Strip Catalog-level /Metadata (XMP), /PieceInfo, /Names -> /EmbeddedFiles
  const catalog = pdfDoc.catalog;
  for (const catalogKey of ["Metadata", "PieceInfo", "StructTreeRoot", "OpenAction"]) {
    const name = PDFName.of(catalogKey);
    if (catalog.has(name)) {
      catalog.delete(name);
      metadataFieldsStripped++;
    }
  }

  const namesEntry = catalog.lookupMaybe(PDFName.of("Names"), PDFDict);
  if (namesEntry) {
    for (const subKey of ["EmbeddedFiles", "JavaScript"]) {
      const name = PDFName.of(subKey);
      if (namesEntry.has(name)) {
        namesEntry.delete(name);
        metadataFieldsStripped++;
      }
    }
  }

  // 3. Strip Page-level /Annots, /Metadata, /PieceInfo, and /Thumb
  const pages = pdfDoc.getPages();
  for (const page of pages) {
    const annots = page.node.get(PDFName.of("Annots"));
    if (annots) {
      page.node.delete(PDFName.of("Annots"));
      annotationsRemoved++;
    }
    for (const pageKey of ["Metadata", "PieceInfo", "Thumb"]) {
      const name = PDFName.of(pageKey);
      if (page.node.has(name)) {
        page.node.delete(name);
        metadataFieldsStripped++;
      }
    }
  }

  return {
    metadataFieldsStripped,
    annotationsRemoved,
  };
}
