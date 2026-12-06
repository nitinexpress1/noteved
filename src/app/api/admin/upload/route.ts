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
import { applyNoteVedWatermark, validatePdfBytes } from "@/lib/pdf-watermark";
import { sanitizeFilename } from "@/lib/utils";

export async function POST(request: NextRequest) {
  const { error } = await requireAdminApi();
  if (error) return error;

  if (!isCloudinaryConfigured()) {
    return NextResponse.json(
      {
        error:
          "Cloudinary credentials are missing. Configure CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET.",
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

    if (file.size > SERVER_UPLOAD_LIMIT_BYTES) {
      return NextResponse.json(
        {
          error:
            "File exceeds 4 MB server upload limit; use direct Cloudinary upload.",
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

    if (shouldWatermark) {
      const watermarkedBytes = await applyNoteVedWatermark(
        originalBytes,
        WATERMARK_TEXT
      );
      const [watermarkedUpload, originalUpload] = await Promise.all([
        uploadPdfBufferToCloudinary(
          Buffer.from(watermarkedBytes),
          folder,
          `${baseSlug}_watermarked`
        ),
        uploadPdfBufferToCloudinary(
          Buffer.from(originalBytes),
          `${folder}/originals`,
          `${baseSlug}_original`
        ),
      ]);

      return NextResponse.json({
        pdfUrl: watermarkedUpload.url,
        cloudinaryPublicId: watermarkedUpload.publicId,
        originalPdfUrl: originalUpload.url,
        originalCloudinaryPublicId: originalUpload.publicId,
        fileSize: watermarkedUpload.bytes,
        isWatermarked: true,
      });
    }

    const originalOnly = await uploadPdfBufferToCloudinary(
      Buffer.from(originalBytes),
      folder,
      baseSlug
    );

    return NextResponse.json({
      pdfUrl: originalOnly.url,
      cloudinaryPublicId: originalOnly.publicId,
      originalPdfUrl: originalOnly.url,
      originalCloudinaryPublicId: originalOnly.publicId,
      fileSize: originalOnly.bytes,
      isWatermarked: false,
    });
  } catch (err) {
    console.error("POST /api/admin/upload error:", err);
    return NextResponse.json(
      { error: "Failed to process and upload PDF." },
      { status: 500 }
    );
  }
}
