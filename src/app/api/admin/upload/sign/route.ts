import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/api-helpers";
import {
  createCloudinaryUploadSignature,
  isCloudinaryConfigured,
} from "@/lib/cloudinary";
import { sanitizeFilename } from "@/lib/utils";

export async function POST(request: NextRequest) {
  const { error } = await requireAdminApi();
  if (error) return error;

  if (!isCloudinaryConfigured()) {
    return NextResponse.json(
      { error: "Cloudinary is not configured." },
      { status: 503 }
    );
  }

  try {
    const body = await request.json();
    const filename = String(body.filename || "document.pdf");
    const kind = body.kind === "original" ? "originals" : "pdfs";
    const folder = `noteved/${kind}`;
    const publicId = `${sanitizeFilename(filename)}_${Date.now()}_${Math.random()
      .toString(36)
      .slice(2, 7)}.pdf`;

    const signed = createCloudinaryUploadSignature(folder, publicId);
    return NextResponse.json(signed);
  } catch (err) {
    console.error("POST /api/admin/upload/sign error:", err);
    return NextResponse.json(
      { error: "Failed to generate upload signature." },
      { status: 500 }
    );
  }
}
