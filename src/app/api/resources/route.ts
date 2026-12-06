import { NextRequest, NextResponse } from "next/server";
import { connectDB, isMongoConfigured } from "@/lib/db";
import { ensureInitialData } from "@/lib/seed";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { escapeRegex } from "@/lib/validation";
import { Resource } from "@/models/Resource";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const ip = getClientIp(request);
  const rate = checkRateLimit(`public-resources:${ip}`, 120, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many requests. Please slow down." },
      { status: 429 }
    );
  }

  if (!isMongoConfigured()) {
    return NextResponse.json({ resources: [], total: 0, configured: false });
  }

  try {
    await connectDB();
    await ensureInitialData();

    const { searchParams } = new URL(request.url);
    const university = searchParams.get("university")?.trim();
    const course = searchParams.get("course")?.trim();
    const semester = searchParams.get("semester")?.trim();
    const subjectCode = searchParams.get("subjectCode")?.trim();
    const category = searchParams.get("category")?.trim();
    const teacherName = searchParams.get("teacherName")?.trim();
    const examYear = searchParams.get("examYear")?.trim();
    const q = searchParams.get("q")?.trim();
    const recent = searchParams.get("recent") === "true";
    const limit = Math.min(Math.max(Number(searchParams.get("limit")) || 50, 1), 100);

    const filter: Record<string, unknown> = { published: true };

    if (university) filter.university = university;
    if (course) filter.course = course;
    if (semester && !Number.isNaN(Number(semester))) {
      filter.semester = Number(semester);
    }
    if (subjectCode && subjectCode !== "ALL") {
      filter.subjectCode = subjectCode.toUpperCase();
    }
    if (category && category !== "ALL") {
      filter.category = category;
    }
    if (teacherName && teacherName !== "ALL") {
      filter.teacherName = new RegExp(`^${escapeRegex(teacherName)}$`, "i");
    }
    if (examYear && examYear !== "ALL") {
      filter.examYear = examYear;
    }

    if (q) {
      const safe = escapeRegex(q);
      const regex = new RegExp(safe, "i");
      filter.$or = [
        { title: regex },
        { description: regex },
        { subject: regex },
        { subjectCode: regex },
        { teacherName: regex },
        { category: regex },
        { examYear: regex },
        { tags: regex },
      ];
    }

    const resources = await Resource.find(filter)
      .select("-originalPdfUrl -originalCloudinaryPublicId -solutionOriginalPdfUrl -solutionOriginalCloudinaryPublicId")
      .sort(recent ? { createdAt: -1 } : { createdAt: -1 })
      .limit(limit)
      .lean();

    return NextResponse.json(
      {
        resources,
        total: resources.length,
        configured: true,
      },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  } catch (error) {
    console.error("GET /api/resources error:", error);
    return NextResponse.json(
      { error: "Failed to load study resources." },
      { status: 500 }
    );
  }
}
