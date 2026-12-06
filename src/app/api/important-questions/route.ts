import { NextRequest, NextResponse } from "next/server";
import { connectDB, isMongoConfigured } from "@/lib/db";
import { ensureInitialData } from "@/lib/seed";
import { escapeRegex } from "@/lib/validation";
import { ImportantQuestion } from "@/models/ImportantQuestion";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  if (!isMongoConfigured()) {
    return NextResponse.json({ questions: [], configured: false });
  }

  try {
    await connectDB();
    await ensureInitialData();

    const { searchParams } = new URL(request.url);
    const university = searchParams.get("university")?.trim();
    const course = searchParams.get("course")?.trim();
    const semester = searchParams.get("semester")?.trim();
    const subjectCode = searchParams.get("subjectCode")?.trim();
    const priority = searchParams.get("priority")?.trim();
    const q = searchParams.get("q")?.trim();

    const filter: Record<string, unknown> = { published: true };
    if (university) filter.university = university;
    if (course) filter.course = course;
    if (semester && !Number.isNaN(Number(semester))) {
      filter.semester = Number(semester);
    }
    if (subjectCode && subjectCode !== "ALL") {
      filter.subjectCode = subjectCode.toUpperCase();
    }
    if (priority && priority !== "ALL") {
      filter.priority = priority;
    }
    if (q) {
      const regex = new RegExp(escapeRegex(q), "i");
      filter.$or = [
        { question: regex },
        { subject: regex },
        { subjectCode: regex },
        { detailedAnswer: regex },
      ];
    }

    const questions = await ImportantQuestion.find(filter)
      .select("-solutionOriginalPdfUrl")
      .sort({ repetitions: -1, createdAt: -1 })
      .limit(100)
      .lean();

    return NextResponse.json({ questions, configured: true });
  } catch (error) {
    console.error("GET /api/important-questions error:", error);
    return NextResponse.json(
      { error: "Failed to load important questions." },
      { status: 500 }
    );
  }
}
