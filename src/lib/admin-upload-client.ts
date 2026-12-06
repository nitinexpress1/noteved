"use client";

import {
  MAX_PDF_SIZE_BYTES,
  SERVER_UPLOAD_LIMIT_BYTES,
  WATERMARK_TEXT,
} from "@/lib/constants";
import { applyNoteVedWatermark, validatePdfBytes } from "@/lib/pdf-watermark";

export interface UploadedPdfResult {
  pdfUrl: string;
  cloudinaryPublicId: string;
  originalPdfUrl: string;
  originalCloudinaryPublicId: string;
  fileSize: number;
  isWatermarked: boolean;
}

function uploadWithProgress(
  url: string,
  formData: FormData,
  onProgress?: (percent: number) => void
): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", url);

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };

    xhr.onload = () => {
      try {
        const parsed = JSON.parse(xhr.responseText || "{}");
        if (xhr.status >= 200 && xhr.status < 300) {
          resolve(parsed);
        } else {
          reject(
            new Error(
              String(
                parsed.error ||
                  (parsed.error as { message?: string })?.message ||
                  `Upload failed (${xhr.status})`
              )
            )
          );
        }
      } catch {
        reject(new Error(`Upload failed with status ${xhr.status}`));
      }
    };

    xhr.onerror = () => reject(new Error("Network error during upload."));
    xhr.send(formData);
  });
}

async function directSignedCloudinaryUpload(
  bytes: Uint8Array,
  filename: string,
  kind: "public" | "original",
  onProgress?: (percent: number) => void
): Promise<{ url: string; publicId: string; bytes: number }> {
  const signRes = await fetch("/api/admin/upload/sign", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ filename, kind }),
  });

  const signData = await signRes.json();
  if (!signRes.ok) {
    throw new Error(signData.error || "Failed to initialize direct upload.");
  }

  const blob = new Blob([Uint8Array.from(bytes)], { type: "application/pdf" });
  const formData = new FormData();
  formData.append("file", blob, filename);
  formData.append("api_key", signData.apiKey);
  formData.append("timestamp", String(signData.timestamp));
  formData.append("signature", signData.signature);
  formData.append("folder", signData.folder);
  formData.append("public_id", signData.publicId);

  const cloudUrl = `https://api.cloudinary.com/v1_1/${signData.cloudName}/raw/upload`;
  const result = await uploadWithProgress(cloudUrl, formData, onProgress);

  return {
    url: String(result.secure_url),
    publicId: String(result.public_id),
    bytes: Number(result.bytes) || bytes.byteLength,
  };
}

/**
 * Validates PDF, applies NoteVed watermark when authorized, and uploads via
 * server route (<= 4 MB) or signed direct Cloudinary upload (> 4 MB).
 */
export async function uploadAdminPdf(
  file: File,
  options: {
    watermark: boolean;
    folder?: string;
    onProgress?: (percent: number) => void;
  }
): Promise<UploadedPdfResult> {
  if (
    file.type !== "application/pdf" &&
    !file.name.toLowerCase().endsWith(".pdf")
  ) {
    throw new Error(`${file.name}: Only PDF files are allowed.`);
  }

  if (file.size > MAX_PDF_SIZE_BYTES) {
    throw new Error(`${file.name}: Exceeds 25 MB maximum file size.`);
  }

  const arrayBuffer = await file.arrayBuffer();
  const originalBytes = new Uint8Array(arrayBuffer);
  const validation = validatePdfBytes(originalBytes);
  if (!validation.valid) {
    throw new Error(validation.error || `${file.name}: Invalid PDF file.`);
  }

  // Upload via /api/admin/upload (handles up to 25 MB locally and <= 4 MB on Vercel, with GridFS fallback)
  const isLocalhost =
    typeof window !== "undefined" &&
    (window.location.hostname === "localhost" ||
      window.location.hostname === "127.0.0.1");

  if (isLocalhost || file.size <= SERVER_UPLOAD_LIMIT_BYTES) {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("watermark", String(options.watermark));
    formData.append("folder", options.folder || "noteved/pdfs");

    const res = await uploadWithProgress(
      "/api/admin/upload",
      formData,
      options.onProgress
    );

    return {
      pdfUrl: String(res.pdfUrl),
      cloudinaryPublicId: String(res.cloudinaryPublicId || ""),
      originalPdfUrl: String(res.originalPdfUrl || ""),
      originalCloudinaryPublicId: String(res.originalCloudinaryPublicId || ""),
      fileSize: Number(res.fileSize) || file.size,
      isWatermarked: Boolean(res.isWatermarked),
    };
  }

  // Large PDFs (> 4 MB): watermark client-side and direct upload to Cloudinary
  if (options.watermark) {
    options.onProgress?.(10);
    const watermarkedBytes = await applyNoteVedWatermark(
      originalBytes,
      WATERMARK_TEXT
    );
    const [publicRes, origRes] = await Promise.all([
      directSignedCloudinaryUpload(
        watermarkedBytes,
        file.name,
        "public",
        (pct) => options.onProgress?.(Math.min(95, 10 + Math.round(pct * 0.7)))
      ),
      directSignedCloudinaryUpload(originalBytes, file.name, "original"),
    ]);
    options.onProgress?.(100);
    return {
      pdfUrl: publicRes.url,
      cloudinaryPublicId: publicRes.publicId,
      originalPdfUrl: origRes.url,
      originalCloudinaryPublicId: origRes.publicId,
      fileSize: publicRes.bytes,
      isWatermarked: true,
    };
  }

  const singleRes = await directSignedCloudinaryUpload(
    originalBytes,
    file.name,
    "public",
    options.onProgress
  );
  return {
    pdfUrl: singleRes.url,
    cloudinaryPublicId: singleRes.publicId,
    originalPdfUrl: singleRes.url,
    originalCloudinaryPublicId: singleRes.publicId,
    fileSize: singleRes.bytes,
    isWatermarked: false,
  };
}
