import { PDFDocument, StandardFonts, degrees, rgb } from "pdf-lib";
import { MAX_PDF_SIZE_BYTES, WATERMARK_TEXT } from "@/lib/constants";

/**
 * Validates that a byte array represents a genuine PDF within allowed size limits.
 */
export function validatePdfBytes(bytes: Uint8Array): { valid: boolean; error?: string } {
  if (!bytes || bytes.byteLength < 8) {
    return { valid: false, error: "File is empty or corrupted." };
  }
  if (bytes.byteLength > MAX_PDF_SIZE_BYTES) {
    return {
      valid: false,
      error: `PDF exceeds maximum allowed size of ${Math.round(MAX_PDF_SIZE_BYTES / (1024 * 1024))} MB.`,
    };
  }

  // Check %PDF- magic header within first 1024 bytes
  const headerSlice = bytes.slice(0, Math.min(bytes.byteLength, 1024));
  const headerText = new TextDecoder("ascii", { fatal: false }).decode(headerSlice);
  if (!headerText.includes("%PDF-")) {
    return {
      valid: false,
      error: "Invalid file format. Only genuine PDF documents are allowed.",
    };
  }

  return { valid: true };
}

/**
 * Permanently applies the diagonal low-opacity light-grey NoteVed watermark
 * on every page of the PDF without obstructing content, formulas, or diagrams.
 */
export async function applyNoteVedWatermark(
  pdfBytes: Uint8Array,
  watermarkText: string = WATERMARK_TEXT
): Promise<Uint8Array> {
  const validation = validatePdfBytes(pdfBytes);
  if (!validation.valid) {
    throw new Error(validation.error || "Invalid PDF file.");
  }

  const pdfDoc = await PDFDocument.load(pdfBytes, { ignoreEncryption: true });
  const font = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const pages = pdfDoc.getPages();

  for (const page of pages) {
    const { width, height } = page.getSize();
    const minDim = Math.min(width, height);
    const fontSize = Math.max(16, Math.min(34, minDim * 0.048));
    const textWidth = font.widthOfTextAtSize(watermarkText, fontSize);
    const angleDeg = 35;
    const angleRad = (angleDeg * Math.PI) / 180;

    // Center the rotated watermark horizontally & vertically across each page
    const rotatedWidth = textWidth * Math.cos(angleRad);
    const rotatedHeight = textWidth * Math.sin(angleRad);
    const centerX = (width - rotatedWidth) / 2;
    const centerY = (height - rotatedHeight) / 2;

    page.drawText(watermarkText, {
      x: Math.max(24, centerX),
      y: Math.max(24, centerY),
      size: fontSize,
      font,
      color: rgb(0.62, 0.66, 0.72),
      opacity: 0.16,
      rotate: degrees(angleDeg),
    });

    // Subtle footer attribution stamp in light grey without overlapping body
    const footerText = "NoteVed | Created by Nitin Pal";
    const footerSize = Math.max(7.5, Math.min(9.5, minDim * 0.015));
    const footerWidth = font.widthOfTextAtSize(footerText, footerSize);
    page.drawText(footerText, {
      x: Math.max(18, width - footerWidth - 18),
      y: 12,
      size: footerSize,
      font,
      color: rgb(0.55, 0.6, 0.66),
      opacity: 0.35,
    });
  }

  pdfDoc.setProducer("NoteVed — Created by Nitin Pal");
  return pdfDoc.save({ useObjectStreams: false });
}
