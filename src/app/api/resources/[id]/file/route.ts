import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB, isMongoConfigured } from "@/lib/db";
import { getAdminSession } from "@/lib/auth";
import { openGridFSPdfStream } from "@/lib/gridfs";
import { sanitizeFilename } from "@/lib/utils";
import { Resource } from "@/models/Resource";
import { ImportantQuestion } from "@/models/ImportantQuestion";

export const dynamic = "force-dynamic";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!isMongoConfigured()) {
    return NextResponse.json({ error: "Database not configured." }, { status: 503 });
  }

  const { id } = await context.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Invalid resource ID." }, { status: 400 });
  }

  const { searchParams } = new URL(request.url);
  const kind = searchParams.get("kind") || "paper";
  const isDownload = searchParams.get("download") === "1";
  const sourceType = searchParams.get("source") || "resource";

  try {
    await connectDB();
    const admin = await getAdminSession();

    let targetUrl = "";
    let title = "NoteVed_Document";

    if (sourceType === "question") {
      const iq = await ImportantQuestion.findById(id).lean();
      if (!iq || (!iq.published && !admin)) {
        return NextResponse.json({ error: "Resource not found." }, { status: 404 });
      }
      targetUrl = iq.solutionPdfUrl || "";
      title = `${iq.subjectCode}_Important_Question_Solution`;
    } else {
      const resource = await Resource.findById(id).lean();
      if (!resource || (!resource.published && !admin)) {
        return NextResponse.json({ error: "Resource not found." }, { status: 404 });
      }
      targetUrl =
        kind === "solution"
          ? resource.solutionPdfUrl || ""
          : resource.pdfUrl || "";
      title =
        kind === "solution"
          ? `${resource.subjectCode}_${resource.title}_Solution`
          : `${resource.subjectCode}_${resource.title}`;

      if (isDownload && resource.published) {
        await Resource.updateOne({ _id: id }, { $inc: { downloadCount: 1 } });
      }
    }

    if (!targetUrl) {
      return NextResponse.json({ error: "PDF file not available." }, { status: 404 });
    }

    const filename = `${sanitizeFilename(title)}.pdf`;
    const headers = new Headers();
    headers.set("Content-Type", "application/pdf");
    headers.set(
      "Content-Disposition",
      `${isDownload ? "attachment" : "inline"}; filename="${filename}"`
    );
    headers.set("Cache-Control", "public, max-age=300");

    if (targetUrl.startsWith("gridfs://")) {
      const gridStream = await openGridFSPdfStream(targetUrl);
      if (!gridStream) {
        return NextResponse.json({ error: "PDF file not found in storage." }, { status: 404 });
      }
      if (gridStream.bytes) {
        headers.set("Content-Length", String(gridStream.bytes));
      }
      return new NextResponse(gridStream.stream, { status: 200, headers });
    }

    const upstream = await fetch(targetUrl, { cache: "no-store" });
    if (!upstream.ok || !upstream.body) {
      return NextResponse.redirect(targetUrl);
    }

    return new NextResponse(upstream.body, {
      status: 200,
      headers,
    });
  } catch (error) {
    console.error("GET /api/resources/[id]/file error:", error);
    return NextResponse.json(
      { error: "Unable to serve PDF file." },
      { status: 500 }
    );
  }
}
