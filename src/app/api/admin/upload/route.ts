import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/api-helpers";
import {
  isCloudinaryConfigured,
  uploadPdfBufferToCloudinary,
} from "@/lib/cloudinary";
import {
  MAX_PDF_SIZE_BYTES,
  SERVER_UPLOAD_LIMIT_BYTES,
  WATERMARK_TEXT,
} from "@/lib/constants";
import { isMongoConfigured } from "@/lib/db";
import { uploadPdfBufferToGridFS } from "@/lib/gridfs";
import { applyNoteVedWatermark, validatePdfBytes } from "@/lib/pdf-watermark";
import { sanitizeFilename } from "@/lib/utils";

async function storePdfPair(opts: {
  publicBuffer: Buffer;
  originalBuffer: Buffer;
  baseSlug: string;
  folder: string;
  shouldWatermark: boolean;
}) {
  const { publicBuffer, originalBuffer, baseSlug, folder, shouldWatermark } = opts;

  // Prefer Cloudinary when configured and permitted
  if (isCloudinaryConfigured()) {
    try {
      if (shouldWatermark) {
        const [wmUp, origUp] = await Promise.all([
          uploadPdfBufferToCloudinary(publicBuffer, folder, `${baseSlug}_watermarked`),
          uploadPdfBufferToCloudinary(originalBuffer, `${folder}/originals`, `${baseSlug}_original`),
        ]);
        return {
          pdfUrl: wmUp.url,
          cloudinaryPublicId: wmUp.publicId,
          originalPdfUrl: origUp.url,
          originalCloudinaryPublicId: origUp.publicId,
          fileSize: wmUp.bytes,
          isWatermarked: true,
          storage: "cloudinary",
        };
      }

      const single = await uploadPdfBufferToCloudinary(originalBuffer, folder, baseSlug);
      return {
        pdfUrl: single.url,
        cloudinaryPublicId: single.publicId,
        originalPdfUrl: single.url,
        originalCloudinaryPublicId: single.publicId,
        fileSize: single.bytes,
        isWatermarked: false,
        storage: "cloudinary",
      };
    } catch (cloudErr) {
      const code = (cloudErr as { http_code?: number })?.http_code;
      // If Cloudinary blocks upload (e.g. 403) and MongoDB is available, store persistently in MongoDB GridFS
      if (!isMongoConfigured() || (code && code !== 403 && code !== 401)) {
        throw cloudErr;
      }
      console.warn(
        "Cloudinary upload unavailable (HTTP " + (code || "err") + "); falling back to MongoDB GridFS."
      );
    }
  }

  if (!isMongoConfigured()) {
    throw new Error(
      "Neither Cloudinary nor MongoDB storage is configured."
    );
  }

  if (shouldWatermark) {
    const [wmGrid, origGrid] = await Promise.all([
      uploadPdfBufferToGridFS(publicBuffer, `${baseSlug}_watermarked.pdf`),
      uploadPdfBufferToGridFS(originalBuffer, `${baseSlug}_original.pdf`),
    ]);
    return {
      pdfUrl: wmGrid.url,
      cloudinaryPublicId: wmGrid.publicId,
      originalPdfUrl: origGrid.url,
      originalCloudinaryPublicId: origGrid.publicId,
      fileSize: wmGrid.bytes,
      isWatermarked: true,
      storage: "gridfs",
    };
  }

  const singleGrid = await uploadPdfBufferToGridFS(originalBuffer, `${baseSlug}.pdf`);
  return {
    pdfUrl: singleGrid.url,
    cloudinaryPublicId: singleGrid.publicId,
    originalPdfUrl: singleGrid.url,
    originalCloudinaryPublicId: singleGrid.publicId,
    fileSize: singleGrid.bytes,
    isWatermarked: false,
    storage: "gridfs",
  };
}

export async function POST(request: NextRequest) {
  const { error } = await requireAdminApi();
  if (error) return error;

  if (!isCloudinaryConfigured() && !isMongoConfigured()) {
    return NextResponse.json(
      {
        error:
          "Storage is not configured. Configure MongoDB or Cloudinary environment variables.",
      },
      { status: 503 }
    );
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const shouldWatermark = formData.get("watermark") !== "false";
    const folder = String(formData.get("folder") || "noteved/pdfs").replace(
      /[^a-zA-Z0-9/_-]/g,
      ""
    );

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Please attach a PDF file." },
        { status: 400 }
      );
    }

    if (
      file.type !== "application/pdf" &&
      !file.name.toLowerCase().endsWith(".pdf")
    ) {
      return NextResponse.json(
        { error: "Only PDF files are accepted." },
        { status: 400 }
      );
    }

    if (file.size > MAX_PDF_SIZE_BYTES) {
      return NextResponse.json(
        { error: "File exceeds maximum 25 MB size limit." },
        { status: 400 }
      );
    }

    if (process.env.VERCEL && file.size > SERVER_UPLOAD_LIMIT_BYTES) {
      return NextResponse.json(
        {
          error:
            "File exceeds 4 MB Vercel serverless limit; use direct Cloudinary upload.",
        },
        { status: 413 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const originalBytes = new Uint8Array(arrayBuffer);
    const validation = validatePdfBytes(originalBytes);
    if (!validation.valid) {
      return NextResponse.json(
        { error: validation.error || "Invalid PDF file." },
        { status: 400 }
      );
    }

    const baseSlug = sanitizeFilename(file.name);
    const publicBytes = shouldWatermark
      ? await applyNoteVedWatermark(originalBytes, WATERMARK_TEXT)
      : originalBytes;

    const stored = await storePdfPair({
      publicBuffer: Buffer.from(publicBytes),
      originalBuffer: Buffer.from(originalBytes),
      baseSlug,
      folder,
      shouldWatermark,
    });

    return NextResponse.json(stored);
  } catch (err) {
    console.error("POST /api/admin/upload error:", err);
    const errObj = err as { message?: string };
    return NextResponse.json(
      { error: errObj?.message || "Failed to process and upload PDF." },
      { status: 500 }
    );
  }
}
